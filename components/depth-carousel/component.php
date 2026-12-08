<?php
/**
 * Depth Carousel: a continuous 3D carousel. Cards turn toward the centre,
 * shrink and move back in depth with their distance from it; the strip is
 * dragged, swiped or scrolled with momentum and can settle on a card. Both
 * edges are covered by a frosted blur that keeps the eye on the centre.
 *
 * @var string $url Public URL of this folder, set by Teora_Components::load().
 */

defined( 'ABSPATH' ) || exit;

$teora_demo = array(
	array( 'palm-sunset-500x750', 603, 905, __( 'Palm Sunset', 'teoraslider' ), __( 'Caribbean · Dusk', 'teoraslider' ), 'center' ),
	array( 'green-cliffs-500x750', 603, 905, __( 'Green Cliffs', 'teoraslider' ), __( 'Coastline', 'teoraslider' ), 'center' ),
	array( 'shell-shore-500x750', 603, 905, __( 'Shells', 'teoraslider' ), __( 'Still life', 'teoraslider' ), 'center' ),
	array( 'pier-sunset-500x750', 603, 905, __( 'The Pier', 'teoraslider' ), __( 'Golden hour', 'teoraslider' ), 'center' ),
	array( 'sea-stacks-500x750', 603, 905, __( 'Sea Stacks', 'teoraslider' ), __( 'Pacific coast', 'teoraslider' ), 'center' ),
	array( 'palm-waves-500x750', 603, 905, __( 'Breakers', 'teoraslider' ), __( 'Surf', 'teoraslider' ), 'center' ),
	array( 'hidden-cove-900x750', 1086, 905, __( 'Hidden Cove', 'teoraslider' ), __( 'Mediterranean', 'teoraslider' ), 'center' ),
	array( 'moonlit-shore-1125x750', 1358, 905, __( 'Moonlight', 'teoraslider' ), __( 'Night', 'teoraslider' ), 'center' ),
);

