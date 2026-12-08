<?php
/**
 * Server-side fallback of a component: its images, texts and links as plain
 * HTML inside the wrapper, built from the config. Search engines, feed
 * readers and visitors without JavaScript get the content; the component
 * script empties the wrapper when it mounts and builds the real thing.
 *
 * On the page the list is visually hidden (screen-reader style; shown again
 * by a <noscript> rule). Components with 'poster' => true in their definition
 * (the first photo fills the whole component) also print that photo as a
 * poster, so the reserved space shows it at once instead of staying blank
 * while the scripts load or wait (cache plugins that delay JavaScript).
 */

defined( 'ABSPATH' ) || exit;

class Teora_Fallback {

	/** Item fields used as the text of the item's link, in order of preference. */
	const LINK_TEXT_FIELDS = array( 'button', 'cta' );

	/** Item fields used as the image's alternative text, in order of preference. */
	const ALT_FIELDS = array( 'title', 'label' );

	/**
	 * Fallback markup of one component.
	 *
	 * @param array $def    Component definition.
	 * @param array $config Sanitized config.
	 * @param bool  $feed   True in feeds: visible list, no poster.
	 * @return string Escaped HTML ('' when there is nothing to show).
	 */
	public static function html( $def, $config, $feed = false ) {
		$controls = array_values(
			array_filter(
				$def['controls'],
				function ( $c ) {
					return 'content' === ( $c['tab'] ?? 'content' );
				}
			)
		);

		$parts  = array();
		$poster = '';
		foreach ( $controls as $c ) {
			if ( 'gallery' === $c['type'] ) {
				$items = (array) ( $config[ $c['key'] ] ?? array() );
				if ( ! $items ) {
					continue;
				}
				if ( '' === $poster && ! $feed && ! empty( $def['poster'] ) ) {
					$poster = self::poster( $items[0] );
				}
				$li = '';
				// Lazy: the component loads the same files when it mounts; the
				// poster (eager) already holds the first one.
				foreach ( $items as $item ) {
					$li .= '<li>' . self::item( $item, $c['fields'] ) . '</li>';
				}
				$parts[] = '<ul>' . $li . '</ul>';
			}
		}
		$parts = array_merge( self::singles( $controls, $config ), $parts );
		$parts = array_filter( $parts );
		if ( ! $parts ) {
			return $poster;
		}
		$css_class = $feed ? 'teora-fb teora-fb-feed' : 'teora-fb';
		return $poster . '<div class="' . $css_class . '">' . implode( '', $parts ) . '</div>';
	}

	/** Top-level media, texts and button/link pairs (button1 + link1). */
	private static function singles( $controls, $config ) {
		$by_key = array_column( $controls, null, 'key' );
		$used   = array();
		$out    = array();

		foreach ( $controls as $c ) {
			$key   = $c['key'];
			$value = $config[ $key ] ?? '';
			if ( ! is_string( $value ) || '' === trim( $value ) || isset( $used[ $key ] ) ) {
				continue;
			}
			switch ( $c['type'] ) {
				case 'media':
					if ( 'video' === ( $c['media'] ?? 'image' ) ) {
						break;
					}
					// "before" + "beforeLabel" → the label is the alt text.
					$alt   = (string) ( $config[ $key . 'Label' ] ?? '' );
					$out[] = sprintf( '<p><img src="%s" alt="%s" loading="lazy" decoding="async"></p>', esc_url( $value ), esc_attr( $alt ) );
					break;
				case 'url':
					// link1 → button1 gives the text of the link.
					$text_key = str_replace( 'link', 'button', $key );
					$text     = $text_key !== $key && isset( $by_key[ $text_key ] ) ? trim( (string) ( $config[ $text_key ] ?? '' ) ) : '';
					if ( '' !== $text ) {
						$used[ $text_key ] = true;
						$out[]             = sprintf( '<p><a href="%s">%s</a></p>', esc_url( $value ), esc_html( $text ) );
					}
					break;
				case 'text':
				case 'textarea':
					// Interface labels (allLabel, linkText, beforeLabel…) are not content.
					if ( preg_match( '/[a-z](Label|Text|Class)$/', $key ) || preg_match( '/^button\d*$/', $key ) ) {
						break;
					}
					$out[] = '<p>' . ( empty( $c['html'] ) ? esc_html( $value ) : wp_kses( $value, Teora_Components::INLINE_HTML ) ) . '</p>';
					break;
			}
		}
		return $out;
	}

	/** One list item: image, texts and a link. */
	private static function item( $item, $fields ) {
		$alt = '';
		foreach ( self::ALT_FIELDS as $k ) {
			if ( '' !== trim( (string) ( $item[ $k ] ?? '' ) ) ) {
				$alt = (string) $item[ $k ];
				break;
			}
		}
		$html = self::img( $item, $alt, true, '' );

		$link      = '';
		$link_text = '';
		foreach ( $fields as $f ) {
			$type = $f['type'] ?? 'text';
			$v    = trim( (string) ( $item[ $f['key'] ] ?? '' ) );
			if ( '' === $v ) {
				continue;
			}
			if ( 'url' === $type ) {
				$link = $v;
			} elseif ( 'text' === $type ) {
				if ( in_array( $f['key'], self::LINK_TEXT_FIELDS, true ) ) {
					$link_text = $v;
				} elseif ( 'title' === $f['key'] ) {
					$html .= '<strong>' . esc_html( $v ) . '</strong> ';
				} else {
					$html .= '<span>' . esc_html( $v ) . '</span> ';
				}
			}
		}
		if ( '' !== $link ) {
			$text  = '' !== $link_text ? $link_text : ( '' !== $alt ? $alt : $link );
			$html .= sprintf( '<a href="%s">%s</a>', esc_url( $link ), esc_html( $text ) );
		}
		return $html;
	}

	/** The first photo, filling the reserved height until the component mounts. */
	private static function poster( $item ) {
		return self::img( $item, '', false, 'teora-poster' );
	}

	private static function img( $item, $alt, $lazy, $css_class ) {
		$url = (string) ( $item['url'] ?? '' );
		if ( '' === $url ) {
			return '';
		}
		$w      = absint( $item['w'] ?? 0 );
		$h      = absint( $item['h'] ?? 0 );
		$srcset = (string) ( $item['srcset'] ?? '' );
		return sprintf(
			'<img%s src="%s"%s alt="%s"%s%s decoding="async"%s>',
			'' === $css_class ? '' : ' class="' . esc_attr( $css_class ) . '"',
			esc_url( $url ),
			// Poster and no-script list are as wide as the component; 100vw is the safe upper bound.
			'' === $srcset ? '' : ' srcset="' . esc_attr( $srcset ) . '" sizes="100vw"',
			esc_attr( $alt ),
			$w && $h ? sprintf( ' width="%d" height="%d"', $w, $h ) : '',
			$lazy ? ' loading="lazy"' : '',
			'' === $css_class ? '' : ' aria-hidden="true"'
		);
	}
}
