<?php
/**
 * Field storage and lookup.
 *
 * Page fields live in one post meta array (_cx) on each page; hidden sections in _cx_off.
 * Site fields (header, footer, call to action) live in the cx_site option.
 * Defaults come from inc/schema.json, generated from the static HTML.
 */

defined( 'ABSPATH' ) || exit;

function cx_schema() {
	static $s = null;
	if ( null === $s ) {
		$s = json_decode( file_get_contents( CX_DIR . '/inc/schema.json' ), true );
	}
	return $s;
}

/** key => field definition, for one page template or for the site. */
function cx_field_map( $scope ) {
	static $maps = array();
	if ( ! isset( $maps[ $scope ] ) ) {
		$s      = cx_schema();
		$groups = 'site' === $scope ? $s['site'] : ( $s['pages'][ $scope ]['groups'] ?? array() );
		$m      = array();
		foreach ( $groups as $g ) {
			foreach ( $g['fields'] as $f ) {
				$m[ $f['key'] ] = $f;
			}
		}
		$maps[ $scope ] = $m;
	}
	return $maps[ $scope ];
}

/** Which generated template (schema key) belongs to a page, or '' for an ordinary page. */
function cx_tpl_for( $post ) {
	$post = get_post( $post );
	if ( ! $post || 'page' !== $post->post_type ) {
		return '';
	}
	if ( (int) get_option( 'page_on_front' ) === $post->ID ) {
		return 'index';
	}
	$pages = cx_schema()['pages'];
	return ( 'index' !== $post->post_name && isset( $pages[ $post->post_name ] ) ) ? $post->post_name : '';
}

/** Template of the page being viewed. */
function cx_tpl() {
	if ( is_front_page() && 'page' === get_option( 'show_on_front' ) ) {
		return 'index';
	}
	return is_page() ? cx_tpl_for( get_queried_object_id() ) : '';
}

function cx_is_site_key( $key ) {
	return ! preg_match( '/^(s\d+_|seo_)/', $key );
}

/** Raw saved value, or null when nothing was saved. */
function cx_saved( $key, $post_id = null ) {
	if ( cx_is_site_key( $key ) ) {
		$o = get_option( 'cx_site', array() );
		return ( isset( $o[ $key ] ) && '' !== $o[ $key ] ) ? $o[ $key ] : null;
	}
	$post_id = $post_id ? $post_id : get_queried_object_id();
	$m       = get_post_meta( $post_id, '_cx', true );
	return ( is_array( $m ) && isset( $m[ $key ] ) && '' !== $m[ $key ] ) ? $m[ $key ] : null;
}

function cx_def( $key, $prop = 'default' ) {
	$scope = cx_is_site_key( $key ) ? 'site' : ( $GLOBALS['cx_tpl'] ?? cx_tpl() );
	$m     = cx_field_map( $scope );
	return $m[ $key ][ $prop ] ?? '';
}

function cx_val( $key ) {
	$v = cx_saved( $key );
	return null === $v ? cx_def( $key ) : $v;
}

/** Is a page section switched on? */
function cx_on( $gid ) {
	$off = get_post_meta( get_queried_object_id(), '_cx_off', true );
	return ! ( is_array( $off ) && in_array( $gid, $off, true ) );
}

/** Admin shorthand: *words* = red italic (<em>). */
function cx_to_friendly( $html ) {
	return preg_replace( '#<em>(.*?)</em>#s', '*$1*', (string) $html );
}

function cx_from_friendly( $text ) {
	return preg_replace( '/\*([^*\n]+)\*/', '<em>$1</em>', (string) $text );
}

function cx_allowed_inline() {
	return array(
		'em'     => array(),
		'b'      => array(),
		'strong' => array(),
		'i'      => array(),
		'small'  => array(),
		'br'     => array(),
		'sup'    => array(),
		'sub'    => array(),
		'span'   => array( 'class' => true ),
		'a'      => array( 'href' => true, 'target' => true, 'rel' => true, 'class' => true ),
	);
}
