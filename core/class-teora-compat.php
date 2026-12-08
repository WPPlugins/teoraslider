<?php
/**
 * Optimization plugins that delay JavaScript until the visitor interacts
 * (WP Rocket "Delay JavaScript execution", LiteSpeed "Load JS Deferred:
 * Delayed", Perfmatters "Delay JavaScript") would leave every component
 * empty until the first scroll or click. Teora's scripts are already loaded
 * only on pages that show a component and in the footer, so they are kept
 * out of the delay, together with wp-i18n (and its wp-hooks), which they need
 * for their screen-reader labels.
 */

defined( 'ABSPATH' ) || exit;

class Teora_Compat {

	public static function init() {
		add_filter( 'rocket_delay_js_exclusions', array( __CLASS__, 'add_exclusions' ) );
		add_filter( 'litespeed_optm_js_defer_exc', array( __CLASS__, 'add_exclusions' ) );
		add_filter( 'perfmatters_delay_js_exclusions', array( __CLASS__, 'add_exclusions' ) );
	}

	/**
	 * Fragments of the script URLs (and inline scripts) to keep out of the delay.
	 * Each plugin matches them against the script tag, so a fragment is enough.
	 *
	 * @return string[]
	 */
	public static function patterns() {
		$folder = basename( TEORA_DIR );
		return array(
			'/' . $folder . '/core/assets/teora.js',
			'/' . $folder . '/components/',
			'/wp-includes/js/dist/hooks',
			'/wp-includes/js/dist/i18n',
			// Inline translations printed by wp_set_script_translations().
			'wp.i18n.setLocaleData',
		);
	}

	/**
	 * Adds Teora's patterns to an exclusion list (an array, or a newline/comma separated string).
	 *
	 * @param mixed $exclusions Exclusions from the optimization plugin.
	 * @return mixed The same type, with Teora's patterns.
	 */
	public static function add_exclusions( $exclusions ) {
		if ( is_string( $exclusions ) ) {
			$sep = false !== strpos( $exclusions, "\n" ) || '' === trim( $exclusions ) ? "\n" : ',';
			return trim( $exclusions . $sep . implode( $sep, self::patterns() ), $sep );
		}
		return array_values( array_unique( array_merge( (array) $exclusions, self::patterns() ) ) );
	}
}
