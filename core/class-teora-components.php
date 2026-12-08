<?php
/**
 * Component registry. Every folder in /components with a component.php is a
 * component; its control list drives the admin editor, the Gutenberg block,
 * the Elementor widget and the sanitizer.
 *
 * Control types: segment, toggle, media, range, color, text, textarea, url
 * and gallery (a list of images). A text control with 'html' => true keeps
 * the inline tags in INLINE_HTML. Each gallery image has the fields listed in the
 * control's 'fields' (key, label, type text|url|image|select|color, options, default;
 * an image field stores a URL);
 * without it, a title and a category. A gallery with 'display' => 'list'
 * shows a sortable list (handle, image, name) instead of a grid;
 * 'thumb_fit' => 'cover' crops the list images (photos) instead of fitting them (logos).
 *
 * Editor layout: the same tabs as Elementor (Content / Style / Advanced, see
 * tabs()). Each control names its tab with 'tab' ('content' or 'style'; anything
 * else counts as Content) and its 'section'; controls of one section are
 * contiguous and section names do not repeat across tabs. The Advanced tab
 * (visibility per device, CSS ID / classes) and the "Hide on" field of every
 * list item are added here for all components.
 *   'sections' => array( 'Section name' => array( 'desc' => '…',
 *                 'meta' => 'device'|'count', 'collapsed' => true ) ).
 */

defined( 'ABSPATH' ) || exit;

class Teora_Components {

	const BREAKPOINTS = array( 'desktop', 'tablet', 'phone' );

	/** Tags allowed in text controls with 'html' => true (wp_kses format). */
	const INLINE_HTML = array(
		'span'   => array( 'class' => true ),
		'br'     => array(),
		'strong' => array(),
		'em'     => array(),
	);

	private static $components = array();

	/*
	 * Tabs, devices and the Advanced sections are methods, not constants, so
	 * their labels can be translated (translations load on 'init').
	 */

	/** The same three tabs as Elementor, in every editor. */
	public static function tabs() {
		return array(
			array( 'content', __( 'Content', 'teoraslider' ) ),
			array( 'style', __( 'Style', 'teoraslider' ) ),
			array( 'advanced', __( 'Advanced', 'teoraslider' ) ),
		);
	}

	public static function devices() {
		return array(
			'desktop' => __( 'Desktop', 'teoraslider' ),
			'tablet'  => __( 'Tablet', 'teoraslider' ),
			'phone'   => __( 'Mobile', 'teoraslider' ),
		);
	}

	private static function advanced_sections() {
		return array(
			__( 'Visibility', 'teoraslider' ) => array( 'desc' => __( 'Hide the whole component on some devices. Each list item can also be hidden on its own (Hide on).', 'teoraslider' ) ),
			__( 'Attributes', 'teoraslider' ) => array( 'desc' => __( 'CSS ID and classes of the component wrapper, for your own styles or anchors.', 'teoraslider' ) ),
		);
	}

	/**
	 * Controls of the Advanced tab, added to every component. 'native' names the
	 * editors that already have their own (Elementor: Advanced › Responsive and
	 * CSS ID/Classes; Gutenberg: Advanced › Additional CSS class), which skip them.
	 */
	private static function advanced_controls() {
		$out        = array();
		$visibility = __( 'Visibility', 'teoraslider' );
		$attributes = __( 'Attributes', 'teoraslider' );
		$hide_on    = array(
			'desktop' => __( 'Hide on Desktop', 'teoraslider' ),
			'tablet'  => __( 'Hide on Tablet', 'teoraslider' ),
			'phone'   => __( 'Hide on Mobile', 'teoraslider' ),
		);
		foreach ( self::BREAKPOINTS as $bp ) {
			$out[] = array(
				'key'     => 'hide' . ucfirst( $bp ),
				'tab'     => 'advanced',
				'section' => $visibility,
				'label'   => $hide_on[ $bp ],
				'type'    => 'toggle',
				'default' => false,
				'native'  => array( 'elementor' ),
			);
		}
		$out[] = array(
			'key'         => 'cssId',
			'tab'         => 'advanced',
			'section'     => $attributes,
			'label'       => __( 'CSS ID', 'teoraslider' ),
			'type'        => 'text',
			'default'     => '',
			'placeholder' => 'my-gallery',
			'native'      => array( 'elementor', 'gutenberg' ),
		);
		$out[] = array(
			'key'         => 'cssClass',
			'tab'         => 'advanced',
			'section'     => $attributes,
			'label'       => __( 'CSS classes', 'teoraslider' ),
			'type'        => 'text',
			'default'     => '',
			'placeholder' => 'class-one class-two',
			'help'        => __( 'Separate classes with spaces.', 'teoraslider' ),
			'native'      => array( 'elementor', 'gutenberg' ),
		);
		return $out;
	}

