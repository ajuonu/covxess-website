<?php
/** Fallback template. */
if ( is_singular() ) {
	require __DIR__ . '/page.php';
} else {
	require __DIR__ . '/home.php';
}
