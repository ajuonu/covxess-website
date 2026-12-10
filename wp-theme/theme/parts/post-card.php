<?php
/** One article card in the Insights grid. */
$cat = get_the_category();
?>
<a class="post-card reveal-up" href="<?php the_permalink(); ?>">
  <div class="post-img">
    <?php if ( has_post_thumbnail() ) : the_post_thumbnail( 'medium_large', array( 'loading' => 'lazy', 'alt' => '' ) ); else : ?>
      <span class="cx-ph" aria-hidden="true"><?php cx_mark( 'ph-mark' ); ?></span>
    <?php endif; ?>
  </div>
  <p class="case-sector"><?php echo esc_html( get_the_date( 'j M Y' ) . ( $cat ? ' · ' . $cat[0]->name : '' ) ); ?></p>
  <h3><?php the_title(); ?></h3>
  <p><?php echo esc_html( wp_trim_words( get_the_excerpt(), 24 ) ); ?></p>
  <span class="more">Read more <i>→</i></span>
</a>
