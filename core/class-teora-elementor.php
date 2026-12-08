<?php
/**
 * Registers a "TeoraSlider" category in Elementor and one widget per component that
 * ships an elementor-widget.php file.
 */

defined( 'ABSPATH' ) || exit;

class Teora_Elementor {

	public static function init() {
		add_action( 'elementor/elements/categories_registered', array( __CLASS__, 'category' ) );
		add_action( 'elementor/init', array( __CLASS__, 'hook_widgets' ) );
	}

	/** Elementor 3.5 renamed the widget hook; older versions only fire the legacy one. */
	public static function hook_widgets() {
		$legacy = defined( 'ELEMENTOR_VERSION' ) && version_compare( ELEMENTOR_VERSION, '3.5.0', '<' );
		add_action( $legacy ? 'elementor/widgets/widgets_registered' : 'elementor/widgets/register', array( __CLASS__, 'register' ) );
	}

	public static function category( $manager ) {
		$manager->add_category(
			'teora',
			array(
				'title' => 'TeoraSlider',
				'icon'  => 'eicon-apps',
			)
		);
	}

	public static function register( $manager ) {
		require_once TEORA_DIR . 'core/class-teora-elementor-widget.php';

		foreach ( Teora_Components::all() as $def ) {
			$file = $def['dir'] . 'elementor-widget.php';
			if ( empty( $def['elementor_class'] ) || ! file_exists( $file ) ) {
				continue;
			}
			// One broken widget must not hide the others.
			try {
				require_once $file;
				$widget = new $def['elementor_class']();
				if ( method_exists( $manager, 'register' ) ) {
					$manager->register( $widget );
				} else {
					$manager->register_widget_type( $widget );
				}
			} catch ( \Throwable $e ) {
				if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
					error_log( sprintf( 'TeoraSlider: could not register the Elementor widget "%s": %s', $def['slug'], $e->getMessage() ) ); // phpcs:ignore WordPress.PHP.DevelopmentFunctions
				}
			}
		}
	}
}
