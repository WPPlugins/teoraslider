<?php
/**
 * Runs when the plugin is deleted from Plugins (not when it is deactivated):
 * removes the saved instances (posts of the teora_instance type and their
 * meta). Export them first (Teora › a component › Export) to keep a copy.
 *
 * On a multisite network every site's instances are removed.
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

/** Deletes the instances of the current site in batches. */
function teora_uninstall_site() {
	do {
		$ids = get_posts(
			array(
				'post_type'        => 'teora_instance',
				'post_status'      => 'any',
				'numberposts'      => 200,
				'fields'           => 'ids',
				'suppress_filters' => true,
			)
		);
		foreach ( $ids as $id ) {
			wp_delete_post( $id, true );
		}
	} while ( $ids );
}

if ( is_multisite() ) {
	$teora_sites = get_sites(
		array(
			'fields' => 'ids',
			'number' => 0,
		)
	);
	foreach ( $teora_sites as $teora_site_id ) {
		switch_to_blog( $teora_site_id );
		teora_uninstall_site();
		restore_current_blog();
	}
} else {
	teora_uninstall_site();
}
