<?php
/**
 * Hero Slideshow: a full-width hero whose background photos change on their
 * own with a slow Ken Burns drift and a long, soft crossfade. A headline, a
 * text and up to two buttons sit on top. In the bottom-right corner a small
 * indicator names the photo on screen, counts it and fills a ring until the
 * next one; clicking it pauses or resumes.
 *
 * @var string $url Public URL of this folder, set by Teora_Components::load().
 */

defined( 'ABSPATH' ) || exit;

$teora_demo = array(
	array( 'aerial-bay-1440x750', 1738, 905, __( 'Bay from above', 'teoraslider' ), 'center', 'in' ),
	array( 'palm-sunset-1440x750', 1738, 905, __( 'Palm sunset', 'teoraslider' ), 'center', 'right' ),
	array( 'violet-dusk-1440x750', 1738, 905, __( 'Violet dusk', 'teoraslider' ), 'center', 'out' ),
	array( 'green-cliffs-1440x750', 1738, 905, __( 'Green cliffs', 'teoraslider' ), 'left', 'left' ),
	array( 'moonlit-shore-1440x750', 1738, 905, __( 'Moonlit shore', 'teoraslider' ), 'center', 'in' ),
);

$teora_px = function ( $key, $section, $label, $min, $max, $d, $t, $p, $extra = array() ) {
	return array_merge(
		array(
			'key'        => $key,
			'tab'        => 'style',
			'section'    => $section,
			'label'      => $label,
			'type'       => 'range',
			'min'        => $min,
			'max'        => $max,
			'step'       => 1,
			'unit'       => 'px',
			'responsive' => true,
			'default'    => array(
				'desktop' => $d,
				'tablet'  => $t,
				'phone'   => $p,
			),
		),
		$extra
	);
};

$teora_text = function ( $key, $label, $default, $extra = array() ) {
	return array_merge(
		array(
			'key'     => $key,
			'tab'     => 'content',
			'section' => __( 'Text', 'teoraslider' ),
			'label'   => $label,
			'type'    => 'text',
			'default' => $default,
		),
		$extra
	);
};

$teora_color = function ( $key, $label, $default ) {
	return array(
		'key'     => $key,
		'tab'     => 'style',
		'section' => __( 'Colors', 'teoraslider' ),
		'label'   => $label,
		'type'    => 'color',
		'default' => $default,
	);
};

