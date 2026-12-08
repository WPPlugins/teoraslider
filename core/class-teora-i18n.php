<?php
/**
 * Translations shipped in /languages. English is the default; a site in
 * another language uses its file when there is one.
 *
 * Language packs from translate.wordpress.org (wp-content/languages/plugins)
 * win when they exist: WordPress loads those on its own. Every Spanish
 * variant (es_MX, es_CO, es_AR…) without a file of its own uses es_ES, for
 * PHP strings (.mo) and for the scripts (.json).
 */

defined( 'ABSPATH' ) || exit;

class Teora_I18n {

	const DOMAIN = 'teoraslider';

	/** Locale families that fall back to one shipped file. */
	const FALLBACKS = array( 'es' => 'es_ES' );

	public static function init() {
		// Priority 0: before the components load (init, 1) and use __().
		add_action( 'init', array( __CLASS__, 'load' ), 0 );
		add_filter( 'load_script_translation_file', array( __CLASS__, 'script_file' ), 10, 3 );
	}

	/** Shipped translations directory, for wp_set_script_translations(). */
	public static function path() {
		return TEORA_DIR . 'languages';
	}

	public static function load() {
		$locale = determine_locale();
		if ( is_readable( WP_LANG_DIR . '/plugins/' . self::DOMAIN . '-' . $locale . '.mo' ) ) {
			return; // Official language pack: loaded just in time by WordPress.
		}
		$file = self::shipped( $locale, 'mo' );
		if ( $file ) {
			load_textdomain( self::DOMAIN, $file, $locale );
		}
	}

	/**
	 * Script translations: a Spanish variant without its own JSON uses es_ES.
	 *
	 * @param string|false $file   JSON file WordPress is about to read.
	 * @param string       $handle Script handle.
	 * @param string       $domain Text domain.
	 * @return string|false
	 */
	public static function script_file( $file, $handle, $domain ) {
		// Only our own folder (paths normalized: Windows mixes slashes).
		if ( self::DOMAIN !== $domain || ! is_string( $file ) || is_readable( $file ) || 0 !== strpos( wp_normalize_path( $file ), wp_normalize_path( self::path() ) ) ) {
			return $file;
		}
		$locale   = determine_locale();
		$fallback = self::fallback( $locale );
		if ( ! $fallback ) {
			return $file;
		}
		$alt = str_replace( '/' . self::DOMAIN . '-' . $locale . '-', '/' . self::DOMAIN . '-' . $fallback . '-', wp_normalize_path( $file ) );
		return is_readable( $alt ) ? $alt : $file;
	}

	/** Shipped file for a locale (or its family fallback), or ''. */
	private static function shipped( $locale, $ext ) {
		foreach ( array_filter( array( $locale, self::fallback( $locale ) ) ) as $l ) {
			$file = self::path() . '/' . self::DOMAIN . '-' . $l . '.' . $ext;
			if ( is_readable( $file ) ) {
				return $file;
			}
		}
		return '';
	}

	private static function fallback( $locale ) {
		$family = strtok( $locale, '_' );
		$to     = self::FALLBACKS[ $family ] ?? '';
		return $to !== $locale ? $to : '';
	}
}
