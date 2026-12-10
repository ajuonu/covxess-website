<?php
/**
 * App install support: serves /sw.js and /manifest.webmanifest from the site root,
 * so the service worker can look after every page.
 */

defined( 'ABSPATH' ) || exit;

add_action( 'parse_request', function () {
	$path = wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ) : '', PHP_URL_PATH );
	$base = rtrim( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ), '/' );
	if ( $base . '/sw.js' === $path ) {
		header( 'Content-Type: application/javascript; charset=utf-8' );
		header( 'Service-Worker-Allowed: ' . $base . '/' );
		header( 'Cache-Control: no-cache' );
		$js = file_get_contents( CX_DIR . '/assets/sw-wp.js' );
		echo str_replace( '__ASSETS__', esc_url_raw( cx_asset( '' ) ), $js ); // phpcs:ignore
		exit;
	}
	if ( $base . '/manifest.webmanifest' === $path ) {
		header( 'Content-Type: application/manifest+json; charset=utf-8' );
		$m = json_decode( file_get_contents( CX_DIR . '/assets/manifest.webmanifest' ), true );
		$m['start_url'] = home_url( '/' );
		$m['scope']     = home_url( '/' );
		foreach ( $m['icons'] as &$i ) {
			$i['src'] = cx_asset( $i['src'] );
		}
		$m['shortcuts'] = array(
			array( 'name' => 'Services', 'url' => cx_url( 'services' ) ),
			array( 'name' => 'Kodex3', 'url' => cx_url( 'kodex3' ) ),
			array( 'name' => 'Contact', 'url' => cx_url( 'contact' ) ),
		);
		echo wp_json_encode( $m );
		exit;
	}
} );