return array(
	'slug'            => 'hero-slideshow',
	'name'            => __( 'Hero Slideshow', 'teoraslider' ),
	'description'     => __( 'Hero banner with a self-playing background: slow Ken Burns motion, soft crossfades and a corner indicator that names the current photo and fills a ring until the next.', 'teoraslider' ),
	'thumbnail'       => $url . 'assets/preview.webp',
	'script'          => 'assets/hero-slideshow.js',
	'poster'          => true, // Its first photo fills the component: shown until the script mounts.
	'keywords'        => array( 'hero', 'banner', 'slideshow', 'ken burns', 'background', 'fade', 'header' ),
	'block_icon'      => 'cover-image',
	'elementor_icon'  => 'eicon-slideshow',
	'elementor_class' => 'Teora_Elementor_Hero_Slideshow',
	'section_order'   => array( __( 'Slides', 'teoraslider' ), __( 'Layout', 'teoraslider' ), __( 'Text', 'teoraslider' ), __( 'Corner indicator', 'teoraslider' ), __( 'Slideshow', 'teoraslider' ) ),
	'sections'        => array(
		__( 'Slides', 'teoraslider' )           => array(
			'desc' => __( 'Background photos, in order. Drag to reorder.', 'teoraslider' ),
			'meta' => 'count',
		),
		__( 'Text', 'teoraslider' )             => array(
			'desc' => __( 'Stays on screen while the photos change. Leave a field empty to hide it.', 'teoraslider' ),
		),
		__( 'Corner indicator', 'teoraslider' ) => array(
			'desc' => __( 'Bottom-right: the name of the photo on screen, its number and the time to the next.', 'teoraslider' ),
		),
		__( 'Size and spacing', 'teoraslider' ) => array(
			'desc' => __( 'Settings for the device selected in the preview.', 'teoraslider' ),
			'meta' => 'device',
		),
		__( 'Typography', 'teoraslider' )       => array(
			'desc' => __( 'Sizes for the device selected in the preview.', 'teoraslider' ),
			'meta' => 'device',
		),
	),
	'controls'        => array(
		array(
			'key'       => 'slides',
			'tab'       => 'content',
			'section'   => __( 'Slides', 'teoraslider' ),
			'label'     => __( 'Slides', 'teoraslider' ),
			'type'      => 'gallery',
			'fields'    => array(
				array(
					'key'   => 'title',
					'label' => __( 'Caption', 'teoraslider' ),
				),
				array(
					'key'     => 'focus',
					'label'   => __( 'Focus', 'teoraslider' ),
					'type'    => 'select',
					'options' => array( array( 'center', __( 'Center', 'teoraslider' ) ), array( 'top', __( 'Top', 'teoraslider' ) ), array( 'bottom', __( 'Bottom', 'teoraslider' ) ), array( 'left', __( 'Left', 'teoraslider' ) ), array( 'right', __( 'Right', 'teoraslider' ) ) ),
					'default' => 'center',
				),
				array(
					'key'     => 'motion',
					'label'   => __( 'Ken Burns', 'teoraslider' ),
					'type'    => 'select',
					'options' => array( array( 'auto', __( 'Auto', 'teoraslider' ) ), array( 'in', __( 'Zoom in', 'teoraslider' ) ), array( 'out', __( 'Zoom out', 'teoraslider' ) ), array( 'left', __( 'Drift left', 'teoraslider' ) ), array( 'right', __( 'Drift right', 'teoraslider' ) ), array( 'none', __( 'Still', 'teoraslider' ) ) ),
					'default' => 'auto',
				),
			),
			'help'      => __( 'Caption: the name shown in the corner while the photo is on screen. Focus: the part of the photo kept in view. Ken Burns: Auto varies the motion from one photo to the next.', 'teoraslider' ),
			'default'   => array_map(
				function ( $d ) use ( $url ) {
					return array(
						'url'    => TEORA_URL . 'core/assets/demo/' . $d[0] . '.webp',
						'thumb'  => '',
						'w'      => $d[1],
						'h'      => $d[2],
						'title'  => $d[3],
						'focus'  => $d[4],
						'motion' => $d[5],
					);
				},
				$teora_demo
			),
			'display'   => 'list',
			'thumb_fit' => 'cover',
			'add_label' => __( 'Add photos', 'teoraslider' ),
		),
		$teora_text( 'eyebrow', __( 'Eyebrow', 'teoraslider' ), __( 'Studio portfolio', 'teoraslider' ) ),
		$teora_text( 'headline', __( 'Headline', 'teoraslider' ), __( 'Moments worth slowing down for.', 'teoraslider' ) ),
		array(
			'key'     => 'text',
			'tab'     => 'content',
			'section' => __( 'Text', 'teoraslider' ),
			'label'   => __( 'Text', 'teoraslider' ),
			'type'    => 'textarea',
			'default' => __( 'Photography and film for brands that care about light, texture and the quiet details that make an image stay with you.', 'teoraslider' ),
		),
		$teora_text( 'button1', __( 'Button 1', 'teoraslider' ), __( 'View projects', 'teoraslider' ) ),
		array(
			'key'     => 'link1',
			'tab'     => 'content',
			'section' => __( 'Text', 'teoraslider' ),
			'label'   => __( 'Button 1 link', 'teoraslider' ),
			'type'    => 'url',
			'default' => '',
		),
		$teora_text( 'button2', __( 'Button 2', 'teoraslider' ), __( 'About the studio', 'teoraslider' ) ),
		array(
			'key'     => 'link2',
			'tab'     => 'content',
			'section' => __( 'Text', 'teoraslider' ),
			'label'   => __( 'Button 2 link', 'teoraslider' ),
			'type'    => 'url',
			'default' => '',
		),
		array(
			'key'     => 'align',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Text alignment', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'left', __( 'Left', 'teoraslider' ) ), array( 'center', __( 'Center', 'teoraslider' ) ) ),
			'default' => 'left',
		),
		array(
			'key'     => 'valign',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Text position', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'top', __( 'Top', 'teoraslider' ) ), array( 'center', __( 'Middle', 'teoraslider' ) ), array( 'bottom', __( 'Bottom', 'teoraslider' ) ) ),
			'default' => 'bottom',
		),
		array(
			'key'     => 'showCaption',
			'tab'     => 'content',
			'section' => __( 'Corner indicator', 'teoraslider' ),
			'label'   => __( 'Caption', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => true,
		),
		array(
			'key'     => 'showCounter',
			'tab'     => 'content',
			'section' => __( 'Corner indicator', 'teoraslider' ),
			'label'   => __( 'Counter', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => true,
			'help'    => __( '"1 / 5".', 'teoraslider' ),
		),
		array(
			'key'     => 'showRing',
			'tab'     => 'content',
			'section' => __( 'Corner indicator', 'teoraslider' ),
			'label'   => __( 'Progress ring', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => true,
			'help'    => __( 'Fills until the next photo. Click it to pause or resume.', 'teoraslider' ),
		),
		array(
			'key'     => 'showArrows',
			'tab'     => 'content',
			'section' => __( 'Corner indicator', 'teoraslider' ),
			'label'   => __( 'Arrows', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => false,
			'help'    => __( 'Previous / next buttons next to the indicator.', 'teoraslider' ),
		),
		$teora_px( 'height', __( 'Size and spacing', 'teoraslider' ), __( 'Height', 'teoraslider' ), 280, 1200, 760, 640, 600 ),
		$teora_px( 'padding', __( 'Size and spacing', 'teoraslider' ), __( 'Padding', 'teoraslider' ), 12, 160, 64, 48, 24 ),
		$teora_px( 'textWidth', __( 'Size and spacing', 'teoraslider' ), __( 'Text width', 'teoraslider' ), 240, 1200, 680, 560, 480, array( 'help' => __( 'Maximum width of the text block.', 'teoraslider' ) ) ),
		array(
			'key'     => 'radius',
			'tab'     => 'style',
			'section' => __( 'Size and spacing', 'teoraslider' ),
			'label'   => __( 'Corner radius', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 48,
			'step'    => 1,
			'unit'    => 'px',
			'default' => 0,
		),
		$teora_px( 'titleSize', __( 'Typography', 'teoraslider' ), __( 'Headline size', 'teoraslider' ), 24, 160, 72, 56, 40 ),
		$teora_px( 'textSize', __( 'Typography', 'teoraslider' ), __( 'Text size', 'teoraslider' ), 12, 28, 18, 17, 16 ),
		array(
			'key'     => 'weight',
			'tab'     => 'style',
			'section' => __( 'Typography', 'teoraslider' ),
			'label'   => __( 'Headline weight', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( '300', __( 'Light', 'teoraslider' ) ), array( '400', __( 'Regular', 'teoraslider' ) ), array( '500', __( 'Medium', 'teoraslider' ) ), array( '700', __( 'Bold', 'teoraslider' ) ) ),
			'default' => '400',
		),
		$teora_color( 'textColor', __( 'Text', 'teoraslider' ), '#FFFFFF' ),
		$teora_color( 'button1Bg', __( 'Button 1', 'teoraslider' ), '#FFFFFF' ),
		$teora_color( 'button1Fg', __( 'Button 1 text', 'teoraslider' ), '#111111' ),
		array(
			'key'     => 'overlay',
			'tab'     => 'style',
			'section' => __( 'Overlay', 'teoraslider' ),
			'label'   => __( 'Darken', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 90,
			'step'    => 1,
			'unit'    => '%',
			'default' => 15,
			'help'    => __( 'Even layer of the overlay color over the photos.', 'teoraslider' ),
		),
		array(
			'key'     => 'gradient',
			'tab'     => 'style',
			'section' => __( 'Overlay', 'teoraslider' ),
			'label'   => __( 'Gradient', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'none', __( 'None', 'teoraslider' ) ), array( 'bottom', __( 'Bottom', 'teoraslider' ) ), array( 'left', __( 'Left', 'teoraslider' ) ), array( 'both', __( 'Both', 'teoraslider' ) ) ),
			'default' => 'both',
			'help'    => __( 'Shade behind the text for legibility.', 'teoraslider' ),
		),
		array(
			'key'     => 'gradientStrength',
			'tab'     => 'style',
			'section' => __( 'Overlay', 'teoraslider' ),
			'label'   => __( 'Gradient strength', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 100,
			'step'    => 1,
			'unit'    => '%',
			'default' => 55,
		),
		array(
			'key'     => 'overlayColor',
			'tab'     => 'style',
			'section' => __( 'Overlay', 'teoraslider' ),
			'label'   => __( 'Overlay color', 'teoraslider' ),
			'type'    => 'color',
			'default' => '#000000',
		),
		array(
			'key'     => 'interval',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Time per photo', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 2,
			'max'     => 20,
			'step'    => 0.5,
			'unit'    => 's',
			'default' => 6,
		),
		array(
			'key'     => 'fade',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Crossfade', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0.4,
			'max'     => 5,
			'step'    => 0.1,
			'unit'    => 's',
			'default' => 2,
			'help'    => __( 'Length of the dissolve between photos. Longer is softer.', 'teoraslider' ),
		),
		array(
			'key'     => 'transition',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Dissolve', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'fade', __( 'Fade', 'teoraslider' ) ), array( 'blur', __( 'Soft blur', 'teoraslider' ) ) ),
			'default' => 'fade',
			'help'    => __( 'Soft blur: the incoming photo comes into focus while it fades in.', 'teoraslider' ),
		),
		array(
			'key'     => 'zoom',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Ken Burns strength', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 30,
			'step'    => 1,
			'unit'    => '%',
			'default' => 10,
			'help'    => __( 'How much each photo zooms or drifts while on screen. 0 keeps them still.', 'teoraslider' ),
		),
		array(
			'key'     => 'pauseOnHover',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Pause on hover', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => false,
		),
		array(
			'key'     => 'intro',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Text intro', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => true,
			'help'    => __( 'The text rises in gently when the hero first appears.', 'teoraslider' ),
		),
	),
);
