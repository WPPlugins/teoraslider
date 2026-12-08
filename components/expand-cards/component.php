<?php
/**
 * Expand Cards: a row of image cards where the selected one grows wide and
 * shows its category, headline, description and button while the others stay
 * narrow. On phones it becomes a vertical accordion. Each card can link
 * somewhere; once open, the whole card is the link.
 *
 * @var string $url Public URL of this folder, set by Teora_Components::load().
 */

defined( 'ABSPATH' ) || exit;

$teora_demo = array(
	array( 'sea-stacks-1440x750', 1738, 905, __( 'Pacific coast', 'teoraslider' ), __( 'Walk the edge of the continent', 'teoraslider' ), __( 'Sea stacks, tide pools and a fog that lifts by noon. Guided coastal hikes run all year.', 'teoraslider' ), 'right', '#24292E' ),
	array( 'green-cliffs-1440x750', 1738, 905, __( 'Highlands', 'teoraslider' ), __( 'Cliffs that drop into the sea', 'teoraslider' ), __( 'Trails above the surf, with views that stretch for miles on a clear day.', 'teoraslider' ), 'left', '#1F3A2A' ),
	array( 'hidden-cove-1440x750', 1738, 905, __( 'Mediterranean', 'teoraslider' ), __( 'Swim where the boats cannot reach', 'teoraslider' ), __( 'Clear water, white rock and a beach you share with almost no one.', 'teoraslider' ), 'center', '#1E3A3A' ),
	array( 'pier-sunset-1440x750', 1738, 905, __( 'Sunsets', 'teoraslider' ), __( 'End every day on the pier', 'teoraslider' ), __( 'Front-row seats for the evening show, every night of your stay.', 'teoraslider' ), 'right', '#3A221E' ),
	array( 'moonlit-shore-1440x750', 1738, 905, __( 'Night tours', 'teoraslider' ), __( 'The beach after dark', 'teoraslider' ), __( 'Guided walks under the full moon, when the shore turns silver and quiet.', 'teoraslider' ), 'right', '#1A1E33' ),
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

return array(
	'slug'            => 'expand-cards',
	'name'            => __( 'Expand Cards', 'teoraslider' ),
	'description'     => __( 'Expanding image cards: the selected card grows wide and reveals its headline, text and button. A vertical accordion on phones.', 'teoraslider' ),
	'thumbnail'       => $url . 'assets/preview.webp',
	'script'          => 'assets/expand-cards.js',
	'keywords'        => array( 'cards', 'accordion', 'expand', 'image', 'audience', 'features', 'hover' ),
	'block_icon'      => 'columns',
	'elementor_icon'  => 'eicon-accordion',
	'elementor_class' => 'Teora_Elementor_Expand_Cards',
	'sections'        => array(
		__( 'Cards', 'teoraslider' )            => array(
			'desc' => __( 'Order of the cards. Drag to reorder.', 'teoraslider' ),
			'meta' => 'count',
		),
		__( 'Size and spacing', 'teoraslider' ) => array(
			'desc' => __( 'Settings for the device selected in the preview.', 'teoraslider' ),
			'meta' => 'device',
		),
		__( 'Text', 'teoraslider' )             => array(
			'desc' => __( 'Sizes for the device selected in the preview.', 'teoraslider' ),
			'meta' => 'device',
		),
	),
	'controls'        => array(
		array(
			'key'       => 'cards',
			'tab'       => 'content',
			'section'   => __( 'Cards', 'teoraslider' ),
			'label'     => __( 'Cards', 'teoraslider' ),
			'type'      => 'gallery',
			'fields'    => array(
				array(
					'key'   => 'category',
					'label' => __( 'Category', 'teoraslider' ),
				),
				array(
					'key'   => 'title',
					'label' => __( 'Headline', 'teoraslider' ),
				),
				array(
					'key'   => 'text',
					'label' => __( 'Description', 'teoraslider' ),
				),
				array(
					'key'   => 'cta',
					'label' => __( 'Button label', 'teoraslider' ),
				),
				array(
					'key'   => 'link',
					'label' => __( 'Link', 'teoraslider' ),
					'type'  => 'url',
				),
				array(
					'key'   => 'tint',
					'label' => __( 'Tint', 'teoraslider' ),
					'type'  => 'color',
				),
				array(
					'key'     => 'focus',
					'label'   => __( 'Focus', 'teoraslider' ),
					'type'    => 'select',
					'options' => array( array( 'center', __( 'Center', 'teoraslider' ) ), array( 'top', __( 'Top', 'teoraslider' ) ), array( 'bottom', __( 'Bottom', 'teoraslider' ) ), array( 'left', __( 'Left', 'teoraslider' ) ), array( 'right', __( 'Right', 'teoraslider' ) ) ),
					'default' => 'center',
				),
			),
			'help'      => __( 'With a link, the open card is a link as a whole. Tint: a color laid over the photo (strength in the Style tab). Focus: the part of the photo kept in view when the card is narrow.', 'teoraslider' ),
			'default'   => array_map(
				function ( $d ) use ( $url ) {
					return array(
						'url'      => TEORA_URL . 'core/assets/demo/' . $d[0] . '.webp',
						'thumb'    => '',
						'w'        => $d[1],
						'h'        => $d[2],
						'category' => $d[3],
						'title'    => $d[4],
						'text'     => $d[5],
						'cta'      => 'Learn more',
						'link'     => '',
						'tint'     => $d[7],
						'focus'    => $d[6],
					);
				},
				$teora_demo
			),
			'display'   => 'list',
			'thumb_fit' => 'cover',
			'add_label' => __( 'Add cards', 'teoraslider' ),
		),
		array(
			'key'        => 'layout',
			'tab'        => 'content',
			'section'    => __( 'Layout', 'teoraslider' ),
			'label'      => __( 'Layout', 'teoraslider' ),
			'type'       => 'segment',
			'options'    => array( array( 'row', __( 'Row', 'teoraslider' ) ), array( 'stack', __( 'Accordion', 'teoraslider' ) ) ),
			'responsive' => true,
			'help'       => __( 'Row: cards side by side, the open one wider. Accordion: cards stacked, the open one taller.', 'teoraslider' ),
			'default'    => array(
				'desktop' => 'row',
				'tablet'  => 'row',
				'phone'   => 'stack',
			),
		),
		array(
			'key'     => 'trigger',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Open on', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( 'click', __( 'Click', 'teoraslider' ) ), array( 'hover', __( 'Hover', 'teoraslider' ) ) ),
			'default' => 'click',
			'help'    => __( 'Hover only applies to mouse; touch screens always open on tap.', 'teoraslider' ),
		),
		array(
			'key'     => 'start',
			'tab'     => 'content',
			'section' => __( 'Layout', 'teoraslider' ),
			'label'   => __( 'Open first', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 1,
			'max'     => 12,
			'step'    => 1,
			'unit'    => '',
			'default' => 1,
			'help'    => __( 'Number of the card that starts open.', 'teoraslider' ),
		),
		$teora_px( 'height', __( 'Height', 'teoraslider' ), 200, 1000, 560, 480, 420, array( 'help' => __( 'Row: height of the cards. Accordion: height of the open card.', 'teoraslider' ) ) ),
		array(
			'key'        => 'activeWidth',
			'tab'        => 'style',
			'section'    => __( 'Size and spacing', 'teoraslider' ),
			'label'      => __( 'Open card width', 'teoraslider' ),
			'type'       => 'range',
			'min'        => 25,
			'max'        => 85,
			'step'       => 1,
			'unit'       => '%',
			'responsive' => true,
			'help'       => __( 'Row layout. Share of the row taken by the open card.', 'teoraslider' ),
			'default'    => array(
				'desktop' => 52,
				'tablet'  => 56,
				'phone'   => 60,
			),
		),
		$teora_px( 'closedHeight', __( 'Closed card height', 'teoraslider' ), 48, 240, 96, 88, 76, array( 'help' => __( 'Accordion layout.', 'teoraslider' ) ) ),
		$teora_px( 'gap', __( 'Gap', 'teoraslider' ), 0, 48, 12, 10, 8 ),
		$teora_px( 'padding', __( 'Inner padding', 'teoraslider' ), 8, 64, 32, 28, 20 ),
		array(
			'key'     => 'radius',
			'tab'     => 'style',
			'section' => __( 'Card style', 'teoraslider' ),
			'label'   => __( 'Corner radius', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 48,
			'step'    => 1,
			'unit'    => 'px',
			'default' => 20,
		),
		array(
			'key'     => 'tintStrength',
			'tab'     => 'style',
			'section' => __( 'Card style', 'teoraslider' ),
			'label'   => __( 'Tint strength', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 100,
			'step'    => 1,
			'unit'    => '%',
			'default' => 45,
			'help'    => __( 'How strongly the card tint covers closed cards. The open card shows half of it.', 'teoraslider' ),
		),
		array(
			'key'     => 'shade',
			'tab'     => 'style',
			'section' => __( 'Card style', 'teoraslider' ),
			'label'   => __( 'Bottom shade', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 100,
			'step'    => 1,
			'unit'    => '%',
			'default' => 60,
			'help'    => __( 'Dark gradient behind the text, for legibility.', 'teoraslider' ),
		),
		$teora_px( 'titleSize', __( 'Headline size', 'teoraslider' ), 16, 96, 40, 34, 26, array( 'section' => __( 'Text', 'teoraslider' ) ) ),
		$teora_px( 'textSize', __( 'Description size', 'teoraslider' ), 11, 24, 16, 15, 14, array( 'section' => __( 'Text', 'teoraslider' ) ) ),
		array(
			'key'     => 'weight',
			'tab'     => 'style',
			'section' => __( 'Text', 'teoraslider' ),
			'label'   => __( 'Headline weight', 'teoraslider' ),
			'type'    => 'segment',
			'options' => array( array( '400', __( 'Regular', 'teoraslider' ) ), array( '500', __( 'Medium', 'teoraslider' ) ), array( '700', __( 'Bold', 'teoraslider' ) ) ),
			'default' => '500',
		),
		array(
			'key'     => 'textColor',
			'tab'     => 'style',
			'section' => __( 'Colors', 'teoraslider' ),
			'label'   => __( 'Text', 'teoraslider' ),
			'type'    => 'color',
			'default' => '#FFFFFF',
		),
		array(
			'key'     => 'buttonBg',
			'tab'     => 'style',
			'section' => __( 'Colors', 'teoraslider' ),
			'label'   => __( 'Button', 'teoraslider' ),
			'type'    => 'color',
			'default' => '#FFFFFF',
		),
		array(
			'key'     => 'buttonText',
			'tab'     => 'style',
			'section' => __( 'Colors', 'teoraslider' ),
			'label'   => __( 'Button text', 'teoraslider' ),
			'type'    => 'color',
			'default' => '#111111',
		),
		array(
			'key'     => 'speed',
			'tab'     => 'content',
			'section' => __( 'Motion', 'teoraslider' ),
			'label'   => __( 'Animation speed', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0.2,
			'max'     => 2,
			'step'    => 0.05,
			'unit'    => 's',
			'default' => 0.7,
		),
		array(
			'key'     => 'zoom',
			'tab'     => 'content',
			'section' => __( 'Motion', 'teoraslider' ),
			'label'   => __( 'Image zoom', 'teoraslider' ),
			'type'    => 'range',
			'min'     => 0,
			'max'     => 40,
			'step'    => 1,
			'unit'    => '%',
			'default' => 12,
			'help'    => __( 'Closed cards show the photo zoomed in by this much; opening a card eases it back out.', 'teoraslider' ),
		),
	),
);
