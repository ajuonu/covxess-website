<?php
/** One Insights article. */
cx_page_context( 'insights', '', '' );
get_header();
while ( have_posts() ) :
	the_post();
	$cat    = get_the_category();
	$photo  = has_post_thumbnail() ? get_the_post_thumbnail_url( null, 'full' ) : '';
	$posts_page = get_option( 'page_for_posts' ) ? get_permalink( get_option( 'page_for_posts' ) ) : home_url( '/' );
	?>
<main id="main">
	<?php cx_simple_hero( $cat ? $cat[0]->name : 'Insights', get_the_title(), has_excerpt() ? get_the_excerpt() : '', $photo, array( $posts_page => 'Insights' ) ); ?>
<section class="section prose-sec">
  <div class="wrap">
    <article class="prose">
      <p class="post-meta"><span><b><?php echo esc_html( get_the_date( 'j F Y' ) ); ?></b></span><span><?php echo esc_html( max( 1, (int) round( str_word_count( wp_strip_all_tags( get_the_content() ) ) / 220 ) ) ); ?> min read</span><span><?php the_author(); ?></span></p>
      <?php the_content(); ?>
      <nav class="post-nav" aria-label="More articles">
        <?php $p = get_previous_post(); $n = get_next_post(); ?>
        <?php if ( $p ) : ?><a href="<?php echo esc_url( get_permalink( $p ) ); ?>"><small>Previous</small><?php echo esc_html( get_the_title( $p ) ); ?></a><?php else : ?><span></span><?php endif; ?>
        <?php if ( $n ) : ?><a href="<?php echo esc_url( get_permalink( $n ) ); ?>" style="text-align:right"><small>Next</small><?php echo esc_html( get_the_title( $n ) ); ?></a><?php endif; ?>
      </nav>
    </article>
  </div>
</section>
</main>
	<?php
endwhile;
get_footer();
