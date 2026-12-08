<?php
/**
 * Admin screens under the "TeoraSlider" menu:
 *   ?page=teora                                → component gallery
 *   ?page=teora&component=hover-mask           → instances of a component
 *   ?page=teora&component=hover-mask&instance= → instance editor (id or "new")
 */

defined( 'ABSPATH' ) || exit;

class Teora_Admin {

	const CAP  = 'manage_options';
	const PAGE = 'teora';

	/** Menu icon: the logo's picture frame between arrows (single colour, WordPress tints it). */
	const ICON = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMCAyMCI+PHBhdGggZmlsbD0iYmxhY2siIGZpbGwtcnVsZT0iZXZlbm9kZCIgZD0iTTYgNC41aDhhMiAyIDAgMCAxIDIgMnY3YTIgMiAwIDAgMS0yIDJINmEyIDIgMCAwIDEtMi0ydi03YTIgMiAwIDAgMSAyLTJ6TTYuMyA2YS44LjggMCAwIDAtLjguOHY2LjRhLjguOCAwIDAgMCAuOC44aDcuNGEuOC44IDAgMCAwIC44LS44VjYuOGEuOC44IDAgMCAwLS44LS44eiIvPjxwYXRoIGZpbGw9ImJsYWNrIiBkPSJNNS41IDE0bDMtNC41IDIuMyAzIDEuMi0xLjUgMi41IDN6Ii8+PGNpcmNsZSBmaWxsPSJibGFjayIgY3g9IjEyLjMiIGN5PSI4LjMiIHI9IjEuMSIvPjxwYXRoIGZpbGw9ImJsYWNrIiBkPSJNMi42IDYuNmwxIC44LTEuNyAyLjM1IDEuNyAyLjM1LTEgLjhMLjMgOS43NXoiLz48cGF0aCBmaWxsPSJibGFjayIgZD0iTTE3LjQgNi42bC0xIC44IDEuNyAyLjM1LTEuNyAyLjM1IDEgLjggMi4zLTMuMTV6Ii8+PC9zdmc+Cg==';

