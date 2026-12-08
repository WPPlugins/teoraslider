<?php
/**
 * Full Width Slider: an edge-to-edge content slider. Every slide has its own
 * photo, eyebrow, headline, text and button. Slides change with a slide
 * (horizontal or vertical, with a parallax photo) or a fade; the text of the
 * incoming slide rises in line by line. Side arrows, bullets (dots or lines
 * that fill until the next slide), drag / swipe and keys move between them.
 *
 * @var string $url Public URL of this folder, set by Teora_Components::load().
 */

defined( 'ABSPATH' ) || exit;

$teora_demo = array(
	array( 'palm-waves-1440x750', __( 'Surf report', 'teoraslider' ), __( 'Where the swell meets the palms.', 'teoraslider' ), __( 'A week of dawn sessions on the north shore, and long, lazy afternoons in between.', 'teoraslider' ), __( 'Read the journey', 'teoraslider' ), 'center' ),
	array( 'pier-sunset-1440x750', __( 'Golden hour', 'teoraslider' ), __( 'The pier at the end of the day.', 'teoraslider' ), __( 'Twenty minutes of fire on the water, then the slow walk back along the boards.', 'teoraslider' ), __( 'Plan your visit', 'teoraslider' ), 'center' ),
	array( 'hidden-cove-1440x750', __( 'Mediterranean', 'teoraslider' ), __( 'A cove you can only reach on foot.', 'teoraslider' ), __( 'Follow the cliff path past the pines to clear water and a beach with no road.', 'teoraslider' ), __( 'Discover more', 'teoraslider' ), 'center' ),
	array( 'moonlit-shore-1440x750', __( 'Night walk', 'teoraslider' ), __( 'Silver light on a quiet shore.', 'teoraslider' ), __( 'Our tips for a full-moon walk: low tide, bare feet and no flashlight.', 'teoraslider' ), __( 'See the guide', 'teoraslider' ), 'center' ),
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

$teora_toggle = function ( $key, $section, $label, $default, $help = '' ) {
	return array_filter(
		array(
			'key'     => $key,
			'tab'     => 'content',
			'section' => $section,
			'label'   => $label,
			'type'    => 'toggle',
			'default' => $default,
			'help'    => $help,
		),
		function ( $v ) {
			return '' !== $v;
		}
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
	'slug'            => 'full-width-slider',
	'name'            => __( 'Full Width Slider', 'teoraslider' ),
	'description'     => __( 'Edge-to-edge content slider: every slide has its own photo, headline, text and button. Slide or fade transitions with parallax, arrows, bullets and swipe.', 'teoraslider' ),
	'thumbnail'       => $url . 'assets/preview.webp',
	'script'          => 'assets/full-width-slider.js',
	'poster'          => true, // Its first photo fills the component: shown until the script mounts.
	'keywords'        => array( 'slider', 'full width', 'carousel', 'hero', 'banner', 'slides', 'cta', 'swipe' ),
	'block_icon'      => 'slides',
	'elementor_icon'  => 'eicon-slider-full-screen',
	'elementor_class' => 'Teora_Elementor_Full_Width_Slider',
	'section_order'   => array( __( 'Slides', 'teoraslider' ), __( 'Layout', 'teoraslider' ), __( 'Navigation', 'teoraslider' ), __( 'Slideshow', 'teoraslider' ) ),
	'sections'        => array(
		__( 'Slides', 'teoraslider' )           => array(
			'desc' => __( 'One photo per slide with its own text. Drag to reorder. Leave a field empty to hide it.', 'teoraslider' ),
			'meta' => 'count',
		),
		__( 'Navigation', 'teoraslider' )       => array(
			'desc' => __( 'How visitors move between slides. Drag / swipe and the keyboard arrows always work.', 'teoraslider' ),
		),
		__( 'Slideshow', 'teoraslider' )        => array(
			'desc' => __( 'Transition and autoplay.', 'teoraslider' ),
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
					'key'   => 'eyebrow',
					'label' => __( 'Eyebrow', 'teoraslider' ),
				),
				array(
					'key'   => 'title',
					'label' => __( 'Headline', 'teoraslider' ),
				),
				array(
					'key'   => 'text',
					'label' => __( 'Text', 'teoraslider' ),
				),
				array(
					'key'   => 'button',
					'label' => __( 'Button', 'teoraslider' ),
				),
				array(
					'key'   => 'link',
					'label' => __( 'Button link', 'teoraslider' ),
					'type'  => 'url',
				),
				array(
					'key'     => 'focus',
					'label'   => __( 'Focus', 'teoraslider' ),
					'type'    => 'select',
					'options' => array( array( 'center', __( 'Center', 'teoraslider' ) ), array( 'top', __( 'Top', 'teoraslider' ) ), array( 'bottom', __( 'Bottom', 'teoraslider' ) ), array( 'left', __( 'Left', 'teoraslider' ) ), array( 'right', __( 'Right', 'teoraslider' ) ) ),
					'default' => 'center',
				),
			),
			'help'      => __( 'Eyebrow: a short label above the headline. Focus: the part of the photo kept in view when it is cropped.', 'teoraslider' ),
			'default'   => array_map(
				function ( $d ) use ( $url ) {
					return array(
						'url'     => TEORA_URL . 'core/assets/demo/' . $d[0] . '.webp',
						'thumb'   => '',
						'w'       => 1738,
						'h'       => 905,
						'eyebrow' => $d[1],
						'title'   => $d[2],
						'text'    => $d[3],
						'button'  => $d[4],
						'link'    => '',
						'focus'   => $d[5],
					);
				},
				$teora_demo
			),
			'display'   => 'list',
			'thumb_fit' => 'cover',
			'add_label' => __( 'Add slides', 'teoraslider' ),
		),
		array(
			'key'     => 'align',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Text alignment', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'left', __( 'Left', 'teoraslider' ) ), array( 'center', __( 'Center', 'teoraslider' ) ), array( 'right', __( 'Right', 'teoraslider' ) ) ),
			'default' => 'center',
		),
		array(
			'key'     => 'valign',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Text position', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'top', __( 'Top', 'teoraslider' ) ), array( 'center', __( 'Middle', 'teoraslider' ) ), array( 'bottom', __( 'Bottom', 'teoraslider' ) ) ),
			'default' => 'center',
		),
		$teora_toggle( 'showArrows', __( 'Navigation', 'teoraslider' ), __( 'Arrows', 'teoraslider' ), true, __( 'Previous / next buttons on the sides.', 'teoraslider' ) ),
		$teora_toggle( 'showBullets', __( 'Navigation', 'teoraslider' ), __( 'Bullets', 'teoraslider' ), true ),
		array(
			'key'     => 'bulletStyle',
			'tab'     => 'content',
			'section' => __( 'Navigation', 'teoraslider' ),
			'label'   => __( 'Bullet style', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'lines', __( 'Lines', 'teoraslider' ) ), array( 'dots', __( 'Dots', 'teoraslider' ) ), array( 'numbers', __( 'Numbers', 'teoraslider' ) ) ),
			'default' => 'lines',
			'help'    => __( 'Lines: the current one fills until the next slide while autoplay runs.', 'teoraslider' ),
		),
		$teora_toggle( 'drag', __( 'Navigation', 'teoraslider' ), __( 'Drag / swipe', 'teoraslider' ), true ),
		array(
			'key'     => 'transition',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Transition', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'slide', __( 'Slide', 'teoraslider' ) ), array( 'vertical', __( 'Vertical', 'teoraslider' ) ), array( 'fade', __( 'Fade', 'teoraslider' ) ) ),
			'default' => 'slide',
		),
		array(
			'key'     => 'speed',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Transition speed', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0.3,
			'max'     => 2.5,
			'step'    => 0.1,
			'unit'    => 's',
			'default' => 0.9,
		),
		$teora_toggle( 'parallax', __( 'Slideshow', 'teoraslider' ), __( 'Parallax photo', 'teoraslider' ), true, __( 'The photo moves slower than the slide, for a sense of depth. Slide and Vertical only.', 'teoraslider' ) ),
		array(
			'key'     => 'textIntro',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Text entrance', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'rise', __( 'Rise', 'teoraslider' ) ), array( 'fade', __( 'Fade', 'teoraslider' ) ), array( 'none', __( 'None', 'teoraslider' ) ) ),
			'default' => 'rise',
			'help'    => __( 'How the text of each slide appears, one line after another.', 'teoraslider' ),
		),
		$teora_toggle( 'autoplay', __( 'Slideshow', 'teoraslider' ), __( 'Autoplay', 'teoraslider' ), true ),
		array(
			'key'     => 'interval',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Time per slide', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 2,
			'max'     => 20,
			'step'    => 0.5,
			'unit'    => 's',
			'default' => 6,
		),
		$teora_toggle( 'pauseOnHover', __( 'Slideshow', 'teoraslider' ), __( 'Pause on hover', 'teoraslider' ), true ),
		$teora_toggle( 'loop', __( 'Slideshow', 'teoraslider' ), __( 'Loop', 'teoraslider' ), true, __( 'After the last slide comes the first one again.', 'teoraslider' ) ),
		$teora_px( 'height', __( 'Size and spacing', 'teoraslider' ), __( 'Height', 'teoraslider' ), 280, 1200, 720, 600, 560 ),
		$teora_px( 'padding', __( 'Size and spacing', 'teoraslider' ), __( 'Padding', 'teoraslider' ), 12, 200, 96, 64, 24, array( 'help' => __( 'Space between the edges and the text. The arrows sit inside it.', 'teoraslider' ) ) ),
		$teora_px( 'textWidth', __( 'Size and spacing', 'teoraslider' ), __( 'Text width', 'teoraslider' ), 240, 1200, 640, 540, 480, array( 'help' => __( 'Maximum width of the text block.', 'teoraslider' ) ) ),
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
		array(
			'key'     => 'font',
			'tab'     => 'style',
			'section' => __( 'Typography', 'teoraslider' ),
			'label'   => __( 'Headline font', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'serif', __( 'Serif', 'teoraslider' ) ), array( 'sans', __( 'Sans', 'teoraslider' ) ), array( 'inherit', __( 'Theme', 'teoraslider' ) ) ),
			'default' => 'serif',
			'help'    => __( 'Theme uses the font of your site.', 'teoraslider' ),
		),
		$teora_px( 'titleSize', __( 'Typography', 'teoraslider' ), __( 'Headline size', 'teoraslider' ), 20, 160, 64, 50, 34 ),
		$teora_px( 'textSize', __( 'Typography', 'teoraslider' ), __( 'Text size', 'teoraslider' ), 12, 28, 18, 17, 15 ),
		array(
			'key'     => 'weight',
			'tab'     => 'style',
			'section' => __( 'Typography', 'teoraslider' ),
			'label'   => __( 'Headline weight', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( '300', __( 'Light', 'teoraslider' ) ), array( '400', __( 'Regular', 'teoraslider' ) ), array( '600', __( 'Semibold', 'teoraslider' ) ), array( '700', __( 'Bold', 'teoraslider' ) ) ),
			'default' => '400',
		),
		array(
			'key'     => 'eyebrowStyle',
			'tab'     => 'style',
			'section' => __( 'Typography', 'teoraslider' ),
			'label'   => __( 'Eyebrow style', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'plain', __( 'Plain', 'teoraslider' ) ), array( 'pill', __( 'Pill', 'teoraslider' ) ) ),
			'default' => 'plain',
			'help'    => __( 'Pill: the label in an outlined capsule.', 'teoraslider' ),
		),
		array(
			'key'     => 'buttonStyle',
			'tab'     => 'style',
			'section' => __( 'Typography', 'teoraslider' ),
			'label'   => __( 'Button style', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'solid', __( 'Solid', 'teoraslider' ) ), array( 'outline', __( 'Outline', 'teoraslider' ) ), array( 'link', __( 'Text + arrow', 'teoraslider' ) ) ),
			'default' => 'solid',
		),
		array(
			'key'     => 'buttonRadius',
			'tab'     => 'style',
			'section' => __( 'Typography', 'teoraslider' ),
			'label'   => __( 'Button radius', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 30,
			'step'    => 1,
			'unit'    => 'px',
			'default' => 30,
		),
		$teora_color( 'textColor', __( 'Text', 'teoraslider' ), '#FFFFFF' ),
		$teora_color( 'accent', __( 'Accent', 'teoraslider' ), '#F4C27A' ),
		$teora_color( 'buttonBg', __( 'Button', 'teoraslider' ), '#FFFFFF' ),
		$teora_color( 'buttonFg', __( 'Button text', 'teoraslider' ), '#111111' ),
		$teora_color( 'navColor', __( 'Arrows and bullets', 'teoraslider' ), '#FFFFFF' ),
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
			'default' => 20,
			'help'    => __( 'Even layer of the overlay color over every photo.', 'teoraslider' ),
		),
		array(
			'key'     => 'gradient',
			'tab'     => 'style',
			'section' => __( 'Overlay', 'teoraslider' ),
			'label'   => __( 'Gradient', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 100,
			'step'    => 1,
			'unit'    => '%',
			'default' => 50,
			'help'    => __( 'Shade on the side of the text, for legibility. Follows the text alignment.', 'teoraslider' ),
		),
		array(
			'key'     => 'overlayColor',
			'tab'     => 'style',
			'section' => __( 'Overlay', 'teoraslider' ),
			'label'   => __( 'Overlay color', 'teoraslider' ),
			'type'    => 'color',
			'default' => '#0B0B14',
		),
	),
);
