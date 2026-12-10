<?php
/** Insights: the list of articles (the WordPress "posts page"), also used for categories and archives. */
cx_page_context( 'insights', '', '' );
get_header();
$title = is_home() ? 'Insights' : wp_strip_all_tags( get_the_archive_title() );
$lede  = is_home() ? 'Thinking, news and lessons from across CovXess Group: consulting, technology, skills and social impact.' : wp_strip_all_tags( get_the_archive_description() );
$crumbs = is_home() ? array() : array( ( get_option( 'page_for_posts' ) ? get_permalink( get_option( 'page_for_posts' ) ) : home_url( '/' ) ) => 'Insights' );
?>
<main id="main">
<?php cx_simple_hero( is_home() ? 'Insights' : 'Insights', $title, $lede, '', $crumbs ); ?>
<section class="section prose-sec">
  <div class="wrap">
  <?php if ( have_posts() ) : ?>
    <div class="post-grid">
    <?php while ( have_posts() ) : the_post(); get_template_part( 'parts/post-card' ); endwhile; ?>
    </div>
    <nav class="pager" aria-label="More articles"><?php echo paginate_links( array( 'prev_text' => '←', 'next_text' => '→' ) ); // phpcs:ignore ?></nav>
  <?php else : ?>
    <p class="empty-note">New articles are on the way. In the meantime, <a class="link-arrow" href="<?php echo esc_url( cx_url( 'work' ) ); ?>">see our work <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></p>
  <?php endif; ?>
  </div>
</section>
</main>
<?php
get_footer();
