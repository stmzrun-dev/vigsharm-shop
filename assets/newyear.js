/* New Year landing: bauble prices + product grid from catalog feed */
(function () {
  'use strict';

  var BAUBLE_SLUGS = ['imennoj-elochnyj-shar', 'elochnyj-shar-s-foto', 'elochnyj-shar-s-peryami'];

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function isNyProduct(p) {
    if (!p) return false;
    if (String(p.category || '') === 'Новый год') return true;
    var tags = p.tags || [];
    for (var i = 0; i < tags.length; i++) {
      if (tags[i] === 'Новый год') return true;
    }
    var hol = (p.client_options && p.client_options.unit_holiday) || p.holiday_only || '';
    return String(hol) === 'Новый год';
  }

  function productPhoto(p, size) {
    var key = (window.vigCatalogThumb ? window.vigCatalogThumb(p) : '') ||
      (window.vigGridPhoto ? window.vigGridPhoto(p) : '') ||
      p.thumb_photo ||
      (p.image_keys && p.image_keys[0]) ||
      (p.photos && p.photos[0]) ||
      p.main_photo ||
      '';
    if (!key) return '';
    var w = Number(size) || 640;
    if (w < 400) w = 400;
    return window.vigImage ? window.vigImage(key, w) : key;
  }

  function productHref(p) {
    var slug = p.slug || p.id;
    if (slug === 'imennoj-elochnyj-shar') return 'bauble-named-lite.html';
    if (slug === 'elochnyj-shar-s-foto') return 'bauble-photo-lite.html';
    if (slug === 'elochnyj-shar-s-peryami') return 'bauble-feather-lite.html';
    return 'product.html?slug=' + encodeURIComponent(slug);
  }

  function syncBaubles(products) {
    BAUBLE_SLUGS.forEach(function (slug) {
      var card = document.querySelector('a.ny-bauble[data-slug="' + slug + '"]');
      var img = card && card.querySelector('img');
      var priceEl = card && card.querySelector('small');
      var item = products.filter(function (p) { return p && p.slug === slug; })[0];
      var photo = item && ((window.vigCatalogThumb ? window.vigCatalogThumb(item) : '') ||
        (window.vigGridPhoto ? window.vigGridPhoto(item) : (item.main_photo || '')));
      if (img && photo) img.src = window.vigImage ? window.vigImage(photo, 640) : photo;
      if (priceEl && item && item.price != null && !isNaN(Number(item.price))) {
        priceEl.textContent = Number(item.price).toLocaleString('ru-RU') + ' ₽';
      }
    });
  }

  function fillGrid(products) {
    var grid = document.getElementById('ny-page-grid');
    var empty = document.getElementById('ny-page-empty');
    if (!grid) return;
    var items = products.filter(function (p) {
      if (!isNyProduct(p)) return false;
      if (BAUBLE_SLUGS.indexOf(p.slug) >= 0) return false;
      if (p.scene === 'unit_balloon') return false;
      var cat = String(p.category || '').toLowerCase();
      if (cat.indexOf('поштучно') !== -1) return false;
      var article = String(p.article || '');
      if (/^UNT[-_]/.test(article)) return false;
      return !!productPhoto(p, 400);
    });
    if (!items.length) {
      grid.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    grid.innerHTML = items.map(function (p) {
      var href = productHref(p);
      var heroAttr = '';
      if (href.indexOf('product.html') === 0 && window.vigHeroSrc) {
        var heroSrc = window.vigHeroSrc(p);
        if (heroSrc) heroAttr = ' data-hero="' + escapeHtml(heroSrc) + '"';
      }
      return (
        '<a class="ny-page-card" href="' + href + '"' + heroAttr + '>' +
        '<img src="' + productPhoto(p, 400) + '" alt="" width="400" height="400" loading="lazy" decoding="async"/>' +
        '<span><strong>' + escapeHtml(p.title) + '</strong>' +
        '<small>' + Number(p.price).toLocaleString('ru-RU') + ' ₽</small></span></a>'
      );
    }).join('');
  }

  (window.vigFetchProducts
    ? window.vigFetchProducts()
    : fetch('https://vigsharm-api.vigsharm.workers.dev/api/products', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (data) { return (data.ok && Array.isArray(data.products)) ? data.products : []; })
  )
    .then(function (raw) {
      var products = (window.vigStorefrontProducts || window.vigNormalizeProducts)(raw || []);
      syncBaubles(products);
      fillGrid(products);
    })
    .catch(function () {
      var empty = document.getElementById('ny-page-empty');
      if (empty) {
        empty.hidden = false;
        empty.textContent = 'Не удалось загрузить каталог. Откройте полку «Новый год» в каталоге.';
      }
    });
})();
