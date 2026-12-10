<?php
/**
 * Menus, rendered with the exact markup the design expects.
 * Edit them under Appearance > Menus. A second-level item becomes a dropdown entry;
 * its "Description" shows as the small grey line under the name.
 */

defined( 'ABSPATH' ) || exit;

/** Items of a menu location as a tree: [ [item, children[]], ... ]. */
function cx_menu_tree( $location ) {
	$locs = get_nav_menu_locations();
	if ( empty( $locs[ $location ] ) ) {
		return null;
	}
	$items = wp_get_nav_menu_items( $locs[ $location ] );
	if ( ! $items ) {
		return null;
	}
	$top = array();
	$kids = array();
	foreach ( $items as $it ) {
		if ( $it->menu_item_parent ) {
			$kids[ $it->menu_item_parent ][] = $it;
		} else {
			$top[] = $it;
		}
	}
	$out = array();
	foreach ( $top as $it ) {
		$out[] = array( $it, $kids[ $it->ID ] ?? array() );
	}
	return $out;
}

/** The design marks the current page with data-p="<page name>". */
function cx_item_p( $it ) {
	if ( 'post_type' === $it->type && 'page' === $it->object ) {
		if ( (int) get_option( 'page_on_front' ) === (int) $it->object_id ) {
			return 'index';
		}
		if ( (int) get_option( 'page_for_posts' ) === (int) $it->object_id ) {
			return 'insights';
		}
		return get_post_field( 'post_name', $it->object_id );
	}
	if ( 'custom' === $it->type && trailingslashit( $it->url ) === home_url( '/' ) ) {
		return 'index';
	}
	return '';
}

function cx_a( $it, $inner, $class = '' ) {
	$p = cx_item_p( $it );
	return sprintf(
		'<a href="%s"%s%s%s>%s</a>',
		esc_url( $it->url ),
		$p ? ' data-p="' . esc_attr( $p ) . '"' : '',
		$class ? ' class="' . esc_attr( $class ) . '"' : '',
		$it->target ? ' target="' . esc_attr( $it->target ) . '" rel="noopener"' : '',
		$inner
	);
}

/** Built-in menus, used until menus are assigned (and to create them on activation). */
function cx_default_menus() {
	$g = array(
		array( 'consulting', 'CovXess Consulting', 'Strategy, re-engineering, PMO', 'Consulting' ),
		array( 'technologies', 'CovXess Technologies', 'Software, hardware, platforms', 'Technologies' ),
		array( 'kodex3', 'Kodex3 Hub', 'Skills, bootcamps, careers', 'Kodex3' ),
		array( 'foundation', 'Andrew & Celine Foundation', 'Women, youth, communities', 'Foundation' ),
		array( 'farms', 'CovXess Farms', 'Agribusiness, livestock, agritech', 'Farms' ),
	);
	$sv = array(
		array( 'services-technology', 'Technology & Digital Transformation', 'Software, hardware, data, AI, cloud, security', 'Technology & Digital Transformation' ),
		array( 'services-business', 'Business Consulting & Services', 'Transformation, process, PMO, brand, growth', 'Business Consulting & Services' ),
		array( 'services-consulting', 'Management & General Consulting', 'Strategy, organisation, governance, policy', 'Management & General Consulting' ),
		array( 'services-capacity', 'Capacity Building & Training', 'Academies, bootcamps, leadership, certification', 'Capacity Building & Training' ),
		array( 'services-agriculture', 'Agriculture & Agribusiness', 'Farms, agritech, agro-allied, Farmers Connect', 'Agriculture & Agribusiness' ),
		array( 'services-health', 'Health & Digital Health', 'Health systems, data, financing, telehealth', 'Health & Digital Health' ),
		array( 'services-social', 'Social Sector & Impact', 'Foundation programmes, CSR, NGO support', 'Social Sector & Impact' ),
	);
	return array(
		'primary'        => array(
			array( 'about', 'About', '', array(
				array( 'about', 'About CovXess Group', 'Vision, mission, purpose and values' ),
				array( 'history', 'Our History', 'Our story and transformation agenda' ),
				array( 'advantages', 'Our Unique Advantages', 'Why institutions choose us' ),
				array( 'methodology', 'Our Methodology', 'One framework across the group' ),
				array( 'partners', 'Our Partners', 'Strategic and technology partners' ),
				array( 'chairman', "From the Chairman's Desk", 'A message from our Chairman' ),
				array( 'contact', 'Contact Us', 'Offices, phone and enquiry form' ),
			) ),
			array( 'group', 'The Group', '', array_map( function ( $x ) { return array( $x[0], $x[1], $x[2] ); }, $g ) ),
			array( 'services', 'Services', '', array_merge( array( array( 'services', 'All services', 'Our seven service areas at a glance' ) ), array_map( function ( $x ) { return array( $x[0], $x[1], $x[2] ); }, $sv ) ) ),
			array( 'industries', 'Industries' ),
			array( 'work', 'Work' ),
			array( 'insights', 'Insights' ),
		),
		'mobile'         => array(
			array( 'index', 'Home' ),
			array( 'about', 'About', '', array( array( 'history', 'Our History' ), array( 'advantages', 'Unique Advantages' ), array( 'methodology', 'Methodology' ), array( 'partners', 'Partners' ), array( 'chairman', "Chairman's Desk" ), array( 'contact', 'Contact Us' ) ) ),
			array( 'group', 'The Group', '', array_map( function ( $x ) { return array( $x[0], $x[3] ); }, $g ) ),
			array( 'services', 'Services', '', array_map( function ( $x ) { return array( $x[0], $x[3] ); }, $sv ) ),
			array( 'industries', 'Industries' ),
			array( 'work', 'Our Work' ),
			array( 'insights', 'Insights' ),
			array( 'contact', 'Contact' ),
		),
		'footer_group'   => array_map( function ( $x ) { return array( $x[0], 'kodex3' === $x[0] ? 'Kodex3 Hub' : $x[1] ); }, $g ),
		'footer_explore' => array(
			array( 'about', 'About us' ),
			array( 'history', 'Our history' ),
			array( 'advantages', 'Unique advantages' ),
			array( 'methodology', 'Our methodology' ),
			array( 'partners', 'Our partners' ),
			array( 'chairman', "From the Chairman's Desk" ),
			array( 'services', 'Services' ),
			array( 'services-agriculture', 'Agriculture' ),
			array( 'services-health', 'Health' ),
			array( 'industries', 'Industries' ),
			array( 'work', 'Our work' ),
			array( 'insights', 'Insights' ),
			array( 'contact', 'Contact' ),
		),
	);
}

