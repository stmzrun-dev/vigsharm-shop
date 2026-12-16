/* Ранний сезон из localStorage — до первой отрисовки, без вспышки обычного героя. */
(function () {
  'use strict';
  var KEY = 'vig_season';
  var NY_HERO_SRC = 'images/season/ny-hero.webp?v=20261215';
  var NY_HERO_ALT = 'Снеговик, Дед Мороз и ёлка из воздушных шаров';
  var NY_TRUST = 'Доставка по Армавиру 200 ₽ · к Новому году лучше заказать заранее';
  var NY_EYEBROW = '<strong>Новый год</strong> · Армавир';
  var NY_TITLE = '<span>Новый год</span> <b class="hero-accent-pill">в шарах</b>';
  var NY_MESSAGE = 'Ёлочные шары с именем и фото, фигуры и композиции. Изготовим за 2–3 дня · заказы до 30 декабря.';
  var NY_PRIMARY_HREF = 'newyear.html';
  var NY_PRIMARY_TEXT = 'К Новому году';
  var NY_SECONDARY_HREF = 'catalog.html';
  var NY_SECONDARY_TEXT = 'Весь каталог';
  var NY_SECONDARY_CLASS = 'button button-outline';

  var season = '';
  try { season = localStorage.getItem(KEY) || ''; } catch (e) { /* ignore */ }

  if (season && season !== 'none') {
    document.documentElement.setAttribute('data-season', season);
  }

  if (season === 'newyear') {
    var preload = document.querySelector('link[rel="preload"][as="image"]');
    if (preload) preload.setAttribute('href', NY_HERO_SRC);
  }

  function rememberAttr(el, name, value) {
    if (!el.getAttribute(name)) el.setAttribute(name, value);
  }

  function bootHero() {
    if (season !== 'newyear') return;
    var hero = document.querySelector('main > section.hero');
    if (!hero) return;
    var img = hero.querySelector('.hero-media img');
    if (img && img.getAttribute('src') !== NY_HERO_SRC) {
      rememberAttr(img, 'data-season-src', img.getAttribute('src') || '');
      rememberAttr(img, 'data-season-alt', img.alt || '');
      img.src = NY_HERO_SRC;
      img.alt = NY_HERO_ALT;
    }
    var trust = hero.querySelector('.hero-trust');
    if (trust) {
      rememberAttr(trust, 'data-season-trust', trust.textContent || '');
      trust.textContent = NY_TRUST;
    }
    var eyebrow = hero.querySelector('.hero-copy > .eyebrow');
    if (eyebrow) {
      rememberAttr(eyebrow, 'data-season-html', eyebrow.innerHTML);
      eyebrow.innerHTML = NY_EYEBROW;
    }
    var title = hero.querySelector('.playful-title');
    if (title) {
      rememberAttr(title, 'data-season-html', title.innerHTML);
      title.innerHTML = NY_TITLE;
    }
    var message = hero.querySelector('.hero-message');
    if (message) {
      rememberAttr(message, 'data-season-html', message.innerHTML);
      message.textContent = NY_MESSAGE;
    }
    var primary = hero.querySelector('.hero-actions .button-primary');
    if (primary) {
      rememberAttr(primary, 'data-season-href', primary.getAttribute('href') || '');
      rememberAttr(primary, 'data-season-text', primary.textContent || '');
      primary.setAttribute('href', NY_PRIMARY_HREF);
      primary.textContent = NY_PRIMARY_TEXT;
    }
    var secondary = hero.querySelector('.hero-actions a.hero-secondary-link, .hero-actions a.button-outline');
    if (secondary) {
      rememberAttr(secondary, 'data-season-href', secondary.getAttribute('href') || '');
      rememberAttr(secondary, 'data-season-text', secondary.textContent || '');
      rememberAttr(secondary, 'data-season-class', secondary.className || '');
      secondary.className = NY_SECONDARY_CLASS;
      secondary.setAttribute('href', NY_SECONDARY_HREF);
      secondary.textContent = NY_SECONDARY_TEXT;
    }
  }

  window.vigBootSeasonHero = bootHero;
  if (document.querySelector('main > section.hero')) bootHero();
})();
