<?php
/**
 * Plugin Name:       TeoraSlider – Sliders, Carousels & Galleries
 * Plugin URI:        https://wordpress.org/plugins/teoraslider/
 * Description:       Gallery of visual components. Create instances for shortcodes or use them as Gutenberg blocks and Elementor widgets.
 * Version:           1.13.2
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Teora
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       teoraslider
 * Domain Path:       /languages
 */

defined( 'ABSPATH' ) || exit;

define( 'TEORA_VERSION', '1.13.2' );
define( 'TEORA_FILE', __FILE__ );
define( 'TEORA_DIR', plugin_dir_path( __FILE__ ) );
define( 'TEORA_URL', plugin_dir_url( __FILE__ ) );

require_once TEORA_DIR . 'core/class-teora-i18n.php';
require_once TEORA_DIR . 'core/class-teora-components.php';
require_once TEORA_DIR . 'core/class-teora-instances.php';
require_once TEORA_DIR . 'core/class-teora-render.php';
require_once TEORA_DIR . 'core/class-teora-fallback.php';
require_once TEORA_DIR . 'core/class-teora-compat.php';
require_once TEORA_DIR . 'core/class-teora-shortcodes.php';
require_once TEORA_DIR . 'core/class-teora-admin.php';
require_once TEORA_DIR . 'core/class-teora-transfer.php';
require_once TEORA_DIR . 'core/class-teora-gutenberg.php';
require_once TEORA_DIR . 'core/class-teora-elementor.php';

Teora_I18n::init();
Teora_Components::init();
Teora_Instances::init();
Teora_Render::init();
Teora_Compat::init();
Teora_Shortcodes::init();
Teora_Admin::init();
Teora_Transfer::init();
Teora_Gutenberg::init();
Teora_Elementor::init();
