<?php
/**
 * First activation: create the pages, home page, Insights page, menus and pretty links,
 * so a fresh WordPress looks like the finished site straight away. Safe to run again:
 * it only adds what is missing.
 */

defined( 'ABSPATH' ) || exit;

function cx_install() {
	$ids = array();
	foreach ( cx_schema()['pages'] as $tpl => $p ) {
		$slug = 'index' === $tpl ? 'home' : $tpl;
		$page = get_page_by_path( $slug );
		if ( ! $page ) {
			$id = wp_insert_post( array(
				'post_type'   => 'page',
				'post_status' => 'publish',
				'post_title'  => $p['title'],
				'post_name'   => $slug,
				'menu_order'  => count( $ids ),
			) );
		} else {
			$id = $page->ID;
		}
		$ids[ $tpl ] = $id;
	}
	$ins = get_page_by_path( 'insights' );
	$ins = $ins ? $ins->ID : wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Insights', 'post_name' => 'insights' ) );

	update_option( 'show_on_front', 'page' );
	update_option( 'page_on_front', $ids['index'] );
	update_option( 'page_for_posts', $ins );
	if ( ! get_option( 'permalink_structure' ) ) {
		update_option( 'permalink_structure', '/%postname%/' );
	}
	if ( in_array( get_option( 'blogname' ), array( '', 'My WordPress Website', 'My WordPress Site', 'WordPress' ), true ) ) {
		update_option( 'blogname', 'CovXess Group' );
	}
	if ( 'Just another WordPress site' === get_option( 'blogdescription' ) || '' === get_option( 'blogdescription' ) ) {
		update_option( 'blogdescription', 'Building the tech and business leaders of tomorrow, today.' );
	}

	// Menus, unless the site already has them.
	$locs = get_theme_mod( 'nav_menu_locations', array() );
	$names = array( 'primary' => 'Main menu', 'mobile' => 'Phone menu', 'footer_group' => 'The Group', 'footer_explore' => 'Explore' );
	foreach ( cx_default_menus() as $loc => $items ) {
		if ( ! empty( $locs[ $loc ] ) && wp_get_nav_menu_object( $locs[ $loc ] ) ) {
			continue;
		}
		$menu = wp_get_nav_menu_object( $names[ $loc ] );
		$mid  = $menu ? $menu->term_id : wp_create_nav_menu( $names[ $loc ] );
		if ( is_wp_error( $mid ) ) {
			continue;
		}
		if ( ! $menu ) {
			$add = function ( $d, $parent = 0 ) use ( $mid, $ids, $ins ) {
				$pid = 'insights' === $d[0] ? $ins : ( $ids[ $d[0] ] ?? 0 );
				return wp_update_nav_menu_item( $mid, 0, array(
					'menu-item-title'       => $d[1],
					'menu-item-object'      => 'page',
					'menu-item-object-id'   => $pid,
					'menu-item-type'        => 'post_type',
					'menu-item-status'      => 'publish',
					'menu-item-description' => $d[2] ?? '',
					'menu-item-parent-id'   => $parent,
				) );
			};
			foreach ( $items as $d ) {
				$top = $add( $d );
				foreach ( $d[3] ?? array() as $k ) {
					$add( $k, $top );
				}
			}
		}
		$locs[ $loc ] = $mid;
	}
	set_theme_mod( 'nav_menu_locations', $locs );
	flush_rewrite_rules();
}

add_action( 'after_switch_theme', 'cx_install' );