	public static function init() {
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'assets' ) );
		add_filter( 'admin_body_class', array( __CLASS__, 'body_class' ) );
		add_filter( 'removable_query_args', array( __CLASS__, 'removable_args' ) );
		add_action( 'wp_ajax_teora_save', array( __CLASS__, 'ajax_save' ) );
		add_action( 'admin_post_teora_delete', array( __CLASS__, 'action_delete' ) );
		add_action( 'admin_post_teora_duplicate', array( __CLASS__, 'action_duplicate' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( TEORA_FILE ), array( __CLASS__, 'action_links' ) );
	}

	/** "Components" link next to Deactivate in the plugin list. */
	public static function action_links( $links ) {
		array_unshift( $links, sprintf( '<a href="%s">%s</a>', esc_url( self::url() ), esc_html__( 'Components', 'teoraslider' ) ) );
		return $links;
	}

	public static function menu() {
		$hook = add_menu_page( 'TeoraSlider', 'TeoraSlider', self::CAP, self::PAGE, array( __CLASS__, 'page' ), self::ICON, 58 );
		add_action( 'load-' . $hook, array( __CLASS__, 'bulk_actions' ) );
	}

	/** Bulk delete / export from the instance list; runs before any output so it can redirect or download. */
	public static function bulk_actions() {
		list( $component, $instance ) = self::route();
		if ( ! $component || $instance ) {
			return;
		}
		require_once TEORA_DIR . 'core/class-teora-list-table.php';
		$table = new Teora_List_Table( $component );
		$ids   = isset( $_GET['ids'] ) ? array_map( 'absint', (array) $_GET['ids'] ) : array(); // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- checked below.

		$action = $table->current_action();
		if ( ! in_array( $action, array( 'delete', 'export' ), true ) || ! $ids ) {
			return;
		}
		// WP_List_Table prints the nonce as 'bulk-' . its plural ('instances').
		check_admin_referer( 'bulk-instances' );
		if ( ! current_user_can( self::CAP ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'teoraslider' ) );
		}
		if ( 'export' === $action ) {
			Teora_Transfer::download( $ids );
		}

		$count = 0;
		foreach ( $ids as $id ) {
			$post = Teora_Instances::get( $id );
			if ( $post && Teora_Instances::component( $post ) === $component ) {
				Teora_Instances::delete( $post );
				++$count;
			}
		}
		self::redirect_to_list( $component, 'deleted', $count );
	}

	private static function redirect_to_list( $component, $message, $count = 1 ) {
		wp_safe_redirect(
			self::url(
				array(
					'component' => $component,
					'message'   => $message,
					'count'     => $count,
				)
			)
		);
		exit;
	}

	public static function url( $args = array() ) {
		return add_query_arg( array_merge( array( 'page' => self::PAGE ), $args ), admin_url( 'admin.php' ) );
	}

	/** Current screen: [ component slug or '', instance id / 'new' / '' ]. */
	private static function route() {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended
		$component = isset( $_GET['component'] ) ? sanitize_key( wp_unslash( $_GET['component'] ) ) : '';
		$instance  = isset( $_GET['instance'] ) ? sanitize_key( wp_unslash( $_GET['instance'] ) ) : '';
		// phpcs:enable
		if ( ! Teora_Components::get( $component ) ) {
			return array( '', '' );
		}
		return array( $component, $instance );
	}

	private static function is_page( $hook ) {
		return 'toplevel_page_' . self::PAGE === $hook;
	}

	/** One-time notice args are dropped from the URL, like core does after bulk actions. */
	public static function removable_args( $args ) {
		return array_merge( $args, array( 'message', 'count' ) );
	}

	public static function body_class( $classes ) {
		$screen             = get_current_screen();
		list( , $instance ) = self::route();
		if ( $screen && self::is_page( $screen->id ) && $instance ) {
			$classes .= ' teora-editor-page';
		}
		return $classes;
	}

	public static function assets( $hook ) {
		if ( ! self::is_page( $hook ) ) {
			return;
		}
		wp_enqueue_style( 'teora-admin', TEORA_URL . 'core/assets/admin.css', array(), TEORA_VERSION );

		list( $component, $instance ) = self::route();
		$deps                         = array( 'jquery', 'wp-i18n' );
		$data                         = array();

		if ( $component && $instance ) {
			$post = 'new' === $instance ? null : Teora_Instances::get( absint( $instance ) );
			wp_enqueue_media();
			$deps[] = Teora_Components::handle( $component );
			if ( Teora_Render::style_handle( $component ) ) {
				wp_enqueue_style( Teora_Render::style_handle( $component ) );
			}
			$data = array(
				'editor' => array(
					'component' => Teora_Components::client( $component ),
					'id'        => $post ? $post->ID : 0,
					'name'      => $post ? $post->post_title : '',
					'slug'      => $post ? $post->post_name : '',
					'config'    => $post ? Teora_Instances::config( $post ) : Teora_Components::defaults( $component ),
					'nonce'     => wp_create_nonce( 'teora_save' ),
					'ajaxUrl'   => admin_url( 'admin-ajax.php' ),
				),
			);
		}

		wp_enqueue_script( 'teora-admin', TEORA_URL . 'core/assets/admin.js', $deps, TEORA_VERSION, true );
		wp_set_script_translations( 'teora-admin', 'teoraslider', Teora_I18n::path() );
		wp_add_inline_script( 'teora-admin', 'window.TeoraAdmin = ' . wp_json_encode( $data ) . ';', 'before' );
	}

	public static function page() {
		if ( ! current_user_can( self::CAP ) ) {
			return;
		}
		list( $component, $instance ) = self::route();

		if ( ! $component ) {
			self::render_gallery();
		} elseif ( ! $instance ) {
			self::render_list( $component );
		} elseif ( 'new' !== $instance && ! Teora_Instances::get( absint( $instance ) ) ) {
			echo '<div class="wrap"><h1>TeoraSlider</h1><p>' . esc_html__( 'This instance does not exist.', 'teoraslider' ) . '</p></div>';
		} else {
			self::render_editor( $component );
		}
	}

	// ---------- screens ----------

	private static function render_gallery() {
		?>
		<div class="wrap teora-wrap">
			<h1 class="teora-h1">TeoraSlider <span><?php esc_html_e( 'Component gallery', 'teoraslider' ); ?></span></h1>
			<div class="teora-gallery">
				<?php foreach ( Teora_Components::all() as $slug => $def ) : ?>
					<?php $count = Teora_Instances::count( $slug ); ?>
					<a class="teora-card" href="<?php echo esc_url( self::url( array( 'component' => $slug ) ) ); ?>">
						<span class="teora-card-thumb"><img src="<?php echo esc_url( $def['thumbnail'] ); ?>" alt=""></span>
						<span class="teora-card-body">
							<span class="teora-card-title"><?php echo esc_html( $def['name'] ); ?></span>
							<span class="teora-card-desc"><?php echo esc_html( $def['description'] ); ?></span>
							<span class="teora-card-meta">
								<?php
								/* translators: %d: number of saved instances. */
								echo esc_html( sprintf( _n( '%d instance', '%d instances', $count, 'teoraslider' ), $count ) );
								?>
								· <code>[<?php echo esc_html( Teora_Components::shortcode_tag( $slug ) ); ?>]</code>
							</span>
						</span>
					</a>
				<?php endforeach; ?>
			</div>
		</div>
		<?php
	}

	private static function render_list( $component ) {
		require_once TEORA_DIR . 'core/class-teora-list-table.php';
		$def   = Teora_Components::get( $component );
		$table = new Teora_List_Table( $component );
		$table->prepare_items();
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$search = isset( $_GET['s'] ) ? sanitize_text_field( wp_unslash( $_GET['s'] ) ) : '';
		?>
		<div class="wrap teora-wrap">
			<a class="teora-crumb" href="<?php echo esc_url( self::url() ); ?>">&larr; <?php esc_html_e( 'Component gallery', 'teoraslider' ); ?></a>
			<hr class="wp-header-end">

			<?php self::notice(); ?>
			<p class="teora-lead"><?php echo esc_html( $def['description'] ); ?></p>

			<div class="teora-list-head">
				<h1 class="wp-heading-inline"><?php echo esc_html( $def['name'] ); ?></h1>
				<?php if ( '' !== $search ) : ?>
					<span class="subtitle">
					<?php
					/* translators: %s: search terms. */
					echo esc_html( sprintf( __( 'Search results for: %s', 'teoraslider' ), $search ) );
					?>
					</span>
				<?php endif; ?>
				<a class="page-title-action" href="
				<?php
				echo esc_url(
					self::url(
						array(
							'component' => $component,
							'instance'  => 'new',
						)
					)
				);
				?>
													"><?php esc_html_e( 'Add new', 'teoraslider' ); ?></a>
				<a class="page-title-action" href="#teora-import"><?php esc_html_e( 'Import', 'teoraslider' ); ?></a>
			</div>
			<?php Teora_Transfer::form( $component ); ?>
			<form method="get">
				<input type="hidden" name="page" value="<?php echo esc_attr( self::PAGE ); ?>">
				<input type="hidden" name="component" value="<?php echo esc_attr( $component ); ?>">
				<?php
				$table->search_box( __( 'Search instances', 'teoraslider' ), 'teora-search' );
				$table->display();
				?>
			</form>
		</div>
		<?php
	}

	private static function notice() {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended
		$message = isset( $_GET['message'] ) ? sanitize_key( $_GET['message'] ) : '';
		$count   = isset( $_GET['count'] ) ? absint( $_GET['count'] ) : 1;
		// phpcs:enable
		$texts  = array(
			/* translators: %d: number of deleted instances. */
			'deleted'    => sprintf( _n( '%d instance deleted.', '%d instances deleted.', $count, 'teoraslider' ), $count ),
			'duplicated' => __( 'Instance duplicated.', 'teoraslider' ),
			/* translators: %d: number of imported instances. */
			'imported'   => sprintf( _n( '%d instance imported.', '%d instances imported.', $count, 'teoraslider' ), $count ),
		);
		$errors = array(
			'import_invalid' => __( 'This file is not a TeoraSlider export.', 'teoraslider' ),
			'import_empty'   => __( 'The file has no instances of the components on this site.', 'teoraslider' ),
		);
		if ( isset( $texts[ $message ] ) ) {
			printf( '<div class="notice notice-success is-dismissible"><p>%s</p></div>', esc_html( $texts[ $message ] ) );
		} elseif ( isset( $errors[ $message ] ) ) {
			printf( '<div class="notice notice-error is-dismissible"><p>%s</p></div>', esc_html( $errors[ $message ] ) );
		}
	}

	private static function render_editor( $component ) {
		$def = Teora_Components::get( $component );
		?>
		<div class="teora-editor">
			<header class="teora-topbar">
				<div class="teora-topbar-main">
					<div class="teora-heading">
						<h1 class="teora-title"><?php echo esc_html( $def['name'] ); ?></h1>
						<nav class="teora-crumbs" aria-label="<?php esc_attr_e( 'Breadcrumb', 'teoraslider' ); ?>">
							<a href="<?php echo esc_url( self::url() ); ?>">TeoraSlider</a>
							<span aria-hidden="true">/</span>
							<a href="<?php echo esc_url( self::url( array( 'component' => $component ) ) ); ?>"><?php echo esc_html( $def['name'] ); ?></a>
							<span aria-hidden="true">/</span>
							<span id="teora-crumb-name"></span>
						</nav>
					</div>
					<div class="teora-actions">
						<span id="teora-status" class="teora-status"></span>
						<button type="button" id="teora-save" class="teora-btn teora-btn-primary"><?php esc_html_e( 'Save changes', 'teoraslider' ); ?></button>
					</div>
				</div>
				<div class="teora-ident">
					<label class="teora-ident-field">
						<span><?php esc_html_e( 'Internal name', 'teoraslider' ); ?></span>
						<input id="teora-name" class="teora-field teora-field-name" type="text" placeholder="<?php esc_attr_e( 'Instance name', 'teoraslider' ); ?>" autocomplete="off">
					</label>
					<label class="teora-ident-field">
						<span><?php esc_html_e( 'Slug', 'teoraslider' ); ?></span>
						<input id="teora-slug" class="teora-field" type="text" autocomplete="off">
					</label>
					<div class="teora-ident-field teora-ident-code">
						<span><?php esc_html_e( 'Shortcode', 'teoraslider' ); ?></span>
						<div class="teora-code">
							<code id="teora-shortcode"></code>
							<button type="button" id="teora-copy-code" class="teora-btn"><?php esc_html_e( 'Copy', 'teoraslider' ); ?></button>
						</div>
					</div>
				</div>
			</header>

			<main class="teora-app">
				<aside class="teora-panel">
					<header class="teora-panel-head">
						<span class="teora-panel-title"><?php echo esc_html( $def['name'] ); ?></span>
						<span class="teora-panel-sub"><?php esc_html_e( 'Component', 'teoraslider' ); ?></span>
					</header>
					<div id="teora-rows" class="teora-rows"></div>
					<footer class="teora-panel-foot">
						<button type="button" id="teora-reset" class="teora-btn"><?php esc_html_e( 'Reset', 'teoraslider' ); ?></button>
					</footer>
				</aside>

				<section class="teora-preview">
					<div class="teora-preview-bar">
						<span class="teora-preview-title"><?php esc_html_e( 'Preview', 'teoraslider' ); ?></span>
						<div id="teora-preview-mode"></div>
					</div>
					<div id="teora-preview-area" class="teora-preview-area">
						<div id="teora-frame" class="teora-frame">
							<div id="teora-stage" class="teora-stage">
								<div id="teora-target" class="teora-component teora-<?php echo esc_attr( $component ); ?>" data-teora="<?php echo esc_attr( $component ); ?>"></div>
							</div>
						</div>
					</div>
					<p id="teora-preview-info" class="teora-preview-label"></p>
				</section>
			</main>
		</div>
		<?php
	}

	// ---------- actions ----------

	public static function action_url( $action, $id ) {
		return wp_nonce_url( admin_url( 'admin-post.php?action=' . $action . '&id=' . $id ), $action . '_' . $id );
	}

	/** Checks nonce + capability for an admin-post action and returns the instance. */
	private static function action_post( $action ) {
		$id = isset( $_GET['id'] ) ? absint( $_GET['id'] ) : 0;
		check_admin_referer( $action . '_' . $id );
		if ( ! current_user_can( self::CAP ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'teoraslider' ) );
		}
		$post = Teora_Instances::get( $id );
		if ( ! $post ) {
			wp_die( esc_html__( 'This instance does not exist.', 'teoraslider' ) );
		}
		return $post;
	}

	public static function action_delete() {
		$post      = self::action_post( 'teora_delete' );
		$component = Teora_Instances::component( $post );
		Teora_Instances::delete( $post );
		self::redirect_to_list( $component, 'deleted' );
	}

	public static function action_duplicate() {
		$post = self::action_post( 'teora_duplicate' );
		Teora_Instances::duplicate( $post );
		self::redirect_to_list( Teora_Instances::component( $post ), 'duplicated' );
	}

	public static function ajax_save() {
		check_ajax_referer( 'teora_save', 'nonce' );
		if ( ! current_user_can( self::CAP ) ) {
			wp_send_json_error( array( 'message' => __( 'Not allowed.', 'teoraslider' ) ), 403 );
		}

		$component = isset( $_POST['component'] ) ? sanitize_key( wp_unslash( $_POST['component'] ) ) : '';
		$id        = isset( $_POST['id'] ) ? absint( $_POST['id'] ) : 0;
		if ( ! Teora_Components::get( $component ) || ( $id && ! Teora_Instances::get( $id ) ) ) {
			wp_send_json_error( array( 'message' => __( 'Invalid component or instance.', 'teoraslider' ) ) );
		}

		$name = isset( $_POST['name'] ) ? sanitize_text_field( wp_unslash( $_POST['name'] ) ) : '';
		if ( '' === $name ) {
			wp_send_json_error( array( 'message' => __( 'Enter an internal name before saving.', 'teoraslider' ) ) );
		}
		$slug = isset( $_POST['slug'] ) ? sanitize_title( wp_unslash( $_POST['slug'] ) ) : '';
		$raw  = isset( $_POST['config'] ) ? json_decode( wp_unslash( $_POST['config'] ), true ) : array(); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- sanitized against the component schema below.

		$config = Teora_Components::fill_attachment_ids( $component, Teora_Components::sanitize( $component, $raw ) );
		$post   = Teora_Instances::save( $component, $id, $name, $slug, $config );
		if ( is_wp_error( $post ) ) {
			wp_send_json_error( array( 'message' => $post->get_error_message() ) );
		}

		wp_send_json_success(
			array(
				'id'      => $post->ID,
				'name'    => $post->post_title,
				'slug'    => $post->post_name,
				'editUrl' => self::url(
					array(
						'component' => $component,
						'instance'  => $post->ID,
					)
				),
			)
		);
	}
}
