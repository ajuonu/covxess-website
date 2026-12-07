<?php
/**
 * Contact form: emails the enquiry and keeps a copy under "Enquiries" in the dashboard.
 */

defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
	register_post_type( 'cx_enquiry', array(
		'label'           => 'Enquiries',
		'labels'          => array( 'name' => 'Enquiries', 'singular_name' => 'Enquiry', 'all_items' => 'All enquiries' ),
		'public'          => false,
		'show_ui'         => true,
		'menu_icon'       => 'dashicons-email-alt',
		'menu_position'   => 25,
		'supports'        => array( 'title', 'editor' ),
		'capability_type' => 'post',
		'capabilities'    => array( 'create_posts' => 'do_not_allow' ),
		'map_meta_cap'    => true,
	) );
} );

function cx_contact_handler() {
	if ( ! check_ajax_referer( 'cx_contact', '_cx', false ) ) {
		wp_send_json_error( array( 'message' => 'This page has been open a while. Please refresh it and send again.' ), 400 );
	}
	$name  = sanitize_text_field( wp_unslash( $_POST['name'] ?? '' ) );
	$org   = sanitize_text_field( wp_unslash( $_POST['org'] ?? '' ) );
	$email = sanitize_email( wp_unslash( $_POST['email'] ?? '' ) );
	$needs = sanitize_text_field( wp_unslash( $_POST['needs'] ?? '' ) );
	$msg   = sanitize_textarea_field( wp_unslash( $_POST['message'] ?? '' ) );
	if ( ! $name || ! is_email( $email ) || ! $msg ) {
		wp_send_json_error( array( 'message' => 'Please add your name, a valid work email and a short note about your project.' ), 400 );
	}
	// Light flood protection: 5 enquiries per address per hour.
	$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$tk  = 'cx_rl_' . md5( $ip );
	$hit = (int) get_transient( $tk );
	if ( $hit >= 5 ) {
		wp_send_json_error( array( 'message' => 'Thank you, we already have your messages. Please email info@covxess.com if it is urgent.' ), 429 );
	}
	set_transient( $tk, $hit + 1, HOUR_IN_SECONDS );

	$body = "Name: $name\nOrganisation: " . ( $org ? $org : '-' ) . "\nEmail: $email\nInterested in: " . ( $needs ? $needs : 'Not specified' ) . "\n\n$msg";
	wp_insert_post( array(
		'post_type'    => 'cx_enquiry',
		'post_status'  => 'private',
		'post_title'   => $name . ( $org ? " ($org)" : '' ),
		'post_content' => $body,
	) );
	$site = get_option( 'cx_site', array() );
	$to   = ! empty( $site['contact_to'] ) ? $site['contact_to'] : 'info@covxess.com';
	$sent = wp_mail( $to, 'Website enquiry from ' . $name, $body, array( 'Reply-To: ' . $name . ' <' . $email . '>' ) );
	$first = explode( ' ', $name )[0];
	wp_send_json_success( array( 'message' => "Thank you, $first. Your enquiry has reached our team and we will reply to $email shortly." . ( $sent ? '' : '' ) ) );
}
add_action( 'wp_ajax_cx_contact', 'cx_contact_handler' );
add_action( 'wp_ajax_nopriv_cx_contact', 'cx_contact_handler' );
