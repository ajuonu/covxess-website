<?php
/**
 * The editing screens: a "Page content" panel on each designed page and the
 * Appearance > CovXess Site screen for the header, footer and call to action.
 */

defined( 'ABSPATH' ) || exit;

/* Designed pages are edited through fields, not the block editor. */
add_filter( 'use_block_editor_for_post', function ( $use, $post ) {
	return cx_tpl_for( $post ) ? false : $use;
}, 10, 2 );

add_action( 'add_meta_boxes_page', function ( $post ) {
	if ( ! cx_tpl_for( $post ) ) {
		return;
	}
	remove_post_type_support( 'page', 'editor' );
	remove_post_type_support( 'page', 'thumbnail' );
	add_meta_box( 'cx-fields', 'Page content', 'cx_page_box', 'page', 'normal', 'high' );
} );

function cx_page_box( $post ) {
	$tpl = cx_tpl_for( $post );
	$def = cx_schema()['pages'][ $tpl ];
	$m   = get_post_meta( $post->ID, '_cx', true );
	$off = get_post_meta( $post->ID, '_cx_off', true );
	wp_nonce_field( 'cx_save_' . $post->ID, 'cx_nonce' );
	echo '<p class="cx-help">Everything on this page is below, section by section, in the order it appears. Change any text and click <b>Update</b>. Words between <code>*stars*</code> show in red italics. <b>Restore</b> puts back the original wording. Keep this page\'s web address (slug) as <code>' . esc_html( $post->post_name ) . '</code>, or it loses its design.</p>';
	cx_render_groups( $def['groups'], is_array( $m ) ? $m : array(), is_array( $off ) ? $off : array(), 'cx' );
}

add_action( 'save_post_page', function ( $post_id ) {
	if ( ! isset( $_POST['cx_nonce'] ) || ! wp_verify_nonce( sanitize_key( $_POST['cx_nonce'] ), 'cx_save_' . $post_id ) ) {
		return;
	}
	if ( ! current_user_can( 'edit_page', $post_id ) || wp_is_post_revision( $post_id ) ) {
		return;
	}
	$tpl = cx_tpl_for( $post_id );
	if ( ! $tpl ) {
		return;
	}
	list( $vals, $off ) = cx_collect( cx_schema()['pages'][ $tpl ]['groups'], 'cx' );
	update_post_meta( $post_id, '_cx', $vals );
	update_post_meta( $post_id, '_cx_off', $off );
} );

/** Read posted fields; only values that differ from the default are stored. */
function cx_collect( $groups, $name ) {
	$in   = isset( $_POST[ $name ] ) && is_array( $_POST[ $name ] ) ? wp_unslash( $_POST[ $name ] ) : array(); // phpcs:ignore -- sanitised per field below
	$show = isset( $_POST[ $name . '_show' ] ) && is_array( $_POST[ $name . '_show' ] ) ? array_map( 'sanitize_key', wp_unslash( $_POST[ $name . '_show' ] ) ) : array();
	$vals = array();
	$off  = array();
	foreach ( $groups as $g ) {
		if ( ! empty( $g['toggle'] ) && ! in_array( $g['id'], $show, true ) ) {
			$off[] = $g['id'];
		}
		foreach ( $g['fields'] as $f ) {
			$k = $f['key'];
			if ( ! isset( $in[ $k ] ) ) {
				continue;
			}
			$v = (string) $in[ $k ];
			switch ( $f['type'] ) {
				case 'text':
				case 'link':
					$v = trim( wp_kses( cx_from_friendly( $v ), cx_allowed_inline() ) );
					$d = trim( $f['default'] );
					break;
				case 'list':
				case 'textarea':
					$v = trim( sanitize_textarea_field( $v ) );
					$d = trim( $f['default'] );
					break;
				case 'image':
				case 'photo':
					$v = trim( preg_match( '/^photo-[\w-]+$/', trim( $v ) ) ? trim( $v ) : esc_url_raw( $v ) );
					$d = $f['default'];
					break;
				default:
					$v = trim( sanitize_text_field( $v ) );
					$d = trim( $f['default'] );
			}
			$norm = function ( $x ) {
				return preg_replace( '/\s+/', ' ', html_entity_decode( trim( $x ), ENT_QUOTES, 'UTF-8' ) );
			};
			if ( '' !== $v && $norm( $v ) !== $norm( $d ) ) {
				$vals[ $k ] = $v;
			}
			if ( 'link' === $f['type'] && isset( $in[ $k . '_url' ] ) ) {
				$u = esc_url_raw( trim( (string) $in[ $k . '_url' ] ), array( 'http', 'https', 'mailto', 'tel' ) );
				if ( $u && $u !== $f['url'] ) {
					$vals[ $k . '_url' ] = $u;
				}
			}
		}
	}
	return array( $vals, $off );
}

