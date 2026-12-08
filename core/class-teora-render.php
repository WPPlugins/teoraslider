<?php
/**
 * One markup for every context (shortcode, block, widget). The browser runtime
 * (core/assets/teora.js) mounts the component from data-teora-config.
 * Scripts are only enqueued when a component is actually rendered.
 *
 * A component can also print its own markup from PHP (its 'render' callback,
 * e.g. text that must be in the page source) and ship a stylesheet ('style').
 * The core and component stylesheets are enqueued: in <head> when the post
 * content already shows which components it uses, otherwise when the
 * component renders (WordPress then prints them in the footer).
 */

defined( 'ABSPATH' ) || exit;

class Teora_Render {

	/** Breakpoint => suffix of the --teora-h-* variables. */
	const HEIGHT_VARS = array(
		'desktop' => 'd',
		'tablet'  => 't',
		'phone'   => 'p',
	);

	public static function init() {
		add_action( 'init', array( __CLASS__, 'register_assets' ), 5 );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'enqueue_for_post' ) );
	}

	public static function register_assets() {
		// wp-i18n: the components translate their screen-reader labels (Next slide, Pause…).
		wp_register_script( 'teora', TEORA_URL . 'core/assets/teora.js', array( 'wp-i18n' ), TEORA_VERSION, true );
		wp_register_style( 'teora-core', TEORA_URL . 'core/assets/teora.css', array(), TEORA_VERSION );
		foreach ( Teora_Components::all() as $slug => $def ) {
			wp_register_script( Teora_Components::handle( $slug ), $def['url'] . $def['script'], array( 'teora' ), TEORA_VERSION, true );
			wp_set_script_translations( Teora_Components::handle( $slug ), 'teoraslider', Teora_I18n::path() );
			if ( ! empty( $def['style'] ) ) {
				wp_register_style( self::style_handle( $slug ), $def['url'] . $def['style'], array( 'teora-core' ), TEORA_VERSION );
			}
		}
	}

	/** Style handle of a component, or '' when it has no stylesheet (used by the editors). */
	public static function style_handle( $slug ) {
		$def = Teora_Components::get( $slug );
		return empty( $def['style'] ) ? '' : Teora_Components::handle( $slug ) . '-css';
	}

	/** Front-end stylesheets of a component: the core one plus its own, if any. */
	public static function style_handles( $slug ) {
		return array_values( array_filter( array( 'teora-core', self::style_handle( $slug ) ) ) );
	}

	public static function enqueue( $slug ) {
		wp_enqueue_script( Teora_Components::handle( $slug ) );
		foreach ( self::style_handles( $slug ) as $handle ) {
			wp_enqueue_style( $handle );
		}
	}

	/**
	 * Stylesheets in <head> for the components the current post already uses
	 * (shortcodes and blocks), so they apply before the content is painted.
	 */
	public static function enqueue_for_post() {
		if ( ! is_singular() ) {
			return;
		}
		$post = get_post();
		if ( ! $post || '' === (string) $post->post_content ) {
			return;
		}
		foreach ( array_keys( Teora_Components::all() ) as $slug ) {
			if ( has_shortcode( $post->post_content, Teora_Components::shortcode_tag( $slug ) ) || has_block( 'teora/' . $slug, $post ) ) {
				foreach ( self::style_handles( $slug ) as $handle ) {
					wp_enqueue_style( $handle );
				}
			}
		}
	}

	public static function render( $slug, $config ) {
		$def    = Teora_Components::get( $slug );
		$config = Teora_Components::with_srcset( $slug, $config );

		// Feeds (RSS readers run no scripts): the content as a plain list.
		if ( is_feed() ) {
			return Teora_Fallback::html( $def, $config, true );
		}

		self::enqueue( $slug );
		$classes = array( 'teora-component', 'teora-' . $slug );
		$style   = 'width:100%;';
		$inner   = '';
		$is_h    = false;

		// Reserve the height of every breakpoint up front (core/assets/teora.css)
		// so the page does not jump while loading. "content" height is a minimum.
		if ( isset( $config['height'] ) && is_array( $config['height'] ) ) {
			$is_h      = 'content' !== ( $config['heightMode'] ?? '' );
			$classes[] = $is_h ? 'teora-h' : 'teora-min-h';
			foreach ( self::HEIGHT_VARS as $bp => $suffix ) {
				$style .= sprintf( '--teora-h-%s:%spx;', $suffix, (float) ( $config['height'][ $bp ] ?? 0 ) );
			}
		}

		// Advanced tab: hidden per device (core/assets/teora.css) and the user's ID / classes.
		foreach ( Teora_Components::BREAKPOINTS as $bp ) {
			if ( ! empty( $config[ 'hide' . ucfirst( $bp ) ] ) ) {
				$classes[] = 'teora-hide-' . $bp;
			}
		}
		foreach ( preg_split( '/\s+/', (string) ( $config['cssClass'] ?? '' ), -1, PREG_SPLIT_NO_EMPTY ) as $class ) {
			$classes[] = sanitize_html_class( $class );
		}
		$id = sanitize_html_class( (string) ( $config['cssId'] ?? '' ) );

		if ( ! empty( $def['render'] ) && is_callable( $def['render'] ) ) {
			$out    = (array) call_user_func( $def['render'], $config );
			$style .= $out['style'] ?? '';
			$inner  = $out['html'] ?? ''; // Escaped by the component.
		} else {
			// Images, texts and links in the page source; replaced when the script mounts.
			// The poster needs a fixed reserved height to fill.
			$inner = Teora_Fallback::html( $is_h ? $def : array_diff_key( $def, array( 'poster' => 1 ) ), $config );
		}

		return sprintf(
			'<div%6$s class="%1$s" data-teora="%2$s" data-teora-config="%3$s" style="%4$s">%5$s</div>',
			esc_attr( implode( ' ', array_filter( $classes ) ) ),
			esc_attr( $slug ),
			esc_attr( wp_json_encode( $config ) ),
			esc_attr( $style ),
			$inner,
			'' === $id ? '' : ' id="' . esc_attr( $id ) . '"'
		);
	}
}