/** Turn the default menu definition into the same shape cx_menu_tree() returns. */
function cx_default_tree( $location ) {
	$mk = function ( $d ) {
		$url = 'insights' === $d[0] ? ( get_option( 'page_for_posts' ) ? get_permalink( get_option( 'page_for_posts' ) ) : home_url( '/insights/' ) ) : cx_url( $d[0] );
		return (object) array( 'url' => $url, 'title' => $d[1], 'description' => $d[2] ?? '', 'target' => '', 'type' => 'cx', 'p' => $d[0] );
	};
	$out = array();
	foreach ( cx_default_menus()[ $location ] ?? array() as $d ) {
		$out[] = array( $mk( $d ), array_map( $mk, $d[3] ?? array() ) );
	}
	return $out;
}

function cx_menu( $location, $mode ) {
	$tree = cx_menu_tree( $location );
	if ( null === $tree && 'mobile' === $location ) {
		$tree = cx_menu_tree( 'primary' );
	}
	if ( null === $tree ) {
		$tree = cx_default_tree( $location );
	}
	$a = function ( $it, $inner, $class = '' ) {
		if ( isset( $it->p ) ) {
			$p = 'index' === $it->p ? 'index' : $it->p;
			return sprintf( '<a href="%s" data-p="%s"%s>%s</a>', esc_url( $it->url ), esc_attr( $p ), $class ? ' class="' . esc_attr( $class ) . '"' : '', $inner );
		}
		return cx_a( $it, $inner, $class );
	};
	$chev = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
	$html = "\n";
	$n    = 0;
	foreach ( $tree as list( $it, $kids ) ) {
		$t = esc_html( $it->title );
		if ( 'desktop' === $mode ) {
			if ( $kids ) {
				$html .= '    <div class="dd">' . "\n      " . $a( $it, $t . ' ' . $chev, 'dd-top' ) . "\n      <div class=\"dd-panel" . ( count( $kids ) > 7 ? ' dd-mega' : '' ) . "\">\n";
				foreach ( $kids as $k ) {
					$html .= '        ' . $a( $k, '<b>' . esc_html( $k->title ) . '</b>' . ( $k->description ? '<small>' . esc_html( $k->description ) . '</small>' : '' ) ) . "\n";
				}
				$html .= "      </div>\n    </div>\n";
			} else {
				$html .= '    ' . $a( $it, $t ) . "\n";
			}
		} elseif ( 'mobile' === $mode ) {
			$html .= '    ' . $a( $it, sprintf( '<small>%02d</small>', $n++ ) . $t ) . "\n";
			if ( $kids ) {
				$html .= '    <div class="menu-sub">';
				foreach ( $kids as $k ) {
					$html .= $a( $k, esc_html( $k->title ) );
				}
				$html .= "</div>\n";
			}
		} else {
			$html .= $a( $it, $t );
			foreach ( $kids as $k ) {
				$html .= $a( $k, esc_html( $k->title ) );
			}
		}
	}
	echo $html . '  '; // phpcs:ignore -- built from escaped parts
}

function cx_menu_title( $location, $default ) {
	$locs = get_nav_menu_locations();
	$name = '';
	if ( ! empty( $locs[ $location ] ) ) {
		$m    = wp_get_nav_menu_object( $locs[ $location ] );
		$name = $m ? $m->name : '';
	}
	echo esc_html( $name ? $name : $default );
}
