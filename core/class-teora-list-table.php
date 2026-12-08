<?php
/**
 * Instances of one component as a native WordPress list table (search, bulk
 * delete, sortable columns, pagination), like Contact Form 7's form list.
 */

defined( 'ABSPATH' ) || exit;

if ( ! class_exists( 'WP_List_Table' ) ) {
	require_once ABSPATH . 'wp-admin/includes/class-wp-list-table.php';
}

class Teora_List_Table extends WP_List_Table {

	const PER_PAGE = 20;

	private $component;

	public function __construct( $component ) {
		$this->component = $component;
		parent::__construct(
			array(
				'singular' => 'instance',
				'plural'   => 'instances',
				'ajax'     => false,
			)
		);
	}

	public function get_columns() {
		return array(
			'cb'        => '<input type="checkbox" />',
			'title'     => __( 'Name', 'teoraslider' ),
			'shortcode' => __( 'Shortcode', 'teoraslider' ),
			'author'    => __( 'Author', 'teoraslider' ),
			'date'      => __( 'Date', 'teoraslider' ),
		);
	}

	protected function get_sortable_columns() {
		return array(
			'title' => array( 'title', false ),
			'date'  => array( 'date', true ),
		);
	}

	protected function get_bulk_actions() {
		return array(
			'export' => __( 'Export', 'teoraslider' ),
			'delete' => __( 'Delete', 'teoraslider' ),
		);
	}

	public function prepare_items() {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended
		$orderby = isset( $_GET['orderby'] ) && 'title' === $_GET['orderby'] ? 'title' : 'date';
		$order   = isset( $_GET['order'] ) && 'asc' === strtolower( sanitize_key( $_GET['order'] ) ) ? 'ASC' : 'DESC';
		$search  = isset( $_GET['s'] ) ? sanitize_text_field( wp_unslash( $_GET['s'] ) ) : '';
		// phpcs:enable

		$query = new WP_Query(
			array(
				'post_type'      => Teora_Instances::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => self::PER_PAGE,
				'paged'          => $this->get_pagenum(),
				'orderby'        => $orderby,
				'order'          => $order,
				's'              => $search,
				'meta_key'       => Teora_Instances::META_COMPONENT, // phpcs:ignore WordPress.DB.SlowDBQuery
				'meta_value'     => $this->component, // phpcs:ignore WordPress.DB.SlowDBQuery
			)
		);

		$this->items           = $query->posts;
		$this->_column_headers = array( $this->get_columns(), array(), $this->get_sortable_columns(), 'title' );
		$this->set_pagination_args(
			array(
				'total_items' => $query->found_posts,
				'per_page'    => self::PER_PAGE,
			)
		);
	}

	public function no_items() {
		esc_html_e( 'No instances found.', 'teoraslider' );
	}

	private function edit_url( $post ) {
		return Teora_Admin::url(
			array(
				'component' => $this->component,
				'instance'  => $post->ID,
			)
		);
	}

	protected function column_cb( $post ) {
		return sprintf(
			'<label class="screen-reader-text" for="teora-cb-%1$d">%2$s</label><input id="teora-cb-%1$d" type="checkbox" name="ids[]" value="%1$d" />',
			$post->ID,
			/* translators: %s: instance name. */
			esc_html( sprintf( __( 'Select %s', 'teoraslider' ), $post->post_title ) )
		);
	}

	protected function column_title( $post ) {
		$edit    = $this->edit_url( $post );
		$actions = array(
			'edit'      => sprintf( '<a href="%s">%s</a>', esc_url( $edit ), esc_html__( 'Edit', 'teoraslider' ) ),
			'duplicate' => sprintf( '<a href="%s">%s</a>', esc_url( Teora_Admin::action_url( 'teora_duplicate', $post->ID ) ), esc_html__( 'Duplicate', 'teoraslider' ) ),
			'export'    => sprintf( '<a href="%s">%s</a>', esc_url( Teora_Transfer::export_url( $post->ID ) ), esc_html__( 'Export', 'teoraslider' ) ),
			'delete'    => sprintf(
				'<a href="%s" class="submitdelete" data-teora-confirm="%s">%s</a>',
				esc_url( Teora_Admin::action_url( 'teora_delete', $post->ID ) ),
				/* translators: %s: instance name. */
				esc_attr( sprintf( __( 'Delete "%s"? Shortcodes that use it will stop showing.', 'teoraslider' ), $post->post_title ) ),
				esc_html__( 'Delete', 'teoraslider' )
			),
		);
		return sprintf(
			'<strong><a class="row-title" href="%s">%s</a></strong>%s',
			esc_url( $edit ),
			esc_html( $post->post_title ),
			$this->row_actions( $actions )
		);
	}

	protected function column_shortcode( $post ) {
		$code = Teora_Shortcodes::code( $this->component, $post->post_name );
		return sprintf(
			'<span class="teora-shortcode-cell"><input type="text" readonly class="teora-shortcode-input code" value="%1$s" onfocus="this.select();" /><button type="button" class="button button-small" data-teora-copy="%1$s">%2$s</button></span>',
			esc_attr( $code ),
			esc_html__( 'Copy', 'teoraslider' )
		);
	}

	protected function column_author( $post ) {
		return esc_html( get_the_author_meta( 'display_name', $post->post_author ) );
	}

	protected function column_date( $post ) {
		$created  = get_the_date( '', $post );
		$modified = get_the_modified_date( '', $post );
		$out      = esc_html__( 'Created', 'teoraslider' ) . '<br>' . esc_html( $created );
		if ( $modified !== $created ) {
			/* translators: %s: date of the last change. */
			$out .= '<br><span class="teora-muted">' . esc_html( sprintf( __( 'Modified %s', 'teoraslider' ), $modified ) ) . '</span>';
		}
		return $out;
	}
}