function cx_render_groups( $groups, $vals, $off, $name ) {
	$first = true;
	foreach ( $groups as $g ) {
		if ( ! $g['fields'] ) {
			continue;
		}
		$on = ! in_array( $g['id'], $off, true );
		printf( '<details class="cx-group"%s><summary>%s <span>%d items</span></summary><div class="cx-body">', $first ? ' open' : '', esc_html( $g['label'] ), count( $g['fields'] ) );
		$first = false;
		if ( ! empty( $g['toggle'] ) ) {
			printf( '<label class="cx-show"><input type="checkbox" name="%s_show[]" value="%s"%s> Show this section on the page</label>', esc_attr( $name ), esc_attr( $g['id'] ), checked( $on, true, false ) );
		}
		foreach ( $g['fields'] as $f ) {
			cx_render_field( $f, $vals, $name );
		}
		echo '</div></details>';
	}
}

function cx_render_field( $f, $vals, $name ) {
	$k       = $f['key'];
	$id      = 'cx-' . $k;
	$field   = $name . '[' . $k . ']';
	$default = 'text' === $f['type'] || 'link' === $f['type'] ? cx_to_friendly( $f['default'] ) : $f['default'];
	$value   = isset( $vals[ $k ] ) ? ( 'text' === $f['type'] || 'link' === $f['type'] ? cx_to_friendly( $vals[ $k ] ) : $vals[ $k ] ) : $default;
	$label   = preg_replace( '/:.*$/', '', $f['label'] );
	echo '<div class="cx-field cx-' . esc_attr( $f['type'] ) . '">';
	printf( '<label for="%s">%s</label>', esc_attr( $id ), esc_html( $label ) );
	$long = strlen( $default ) > 90 || false !== strpos( $default, "\n" );
	switch ( $f['type'] ) {
		case 'list':
		case 'textarea':
			printf( '<textarea id="%s" name="%s" rows="%d" data-default="%s">%s</textarea>', esc_attr( $id ), esc_attr( $field ), 'list' === $f['type'] ? 8 : 3, esc_attr( $default ), esc_textarea( $value ) );
			break;
		case 'image':
		case 'photo':
			$src = $value;
			if ( $src && ! preg_match( '#^(https?:)?//|^/#', $src ) ) {
				$src = 0 === strpos( $src, 'photo-' ) ? 'https://images.unsplash.com/' . $src . '?w=320&q=60' : cx_asset( $src );
			}
			printf( '<div class="cx-media"><img src="%s" alt=""><div><input type="text" id="%s" name="%s" value="%s" data-default="%s"><button type="button" class="button cx-pick">Choose from Media Library</button></div></div>', esc_url( $src ), esc_attr( $id ), esc_attr( $field ), esc_attr( $value ), esc_attr( $default ) );
			break;
		default:
			if ( $long ) {
				printf( '<textarea id="%s" name="%s" rows="%d" data-default="%s">%s</textarea>', esc_attr( $id ), esc_attr( $field ), max( 2, min( 8, (int) ceil( strlen( $default ) / 90 ) ) ), esc_attr( $default ), esc_textarea( $value ) );
			} else {
				printf( '<input type="text" id="%s" name="%s" value="%s" data-default="%s">', esc_attr( $id ), esc_attr( $field ), esc_attr( $value ), esc_attr( $default ) );
			}
	}
	if ( 'link' === $f['type'] ) {
		$u = $vals[ $k . '_url' ] ?? $f['url'];
		printf( '<span class="cx-url">Link: <input type="text" name="%s[%s_url]" value="%s" data-default="%s"></span>', esc_attr( $name ), esc_attr( $k ), esc_attr( $u ), esc_attr( $f['url'] ) );
	}
	echo '<button type="button" class="cx-restore" title="Put back the original">Restore</button></div>';
}

