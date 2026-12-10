/* CovXess editing screens: restore buttons and the Media Library picker. */
jQuery(function ($) {
  $(document).on('click', '.cx-restore', function () {
    const f = $(this).closest('.cx-field');
    f.find('[data-default]').each(function () { $(this).val($(this).data('default')).trigger('input'); });
  });
  $(document).on('click', '.cx-pick', function (e) {
    e.preventDefault();
    const box = $(this).closest('.cx-media');
    const frame = wp.media({ title: 'Choose a photo', button: { text: 'Use this photo' }, library: { type: 'image' }, multiple: false });
    frame.on('select', function () {
      const a = frame.state().get('selection').first().toJSON();
      const url = (a.sizes && a.sizes.large ? a.sizes.large.url : a.url);
      box.find('input').val(url);
      box.find('img').attr('src', url);
    });
    frame.open();
  });
  $(document).on('input', '.cx-media input', function () {
    const v = $(this).val();
    $(this).closest('.cx-media').find('img').attr('src', /^photo-/.test(v) ? 'https://images.unsplash.com/' + v + '?w=320&q=60' : v);
  });
});