	/**
	 * Controls grouped by tab (Content, Style, Advanced) and, inside a tab, by
	 * section: in the component's 'section_order' if it gives one, otherwise in
	 * order of first appearance. Controls keep their order inside a section.
	 */
	private static function order( $controls, $section_order ) {
		$tabs  = array_column( self::tabs(), 0 );
		$first = array();
		foreach ( $controls as $i => $c ) {
			$id = ( $c['tab'] ?? 'content' ) . '|' . ( $c['section'] ?? '' );
			if ( ! isset( $first[ $id ] ) ) {
				$first[ $id ] = $i;
			}
		}
		$rank  = function ( $c, $i ) use ( $tabs, $first, $section_order ) {
			$section = $c['section'] ?? '';
			$pos     = array_search( $section, $section_order, true );
			return array(
				array_search( $c['tab'] ?? 'content', $tabs, true ),
				false === $pos ? 1000 + $first[ ( $c['tab'] ?? 'content' ) . '|' . $section ] : $pos,
				$i,
			);
		};
		$keyed = array();
		foreach ( $controls as $i => $c ) {
			$keyed[] = array( $rank( $c, $i ), $c );
		}
		usort(
			$keyed,
			function ( $a, $b ) {
				return $a[0] <=> $b[0];
			}
		);
		return array_column( $keyed, 1 );
	}

	/** Whether an editor ('elementor', 'gutenberg') replaces this control with its own. */
	public static function is_native( $c, $editor ) {
		return in_array( $editor, $c['native'] ?? array(), true );
	}

	/** Runs on 'init' (priority 1): component files use __(), and translations load on init. */
	public static function init() {
		add_action( 'init', array( __CLASS__, 'load' ), 1 );
	}

	public static function load() {
		foreach ( glob( TEORA_DIR . 'components/*/component.php' ) as $file ) {
			$dir = dirname( $file );
			$url = TEORA_URL . 'components/' . basename( $dir ) . '/';
			$def = require $file;

			foreach ( $def['controls'] as $i => $c ) {
				// Any tab other than Style or Advanced belongs to Content (behaviour,
				// autoplay… live at the end of Content, like in Elementor).
				if ( ! in_array( $c['tab'] ?? '', array( 'style', 'advanced' ), true ) ) {
					$def['controls'][ $i ]['tab'] = 'content';
				}
				if ( 'gallery' === $c['type'] ) {
					if ( empty( $c['fields'] ) ) {
						$def['controls'][ $i ]['fields'] = array(
							array(
								'key'   => 'title',
								'label' => __( 'Title', 'teoraslider' ),
							),
							array(
								'key'   => 'category',
								'label' => __( 'Category', 'teoraslider' ),
							),
						);
					}
					// Every list item can be hidden per device.
					$def['controls'][ $i ]['fields'][] = array(
						'key'   => 'hide',
						'label' => __( 'Hide on', 'teoraslider' ),
						'type'  => 'devices',
					);
				}
			}
			$def['tabs']     = self::tabs();
			$def['controls'] = self::order( array_merge( $def['controls'], self::advanced_controls() ), $def['section_order'] ?? array() );
			$def['sections'] = array_merge( $def['sections'] ?? array(), self::advanced_sections() );
			$def['dir']      = trailingslashit( $dir );
			$def['url']      = $url;
			// Version the thumbnail by its file time so a regenerated GIF is not served from the browser cache.
			if ( ! empty( $def['thumbnail'] ) && 0 === strpos( $def['thumbnail'], $url ) ) {
				$thumb_file = $def['dir'] . substr( $def['thumbnail'], strlen( $url ) );
				if ( is_file( $thumb_file ) ) {
					$def['thumbnail'] = add_query_arg( 'ver', filemtime( $thumb_file ), $def['thumbnail'] );
				}
			}
			self::$components[ $def['slug'] ] = $def;
		}
	}

