<?php
/**
 * CovXess Group theme.
 *
 * The page templates are generated from the static site (wp-theme/tools/convert.py),
 * so the design matches it exactly. Every text, photo and number on those pages is
 * an editable field under Pages > Edit, and site-wide text (header, footer, call to
 * action) is under Appearance > CovXess Site.
 */

defined( 'ABSPATH' ) || exit;

define( 'CX_VERSION', '1.2.0' );
define( 'CX_DIR', get_template_directory() );

require CX_DIR . '/inc/fields.php';
require CX_DIR . '/inc/render.php';
require CX_DIR . '/inc/menus.php';
require CX_DIR . '/inc/admin.php';
require CX_DIR . '/inc/contact.php';
require CX_DIR . '/inc/setup.php';
require CX_DIR . '/inc/pwa.php';

add_action( 'after_setup_theme', function () {
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'html5', array( 'search-form', 'gallery', 'caption', 'style', 'script' ) );
	add_theme_support( 'responsive-embeds' );
	add_theme_support( 'align-wide' );
	add_theme_support( 'editor-styles' );
	add_editor_style( 'assets/editor.css' );
	register_nav_menus( array(
		'primary'        => 'Main menu (top of the page)',
		'mobile'         => 'Phone menu',
		'footer_group'   => 'Footer: first column',
		'footer_explore' => 'Footer: second column',
	) );
} );

add_action( 'wp_enqueue_scripts', function () {
	$ver = CX_VERSION . '-' . filemtime( CX_DIR . '/assets/main.js' );
	wp_enqueue_style( 'covxess', cx_asset( 'main.css' ), array(), $ver );
	wp_enqueue_style( 'covxess-wp', get_stylesheet_uri(), array( 'covxess' ), $ver );
	wp_enqueue_script( 'covxess', cx_asset( 'main.js' ), array(), $ver, true );
	wp_add_inline_script( 'covxess', 'window.CX_WP=' . wp_json_encode( array(
		'home'  => home_url( '/' ),
		'ajax'  => admin_url( 'admin-ajax.php' ),
		'nonce' => wp_create_nonce( 'cx_contact' ),
		'sw'    => home_url( '/sw.js' ),
	) ) . ';', 'before' );
	// WordPress adds block styles we don't use on the generated pages.
	if ( cx_tpl() ) {
		wp_dequeue_style( 'wp-block-library' );
		wp_dequeue_style( 'global-styles' );
		wp_dequeue_style( 'classic-theme-styles' );
	}
}, 20 );

// The bundle is an ES module.
add_filter( 'script_loader_tag', function ( $tag, $handle ) {
	if ( 'covxess' === $handle ) {
		$tag = str_replace( '<script ', '<script type="module" crossorigin ', $tag );
	}
	return $tag;
}, 10, 2 );

// No emoji script: it fights with the site's own type.
remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );

// Titles read "Page | CovXess Group", like the static site, and never repeat the site name.
add_filter( 'document_title_separator', function () {
	return '|';
} );
add_filter( 'document_title_parts', function ( $parts ) {
	$site = $parts['site'] ?? get_bloginfo( 'name' );
	if ( isset( $parts['tagline'] ) && 0 === strcasecmp( trim( $parts['tagline'] ), trim( $site ) ) ) {
		unset( $parts['tagline'] );
	}
	if ( isset( $parts['title'], $parts['site'] ) && false !== stripos( $parts['title'], $parts['site'] ) ) {
		unset( $parts['site'] );
	}
	return $parts;
} );
