<?php
/**
 * Template tags used by the generated templates.
 */

defined( 'ABSPATH' ) || exit;

function cx_page_context( $page, $parent, $tpl ) {
	$GLOBALS['cx_page']   = $page;
	$GLOBALS['cx_parent'] = $parent;
	$GLOBALS['cx_tpl']    = $tpl;
}

function cx_asset( $path ) {
	return get_template_directory_uri() . '/assets/' . ltrim( $path, '/' );
}

/** Permalink of one of the site's pages by its static name (about, work, ...). */
function cx_url( $slug, $hash = '' ) {
	static $cache = array();
	if ( ! isset( $cache[ $slug ] ) ) {
		if ( 'index' === $slug || 'home' === $slug ) {
			$cache[ $slug ] = home_url( '/' );
		} else {
			$p              = get_page_by_path( $slug );
			$cache[ $slug ] = $p ? get_permalink( $p ) : home_url( '/' . $slug . '/' );
		}
	}
	return $cache[ $slug ] . $hash;
}

/** Links inside field text written as about.html still work. */
function cx_fix_links( $html ) {
	return preg_replace_callback( '/href="([a-z0-9-]+)\.html(#[\w-]+)?"/', function ( $m ) {
		return 'href="' . esc_url( cx_url( $m[1], $m[2] ?? '' ) ) . '"';
	}, $html );
}

/** Echo a text field (inner HTML of a heading, paragraph, ...). */
function cx_e( $key ) {
	$saved = cx_saved( $key );
	if ( null === $saved ) {
		echo cx_fix_links( cx_def( $key ) ); // phpcs:ignore -- trusted default from the theme
		return;
	}
	echo cx_fix_links( wp_kses( cx_from_friendly( $saved ), cx_allowed_inline() ) ); // phpcs:ignore
}

function cx_attr( $key ) {
	echo esc_attr( cx_val( $key ) );
}

function cx_href( $key ) {
	$v = cx_saved( $key . '_url' );
	echo esc_url( null === $v ? cx_def( $key, 'url' ) : $v, array( 'http', 'https', 'mailto', 'tel' ) );
}

function cx_img( $key ) {
	$v = cx_val( $key );
	if ( is_numeric( $v ) ) {
		$v = wp_get_attachment_image_url( (int) $v, 'full' );
	} elseif ( $v && ! preg_match( '#^(https?:)?//|^/#', $v ) ) {
		$v = cx_asset( $v );
	}
	echo esc_url( $v );
}

/** Animated number: "17000+" becomes data-to=17000 data-suffix=+. */
function cx_stat( $key, $tag, $class ) {
	$v   = trim( (string) cx_val( $key ) );
	$tag = tag_escape( $tag );
	if ( preg_match( '/^([^\d]*)([\d,.]+)(.*)$/u', $v, $m ) && '' === $m[1] ) {
		$n = str_replace( ',', '', $m[2] );
		printf( '<%1$s class="%2$s" data-to="%3$s" data-suffix="%4$s">0</%1$s>', $tag, esc_attr( $class ), esc_attr( $n ), esc_attr( $m[3] ) );
	} else {
		printf( '<%1$s>%2$s</%1$s>', $tag, esc_html( $v ) );
	}
}

/** One-item-per-line lists: client logos and the practice ticker. */
function cx_list( $key, $format ) {
	$items = array_values( array_filter( array_map( 'trim', explode( "\n", (string) cx_val( $key ) ) ) ) );
	if ( 'logo' === $format ) {
		echo "\n    ";
		foreach ( $items as $i ) {
			echo '<span>' . esc_html( $i ) . '</span>';
		}
		echo "\n    ";
		foreach ( $items as $i ) {
			echo '<span aria-hidden="true">' . esc_html( $i ) . '</span>';
		}
		echo "\n  ";
		return;
	}
	$row = '';
	foreach ( $items as $i ) {
		$row .= '<span>' . esc_html( $i ) . '</span><b>✕</b>';
	}
	echo "\n    " . $row . "\n    " . $row . "\n  "; // phpcs:ignore -- escaped above
}

/** The official CX logo as inline SVG. */
function cx_mark( $class ) {
	static $n = 0, $g = null;
	if ( null === $g ) {
		$g = require CX_DIR . '/inc/mark-data.php';
	}
	$id = 'cxg' . ( ++$n );
	printf(
		'<svg class="%1$s" viewBox="0 0 2000 1202" aria-hidden="true" focusable="false"><defs><linearGradient id="%2$s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF1A1A"/><stop offset=".45" stop-color="#C40008"/><stop offset="1" stop-color="#7A0000"/></linearGradient></defs><path fill="currentColor" d="%3$s"/><circle cx="%4$s" cy="%5$s" r="%6$s" fill="url(#%2$s)"/><path fill="url(#%2$s)" d="%7$s"/></svg>',
		esc_attr( $class ), $id, $g['body'], $g['cx'], $g['cy'], $g['r'], $g['leg']
	);
}

function cx_body_attrs() {
	$page   = $GLOBALS['cx_page'] ?? '';
	$parent = $GLOBALS['cx_parent'] ?? '';
	if ( '' === $page ) {
		if ( is_home() || is_singular( 'post' ) || is_category() || is_tag() || is_date() || is_author() ) {
			$page = 'insights';
		} elseif ( is_page() ) {
			$page = get_post_field( 'post_name', get_queried_object_id() );
		}
	}
	printf( 'data-page="%s" data-parent="%s" id="top" ', esc_attr( $page ), esc_attr( $parent ) );
	body_class();
}

function cx_meta_description() {
	$d = '';
	if ( cx_tpl() ) {
		$GLOBALS['cx_tpl'] = cx_tpl();
		$d                 = cx_val( 'seo_description' );
	} elseif ( is_singular() ) {
		$d = get_the_excerpt( get_queried_object_id() );
	} else {
		$d = get_bloginfo( 'description' );
	}
	if ( $d ) {
		printf( '<meta name="description" content="%s">' . "\n", esc_attr( wp_strip_all_tags( $d ) ) );
	}
}

/** Small page hero for ordinary pages, posts and the Insights list. */
function cx_simple_hero( $label, $title, $lede = '', $photo = '', $crumbs = array() ) {
	?>
<section class="phero phero-sm">
  <div class="scene phero-scene" data-scene="abuja"<?php echo $photo ? ' data-photo="' . esc_attr( $photo ) . '" data-eager="1"' : ''; ?> data-alt=""></div>
  <div class="phero-scrim" aria-hidden="true"></div>
  <div class="wrap phero-in">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="<?php echo esc_url( home_url( '/' ) ); ?>">Home</a><?php foreach ( $crumbs as $url => $name ) : ?><a href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $name ); ?></a><?php endforeach; ?><span><?php echo esc_html( wp_strip_all_tags( $title ) ); ?></span></nav>
    <?php if ( $label ) : ?><p class="label"><?php echo esc_html( $label ); ?></p><?php endif; ?>
    <h1 class="phero-title split"><?php echo wp_kses( $title, cx_allowed_inline() ); ?></h1>
    <?php if ( $lede ) : ?><p class="phero-lede reveal-up"><?php echo esc_html( $lede ); ?></p><?php endif; ?>
  </div>
</section>
	<?php
}
