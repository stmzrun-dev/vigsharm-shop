/* Список шаров поштучно: несколько карточек — одна заявка. Не корзина и не оплата. */
(function () {
  var KEY = 'vigsharm_unit_list';
  var PHONE = '79284440142';
  var TG_URL = 'https://t.me/Olgamzz';
  var MAX_URL = 'https://max.ru/u/f9LHodD0cOJwY09H6Zj63nYK_X8tPZGb3CODIvTT7FWkRzrgbh5F582AiB8';
  var cityDelivery = 200;
  var draft = { fulfillment: '', address: '', date: '', time: '', phone: '', name: '', note: '', hp: '' };

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(function (x) { return x && x.id && x.title; }) : [];
    } catch (e) { return []; }
  }
  function save(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    paintBar();
    paintSteps();
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return Number(n || 0).toLocaleString('ru-RU') + ' ₽'; }
  function pieces(items) {
    return items.reduce(function (s, it) { return s + (Number(it.qty) || 0); }, 0);
  }
  function lineTotal(it) {
    var base = (Number(it.price) || 0) * (Number(it.qty) || 0);
    return base + (it.digit2 ? 900 : 0);
  }
  function goodsSum(items) {
    return items.reduce(function (s, it) { return s + lineTotal(it); }, 0);
  }
  function deliveryRub() { return draft.fulfillment === 'armavir' ? cityDelivery : 0; }
  function grand(items) { return goodsSum(items) + deliveryRub(); }
  function formatPhone(raw) {
    var digits = String(raw == null ? '' : raw).replace(/\D/g, '');
    if (digits.charAt(0) === '8') digits = '7' + digits.slice(1);
    if (digits.charAt(0) === '7') digits = digits.slice(1);
    digits = digits.slice(0, 10);
    if (!digits) return '';
    var out = '+7';
    if (digits.length) out += ' ' + digits.slice(0, 3);
    if (digits.length > 3) out += ' ' + digits.slice(3, 6);
    if (digits.length > 6) out += '-' + digits.slice(6, 8);
    if (digits.length > 8) out += '-' + digits.slice(8, 10);
    return out;
  }
  function phoneDigits(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (d.length === 11 && d.charAt(0) === '8') d = '7' + d.slice(1);
    return d;
  }
  function todayMin() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dateLabel(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    if (p.length !== 3) return iso;
    return p[2] + '.' + p[1] + '.' + p[0];
  }

  function add(item) {
    if (!item || !item.id) return;
    var qty = Math.max(1, Math.min(100, Number(item.qty) || 1));
    var items = load();
    var found = null;
    for (var i = 0; i < items.length; i++) {
      if (String(items[i].id) === String(item.id)) { found = items[i]; break; }
    }
    if (item.digit) {
      var line = {
        id: item.id,
        slug: item.slug || '',
        title: item.title || 'Цифра',
        sku: item.sku || '',
        price: Number(item.price) || 0,
        qty: 1,
        perMeter: false,
        thumb: item.thumb || '',
        digit: String(item.digit),
        digit2: item.digit2 ? String(item.digit2) : ''
      };
      if (found) {
        found.qty = 1;
        found.digit = line.digit;
        found.digit2 = line.digit2;
        found.price = line.price;
        if (line.thumb) found.thumb = line.thumb;
      } else items.push(line);
      save(items);
      if (window.vigToast) window.vigToast(line.digit2 ? ('Цифры ' + line.digit + ' и ' + line.digit2) : ('Цифра ' + line.digit));
      return;
    }
    if (item.inscription || item.ink || item.fill) {
      var bubbleLine = {
        id: item.id,
        slug: item.slug || '',
        title: item.title || 'Шар',
        sku: item.sku || '',
        price: Number(item.price) || 0,
        qty: qty,
        perMeter: !!item.perMeter,
        thumb: item.thumb || '',
        inscription: String(item.inscription || ''),
        ink: String(item.ink || ''),
        fill: String(item.fill || ''),
        fillLabel: String(item.fillLabel || ''),
        confetti: String(item.confetti || '')
      };
      var same = null;
      for (var b = 0; b < items.length; b++) {
        var row = items[b];
        if (String(row.id) === String(bubbleLine.id)
          && String(row.inscription || '') === bubbleLine.inscription
          && String(row.ink || '') === bubbleLine.ink
          && String(row.fill || '') === bubbleLine.fill
          && String(row.confetti || '') === bubbleLine.confetti) {
          same = row;
          break;
        }
      }
      if (same) same.qty = Math.min(100, (Number(same.qty) || 0) + qty);
      else items.push(bubbleLine);
      save(items);
      if (window.vigToast) window.vigToast('В наборе: ' + qty + ' шт.');
      return;
    }
    if (found) {
      found.qty = Math.min(100, (Number(found.qty) || 0) + qty);
      if (item.thumb) found.thumb = item.thumb;
    } else items.push({
      id: item.id,
      slug: item.slug || '',
      title: item.title || 'Шар',
      sku: item.sku || '',
      price: Number(item.price) || 0,
      qty: qty,
      perMeter: !!item.perMeter,
      thumb: item.thumb || ''
    });
    save(items);
    if (window.vigToast) window.vigToast('В наборе: ' + qty + (item.perMeter ? ' м' : ' шт.'));
  }

  function message(items) {
    var lines = items.map(function (it) {
      var unit = it.perMeter ? 'м' : 'шт.';
      var sku = it.sku ? ' (' + it.sku + ')' : '';
      var which = it.digit ? (' — ' + (it.digit2 ? ('цифры ' + it.digit + ' и ' + it.digit2) : ('цифра ' + it.digit))) : '';
      if (it.inscription) which += ' — «' + it.inscription + '»';
      if (it.ink) which += ', буквы: ' + it.ink;
      if (it.fill) which += ', ' + (it.fillLabel || 'наполнитель') + ': ' + it.fill;
      if (it.confetti) which += ', конфетти: ' + it.confetti;
      return it.qty + ' ' + unit + ' × ' + it.title + sku + which + ' — ' + money(lineTotal(it));
    });
    var fmap = {
      pickup: 'самовывоз из студии, Заречная, 193 (Старая станица)',
      armavir: 'доставка по Армавиру (+' + money(cityDelivery) + ')',
      nearby: 'доставка за пределы Армавира (стоимость уточним при подтверждении)'
    };
    lines.push('Дата: ' + dateLabel(draft.date));
    lines.push('Желаемое время: ' + (draft.time || 'уточнить'));
    lines.push('Получение: ' + (fmap[draft.fulfillment] || 'уточнить'));
    if (draft.fulfillment !== 'pickup' && draft.address.trim()) lines.push('Адрес: ' + draft.address.trim());
    if (String(draft.note || '').trim()) lines.push('Комментарий: ' + String(draft.note).trim());
    var cost = draft.fulfillment === 'nearby'
      ? 'Предварительная стоимость шаров: ' + money(goodsSum(items)) + ' + доставка.'
      : 'Стоимость: ' + money(grand(items)) + '.';
    var who = [];
    if (draft.name.trim()) who.push('Имя: ' + draft.name.trim());
    if (draft.phone.trim()) who.push('Телефон: ' + draft.phone.trim());
    return 'Здравствуйте! Хочу заказать шары поштучно:\n' + lines.join('\n') + '\n' + cost +
      (who.length ? '\n' + who.join('\n') : '');
  }

  function ready() {
    if (!load().length) return 'Набор пуст';
    if (!draft.fulfillment) return 'Выберите получение';
    if (draft.fulfillment !== 'pickup' && !draft.address.trim()) return 'Укажите адрес';
    if (!draft.date) return 'Выберите дату';
    if (!draft.time) return 'Выберите время';
    var d = phoneDigits(draft.phone);
    if (!(d.length === 11 && d.charAt(0) === '7')) return 'Укажите телефон';
    return '';
  }

  function unitSectionOn() {
    var on = document.querySelector('.catalog-group-nav [data-group].is-on');
    if (!on) return false;
    var id = on.getAttribute('data-group');
    if (id === 'unit' || id === 'holidays') return true;
    if (id === 'characters') return !!new URLSearchParams(window.location.search).get('character');
    return false;
  }

  function paintBar() {
    var items = load();
    var bar = document.getElementById('unit-list-bar');
    if (!items.length || !unitSectionOn()) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement('button');
      bar.type = 'button';
      bar.id = 'unit-list-bar';
      bar.className = 'unit-list-bar';
      bar.addEventListener('click', openPanel);
      document.body.appendChild(bar);
    }
    bar.textContent = 'Набор · ' + pieces(items);
  }

  function qtyOf(id) {
    var items = load();
    for (var i = 0; i < items.length; i++) {
      if (String(items[i].id) === String(id)) return Number(items[i].qty) || 0;
    }
    return 0;
  }
  function change(id, delta) {
    var items = load();
    var i;
    for (i = 0; i < items.length; i++) if (String(items[i].id) === String(id)) break;
    if (i >= items.length) return;
    items[i].qty = (Number(items[i].qty) || 0) + delta;
    if (items[i].qty < 1) items.splice(i, 1);
    else items[i].qty = Math.min(100, items[i].qty);
    save(items);
  }
  function paintSteps() {
    document.querySelectorAll('[data-unit-step]').forEach(function (el) {
      var id = el.getAttribute('data-id') || '';
      var q = qtyOf(id);
      var pack = ' data-id="' + esc(id) + '" data-slug="' + esc(el.getAttribute('data-slug') || '') + '" data-title="' + esc(el.getAttribute('data-title') || '') + '" data-sku="' + esc(el.getAttribute('data-sku') || '') + '" data-price="' + esc(el.getAttribute('data-price') || '0') + '" data-meter="' + esc(el.getAttribute('data-meter') || '0') + '" data-fill="' + esc(el.getAttribute('data-fill') || '') + '" data-thumb="' + esc(el.getAttribute('data-thumb') || '') + '" data-named="' + esc(el.getAttribute('data-named') || '0') + '" data-ink="' + esc(el.getAttribute('data-ink') || '') + '" data-photo="' + esc(el.getAttribute('data-photo') || '') + '"';
      var assort = el.getAttribute('data-assort') || '';
      if (assort) {
        el.innerHTML = '<button type="button" class="is-plus" data-unit-add="1" data-assort="' + esc(assort) + '" aria-label="Выбрать цвет">+</button>';
        return;
      }
      var digitCard = el.getAttribute('data-digit') === '1';
      var bubbleCard = el.getAttribute('data-bubble') === '1';
      var namedCard = el.getAttribute('data-named') === '1';
      var picked = null;
      if (digitCard) {
        var all = load();
        for (var j = 0; j < all.length; j++) {
          if (String(all[j].id) === String(id)) { picked = all[j]; break; }
        }
      }
      el.innerHTML = digitCard
        ? (picked
          ? '<b class="unit-digit-picked">' + esc(picked.digit2 ? (picked.digit + picked.digit2) : picked.digit) + '</b><button type="button" data-unit-dec="1" data-id="' + esc(id) + '" aria-label="Убрать">×</button>'
          : '<button type="button" class="is-plus" data-unit-digit="1"' + pack + ' aria-label="Выбрать цифру">+</button>')
        : (bubbleCard || namedCard)
        ? '<button type="button" class="is-plus" data-unit-add="1"' + (bubbleCard ? ' data-bubble="1"' : '') + pack + ' aria-label="' + (namedCard ? 'Написать на шаре' : 'Выбрать надпись и цвет') + '">+</button>'
        : (q
        ? '<button type="button" data-unit-dec="1" data-id="' + esc(id) + '" aria-label="Меньше">−</button><b>' + q + '</b><button type="button" data-unit-add="1"' + pack + ' aria-label="Больше">+</button>'
        : '<button type="button" class="is-plus" data-unit-add="1"' + pack + ' aria-label="В набор">+</button>');
    });
    paintNamedCards();
  }

  function namedSizeClass(text) {
    var n = String(text || '').trim().length;
    if (n > 36) return ' is-long';
    if (n > 18) return ' is-mid';
    return '';
  }
  function paintNamedCards() {
    document.querySelectorAll('[data-unit-step][data-named="1"]').forEach(function (el) {
      var id = el.getAttribute('data-id') || '';
      var tone = el.getAttribute('data-ink') === 'dark' ? 'is-dark' : 'is-light';
      var wrap = el.closest('.catalog-card-wrap');
      var imgBox = wrap && wrap.querySelector('.catalog-card-image');
      if (!imgBox) return;
      var text = '';
      var inkName = '';
      var items = load();
      var i;
      for (i = items.length - 1; i >= 0; i--) {
        if (String(items[i].id) === String(id) && String(items[i].inscription || '').trim()) {
          text = String(items[i].inscription).trim();
          inkName = String(items[i].ink || '');
          break;
        }
      }
      var letter = imgBox.querySelector('.named-letter');
      if (!text) {
        if (letter) letter.remove();
        return;
      }
      if (!letter) {
        letter = document.createElement('span');
        imgBox.appendChild(letter);
      }
      var gloss = inkFilm(inkName);
      letter.className = 'named-letter ' + (gloss ? ('is-vinyl' + (inkIsPale(inkName) ? ' is-pale' : '')) : tone) + namedSizeClass(text);
      if (gloss) letter.style.setProperty('--ink-gloss', gloss);
      else letter.style.removeProperty('--ink-gloss');
      letter.textContent = text;
    });
  }

  var calOpen = false;
  var timeOpen = false;
  var calView = { y: 0, m: 0 };
  var MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  var MONTHS_S = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  var WEEK = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateCard() {
    if (!draft.date) return { title: 'Дата', hint: 'выбрать' };
    var a = draft.date.split('-');
    if (a.length !== 3) return { title: draft.date, hint: '' };
    return { title: Number(a[2]) + ' ' + MONTHS_S[Number(a[1]) - 1], hint: a[0] };
  }
  function calendarHtml() {
    var src = (draft.date || todayMin()).split('-');
    if (!calView.y) {
      calView.y = Number(src[0]) || new Date().getFullYear();
      calView.m = Number(src[1]) || (new Date().getMonth() + 1);
    }
    var y = calView.y, m = calView.m;
    var firstWd = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    var dim = new Date(y, m, 0).getDate();
    var cells = '';
    var i;
    for (i = 0; i < firstWd; i++) cells += '<span></span>';
    for (i = 1; i <= dim; i++) {
      var iso = y + '-' + pad2(m) + '-' + pad2(i);
      cells += '<button type="button" data-u="day" data-v="' + iso + '"' + (iso === draft.date ? ' class="is-on"' : '') + (iso < todayMin() ? ' disabled' : '') + '>' + i + '</button>';
    }
    var card = dateCard();
    return '<div class="unit-cal' + (calOpen ? ' is-open' : '') + '">' +
      '<button type="button" class="unit-dt' + (draft.date ? ' is-on' : '') + '" data-u="date-toggle">' +
      '<img src="icons/dt-date.webp?v=2" alt="" width="40" height="40"/><span><strong>' + esc(card.title) + '</strong><small>' + esc(card.hint) + '</small></span></button>' +
      '<div class="unit-cal-pop"><div class="unit-cal-head"><button type="button" data-u="cal-prev" aria-label="Предыдущий месяц">‹</button><strong>' + MONTHS[m - 1] + ' ' + y + '</strong><button type="button" data-u="cal-next" aria-label="Следующий месяц">›</button></div>' +
      '<div class="unit-cal-week">' + WEEK.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>' +
      '<div class="unit-cal-grid">' + cells + '</div></div></div>';
  }
  function timeHtml() {
    var slots = '';
    var h;
    for (h = 9; h <= 21; h++) {
      ['00', '30'].forEach(function (mm) {
        if (h === 21 && mm === '30') return;
        var t = pad2(h) + ':' + mm;
        slots += '<button type="button" data-u="slot" data-v="' + t + '"' + (draft.time === t ? ' class="is-on"' : '') + '>' + t + '</button>';
      });
    }
    return '<div class="unit-cal' + (timeOpen ? ' is-open' : '') + '">' +
      '<button type="button" class="unit-dt' + (draft.time ? ' is-on' : '') + '" data-u="time-toggle">' +
      '<img src="icons/dt-time.webp?v=2" alt="" width="40" height="40"/><span><strong>' + esc(draft.time || 'Время') + '</strong><small>' + (draft.time ? 'выбрано' : 'выбрать') + '</small></span></button>' +
      '<div class="unit-cal-pop"><div class="unit-time-grid">' + slots + '</div></div></div>';
  }

  var fulEditOpen = false;
  var whenEditOpen = false;
  var contactEditOpen = false;
  function addressOk() { return draft.fulfillment === 'pickup' || !!String(draft.address || '').trim(); }
  function whenOk() { return !!draft.date && !!draft.time; }
  function phoneOk() { var d = phoneDigits(draft.phone); return d.length === 11 && d.charAt(0) === '7'; }
  function showFulPad() { return !draft.fulfillment || fulEditOpen; }
  function showWhenPad() { return !whenOk() || whenEditOpen; }
  function showContactPad() { return !phoneOk() || contactEditOpen; }
  function fulMeta() {
    if (draft.fulfillment === 'pickup') return { icon: 'icons/ful-pickup.webp?v=4', title: 'Самовывоз', hint: 'Бесплатно' };
    if (draft.fulfillment === 'armavir') return { icon: 'icons/ful-city.webp?v=4', title: 'По городу', hint: '+' + money(cityDelivery) };
    if (draft.fulfillment === 'nearby') return { icon: 'icons/ful-far.webp?v=4', title: 'За город', hint: 'Рассчитаем' };
    return null;
  }
  function pickupLinkHtml(mod) {
    return '<a class="pickup-studio' + (mod ? ' ' + mod : '') + '" href="https://yandex.ru/maps/?text=%D0%90%D1%80%D0%BC%D0%B0%D0%B2%D0%B8%D1%80%20%D0%A1%D1%82%D0%B0%D1%80%D0%B0%D1%8F%20%D1%81%D1%82%D0%B0%D0%BD%D0%B8%D1%86%D0%B0%20%D0%97%D0%B0%D1%80%D0%B5%D1%87%D0%BD%D0%B0%D1%8F%20193" target="_blank" rel="noreferrer">Студия, Заречная, 193 · Старая станица</a>';
  }
  function fulPickedHtml() {
    var m = fulMeta();
    if (!m) return '';
    return '<div class="unit-list-picked">' +
      '<span class="unit-list-picked-icon" aria-hidden="true"><img src="' + m.icon + '" alt="" width="48" height="48"/></span>' +
      '<div class="unit-list-picked-meta"><strong>' + esc(m.title) + '</strong><span>' + esc(m.hint) + '</span></div>' +
      '<button type="button" class="unit-list-edit" data-u="ful-edit">Изменить</button></div>' +
      (draft.fulfillment === 'pickup' ? pickupLinkHtml() : '');
  }
  function fulSectionParts() {
    var done = !!draft.fulfillment && !fulEditOpen;
    var cls = 'unit-list-section' + (done ? ' is-done' : !draft.fulfillment ? ' is-next' : '');
    var inner = '<h3 class="unit-list-section-title">Как получить</h3>' +
      (showFulPad()
        ? (pickupLinkHtml('pickup-studio--hint') +
          '<div class="unit-list-ful fulfillment-options" role="group" aria-label="Получение">' +
          fulBtnHtml('pickup', 'Самовывоз', 'Бесплатно', 'icons/ful-pickup.webp?v=4') +
          fulBtnHtml('armavir', 'По городу', '+' + money(cityDelivery), 'icons/ful-city.webp?v=4') +
          fulBtnHtml('nearby', 'За город', 'Рассчитаем', 'icons/ful-far.webp?v=4') +
          '</div>')
        : fulPickedHtml());
    return { cls: cls, inner: inner };
  }
  function fulSectionHtml() {
    var p = fulSectionParts();
    return '<section class="' + p.cls + '" data-sec="ful">' + p.inner + '</section>';
  }
  function fulBtnHtml(id, label, note, icon) {
    return '<button type="button" data-u="ful" data-v="' + id + '"' + (draft.fulfillment === id ? ' class="is-on"' : '') + '><img src="' + icon + '" alt="" width="40" height="40"/><strong>' + label + '</strong><small>' + note + '</small></button>';
  }
  function addressSectionParts() {
    var need = !!draft.fulfillment && draft.fulfillment !== 'pickup';
    var ok = addressOk();
    var cls = 'unit-list-section' + (need ? (ok ? ' is-done' : ' is-next') : ' is-hidden');
    var inner = '<h3 class="unit-list-section-title">Адрес</h3>' +
      '<input data-u="address" maxlength="140" placeholder="' + (draft.fulfillment === 'armavir' ? 'Улица, дом, квартира' : 'Населённый пункт и адрес') + '" value="' + esc(draft.address) + '"/>';
    return { cls: cls, inner: inner };
  }
  function addressSectionHtml() {
    var p = addressSectionParts();
    return '<section class="' + p.cls + '" data-sec="address">' + p.inner + '</section>';
  }
  function whenPickedHtml() {
    var label = dateLabel(draft.date) + ', ' + draft.time;
    return '<div class="unit-list-picked">' +
      '<span class="unit-list-picked-icons" aria-hidden="true"><img src="icons/dt-date.webp?v=2" alt="" width="38" height="38"/><img src="icons/dt-time.webp?v=2" alt="" width="38" height="38"/></span>' +
      '<div class="unit-list-picked-meta"><strong>' + esc(label) + '</strong><span>к получению</span></div>' +
      '<button type="button" class="unit-list-edit" data-u="when-edit">Изменить</button></div>';
  }
  function whenSectionParts() {
    var done = whenOk() && !whenEditOpen;
    var cls = 'unit-list-section' + (done ? ' is-done' : !whenOk() ? ' is-next' : '');
    var inner = '<h3 class="unit-list-section-title">Дата и время</h3>' +
      (showWhenPad()
        ? ('<div class="unit-list-when">' + calendarHtml() + timeHtml() + '</div>')
        : whenPickedHtml());
    return { cls: cls, inner: inner };
  }
  function whenSectionHtml() {
    var p = whenSectionParts();
    return '<section class="' + p.cls + '" data-sec="when">' + p.inner + '</section>';
  }
  function contactPickedHtml() {
    var phone = String(draft.phone || '').trim();
    var name = String(draft.name || '').trim();
    var note = String(draft.note || '').trim();
    var sub = name || (note ? 'есть комментарий' : 'для заявки');
    return '<div class="unit-list-picked">' +
      '<span class="unit-list-picked-icon" aria-hidden="true"><img src="icons/phone-smartphone.webp?v=1" alt="" width="48" height="48"/></span>' +
      '<div class="unit-list-picked-meta"><strong>' + esc(phone) + '</strong><span>' + esc(sub) + '</span></div>' +
      '<button type="button" class="unit-list-edit" data-u="contact-edit">Изменить</button></div>';
  }
  function contactSectionParts() {
    var done = phoneOk() && !contactEditOpen;
    var cls = 'unit-list-section' + (done ? ' is-done' : !phoneOk() ? ' is-next' : '');
    var inner = '<h3 class="unit-list-section-title">Контакт для заявки</h3>' +
      (showContactPad()
        ? ('<input data-u="phone" type="tel" inputmode="tel" maxlength="17" placeholder="+7 928 000-00-00" value="' + esc(draft.phone) + '" aria-label="Телефон"/>' +
          '<p class="modal-note order-privacy">Имя и телефон — только чтобы подтвердить заказ. <a href="privacy.html">Как храним</a></p>' +
          '<input data-u="name" type="text" maxlength="80" placeholder="Имя, если удобно" value="' + esc(draft.name) + '" aria-label="Имя"/>' +
          '<textarea data-u="note" maxlength="200" rows="2" placeholder="Комментарий: домофон, этаж, сюрприз" aria-label="Комментарий к заказу">' + esc(draft.note) + '</textarea>')
        : contactPickedHtml());
    return { cls: cls, inner: inner };
  }
  function contactSectionHtml() {
    var p = contactSectionParts();
    return '<section class="' + p.cls + '" data-sec="contact">' + p.inner + '</section>';
  }

  function rowsHtml(items) {
    return items.map(function (it, i) {
      var unit = it.perMeter ? 'м' : 'шт.';
      var thumb = it.thumb ? '<img class="unit-list-thumb" src="' + esc(it.thumb) + '" alt=""/>' : '<span class="unit-list-thumb"></span>';
      var which = it.digit ? ('<small>' + esc(it.digit2 ? ('цифры ' + it.digit + ' и ' + it.digit2 + ' · +900 ₽') : ('цифра ' + it.digit)) + '</small>') : '';
      if (it.inscription) {
        var bits = ['«' + it.inscription + '»'];
        if (it.ink) bits.push(it.ink);
        if (it.fill) bits.push(it.fill);
        if (it.confetti) bits.push(it.confetti);
        which += '<small>' + esc(bits.join(' · ')) + '</small>';
      }
      return '<div class="unit-list-row">' + thumb + '<div><strong>' + esc(it.title) + '</strong>' + which + '<small>' +
        money(it.price) + ' × ' + it.qty + ' ' + unit + ' = ' + money(lineTotal(it)) + '</small></div>' +
        (it.digit
          ? '<div class="unit-list-qty"><button type="button" data-u="del" data-i="' + i + '" aria-label="Убрать">×</button></div></div>'
          : '<div class="unit-list-qty"><button type="button" data-u="dec" data-i="' + i + '" aria-label="Меньше">−</button>' +
        '<span>' + it.qty + '</span>' +
        '<button type="button" data-u="inc" data-i="' + i + '" aria-label="Больше">+</button>' +
        '<button type="button" data-u="del" data-i="' + i + '" aria-label="Убрать">×</button></div></div>');
    }).join('');
  }

  function openPanel() {
    if (document.querySelector('.unit-list-wrap')) return;
    var items = load();
    if (!items.length) return;
    var step = 'items';
    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop unit-list-wrap';
    wrap.setAttribute('role', 'presentation');
    function modalEl() { return wrap.querySelector('.unit-list-modal'); }
    function revealIn(kind) {
      var modal = modalEl();
      if (!modal || !kind) return;
      var el = null;
      if (kind === 'address') el = modal.querySelector('[data-u="address"]');
      else if (kind === 'date') el = modal.querySelector('[data-u="date-toggle"]');
      else if (kind === 'cal' || kind === 'slots') el = modal.querySelector('.unit-cal.is-open .unit-cal-pop');
      else if (kind === 'time') el = modal.querySelector('[data-u="time-toggle"]');
      else if (kind === 'phone') el = modal.querySelector('[data-u="phone"]');
      else if (kind === 'go') el = modal.querySelector('[data-u="go"], .unit-list-choice');
      if (!el) return;
      var pad = 16;
      var m = modal.getBoundingClientRect();
      var r = el.getBoundingClientRect();
      if (r.height > m.height - pad * 2) modal.scrollTop += r.top - m.top - pad;
      else if (r.bottom > m.bottom - pad) modal.scrollTop += r.bottom - m.bottom + pad;
      else if (r.top < m.top + pad) modal.scrollTop -= m.top + pad - r.top;
    }
    function patchRow(i, list) {
      var modal = modalEl();
      if (!modal) return false;
      var ctrl = modal.querySelector('.unit-list-row [data-i="' + i + '"]');
      var row = ctrl && ctrl.closest('.unit-list-row');
      var it = list[i];
      if (!row || !it) return false;
      var unit = it.perMeter ? 'м' : 'шт.';
      var qtySpan = row.querySelector('.unit-list-qty span');
      if (qtySpan) qtySpan.textContent = it.qty;
      var smalls = row.querySelectorAll('small');
      var totalSmall = smalls[smalls.length - 1];
      if (totalSmall) totalSmall.textContent = money(it.price) + ' × ' + it.qty + ' ' + unit + ' = ' + money(lineTotal(it));
      var sum = modal.querySelector('.unit-list-sum strong');
      if (sum) sum.textContent = money(goodsSum(list));
      return true;
    }
    function updateSection(name, partsFn) {
      var modal = modalEl();
      if (!modal) return false;
      var el = modal.querySelector('[data-sec="' + name + '"]');
      if (!el) return false;
      var p = partsFn();
      el.className = p.cls;
      el.innerHTML = p.inner;
      bind(el);
      return true;
    }
    function refreshFooter() {
      var modal = modalEl();
      if (!modal) return;
      var items = load();
      if (!items.length) { close(); return; }
      var sums = modal.querySelectorAll('.unit-list-sum');
      var sum = sums[sums.length - 1];
      if (sum) {
        var nearby = draft.fulfillment === 'nearby';
        sum.innerHTML = '<span>' + (nearby ? 'Шары' : 'Итого') + '</span><strong>' +
          money(nearby ? goodsSum(items) : grand(items)) +
          (draft.fulfillment === 'armavir' ? ' <small>с доставкой</small>' : '') + '</strong>';
      }
      syncGo(modal);
    }
    function wireAddress(el) {
      el.addEventListener('input', function () {
        draft.address = el.value;
        syncGo(wrap);
        var sec = el.closest('.unit-list-section');
        if (sec) {
          sec.classList.toggle('is-done', addressOk());
          sec.classList.toggle('is-next', !addressOk());
        }
      });
      el.addEventListener('blur', function () {
        if (String(draft.address || '').trim()) revealIn('date');
      });
    }
    function maybeCollapseContact() {
      if (!phoneOk()) return;
      setTimeout(function () {
        if (!phoneOk()) return;
        var modal = modalEl();
        if (!modal) return;
        var active = document.activeElement;
        var phoneEl = modal.querySelector('[data-u="phone"]');
        var nameEl = modal.querySelector('[data-u="name"]');
        var noteEl = modal.querySelector('[data-u="note"]');
        if (!phoneEl) return;
        if (active && (active === phoneEl || active === nameEl || active === noteEl)) return;
        contactEditOpen = false;
        updateSection('contact', contactSectionParts);
      }, 0);
    }
    function draw(reveal) {
      var prev = modalEl();
      var keep = prev ? prev.scrollTop : 0;
      items = load();
      if (!items.length) { close(); return; }
      var err = ready();
      var body = step === 'items'
        ? '<div class="unit-list-rows">' + rowsHtml(items) + '</div>' +
          '<p class="unit-list-sum"><span>Итого за шары</span><strong>' + money(goodsSum(items)) + '</strong></p>' +
          '<button type="button" class="button button-primary unit-list-go" data-u="next">Дальше к заявке</button>' +
          '<p class="modal-note">Количество можно поменять. Убрать шар — крестиком.</p>'
        : '<button type="button" class="unit-list-back" data-u="back">← К набору</button>' +
          '<div class="unit-list-preview">' + items.map(function (it) {
            var thumb = it.thumb
              ? '<img class="unit-list-thumb" src="' + esc(it.thumb) + '" alt=""/>'
              : '<span class="unit-list-thumb"></span>';
            return '<span class="unit-list-line">' + thumb + '<b>' + it.qty + ' ' + (it.perMeter ? 'м' : 'шт.') + ' × ' + esc(it.title) + '</b></span>';
          }).join('') + '</div>' +
          '<div class="unit-list-form">' +
          fulSectionHtml() +
          addressSectionHtml() +
          whenSectionHtml() +
          contactSectionHtml() +
          '<input class="order-hp" data-u="hp" tabindex="-1" autocomplete="off" value="' + esc(draft.hp) + '" aria-hidden="true"/>' +
          '</div>' +
          '<p class="unit-list-sum"><span>' + (draft.fulfillment === 'nearby' ? 'Шары' : 'Итого') + '</span><strong>' +
          money(draft.fulfillment === 'nearby' ? goodsSum(items) : grand(items)) +
          (draft.fulfillment === 'armavir' ? ' <small>с доставкой</small>' : '') + '</strong></p>' +
          (err ? '<p class="unit-list-hint">' + esc(err) + '</p>' : '') +
          '<button type="button" class="button button-primary unit-list-go"' + (err ? ' disabled' : '') + ' data-u="go">Оформить набор</button>' +
          '<p class="modal-note">Оплата не списывается: сначала подтвердим наличие и время.</p>';
      wrap.innerHTML =
        '<section class="contact-modal unit-list-modal" role="dialog" aria-modal="true" aria-labelledby="unit-list-title">' +
        '<button class="modal-close" type="button" aria-label="Закрыть">×</button>' +
        '<p class="eyebrow">Шары поштучно</p>' +
        '<h2 id="unit-list-title">' + (step === 'items' ? 'Набор' : 'Заявка') + '</h2>' +
        body + '</section>';
      wrap.querySelector('.modal-close').addEventListener('click', close);
      bind(wrap);
      if (reveal) revealIn(reveal);
      else if (keep) {
        var next = modalEl();
        if (next) next.scrollTop = keep;
      }
    }
    function syncGo(root) {
      var hint = root.querySelector('.unit-list-hint');
      var go = root.querySelector('[data-u="go"]');
      var err = ready();
      if (hint) hint.textContent = err;
      if (go) go.disabled = !!err;
    }
    function close() {
      wrap.remove();
      document.body.style.overflow = '';
      if (kbVv && kbVv.removeEventListener) kbVv.removeEventListener('resize', kbSchedule);
      window.removeEventListener('resize', kbSchedule);
    }
    // Android often hides the keyboard without blurring the field, so edit pads
    // stay open until the user taps elsewhere. When the visual viewport grows
    // (keyboard closed) while a text field is still focused — force blur so the
    // existing handlers can collapse address / contact / etc.
    function isOrderTextField(el) {
      if (!el || !wrap.contains(el)) return false;
      var tag = el.tagName;
      if (tag === 'TEXTAREA') return true;
      if (tag !== 'INPUT') return false;
      var type = String(el.type || 'text').toLowerCase();
      return !({ checkbox: 1, radio: 1, button: 1, submit: 1, file: 1, hidden: 1, range: 1, color: 1, image: 1 }[type]);
    }
    var kbVv = window.visualViewport;
    var kbPrevH = kbVv ? kbVv.height : window.innerHeight;
    var kbTimer = 0;
    function onMaybeKeyboardClosed() {
      var h = kbVv ? kbVv.height : window.innerHeight;
      var grew = h - kbPrevH;
      kbPrevH = h;
      if (grew < 100) return;
      var active = document.activeElement;
      if (!isOrderTextField(active)) return;
      try { active.blur(); } catch (e) {}
    }
    function kbSchedule() {
      clearTimeout(kbTimer);
      kbTimer = setTimeout(onMaybeKeyboardClosed, 70);
    }
    if (kbVv && kbVv.addEventListener) kbVv.addEventListener('resize', kbSchedule);
    window.addEventListener('resize', kbSchedule);
    function bind(root) {
      root.querySelectorAll('[data-u]').forEach(function (el) {
        var act = el.getAttribute('data-u');
        if (act === 'dec' || act === 'inc' || act === 'del') {
          el.addEventListener('click', function () {
            var i = Number(el.getAttribute('data-i'));
            var list = load();
            if (!list[i]) return;
            if (list[i].digit) {
              if (act !== 'inc') { list.splice(i, 1); save(list); draw(); }
              return;
            }
            if (act === 'del') { list.splice(i, 1); save(list); draw(); return; }
            if (act === 'dec') list[i].qty = Math.max(1, list[i].qty - 1);
            else list[i].qty = Math.min(100, list[i].qty + 1);
            save(list);
            if (!patchRow(i, list)) draw();
          });
        } else if (act === 'date-toggle') {
          el.addEventListener('click', function () {
            calOpen = !calOpen;
            timeOpen = false;
            updateSection('when', whenSectionParts);
            if (calOpen) revealIn('cal');
          });
        } else if (act === 'time-toggle') {
          el.addEventListener('click', function () {
            timeOpen = !timeOpen;
            calOpen = false;
            updateSection('when', whenSectionParts);
            if (timeOpen) revealIn('slots');
          });
        } else if (act === 'cal-prev' || act === 'cal-next') {
          el.addEventListener('click', function () {
            calView.m += act === 'cal-next' ? 1 : -1;
            if (calView.m < 1) { calView.m = 12; calView.y -= 1; }
            if (calView.m > 12) { calView.m = 1; calView.y += 1; }
            calOpen = true;
            updateSection('when', whenSectionParts);
            revealIn('cal');
          });
        } else if (act === 'day') {
          el.addEventListener('click', function () {
            if (el.disabled) return;
            draft.date = el.getAttribute('data-v') || '';
            calOpen = false;
            if (whenOk()) whenEditOpen = false;
            updateSection('when', whenSectionParts);
            syncGo(wrap);
            revealIn('time');
          });
        } else if (act === 'slot') {
          el.addEventListener('click', function () {
            draft.time = el.getAttribute('data-v') || '';
            timeOpen = false;
            if (whenOk()) whenEditOpen = false;
            updateSection('when', whenSectionParts);
            syncGo(wrap);
            revealIn('phone');
          });
        } else if (act === 'ful') {
          el.addEventListener('click', function () {
            draft.fulfillment = el.getAttribute('data-v') || '';
            if (draft.fulfillment === 'pickup') draft.address = '';
            fulEditOpen = false;
            updateSection('ful', fulSectionParts);
            updateSection('address', addressSectionParts);
            refreshFooter();
            revealIn(draft.fulfillment !== 'pickup' ? 'address' : 'date');
          });
        } else if (act === 'ful-edit') {
          el.addEventListener('click', function () {
            fulEditOpen = true;
            updateSection('ful', fulSectionParts);
          });
        } else if (act === 'when-edit') {
          el.addEventListener('click', function () {
            whenEditOpen = true;
            calOpen = false;
            timeOpen = false;
            updateSection('when', whenSectionParts);
            revealIn('date');
          });
        } else if (act === 'contact-edit') {
          el.addEventListener('click', function () {
            contactEditOpen = true;
            updateSection('contact', contactSectionParts);
            var p = wrap.querySelector('[data-u="phone"]');
            if (p && p.focus) { try { p.focus({ preventScroll: true }); } catch (e) { try { p.focus(); } catch (_) {} } }
          });
        } else if (act === 'next') {
          el.addEventListener('click', function () { step = 'order'; draw(); });
        } else if (act === 'back') {
          el.addEventListener('click', function () { step = 'items'; draw(); });
        } else if (act === 'go') {
          el.addEventListener('click', function () { if (!ready()) openChoice(); });
        } else if (act === 'phone') {
          el.addEventListener('focus', function () {
            if (!el.value) {
              el.value = '+7 ';
              draft.phone = '+7 ';
              try { el.setSelectionRange(3, 3); } catch (e) {}
            }
          });
          el.addEventListener('input', function () {
            var formatted = formatPhone(el.value);
            if (formatted !== el.value) {
              el.value = formatted;
              try { el.setSelectionRange(formatted.length, formatted.length); } catch (e) {}
            }
            draft.phone = el.value;
            syncGo(wrap);
            if (phoneDigits(draft.phone).length >= 11) revealIn('go');
          });
          el.addEventListener('blur', function () {
            if (el.value === '+7' || el.value === '+7 ') {
              el.value = '';
              draft.phone = '';
            }
            syncGo(wrap);
            if (phoneDigits(draft.phone).length >= 11) revealIn('go');
            maybeCollapseContact();
          });
        } else if (act === 'address') {
          wireAddress(el);
        } else if (act === 'name' || act === 'note') {
          el.addEventListener('input', function () {
            draft[act] = act === 'note' ? el.value.slice(0, 200) : el.value;
            if (act === 'name') syncGo(wrap);
          });
          el.addEventListener('blur', function () { maybeCollapseContact(); });
        } else {
          el.addEventListener('input', function () {
            draft[act] = act === 'note' ? el.value.slice(0, 200) : el.value;
            if (act === 'name') syncGo(wrap);
          });
        }
      });
    }
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden';
    draw();

    function openChoice() {
      var text = message(load());
      var choice = document.createElement('div');
      choice.className = 'unit-list-choice';
      choice.innerHTML =
        '<button type="button" class="button button-primary" data-c="site">Оставить заявку на сайте</button>' +
        '<button type="button" class="unit-list-link" data-c="msg">Отправить в мессенджер</button>';
      var box = wrap.querySelector('.unit-list-modal');
      var go = box.querySelector('[data-u="go"]');
      if (go) go.replaceWith(choice);
      else return;
      choice.scrollIntoView({ block: 'nearest' });
      choice.querySelector('[data-c="site"]').addEventListener('click', submitSite);
      choice.querySelector('[data-c="msg"]').addEventListener('click', function () {
        var msg = encodeURIComponent(text);
        choice.innerHTML =
          '<div class="unit-list-apps">' +
          '<a target="_blank" rel="noreferrer" data-c="wa" href="https://wa.me/' + PHONE + '?text=' + msg + '" aria-label="WhatsApp"><img src="icons/brand-whatsapp.webp?v=9" alt="" width="44" height="44"/></a>' +
          '<a target="_blank" rel="noreferrer" data-c="tg" href="' + TG_URL + '?text=' + msg + '" aria-label="Telegram"><img src="icons/brand-telegram.webp?v=9" alt="" width="44" height="44"/></a>' +
          '<a target="_blank" rel="noreferrer" data-c="max" href="' + MAX_URL + '" aria-label="MAX"><img src="icons/brand-max.webp?v=9" alt="" width="44" height="44"/></a>' +
          '</div>';
        choice.querySelectorAll('a[data-c]').forEach(function (a) {
          a.addEventListener('click', function () {
            var kind = a.getAttribute('data-c');
            var goals = { wa: 'order_whatsapp', tg: 'order_telegram', max: 'order_max' };
            try {
              if (goals[kind] && typeof window.ym === 'function') window.ym(113074033, 'reachGoal', goals[kind]);
            } catch (err) {}
            var hint = kind === 'max'
              ? 'Текст заказа скопирован. Зажмите поле ввода в MAX и нажмите «Вставить».'
              : 'Текст заказа скопирован. Если он не подставился — вставьте его в чат.';
            if (window.vigCopy) window.vigCopy(text).then(function () { if (window.vigToast) window.vigToast(hint); });
            save([]);
            close();
          });
        });
      });
    }

    function submitSite() {
      if (String(draft.hp || '').trim()) { save([]); close(); return; }
      var items = load();
      var btn = wrap.querySelector('[data-c="site"]');
      if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }
      var api = (window.VIG_API || 'https://vigsharm-api.vigsharm.workers.dev').replace(/\/$/, '');
      var first = items[0] || {};
      fetch(api + '/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: first.id || '',
          product_slug: first.slug || '',
          product_title: 'Шары поштучно',
          product_sku: 'UNT',
          quantity: pieces(items),
          fulfillment: draft.fulfillment,
          address: draft.address,
          order_date: draft.date,
          order_time: draft.time,
          customer_name: draft.name,
          customer_phone: phoneDigits(draft.phone),
          total: draft.fulfillment === 'nearby' ? goodsSum(items) : grand(items),
          price_from: draft.fulfillment === 'nearby' ? 1 : 0,
          message: message(items),
          website: draft.hp
        })
      }).then(function (r) { return r.json(); }).then(function (data) {
        if (!data || !data.ok) throw new Error((data && data.error) || 'Не получилось отправить');
        try { if (typeof window.ym === 'function') window.ym(113074033, 'reachGoal', 'order_site'); } catch (err) {}
        save([]);
        close();
        if (window.vigToast) window.vigToast('Заявка принята' + (data.code ? ' #' + data.code : '') + '. Перезвоним.');
      }).catch(function (e) {
        if (btn) { btn.disabled = false; btn.textContent = 'Оставить заявку на сайте'; }
        if (window.vigToast) window.vigToast(e.message || 'Нет связи. Позвоните нам или напишите в WhatsApp.');
      });
    }
  }

  function loadDelivery() {
    var deliveryUrl = window.vigSameOrigin ? window.vigSameOrigin('data/delivery.json') : 'data/delivery.json';
    fetch(deliveryUrl, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
      .then(function (data) {
        var n = Math.round(Number(data && data.city));
        if (Number.isFinite(n) && n >= 0) cityDelivery = n;
      })
      .catch(function () {});
  }

  var BUBBLE_FOAM = [
    ['серебро металлик', 'foam-01-serebro.webp'],
    ['золото металлик', 'foam-02-zoloto.webp'],
    ['ассорти макарунс', 'foam-03-makaruns.webp'],
    ['розово-сиреневое ассорти', 'foam-04-rozovo-sirenevoe.webp'],
    ['жёлто-зелёное ассорти', 'foam-05-zhelto-zelenoe.webp'],
    ['голубое ассорти', 'foam-06-goluboe-assorti.webp'],
    ['тиффани', 'foam-07-tiffani.webp'],
    ['сиреневые', 'foam-08-sirenevye.webp'],
    ['красные', 'foam-09-krasnye.webp'],
    ['розовые', 'foam-10-rozovye.webp'],
    ['малиновые', 'foam-11-malinovye.webp'],
    ['белые', 'foam-12-belye.webp'],
    ['чёрные', 'foam-13-chernye.webp'],
    ['голубые', 'foam-14-golubye.webp'],
    ['ассорти', 'foam-15-assorti.webp']
  ];
  var BUBBLE_GLASS = [
    ['синий тёмный', 'glass-01-siniy-temnyy.webp'],
    ['персиковый макаронс', 'glass-02-persikovyy-makarons.webp'],
    ['розовый макаронс', 'glass-03-rozovyy-makarons.webp'],
    ['розовый цикламен', 'glass-04-rozovyy-tsiklamen.webp'],
    ['розовый светлый', 'glass-05-rozovyy-svetlyy.webp'],
    ['малиновый ретро', 'glass-06-malinovyy-retro.webp'],
    ['хром миндаль', 'glass-07-hrom-mindal.webp'],
    ['кофе', 'glass-08-kofe.webp'],
    ['зелёный крем', 'glass-09-zelenyy-krem.webp'],
    ['кристалл зелёный', 'glass-10-kristall-zelenyy.webp'],
    ['хром голубой', 'glass-11-hrom-goluboy.webp'],
    ['хром сиреневый', 'glass-12-hrom-sirenevyy.webp'],
    ['кристалл фиолетовый', 'glass-13-kristall-fioletovyy.webp']
  ];
  var BUBBLE_CRUSH = [
    ['золото', 'crush-01-zoloto.webp'],
    ['серебро', 'crush-02-serebro.webp'],
    ['малиновые', 'crush-03-malinovye.webp'],
    ['голубые', 'crush-04-golubye.webp'],
    ['розовые', 'crush-05-rozovye.webp'],
    ['сиреневые', 'crush-06-sirenevye.webp'],
    ['белые', 'crush-07-belye.webp']
  ];
  var BUBBLE_INK = ['жёлтый', 'серебро', 'красный', 'зелёный', 'розовый', 'голубой', 'малиновый', 'фиолетовый', 'синий', 'оранжевый', 'белый', 'чёрный', 'золото'];
  var BUBBLE_CONFETTI = [
    ['круги малиновые', 'confetti-01-malinovye.webp'],
    ['круги золотые тёмные', 'confetti-02-zoloto-temnoe.webp'],
    ['круги серебро хром', 'confetti-03-serebro.webp'],
    ['круги золотые яркие', 'confetti-04-zoloto-yarkoe.webp'],
    ['круги розовые', 'confetti-05-rozovye.webp'],
    ['круги синие', 'confetti-06-sinie.webp'],
    ['круги розовое золото', 'confetti-07-rozovoe-zoloto.webp'],
    ['круги золотые светлые', 'confetti-08-zoloto-svetloe.webp'],
    ['квадраты чёрные', 'confetti-09-kv-chernye.webp'],
    ['квадраты розовое золото', 'confetti-10-kv-rozovoe-zoloto.webp'],
    ['квадраты розовый микс', 'confetti-11-kv-rozovyy-miks.webp'],
    ['квадраты голубой микс', 'confetti-12-kv-goluboy-miks.webp'],
    ['квадраты ассорти делюкс', 'confetti-13-kv-assorti.webp'],
    ['круги ассорти праздничное', 'confetti-14-prazdnik.webp'],
    ['круги розовые металлик', 'confetti-15-rozovye-metallik.webp'],
    ['квадраты малиновые', 'confetti-16-kv-malinovye.webp'],
    ['квадраты голубые', 'confetti-17-kv-golubye.webp'],
    ['круги фиолетовые', 'confetti-18-fioletovye.webp'],
    ['круги бирюзовые', 'confetti-19-biryuzovye.webp'],
    ['круги красные', 'confetti-20-krasnye.webp'],
    ['круги чёрные', 'confetti-21-chernye.webp'],
    ['круги малиновые металлик', 'confetti-22-malinovye-metallik.webp'],
    ['круги голубые металлик', 'confetti-23-golubye-metallik.webp'],
    ['круги зелёные металлик', 'confetti-24-zelenye.webp']
  ];
  var BUBBLE_FEATHERS = [
    ['фуксия', 'bubble-01-fuksiya.webp'],
    ['фиолетовые', 'bubble-02-fioletovye.webp'],
    ['сиреневые нежные', 'bubble-03-sirenevye-nezhnye.webp'],
    ['сиреневые', 'bubble-04-sirenevye.webp'],
    ['розовые яркие', 'bubble-05-rozovye-yarkie.webp'],
    ['персиковые', 'bubble-06-persikovye.webp'],
    ['оранжевые', 'bubble-07-oranzhevye.webp'],
    ['красные', 'bubble-08-krasnye.webp'],
    ['коричневые', 'bubble-09-korichnevye.webp'],
    ['зелёные', 'bubble-10-zelenye.webp'],
    ['жёлтые', 'bubble-11-zheltye.webp'],
    ['голубые', 'bubble-12-golubye.webp'],
    ['бордовые', 'bubble-13-bordovye.webp'],
    ['бирюзовые', 'bubble-14-biryuzovye.webp'],
    ['белые', 'bubble-15-belye.webp'],
    ['бежевые', 'bubble-16-bezhevye.webp'],
    ['ассорти яркое', 'bubble-17-assorti-yarkoe.webp'],
    ['ассорти макарунс', 'bubble-18-assorti-makaruns.webp']
  ];
  var BUBBLE_BALLS = [
    ['белый', 'ball-01-belyy.webp'],
    ['розовый', 'ball-02-rozovyy.webp'],
    ['розовый фламинго', 'ball-03-flamingo.webp'],
    ['фуше', 'ball-04-fushe.webp'],
    ['красный', 'ball-05-krasnyy.webp'],
    ['бургундия', 'ball-06-burgundiya.webp'],
    ['оранжевый', 'ball-07-oranzhevyy.webp'],
    ['бежевый', 'ball-08-bezhevyy.webp'],
    ['кофе', 'ball-09-kofe.webp'],
    ['жёлтый', 'ball-10-zheltyy.webp'],
    ['лимонный', 'ball-11-limonnyy.webp'],
    ['весенне-зелёный', 'ball-12-vesenne.webp'],
    ['лайм', 'ball-13-laym.webp'],
    ['зелёный', 'ball-14-zelenyy.webp'],
    ['карибский голубой', 'ball-15-karibskiy.webp'],
    ['голубой', 'ball-16-goluboy.webp'],
    ['синий светлый', 'ball-17-siniy-svetlyy.webp'],
    ['тёмно-синий', 'ball-18-temno-siniy.webp'],
    ['лаванда', 'ball-19-lavanda.webp'],
    ['фиолетовый', 'ball-20-fioletovyy.webp'],
    ['чёрный', 'ball-21-chernyy.webp'],
    ['серый', 'ball-22-seryy.webp'],
    ['ассорти', 'ball-23-assorti.webp']
  ];
  function bubbleSwatch(name) {
    var map = {
      'мятный': '#7dcea0', 'розовый': '#f4a4c0', 'белый': '#f4f4f4', 'золотой': '#d4af37', 'золото': '#d4af37',
      'голубой': '#7ec8e3', 'оранжевый': '#f5a142', 'красный': '#e24b4b', 'жёлтый': '#f2d04b', 'желтый': '#f2d04b',
      'серебро': '#c5ccd4', 'зелёный': '#3dae6a', 'зеленый': '#3dae6a', 'малиновый': '#c2185b',
      'фиолетовый': '#8e5bd6', 'синий': '#2f6fed', 'чёрный': '#222', 'черный': '#222'
    };
    return map[String(name || '').toLowerCase()] || '#ddd';
  }
  function inkIsPale(name) {
    var n = String(name || '').toLowerCase();
    return n === 'белый' || n === 'жёлтый' || n === 'желтый' || n === 'золото' || n === 'серебро';
  }
  function inkFilm(name) {
    var films = {
      'жёлтый': ['#fff6b0', '#ffe14a', '#d4a800'],
      'желтый': ['#fff6b0', '#ffe14a', '#d4a800'],
      'зелёный': ['#8dffb8', '#00b85c', '#007a38'],
      'зеленый': ['#8dffb8', '#00b85c', '#007a38'],
      'красный': ['#ff9a9a', '#ef1c24', '#a80012'],
      'серебро': ['#ffffff', '#d7d8dc', '#8c9096'],
      'розовый': ['#ffe0ee', '#f4a4c0', '#d06a90'],
      'голубой': ['#eef9ff', '#7ec8e3', '#3a96b8'],
      'малиновый': ['#ff9ec4', '#d0125c', '#8a0836'],
      'фиолетовый': ['#ddc6ff', '#8e5bd6', '#582c9c'],
      'синий': ['#a8c6ff', '#2f6fed', '#163a96'],
      'оранжевый': ['#ffd7ad', '#f5a142', '#c66a10'],
      'белый': ['#ffffff', '#f7f7f7', '#d2d2d2'],
      'чёрный': ['#6a6a6a', '#2a2a2a', '#0a0a0a'],
      'черный': ['#6a6a6a', '#2a2a2a', '#0a0a0a'],
      'золото': ['#fff3c0', '#e2bc4a', '#a07810']
    };
    var stops = films[String(name || '').toLowerCase()];
    if (!stops) return '';
    return 'linear-gradient(180deg,' + stops[0] + ' 0%,' + stops[1] + ' 46%,' + stops[2] + ' 100%)';
  }
  function bubbleFillTitle(kind) {
    if (kind === 'glass') return 'Цвет шара';
    if (kind === 'foam') return 'Цвет пенопласта';
    if (kind === 'crush' || kind === 'confetti') return 'Цвет конфетти';
    if (kind === 'feathers') return 'Цвет перьев';
    if (kind === 'balls') return 'Цвет шариков';
    return '';
  }
  function bubbleFillWord(kind) {
    if (kind === 'glass' || kind === 'glassconf') return 'цвет шара';
    if (kind === 'foam') return 'пенопласт';
    if (kind === 'crush') return 'дроблёное конфетти';
    if (kind === 'confetti') return 'конфетти';
    if (kind === 'feathers') return 'перья';
    if (kind === 'balls') return 'шарики';
    return '';
  }
  function inkWord(tone) {
    return tone === 'dark' ? 'тёмные' : 'белые';
  }
  function pickNamed(item) {
    var old = document.querySelector('.unit-digit-pop');
    if (old) old.remove();
    var tone = item.inkTone === 'dark' ? 'dark' : 'light';
    var ink = tone === 'dark' ? 'чёрный' : 'белый';
    var text = '';
    var photo = item.photo || item.thumb || '';
    var pop = document.createElement('div');
    pop.className = 'unit-digit-pop';
    function vinylButtons() {
      return BUBBLE_INK.map(function (name) {
        var on = ink === name;
        return '<button type="button" data-ink="' + esc(name) + '"' + (on ? ' class="selected"' : '') + ' aria-label="' + esc(name) + '">' +
          '<i class="bubble-vinyl" style="background:' + inkFilm(name) + '" aria-hidden="true"></i></button>';
      }).join('');
    }
    pop.innerHTML = '<div class="unit-digit-sheet unit-named-sheet" role="dialog" aria-label="Надпись на шаре">' +
      '<p>' + esc(item.title || 'Шар') + '</p>' +
      (photo
        ? '<div class="unit-named-photo"><img src="' + esc(photo) + '" alt=""/><span class="named-letter" hidden></span></div>'
        : '') +
      '<fieldset class="bubble-colors"><legend>Цвет надписи</legend><div class="bubble-vinyl-row">' + vinylButtons() + '</div></fieldset>' +
      '<label>Ваша надпись<input maxlength="60" data-ins="1" placeholder="Ваш текст" value=""/></label>' +
      '<button type="button" class="button button-primary unit-bubble-go" disabled data-ok="1">В набор</button>' +
      '<button type="button" class="unit-digit-cancel" data-x="1">Отмена</button></div>';
    var input = pop.querySelector('[data-ins]');
    var letter = pop.querySelector('.named-letter');
    var go = pop.querySelector('[data-ok]');
    function paintLetter() {
      var t = text.trim();
      if (go) go.disabled = !t || !ink;
      var gloss = inkFilm(ink);
      var pale = inkIsPale(ink);
      var mid = gloss ? gloss.split(',')[2].trim().split(' ')[0] : '';
      if (input) {
        input.style.color = mid || '';
        input.classList.toggle('is-pale', pale);
      }
      if (!letter) return;
      letter.textContent = t;
      letter.hidden = !t;
      letter.className = 'named-letter' + (gloss ? (' is-vinyl' + (pale ? ' is-pale' : '')) : (tone === 'dark' ? ' is-dark' : ' is-light')) + namedSizeClass(t);
      if (gloss) letter.style.setProperty('--ink-gloss', gloss);
    }
    if (input) input.addEventListener('input', function () {
      text = input.value;
      paintLetter();
    });
    pop.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button') : null;
      if (e.target === pop) { pop.remove(); return; }
      if (!t) return;
      if (t.getAttribute('data-x') === '1') { pop.remove(); return; }
      if (t.getAttribute('data-ink')) {
        ink = t.getAttribute('data-ink');
        pop.querySelectorAll('[data-ink]').forEach(function (b) {
          b.classList.toggle('selected', b.getAttribute('data-ink') === ink);
        });
        paintLetter();
        return;
      }
      if (input) text = input.value;
      if (t.getAttribute('data-ok') === '1') {
        if (!text.trim() || !ink) return;
        pop.remove();
        add(Object.assign({}, item, {
          qty: 1,
          inscription: text.trim(),
          ink: ink
        }));
      }
    });
    paintLetter();
    document.body.appendChild(pop);
    if (input) input.focus();
  }

  function pickShape(kind, items) {
    var old = document.querySelector('.unit-digit-pop');
    if (old) old.remove();
    var title = kind === 'heart' ? 'Сердца' : 'Звёзды';
    var prefix = kind === 'heart' ? /^сердце\s+/i : /^звезда\s+/i;
    var list = (items || []).slice();
    var pop = document.createElement('div');
    pop.className = 'unit-digit-pop';
    function colorName(item) {
      return String(item.title || '').trim().replace(prefix, '').trim() || String(item.title || 'Цвет');
    }
    function photoOf(item) {
      var key = item.thumb || item.main_photo || (item.photos && item.photos[0]) || '';
      if (key && typeof key !== 'string') key = key.url || '';
      var thumb = window.vigCatalogThumb ? window.vigCatalogThumb(item) : '';
      if (thumb) {
        key = thumb;
      } else if (window.vigGridPhoto) {
        var grid = window.vigGridPhoto(item);
        if (grid) key = grid;
      }
      return key && window.vigImage ? window.vigImage(key, 320) : (typeof key === 'string' ? key : '');
    }
    var cells = list.map(function (item, index) {
      var src = photoOf(item);
      var name = colorName(item);
      var qty = qtyOf(item.id);
      return '<button type="button" data-shape-i="' + index + '">' +
        (src ? '<img src="' + esc(src) + '" alt=""/>' : '<i></i>') +
        '<span>' + esc(name) + (qty ? '<small>в наборе ' + qty + '</small>' : '') + '</span></button>';
    }).join('');
    pop.innerHTML = '<div class="unit-digit-sheet unit-shape-sheet" role="dialog" aria-label="Выбор цвета">' +
      '<p>' + esc(title) + '</p>' +
      '<div class="unit-shape-grid">' + cells + '</div>' +
      '<button type="button" class="unit-digit-cancel" data-x="1">Закрыть</button></div>';
    pop.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button') : null;
      if (e.target === pop || (t && t.getAttribute('data-x') === '1')) { pop.remove(); return; }
      if (!t || t.getAttribute('data-shape-i') == null) return;
      var item = list[Number(t.getAttribute('data-shape-i'))];
      if (!item) return;
      var src = photoOf(item);
      pop.remove();
      add({
        id: item.id,
        slug: item.slug || item.id,
        title: item.title || title,
        sku: item.sku || item.article || '',
        price: Number(item.price) || 0,
        qty: 1,
        thumb: src
      });
    });
    document.body.appendChild(pop);
  }

  function pickBubble(item) {
    var old = document.querySelector('.unit-digit-pop');
    if (old) old.remove();
    var kind = item.fillKind || '';
    var names = [];
    var ink = '';
    var fill = '';
    var confetti = '';
    var text = '';
    var pop = document.createElement('div');
    pop.className = 'unit-digit-pop';
    function dots(list, selected, attr) {
      return list.map(function (name) {
        var on = selected === name;
        var sw = name === 'ассорти'
          ? '<i class="bubble-swatch is-mix" aria-hidden="true"></i>'
          : '<i class="bubble-swatch" style="background:' + bubbleSwatch(name) + '" aria-hidden="true"></i>';
        return '<button type="button" data-' + attr + '="' + esc(name) + '"' + (on ? ' class="selected"' : '') + ' aria-label="' + esc(name) + '">' + sw + '</button>';
      }).join('');
    }
    function photoGrid(pairs, folder, selectedName, attr) {
      var ver = folder === 'glass-bubbles' ? '20261013glass' : '20261013crush';
      return '<div class="bubble-feather-grid">' + pairs.map(function (pair) {
        var name = pair[0];
        var on = selectedName === name;
        var src = folder
          ? ('images/balloons/' + folder + '/' + pair[1] + '?v=' + ver)
          : pair[1];
        return '<button type="button" data-' + attr + '="' + esc(name) + '"' + (on ? ' class="selected"' : '') + ' aria-label="' + esc(name) + '">' +
          '<img src="' + src + '" alt="" loading="lazy" decoding="async"/>' +
          '<span>' + esc(name) + '</span></button>';
      }).join('') + '</div>';
    }
    function draw(focusIns) {
      var sheet = pop.querySelector('.unit-bubble-sheet');
      var keep = sheet ? sheet.scrollTop : 0;
      var pageY = window.scrollY || window.pageYOffset || 0;
      var fillTitle = bubbleFillTitle(kind);
      var glassConf = kind === 'glassconf';
      var missing = !text.trim() ? 'Напишите надпись' : (!ink ? 'Выберите цвет надписи' : (glassConf ? (!fill ? 'Цвет шара' : (!confetti ? 'Цвет конфетти' : '')) : (kind && !fill ? fillTitle : '')));
      var gloss = ink ? inkFilm(ink) : '';
      var pale = inkIsPale(ink);
      var mid = gloss ? gloss.split(',')[2].trim().split(' ')[0] : '';
      var inkStyle = mid ? ' style="color:' + mid + '"' : '';
      var glossStyle = gloss ? ' style="--ink-gloss:' + gloss + '"' : '';
      var shown = text.trim() || 'С Днём рождения!';
      var fillPhotos = kind === 'glass' ? BUBBLE_GLASS : kind === 'feathers' ? BUBBLE_FEATHERS : kind === 'balls' ? BUBBLE_BALLS : kind === 'foam' ? BUBBLE_FOAM : kind === 'crush' ? BUBBLE_CRUSH : kind === 'confetti' ? BUBBLE_CONFETTI : null;
      var fillFolder = kind === 'glass' ? 'glass-bubbles' : kind === 'feathers' ? 'feather-bubbles' : kind === 'balls' ? 'ball-bubbles' : kind === 'foam' ? 'foam-bubbles' : kind === 'crush' ? 'crush-bubbles' : 'confetti-bubbles';
      var fillHtml = '';
      if (glassConf) {
        var balloonFile = 'glass-05-rozovyy-svetlyy.webp';
        BUBBLE_GLASS.forEach(function (pair) { if (pair[0] === fill) balloonFile = pair[1]; });
        var confGrid = '<div class="bubble-feather-grid">' + BUBBLE_CONFETTI.map(function (pair) {
          var name = pair[0];
          var on = confetti === name;
          return '<button type="button" data-confetti="' + esc(name) + '"' + (on ? ' class="selected"' : '') + ' aria-label="' + esc(name) + '">' +
            '<span class="glass-confetti-stack">' +
            '<img src="images/balloons/glass-bubbles/' + balloonFile + '?v=20261013glass" alt="" decoding="async"/>' +
            '<img src="images/balloons/glass-confetti/' + pair[1] + '?v=20261013gconf5" alt="" decoding="async"/>' +
            '</span><span>' + esc(name) + '</span></button>';
        }).join('') + '</div>';
        fillPhotos = BUBBLE_GLASS;
        fillHtml = '<fieldset class="bubble-colors"><legend>Цвет шара</legend>' + photoGrid(BUBBLE_GLASS, 'glass-bubbles', fill, 'fill') + '</fieldset>' +
          '<fieldset class="bubble-colors"><legend>Цвет конфетти</legend>' + confGrid + '</fieldset>';
      } else {
        fillHtml = fillPhotos
          ? '<fieldset class="bubble-colors"><legend>' + esc(fillTitle) + '</legend>' + photoGrid(fillPhotos, fillFolder, fill, 'fill') + '</fieldset>'
          : (fillTitle ? '<fieldset class="bubble-colors"><legend>' + esc(fillTitle) + '</legend><div class="bubble-color-row">' + dots(names, fill, 'fill') + '</div></fieldset>' : '');
      }
      pop.innerHTML = '<div class="unit-digit-sheet unit-bubble-sheet' + (fillPhotos ? ' has-feathers' : '') + '" role="dialog" aria-label="Надпись на шаре">' +
        '<p>' + esc(item.title || 'Шар') + '</p>' +
        fillHtml +
        '<fieldset class="bubble-colors"><legend>Цвет надписи</legend><div class="bubble-vinyl-row">' + BUBBLE_INK.map(function (name) {
          var on = ink === name;
          return '<button type="button" data-ink="' + esc(name) + '"' + (on ? ' class="selected"' : '') + ' aria-label="' + esc(name) + '">' +
            '<i class="bubble-vinyl" style="background:' + inkFilm(name) + '" aria-hidden="true"></i></button>';
        }).join('') + '</div></fieldset>' +
        '<span class="bubble-ink-preview' + (text.trim() ? '' : ' is-empty') + (gloss ? ' is-vinyl' : '') + (pale ? ' is-pale' : '') + '"' + glossStyle + '>' + esc(shown) + '</span>' +
        '<label>Надпись<input maxlength="60" data-ins="1" placeholder="С Днём рождения!" value="' + esc(text) + '"' + (pale ? ' class="is-pale"' : '') + inkStyle + '/></label>' +
        '<button type="button" class="button button-primary unit-bubble-go"' + (missing ? ' disabled' : '') + ' data-ok="1">В набор</button>' +
        '<button type="button" class="unit-digit-cancel" data-x="1">Отмена</button></div>';
      var input = pop.querySelector('[data-ins]');
      if (input) input.addEventListener('input', function () {
        text = input.value;
        var prev = pop.querySelector('.bubble-ink-preview');
        if (prev) {
          prev.textContent = text.trim() || 'С Днём рождения!';
          prev.classList.toggle('is-empty', !text.trim());
        }
        var go = pop.querySelector('[data-ok]');
        if (go) go.disabled = !text.trim() || !ink || (glassConf ? (!fill || !confetti) : !!(kind && !fill));
      });
      if (focusIns && input) {
        input.focus();
        var pos = input.value.length;
        try { input.setSelectionRange(pos, pos); } catch (e2) {}
      }
      var next = pop.querySelector('.unit-bubble-sheet');
      if (!focusIns && next) next.scrollTop = keep;
      if (!focusIns) {
        window.scrollTo(0, pageY);
        requestAnimationFrame(function () {
          window.scrollTo(0, pageY);
          if (next) next.scrollTop = keep;
        });
      }
    }
    pop.addEventListener('mousedown', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button') : null;
      if (t && (t.getAttribute('data-ink') || t.getAttribute('data-fill') || t.getAttribute('data-confetti'))) e.preventDefault();
    });
    pop.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button') : null;
      if (e.target === pop) { pop.remove(); return; }
      if (!t) return;
      if (t.getAttribute('data-x') === '1') { pop.remove(); return; }
      var live = pop.querySelector('[data-ins]');
      if (live) text = live.value;
      if (t.getAttribute('data-ink')) { ink = t.getAttribute('data-ink'); draw(false); return; }
      if (t.getAttribute('data-fill')) { fill = t.getAttribute('data-fill'); draw(false); return; }
      if (t.getAttribute('data-confetti')) { confetti = t.getAttribute('data-confetti'); draw(false); return; }
      if (t.getAttribute('data-ok') === '1') {
        if (!text.trim() || !ink || (kind === 'glassconf' ? (!fill || !confetti) : (kind && !fill))) return;
        pop.remove();
        add(Object.assign({}, item, {
          qty: 1,
          inscription: text.trim(),
          ink: ink,
          fill: fill,
          fillLabel: bubbleFillWord(kind),
          confetti: kind === 'glassconf' ? confetti : ''
        }));
      }
    });
    draw(true);
    document.body.appendChild(pop);
  }

  function pickDigits(item) {
    var old = document.querySelector('.unit-digit-pop');
    if (old) old.remove();
    var first = '';
    var pop = document.createElement('div');
    pop.className = 'unit-digit-pop';
    function pad(selected) {
      var html = '';
      for (var n = 0; n <= 9; n++) {
        html += '<button type="button" data-n="' + n + '"' + (String(selected) === String(n) ? ' class="is-on"' : '') + '>' + n + '</button>';
      }
      return html;
    }
    function drawFirst() {
      pop.innerHTML = '<div class="unit-digit-sheet" role="dialog" aria-label="Какая цифра">' +
        '<p>Какая цифра нужна?</p><div class="unit-digit-pad">' + pad(first) + '</div>' +
        '<button type="button" class="unit-digit-cancel" data-x="1">Отмена</button></div>';
    }
    function drawSecond() {
      pop.innerHTML = '<div class="unit-digit-sheet" role="dialog" aria-label="Вторая цифра">' +
        '<p>Цифра ' + esc(first) + '. Добавить вторую?</p>' +
        '<div class="unit-digit-actions">' +
        '<button type="button" data-one="1">Оставить одну</button>' +
        '<button type="button" data-two="1">Вторую <small>+900 ₽</small></button></div>' +
        '<button type="button" class="unit-digit-cancel" data-x="1">Отмена</button></div>';
    }
    function drawSecondPad() {
      pop.innerHTML = '<div class="unit-digit-sheet" role="dialog" aria-label="Вторая цифра">' +
        '<p>Вторая цифра <small>+900 ₽</small></p><div class="unit-digit-pad">' + pad('') + '</div>' +
        '<button type="button" class="unit-digit-cancel" data-back="1">Назад</button></div>';
    }
    pop.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button') : null;
      if (e.target === pop) { pop.remove(); return; }
      if (!t) return;
      if (t.getAttribute('data-x') === '1') { pop.remove(); return; }
      if (t.getAttribute('data-one') === '1') {
        pop.remove();
        add(Object.assign({}, item, { digit: first, digit2: '' }));
        return;
      }
      if (t.getAttribute('data-two') === '1') { drawSecondPad(); return; }
      if (t.getAttribute('data-back') === '1') { drawSecond(); return; }
      if (t.getAttribute('data-n') != null && !first) {
        first = t.getAttribute('data-n');
        drawSecond();
        return;
      }
      if (t.getAttribute('data-n') != null && first) {
        var second = t.getAttribute('data-n');
        pop.remove();
        add(Object.assign({}, item, { digit: first, digit2: second }));
      }
    });
    drawFirst();
    document.body.appendChild(pop);
  }

  document.addEventListener('click', function (e) {
    var dec = e.target && e.target.closest ? e.target.closest('[data-unit-dec]') : null;
    if (!dec) return;
    e.preventDefault();
    e.stopPropagation();
    change(dec.getAttribute('data-id'), -1);
  });
  window.vigUnitList = { add: add, change: change, pickDigits: pickDigits, pickBubble: pickBubble, pickNamed: pickNamed, pickShape: pickShape, mount: function () { paintBar(); paintSteps(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { paintBar(); paintSteps(); loadDelivery(); });
  else { paintBar(); paintSteps(); loadDelivery(); }
})();
