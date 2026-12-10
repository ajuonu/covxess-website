<?php
/** Any new page made in the WordPress editor (the designed pages have their own templates). */
get_header();
while ( have_posts() ) :
	the_post();
	?>
<main id="main">
	<?php cx_simple_hero( '', get_the_title(), has_excerpt() ? get_the_excerpt() : '', has_post_thumbnail() ? get_the_post_thumbnail_url( null, 'full' ) : '' ); ?>
<section class="section prose-sec">
  <div class="wrap"><div class="prose"><?php the_content(); ?></div></div>
</section>
</main>
	<?php
endwhile;
get_footer();