$teora_px = function ( $key, $label, $min, $max, $d, $t, $p, $extra = array() ) {
	return array_merge(
		array(
			'key'        => $key,
			'tab'        => 'style',
			'section'    => __( 'Size and spacing', 'teoraslider' ),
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

$teora_range = function ( $key, $section, $label, $min, $max, $step, $unit, $default, $extra = array() ) {
	return array_merge(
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
		),
		$extra
	);
};

return array(
	'slug'            => 'depth-carousel',
	'name'            => __( 'Depth Carousel', 'teoraslider' ),
	'description'     => __( '3D carousel with momentum: cards turn, shrink and move back with their distance from the centre, and the edges fade under a frosted blur. Drag, swipe or scroll it.', 'teoraslider' ),
	'thumbnail'       => $url . 'assets/preview.webp',
	'script'          => 'assets/depth-carousel.js',
	'keywords'        => array( 'carousel', '3d', 'coverflow', 'blur', 'slider', 'drag', 'gallery' ),
	'block_icon'      => 'images-alt2',
	'elementor_icon'  => 'eicon-media-carousel',
	'elementor_class' => 'Teora_Elementor_Depth_Carousel',
	'section_order'   => array( __( 'Slides', 'teoraslider' ), __( 'Layout', 'teoraslider' ), __( 'Motion', 'teoraslider' ), __( 'Size and spacing', 'teoraslider' ), __( 'Cards', 'teoraslider' ), __( 'Captions', 'teoraslider' ), __( 'Depth', 'teoraslider' ), __( 'Edge blur', 'teoraslider' ) ),
	'sections'        => array(
		__( 'Slides', 'teoraslider' )           => array(
			'desc' => __( 'Order of the cards. Drag to reorder.', 'teoraslider' ),
			'meta' => 'count',
		),
		__( 'Size and spacing', 'teoraslider' ) => array(
			'desc' => __( 'Settings for the device selected in the preview.', 'teoraslider' ),
			'meta' => 'device',
		),
		__( 'Depth', 'teoraslider' )            => array(
			'desc' => __( 'How the cards change with their distance from the centre.', 'teoraslider' ),
		),
		__( 'Edge blur', 'teoraslider' )        => array(
			'desc' => __( 'Frosted blur over both edges of the carousel.', 'teoraslider' ),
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
					'label' => __( 'Title', 'teoraslider' ),
				),
				array(
					'key'   => 'subtitle',
					'label' => __( 'Subtitle', 'teoraslider' ),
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
			'help'      => __( 'Links open from the card in the centre; clicking a side card brings it to the centre. Focus: the part of the photo kept in view.', 'teoraslider' ),
			'default'   => array_map(
				function ( $d ) use ( $url ) {
					return array(
						'url'      => TEORA_URL . 'core/assets/demo/' . $d[0] . '.webp',
						'thumb'    => '',
						'w'        => $d[1],
						'h'        => $d[2],
						'title'    => $d[3],
						'subtitle' => $d[4],
						'link'     => '',
						'focus'    => $d[5],
					);
				},
				$teora_demo
			),
			'display'   => 'list',
			'thumb_fit' => 'cover',
			'add_label' => __( 'Add slides', 'teoraslider' ),
		),
		array(
			'key'     => 'loop',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Loop', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => true,
			'help'    => __( 'Endless strip. Works best with 5 cards or more.', 'teoraslider' ),
		),
		array(
			'key'     => 'start',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Start at', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 1,
			'max'     => 20,
			'step'    => 1,
			'unit'    => '',
			'default' => 1,
			'help'    => __( 'Number of the card in the centre at first.', 'teoraslider' ),
		),
		array(
			'key'     => 'captions',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Captions', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => true,
			'help'    => __( 'Title and subtitle on the card in the centre.', 'teoraslider' ),
		),
		array(
			'key'     => 'arrows',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Arrows', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => false,
		),
		$teora_px( 'height', __( 'Height', 'teoraslider' ), 240, 1000, 560, 480, 420 ),
		array(
			'key'        => 'ratio',
			'tab'        => 'style',
			'section'    => __( 'Size and spacing', 'teoraslider' ),
			'label'      => __( 'Card ratio', 'teoraslider' ),
			'type'       => 'segment',
			'options'    => array( array( '2:3', __( '2:3', 'teoraslider' ) ), array( '3:4', __( '3:4', 'teoraslider' ) ), array( '4:5', __( '4:5', 'teoraslider' ) ), array( '1:1', __( '1:1', 'teoraslider' ) ), array( '4:3', __( '4:3', 'teoraslider' ) ), array( '16:9', __( '16:9', 'teoraslider' ) ) ),
			'responsive' => true,
			'help'       => __( 'Width to height. The card takes most of the height.', 'teoraslider' ),
			'default'    => array(
				'desktop' => '3:4',
				'tablet'  => '3:4',
				'phone'   => '2:3',
			),
		),
		$teora_px( 'gap', __( 'Gap', 'teoraslider' ), -120, 120, 24, 20, 12, array( 'help' => __( 'Space between cards. Negative values overlap them.', 'teoraslider' ) ) ),
		$teora_range( 'perspective', __( 'Depth', 'teoraslider' ), __( 'Perspective', 'teoraslider' ), 300, 3000, 50, 'px', 1200, array( 'help' => __( 'Lower values exaggerate the 3D.', 'teoraslider' ) ) ),
		$teora_range( 'rotation', __( 'Depth', 'teoraslider' ), __( 'Rotation', 'teoraslider' ), 0, 75, 1, 'deg', 32, array( 'help' => __( 'How much the side cards turn toward the centre.', 'teoraslider' ) ) ),
		$teora_range( 'sideScale', __( 'Depth', 'teoraslider' ), __( 'Side scale', 'teoraslider' ), 50, 100, 1, '%', 84, array( 'help' => __( 'Size of each card relative to the one closer to the centre.', 'teoraslider' ) ) ),
		$teora_range( 'depth', __( 'Depth', 'teoraslider' ), __( 'Depth', 'teoraslider' ), 0, 600, 10, 'px', 140, array( 'help' => __( 'How far back each step from the centre goes.', 'teoraslider' ) ) ),
		$teora_range( 'dim', __( 'Depth', 'teoraslider' ), __( 'Side dimming', 'teoraslider' ), 0, 90, 1, '%', 30 ),
		$teora_range( 'blur', __( 'Edge blur', 'teoraslider' ), __( 'Blur', 'teoraslider' ), 0, 40, 1, 'px', 12 ),
		$teora_range(
			'blurWidth',
			__( 'Edge blur', 'teoraslider' ),
			__( 'Width', 'teoraslider' ),
			0,
			45,
			1,
			'%',
			20,
			array(
				'responsive' => true,
				'help'       => __( 'Width of each blurred edge, relative to the carousel.', 'teoraslider' ),
				'default'    => array(
					'desktop' => 20,
					'tablet'  => 18,
					'phone'   => 12,
				),
			)
		),
		$teora_range( 'radius', __( 'Cards', 'teoraslider' ), __( 'Corner radius', 'teoraslider' ), 0, 48, 1, 'px', 18 ),
		array(
			'key'     => 'shadow',
			'tab'     => 'style',
			'section' => __( 'Cards', 'teoraslider' ),
			'label'   => __( 'Shadow', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => true,
		),
		$teora_px( 'titleSize', __( 'Title size', 'teoraslider' ), 14, 64, 26, 22, 20, array( 'section' => __( 'Captions', 'teoraslider' ) ) ),
		array(
			'key'     => 'textColor',
			'tab'     => 'style',
			'section' => __( 'Captions', 'teoraslider' ),
			'label'   => __( 'Text', 'teoraslider' ),
			'type'    => 'color',
			'default' => '#FFFFFF',
		),
		array(
			'key'     => 'snap',
			'tab'     => 'content',
			'section' => __( 'Motion', 'teoraslider' ),
			'label'   => __( 'Snap to cards', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => true,
			'help'    => __( 'Always settle with a card in the centre. Off: the strip glides freely.', 'teoraslider' ),
		),
		array(
			'key'     => 'momentum',
			'tab'     => 'content',
			'section' => __( 'Motion', 'teoraslider' ),
			'label'   => __( 'Momentum', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 1.5,
			'step'    => 0.05,
			'unit'    => 's',
			'default' => 0.45,
			'help'    => __( 'How long the strip keeps gliding after a flick. 0 stops it where you let go.', 'teoraslider' ),
		),
		array(
			'key'     => 'settle',
			'tab'     => 'content',
			'section' => __( 'Motion', 'teoraslider' ),
			'label'   => __( 'Settle speed', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0.2,
			'max'     => 2,
			'step'    => 0.05,
			'unit'    => 's',
			'default' => 0.8,
			'help'    => __( 'Time to reach a card after a click, an arrow or a snap.', 'teoraslider' ),
		),
		array(
			'key'     => 'wheel',
			'tab'     => 'content',
			'section' => __( 'Motion', 'teoraslider' ),
			'label'   => __( 'Mouse wheel', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => false,
			'help'    => __( 'The vertical wheel moves the carousel too (at the ends without Loop the page scrolls again). Horizontal trackpad scrolling always works.', 'teoraslider' ),
		),
		array(
			'key'     => 'autoplay',
			'tab'     => 'content',
			'section' => __( 'Motion', 'teoraslider' ),
			'label'   => __( 'Autoplay', 'teoraslider' ),
			'type'    => 'toggle',
			'default' => false,
			'help'    => __( 'Pauses while the cursor is over it and when off screen.', 'teoraslider' ),
		),
		array(
			'key'     => 'interval',
			'tab'     => 'content',
			'section' => __( 'Motion', 'teoraslider' ),
			'label'   => __( 'Interval', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 1.5,
			'max'     => 15,
			'step'    => 0.5,
			'unit'    => 's',
			'default' => 3.5,
			'show_if' => array( 'autoplay', true ),
		),
	),
);
