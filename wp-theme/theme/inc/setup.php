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
	$locs   = get_theme_mod( 'nav_menu_locations', array() );
	$legacy = array();
	$names = array( 'primary' => 'Main menu', 'mobile' => 'Phone menu', 'footer_group' => 'The Group', 'footer_explore' => 'Explore' );
	foreach ( cx_default_menus() as $loc => $items ) {
		if ( ! empty( $locs[ $loc ] ) && wp_get_nav_menu_object( $locs[ $loc ] ) ) {
			// Sites set up by theme 1.0 didn't record which menus the theme made: go by the name it gave them.
			$auto = get_option( 'cx_auto_menus', null );
			if ( null === $auto && wp_get_nav_menu_object( $locs[ $loc ] )->name === $names[ $loc ] ) {
				$legacy[ $loc ] = (int) $locs[ $loc ];
			}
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
	if ( ! empty( $legacy ) ) {
		update_option( 'cx_auto_menus', array_merge( $legacy, get_option( 'cx_auto_menus', array() ) ) );
	}
	cx_sync_menus( $ids, $ins );
	update_option( 'cx_version', CX_VERSION );
	flush_rewrite_rules();
}

/**
 * Menus the theme built itself get any pages a later theme version adds.
 * Nothing is removed or renamed, and menus someone made themselves are left alone.
 */
function cx_sync_menus( $ids, $ins ) {
	$auto = get_option( 'cx_auto_menus', array() );
	$defs = cx_default_menus();
	foreach ( $auto as $loc => $mid ) {
		if ( empty( $defs[ $loc ] ) || ! wp_get_nav_menu_object( $mid ) ) {
			continue;
		}
		$items = wp_get_nav_menu_items( $mid, array( 'post_status' => 'any' ) );
		$have  = array(); // "parentPageId:pageId" => menu item id
		$byid  = array();
		foreach ( (array) $items as $it ) {
			$byid[ $it->ID ] = (int) $it->object_id;
		}
		foreach ( (array) $items as $it ) {
			$parent_page = $it->menu_item_parent ? ( $byid[ $it->menu_item_parent ] ?? 0 ) : 0;
			$have[ $parent_page . ':' . (int) $it->object_id ] = $it->ID;
		}
		$pid = function ( $slug ) use ( $ids, $ins ) {
			return 'insights' === $slug ? $ins : ( $ids[ $slug ] ?? 0 );
		};
		$add = function ( $d, $parent_item, $parent_page ) use ( $mid, $pid, &$have ) {
			$page = $pid( $d[0] );
			$key  = $parent_page . ':' . $page;
			if ( ! $page || isset( $have[ $key ] ) ) {
				return $have[ $key ] ?? 0;
			}
			$id = wp_update_nav_menu_item( $mid, 0, array(
				'menu-item-title'       => $d[1],
				'menu-item-object'      => 'page',
				'menu-item-object-id'   => $page,
				'menu-item-type'        => 'post_type',
				'menu-item-status'      => 'publish',
				'menu-item-description' => $d[2] ?? '',
				'menu-item-parent-id'   => $parent_item,
			) );
			return $have[ $key ] = is_wp_error( $id ) ? 0 : $id;
		};
		$order = array();
		foreach ( $defs[ $loc ] as $d ) {
			$top     = $add( $d, 0, 0 );
			$order[] = $top;
			foreach ( $d[3] ?? array() as $k ) {
				if ( $top ) {
					$order[] = $add( $k, $top, $pid( $d[0] ) );
				}
			}
		}
		// Put the theme's items back in the intended order; anything else keeps its place after them.
		$n = 0;
		foreach ( array_filter( $order ) as $item ) {
			wp_update_post( array( 'ID' => $item, 'menu_order' => ++$n ) );
		}
		foreach ( (array) wp_get_nav_menu_items( $mid, array( 'post_status' => 'any' ) ) as $it ) {
			if ( ! in_array( $it->ID, $order, true ) ) {
				wp_update_post( array( 'ID' => $it->ID, 'menu_order' => ++$n ) );
			}
		}
	}
}

add_action( 'after_switch_theme', 'cx_install' );

// A newer theme version adds its new pages and menu items once, on the next dashboard visit.
add_action( 'admin_init', function () {
	if ( get_option( 'cx_version' ) !== CX_VERSION && current_user_can( 'edit_theme_options' ) ) {
		cx_install();
	}
} );
