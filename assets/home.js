/* VigSharm homepage: popular products, characters toggle, mobile CTA */
(function () {
  'use strict';

  var homeProducts = [];
  var BAUBLE_SLUGS = ['imennoj-elochnyj-shar', 'elochnyj-shar-s-foto', 'elochnyj-shar-s-peryami'];
  var NY_PIN_SLUGS = ['snezhnyy-drug', 'snegovik-v-naushnikah', 'vozdushnyy-kurazh', 'zelyonyy-ugryumets'];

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
    return window.vigImage ? window.vigImage(key, size || 480) : key;
  }

  function productHref(p) {
    var slug = p.slug || p.id;
    if (slug === 'imennoj-elochnyj-shar') return 'bauble-named-lite.html';
    if (slug === 'elochnyj-shar-s-foto') return 'bauble-photo-lite.html';
    if (slug === 'elochnyj-shar-s-peryami') return 'bauble-feather-lite.html';
    return 'product.html?slug=' + encodeURIComponent(slug);
  }

  function syncBaubleCards(products) {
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

  function fillNyShowcase(products) {
    var wrap = document.getElementById('ny-showcase');
    var scroll = document.getElementById('ny-showcase-scroll');
    if (!wrap || !scroll) return;
    var items = (products || []).filter(function (p) {
      if (!isNyProduct(p)) return false;
      if (BAUBLE_SLUGS.indexOf(p.slug) >= 0) return false;
      /* Только композиции/наборы — не поштучные с полки НГ */
      if (p.scene === 'unit_balloon') return false;
      var cat = String(p.category || '').toLowerCase();
      if (cat.indexOf('поштучно') !== -1) return false;
      var article = String(p.article || '');
      if (/^UNT[-_]/.test(article)) return false;
      return true;
    });
    /* Prefer compositions / figures with photos; cap length */
    items = items.filter(function (p) { return !!productPhoto(p, 320); }).slice(0, 10);
    if (!items.length) {
      wrap.hidden = true;
      scroll.innerHTML = '';
      return;
    }
    scroll.innerHTML = items.map(function (p) {
      var src = productPhoto(p, 320);
      var href = productHref(p);
      var heroAttr = '';
      if (href.indexOf('product.html') === 0 && window.vigHeroSrc) {
        var heroSrc = window.vigHeroSrc(p);
        if (heroSrc) heroAttr = ' data-hero="' + escapeHtml(heroSrc) + '"';
      }
      return (
        '<a class="ny-showcase-card" href="' + href + '"' + heroAttr + '>' +
        '<img src="' + src + '" alt="" width="320" height="320" loading="lazy" decoding="async"/>' +
        '<span><strong>' + escapeHtml(p.title) + '</strong>' +
        '<small>' + Number(p.price).toLocaleString('ru-RU') + ' ₽</small></span></a>'
      );
    }).join('');
    wrap.hidden = false;
  }

  function renderPopular(products) {
    var list = document.getElementById('popular-list');
    var section = document.getElementById('products');
    if (!list) return;
    var seasonOn = document.documentElement.getAttribute('data-season') === 'newyear';
    var nyPinned = [];
    if (seasonOn) {
      nyPinned = NY_PIN_SLUGS.map(function (slug) {
        return products.filter(function (p) { return p && p.slug === slug; })[0];
      }).filter(Boolean).slice(0, 2);
    }
    var feed = products.filter(function (p) {
      if (!p) return false;
      if (p.slug === 'elochnyj-shar-s-peryami') return false;
      if (p.scene === 'unit_balloon') return false;
      var cat = String(p.category || '').toLowerCase();
      if (cat.indexOf('поштучно') !== -1) return false;
      if (nyPinned.some(function (n) { return n && n.slug === p.slug; })) return false;
      return true;
    });
    if (nyPinned.length) feed = nyPinned.concat(feed);
    if (!feed.length) {
      if (section) section.style.display = 'none';
      return;
    }
    if (section) section.style.display = '';
    list.innerHTML = feed.slice(0, 4).map(function (p) {
      var key = (window.vigCatalogThumb ? window.vigCatalogThumb(p) : '') ||
        (window.vigGridPhoto ? window.vigGridPhoto(p) : '') ||
        p.thumb_photo ||
        (p.image_keys && p.image_keys[0]) ||
        (p.photos && p.photos[0]) ||
        p.main_photo ||
        '';
      var img = key
        ? '<img src="' + window.vigImage(key, 640) + '" data-key="' + escapeHtml(key) + '" alt="' + escapeHtml(p.title) + '" loading="lazy" decoding="async" width="640" height="640"/>'
        : '';
      var requestBadge = p.available_on_request ? '<em class="product-request-badge">Под заказ</em>' : '';
      var cat = String(p.category || '').trim();
      if (cat === 'Универсальные') cat = '';
      var advanceBadge = (!requestBadge && p.needs_advance_order && !cat)
        ? '<em class="product-advance-badge">Заказ за 1–2 дня</em>'
        : '';
      var badge = requestBadge || advanceBadge;
      var heroSrc = window.vigHeroSrc ? window.vigHeroSrc(p) : '';
      var heroAttr = heroSrc ? ' data-hero="' + escapeHtml(heroSrc) + '"' : '';
      return (
        '<a class="live-product-card" href="product.html?slug=' + encodeURIComponent(p.slug || p.id) + '"' + heroAttr + ' aria-label="Подробнее: ' + escapeHtml(p.title) + '">' +
        '<span class="live-product-image">' + img + '</span>' +
        '<span class="live-product-copy">' +
        '<span class="live-product-meta"><small>' + escapeHtml(cat || 'Композиция') + '</small>' + badge + '</span>' +
        '<strong>' + escapeHtml(p.title) + '</strong>' +
        '<span>' + escapeHtml(p.short_description || '') + '</span>' +
        '<span class="live-product-price-row"><b class="live-product-price">' + Number(p.price).toLocaleString('ru-RU') + ' ₽</b><span class="live-product-more" aria-hidden="true">Подробнее</span></span>' +
        '</span></a>'
      );
    }).join('');
  }

  function refreshHomeFromProducts() {
    if (!homeProducts.length) return;
    syncBaubleCards(homeProducts);
    fillNyShowcase(homeProducts);
    renderPopular(homeProducts);
  }

  /* ---------- Popular products (first 4 from catalog feed) ---------- */
  var list = document.getElementById('popular-list');
  var section = document.getElementById('products');
  if (list) {
    (window.vigFetchProducts
      ? window.vigFetchProducts()
      : fetch('https://vigsharm-api.vigsharm.workers.dev/api/products', { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (data) { return (data.ok && Array.isArray(data.products)) ? data.products : []; })
    )
      .then(function (raw) {
        homeProducts = (window.vigStorefrontProducts || window.vigNormalizeProducts)(raw || []);
        refreshHomeFromProducts();
        revealHash();
      })
      .catch(function () {
        if (section) section.style.display = 'none';
        revealHash();
      });
  }

  document.documentElement.addEventListener('vigseason', function () {
    refreshHomeFromProducts();
  });

  /* Products above the hash targets load after the first scroll. */
  function revealHash() {
    var id = (location.hash || '').replace('#', '');
    if (!id) return;
    var el = document.getElementById(id);
    if (!el || !el.scrollIntoView) return;
    var margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    var delta = el.getBoundingClientRect().top - margin;
    if (Math.abs(delta) < 24 || Math.abs(delta) > 900) return;
    requestAnimationFrame(function () {
      try { el.scrollIntoView({ behavior: 'auto', block: 'start' }); }
      catch (e) { el.scrollIntoView(); }
    });
  }

  /* ---------- Characters expand/collapse ---------- */
  var scroll = document.querySelector('.character-scroll');
  var toggle = document.querySelector('.all-characters');
  var CHAR_PREVIEW = 12;
  if (scroll && toggle) {
    var cards = scroll.querySelectorAll('.character-card');
    var total = cards.length || 33;
    /* Не качаем фото скрытых героев, пока не нажали «Показать всех». */
    cards.forEach(function (card, idx) {
      if (idx < CHAR_PREVIEW) return;
      var img = card.querySelector('img');
      if (!img || !img.getAttribute('src')) return;
      img.setAttribute('data-src', img.getAttribute('src'));
      img.removeAttribute('src');
    });
    toggle.innerHTML = 'Показать всех персонажей (' + total + ')<span aria-hidden="true">↓</span>';
    toggle.addEventListener('click', function () {
      var expanded = scroll.classList.toggle('characters-expanded');
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      if (expanded) {
        cards.forEach(function (card, idx) {
          if (idx < CHAR_PREVIEW) return;
          var img = card.querySelector('img');
          if (!img) return;
          var src = img.getAttribute('data-src');
          if (src && !img.getAttribute('src')) img.setAttribute('src', src);
        });
      }
      toggle.innerHTML = expanded
        ? 'Свернуть список<span aria-hidden="true">↑</span>'
        : 'Показать всех персонажей (' + total + ')<span aria-hidden="true">↓</span>';
    });
  }

  /* ---------- Soft section reveals (phone / tablet / desktop) ---------- */
  function initSoftReveals() {
    var reduce = window.vigPrefersReducedMotion
      ? window.vigPrefersReducedMotion()
      : (function () {
          try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
          catch (e) { return false; }
        })();
    if (reduce || !('IntersectionObserver' in window)) return;

    document.documentElement.classList.add('js-mm-motion');

    var sectionSels = [
      '.ny-baubles',
      '.quick-recipient-section',
      '#products',
      '#catalog',
      '#budget',
      '#characters',
      '#delivery',
      '.service-info',
      '#about',
      '.faq-section'
    ];
    var targets = [];
    sectionSels.forEach(function (sel) {
      var el = document.querySelector(sel);
      if (el && targets.indexOf(el) < 0) targets.push(el);
    });

    function markChildren(parentSel, childSel, max) {
      var parent = document.querySelector(parentSel);
      if (!parent) return;
      var kids = parent.querySelectorAll(childSel);
      var n = Math.min(kids.length, max || 4);
      for (var i = 0; i < n; i++) {
        kids[i].classList.add('mm-reveal-child');
        kids[i].style.setProperty('--mm-d', (i * 55) + 'ms');
        if (targets.indexOf(kids[i]) < 0) targets.push(kids[i]);
      }
    }
    markChildren('.quick-recipient-section', '.quick-recipient-card', 4);
    markChildren('#budget', '.budget-card', 4);

    targets.forEach(function (el) {
      if (el.classList.contains('mm-reveal-child')) return;
      el.classList.add('mm-reveal');
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.14 });

    targets.forEach(function (el) {
      if (el.hidden) return;
      io.observe(el);
    });

    /* NY showcase fills later — reveal when it becomes visible. */
    var ny = document.getElementById('ny-showcase');
    if (ny) {
      var mo = new MutationObserver(function () {
        if (ny.hidden || ny.classList.contains('mm-reveal')) return;
        ny.classList.add('mm-reveal');
        io.observe(ny);
      });
      mo.observe(ny, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSoftReveals);
  } else {
    initSoftReveals();
  }

})();
