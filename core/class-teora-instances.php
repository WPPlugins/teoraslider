<?php
/**
 * Saved instances: a private post type. The slug is the post name and the
 * configuration is stored as JSON in post meta.
 */

defined( 'ABSPATH' ) || exit;

class Teora_Instances {

	const POST_TYPE      = 'teora_instance';
	const META_COMPONENT = '_teora_component';
	const META_CONFIG    = '_teora_config';

	public static function init() {
		add_action( 'init', array( __CLASS__, 'register' ) );
	}

	public static function register() {
		register_post_type(
			self::POST_TYPE,
			array(
				'labels'       => array(
					'name'          => __( 'TeoraSlider instances', 'teoraslider' ),
					'singular_name' => __( 'TeoraSlider instance', 'teoraslider' ),
				),
				'public'       => false,
				'show_ui'      => false,
				'show_in_rest' => false,
				'rewrite'      => false,
				'query_var'    => false,
				'supports'     => array( 'title' ),
			)
		);
	}

	public static function query( $component ) {
		return get_posts(
			array(
				'post_type'   => self::POST_TYPE,
				'post_status' => 'publish',
				'numberposts' => -1,
				'meta_key'    => self::META_COMPONENT, // phpcs:ignore WordPress.DB.SlowDBQuery
				'meta_value'  => $component, // phpcs:ignore WordPress.DB.SlowDBQuery
				'orderby'     => 'title',
				'order'       => 'ASC',
			)
		);
	}

	/** Number of instances of a component, without loading them. */
	public static function count( $component ) {
		$query = new WP_Query(
			array(
				'post_type'      => self::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => 1,
				'fields'         => 'ids',
				'meta_key'       => self::META_COMPONENT, // phpcs:ignore WordPress.DB.SlowDBQuery
				'meta_value'     => $component, // phpcs:ignore WordPress.DB.SlowDBQuery
			)
		);
		return (int) $query->found_posts;
	}

	public static function get( $id ) {
		$post = get_post( $id );
		return ( $post && self::POST_TYPE === $post->post_type ) ? $post : null;
	}

	public static function component( $post ) {
		return get_post_meta( $post->ID, self::META_COMPONENT, true );
	}

	public static function find_by_slug( $component, $slug ) {
		if ( '' === $slug ) {
			return null;
		}
		$posts = get_posts(
			array(
				'post_type'   => self::POST_TYPE,
				'post_status' => 'publish',
				'name'        => $slug,
				'numberposts' => 1,
				'meta_key'    => self::META_COMPONENT, // phpcs:ignore WordPress.DB.SlowDBQuery
				'meta_value'  => $component, // phpcs:ignore WordPress.DB.SlowDBQuery
			)
		);
		return $posts ? $posts[0] : null;
	}

	public static function config( $post ) {
		$raw = json_decode( (string) get_post_meta( $post->ID, self::META_CONFIG, true ), true );
		return Teora_Components::sanitize( self::component( $post ), $raw );
	}

	/** Creates ($id = 0) or updates an instance. WordPress keeps the slug unique. */
	public static function save( $component, $id, $name, $slug, $config ) {
		$postarr = array(
			'post_type'   => self::POST_TYPE,
			'post_status' => 'publish',
			'post_title'  => $name,
			'post_name'   => sanitize_title( $slug ? $slug : $name ),
		);
		if ( $id ) {
			$postarr['ID'] = $id;
		}
		$id = wp_insert_post( wp_slash( $postarr ), true );
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		update_post_meta( $id, self::META_COMPONENT, $component );
		// Unescaped slashes keep URLs as "https://site/..." so search-replace tools
		// (domain migrations) find them; Unicode stays readable for the same reason.
		update_post_meta( $id, self::META_CONFIG, wp_slash( wp_json_encode( $config, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) ) );
		return get_post( $id );
	}

	public static function duplicate( $post ) {
		$component = self::component( $post );
		/* translators: %s: name of the duplicated instance. */
		$name = sprintf( __( '%s (copy)', 'teoraslider' ), $post->post_title );
		return self::save( $component, 0, $name, $post->post_name . '-copy', self::config( $post ) );
	}

	public static function delete( $post ) {
		wp_delete_post( $post->ID, true );
	}
}
