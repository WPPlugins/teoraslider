<?php
/**
 * One dynamic block per component (teora/<slug>) in a "TeoraSlider" category.
 * The editor UI is core/assets/blocks.js; the front end uses the same render.
 */

defined( 'ABSPATH' ) || exit;

class Teora_Gutenberg {

	public static function init() {
		add_action( 'init', array( __CLASS__, 'register' ) );
		add_filter( 'block_categories_all', array( __CLASS__, 'category' ) );
	}

	public static function category( $categories ) {
		array_unshift(
			$categories,
			array(
				'slug'  => 'teora',
				'title' => 'TeoraSlider',
			)
		);
		return $categories;
	}

	public static function register() {
		$deps    = array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-i18n', 'teora' );
		$styles  = array(); // Component stylesheets, also loaded in the editor iframe.
		$clients = array();
		foreach ( array_keys( Teora_Components::all() ) as $slug ) {
			$deps[]    = Teora_Components::handle( $slug );
			$clients[] = Teora_Components::client( $slug );
			if ( Teora_Render::style_handle( $slug ) ) {
				$styles[] = Teora_Render::style_handle( $slug );
			}
		}

		wp_register_script( 'teora-blocks', TEORA_URL . 'core/assets/blocks.js', $deps, TEORA_VERSION, true );
		wp_set_script_translations( 'teora-blocks', 'teoraslider', Teora_I18n::path() );
		wp_add_inline_script(
			'teora-blocks',
			'window.TeoraBlocks = ' . wp_json_encode(
				array(
					'components'  => $clients,
					// The Styles tab of the block sidebar (InspectorControls group "styles") exists since 6.2.
					'stylesGroup' => version_compare( get_bloginfo( 'version' ), '6.2', '>=' ),
				)
			) . ';',
			'before'
		);
		wp_register_style( 'teora-blocks', TEORA_URL . 'core/assets/blocks.css', $styles, TEORA_VERSION );

		foreach ( array_keys( Teora_Components::all() ) as $slug ) {
			register_block_type(
				'teora/' . $slug,
				array(
					'api_version'     => 3,
					'editor_script'   => 'teora-blocks',
					'editor_style'    => 'teora-blocks',
					'category'        => 'teora',
					'supports'        => array(
						'align' => array( 'wide', 'full' ),
						'html'  => false,
					),
					'attributes'      => array(
						'config' => array(
							'type'    => 'object',
							'default' => Teora_Components::defaults( $slug ),
						),
					),
					'render_callback' => function ( $attributes ) use ( $slug ) {
						$config = Teora_Components::sanitize( $slug, $attributes['config'] ?? array() );
						return '<div ' . get_block_wrapper_attributes() . '>' . Teora_Render::render( $slug, $config ) . '</div>';
					},
				)
			);
		}
	}
}
