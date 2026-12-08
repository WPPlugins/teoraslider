<?php
/**
 * One shortcode per component: [teora_hover_mask slug="hero-home"].
 */

defined( 'ABSPATH' ) || exit;

class Teora_Shortcodes {

	public static function init() {
		add_action( 'init', array( __CLASS__, 'register' ) );
	}

	public static function register() {
		foreach ( array_keys( Teora_Components::all() ) as $slug ) {
			$tag = Teora_Components::shortcode_tag( $slug );
			add_shortcode(
				$tag,
				function ( $atts ) use ( $slug, $tag ) {
					return self::render( $slug, $tag, $atts );
				}
			);
		}
	}

	public static function code( $component, $slug ) {
		return sprintf( '[%s slug="%s"]', Teora_Components::shortcode_tag( $component ), $slug );
	}

	private static function render( $component, $tag, $atts ) {
		$atts = shortcode_atts( array( 'slug' => '' ), $atts, $tag );
		$post = Teora_Instances::find_by_slug( $component, sanitize_title( $atts['slug'] ) );

		if ( ! $post ) {
			if ( current_user_can( 'edit_posts' ) ) {
				return sprintf(
					'<p><strong>Teora:</strong> %s</p>',
					/* translators: %s: instance slug from the shortcode. */
					esc_html( sprintf( __( 'the instance "%s" does not exist.', 'teoraslider' ), $atts['slug'] ) )
				);
			}
			return '';
		}
		return Teora_Render::render( $component, Teora_Instances::config( $post ) );
	}
}
