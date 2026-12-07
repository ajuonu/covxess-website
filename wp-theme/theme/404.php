<?php
/** Page not found. */
get_header();
?>
<main id="main">
<?php cx_simple_hero( 'Error 404', 'This page has <em>moved on.</em>', 'The page you were looking for is not here. Try the home page or the menu above.' ); ?>
<section class="section prose-sec"><div class="wrap"><a class="btn btn-primary magnetic" href="<?php echo esc_url( home_url( '/' ) ); ?>"><span>Back to home</span></a></div></section>
</main>
<?php
get_footer();
