<?php
/**
 * Showcase Slider: a cover-flow style slider. One wide slide sits in the
 * centre and its neighbours peek in on both sides, smaller, dimmed and (with
 * Cover flow) turned in 3D. Only the centre slide shows its text, which glides
 * in when it arrives. Arrows, bullets, a click on a side slide, drag / swipe
 * and the keyboard move between slides.
 *
 * @var string $url Public URL of this folder, set by Teora_Components::load().
 */

defined( 'ABSPATH' ) || exit;

$teora_demo = array(
	array( 'shell-shore-1333x750', __( 'Stop 1', 'teoraslider' ), __( 'Morning shells on white sand', 'teoraslider' ), __( 'We started early, before the first swimmers, with the beach to ourselves.', 'teoraslider' ), 'center' ),
	array( 'sea-stacks-1333x750', __( 'Stop 2', 'teoraslider' ), __( 'Sea stacks in the grey light', 'teoraslider' ), __( 'Rock towers, low cloud and the sound of the tide coming in.', 'teoraslider' ), 'center' ),
	array( 'green-cliffs-1333x750', __( 'Stop 3', 'teoraslider' ), __( 'Along the green cliffs', 'teoraslider' ), __( 'A coastal trail with the ocean on one side all day long.', 'teoraslider' ), 'center' ),
	array( 'aerial-bay-1333x750', __( 'Stop 4', 'teoraslider' ), __( 'The bay from above', 'teoraslider' ), __( 'A short flight for a view of the whole curve of sand.', 'teoraslider' ), 'center' ),
	array( 'violet-dusk-1333x750', __( 'Stop 5', 'teoraslider' ), __( 'When the sky turned violet', 'teoraslider' ), __( 'The light went purple, and the beach went quiet.', 'teoraslider' ), 'center' ),
	array( 'palm-waves-1333x750', __( 'Stop 6', 'teoraslider' ), __( 'Waves under the palms', 'teoraslider' ), __( 'The last day, the biggest swell, and nowhere else to be.', 'teoraslider' ), 'center' ),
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

$teora_range = function ( $key, $section, $label, $min, $max, $step, $unit, $default, $help = '' ) {
	return array_filter(
		array(
			'key'     => $key,
			'tab'     => 'style',
			'section' => $section,
			'label'   => $label,
			'type'    => 'range',
			'min'     => $min,
			'max'     => $max,
			'step'    => $step,
			'unit'    => $unit,
			'default' => $default,
			'help'    => $help,
		),
		function ( $v ) {
			return '' !== $v;
		}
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
	'slug'            => 'showcase-slider',
	'name'            => __( 'Showcase Slider', 'teoraslider' ),
	'description'     => __( 'Cover-flow slider: a wide slide in the centre, its neighbours dimmed and turned on both sides. The centre slide shows its text; click a side slide, drag or use the arrows.', 'teoraslider' ),
	'thumbnail'       => $url . 'assets/preview.webp',
	'script'          => 'assets/showcase-slider.js',
	'keywords'        => array( 'showcase', 'coverflow', 'cover flow', 'slider', 'carousel', '3d', 'center mode', 'swipe' ),
	'block_icon'      => 'slides',
	'elementor_icon'  => 'eicon-slider-album',
	'elementor_class' => 'Teora_Elementor_Showcase_Slider',
	'section_order'   => array( __( 'Slides', 'teoraslider' ), __( 'Layout', 'teoraslider' ), __( 'Navigation', 'teoraslider' ), __( 'Slideshow', 'teoraslider' ) ),
	'sections'        => array(
		__( 'Slides', 'teoraslider' )           => array(
			'desc' => __( 'One photo per slide with its own text. Drag to reorder. Leave a field empty to hide it.', 'teoraslider' ),
			'meta' => 'count',
		),
		__( 'Navigation', 'teoraslider' )       => array(
			'desc' => __( 'How visitors move between slides. The keyboard arrows always work.', 'teoraslider' ),
		),
		__( 'Slideshow', 'teoraslider' )        => array(
			'desc' => __( 'Effect, transition and autoplay.', 'teoraslider' ),
		),
		__( 'Size and spacing', 'teoraslider' ) => array(
			'desc' => __( 'Settings for the device selected in the preview.', 'teoraslider' ),
			'meta' => 'device',
		),
		__( 'Side slides', 'teoraslider' )      => array(
			'desc' => __( 'The slides around the centre one.', 'teoraslider' ),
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
					'key'   => 'label',
					'label' => __( 'Label', 'teoraslider' ),
				),
				array(
					'key'   => 'title',
					'label' => __( 'Title', 'teoraslider' ),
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
					'label' => __( 'Link', 'teoraslider' ),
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
			'help'      => __( 'Label: a bold prefix before the title (e.g. "Day 1:"). Link: used by the button, or by the whole centre slide when there is no button text. Focus: the part of the photo kept in view.', 'teoraslider' ),
			'default'   => array_map(
				function ( $d ) use ( $url ) {
					return array(
						'url'    => TEORA_URL . 'core/assets/demo/' . $d[0] . '.webp',
						'thumb'  => '',
						'w'      => 1609,
						'h'      => 905,
						'label'  => $d[1],
						'title'  => $d[2],
						'text'   => $d[3],
						'button' => '',
						'link'   => '',
						'focus'  => $d[4],
					);
				},
				$teora_demo
			),
			'display'   => 'list',
			'thumb_fit' => 'cover',
			'add_label' => __( 'Add slides', 'teoraslider' ),
		),
		array(
			'key'     => 'textAlign',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Text alignment', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'left', __( 'Left', 'teoraslider' ) ), array( 'center', __( 'Center', 'teoraslider' ) ) ),
			'default' => 'center',
		),
		array(
			'key'     => 'textPlace',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Text position', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'bottom', __( 'Bottom', 'teoraslider' ) ), array( 'center', __( 'Middle', 'teoraslider' ) ) ),
			'default' => 'center',
		),
		$teora_toggle( 'showArrows', __( 'Navigation', 'teoraslider' ), __( 'Arrows', 'teoraslider' ), true ),
		array(
			'key'     => 'arrowPlace',
			'tab'     => 'content',
			'section' => __( 'Navigation', 'teoraslider' ),
			'label'   => __( 'Arrow position', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'slide', __( 'On the slide', 'teoraslider' ) ), array( 'edges', __( 'Screen edges', 'teoraslider' ) ) ),
			'default' => 'slide',
			'help'    => __( 'On the slide: on the edges of the centre slide.', 'teoraslider' ),
		),
		$teora_toggle( 'showBullets', __( 'Navigation', 'teoraslider' ), __( 'Bullets', 'teoraslider' ), true ),
		array(
			'key'     => 'bulletStyle',
			'tab'     => 'content',
			'section' => __( 'Navigation', 'teoraslider' ),
			'label'   => __( 'Bullet style', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'lines', __( 'Lines', 'teoraslider' ) ), array( 'dots', __( 'Dots', 'teoraslider' ) ), array( 'numbers', __( 'Numbers', 'teoraslider' ) ) ),
			'default' => 'dots',
			'help'    => __( 'Lines: the current one fills until the next slide while autoplay runs.', 'teoraslider' ),
		),
		$teora_toggle( 'clickSides', __( 'Navigation', 'teoraslider' ), __( 'Click side slides', 'teoraslider' ), true, __( 'A click on a side slide brings it to the centre.', 'teoraslider' ) ),
		$teora_toggle( 'drag', __( 'Navigation', 'teoraslider' ), __( 'Drag / swipe', 'teoraslider' ), true ),
		array(
			'key'     => 'effect',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Effect', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'coverflow', __( 'Cover flow', 'teoraslider' ) ), array( 'flat', __( 'Flat', 'teoraslider' ) ) ),
			'default' => 'coverflow',
			'help'    => __( 'Cover flow turns the side slides in 3D. Flat only shrinks and dims them.', 'teoraslider' ),
		),
		array(
			'key'     => 'speed',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Transition speed', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0.3,
			'max'     => 2,
			'step'    => 0.1,
			'unit'    => 's',
			'default' => 0.8,
		),
		array(
			'key'     => 'textIntro',
			'tab'     => 'content',
			'section' => __( 'Slideshow', 'teoraslider' ),
			'label'   => __( 'Text entrance', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'glide', __( 'Glide', 'teoraslider' ) ), array( 'rise', __( 'Rise', 'teoraslider' ) ), array( 'fade', __( 'Fade', 'teoraslider' ) ), array( 'none', __( 'None', 'teoraslider' ) ) ),
			'default' => 'glide',
			'help'    => __( 'Glide: the text slides in from the side. Rise: from below.', 'teoraslider' ),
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
			'default' => 5,
		),
		$teora_toggle( 'pauseOnHover', __( 'Slideshow', 'teoraslider' ), __( 'Pause on hover', 'teoraslider' ), true ),
		$teora_toggle( 'loop', __( 'Slideshow', 'teoraslider' ), __( 'Loop', 'teoraslider' ), true, __( 'After the last slide comes the first one again, and both sides are always filled.', 'teoraslider' ) ),
		$teora_px( 'height', __( 'Size and spacing', 'teoraslider' ), __( 'Height', 'teoraslider' ), 240, 1000, 600, 500, 420 ),
		array(
			'key'        => 'slideWidth',
			'tab'        => 'style',
			'section'    => __( 'Size and spacing', 'teoraslider' ),
			'label'      => __( 'Centre slide width', 'teoraslider' ),
			'type'       => 'range',
			'min'        => 30,
			'max'        => 100,
			'step'       => 1,
			'unit'       => '%',
			'responsive' => true,
			'default'    => array(
				'desktop' => 62,
				'tablet'  => 72,
				'phone'   => 84,
			),
			'help'       => __( 'Share of the width taken by the centre slide; the rest shows its neighbours.', 'teoraslider' ),
		),
		$teora_px( 'gap', __( 'Size and spacing', 'teoraslider' ), __( 'Gap', 'teoraslider' ), 0, 80, 24, 18, 10 ),
		$teora_px( 'vpad', __( 'Size and spacing', 'teoraslider' ), __( 'Vertical padding', 'teoraslider' ), 0, 120, 32, 28, 20, array( 'help' => __( 'Space above and below the slides. The bullets sit in the bottom one.', 'teoraslider' ) ) ),
		$teora_range( 'radius', __( 'Size and spacing', 'teoraslider' ), __( 'Corner radius', 'teoraslider' ), 0, 40, 1, 'px', 14 ),
		$teora_range( 'sideScale', __( 'Side slides', 'teoraslider' ), __( 'Size', 'teoraslider' ), 50, 100, 1, '%', 82, __( 'Size of the side slides compared with the centre one.', 'teoraslider' ) ),
		$teora_range( 'sideDim', __( 'Side slides', 'teoraslider' ), __( 'Dim', 'teoraslider' ), 0, 90, 1, '%', 55, __( 'How much the side slides fade into the background.', 'teoraslider' ) ),
		$teora_range( 'tilt', __( 'Side slides', 'teoraslider' ), __( 'Turn', 'teoraslider' ), 0, 60, 1, '°', 30, __( 'Angle of the side slides. Cover flow only.', 'teoraslider' ) ),
		$teora_range( 'shadow', __( 'Side slides', 'teoraslider' ), __( 'Shadow', 'teoraslider' ), 0, 100, 1, '%', 40, __( 'Shadow under the slides.', 'teoraslider' ) ),
		array(
			'key'     => 'font',
			'tab'     => 'style',
			'section' => __( 'Typography', 'teoraslider' ),
			'label'   => __( 'Title font', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'sans', __( 'Sans', 'teoraslider' ) ), array( 'serif', __( 'Serif', 'teoraslider' ) ), array( 'inherit', __( 'Theme', 'teoraslider' ) ) ),
			'default' => 'sans',
			'help'    => __( 'Theme uses the font of your site.', 'teoraslider' ),
		),
		$teora_px( 'titleSize', __( 'Typography', 'teoraslider' ), __( 'Title size', 'teoraslider' ), 14, 80, 30, 25, 19 ),
		$teora_px( 'textSize', __( 'Typography', 'teoraslider' ), __( 'Text size', 'teoraslider' ), 11, 24, 16, 15, 13 ),
		array(
			'key'     => 'weight',
			'tab'     => 'style',
			'section' => __( 'Typography', 'teoraslider' ),
			'label'   => __( 'Title weight', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( '300', __( 'Light', 'teoraslider' ) ), array( '400', __( 'Regular', 'teoraslider' ) ), array( '500', __( 'Medium', 'teoraslider' ) ), array( '700', __( 'Bold', 'teoraslider' ) ) ),
			'default' => '400',
			'help'    => __( 'The label before the title is always bold.', 'teoraslider' ),
		),
		array_merge(
			$teora_color( 'background', __( 'Background', 'teoraslider' ), '' ),
			array(
				'empty' => true,
				'help'  => __( 'Empty: no background, the page shows through and the side slides fade instead.', 'teoraslider' ),
			)
		),
		$teora_color( 'textColor', __( 'Text', 'teoraslider' ), '#FFFFFF' ),
		$teora_color( 'accent', __( 'Label', 'teoraslider' ), '#FFFFFF' ),
		$teora_color( 'buttonBg', __( 'Button', 'teoraslider' ), '#FFFFFF' ),
		$teora_color( 'buttonFg', __( 'Button text', 'teoraslider' ), '#111111' ),
		$teora_color( 'navColor', __( 'Arrows and bullets', 'teoraslider' ), '#111111' ),
		$teora_range( 'gradient', __( 'Text shade', 'teoraslider' ), __( 'Strength', 'teoraslider' ), 0, 100, 1, '%', 75, __( 'Dark gradient behind the text of the centre slide, for legibility.', 'teoraslider' ) ),
		array(
			'key'     => 'overlayColor',
			'tab'     => 'style',
			'section' => __( 'Text shade', 'teoraslider' ),
			'label'   => __( 'Shade color', 'teoraslider' ),
			'type'    => 'color',
			'default' => '#000000',
		),
	),
);
