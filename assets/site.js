/* VigSharm — shared site behaviour (header menu, contact modal, image fallback) */
(function () {
  'use strict';

  var PHONE = '79284440142';
  var PHONE_LABEL = '+7 928 444-01-42';
  var MAX_URL = 'https://max.ru/u/f9LHodD0cOJwY09H6Zj63nYK_X8tPZGb3CODIvTT7FWkRzrgbh5F582AiB8';
  var TG_URL = 'https://t.me/Olgamzz';
  var WA_TEXT = 'Здравствуйте! Хочу сделать заказ в Вигшарм.';
  // Worker API. *.workers.dev в РФ часто недоступен без VPN — используем свой домен.
  // Если и он не ответит, витрина берёт снимок data/products.json с того же хоста.
  window.VIG_API = 'https://api.vigsharm.ru';
  // Карточка на vigsharm.ru получает <base> на GitHub Pages. Относительный
  // data/products.json тогда уезжает не в тот снимок, что каталог. Берём origin страницы.
  // Карточка на vigsharm.ru получает <base> на github.io. Снимок надо брать
  // с адреса страницы (vigsharm.ru): github.io из РФ часто не открывается.
  window.vigSameOrigin = function (path) {
    try { return new URL(path, window.location.origin + '/').href; }
    catch (e) { return path; }
  };
  window.VIG_PRODUCTS_FALLBACK = window.vigSameOrigin('data/products.json');

  // Снимок с хоста сайта обычно быстрее. Если он не пришёл за несколько секунд,
  // один раз берём каталог с workers.dev. api.vigsharm.ru сюда не ставим:
  // ответ идёт слишком медленно, покупатель его не дождётся.
  window.VIG_PRODUCTS_TIMEOUT_MS = 9000;
  window.VIG_PRODUCTS_WORKER = 'https://vigsharm-api.vigsharm.workers.dev/api/products';

  window.vigFetchProducts = function () {
    function listFrom(data) {
      if (!data) return [];
      if (Array.isArray(data)) return data;
      if (Array.isArray(data.products)) return data.products;
      return [];
    }
    function load(url, opts) {
      opts = opts || {};
      return fetch(url, { cache: 'no-store', signal: opts.signal }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (data) {
        var list = listFrom(data);
        if (!list.length) throw new Error('empty products');
        return list;
      });
    }
    function loadWithTimeout(url) {
      var ms = Number(window.VIG_PRODUCTS_TIMEOUT_MS) || 9000;
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = null;
      if (ctrl) {
        timer = setTimeout(function () {
          try { ctrl.abort(); } catch (e) { /* ignore */ }
        }, ms);
      }
      return load(url, ctrl ? { signal: ctrl.signal } : {}).finally(function () {
        if (timer) clearTimeout(timer);
      });
    }
    function loadExtra() {
      return fetch(window.vigSameOrigin('data/catalog-extra.json'), { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(listFrom).catch(function () { return []; });
    }
    function mergeExtra(list) {
      return loadExtra().then(function (extra) {
        var have = {};
        (list || []).forEach(function (p) {
          if (p && p.slug) have[String(p.slug)] = 1;
        });
        var out = (list || []).slice();
        (extra || []).forEach(function (p) {
          if (!p || !p.slug || have[String(p.slug)]) return;
          if (p.status && p.status !== 'published') return;
          if (p.show_on_site === false || p.show_on_site === 0 || p.show_on_site === '0') return;
          out.unshift(p);
          have[String(p.slug)] = 1;
        });
        return out;
      });
    }
    var catalog = loadWithTimeout(window.VIG_PRODUCTS_FALLBACK).catch(function () {
      return loadWithTimeout(window.VIG_PRODUCTS_WORKER);
    });
    return catalog.then(mergeExtra);
  };

  /** Карточка по slug: снимок сайта и API наперегонки. API ждём не дольше 2 с. */
  var cardProductCache = {};
  var cardProductWait = {};
  var CARD_API_TIMEOUT_MS = 2000;
  window.vigLoadCardProduct = function (slug, apply) {
    function done(p) {
      if (p && typeof apply === 'function') apply(p);
      return p;
    }
    if (cardProductCache[slug]) return Promise.resolve(done(cardProductCache[slug]));
    if (cardProductWait[slug]) return cardProductWait[slug].then(done);
    function asProduct(data) {
      if (!data) return null;
      if (data.product && (data.product.slug || data.product.price != null)) return data.product;
      if (data.slug || data.price != null) return data;
      return null;
    }
    function remember(p) {
      if (!p) return false;
      cardProductCache[slug] = p;
      return true;
    }
    function findIn(list) {
      return (list || []).filter(function (item) {
        return item && (String(item.slug) === String(slug) || String(item.id) === String(slug));
      })[0] || null;
    }
    function listFrom(data) {
      if (!data) return [];
      if (Array.isArray(data)) return data;
      if (Array.isArray(data.products)) return data.products;
      return [];
    }
    function fetchJson(url, ms, cacheMode) {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = null;
      if (ctrl && ms) {
        timer = setTimeout(function () {
          try { ctrl.abort(); } catch (e) { /* ignore */ }
        }, ms);
      }
      var opts = { cache: cacheMode || 'default' };
      if (ctrl) opts.signal = ctrl.signal;
      return fetch(url, opts).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).finally(function () {
        if (timer) clearTimeout(timer);
      });
    }
    function fromSnapshot() {
      var extraUrl = window.vigSameOrigin('data/catalog-extra.json');
      var snapUrl = window.VIG_PRODUCTS_FALLBACK || window.vigSameOrigin('data/products.json');
      return new Promise(function (resolve) {
        var left = 2;
        var found = null;
        function take(list) {
          if (found) return;
          var p = findIn(list);
          if (p) {
            found = p;
            resolve(p);
            return;
          }
          left -= 1;
          if (left <= 0) resolve(null);
        }
        fetchJson(extraUrl, 4000, 'default').then(listFrom).then(take, function () { take([]); });
        fetchJson(snapUrl, 4000, 'default').then(listFrom).then(take, function () { take([]); });
      });
    }
    function fromApi() {
      var hosts = [
        (window.VIG_API || 'https://api.vigsharm.ru') + '/api/products/' + encodeURIComponent(slug),
        'https://vigsharm-api.vigsharm.workers.dev/api/products/' + encodeURIComponent(slug)
      ];
      function pull(i) {
        if (i >= hosts.length) return Promise.resolve(null);
        return fetchJson(hosts[i], CARD_API_TIMEOUT_MS, 'no-store').then(function (data) {
          var p = asProduct(data);
          if (!p) throw new Error('empty');
          return p;
        }).catch(function () { return pull(i + 1); });
      }
      return pull(0);
    }
    cardProductWait[slug] = new Promise(function (resolve) {
      var left = 2;
      var settled = false;
      function offer(p) {
        if (settled) return;
        if (remember(p)) {
          settled = true;
          resolve(p);
          return;
        }
        left -= 1;
        if (left <= 0) resolve(null);
      }
      fromSnapshot().then(offer, function () { offer(null); });
      fromApi().then(offer, function () { offer(null); });
    });
    return cardProductWait[slug].then(done);
  };

  window.vigBindCardPrice = function (slug, setPrice) {
    return window.vigLoadCardProduct(slug, function (p) {
      var n = Number(p && p.price);
      if (n > 0 && typeof setPrice === 'function') setPrice(n);
    });
  };

  /** Галерея именного, фото и перьевого шара: все кадры из карточки, не запасные примеры. */
  window.vigLoadCardPhotos = function (slug, apply) {
    var LEGACY_PREVIEW = {
      'imennoj-elochnyj-shar': [
        'bauble-ex-gift.webp', 'bauble-mode-name.webp', 'bauble-ex-mama.webp',
        'bauble-ex-family3.webp', 'bauble-mode-class.webp', 'bauble-mode-class-2.webp',
        'bauble-ex-class.webp', 'bauble-mode-logo-cup.webp', 'bauble-mode-logo-row.webp',
        'bauble-mode-logo-thanks.webp'
      ],
      'elochnyj-shar-s-foto': [
        'bauble-photo-in-hand.webp', 'bauble-photo-side.webp',
        'bauble-photo-gift-box.webp', 'bauble-photo-set.webp'
      ]
    };
    function photosOf(p) {
      if (!p) return [];
      var list = Array.isArray(p.photos) ? p.photos.filter(Boolean) : [];
      if (p.main_photo && list.indexOf(p.main_photo) < 0) list.unshift(p.main_photo);
      var legacy = LEGACY_PREVIEW[String(p.slug || slug || '')];
      if (legacy) {
        var fresh = list.filter(function (url) {
          var file = String(url).split('?')[0];
          return !legacy.some(function (name) { return file.indexOf(name) >= 0; });
        });
        if (fresh.length) list = fresh;
      }
      return list.slice(0, 10);
    }
    return window.vigLoadCardProduct(slug, function (p) {
      var list = photosOf(p);
      if (!list.length || typeof apply !== 'function') return;
      apply(list);
    });
  };

  // Приводит товар из Worker API (схема D1) к плоским полям витрины.
  // client_options (админка + legacy) → has_digit_choice / has_inscription / has_rental.
  function vigTruthy(v) {
    return v === true || v === 1 || v === '1';
  }
  /** false тоже считается заданным: админка сохранила выбор, витрина его не перебивает. */
  function vigFlagExplicit(v) {
    return v === true || v === false || v === 1 || v === 0 || v === '1' || v === '0';
  }
  function vigOptEnabled(opt) {
    if (opt === true || opt === 1 || opt === '1') return true;
    if (opt && typeof opt === 'object') return vigTruthy(opt.enabled);
    return false;
  }
  /** Сколько фольгированных цифр упомянуто в составе (1/2/0). */
  function vigCompositionDigitCount(composition) {
    var t = Array.isArray(composition) ? composition.join(' ') : String(composition || '');
    t = t.toLowerCase().replace(/ё/g, 'е');
    if (!t) return 0;
    if (/(?:^|[^\d])2\s+(?:[а-яa-z-]+\s+){0,3}цифр/.test(t)
      || /(?:^|[^а-яa-z0-9])две\s+(?:[а-яa-z-]+\s+){0,2}цифр/.test(t)) {
      return 2;
    }
    if (/цифр/.test(t)) return 1;
    return 0;
  }
  window.vigIsStorefrontVisible = function (p) {
    if (!p) return false;
    if (p.status && p.status !== 'published') return false;
    // Explicit hide without deleting. Missing field = legacy / pre-migration → still visible.
    if (p.show_on_site == null || p.show_on_site === '') return true;
    return vigTruthy(p.show_on_site);
  };
  /** Full frame for the product page. */
  window.vigProductPhoto = function (p) {
    if (!p) return '';
    var keys = p.image_keys;
    if ((!keys || !keys.length) && Array.isArray(p.photos) && p.photos.length) keys = p.photos;
    if (keys && keys.length && keys[0]) return keys[0];
    if (p.main_photo) return p.main_photo;
    return p.thumb_photo || '';
  };
  /** Catalog grid uses the same frame as the product page. A stored thumb can be an older shot. */
  window.vigProductThumb = function (p) {
    if (!p) return '';
    var photo = window.vigProductPhoto(p);
    if (photo) return photo;
    return p.thumb_photo || '';
  };
  /** Сетка каталога показывает тот же кадр, что страница товара. Старое превью — только если главного фото нет. */
  window.vigGridPhoto = function (p) {
    if (!p) return '';
    if (window.vigProductPhoto) {
      var photo = window.vigProductPhoto(p);
      if (photo) return photo;
    }
    return p.thumb_photo || '';
  };
  /**
   * Плитка каталога / главной: берём готовое thumb_photo (WebP ~480),
   * иначе тот же кадр, что на странице товара. Не мельчить — иначе мыло на Retina.
   */
  window.vigCatalogThumb = function (p) {
    if (!p) return '';
    var thumb = p.thumb_photo;
    if (thumb && /^https?:\/\//i.test(String(thumb))) return String(thumb);
    return window.vigGridPhoto ? window.vigGridPhoto(p) : '';
  };
  /** Русский список: «А и Б», «А, Б и В». */
  function joinRuList(parts) {
    var items = (parts || []).map(function (s) { return String(s || '').trim(); }).filter(Boolean);
    if (items.length <= 1) return items[0] || '';
    if (items.length === 2) return items[0] + ' и ' + items[1];
    return items.slice(0, -1).join(', ') + ' и ' + items[items.length - 1];
  }
  function splitRuList(text) {
    return String(text || '').split(/\s*,\s*|\s+и\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function appendRuListPhrase(base, phrase) {
    var extra = String(phrase || '').trim();
    var head = String(base || '').trim();
    if (!extra) return head;
    if (!head) return extra.charAt(0).toLocaleUpperCase('ru-RU') + extra.slice(1);
    if (head.toLowerCase().indexOf(extra.toLowerCase()) >= 0) return head;
    return joinRuList(splitRuList(head).concat([extra]));
  }
  // Обрывки состава («баблс с перьями», «надписью») показываем одним пунктом.
  // Копия worker/composition-join.js.
  function vigCompNorm(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е');
  }

  function vigOpensWithPhrase(line) {
    var t = vigCompNorm(line);
    return /(?:^|\s)со?\s+\S/.test(t) && !/(?:^|\s)с\s+\S+\s+сторон/.test(t);
  }

  function vigIsWithFragment(line) {
    var words = vigCompNorm(line).split(/\s+/)
      .map(function (w) { return w.replace(/^[^a-zа-я0-9]+|[^a-zа-я0-9]+$/g, ''); })
      .filter(Boolean);
    var start = /^\d/.test(words[0] || '') ? 1 : 0;
    for (var i = start; i < words.length && i < 4; i++) {
      var w = words[i];
      if (/^(?:с|со|из|в|во|на|для|без|под|над|от|по|к)$/.test(w)) return i > start;
      if (/^(?:хром|дом|гном|альбом|объем|шлем|крем|герой|слой|змей|хоккей|юбилей|музей|клей|дисплей|ручей|воробей|соловей)$/.test(w)) return false;
      if (/^(?:(?:не)?больш|золот|голуб|друг|втор|шест|седьм|восьм|прост|дорог|молод|крут|цветн|резн|смешн|жив|родн|прям|морск|двойн|именн|надувн|подвесн|расписн|ручн|стальн|светов|озорн|пуст|боков|шаров)ой$/.test(w) && i + 1 < words.length) continue;
      return /(?:[ое]м|[ое]й|[ое]ю|ью|[аяыиь]ми)$/.test(w);
    }
    return false;
  }

  function vigJoinComposition(lines) {
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var head = lines[i];
      var tail = [];
      if (vigOpensWithPhrase(head)) {
        while (i + 1 < lines.length && vigIsWithFragment(lines[i + 1])) tail.push(lines[++i]);
      }
      if (!tail.length) {
        out.push(head);
        continue;
      }
      var last = tail.pop();
      var glue = /\sи\s/i.test(last) ? ', ' : ' и ';
      out.push([head].concat(tail).join(', ') + glue + last);
    }
    return out;
  }

  /** Шляпная / Raffaello не трогаем. «коробка» на витрине — тот же шаблон, что в админке. */
  function vigIsGenericSurpriseBoxLine(s) {
    var raw = String(s || '').trim();
    if (!/коробк/i.test(raw)) return false;
    var t = raw.toLowerCase().replace(/ё/g, 'е');
    if (/шляпн|raffaello|раффаэлл|киндер|конфет/.test(t)) return false;
    var rest = t
      .replace(/коробк[а-я]*-?сюрприз[а-я]*/g, 'коробка')
      .replace(/\d+\s*[xх×]\s*\d+\s*[xх×]\s*\d+/g, ' ')
      .replace(/индивидуальн[а-я]*/g, ' ')
      .replace(/надпис[а-я]*/g, ' ')
      .replace(/декор[а-я]*/g, ' ')
      .replace(/сюрприз[а-я]*/g, ' ')
      .replace(/\d+/g, ' ')
      .replace(/[^a-zа-я\s]/g, ' ')
      .replace(/(?:^|\s)(?:с|со|и|из|в)(?=\s|$)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return !rest || /^коробк[а-я]*$/.test(rest);
  }

  function vigSanitizeCompositionBoxes(lines) {
    return (lines || []).map(function (line) {
      var s = String(line || '').trim();
      if (!vigIsGenericSurpriseBoxLine(s)) return s;
      var sizeM = s.match(/(\d+)\s*[xх×]\s*(\d+)\s*[xх×]\s*(\d+)/i);
      var size = sizeM ? sizeM[1] + 'x' + sizeM[2] + 'x' + sizeM[3] : '70x70x70';
      var countM = s.match(/^(\d+)\s+/);
      var count = countM ? countM[1] + ' ' : '';
      if (/надпис/i.test(s)) {
        return count + 'коробка ' + size + ' с индивидуальной надписью и декором';
      }
      return count + 'коробка ' + size + ' с декором';
    }).filter(Boolean);
  }
  window.vigNormalizeProduct = function (p) {
    if (!p) return p;
    p.sku = p.sku || p.article || '';
    p.description = p.description || p.full_description || '';
    p.character_name = p.character_name || p.character || '';
    /* Старое имя полки в карточках: на витрине везде «Шары Браш». */
    if (p.category === 'Шары Brush') p.category = 'Шары Браш';
    if (Array.isArray(p.tags)) {
      p.tags = p.tags.map(function (t) { return t === 'Шары Brush' ? 'Шары Браш' : t; });
    }
    var photos = Array.isArray(p.photos) ? p.photos.filter(Boolean) : [];
    if (p.main_photo && photos.indexOf(p.main_photo) < 0) photos.unshift(p.main_photo);
    if (Array.isArray(p.image_keys) && p.image_keys.length) {
      p.image_keys = p.image_keys.filter(Boolean);
    } else {
      p.image_keys = photos;
    }
    if (!p.image_keys.length && p.main_photo) p.image_keys = [p.main_photo];
    if (Array.isArray(p.composition)) {
      p.composition = vigJoinComposition(vigSanitizeCompositionBoxes(
        p.composition.map(function (s) { return String(s || '').trim(); }).filter(Boolean)
      )).join('\n');
    } else if (typeof p.composition === 'string' && p.composition.trim()) {
      p.composition = vigJoinComposition(vigSanitizeCompositionBoxes(
        p.composition.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean)
      )).join('\n');
    }

    var opts = p.client_options;
    if (typeof opts === 'string') {
      try { opts = JSON.parse(opts || '{}'); } catch (e) { opts = {}; }
    }
    opts = opts || {};

    // New admin flags + legacy nested objects from migration
    var digitOn = vigTruthy(opts.number_choice) || vigOptEnabled(opts.digit_choice);
    var digitExplicit = vigFlagExplicit(opts.number_choice)
      || (opts.digit_choice && typeof opts.digit_choice === 'object' && vigFlagExplicit(opts.digit_choice.enabled));
    var inscriptionOn = vigTruthy(opts.personal_inscription) || vigOptEnabled(opts.inscription);
    var inscriptionExplicit = vigFlagExplicit(opts.personal_inscription)
      || (opts.inscription && typeof opts.inscription === 'object' && vigFlagExplicit(opts.inscription.enabled));
    var tags = Array.isArray(p.tags) ? p.tags : [];
    var isSoftBouquet = opts.bouquet_type === 'teddy'
      || opts.bouquet_type === 'butterfly'
      || opts.bouquet_type === 'soap'
      || p.category === 'Букет с мишками'
      || p.category === 'Букет с бабочками'
      || p.category === 'Букет из мыльных роз'
      || tags.indexOf('Букет с мишками') >= 0
      || tags.indexOf('Букет с бабочками') >= 0
      || tags.indexOf('Букет из мыльных роз') >= 0;
    var rentalOn = vigTruthy(opts.photozone_rental) || vigOptEnabled(opts.rental);
    var rentalExplicit = vigFlagExplicit(opts.photozone_rental)
      || (opts.rental && typeof opts.rental === 'object' && vigFlagExplicit(opts.rental.enabled));
    var availableOn = vigTruthy(opts.available_on_request) || vigOptEnabled(opts.available_on_request);
    var requestExplicit = vigFlagExplicit(opts.available_on_request);
    var advanceOn = vigTruthy(opts.advance_order_1_2_days) || vigOptEnabled(opts.advance_order)
      || vigTruthy(opts.advance_order);
    var advanceExplicit = vigFlagExplicit(opts.advance_order_1_2_days) || vigFlagExplicit(opts.advance_order);
    var isBouquet = p.scene === 'handheld_bouquet'
      || p.category === 'Букет из шаров'
      || p.category === 'Крафтовый букет'
      || p.category === 'Цветы из шаров';
    var isFlowerBouquet = opts.bouquet_type === 'flowers'
      || p.category === 'Цветы из шаров'
      || (Array.isArray(p.tags) && p.tags.indexOf('Цветы из шаров') >= 0);
    var isPhotozone = p.scene === 'photozone' || p.category === 'Фотозона';
    var isFloor = p.scene === 'floor' || p.category === 'Напольные композиции';
    var isFigures = p.scene === 'balloon_figures' || p.category === 'Фигуры из шаров';
    var isWallOnly = p.scene === 'wall_only';
    var isCeiling = p.scene === 'ceiling';
    var pzType = opts.photozone_type || '';
    var floorType = opts.floor_type === 'air' ? 'air' : '';
    var compJoined = Array.isArray(p.composition) ? p.composition.join(' ') : String(p.composition || '');
    var floorShelf = p.category === 'Напольные композиции'
      || (Array.isArray(p.tags) && p.tags.indexOf('Напольные композиции') >= 0);
    // Подсказки для старых карточек без сохранённого флага. Явный true/false из админки не перебиваем.
    if (!advanceExplicit) {
      if (floorShelf) advanceOn = true;
      if (isFloor && floorType === 'air') {
        advanceOn = true;
      } else if (!advanceOn && (isFigures || isBouquet)) {
        advanceOn = true;
      }
      if (!advanceOn && /коробк/i.test(compJoined)) {
        advanceOn = true;
      }
    }
    if (isPhotozone) {
      if (!advanceExplicit) advanceOn = true;
      if (!rentalExplicit) rentalOn = true;
      if (!pzType) {
        var hintItem = (opts.rental && opts.rental.item) || '';
        var compHint = Array.isArray(p.composition) ? p.composition.join(' ') : String(p.composition || '');
        var compLow = compHint.toLowerCase().replace(/ё/g, 'е');
        if (/мольбер|полистирол/.test(compLow) || /мольбер/i.test(hintItem)) pzType = 'easel';
        else if (/каркас|кругл|обруч/.test(compLow) || /каркас/i.test(hintItem)) pzType = 'frame';
        else pzType = /мольбер/i.test(hintItem) ? 'easel' : 'frame';
      }
      if (pzType === 'easel' && !inscriptionOn && !inscriptionExplicit) inscriptionOn = true;
    }
    // Фольгированный букет без сохранённого флага — персональная надпись.
    // Мишки, бабочки, мыльные розы и явный false из админки не включаем сами.
    if (!inscriptionExplicit && !inscriptionOn && isBouquet && !isFlowerBouquet && !isSoftBouquet) {
      inscriptionOn = true;
    }
    // В составе «коробка» / «… с надписью» / «с индивидуальной надписью» — только если флаг не сохранён.
    if (!inscriptionExplicit && !inscriptionOn && !isFlowerBouquet && /надпис|индивидуальн|коробк/i.test(compJoined)) {
      inscriptionOn = true;
    }
    if (!inscriptionExplicit && isFlowerBouquet) inscriptionOn = false;

    var isSurprise = p.scene === 'surprise'
      || p.category === 'Шар-сюрприз'
      || (Array.isArray(p.tags) && p.tags.indexOf('Шар-сюрприз') >= 0);
    if (isSurprise) {
      p.is_surprise = true;
      p.surprise_pose = opts.surprise_pose === 'hang' ? 'hang' : 'stand';
      p.surprise_gift = vigTruthy(opts.surprise_gift);
      p.surprise_money = !p.surprise_gift && !!(opts.surprise_money || opts.surprise_bills);
      p.surprise_options = p.surprise_gift || p.surprise_pose !== 'hang';
      if (!inscriptionExplicit) inscriptionOn = false;
    }

    // «1 цифра» / «2 цифры» в составе — только если оператор сам не сохранил флаг.
    var compDigits = vigCompositionDigitCount(p.composition);
    if (!digitExplicit && !digitOn && compDigits > 0) {
      digitOn = true;
    }
    var unitDigit = opts.unit_type === 'digit'
      || p.category === 'Фольгированные цифры'
      || (Array.isArray(p.tags) && p.tags.indexOf('Фольгированные цифры') >= 0);
    // Праздничная или «Цифра …»: на фото уже готовое число, клиент его не выбирает.
    // «Цифры золото» и другие серии — выбор цифры остаётся.
    var printedDigit = unitDigit && (
      !!String(opts.unit_holiday || '').trim()
      || /^цифра\s/i.test(String(p.title || '').trim())
    );
    if (!digitExplicit && printedDigit) digitOn = false;
    else if (!digitExplicit && unitDigit) digitOn = true;

    if (digitOn) {
      p.has_digit_choice = true;
      var digitCount = unitDigit
        ? 1
        : ((opts.digit_choice && opts.digit_choice.count_on_photo) || p.digit_count_on_photo || compDigits || 1);
      p.digit_count_on_photo = Math.min(2, Math.max(1, Number(digitCount) || 1));
      // Напольные, фигуры, стена и потолок: количество цифр фиксировано.
      // Поштучные цифры: одна в цене, вторую можно добавить за 900 ₽.
      p.digit_count_locked = unitDigit ? false : !!(isFloor || isWallOnly || isFigures || isCeiling);
      p.is_floor_composition = unitDigit ? false : !!(isFloor || isFigures);
    } else if (digitExplicit || p.has_digit_choice == null) {
      p.has_digit_choice = false;
    }

    if (inscriptionOn) {
      p.has_inscription = true;
      if (p.inscription_price == null) {
        p.inscription_price = (opts.inscription && opts.inscription.price != null)
          ? Number(opts.inscription.price) || 0
          : 0;
      }
    } else {
      p.has_inscription = false;
    }

    if (rentalOn) {
      p.has_rental = true;
      var rental = opts.rental && typeof opts.rental === 'object' ? opts.rental : {};
      if (!p.rental_item) {
        if (rental.item) p.rental_item = rental.item;
        else if (pzType === 'easel') p.rental_item = 'Мольберт с кругом из полистирола';
        else if (isPhotozone || pzType === 'frame') p.rental_item = 'Каркас фотозоны';
        else p.rental_item = 'Стойки, арки и декор фотозоны';
      }
      if (p.rental_days == null) {
        p.rental_days = rental.days != null ? Number(rental.days) || 3 : 3;
      }
      if (p.keep_price_delta == null) {
        if (rental.keep_price_delta != null) p.keep_price_delta = Number(rental.keep_price_delta) || 0;
        else if (isPhotozone) p.keep_price_delta = 500;
        else p.keep_price_delta = 0;
      }
      p.photozone_type = pzType || p.photozone_type || '';
      var surface = opts.inscription_surface === 'banner' || opts.inscription_surface === 'circle'
        ? opts.inscription_surface
        : '';
      var extra = String(opts.rental_extra || '').trim();
      p.inscription_surface = surface;
      p.rental_extra = extra;
      if (surface) {
        var stand = (pzType === 'easel' || p.photozone_type === 'easel') ? 'easel' : 'frame';
        var parts = [];
        if (surface === 'banner') {
          parts.push(stand === 'easel' ? 'Мольберт' : 'Каркас фотозоны', 'баннер');
        } else if (surface === 'circle' && stand === 'frame') {
          parts.push('Каркас фотозоны', 'круг из полистирола');
        } else {
          parts.push(stand === 'easel' ? 'Мольберт с кругом из полистирола' : 'Каркас фотозоны');
        }
        if (extra) {
          var phrase = extra.charAt(0).toLocaleLowerCase('ru-RU') + extra.slice(1);
          if (parts.join(' ').toLowerCase().indexOf(phrase.toLowerCase()) < 0) parts.push(phrase);
        }
        p.rental_item = joinRuList(parts);
      } else if (extra) {
        var rentalBase = String(p.rental_item || '').trim();
        var extraPhrase = extra.charAt(0).toLocaleLowerCase('ru-RU') + extra.slice(1);
        if (rentalBase) p.rental_item = appendRuListPhrase(rentalBase, extraPhrase);
      }
    } else if (rentalExplicit || p.has_rental == null) {
      p.has_rental = false;
    }

    p.available_on_request = requestExplicit ? availableOn : (availableOn || !!p.available_on_request);
    p.needs_advance_order = advanceExplicit ? advanceOn : (advanceOn || !!p.needs_advance_order);
    return p;
  };
  window.vigNormalizeProducts = function (list) {
    return (list || []).map(window.vigNormalizeProduct);
  };
  window.vigStorefrontProducts = function (list) {
    return window.vigNormalizeProducts(list).filter(window.vigIsStorefrontVisible);
  };

  // Cloudinary free plan bills bandwidth on the original file. Delivery URLs
  // request a resized derivative; stored product URLs stay unchanged.
  window.vigCloudinarySized = function (url, width) {
    if (!url || url.indexOf('res.cloudinary.com') === -1 || url.indexOf('/image/upload/') === -1) return url;
    var w = Number(width) || 800;
    if (w < 200) w = 800;
    if (w > 1600) w = 1600;
    var marker = '/image/upload/';
    var i = url.indexOf(marker);
    var rest = url.slice(i + marker.length);
    if (/^[a-z]{1,3}_/.test(rest)) return url;
    return url.slice(0, i) + marker + 'f_auto,q_auto,w_' + w + ',c_limit/' + rest;
  };

  // Resolves a product image key/URL for the storefront (Cloudinary, local images, legacy keys).
  // width: delivery size for Cloudinary (catalog 800, product gallery 1200).
  window.vigImage = function (key, width) {
    if (!key) return '';
    if (key.indexOf('http') === 0 || key.indexOf('data:') === 0) return window.vigCloudinarySized(key, width);
    // Admin/legacy relative paths: ../images/foo.png → images/foo.png (GH Pages / local)
    if (key.indexOf('../') === 0) key = key.replace(/^(\.\.\/)+/, '');
    if (key.indexOf('./') === 0) key = key.slice(2);
    if (key.charAt(0) === '/') return key;
    if (
      key.indexOf('images/') === 0 ||
      key.indexOf('icons/') === 0 ||
      key.indexOf('assets/') === 0 ||
      key.indexOf('preview/') === 0 ||
      key.indexOf('api/images/') === 0
    ) {
      return key;
    }
    return 'api/images/' + key;
  };

  /** Полный кадр страницы товара — тот же URL, что ставит галерея. */
  window.vigHeroSrc = function (p) {
    if (!p) return '';
    var key = window.vigProductPhoto ? window.vigProductPhoto(p) : '';
    if (!key) {
      var keys = p.image_keys || p.photos || [];
      key = (keys && keys[0]) || p.main_photo || '';
    }
    if (!key) return '';
    return window.vigImage ? window.vigImage(key, 1200) : String(key);
  };
  var vigHeroPrefetch = Object.create(null);
  window.vigPrefetchHero = function (src) {
    src = String(src || '');
    if (!src || vigHeroPrefetch[src] || typeof Image === 'undefined') return;
    var img = new Image();
    img.decoding = 'async';
    img.src = src;
    vigHeroPrefetch[src] = img;
  };
  document.addEventListener('pointerdown', function (e) {
    if (typeof e.button === 'number' && e.button !== 0) return;
    var node = e.target;
    if (!node || !node.closest) return;
    var link = node.closest('a[data-hero]');
    if (!link) return;
    window.vigPrefetchHero(link.getAttribute('data-hero'));
  }, true);

  /**
   * Увеличение фото внутри лайтбокса: щипок и перетаскивание двигают кадр,
   * страница при этом не масштабируется.
   */
  window.vigBindPhotoZoom = function (lb, opts) {
    if (!lb || lb._vigPhotoZoom) return lb._vigPhotoZoom;
    opts = opts || {};
    var MIN = 1;
    var MAX = 4;
    var TAP_SLOP = 28;
    var TAP_MS = 700;
    var pointers = {};
    var scale = 1;
    var tx = 0;
    var ty = 0;
    var baseW = 0;
    var baseH = 0;
    var cx = 0;
    var cy = 0;
    var pinch = null;
    var pan = null;
    var moved = false;
    var pinched = false;
    var skipClick = false;
    var touchActive = false;
    var startTarget = null;
    var startX = 0;
    var startY = 0;
    var startT = 0;
    var raf = 0;

    function imgEl() {
      return typeof opts.img === 'function' ? opts.img() : (opts.img || lb.querySelector('img'));
    }
    function openedRecently() {
      return typeof opts.justOpened === 'function' ? !!opts.justOpened() : false;
    }
    function pointerCount() {
      var n = 0;
      for (var id in pointers) if (Object.prototype.hasOwnProperty.call(pointers, id)) n++;
      return n;
    }
    function pointerList() {
      var list = [];
      for (var id in pointers) if (Object.prototype.hasOwnProperty.call(pointers, id)) list.push(pointers[id]);
      return list;
    }
    function dist(a, b) {
      var dx = a.x - b.x;
      var dy = a.y - b.y;
      return Math.sqrt(dx * dx + dy * dy) || 1;
    }
    function mid(a, b) {
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    function clamp(n, a, b) {
      return Math.min(b, Math.max(a, n));
    }
    function measure() {
      var img = imgEl();
      if (!img) return;
      var prev = img.style.transform;
      img.style.transform = 'none';
      var r = img.getBoundingClientRect();
      baseW = r.width || img.clientWidth || 0;
      baseH = r.height || img.clientHeight || 0;
      cx = r.left + baseW / 2;
      cy = r.top + baseH / 2;
      img.style.transform = prev;
    }
    function clampPan() {
      if (scale <= 1.01) {
        scale = 1;
        tx = 0;
        ty = 0;
        return;
      }
      var vw = window.innerWidth || 0;
      var vh = window.innerHeight || 0;
      var halfW = (baseW * scale) / 2;
      var halfH = (baseH * scale) / 2;
      if (baseW * scale <= vw + 1) tx = 0;
      else tx = clamp(tx, vw - halfW - cx, halfW - cx);
      if (baseH * scale <= vh + 1) ty = 0;
      else ty = clamp(ty, vh - halfH - cy, halfH - cy);
    }
    function paint() {
      raf = 0;
      var img = imgEl();
      if (!img) return;
      img.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + scale + ')';
      lb.classList.toggle('is-photo-zoomed', scale > 1.02);
    }
    function apply() {
      if (raf) return;
      raf = requestAnimationFrame(paint);
    }
    function applyNow() {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      paint();
    }
    function zoomAt(next, px, py) {
      if (!baseW || !baseH) measure();
      next = clamp(next, MIN, MAX);
      var ix = (px - cx - tx) / scale;
      var iy = (py - cy - ty) / scale;
      scale = next;
      tx = px - cx - ix * scale;
      ty = py - cy - iy * scale;
      clampPan();
      apply();
    }
    function reset() {
      pointers = {};
      pinch = null;
      pan = null;
      moved = false;
      pinched = false;
      skipClick = false;
      touchActive = false;
      startTarget = null;
      scale = 1;
      tx = 0;
      ty = 0;
      lb.classList.remove('is-photo-gesturing', 'is-photo-panning', 'is-photo-zoomed');
      applyNow();
    }
    function isControl(node) {
      return !!(node && node.closest && node.closest('button'));
    }
    function beginGesture() {
      lb.classList.add('is-photo-gesturing');
    }
    function endGesture() {
      if (!pointerCount()) lb.classList.remove('is-photo-gesturing', 'is-photo-panning');
    }

    function tapEvent(e, target) {
      return {
        target: target || e.target,
        clientX: e.clientX,
        clientY: e.clientY,
        preventDefault: function () { if (e.cancelable) e.preventDefault(); }
      };
    }
    function readTouches(list) {
      var out = [];
      if (!list) return out;
      for (var i = 0; i < list.length; i++) {
        out.push({ id: list[i].identifier, x: list[i].clientX, y: list[i].clientY });
      }
      return out;
    }
    function startPinch(pts) {
      if (!pts || pts.length < 2) return;
      pinch = {
        dist: dist(pts[0], pts[1]),
        scale: scale,
        mid: mid(pts[0], pts[1])
      };
      pan = null;
      pinched = true;
      moved = true;
    }
    function movePinch(pts) {
      if (!pts || pts.length < 2) return;
      if (!pinch) startPinch(pts);
      var nowMid = mid(pts[0], pts[1]);
      var next = pinch.scale * (dist(pts[0], pts[1]) / pinch.dist);
      zoomAt(next, nowMid.x, nowMid.y);
    }
    function finishTap(x, y, tapTarget, nativeEvent, allowClose) {
      pinch = null;
      pan = null;
      touchActive = false;
      endGesture();
      clampPan();
      applyNow();
      if (!allowClose) {
        pinched = false;
        moved = false;
        startTarget = null;
        return;
      }
      if (openedRecently()) {
        pinched = false;
        moved = false;
        startTarget = null;
        return;
      }
      if (pinched || scale > 1.02) {
        skipClick = true;
        if (nativeEvent && nativeEvent.cancelable) nativeEvent.preventDefault();
        pinched = false;
        moved = false;
        startTarget = null;
        return;
      }
      var dx = x - startX;
      var dy = y - startY;
      if (typeof opts.onSwipe === 'function' && Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) {
        skipClick = true;
        if (nativeEvent && nativeEvent.cancelable) nativeEvent.preventDefault();
        opts.onSwipe(dx < 0 ? 1 : -1, nativeEvent);
        pinched = false;
        moved = false;
        startTarget = null;
        return;
      }
      if (Math.abs(dx) > TAP_SLOP || Math.abs(dy) > TAP_SLOP || Date.now() - startT > TAP_MS) {
        skipClick = true;
        pinched = false;
        moved = false;
        startTarget = null;
        return;
      }
      skipClick = true;
      if (nativeEvent && nativeEvent.cancelable) nativeEvent.preventDefault();
      if (typeof opts.onTap === 'function') opts.onTap(tapEvent(nativeEvent || { clientX: x, clientY: y, cancelable: false, preventDefault: function () {} }, tapTarget));
      pinched = false;
      moved = false;
      startTarget = null;
    }

    lb.addEventListener('touchstart', function (e) {
      if (lb.hidden) return;
      touchActive = true;
      if (e.cancelable) e.preventDefault();
      beginGesture();
      measure();
      startTarget = e.target;
      var pts = readTouches(e.touches);
      if (pts.length === 1) {
        pan = { id: pts[0].id, x: pts[0].x, y: pts[0].y, tx: tx, ty: ty };
        startX = pts[0].x;
        startY = pts[0].y;
        startT = Date.now();
        moved = false;
        pinched = false;
      } else if (pts.length >= 2) {
        startPinch(pts);
      }
    }, { passive: false });

    lb.addEventListener('touchmove', function (e) {
      if (lb.hidden || !touchActive) return;
      if (e.cancelable) e.preventDefault();
      var pts = readTouches(e.touches);
      if (pts.length >= 2) {
        movePinch(pts);
        return;
      }
      if (pts.length === 1 && pan) {
        var dx = pts[0].x - startX;
        var dy = pts[0].y - startY;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
        if (scale > 1.02) {
          tx = pan.tx + (pts[0].x - pan.x);
          ty = pan.ty + (pts[0].y - pan.y);
          clampPan();
          lb.classList.add('is-photo-panning');
          apply();
        }
      }
    }, { passive: false });

    function finishTouch(e, allowClose) {
      if (!touchActive && !pinched && !pan) return;
      var left = readTouches(e.touches);
      if (left.length >= 2) {
        startPinch(left);
        return;
      }
      if (left.length === 1) {
        pinch = null;
        pan = { id: left[0].id, x: left[0].x, y: left[0].y, tx: tx, ty: ty };
        return;
      }
      var changed = e.changedTouches && e.changedTouches[0];
      var x = changed ? changed.clientX : startX;
      var y = changed ? changed.clientY : startY;
      var tapTarget = startTarget || e.target;
      if (isControl(tapTarget)) {
        touchActive = false;
        endGesture();
        if (allowClose && !openedRecently() && typeof opts.onTap === 'function') {
          skipClick = true;
          if (e.cancelable) e.preventDefault();
          opts.onTap(tapEvent(e, tapTarget));
        }
        pinched = false;
        moved = false;
        startTarget = null;
        return;
      }
      finishTap(x, y, tapTarget, e, allowClose);
    }

    lb.addEventListener('touchend', function (e) { finishTouch(e, true); }, { passive: false });
    lb.addEventListener('touchcancel', function (e) { finishTouch(e, false); }, { passive: false });

    lb.addEventListener('pointerdown', function (e) {
      if (lb.hidden) return;
      if (e.pointerType === 'touch' || touchActive) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY, control: isControl(e.target), target: e.target };
      try { lb.setPointerCapture(e.pointerId); } catch (err) {}
      if (pointers[e.pointerId].control) return;
      beginGesture();
      measure();
      var n = pointerCount();
      if (n === 1) {
        pan = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: tx, ty: ty };
        startX = e.clientX;
        startY = e.clientY;
        startT = Date.now();
        moved = false;
      } else if (n >= 2) {
        startPinch(pointerList());
      }
    });

    lb.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || touchActive) return;
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = {
        x: e.clientX,
        y: e.clientY,
        control: pointers[e.pointerId].control,
        target: pointers[e.pointerId].target
      };
      var n = pointerCount();
      if (n >= 2 && pinch) {
        movePinch(pointerList());
        e.preventDefault();
        return;
      }
      if (n === 1 && pan && pan.id === e.pointerId) {
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
        if (scale > 1.02) {
          tx = pan.tx + (e.clientX - pan.x);
          ty = pan.ty + (e.clientY - pan.y);
          clampPan();
          lb.classList.add('is-photo-panning');
          apply();
          e.preventDefault();
        }
      }
    }, { passive: false });

    function finishPointer(e) {
      if (e.pointerType === 'touch' || touchActive) return;
      if (!pointers[e.pointerId]) return;
      var wasPinch = pinched;
      var wasMoved = moved;
      var wasControl = !!pointers[e.pointerId].control;
      var tapTarget = pointers[e.pointerId].target || e.target;
      delete pointers[e.pointerId];
      if (wasControl) return;
      var n = pointerCount();
      if (n >= 2) return;
      if (n === 1) {
        pinch = null;
        var left = pointerList()[0];
        var leftId = null;
        for (var id in pointers) if (Object.prototype.hasOwnProperty.call(pointers, id)) leftId = id;
        pan = { id: Number(leftId), x: left.x, y: left.y, tx: tx, ty: ty };
        return;
      }
      pinch = null;
      pan = null;
      endGesture();
      clampPan();
      applyNow();
      if (wasMoved || wasPinch) skipClick = true;
      pinched = false;
      moved = false;
    }

    lb.addEventListener('pointerup', finishPointer);
    lb.addEventListener('pointercancel', finishPointer);

    lb.addEventListener('click', function (e) {
      if (skipClick) {
        skipClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (openedRecently()) return;
      if (isControl(e.target)) {
        if (typeof opts.onTap === 'function') opts.onTap(e);
        return;
      }
      if (scale > 1.02) return;
      if (typeof opts.onTap === 'function') opts.onTap(e);
    });

    lb.addEventListener('wheel', function (e) {
      if (lb.hidden) return;
      e.preventDefault();
      measure();
      var factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomAt(scale * factor, e.clientX, e.clientY);
      applyNow();
    }, { passive: false });

    var img = imgEl();
    if (img) img.addEventListener('load', function () { measure(); });

    var api = {
      reset: reset,
      isZoomed: function () { return scale > 1.02; },
      skipNextClick: function () { skipClick = true; }
    };
    lb._vigPhotoZoom = api;
    return api;
  };

  /* Line icons for chrome / UI accents. Откат на unicode: VIG_LINE_EMOJI = false */
  window.VIG_LINE_EMOJI = true;
  var VIG_EMOJI_FALLBACK = {
    phone: '☎',
    balloon: '🎈',
    heart: '💕',
    pin: '📍',
    car: '🚗',
    chat: '💬',
    star: '✦',
    sparkles: '✨',
    receipt: '🧾'
  };
  var VIG_EMOJI_SRC = {
    phone: 'icons/phone-smartphone.webp?v=1',
    pin: 'icons/clay-pin.webp?v=1',
    chat: 'icons/footer-chat.webp?v=20261215-perf',
    car: 'icons/line-delivery.svg',
    balloon: 'icons/line-balloon.svg',
    heart: 'icons/line-heart.svg',
    star: 'icons/line-star.svg',
    sparkles: 'icons/line-sparkles.svg',
    receipt: 'icons/line-receipt.svg'
  };
  window.vigEmoji = function (name, extraClass) {
    if (!window.VIG_LINE_EMOJI) {
      return '<span class="vig-emoji-text" aria-hidden="true">' + (VIG_EMOJI_FALLBACK[name] || '') + '</span>';
    }
    var cls = 'vig-emoji' + (extraClass ? ' ' + extraClass : '');
    var src = VIG_EMOJI_SRC[name] || 'icons/line-balloon.svg';
    return '<img class="' + cls + '" src="' + src + '" alt="" width="24" height="24" decoding="async" aria-hidden="true" data-emoji="' + name + '"/>';
  };
  function applyLineEmojiMode() {
    if (!window.VIG_LINE_EMOJI) {
      document.querySelectorAll('img.vig-emoji[data-emoji]').forEach(function (img) {
        var name = img.getAttribute('data-emoji');
        var span = document.createElement('span');
        span.className = 'vig-emoji-text';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = VIG_EMOJI_FALLBACK[name] || '';
        img.parentNode.replaceChild(span, img);
      });
      return;
    }
    document.querySelectorAll('img.vig-emoji[data-emoji]').forEach(function (img) {
      var name = img.getAttribute('data-emoji');
      var src = VIG_EMOJI_SRC[name];
      var cur = img.getAttribute('src') || '';
      if (cur.indexOf('menu-') !== -1 || cur.indexOf('contact-') !== -1) return;
      if (src && cur !== src) img.setAttribute('src', src);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyLineEmojiMode);
  } else {
    applyLineEmojiMode();
  }
  // Broken catalog photo: composition hero, then a missing-image state.
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.hasAttribute('data-key')) {
      var key = t.getAttribute('data-key');
      var main = t.getAttribute('data-main-key') || '';
      if (main && main !== key) {
        t.setAttribute('data-key', main);
        t.src = window.vigImage(main);
      } else {
        t.removeAttribute('data-key');
        t.removeAttribute('src');
        t.classList.add('is-missing');
      }
    }
  }, true);

  function formatPrice(n) {
    return Number(n).toLocaleString('ru-RU') + ' ₽';
  }
  window.vigPrice = formatPrice;

  /* ---------- Shared clipboard + toast helpers ---------- */

  function legacyExecCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { ta.setSelectionRange(0, ta.value.length); } catch (e) {}
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  // Reliable clipboard write: async Clipboard API first (secure context),
  // legacy execCommand fallback via a hidden textarea. Resolves to boolean.
  window.vigCopy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text)
        .then(function () { return true; })
        .catch(function () { return legacyExecCopy(text); });
    }
    return Promise.resolve(legacyExecCopy(text));
  };

  window.vigToast = function (text) {
    var prev = document.querySelector('.order-toast');
    if (prev) prev.remove();
    var t = document.createElement('div');
    t.className = 'order-toast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    t.textContent = text;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('order-toast-show'); });
    setTimeout(function () {
      t.classList.remove('order-toast-show');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
    }, 2600);
  };

  /* Fast in-page scroll. Native smooth takes ~1s on the home page. */
  var vigScrollAnim = 0;
  var vigScrollToken = 0;

  function vigMotionReduced() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }
  function vigReadScroll(box) {
    if (!box || box === window) return window.pageYOffset || document.documentElement.scrollTop || 0;
    return box.scrollTop || 0;
  }
  function vigWriteScroll(box, y) {
    if (!box || box === window) window.scrollTo(0, y);
    else box.scrollTop = y;
  }
  function vigCancelScroll() {
    vigScrollToken += 1;
    if (vigScrollAnim) {
      cancelAnimationFrame(vigScrollAnim);
      vigScrollAnim = 0;
    }
  }
  function vigEaseOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
  window.vigScrollTo = function (top, opt) {
    opt = opt || {};
    var box = opt.el || window;
    var dest = Math.max(0, Math.round(Number(top) || 0));
    if (box === window) {
      var page = document.scrollingElement || document.documentElement;
      dest = Math.min(Math.max(0, page.scrollHeight - window.innerHeight), dest);
    } else {
      dest = Math.min(Math.max(0, box.scrollHeight - box.clientHeight), dest);
    }
    var start = vigReadScroll(box);
    var dist = dest - start;
    if (Math.abs(dist) < 2 || vigMotionReduced()) {
      vigCancelScroll();
      vigWriteScroll(box, dest);
      return;
    }
    vigCancelScroll();
    var token = vigScrollToken;
    var duration = Math.round(Math.max(240, Math.min(320, 200 + Math.abs(dist) * 0.02)));
    var t0 = 0;
    function frame(now) {
      if (token !== vigScrollToken) return;
      if (!t0) t0 = now;
      var t = Math.min(1, (now - t0) / duration);
      vigWriteScroll(box, start + dist * vigEaseOutCubic(t));
      if (t < 1) vigScrollAnim = requestAnimationFrame(frame);
      else {
        vigWriteScroll(box, dest);
        vigScrollAnim = 0;
      }
    }
    vigScrollAnim = requestAnimationFrame(frame);
  };
  window.addEventListener('wheel', vigCancelScroll, { passive: true });
  window.addEventListener('touchstart', vigCancelScroll, { passive: true });

  /* Chrome на телефоне запоминает увеличение для сайта.
     Карточка тогда открывается уже крупной. Возвращаем обычный масштаб,
     щипок пальцами оставляем. */
  (function bindStuckPageZoomReset() {
    var meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    var normal = meta.getAttribute('content') || 'width=device-width, initial-scale=1';
    var resetting = false;
    var lastReset = 0;
    var bootUntil = Date.now() + 1600;
    var fieldWasFocused = false;

    function pageScale() {
      try {
        if (window.visualViewport && window.visualViewport.scale) {
          return window.visualViewport.scale;
        }
      } catch (e) {}
      return 1;
    }
    function lightboxOpen() {
      var body = document.body;
      return !!(body && (
        body.classList.contains('has-photo-lightbox') ||
        body.classList.contains('has-catalog-photo-lightbox')
      ));
    }
    function isTextField(el) {
      if (!el || !el.tagName) return false;
      if (el.tagName === 'TEXTAREA') return true;
      if (el.tagName !== 'INPUT') return false;
      var type = String(el.type || 'text').toLowerCase();
      return !({ checkbox: 1, radio: 1, button: 1, submit: 1, file: 1, hidden: 1, range: 1, color: 1, image: 1 }[type]);
    }
    function resetStuckPageZoom() {
      if (resetting || lightboxOpen()) return;
      if (!(pageScale() > 1.02)) return;
      var now = Date.now();
      if (now - lastReset < 350) return;
      lastReset = now;
      resetting = true;
      meta.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1');
      setTimeout(function () {
        meta.setAttribute('content', normal);
        resetting = false;
      }, 280);
    }
    window.vigResetStuckPageZoom = resetStuckPageZoom;

    function scheduleBootReset() {
      resetStuckPageZoom();
      setTimeout(resetStuckPageZoom, 80);
      setTimeout(resetStuckPageZoom, 320);
      setTimeout(resetStuckPageZoom, 800);
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', scheduleBootReset);
    } else {
      scheduleBootReset();
    }
    window.addEventListener('pageshow', function () {
      bootUntil = Date.now() + 1600;
      scheduleBootReset();
    });

    var vv = window.visualViewport;
    var prevH = vv ? vv.height : window.innerHeight;
    var kbTimer = 0;
    function onMaybeKeyboardClosed() {
      var h = vv ? vv.height : window.innerHeight;
      var grew = h - prevH;
      prevH = h;
      if (grew < 100) return;
      if (!fieldWasFocused && !isTextField(document.activeElement)) return;
      fieldWasFocused = false;
      setTimeout(resetStuckPageZoom, 90);
    }
    function scheduleKb() {
      clearTimeout(kbTimer);
      kbTimer = setTimeout(onMaybeKeyboardClosed, 70);
    }
    if (vv && vv.addEventListener) vv.addEventListener('resize', scheduleKb);
    window.addEventListener('resize', scheduleKb);

    document.addEventListener('focusin', function (e) {
      if (isTextField(e.target)) fieldWasFocused = true;
    }, true);
    document.addEventListener('focusout', function (e) {
      if (!isTextField(e.target)) return;
      setTimeout(resetStuckPageZoom, 140);
    }, true);

    /* Пока страница только открылась, браузер может поздно вернуть старый зум. */
    if (vv && vv.addEventListener) {
      vv.addEventListener('resize', function () {
        if (Date.now() > bootUntil) return;
        resetStuckPageZoom();
      });
    }
  })();

  /* ---------- Mobile menu ---------- */
  var header = document.querySelector('.site-header');
  var nav = document.querySelector('.header .nav');
  var menuBtn = document.querySelector('.menu-button');
  var backdrop = document.querySelector('.menu-backdrop');
  var closeBtn = document.querySelector('.mobile-menu-head button');

  function clearNavDrag() {
    if (!nav) return;
    nav.classList.remove('nav-dragging');
    nav.style.removeProperty('--nav-drag');
    nav.style.transition = '';
  }
  /* visualViewport height — Android Chrome's 100svh still sits under the
     system nav; without this the gray contacts tray is clipped until scroll. */
  function syncMenuViewport() {
    if (!nav) return;
    var h = window.innerHeight || 0;
    try {
      if (window.visualViewport && window.visualViewport.height) {
        h = window.visualViewport.height;
      }
    } catch (e) {}
    if (h > 0) nav.style.setProperty('--menu-vvh', Math.round(h) + 'px');
  }
  function onMenuViewportChange() {
    if (nav && nav.classList.contains('nav-open')) syncMenuViewport();
  }
  try {
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onMenuViewportChange);
      window.visualViewport.addEventListener('scroll', onMenuViewportChange);
    }
  } catch (e) {}
  window.addEventListener('resize', onMenuViewportChange);
  function setMenu(open) {
    if (!nav) return;
    var wasOpen = nav.classList.contains('nav-open');
    clearNavDrag();
    nav.classList.toggle('nav-open', open);
    if (header) header.classList.toggle('menu-active', open);
    if (backdrop) backdrop.classList.toggle('menu-backdrop-open', open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.documentElement.style.overflow = open ? 'hidden' : '';
    document.body.style.overflow = open ? 'hidden' : '';
    document.documentElement.style.overscrollBehavior = open ? 'none' : '';
    document.body.style.overscrollBehavior = open ? 'none' : '';
    if (open) {
      syncMenuViewport();
      nav.scrollTop = 0;
      requestAnimationFrame(function () {
        syncMenuViewport();
        nav.scrollTop = 0;
        if (closeBtn) closeBtn.focus({ preventScroll: true });
      });
    } else if (wasOpen && menuBtn) {
      try { menuBtn.focus({ preventScroll: true }); }
      catch (e) { menuBtn.focus(); }
    }
  }
  /* In-page menu anchors: native hash scroll on a phone lands past the
     block, because the drawer closes and the browser focuses the menu
     button in the same turn. Place the target just under the sticky header. */
  function scrollBelowHeader(el) {
    var headerH = header ? header.getBoundingClientRect().height : 0;
    var top = el.getBoundingClientRect().top + window.scrollY - headerH - 12;
    window.vigScrollTo(Math.max(0, top));
  }
  function samePageHash(a) {
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) === '#') return href.slice(1);
    try {
      var url = new URL(a.href, location.href);
      if (url.hash && url.pathname === location.pathname) return url.hash.slice(1);
    } catch (e) {}
    return '';
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(true); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false); });
  if (backdrop) backdrop.addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { setMenu(false); closeModal(); }
  });
  if (nav) nav.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    var hash = samePageHash(a);
    var el = hash ? document.getElementById(hash) : null;
    if (el) {
      e.preventDefault();
      setMenu(false);
      requestAnimationFrame(function () {
        scrollBelowHeader(el);
        if (location.hash !== '#' + hash) history.pushState(null, '', '#' + hash);
      });
      return;
    }
    setMenu(false);
  });

  /* Same-page hashes: hero, price jumps, footer, «Наверх». */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.target && a.target !== '_self') return;
    var hash = samePageHash(a);
    if (!hash) return;
    var el = document.getElementById(hash);
    if (!el) return;
    e.preventDefault();
    var margin = parseFloat(window.getComputedStyle(el).scrollMarginTop) || 0;
    var top = el.getBoundingClientRect().top + (window.pageYOffset || window.scrollY || 0) - margin;
    window.vigScrollTo(Math.max(0, top));
    if (location.hash !== '#' + hash) {
      try { history.pushState(null, '', '#' + hash); }
      catch (err) { location.hash = hash; }
    }
    try { el.focus({ preventScroll: true }); }
    catch (err2) {}
  });

  /* Swipe right to close the drawer. Vertical scroll stays free until
     the finger clearly chooses a horizontal path. */
  if (nav) {
    var swipe = { x0: 0, y0: 0, dx: 0, tracking: false, axis: '' };
    var reduceMotion = false;
    try {
      reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
    var SWIPE_LOCK = 12;
    var SWIPE_CLOSE = 72;

    nav.addEventListener('touchstart', function (e) {
      if (!nav.classList.contains('nav-open') || e.touches.length !== 1) return;
      var t = e.touches[0];
      swipe.x0 = t.clientX;
      swipe.y0 = t.clientY;
      swipe.dx = 0;
      swipe.tracking = true;
      swipe.axis = '';
    }, { passive: true });

    nav.addEventListener('touchmove', function (e) {
      if (!swipe.tracking) return;
      var t = e.touches[0];
      var dx = t.clientX - swipe.x0;
      var dy = t.clientY - swipe.y0;
      if (!swipe.axis) {
        if (Math.abs(dx) < SWIPE_LOCK && Math.abs(dy) < SWIPE_LOCK) return;
        swipe.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (swipe.axis !== 'x' || dx < 0) {
          /* Vertical finger = do not scroll/bounce the drawer. */
          swipe.tracking = false;
          if (e.cancelable) e.preventDefault();
          return;
        }
        if (!reduceMotion) nav.classList.add('nav-dragging');
      }
      if (swipe.axis !== 'x') {
        if (e.cancelable) e.preventDefault();
        return;
      }
      swipe.dx = Math.max(0, dx);
      if (!reduceMotion) nav.style.setProperty('--nav-drag', swipe.dx + 'px');
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    function endNavSwipe() {
      if (!swipe.tracking && swipe.axis !== 'x') {
        swipe.axis = '';
        swipe.dx = 0;
        return;
      }
      var dx = swipe.dx;
      var wasX = swipe.axis === 'x';
      swipe.tracking = false;
      swipe.axis = '';
      swipe.dx = 0;
      if (!wasX) return;
      if (dx >= SWIPE_CLOSE) {
        setMenu(false);
        return;
      }
      nav.classList.remove('nav-dragging');
      nav.style.setProperty('--nav-drag', '0px');
      window.setTimeout(clearNavDrag, reduceMotion ? 0 : 240);
    }

    nav.addEventListener('touchend', endNavSwipe);
    nav.addEventListener('touchcancel', endNavSwipe);
  }

  /* ---------- Header shadow on scroll ---------- */
  function onScrollHeader() {
    if (header) header.classList.toggle('site-header-scrolled', window.scrollY > 36);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- Contact modal ---------- */
  var WA_ICON = '<img src="icons/brand-whatsapp.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var TG_ICON = '<img src="icons/brand-telegram.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var MAX_ICON = '<img src="icons/brand-max.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var PHONE_ICON = '<img src="icons/phone-smartphone.webp?v=1" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';

  var modalEl = null;
  var lastFocus = null;

  /* Shared close motion for modals / sheets (site, catalog, product). */
  window.vigPrefersReducedMotion = function () {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  };
  window.vigCloseMotion = function (el, done, ms) {
    if (!el) {
      if (done) done();
      return;
    }
    if (window.vigPrefersReducedMotion()) {
      if (done) done();
      return;
    }
    if (el.getAttribute('data-leaving') === '1') return;
    el.setAttribute('data-leaving', '1');
    el.classList.add('is-leaving');
    setTimeout(function () {
      if (done) done();
    }, ms || 240);
  };

  function buildModal() {
    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML =
      '<section class="contact-modal" role="dialog" aria-modal="true" aria-labelledby="contact-title">' +
      '<button class="modal-close" type="button" aria-label="Закрыть">×</button>' +
      '<h2 id="contact-title">Как удобнее написать?</h2>' +
      '<p>Выберите мессенджер или позвоните — обсудим композицию и доставку.</p>' +
      '<div class="contact-options">' +
      '<a class="contact-option whatsapp" target="_blank" rel="noreferrer" href="https://wa.me/' + PHONE + '?text=' + encodeURIComponent(WA_TEXT) + '"><span>' + WA_ICON + '</span><div><strong>WhatsApp</strong><small>Сообщение уже подготовлено</small></div></a>' +
      '<a class="contact-option telegram" target="_blank" rel="noreferrer" href="' + TG_URL + '?text=' + encodeURIComponent(WA_TEXT) + '"><span>' + TG_ICON + '</span><div><strong>Telegram</strong><small>Текст скопируется · личный чат</small></div></a>' +
      '<a class="contact-option max" target="_blank" rel="noreferrer" href="' + MAX_URL + '"><span>' + MAX_ICON + '</span><div><strong>MAX</strong><small>Текст скопируется · вставьте в чат</small></div></a>' +
      '<a class="contact-option phone" href="tel:+' + PHONE + '"><span>' + PHONE_ICON + '</span><div><strong>Позвонить</strong><small>' + PHONE_LABEL + '</small></div></a>' +
      '</div>' +
      '<p class="modal-note">Заказ оформляется только после нашего подтверждения.</p>' +
      '</section>';
    wrap.addEventListener('mousedown', function (e) {
      if (e.target === wrap) closeModal();
    });
    wrap.querySelector('.contact-modal').addEventListener('mousedown', function (e) {
      e.stopPropagation();
    });
    wrap.querySelector('.modal-close').addEventListener('click', closeModal);
    wrap.querySelector('.contact-option.telegram').addEventListener('click', function () {
      window.vigCopy(WA_TEXT);
    });
    wrap.querySelector('.contact-option.max').addEventListener('click', function () {
      window.vigCopy(WA_TEXT).then(function () {
        window.vigToast('Текст обращения скопирован в буфер! Зажмите поле ввода в MAX и нажмите «Вставить».');
      });
    });
    return wrap;
  }

  function openModal() {
    if (modalEl) return;
    lastFocus = document.activeElement;
    modalEl = buildModal();
    document.body.appendChild(modalEl);
    document.body.style.overflow = 'hidden';
    var close = modalEl.querySelector('.modal-close');
    if (close) close.focus();
  }
  function closeModal() {
    if (!modalEl) return;
    var el = modalEl;
    modalEl = null;
    window.vigCloseMotion(el, function () {
      el.remove();
      document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) {
        try { lastFocus.focus(); } catch (e) {}
      }
    });
  }
  window.vigContact = openModal;

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-contact]');
    if (t) {
      e.preventDefault();
      openModal();
    }
  });

  // Wire known CTA buttons (footer CTA, story link, footer contacts, mobile CTA)
  function wireCtas() {
    var sels = ['.footer-cta button', '.story-link', '.footer-contacts button'];
    sels.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (btn) {
        if (btn.hasAttribute('data-custom-modal')) return;
        if (!btn.hasAttribute('data-contact')) {
          btn.setAttribute('data-contact', '1');
        }
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireCtas);
  } else {
    wireCtas();
  }

  /* ---------- Holiday garnish ---------- */
  var SEASON_COPY = {
    valentine: 'Соберём композицию к 14 февраля',
    defender: 'Соберём композицию к 23 февраля',
    womens: 'Соберём композицию к 8 марта',
    victory: 'Соберём композицию к 9 мая',
    grad: 'Соберём композицию к выпускному',
    school: 'Соберём композицию к 1 сентября',
    teacher: 'Ко Дню учителя',
    halloween: 'Соберём композицию к Хэллоуину',
    newyear: 'Соберём композицию к Новому году'
  };
  var SEASON_MARK = {
    valentine:
      '<svg viewBox="0 0 36 40" aria-hidden="true"><path d="M18 31C10 25 6 20 6 15.2a5.6 5.6 0 0 1 10.2-3.2A5.6 5.6 0 0 1 30 15.2C30 20 26 25 18 31z" fill="#FF6B5A"/></svg>',
    defender:
      '<svg viewBox="0 0 36 40" aria-hidden="true"><path d="M18 7l2.8 7.4H28l-6 4.6 2.2 7.2L18 22.4 11.8 26.2 14 19 8 14.4h7.2z" fill="#e2b340"/></svg>',
    womens:
      '<svg viewBox="0 0 36 40" aria-hidden="true"><path d="M18 34V18" stroke="#3d7a45" stroke-width="2" stroke-linecap="round"/><path d="M18 28c-4 1-7 0-8-2" fill="none" stroke="#3d7a45" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="18" cy="14" rx="4.2" ry="7" fill="#e07a8a"/><ellipse cx="13.2" cy="16" rx="3.4" ry="6" fill="#f0a0aa"/><ellipse cx="22.8" cy="16" rx="3.4" ry="6" fill="#f0a0aa"/></svg>',
    victory:
      '<svg viewBox="0 0 36 40" aria-hidden="true"><path d="M6 16h24v7H6z" fill="#f08a3c"/><path d="M6 18.2h24M6 20.8h24" stroke="#2a2a32" stroke-width="1.5"/><path d="M13 23l-5 11M23 23l5 11" stroke="#f08a3c" stroke-width="3.2" stroke-linecap="round"/><path d="M13 23l-5 11M23 23l5 11" stroke="#2a2a32" stroke-width="1.1" stroke-linecap="round"/></svg>',
    grad:
      '<svg viewBox="0 0 36 40" aria-hidden="true"><path d="M18 8l14 6-14 6L4 14z" fill="#2a2a32"/><path d="M11 16.5v7.5c0 3.2 14 3.2 14 0v-7.5" fill="none" stroke="#2a2a32" stroke-width="1.6"/><path d="M30 14.5v8" stroke="#e2b340" stroke-width="1.4"/><circle cx="30" cy="24" r="1.5" fill="#e2b340"/></svg>',
    school:
      '<svg viewBox="0 0 36 40" aria-hidden="true"><rect x="17" y="2" width="2" height="5" rx=".6" fill="#4A4A52"/><path d="M18 6.5c-7 1.2-11 8-11 14.2V24h22v-3.3C29 14.5 25 7.7 18 6.5z" fill="#e2b340"/><rect x="8" y="23.2" width="20" height="3.2" rx="1.2" fill="#c4962a"/><circle cx="18" cy="31" r="3" fill="#c4962a"/></svg>',
    teacher:
      '<svg viewBox="0 0 36 40" aria-hidden="true"><rect x="16.2" y="3" width="3.6" height="5" rx="1.2" fill="#e2554a"/><path d="M18 8c-8.2 1.6-12 8.4-12 15.2V27h24v-3.8C30 16.4 26.2 9.6 18 8z" fill="#FF6B5A"/><rect x="6.5" y="25.6" width="23" height="3.4" rx="1.4" fill="#e2554a"/><circle cx="18" cy="33.2" r="2.6" fill="#FF6B5A"/></svg>',
    halloween:
      '<svg viewBox="0 0 36 40" aria-hidden="true"><rect x="16" y="7" width="4" height="6" rx="1.2" fill="#3d7a45"/><path d="M18 6c3-4 7-4 8-1" fill="none" stroke="#3d7a45" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="18" cy="24" rx="9" ry="11" fill="#f08a3c"/><ellipse cx="12.5" cy="24" rx="5.5" ry="10" fill="#e07a2c"/><ellipse cx="23.5" cy="24" rx="5.5" ry="10" fill="#e07a2c"/></svg>',
    newyear:
      '<svg viewBox="0 0 72 92" aria-hidden="true"><defs><radialGradient id="nySnow" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="55%" stop-color="#f4f7fb"/><stop offset="100%" stop-color="#d5deea"/></radialGradient></defs><ellipse cx="36" cy="78" rx="18" ry="6" fill="#000" opacity=".06"/><circle cx="36" cy="64" r="18" fill="url(#nySnow)"/><circle cx="36" cy="40" r="13" fill="url(#nySnow)"/><rect x="28" y="14" width="16" height="8" rx="2" fill="#3a3a42"/><rect x="24" y="20" width="24" height="6" rx="2" fill="#4a4a52"/><path d="M22 46c8 3 20 3 28 0" fill="none" stroke="#FF6B5A" stroke-width="4" stroke-linecap="round"/><path d="M18 48c10 6 26 6 36 0" fill="none" stroke="#e2554a" stroke-width="3" stroke-linecap="round"/><circle cx="31" cy="38" r="1.5" fill="#1e293b"/><circle cx="41" cy="38" r="1.5" fill="#1e293b"/><path d="M33 43c2 2 5 2 7 0" fill="none" stroke="#e07a6a" stroke-width="1.4" stroke-linecap="round"/><circle cx="36" cy="58" r="1.3" fill="#7f9cb8"/><circle cx="36" cy="66" r="1.3" fill="#7f9cb8"/><path d="M16 58c-6 2-8 8-6 10" fill="none" stroke="#c4a574" stroke-width="2.2" stroke-linecap="round"/><path d="M56 58c6 2 8 8 6 10" fill="none" stroke="#c4a574" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };
  var GARLAND_COLORS = [
    ['#FF6B5A', 'rgba(255,107,90,.75)'],
    ['#e2b340', 'rgba(226,179,64,.7)'],
    ['#3d9a4a', 'rgba(61,154,74,.65)'],
    ['#ffd978', 'rgba(255,217,120,.75)'],
    ['#e2554a', 'rgba(226,85,74,.7)']
  ];

  var NY_HERO_SRC = 'images/season/ny-hero.webp?v=20261215';
  var NY_HERO_ALT = 'Снеговик, Дед Мороз и ёлка из воздушных шаров';
  var DEFAULT_TRUST = 'Доставка по Армавиру 200 ₽ · оплата при получении';
  var NY_TRUST = 'Доставка по Армавиру 200 ₽ · к Новому году лучше заказать заранее';
  var NY_EYEBROW = '<strong>Новый год</strong> · Армавир';
  var NY_TITLE = '<span>Новый год</span> <b class="hero-accent-pill">в шарах</b>';
  var NY_MESSAGE = 'Ёлочные шары с именем и фото, фигуры и композиции. Изготовим за 2–3 дня · заказы до 30 декабря.';
  var NY_PRIMARY_HREF = 'newyear.html';
  var NY_PRIMARY_TEXT = 'К Новому году';
  var NY_SECONDARY_HREF = 'catalog.html';
  var NY_SECONDARY_TEXT = 'Весь каталог';
  var NY_SECONDARY_CLASS = 'button button-outline';

  function restoreSeasonHero() {
    var hero = document.querySelector('main > section.hero');
    if (!hero) return;
    var img = hero.querySelector('.hero-media img');
    if (img && img.getAttribute('data-season-src')) {
      img.src = img.getAttribute('data-season-src');
      img.removeAttribute('data-season-src');
      if (img.getAttribute('data-season-alt') != null) {
        img.alt = img.getAttribute('data-season-alt');
        img.removeAttribute('data-season-alt');
      }
    }
    var trust = hero.querySelector('.hero-trust');
    if (trust && trust.getAttribute('data-season-trust')) {
      trust.textContent = trust.getAttribute('data-season-trust');
      trust.removeAttribute('data-season-trust');
    }
    var eyebrow = hero.querySelector('.hero-copy > .eyebrow');
    if (eyebrow && eyebrow.getAttribute('data-season-html') != null) {
      eyebrow.innerHTML = eyebrow.getAttribute('data-season-html');
      eyebrow.removeAttribute('data-season-html');
    }
    var title = hero.querySelector('.playful-title');
    if (title && title.getAttribute('data-season-html') != null) {
      title.innerHTML = title.getAttribute('data-season-html');
      title.removeAttribute('data-season-html');
    }
    var message = hero.querySelector('.hero-message');
    if (message && message.getAttribute('data-season-html') != null) {
      message.innerHTML = message.getAttribute('data-season-html');
      message.removeAttribute('data-season-html');
    }
    var primary = hero.querySelector('.hero-actions .button-primary');
    if (primary && primary.getAttribute('data-season-href') != null) {
      primary.setAttribute('href', primary.getAttribute('data-season-href'));
      primary.removeAttribute('data-season-href');
      if (primary.getAttribute('data-season-text') != null) {
        primary.textContent = primary.getAttribute('data-season-text');
        primary.removeAttribute('data-season-text');
      }
    }
    var secondary = hero.querySelector('.hero-actions a.hero-secondary-link, .hero-actions a.button-outline');
    if (secondary && secondary.getAttribute('data-season-href') != null) {
      secondary.setAttribute('href', secondary.getAttribute('data-season-href'));
      secondary.removeAttribute('data-season-href');
      if (secondary.getAttribute('data-season-text') != null) {
        secondary.textContent = secondary.getAttribute('data-season-text');
        secondary.removeAttribute('data-season-text');
      }
      if (secondary.getAttribute('data-season-class') != null) {
        secondary.className = secondary.getAttribute('data-season-class');
        secondary.removeAttribute('data-season-class');
      }
    }
  }

  function applyNewYearHero() {
    var hero = document.querySelector('main > section.hero');
    if (!hero) return;
    var img = hero.querySelector('.hero-media img');
    if (img && img.getAttribute('src') !== NY_HERO_SRC) {
      if (!img.getAttribute('data-season-src')) {
        img.setAttribute('data-season-src', img.getAttribute('src') || '');
        img.setAttribute('data-season-alt', img.alt || '');
      }
      img.src = NY_HERO_SRC;
      img.alt = NY_HERO_ALT;
    }
    var trust = hero.querySelector('.hero-trust');
    if (trust) {
      if (!trust.getAttribute('data-season-trust')) {
        trust.setAttribute('data-season-trust', trust.textContent || DEFAULT_TRUST);
      }
      trust.textContent = NY_TRUST;
    }
    var eyebrow = hero.querySelector('.hero-copy > .eyebrow');
    if (eyebrow) {
      if (!eyebrow.getAttribute('data-season-html')) {
        eyebrow.setAttribute('data-season-html', eyebrow.innerHTML);
      }
      eyebrow.innerHTML = NY_EYEBROW;
    }
    var title = hero.querySelector('.playful-title');
    if (title) {
      if (!title.getAttribute('data-season-html')) {
        title.setAttribute('data-season-html', title.innerHTML);
      }
      title.innerHTML = NY_TITLE;
    }
    var message = hero.querySelector('.hero-message');
    if (message) {
      if (!message.getAttribute('data-season-html')) {
        message.setAttribute('data-season-html', message.innerHTML);
      }
      message.textContent = NY_MESSAGE;
    }
    var primary = hero.querySelector('.hero-actions .button-primary');
    if (primary) {
      if (!primary.getAttribute('data-season-href')) {
        primary.setAttribute('data-season-href', primary.getAttribute('href') || '');
        primary.setAttribute('data-season-text', primary.textContent || '');
      }
      primary.setAttribute('href', NY_PRIMARY_HREF);
      primary.textContent = NY_PRIMARY_TEXT;
    }
    var secondary = hero.querySelector('.hero-actions a.hero-secondary-link, .hero-actions a.button-outline');
    if (secondary) {
      if (!secondary.getAttribute('data-season-href')) {
        secondary.setAttribute('data-season-href', secondary.getAttribute('href') || '');
        secondary.setAttribute('data-season-text', secondary.textContent || '');
        secondary.setAttribute('data-season-class', secondary.className || '');
      }
      secondary.className = NY_SECONDARY_CLASS;
      secondary.setAttribute('href', NY_SECONDARY_HREF);
      secondary.textContent = NY_SECONDARY_TEXT;
    }
  }

  var SEASON_CACHE_KEY = 'vig_season';

  function rememberSeason(season) {
    try {
      if (!season || season === 'none') localStorage.removeItem(SEASON_CACHE_KEY);
      else localStorage.setItem(SEASON_CACHE_KEY, season);
    } catch (e) { /* ignore */ }
  }

  function readCachedSeason() {
    try {
      var s = localStorage.getItem(SEASON_CACHE_KEY) || '';
      if (s && s !== 'none' && SEASON_COPY[s]) return s;
    } catch (e) { /* ignore */ }
    return '';
  }

  function removeSeasonGarnish() {
    stopHomeSnowWatch();
    var nodes = document.querySelectorAll('.season-mark, .season-strip, .season-banner, .season-motion, .season-garland');
    for (var i = 0; i < nodes.length; i++) nodes[i].remove();
  }

  function clearSeason(opts) {
    document.documentElement.removeAttribute('data-season');
    rememberSeason('');
    removeSeasonGarnish();
    restoreSeasonHero();
    if (opts && opts.silent) return;
    try {
      document.documentElement.dispatchEvent(new CustomEvent('vigseason', { detail: { season: 'none' } }));
    } catch (e) { /* ignore */ }
  }

  function buildGarland(kind) {
    var garland = document.createElement('div');
    garland.className = 'season-garland' + (kind === 'menu' ? ' season-garland-menu' : '');
    garland.setAttribute('aria-hidden', 'true');
    garland.innerHTML = '<svg class="season-wire" viewBox="0 0 360 22" preserveAspectRatio="none" overflow="visible"><path d="M0 5 Q20 17 40 7 T80 7 T120 7 T160 7 T200 7 T240 7 T280 7 T320 7 T360 5" fill="none" stroke="#2f4a32" stroke-width="1.6" stroke-linecap="round"/></svg><div class="season-bulbs"></div>';
    var wide = window.matchMedia && window.matchMedia('(min-width:1021px)').matches;
    var count = kind === 'menu' ? 8 : (wide ? 28 : 16);
    var bulbs = garland.querySelector('.season-bulbs');
    for (var i = 0; i < count; i++) {
      var pair = GARLAND_COLORS[i % GARLAND_COLORS.length];
      var el = document.createElement('span');
      el.className = 'season-bulb';
      el.innerHTML = '<i></i>';
      el.style.setProperty('--c', pair[0]);
      el.style.setProperty('--glow', pair[1]);
      el.style.setProperty('--d', ((i % 8) * 0.16) + 's');
      bulbs.appendChild(el);
    }
    return garland;
  }

  var homeSnowFrame = 0;
  var homeSnowObserver = null;

  function stopHomeSnowWatch() {
    window.removeEventListener('resize', scheduleHomeSnow);
    if (homeSnowObserver) {
      homeSnowObserver.disconnect();
      homeSnowObserver = null;
    }
    if (homeSnowFrame) {
      cancelAnimationFrame(homeSnowFrame);
      homeSnowFrame = 0;
    }
  }

  function scheduleHomeSnow() {
    if (homeSnowFrame) return;
    homeSnowFrame = requestAnimationFrame(function () {
      homeSnowFrame = 0;
      placeHomeSnow();
    });
  }

  function placeHomeSnow() {
    var snow = document.querySelector('.season-motion-newyear');
    var hero = document.querySelector('main > section.hero');
    if (!snow || !hero) return;
    var garland = document.querySelector('a.season-banner + .season-garland');
    var baubles = document.querySelector('main .ny-baubles');
    var end = (baubles && baubles.getBoundingClientRect().height > 8) ? baubles : hero;
    var bodyTop = document.body.getBoundingClientRect().top;
    var top = (garland ? garland.getBoundingClientRect().bottom : hero.getBoundingClientRect().top) - bodyTop;
    var height = Math.max(180, Math.round(end.getBoundingClientRect().bottom - bodyTop - top));
    snow.style.top = Math.round(top) + 'px';
    snow.style.height = height + 'px';
    snow.style.setProperty('--fall', (height + 28) + 'px');
  }

  function watchHomeSnow() {
    stopHomeSnowWatch();
    placeHomeSnow();
    window.addEventListener('resize', scheduleHomeSnow);
    if (window.ResizeObserver) {
      homeSnowObserver = new ResizeObserver(scheduleHomeSnow);
      var hero = document.querySelector('main > section.hero');
      var baubles = document.querySelector('main .ny-baubles');
      if (hero) homeSnowObserver.observe(hero);
      if (baubles) homeSnowObserver.observe(baubles);
    }
  }

  function buildHomeSnow() {
    if (!document.querySelector('main > section.hero')) return null;
    var box = document.createElement('div');
    box.className = 'season-motion season-motion-newyear';
    box.setAttribute('aria-hidden', 'true');
    var plan = [
      { cls: 'season-flake-far', n: 11, size: [3, 5], dur: [8, 11], sway: [8, 14], op: [0.55, 0.75] },
      { cls: 'season-flake-mid', n: 8, size: [7, 10], dur: [12, 16], sway: [14, 22], op: [0.78, 0.92] },
      { cls: 'season-flake-near', n: 5, size: [13, 18], dur: [17, 23], sway: [18, 30], op: [0.9, 1] }
    ];
    var i = 0;
    for (var p = 0; p < plan.length; p++) {
      var layer = plan[p];
      var sizeSpan = layer.size[1] - layer.size[0] + 1;
      var swaySpan = layer.sway[1] - layer.sway[0] + 1;
      for (var k = 0; k < layer.n; k++) {
        var flake = document.createElement('span');
        flake.className = 'season-flake season-flake-soft ' + layer.cls;
        var size = layer.size[0] + ((k * 2) % sizeSpan);
        var left = (i * 41 + (k % 3) * 7) % 94 + 2;
        var dur = layer.dur[0] + ((k * 1.37) % (layer.dur[1] - layer.dur[0]));
        var sway = layer.sway[0] + ((k * 5) % swaySpan);
        if (i % 2) sway = -sway;
        var op = layer.op[0] + ((k % 4) * (layer.op[1] - layer.op[0]) / 3);
        flake.style.width = size + 'px';
        flake.style.height = size + 'px';
        flake.style.left = left + '%';
        flake.style.animationDuration = dur.toFixed(2) + 's';
        flake.style.animationDelay = (-(i * 0.73 % dur)).toFixed(2) + 's';
        flake.style.setProperty('--sway', sway + 'px');
        flake.style.setProperty('--flake-o', op.toFixed(2));
        box.appendChild(flake);
        i++;
      }
    }
    return box;
  }

  function seasonPiece(className, left, delay, duration, extra) {
    var el = document.createElement('span');
    el.className = className;
    el.style.cssText = 'left:' + left + ';animation-delay:' + delay + ';animation-duration:' + duration + ';' + (extra || '');
    return el;
  }

  function buildMotion(season) {
    var box = document.createElement('div');
    box.className = 'season-motion';
    box.setAttribute('aria-hidden', 'true');
    if (season === 'newyear') {
      return null;
    } else if (season === 'halloween') {
      var colors = ['#f08a3c', '#2a2a32', '#e07a6a'];
      var lefts = ['6%', '28%', '52%'];
      for (var b = 0; b < 3; b++) {
        var balloon = seasonPiece('season-balloon', lefts[b], (b * 0.7) + 's', (10 + b) + 's', 'background:' + colors[b] + ';color:' + colors[b]);
        box.appendChild(balloon);
      }
    } else if (season === 'school' || season === 'teacher') {
      var leafFill = season === 'teacher' ? '#6a9a4a' : '#e09a3e';
      var leafVein = season === 'teacher' ? '#3d7a45' : '#c4782a';
      var leafSvg = '<svg viewBox="0 0 16 16"><path d="M8 1c2 3 6 4 6 8a6 6 0 0 1-12 0C2 5 6 4 8 1z" fill="' + leafFill + '"/><path d="M8 3v10" stroke="' + leafVein + '" stroke-width="1"/></svg>';
      var leafLeft = ['18%', '46%', '72%'];
      for (var n = 0; n < 3; n++) {
        var leaf = seasonPiece('season-leaf', leafLeft[n], (n * 0.45) + 's', (7 + n * 0.6) + 's', '');
        leaf.innerHTML = leafSvg;
        box.appendChild(leaf);
      }
    } else if (season === 'valentine' || season === 'defender') {
      var glyph = season === 'valentine'
        ? '<svg viewBox="0 0 16 16"><path d="M8 13C4 10 2 8 2 5.6a2.6 2.6 0 0 1 4.8-1.4A2.6 2.6 0 0 1 14 5.6C14 8 12 10 8 13z" fill="#FF6B5A"/></svg>'
        : '<svg viewBox="0 0 16 16"><path d="M8 1.5l1.6 4.2H14l-3.4 2.6 1.3 4.2L8 10.2 4.1 12.5 5.4 8.3 2 5.7h4.4z" fill="#e2b340"/></svg>';
      var glyphClass = season === 'valentine' ? 'season-heart' : 'season-star';
      var glyphLeft = ['12%', '40%', '68%'];
      for (var g = 0; g < 3; g++) {
        var glyphEl = seasonPiece(glyphClass, glyphLeft[g], (g * 0.55) + 's', (9 + g) + 's', '');
        glyphEl.innerHTML = glyph;
        box.appendChild(glyphEl);
      }
    } else if (season === 'womens') {
      var petal = '<svg viewBox="0 0 16 16"><ellipse cx="8" cy="8" rx="3" ry="6" fill="#e07a8a"/></svg>';
      var petalLeft = ['16%', '44%', '70%'];
      for (var p = 0; p < 3; p++) {
        var petalEl = seasonPiece('season-leaf', petalLeft[p], (p * 0.4) + 's', (7.5 + p) + 's', '');
        petalEl.innerHTML = petal;
        box.appendChild(petalEl);
      }
    } else if (season === 'grad') {
      var confettiColors = ['#e2b340', '#FF6B5A', '#7eb6d6', '#e2b340'];
      var confettiLeft = ['14%', '36%', '58%', '78%'];
      for (var c = 0; c < 4; c++) {
        var bitConf = seasonPiece('season-confetti', confettiLeft[c], (c * 0.35) + 's', (6.5 + c * 0.4) + 's', 'background:' + confettiColors[c]);
        box.appendChild(bitConf);
      }
    }
    if (!box.childNodes.length) return null;
    return box;
  }

  function applySeason(season) {
    /* Не restoreSeasonHero здесь: иначе после season-boot герой мигнёт обратно в обычный. */
    removeSeasonGarnish();
    if (!season || season === 'none' || !SEASON_COPY[season]) {
      document.documentElement.removeAttribute('data-season');
      rememberSeason('');
      restoreSeasonHero();
      try {
        document.documentElement.dispatchEvent(new CustomEvent('vigseason', { detail: { season: 'none' } }));
      } catch (e) { /* ignore */ }
      return;
    }
    var header = document.querySelector('header.site-header');
    var logo = header && header.querySelector('.brand-logo');
    if (!header || !logo) return;
    if (season !== 'newyear') restoreSeasonHero();
    document.documentElement.setAttribute('data-season', season);
    rememberSeason(season);
    if (SEASON_MARK[season]) {
      var mark = document.createElement('span');
      mark.className = 'season-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = SEASON_MARK[season];
      logo.appendChild(mark);
    }
    var strip;
    if (season === 'teacher' || season === 'newyear') {
      strip = document.createElement('a');
      strip.className = 'season-banner';
      if (season === 'newyear') {
        strip.href = 'newyear.html';
        strip.className = 'season-banner season-banner--ny';
        strip.innerHTML =
          '<img src="images/holidays/holiday-newyear.webp?v=20260924c" alt="" width="40" height="40"/>' +
          '<span class="season-banner-text">' +
          '<strong>К Новому году</strong>' +
          '<small>Ёлочные шары, фигуры и композиции · до 30 декабря</small>' +
          '</span>';
      } else {
        strip.href = 'catalog.html?group=holidays&category=' + encodeURIComponent('День учителя');
        strip.innerHTML = '<img src="images/holidays/holiday-teacher.webp?v=20260926" alt="" width="36" height="36"/>' +
          '<span>' + SEASON_COPY[season] + '</span><b aria-hidden="true">→</b>';
      }
    } else {
      strip = document.createElement('p');
      strip.className = 'season-strip';
      strip.textContent = SEASON_COPY[season];
    }
    header.insertAdjacentElement('afterend', strip);
    if (season === 'newyear') {
      applyNewYearHero();
      var garland = buildGarland('page');
      strip.insertAdjacentElement('afterend', garland);
      var nav = header.querySelector('nav.nav');
      if (nav) nav.insertBefore(buildGarland('menu'), nav.firstChild);
      var snow = buildHomeSnow();
      if (snow) {
        garland.insertAdjacentElement('afterend', snow);
        watchHomeSnow();
      }
      try {
        document.documentElement.dispatchEvent(new CustomEvent('vigseason', { detail: { season: season } }));
      } catch (e) { /* ignore */ }
      return;
    }
    var motion = buildMotion(season);
    if (motion) document.body.appendChild(motion);
    try {
      document.documentElement.dispatchEvent(new CustomEvent('vigseason', { detail: { season: season } }));
    } catch (e) { /* ignore */ }
  }

  function readSeason(url, signal) {
    return fetch(url, { cache: 'no-store', signal: signal }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      if (!data || data.ok === false || !data.season) throw new Error('empty');
      return data.season;
    });
  }
  var seasonFileUrl = window.vigSameOrigin ? window.vigSameOrigin('data/season.json') : 'data/season.json';
  var seasonApiUrl = (window.VIG_API || 'https://api.vigsharm.ru') + '/api/season';
  function readSeasonApi() {
    var ms = 4000;
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = null;
    if (ctrl) {
      timer = setTimeout(function () {
        try { ctrl.abort(); } catch (e) { /* ignore */ }
      }, ms);
    }
    return readSeason(seasonApiUrl, ctrl ? ctrl.signal : undefined).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }
  // «Обычный вид» снимает полоску только когда сервер прямо так ответил.
  // Обрыв запроса и старый data/season.json с «none» праздник не гасят.
  // Файл с «none» праздник заново и не включает.
  var seasonTicket = 0;
  var seasonRequest = 0;
  var seasonStartedAt = 0;
  var seasonApplied = '';
  function loadSeason() {
    seasonStartedAt = Date.now();
    var ticket = ++seasonRequest;
    var cached = readCachedSeason();
    if (cached && seasonApplied !== cached) {
      seasonTicket = ticket;
      seasonApplied = cached;
      applySeason(cached);
    }
    var freshFile = seasonFileUrl + (seasonFileUrl.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
    /* Сначала файл — декор сразу, без ожидания API */
    readSeason(freshFile).then(function (season) {
      if (ticket !== seasonRequest) return;
      if (season && season !== 'none' && SEASON_COPY[season]) {
        if (seasonApplied !== season) {
          seasonTicket = ticket;
          seasonApplied = season;
          applySeason(season);
        }
      }
    }).catch(function () {}).then(function () {
      return readSeasonApi();
    }).then(function (season) {
      if (ticket !== seasonRequest) return;
      seasonTicket = ticket;
      if (!season || season === 'none') {
        if (seasonApplied) {
          seasonApplied = '';
          clearSeason();
        }
        return;
      }
      if (seasonApplied === season) return;
      seasonApplied = season;
      applySeason(season);
    }).catch(function () {
      /* API недоступен — остаётся то, что дали из файла */
    });
  }
  function recheckSeason() {
    if (Date.now() - seasonStartedAt < 1500) return;
    loadSeason();
  }
  // persisted=true — возврат из bfcache (вкладка не перезагружалась, сезон мог устареть).
  // На обычной загрузке pageshow тоже стреляет — без этой проверки сезон грузился дважды.
  window.addEventListener('pageshow', function (e) { if (e && e.persisted) loadSeason(); });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadSeason);
  } else {
    loadSeason();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') recheckSeason();
  });
  window.addEventListener('focus', recheckSeason);
})();
