<?php
/**
 * Export and import of instances as a JSON file, to move them between sites
 * or keep a copy before deleting the plugin.
 *
 * File format:
 *   { "teora": 1, "version": "1.12.0", "instances": [
 *       { "component": "hero-slideshow", "name": "Home", "slug": "home", "config": { … } } ] }
 *
 * On import every config goes through the component's sanitizer, so a file
 * can only set values the editor could set. Attachment IDs belong to the
 * source site: they are dropped and found again from the image URL when the
 * file comes from this same site.
 */

defined( 'ABSPATH' ) || exit;

class Teora_Transfer {

	const FORMAT   = 1;
	const MAX_SIZE = 5 * MB_IN_BYTES;

	public static function init() {
		add_action( 'admin_post_teora_export', array( __CLASS__, 'action_export' ) );
		add_action( 'admin_post_teora_import', array( __CLASS__, 'action_import' ) );
	}

	/** Export link of one instance (row action). */
	public static function export_url( $id ) {
		return wp_nonce_url( admin_url( 'admin-post.php?action=teora_export&ids=' . absint( $id ) ), 'teora_export' );
	}

	/** Row action: downloads one instance. */
	public static function action_export() {
		check_admin_referer( 'teora_export' );
		if ( ! current_user_can( Teora_Admin::CAP ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'teoraslider' ) );
		}
		$ids = isset( $_GET['ids'] ) ? array_map( 'absint', explode( ',', sanitize_text_field( wp_unslash( $_GET['ids'] ) ) ) ) : array();
		self::download( $ids );
	}

	/**
	 * Sends the instances as a JSON file and ends the request.
	 *
	 * @param int[] $ids Instance IDs; unknown ones are skipped.
	 */
	public static function download( $ids ) {
		$out   = array();
		$posts = array();
		foreach ( $ids as $id ) {
			$post = Teora_Instances::get( $id );
			if ( ! $post || ! Teora_Components::get( Teora_Instances::component( $post ) ) ) {
				continue;
			}
			$posts[] = $post;
			$out[]   = array(
				'component' => Teora_Instances::component( $post ),
				'name'      => $post->post_title,
				'slug'      => $post->post_name,
				'config'    => Teora_Instances::config( $post ),
			);
		}
		if ( ! $out ) {
			wp_die( esc_html__( 'There is nothing to export.', 'teoraslider' ) );
		}

		$name = 1 === count( $posts ) ? 'teora-' . $posts[0]->post_name : 'teora-instances-' . gmdate( 'Y-m-d' );
		nocache_headers();
		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename="' . sanitize_file_name( $name ) . '.json"' );
		echo wp_json_encode( // phpcs:ignore WordPress.Security.EscapeOutput -- JSON file download.
			array(
				'teora'     => self::FORMAT,
				'version'   => TEORA_VERSION,
				'instances' => $out,
			),
			JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
		);
		exit;
	}

	/** Import form (admin-post): creates the instances of an uploaded file. */
	public static function action_import() {
		check_admin_referer( 'teora_import' );
		if ( ! current_user_can( Teora_Admin::CAP ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'teoraslider' ) );
		}
		$back = isset( $_POST['component'] ) ? sanitize_key( wp_unslash( $_POST['component'] ) ) : '';

		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- the file is read and validated below.
		$file = $_FILES['teora_file'] ?? null;
		$data = null;
		if ( $file && UPLOAD_ERR_OK === ( $file['error'] ?? -1 ) && is_uploaded_file( $file['tmp_name'] ) && $file['size'] <= self::MAX_SIZE ) {
			$data = json_decode( (string) file_get_contents( $file['tmp_name'] ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- uploaded temp file.
		}
		if ( ! is_array( $data ) || ! isset( $data['teora'], $data['instances'] ) || ! is_array( $data['instances'] ) ) {
			self::back( $back, 'import_invalid' );
		}

		$count = 0;
		foreach ( $data['instances'] as $row ) {
			$component = is_array( $row ) ? sanitize_key( (string) ( $row['component'] ?? '' ) ) : '';
			if ( ! Teora_Components::get( $component ) ) {
				continue;
			}
			$config = Teora_Components::sanitize( $component, is_array( $row['config'] ?? null ) ? self::without_ids( $row['config'] ) : array() );
			$config = Teora_Components::fill_attachment_ids( $component, $config );
			$name   = sanitize_text_field( (string) ( $row['name'] ?? '' ) );
			$post   = Teora_Instances::save(
				$component,
				0,
				'' !== $name ? $name : __( 'Untitled', 'teoraslider' ),
				sanitize_title( (string) ( $row['slug'] ?? '' ) ),
				$config
			);
			if ( ! is_wp_error( $post ) ) {
				++$count;
			}
		}
		self::back( $back, $count ? 'imported' : 'import_empty', $count );
	}

	/** Attachment IDs of another site would point at the wrong files. */
	private static function without_ids( $config ) {
		foreach ( $config as $key => $value ) {
			if ( is_array( $value ) && isset( $value[0] ) && is_array( $value[0] ) ) {
				foreach ( $value as $i => $item ) {
					unset( $config[ $key ][ $i ]['id'] );
				}
			}
		}
		return $config;
	}

	private static function back( $component, $message, $count = 0 ) {
		$args = array( 'message' => $message );
		if ( Teora_Components::get( $component ) ) {
			$args['component'] = $component;
		}
		if ( $count ) {
			$args['count'] = $count;
		}
		wp_safe_redirect( Teora_Admin::url( $args ) );
		exit;
	}

	/** Import box of the instance list: hidden until the "Import" button targets it. */
	public static function form( $component ) {
		?>
		<div id="teora-import" class="teora-import">
			<form method="post" enctype="multipart/form-data" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="teora_import">
				<input type="hidden" name="component" value="<?php echo esc_attr( $component ); ?>">
				<?php wp_nonce_field( 'teora_import' ); ?>
				<p><?php esc_html_e( 'Choose a JSON file exported from TeoraSlider. Its instances are added as new ones; nothing is replaced.', 'teoraslider' ); ?></p>
				<input type="file" name="teora_file" accept=".json,application/json" required>
				<button type="submit" class="button button-primary"><?php esc_html_e( 'Import', 'teoraslider' ); ?></button>
				<a class="button-link" href="#"><?php esc_html_e( 'Cancel', 'teoraslider' ); ?></a>
			</form>
		</div>
		<?php
	}
}