	public static function all() {
		return self::$components;
	}

	public static function get( $slug ) {
		return self::$components[ $slug ] ?? null;
	}

	public static function handle( $slug ) {
		return 'teora-' . $slug;
	}

	public static function shortcode_tag( $slug ) {
		return 'teora_' . str_replace( '-', '_', $slug );
	}

	public static function defaults( $slug ) {
		$out = array();
		foreach ( self::get( $slug )['controls'] as $c ) {
			$out[ $c['key'] ] = $c['default'];
		}
		return $out;
	}

	/** Data the browser needs: controls, defaults and names. */
	public static function client( $slug ) {
		$def = self::get( $slug );
		return array(
			'slug'        => $slug,
			'name'        => $def['name'],
			'description' => $def['description'],
			'icon'        => $def['block_icon'] ?? 'format-image',
			'shortcode'   => self::shortcode_tag( $slug ),
			'controls'    => $def['controls'],
			'defaults'    => self::defaults( $slug ),
			'tabs'        => $def['tabs'] ?? array(),
			'sections'    => (object) ( $def['sections'] ?? array() ),
		);
	}

	/** Keeps only known keys with valid values; anything missing falls back to the default. */
	public static function sanitize( $slug, $raw ) {
		$raw = is_array( $raw ) ? $raw : array();
		$out = array();
		foreach ( self::get( $slug )['controls'] as $c ) {
			$key     = $c['key'];
			$default = $c['default'];
			$value   = $raw[ $key ] ?? null;

			if ( ! empty( $c['responsive'] ) ) {
				$out[ $key ] = array();
				foreach ( self::BREAKPOINTS as $bp ) {
					// A single value (saved before the control was responsive) applies to every device.
					$v                  = is_array( $value ) ? ( $value[ $bp ] ?? null ) : $value;
					$out[ $key ][ $bp ] = self::sanitize_value( $c, $v, $default[ $bp ] );
				}
			} else {
				$out[ $key ] = self::sanitize_value( $c, $value, $default );
			}
		}
		return $out;
	}

	private static function sanitize_value( $c, $v, $fallback ) {
		if ( null === $v ) {
			return $fallback;
		}
		switch ( $c['type'] ) {
			case 'segment':
				$allowed = array_map( 'strval', array_column( $c['options'], 0 ) );
				return in_array( (string) $v, $allowed, true ) ? (string) $v : $fallback;
			case 'toggle':
				return filter_var( $v, FILTER_VALIDATE_BOOLEAN );
			case 'media':
				return esc_url_raw( (string) $v );
			case 'range':
				if ( ! is_numeric( $v ) ) {
					return $fallback;
				}
				$v = max( $c['min'], min( $c['max'], (float) $v ) );
				return floor( $c['step'] ) == $c['step'] ? (int) round( $v ) : $v; // phpcs:ignore Universal.Operators.StrictComparisons
			case 'color':
				// 'empty' => true: an empty value is kept and means "no color" (transparent).
				if ( ! empty( $c['empty'] ) && '' === trim( (string) $v ) ) {
					return '';
				}
				return sanitize_hex_color( (string) $v ) ?: $fallback;
			case 'text':
				return empty( $c['html'] ) ? sanitize_text_field( (string) $v ) : trim( wp_kses( (string) $v, self::INLINE_HTML ) );
			case 'textarea':
				return sanitize_textarea_field( (string) $v );
			case 'url':
				return esc_url_raw( trim( (string) $v ) );
			case 'gallery':
				return is_array( $v ) ? self::sanitize_gallery( $v, $c['fields'] ) : $fallback;
		}
		return $fallback;
	}