/* Appearance > CovXess Site */
add_action( 'admin_menu', function () {
	add_theme_page( 'CovXess Site', 'CovXess Site', 'edit_theme_options', 'cx-site', 'cx_site_page' );
	// One-click links to each designed page.
	add_menu_page( 'Website pages', 'Website pages', 'edit_pages', 'cx-pages', 'cx_pages_page', 'dashicons-layout', 4 );
} );

function cx_site_page() {
	if ( isset( $_POST['cx_site_nonce'] ) && wp_verify_nonce( sanitize_key( $_POST['cx_site_nonce'] ), 'cx_site' ) && current_user_can( 'edit_theme_options' ) ) {
		list( $vals ) = cx_collect( cx_schema()['site'], 'cxs' );
		$o = get_option( 'cx_site', array() );
		$vals['contact_to'] = sanitize_email( wp_unslash( $_POST['cx_contact_to'] ?? '' ) );
		update_option( 'cx_site', $vals );
		echo '<div class="notice notice-success"><p>Saved. Your changes are live.</p></div>';
	}
	$o = get_option( 'cx_site', array() );
	echo '<div class="wrap"><h1>CovXess Site</h1><p class="cx-help">Text that appears on every page: the header, the red call-to-action band, the footer and the phone tab bar. Menus are under <a href="' . esc_url( admin_url( 'nav-menus.php' ) ) . '">Appearance &gt; Menus</a>.</p><form method="post">';
	wp_nonce_field( 'cx_site', 'cx_site_nonce' );
	echo '<details class="cx-group" open><summary>Contact form</summary><div class="cx-body"><div class="cx-field"><label for="cx-contact-to">Send website enquiries to</label><input type="email" id="cx-contact-to" name="cx_contact_to" value="' . esc_attr( $o['contact_to'] ?? '' ) . '" placeholder="info@covxess.com"></div><p class="cx-help">Every enquiry is also kept under <a href="' . esc_url( admin_url( 'edit.php?post_type=cx_enquiry' ) ) . '">Enquiries</a>, in case an email goes astray.</p></div></details>';
	cx_render_groups( cx_schema()['site'], $o, array(), 'cxs' );
	submit_button( 'Save changes' );
	echo '</form></div>';
}

function cx_pages_page() {
	echo '<div class="wrap"><h1>Website pages</h1><p class="cx-help">Pick a page to change its words and photos. New articles go under <a href="' . esc_url( admin_url( 'post-new.php' ) ) . '">Insights &gt; Add New</a>.</p><ul class="cx-pages">';
	foreach ( cx_schema()['pages'] as $tpl => $p ) {
		$id = 'index' === $tpl ? (int) get_option( 'page_on_front' ) : ( get_page_by_path( $tpl ) ? get_page_by_path( $tpl )->ID : 0 );
		if ( $id ) {
			printf( '<li><a class="button button-large" href="%s">%s</a> <a href="%s" target="_blank">view</a></li>', esc_url( get_edit_post_link( $id ) ), esc_html( $p['title'] ), esc_url( get_permalink( $id ) ) );
		}
	}
	echo '</ul></div>';
}

/* "Posts" are the Insights section. */
add_action( 'admin_menu', function () {
	global $menu;
	foreach ( $menu as $i => $m ) {
		if ( 'edit.php' === $m[2] ) {
			$menu[ $i ][0] = 'Insights'; // phpcs:ignore
		}
	}
}, 99 );

add_action( 'admin_enqueue_scripts', function ( $hook ) {
	wp_enqueue_media();
	wp_enqueue_style( 'cx-admin', get_template_directory_uri() . '/admin/admin.css', array(), CX_VERSION );
	wp_enqueue_script( 'cx-admin', get_template_directory_uri() . '/admin/admin.js', array( 'jquery' ), CX_VERSION, true );
} );
