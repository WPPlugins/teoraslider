<?php
/**
 * Hover Mask text layer, printed in the page source (SEO). Returns the
 * container's CSS variables and the layer markup; both empty when every
 * Content field is empty, so the component looks exactly as before.
 *
 * The browser builds the same markup only in the live previews (admin editor,
 * block editor): see contentLayer() in assets/hover-mask.js.
 */

defined( 'ABSPATH' ) || exit;

return function ( $c ) {
	$eyebrow = trim( (string) ( $c['eyebrow'] ?? '' ) );
	$title   = trim( wp_kses( (string) ( $c['title'] ?? '' ), Teora_Components::INLINE_HTML ) );
	$text    = trim( (string) ( $c['text'] ?? '' ) );
	$btn     = trim( (string) ( $c['buttonText'] ?? '' ) );
	$url     = (string) ( $c['buttonUrl'] ?? '' );
	$has_btn = '' !== $btn && '' !== $url;

	if ( '' === trim( wp_strip_all_tags( $title ) ) ) {
		$title = '';
	}
	if ( '' === $eyebrow && '' === $title && '' === $text && ! $has_btn ) {
		return array();
	}

	$vars = array(
		'--teora-hm-text'          => $c['textColor'],
		'--teora-hm-eyebrow'       => $c['eyebrowColor'],
		'--teora-hm-overlay'       => round( (float) $c['overlay'] / 100, 2 ),
		'--teora-hm-overlay-color' => $c['overlayColor'],
		'--teora-hm-btn-bg'        => $c['buttonBg'],
		'--teora-hm-btn-color'     => $c['buttonColor'],
	);
	foreach ( Teora_Render::HEIGHT_VARS as $bp => $suffix ) {
		$max                                        = (float) $c['contentMaxWidth'][ $bp ];
		$vars[ '--teora-hm-title-size-' . $suffix ] = (float) $c['titleSize'][ $bp ] . 'px';
		$vars[ '--teora-hm-max-width-' . $suffix ]  = $max > 0 ? $max . 'px' : '100%';
	}
	$style = '';
	foreach ( $vars as $name => $value ) {
		$style .= $name . ':' . $value . ';';
	}

	$html = '';
	if ( '' !== $eyebrow ) {
		$html .= '<p class="teora-hm-eyebrow">' . esc_html( $eyebrow ) . '</p>';
	}
	if ( '' !== $title ) {
		$tag   = in_array( $c['titleTag'], array( 'h1', 'h2', 'div' ), true ) ? $c['titleTag'] : 'h1';
		$html .= sprintf( '<%1$s class="teora-hm-title">%2$s</%1$s>', $tag, $title );
	}
	if ( '' !== $text ) {
		$html .= '<p class="teora-hm-text">' . nl2br( esc_html( $text ), false ) . '</p>';
	}
	if ( $has_btn ) {
		// With a custom class the theme styles the button, not Teora.
		$custom = implode( ' ', array_filter( array_map( 'sanitize_html_class', preg_split( '/\s+/', (string) $c['buttonClass'] ) ) ) );
		$html  .= sprintf(
			'<div class="teora-hm-actions"><a class="%s" href="%s">%s</a></div>',
			esc_attr( '' !== $custom ? $custom : 'teora-hm-btn' ),
			esc_url( $url ),
			esc_html( $btn )
		);
	}

	$classes = sprintf( 'teora-hm-content teora-hm-align-%s teora-hm-v-%s', sanitize_html_class( $c['align'] ), sanitize_html_class( $c['vAlign'] ) );

	return array(
		'style' => $style,
		'html'  => sprintf( '<div class="%s"><div class="teora-hm-inner">%s</div></div>', esc_attr( $classes ), $html ),
	);
};