	/** A gallery is a list of { url, thumb, w, h, ...fields }; items without an image are dropped. */
	private static function sanitize_gallery( $items, $fields ) {
		$out = array();
		foreach ( array_slice( array_values( $items ), 0, 200 ) as $item ) {
			$url = is_array( $item ) ? esc_url_raw( (string) ( $item['url'] ?? '' ) ) : '';
			if ( '' === $url ) {
				continue;
			}
			$clean = array(
				'url'   => $url,
				'thumb' => esc_url_raw( (string) ( $item['thumb'] ?? '' ) ),
				'w'     => absint( $item['w'] ?? 0 ),
				'h'     => absint( $item['h'] ?? 0 ),
				// Media library attachment, for the srcset (0 for plain URLs and demo photos).
				'id'    => absint( $item['id'] ?? 0 ),
			);
			foreach ( $fields as $f ) {
				$clean[ $f['key'] ] = self::sanitize_field( $f, (string) ( $item[ $f['key'] ] ?? '' ) );
			}
			$out[] = $clean;
		}
		return $out;
	}

	/**
	 * Gallery items saved before the attachment ID was stored get it back from
	 * their URL. Runs when an instance is saved, not on every page view.
	 */
	public static function fill_attachment_ids( $slug, $config ) {
		foreach ( self::get( $slug )['controls'] as $c ) {
			if ( 'gallery' !== $c['type'] || empty( $config[ $c['key'] ] ) ) {
				continue;
			}
			foreach ( $config[ $c['key'] ] as $i => $item ) {
				if ( empty( $item['id'] ) && ! empty( $item['url'] ) ) {
					$config[ $c['key'] ][ $i ]['id'] = attachment_url_to_postid( $item['url'] );
				}
			}
		}
		return $config;
	}

	/**
	 * Adds the srcset of every gallery item that has an attachment ID. Done
	 * when rendering (never stored), so it follows the sizes WordPress has.
	 */
	public static function with_srcset( $slug, $config ) {
		foreach ( self::get( $slug )['controls'] as $c ) {
			if ( 'gallery' !== $c['type'] || empty( $config[ $c['key'] ] ) ) {
				continue;
			}
			foreach ( $config[ $c['key'] ] as $i => $item ) {
				if ( ! empty( $item['id'] ) ) {
					$srcset = wp_get_attachment_image_srcset( $item['id'], 'full' );
					if ( $srcset ) {
						$config[ $c['key'] ][ $i ]['srcset'] = $srcset;
					}
				}
			}
		}
		return $config;
	}

	/** One field of a gallery image. */
	public static function sanitize_field( $f, $v ) {
		switch ( $f['type'] ?? 'text' ) {
			case 'url':
			case 'image':
				return esc_url_raw( $v );
			case 'color':
				return (string) sanitize_hex_color( $v );
			case 'devices':
				// Comma list of breakpoints, e.g. "tablet,phone".
				return implode( ',', array_intersect( self::BREAKPOINTS, array_map( 'trim', explode( ',', $v ) ) ) );
			case 'select':
				return in_array( $v, array_map( 'strval', array_column( $f['options'], 0 ) ), true ) ? $v : (string) ( $f['default'] ?? $f['options'][0][0] );
		}
		return sanitize_text_field( $v );
	}
}
