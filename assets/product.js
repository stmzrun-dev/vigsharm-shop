/* VigSharm product page: gallery, configurator, order flow — port of original behaviour */
(function () {
  'use strict';

  var PHONE = '79284440142', PHONE_LABEL = '+7 928 444-01-42';
  var MAX_URL = 'https://max.ru/u/f9LHodD0cOJwY09H6Zj63nYK_X8tPZGb3CODIvTT7FWkRzrgbh5F582AiB8';
  var TG_URL = 'https://t.me/Olgamzz';
  var WA_ICON = '<img src="icons/brand-whatsapp.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var TG_ICON = '<img src="icons/brand-telegram.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var MAX_ICON = '<img src="icons/brand-max.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var PHONE_ICON = '<img src="icons/phone-smartphone.webp?v=1" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function reachOrder(name) {
    try {
      if (typeof window.ym !== 'function') return;
      window.ym(113074033, 'reachGoal', name, {
        product: (p && (p.slug || p.sku)) || slug || '',
        sum: total()
      });
    } catch (e) {}
  }
  function reachMsg(kind) {
    var map = { wa: 'order_whatsapp', tg: 'order_telegram', max: 'order_max', call: 'order_call' };
    if (map[kind]) reachOrder(map[kind]);
  }
  function privacyNoteHtml() {
    return '<p class="modal-note order-privacy">Имя и телефон — только чтобы подтвердить заказ. <a href="privacy.html">Как храним</a></p>';
  }
  function compIconKey(label) {
    var t = String(label || '').toLowerCase();
    if (/гендерн/.test(t) && /шар/.test(t)) return 'gender';
    if (/кристалл/.test(t)) return 'crystal';
    if (/мишк/.test(t) && /роз/.test(t)) return 'rosebear';
    if ((/плюшев/.test(t) || /мягк/.test(t)) && /мишк|игруш/.test(t)) return 'teddy';
    if (/мишк/.test(t) && !/фольг/.test(t) && !/фигур/.test(t)) return 'teddy';
    if (/купюр|деньг|банкнот/.test(t)) return 'money';
    // Raffaello и шоколад — свои иконки. Конфеты и сладости остаются при конфете.
    // «конфетти» и шары/фигуры с конфетами остаются при своих иконках.
    if (/raffaello|рафф?аэл/.test(t) && !/шар|бабл|bubble|фигур/.test(t)) return 'raffaello';
    if (/шоколад/.test(t) && !/шар|бабл|bubble|фигур/.test(t)) return 'chocolate';
    if (/конфет(?!т)|сладост/.test(t) && !/шар|бабл|bubble|фигур/.test(t)) return 'candy';
    if (/шляпн|упаковк/.test(t)) return 'hatbox';
    // Тассел раньше ленты: «лента тассел» — кисточка, не бант
    if (/тассел|tassel/.test(t) && !/бабл|bubble|стеклян/.test(t)) return 'tassel';
    // «шары с бантиками» — это шары, не отдельный бант
    if (/лент|бант|атлас/.test(t) && !/шар|бабл|bubble|стеклянн|латекс|гелиев|тассел|tassel/.test(t)) return 'ribbon';
    if (/дабл|double[\s-]?stuff/.test(t)) return 'double';
    if (/хром|chrome|зеркал/.test(t)) return 'chrome';
    // Баблс = стеклянный шар: внутренний шар + прозрачная оболочка
    if (/бабл|bubble|стеклянн|прозрачн|glass/.test(t)) return 'bubble';
    if (/конфетт/.test(t)) return 'confetti';
    if (/ходяч/.test(t)) return 'walker';
    if (/агат|agate|развод/.test(t)) return 'agate';
    if (/brush|браш|кист|мазк/.test(t)) return 'brush';
    if (/круг|circle/.test(t)) return 'circle';
    if (/зв[её]зд/.test(t)) return 'star';
    if (/серд[её]?ц|heart/.test(t)) return 'heart';
    if (/цифр/.test(t)) return 'digit';
    if (/коробк|сюрприз|box/.test(t)) return 'box';
    // Кубики с шариками — до «шарик»→mini
    if (/кубик/.test(t)) return 'cubes';
    if (/арк/.test(t)) return 'arch';
    if (/фотозон|мольберт|каркас/.test(t)) return 'photozone';
    // Скрутка / «фигура из шаров» ≠ фольгированная фигура (\w не берёт кириллицу)
    if (/скрутк|фигур.*из\s*шар/.test(t)) return 'twist';
    if (/фигур|персонаж|зайц|единорог|бабоч/.test(t)) return 'figure';
    if (/напольн|стойк/.test(t)) return 'floor';
    if (/ромаш|лили|тюльпан|цветк|цветы|цветов/.test(t)) return 'tulip';
    if (/гипсофил/.test(t) && !/шар|букет/.test(t)) return 'gypsophila';
    if (/букет/.test(t)) return 'bouquet';
    if (/парящ/.test(t)) return 'float';
    if (/светящ|светодиод|\bled\b/.test(t)) return 'led';
    if (/именн/.test(t)) return 'name';
    if (/печат|принтов|рисун/.test(t)) return 'print';
    if (/надпис/.test(t)) return 'name';
    // Маленькие / мини-шары — до общего «латекс|шар»
    if (/маленьк|мини[\s-]?шар|шарик/.test(t)) return 'mini';
    // «мыльные розы» → иконка роз. «мишка из роз» уже ушёл в rosebear выше.
    // «роз» стоит после «прозрачн»: иначе «прозрачный шар» ловил бы розы.
    if (/мыльн|роз/.test(t)) return 'rose';
    if (/латекс|гелиев|шар/.test(t)) return 'latex';
    return '';
  }
  function isTeddyBouquet() {
    if (!p) return false;
    return p.category === 'Букет с мишками'
      || (p.tags || []).indexOf('Букет с мишками') >= 0;
  }
  function isFlowerBouquet() {
    if (!p) return false;
    var opts = p.client_options || {};
    return opts.bouquet_type === 'flowers'
      || p.category === 'Цветы из шаров'
      || (p.tags || []).indexOf('Цветы из шаров') >= 0;
  }
  function compIcon(label, i) {
    var key = compIconKey(label);
    // «Цветы»: лилии и прочие «шары» в составе — цветок. Сердце, цифра, коробка остаются своими.
    if (isGenderProduct()) key = 'gender';
    if (isFlowerBouquet() && (!key || key === 'latex')) key = 'tulip';
    if (isTeddyBouquet() && (key === 'figure' || !key) && !/фольг/.test(String(label || ''))) key = 'teddy';
    if (!key) key = 'latex';
    var v = (key === 'digit')
      ? '20261217-digit-p'
      : ((key === 'chrome')
      ? '20261217-chrome-p'
      : ((key === 'latex')
      ? '20261217-latex-p'
      : ((key === 'twist')
      ? '20261217-twist-p'
      : ((key === 'figure')
      ? '20261217-foilfig16p'
      : ((key === 'gender') ? '20261217-gender5p' : (key === 'crystal' ? '20261217-crystal2p' : (key === 'float' ? '20261217-float4p' : ((key === 'led') ? '20261228-led2' : ((key === 'butterfly') ? '20261217-btf-p' : (key === 'teddy' ? '20261217-teddy-p' : ((key === 'tulip') ? '20261217-tulip3p' : ((key === 'bouquet') ? '20261217-bqt-p' : ((key === 'rose') ? '20261217-rose2p' : ((key === 'rosebear') ? '20261217-heart2p' : ((key === 'hatbox') ? '20261217-hat3p' : ((key === 'ribbon') ? '20261217-ribbon-p' : (key === 'arch' ? '20261217-arch-p' : (key === 'walker' ? '20261217-walker2p' : (key === 'confetti' ? '20261217-conf2p' : (key === 'bubble' ? '20261217-bubble5p' : (key === 'agate' ? '20261217-agate-p' : (key === 'brush' ? '20261217-brush-p' : (key === 'double' ? '20261217-double13p' : (key === 'box' ? '20261217-box2p' : (key === 'cubes' ? '20261217-cubes2p' : (key === 'tassel' ? '20261217-tassel2p' : (key === 'photozone' ? '20261217-pz4p' : (key === 'floor' ? '20261217-floor2p' : (key === 'name' ? '20261217-name3p' : (key === 'print' ? '20261217-print6p' : (key === 'mini' ? '20261217-mini-p' : (key === 'circle' ? '20261217-circle3p' : (key === 'star' ? '20261217-star2p'       : (key === 'heart' ? '20261217-heart2p' : '18'))))))))))))))))))))))))))))))))));
    if (key === 'money') v = '20261228-money2';
    if (key === 'candy') v = '20261230-candy2';
    if (key === 'gypsophila') v = '20261231-gyp2';
    if (key === 'raffaello') v = '20261231-raf1';
    if (key === 'chocolate') v = '20261231-choc1';
    return '<img class="comp-ico" src="icons/comp-' + key + '.webp?v=' + v + '" alt="" width="32" height="32"/>';
  }
  /* Hide «Состав» when one line adds nothing beyond the photo/title. */
  function normCompText(s) {
    return String(s || '').toLowerCase()
      .replace(/[;.,!?«»""„"']+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function isGenericCompositionLabel(label) {
    var t = normCompText(label);
    if (!t) return true;
    if (/\d/.test(t)) return false;
    if (/цифр|хром|конфетт|надпис|лент|бант|грузик|\bсм\b|бабл|bubble|агат|браш|ходяч|парящ|светящ|двойн|дабл|мини|маленьк|больш|стеклян|гелиев|латекс|фольг/.test(t)) return false;
    if (p && p.category) {
      var cat = normCompText(p.category);
      if (cat && (t === cat || t.indexOf(cat) === 0 || cat.indexOf(t) === 0)) return true;
    }
    return /^(фигур[аы](\s+из\s+шаров)?|букет(ы)?(\s+из\s+шаров)?|цвет(ы|ок|ов)(\s+из\s+шаров)?|(плюшев(ый|ая)\s+)?мишк[аи](\s+из\s+шаров)?|букет\s+с\s+мишк\w*|арк[аи]|коробк[аи]?([\s-]*сюрприз)?|сюрприз|шар[\s-]*сюрприз|фотозон[аы]?|гендер[\s-]?пати|композици[яи]|оформлени[ея])$/i.test(t);
  }
  function compositionDuplicatesTitle(label) {
    var t = normCompText(label);
    var title = normCompText(p && p.title);
    return !!(t && title && t === title);
  }
  function compositionWorthShowing(items) {
    if (!items || !items.length) return false;
    if (items.length >= 2) return true;
    if (isGenericCompositionLabel(items[0])) return false;
    if (compositionDuplicatesTitle(items[0])) return false;
    return true;
  }

  var root = document.getElementById('product-root');
  var slug = new URLSearchParams(window.location.search).get('slug') || '';
  if (slug === 'imennoj-elochnyj-shar') {
    location.replace('bauble-named-lite.html');
    return;
  }
  if (slug === 'elochnyj-shar-s-foto') {
    location.replace('bauble-photo-lite.html');
    return;
  }
  if (slug === 'elochnyj-shar-s-peryami') {
    location.replace('bauble-feather-lite.html');
    return;
  }

  // state
  var p = null, allProducts = [];
  var imgIdx = 0;
  var digit = '', digit2 = '', digitDelta = 0;
  var inscription = '', surnameMain = '', surnameHeart = '', orderDate = '', orderTime = '';
  var bubbleInk = '';
  var bubbleFill = '';
  var bubbleConfetti = '';
  var surpriseColor = '';
  var surpriseBill = 0;
  var surpriseCustom = false;
  var surpriseMix = {};
  var surpriseBillNeed = 10;
  var genderFill = '';
  var henReveal = '';
  var henInsidePreloaded = false;
  var fulfillment = '', address = '', qty = 1;
  var customerPhone = '', customerName = '', orderNote = '', honeypot = '';
  var orderSending = false;
  var pickHints = false;
  var draftRestored = false, draftReady = false;
  var shareState = '', copyState = '';
  var todayMin = '';
  var photoLightbox = false;
  var photoLightboxOpenedAt = 0;
  var suppressGalleryOpenUntil = 0;
  var datePickerOpen = false;
  var timePickerOpen = false;
  var calView = { y: 0, m: 0 };
  var dateDocBound = false;
  var MONTHS_RU = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  var WEEK_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  /** Mobile hybrid 5+6: stories until required picks done, then compact summary. */
  var flowEditTarget = '';
  var flowMedia = null;
  var deltaAck = false;
  var digitEditOpen = false;
  var insEditOpen = false;
  var fulEditOpen = false;
  var whenEditOpen = false;
  var contactEditOpen = false;
  var stepUnlockTimer = null;
  var softScrollTimer = null;

  (function () {
    var d = new Date();
    todayMin = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  })();

  function canonicalSlug() {
    if (!p) return slug;
    return String(p.slug || p.id || slug || '');
  }
  function pageTitle() {
    var t = String((p && p.title) || '').trim();
    var seo = String((p && p.seo_title) || '').trim();
    if (seo && t && seo.indexOf(t) >= 0) return seo;
    if (t) return t + ' — заказать шары в Армавире | VigSharm';
    return seo || 'Композиция из шаров — VigSharm';
  }
  function syncCanonicalUrl() {
    var next = canonicalSlug();
    if (!next || !window.history || !window.history.replaceState) return;
    var cur = new URLSearchParams(window.location.search).get('slug') || '';
    if (cur === next) return;
    try {
      var u = new URL(window.location.href);
      u.searchParams.set('slug', next);
      window.history.replaceState({}, '', u.pathname + u.search + u.hash);
      slug = next;
    } catch (e) { /* ignore */ }
  }

  function isUnit() { return p && (p.category === 'Шары поштучно' || (p.tags || []).indexOf('Шары поштучно') >= 0); }
  function isDigitUnit() {
    if (!isUnit() || !p) return false;
    var opts = p.client_options || {};
    return opts.unit_type === 'digit' || p.category === 'Фольгированные цифры' || (p.tags || []).indexOf('Фольгированные цифры') >= 0;
  }
  /** Праздничная / «Цифра …»: число уже на фото, в набор идёт одна штука. */
  function isPrintedDigit() {
    if (!isDigitUnit()) return false;
    var opts = p.client_options || {};
    return !!String(opts.unit_holiday || '').trim() || /^цифра\s/i.test(String(p.title || '').trim());
  }
  function isArchProduct() {
    if (!p) return false;
    var tags = p.tags || [];
    return p.category === 'Арка из шаров' || tags.indexOf('Арка из шаров') >= 0;
  }
  function isPerMeter() {
    return !!(p && (isArchProduct() || (p.tags || []).indexOf('Цена за метр') >= 0));
  }
  function allowsPickup() { return !isArchProduct(); }
  function isBubbleUnit() {
    if (!p) return false;
    var opts = p.client_options || {};
    var tags = p.tags || [];
    return opts.unit_type === 'bubble' || p.category === 'Шары Bubble' || tags.indexOf('Шары Bubble') >= 0;
  }
  function isLedUnit() {
    if (!p) return false;
    var opts = p.client_options || {};
    var tags = p.tags || [];
    return opts.unit_type === 'led' || p.category === 'Светящиеся шары' || tags.indexOf('Светящиеся шары') >= 0;
  }
  function ledFlightNoteHtml() {
    if (!isLedUnit()) return '';
    return '<p class="product-hang-note" role="note">Летает в среднем 8–12 часов.</p>';
  }
  function isNamedUnit() {
    if (!p) return false;
    var opts = p.client_options || {};
    var tags = p.tags || [];
    return opts.unit_type === 'named' || p.category === 'Именные шары' || tags.indexOf('Именные шары') >= 0;
  }
  function namedInkTone() {
    return (p && p.client_options && p.client_options.letter_ink) === 'dark' ? 'dark' : 'light';
  }
  function namedInkWord() {
    return namedInkTone() === 'dark' ? 'тёмные' : 'белые';
  }
  function namedSizeClass(text) {
    var n = String(text || '').trim().length;
    if (n > 36) return ' is-long';
    if (n > 18) return ' is-mid';
    return '';
  }
  function namedOverlayHtml() {
    if (!isNamedUnit()) return '';
    var t = String(inscription || '').trim();
    var gloss = bubbleInk ? inkFilm(bubbleInk) : '';
    var tone = gloss
      ? ('is-vinyl' + (inkIsPale(bubbleInk) ? ' is-pale' : ''))
      : (namedInkTone() === 'dark' ? 'is-dark' : 'is-light');
    return '<span class="named-letter ' + tone + namedSizeClass(t) + '"' +
      (gloss ? ' style="--ink-gloss:' + gloss + '"' : '') +
      (t ? '' : ' hidden') + '>' + esc(t) + '</span>';
  }
  function bubbleFillKind() {
    var t = [p && p.title, p && p.short_description, p && p.composition].join(' ')
      .toLowerCase().replace(/ё/g, 'е');
    if (/стеклян/.test(t) && /конфетти/.test(t)) return 'glassconf';
    if (/стеклян/.test(t)) return 'glass';
    if (/пенопласт|крупин/.test(t)) return 'foam';
    if (/дроблен/.test(t)) return 'crush';
    if (/конфетти/.test(t)) return 'confetti';
    if (/перь/.test(t)) return 'feathers';
    if (/шарик/.test(t)) return 'balls';
    return '';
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
  function bubbleSwatchColor(name) {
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
  function bubbleInkPreviewHtml() {
    var shown = String(inscription || '').trim();
    var gloss = bubbleInk ? inkFilm(bubbleInk) : '';
    var pale = inkIsPale(bubbleInk);
    return '<span class="bubble-ink-preview' + (shown ? '' : ' is-empty') + (gloss ? ' is-vinyl' : '') + (pale ? ' is-pale' : '') + '"' +
      (gloss ? ' style="--ink-gloss:' + gloss + '"' : '') + '>' + esc(shown || 'С Днём рождения!') + '</span>';
  }
  function bubbleInkInputAttr() {
    var gloss = bubbleInk ? inkFilm(bubbleInk) : '';
    var mid = gloss ? gloss.split(',')[2].trim().split(' ')[0] : '';
    return (inkIsPale(bubbleInk) ? ' class="is-pale"' : '') + (mid ? ' style="color:' + mid + '"' : '');
  }
  function bubblePhotoGrid(title, pairs, folder, selected, act) {
    return '<fieldset class="bubble-colors"><legend>' + esc(title) + (selected ? ' · ' + esc(selected) : '') + '</legend><div class="bubble-feather-grid">' +
      pairs.map(function (pair) {
        var name = pair[0];
        var on = selected === name;
        var ver = folder === 'glass-bubbles' ? '20261013glass' : '20261013crush';
        var src = folder ? ('images/balloons/' + folder + '/' + pair[1] + '?v=' + ver) : pair[1];
        return '<button type="button" class="' + (on ? 'selected' : '') + '" data-act="' + act + '" data-v="' + esc(name) + '" aria-label="' + esc(name) + '" aria-pressed="' + on + '">' +
          '<img src="' + src + '" alt="" loading="lazy" decoding="async"/>' +
          '<span>' + esc(name) + '</span></button>';
      }).join('') + '</div></fieldset>';
  }
  function bubbleVinylRow(title, names, selected, act) {
    var legend = title + ' · ' + (selected || 'выберите');
    return '<fieldset class="bubble-colors"><legend>' + esc(legend) + '</legend><div class="bubble-vinyl-row">' +
      names.map(function (name) {
        var on = selected === name;
        return '<button type="button" class="' + (on ? 'selected' : '') + '" data-act="' + act + '" data-v="' + esc(name) + '" aria-label="' + esc(name) + '" aria-pressed="' + on + '">' +
          '<i class="bubble-vinyl" style="background:' + inkFilm(name) + '" aria-hidden="true"></i></button>';
      }).join('') + '</div></fieldset>';
  }
  function bubbleColorRow(title, names, selected, act) {
    var legend = title + ' · ' + (selected || 'выберите');
    return '<fieldset class="bubble-colors"><legend>' + esc(legend) + '</legend><div class="bubble-color-row">' +
      names.map(function (name) {
        var on = selected === name;
        var mix = name === 'ассорти';
        var sw = mix
          ? '<i class="bubble-swatch is-mix" aria-hidden="true"></i>'
          : '<i class="bubble-swatch" style="background:' + bubbleSwatchColor(name) + '" aria-hidden="true"></i>';
        return '<button type="button" class="' + (on ? 'selected' : '') + '" data-act="' + act + '" data-v="' + esc(name) + '" aria-label="' + esc(name) + '" aria-pressed="' + on + '">' +
          sw + '</button>';
      }).join('') + '</div></fieldset>';
  }
  function bubbleOptionsHtml() {
    if (!isBubbleUnit()) return '';
    var kind = bubbleFillKind();
    var fillTitle = kind === 'glass' || kind === 'glassconf' ? 'Цвет шара' : kind === 'foam' ? 'Цвет пенопласта' : kind === 'crush' || kind === 'confetti' ? 'Цвет конфетти' : kind === 'feathers' ? 'Цвет перьев' : kind === 'balls' ? 'Цвет шариков' : '';
    function glassConfettiGrid() {
      var balloon = 'glass-05-rozovyy-svetlyy.webp';
      BUBBLE_GLASS.forEach(function (pair) { if (pair[0] === bubbleFill) balloon = pair[1]; });
      return '<fieldset class="bubble-colors"><legend>Цвет конфетти' + (bubbleConfetti ? ' · ' + esc(bubbleConfetti) : '') + '</legend><div class="bubble-feather-grid">' +
        BUBBLE_CONFETTI.map(function (pair) {
          var name = pair[0];
          var on = bubbleConfetti === name;
          return '<button type="button" class="' + (on ? 'selected' : '') + '" data-act="bubble-confetti" data-v="' + esc(name) + '" aria-label="' + esc(name) + '" aria-pressed="' + on + '">' +
            '<span class="glass-confetti-stack">' +
            '<img src="images/balloons/glass-bubbles/' + balloon + '?v=20261013glass" alt="" decoding="async"/>' +
            '<img src="images/balloons/glass-confetti/' + pair[1] + '?v=20261013gconf5" alt="" decoding="async"/>' +
            '</span><span>' + esc(name) + '</span></button>';
        }).join('') + '</div></fieldset>';
    }
    var fillBlock = kind === 'glassconf'
      ? bubblePhotoGrid('Цвет шара', BUBBLE_GLASS, 'glass-bubbles', bubbleFill, 'bubble-fill') + glassConfettiGrid()
      : kind === 'glass'
      ? bubblePhotoGrid('Цвет шара', BUBBLE_GLASS, 'glass-bubbles', bubbleFill, 'bubble-fill')
      : kind === 'feathers'
      ? bubblePhotoGrid('Цвет перьев', BUBBLE_FEATHERS, 'feather-bubbles', bubbleFill, 'bubble-fill')
      : kind === 'balls'
        ? bubblePhotoGrid('Цвет шариков', BUBBLE_BALLS, 'ball-bubbles', bubbleFill, 'bubble-fill')
        : kind === 'foam'
          ? bubblePhotoGrid('Цвет пенопласта', BUBBLE_FOAM, 'foam-bubbles', bubbleFill, 'bubble-fill')
          : kind === 'crush'
            ? bubblePhotoGrid('Цвет конфетти', BUBBLE_CRUSH, 'crush-bubbles', bubbleFill, 'bubble-fill')
            : kind === 'confetti'
              ? bubblePhotoGrid('Цвет конфетти', BUBBLE_CONFETTI, 'confetti-bubbles', bubbleFill, 'bubble-fill')
              : '';
    return '<div class="bubble-options">' +
      fillBlock +
      bubbleVinylRow('Цвет надписи', BUBBLE_INK, bubbleInk, 'bubble-ink') +
      '</div>';
  }
  var SURPRISE_COLORS = ['розовый', 'золотой', 'красный', 'синий', 'белый', 'чёрный', 'фиолетовый', 'голубой'];
  var SURPRISE_BILLS = [100, 200, 500, 1000, 2000, 5000];
  var SURPRISE_MIX_BILLS = [100, 200, 500, 1000, 2000, 5000];
  var SURPRISE_BILL_MIN = 5;
  var SURPRISE_MIX_TOTAL = 10;
  function isSurpriseProduct() {
    if (!p) return false;
    if (p.is_surprise) return true;
    var tags = p.tags || [];
    return p.scene === 'surprise' || p.category === 'Шар-сюрприз' || tags.indexOf('Шар-сюрприз') >= 0;
  }
  function surpriseGiftOn() {
    if (!isSurpriseProduct()) return false;
    if (p.surprise_gift === true || p.surprise_gift === 1 || p.surprise_gift === '1') return true;
    var opts = p.client_options || {};
    return opts.surprise_gift === true || opts.surprise_gift === 1 || opts.surprise_gift === '1';
  }
  function surpriseGiftNoteHtml() {
    if (!surpriseGiftOn()) return '';
    return '<p class="product-hang-note" role="note">Если нужно что-то поменять в композиции — укажите это в комментарии к заказу. Например, цвет лент или сладости.</p>';
  }
  function surpriseNeedsOptions() {
    if (!isSurpriseProduct()) return false;
    /* Подарок в коробке: без выбора цвета, надпись — как у обычной карточки. */
    if (surpriseGiftOn()) return false;
    var pose = p.surprise_pose || (p.client_options && p.client_options.surprise_pose);
    return pose !== 'hang';
  }
  function surpriseHangNoteHtml() {
    if (!isSurpriseProduct()) return '';
    var pose = p.surprise_pose || (p.client_options && p.client_options.surprise_pose);
    if (pose !== 'hang') return '';
    return '<p class="product-hang-note" role="note">Шар с воздухом: сам не летает, его нужно подвесить.</p>';
  }
  /* «Взрывной сюрприз»: внутрь можно положить небольшой подарок клиента. */
  function giftInsideOn() {
    if (!p) return false;
    var opts = p.client_options || {};
    if (opts.gift_inside === true || opts.gift_inside === 1 || opts.gift_inside === '1') return true;
    return String(p.slug || '') === 'vzryvnoy-syurpriz' || String(p.article || '') === 'SUR-002';
  }
  function giftInsideNoteHtml() {
    if (!giftInsideOn()) return '';
    return '<div class="product-gift-note" role="note">' +
      '<strong>Можно положить подарок внутрь</strong>' +
      '<p>По желанию, только небольшой. Напишите об этом в комментарии и заранее привезите подарок в студию.</p>' +
      '</div>';
  }
  function orderNotePlaceholder() {
    return giftInsideOn()
      ? 'Если кладёте подарок внутрь шара — напишите здесь'
      : 'Домофон, этаж, сюрприз, не звонить получателю';
  }
  function giftInsideCommentHintHtml() {
    if (!giftInsideOn()) return '';
    return '<p class="product-gift-hint">Если кладёте подарок внутрь — напишите здесь и привезите его заранее.</p>';
  }
  function surpriseMoney() {
    if (!surpriseNeedsOptions()) return false;
    if (p.surprise_money) return true;
    var opts = p.client_options || {};
    return !!(opts.surprise_money || opts.surprise_bills);
  }
  function surpriseMoneyPriceNoteHtml() {
    if (!surpriseMoney()) return '';
    return '<p class="product-money-price-note">' + Number(p.price).toLocaleString('ru-RU') + ' ₽ + купюры отдельно</p>';
  }
  function surpriseStepHint() {
    if (!surpriseReady()) return surpriseMoney() ? 'цвет, надпись, купюры' : 'цвет и надпись';
    var bits = [surpriseColor, String(inscription || '').trim()];
    if (surpriseMoney() && surpriseBillsReady()) bits.push(surpriseBillLegend());
    return bits.filter(Boolean).join(' · ');
  }
  function emptySurpriseMix() {
    var mix = {};
    SURPRISE_MIX_BILLS.forEach(function (denom) { mix[denom] = 0; });
    return mix;
  }
  function surpriseMixCount() {
    var total = 0;
    SURPRISE_MIX_BILLS.forEach(function (denom) { total += Number(surpriseMix[denom]) || 0; });
    return total;
  }
  function surpriseMixSum() {
    var sum = 0;
    SURPRISE_MIX_BILLS.forEach(function (denom) { sum += denom * (Number(surpriseMix[denom]) || 0); });
    return sum;
  }
  function joinRuList(parts) {
    if (!parts.length) return '';
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return parts[0] + ' и ' + parts[1];
    return parts.slice(0, -1).join(', ') + ' и ' + parts[parts.length - 1];
  }
  function surpriseMixParts() {
    return SURPRISE_MIX_BILLS.filter(function (denom) {
      return (Number(surpriseMix[denom]) || 0) > 0;
    }).map(function (denom) {
      return surpriseMix[denom] + ' × ' + denom.toLocaleString('ru-RU') + ' ₽';
    });
  }
  function surpriseBillNeedOk(n) {
    n = Number(n);
    return n >= SURPRISE_BILL_MIN && n <= SURPRISE_MIX_TOTAL;
  }
  function setSurpriseBillNeed(n) {
    n = Number(n);
    if (!surpriseBillNeedOk(n)) return false;
    surpriseBillNeed = n;
    trimSurpriseMixToNeed();
    return true;
  }
  function trimSurpriseMixToNeed() {
    var extra = surpriseMixCount() - surpriseBillNeed;
    if (extra <= 0) return;
    for (var i = SURPRISE_MIX_BILLS.length - 1; i >= 0 && extra > 0; i--) {
      var denom = SURPRISE_MIX_BILLS[i];
      var have = Number(surpriseMix[denom]) || 0;
      if (!have) continue;
      var drop = Math.min(have, extra);
      surpriseMix[denom] = have - drop;
      extra -= drop;
    }
  }
  function surpriseBillCount() {
    if (!surpriseMoney()) return 0;
    if (surpriseCustom) return surpriseMixCount();
    return surpriseBill ? surpriseBillNeed : 0;
  }
  function surpriseBillsReady() {
    if (!surpriseMoney()) return true;
    if (surpriseCustom) return surpriseMixCount() === surpriseBillNeed;
    return SURPRISE_BILLS.indexOf(surpriseBill) >= 0;
  }
  function surpriseBillSum() {
    if (!surpriseBillsReady()) return 0;
    if (surpriseCustom) return surpriseMixSum();
    return surpriseBill * surpriseBillNeed;
  }
  function surpriseBillLine() {
    if (!surpriseBillsReady()) return '';
    var head = surpriseCustom
      ? joinRuList(surpriseMixParts())
      : (surpriseBillNeed + ' × ' + surpriseBill.toLocaleString('ru-RU') + ' ₽');
    return head + ' = ' + surpriseBillSum().toLocaleString('ru-RU') + ' ₽';
  }
  function surpriseBillLegend() {
    if (surpriseBillsReady()) {
      return surpriseCustom ? joinRuList(surpriseMixParts()) : (surpriseBillNeed + ' × ' + surpriseBill.toLocaleString('ru-RU') + ' ₽');
    }
    if (surpriseCustom) return 'набрано ' + surpriseMixCount() + ' из ' + surpriseBillNeed;
    return 'выберите';
  }
  function surpriseBillNeedHtml() {
    var bits = [];
    for (var n = SURPRISE_BILL_MIN; n <= SURPRISE_MIX_TOTAL; n++) {
      var on = surpriseBillNeed === n;
      bits.push('<button type="button" class="' + (on ? 'selected' : '') + '" data-act="surprise-bill-need" data-v="' + n + '" aria-pressed="' + on + '">' + n + '</button>');
    }
    return '<div class="surprise-bill-count">' +
      '<span class="surprise-bill-count-label">Сколько купюр</span>' +
      '<div class="surprise-bill-count-row" role="group" aria-label="Сколько купюр">' + bits.join('') + '</div></div>';
  }
  function surpriseMixHtml() {
    var total = surpriseMixCount();
    var rows = SURPRISE_MIX_BILLS.map(function (denom) {
      var count = Number(surpriseMix[denom]) || 0;
      return '<div class="surprise-mix-row">' +
        '<strong>' + denom.toLocaleString('ru-RU') + ' ₽</strong>' +
        '<div class="surprise-mix-step">' +
        '<button type="button" data-act="surprise-mix" data-v="' + denom + '" data-d="-1" aria-label="Убрать купюру ' + denom + ' ₽"' + (count <= 0 ? ' disabled' : '') + '>−</button>' +
        '<span>' + count + '</span>' +
        '<button type="button" data-act="surprise-mix" data-v="' + denom + '" data-d="1" aria-label="Добавить купюру ' + denom + ' ₽"' + (total >= surpriseBillNeed ? ' disabled' : '') + '>+</button>' +
        '</div></div>';
    }).join('');
    var status = total === surpriseBillNeed
      ? surpriseBillLine()
      : ('Набрано ' + total + ' из ' + surpriseBillNeed + (total ? (' · ' + surpriseMixSum().toLocaleString('ru-RU') + ' ₽') : ''));
    return '<div class="surprise-mix"><div class="surprise-mix-list">' + rows + '</div><p class="surprise-mix-status">' + status + '</p></div>';
  }
  function surpriseReady() {
    if (!surpriseNeedsOptions()) return true;
    if (!surpriseColor) return false;
    if (!String(inscription || '').trim()) return false;
    if (surpriseMoney() && !surpriseBillsReady()) return false;
    return true;
  }
  function genderChoice() {
    var opts = (p && p.client_options) || {};
    if (opts.gender_choice !== true && opts.gender_choice !== 1 && opts.gender_choice !== '1') return null;
    var girl = String(opts.gender_girl_photo || '');
    var boy = String(opts.gender_boy_photo || '');
    if (!girl || !boy) return null;
    return { girl: girl, boy: boy };
  }
  function isGenderProduct() { return !!genderChoice(); }
  function genderReady() {
    return !isGenderProduct() || genderFill === 'girl' || genderFill === 'boy';
  }
  function genderLabel() {
    if (genderFill === 'girl') return 'для девочки';
    if (genderFill === 'boy') return 'для мальчика';
    return '';
  }
  function genderPhoto() {
    var choice = genderChoice();
    if (!choice || (genderFill !== 'girl' && genderFill !== 'boy')) return '';
    return choice[genderFill];
  }
  function genderOptionsHtml() {
    var choice = genderChoice();
    if (!choice) return '';
    function btn(id, label) {
      var on = genderFill === id;
      var src = window.vigImage ? window.vigImage(choice[id], 640) : choice[id];
      return '<button type="button" class="' + (on ? 'selected' : '') + '" data-act="gender-fill" data-v="' + id + '" aria-pressed="' + on + '" aria-label="' + label + '">' +
        '<img src="' + src + '" alt="" width="640" height="640" decoding="async"/>' +
        '<span>' + label + '</span></button>';
    }
    var legend = 'Начинка' + (genderLabel() ? ' · ' + genderLabel() : '');
    return '<div class="gender-options"><fieldset class="gender-fills"><legend>' + esc(legend) + '</legend><div class="gender-fill-row">' +
      btn('girl', 'Для девочки') + btn('boy', 'Для мальчика') +
      '</div></fieldset></div>';
  }
  function surpriseBillsHtml() {
    if (!surpriseMoney()) return '';
    var packs = surpriseCustom ? '' : SURPRISE_BILLS.map(function (denom) {
      var on = surpriseBill === denom;
      var sum = denom * surpriseBillNeed;
      return '<button type="button" class="' + (on ? 'selected' : '') + '" data-act="surprise-bill" data-v="' + denom + '" aria-pressed="' + on + '">' +
        '<strong>' + surpriseBillNeed + ' × ' + denom.toLocaleString('ru-RU') + ' ₽</strong><small>' + sum.toLocaleString('ru-RU') + ' ₽</small></button>';
    }).join('');
    return '<fieldset class="surprise-bills' + (surpriseCustom ? ' is-custom' : '') + '"><legend>Купюры · ' + surpriseBillLegend() + '</legend>' +
      surpriseBillNeedHtml() +
      '<div class="surprise-bill-row">' + packs +
      '<button type="button" class="surprise-bill-custom' + (surpriseCustom ? ' selected' : '') + '" data-act="surprise-custom" aria-pressed="' + surpriseCustom + '">' +
      '<strong>Свой вариант</strong><small>' + (surpriseCustom ? 'Нажмите ещё раз, чтобы выбрать пачку' : ('Разные купюры, набрать ' + surpriseBillNeed)) + '</small></button></div>' +
      (surpriseCustom ? surpriseMixHtml() : '') +
      '</fieldset>';
  }
  function surpriseOptionsHtml() {
    if (!surpriseNeedsOptions()) return '';
    var bills = surpriseBillsHtml();
    return '<div class="surprise-options">' +
      bubbleColorRow('Цвет шара', SURPRISE_COLORS, surpriseColor, 'surprise-color') +
      '<label class="client-ins' + (String(inscription || '').trim() ? ' is-filled' : '') + '">' +
      '<span class="client-digit-label">Надпись</span>' +
      '<input value="' + esc(inscription) + '" maxlength="60" data-act="inscription" placeholder="С Днём Рождения!" inputmode="text" autocomplete="off"/>' +
      '</label>' + bills + '</div>';
  }
  function bubbleReady() {
    if (!isBubbleUnit()) return true;
    if (!String(inscription || '').trim()) return false;
    if (!bubbleInk) return false;
    if (bubbleFillKind() === 'glassconf') {
      if (!bubbleFill || !bubbleConfetti) return false;
    } else if (bubbleFillKind() && !bubbleFill) return false;
    return true;
  }
  function flowerBaseQty() {
    var m = String((p && p.composition) || '').match(/(\d+)/);
    var n = m ? Number(m[1]) : 0;
    if (n >= 1 && n <= 100) return n;
    return 1;
  }
  /** Прайс на один цветок сверх состава на фото (или меньше него). */
  var FLOWER_UNIT_RUB = 90;
  function flowerDelta() { return qty - flowerBaseQty(); }
  function flowerGoodsPrice() {
    var base = Number(p && p.price) || 0;
    return Math.max(0, base + flowerDelta() * FLOWER_UNIT_RUB);
  }
  function flowerCountWord(n) {
    var abs = Math.abs(Number(n) || 0);
    var n10 = abs % 10;
    var n100 = abs % 100;
    if (n10 === 1 && n100 !== 11) return 'цветок';
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return 'цветка';
    return 'цветков';
  }
  function flowerSumHtml() {
    var d = flowerDelta();
    if (!d) return '';
    var rub = function (n) { return Number(n).toLocaleString('ru-RU') + ' ₽'; };
    var adj = Math.abs(d) * FLOWER_UNIT_RUB;
    return '<strong>' + rub(flowerGoodsPrice()) + '</strong><small>' + (d > 0 ? '+' : '−') + rub(adj) + '</small>';
  }
  function pricedByCount() { return isUnit() || isPerMeter(); }
  function priceFrom() { return !!(p && (p.tags || []).indexOf('Цена от') >= 0); }
  function hasParams() { return !!(p && (p.has_digit_choice || p.has_inscription || p.has_rental || isUnit())); }
  function digitBase() { return p && p.has_digit_choice ? (p.digit_count_on_photo || 0) : 0; }
  function canChangeCount() {
    // Напольные и «только стена»: количество цифр из состава, клиент не меняет
    return !!(p && p.has_digit_choice && !p.digit_count_locked && !p.is_floor_composition);
  }
  function canAdd() { return canChangeCount() && digitBase() === 1; }
  function canRemove() { return canChangeCount() && digitBase() === 2; }
  function effDelta() {
    if (canAdd()) return Math.max(0, digitDelta);
    if (canRemove()) return Math.min(0, digitDelta);
    return 0;
  }
  function effDigits() { return digitBase() + effDelta(); }
  function digitsOk() {
    if (!p || !p.has_digit_choice) return true;
    if (!digit) return false;
    if (effDigits() >= 2 && !digit2) return false;
    return true;
  }
  function fulfillmentOk() { return !!(fulfillment && (fulfillment === 'pickup' || addressOk())); }
  function addressOk() {
    var a = String(address || '').trim();
    return a.length >= 5;
  }
  function isHenParty() {
    var opts = (p && p.client_options) || {};
    return opts.hen_party === true || opts.hen_party === 1 || opts.hen_party === '1';
  }
  function henPhrase(which) {
    var opts = (p && p.client_options) || {};
    var raw = which === 'heart' ? opts.hen_heart_phrase : opts.hen_main_phrase;
    var s = String(raw || '').trim();
    return s || (which === 'heart' ? 'Hello,' : 'Bye-bye,');
  }
  function henMainText() { return String(surnameMain || '').trim(); }
  function henHeartText() { return String(surnameHeart || '').trim(); }
  function henReady() { return !isHenParty() || (!!henMainText() && !!henHeartText()); }
  function henInsidePhoto() {
    if (!isHenParty()) return '';
    return String(((p && p.client_options) || {}).hen_inside_photo || '').trim();
  }
  function wantsInscription() {
    if (!p || isFlowerBouquet() || isHenParty()) return false;
    /* Стоячий шар-сюрприз уже спрашивает надпись в блоке «Шар». */
    if (surpriseNeedsOptions()) return false;
    if (surpriseGiftOn()) return true;
    return !!(p.has_inscription || isBubbleUnit() || isNamedUnit());
  }
  function isPhotozoneProduct() {
    if (!p) return false;
    var opts = p.client_options || {};
    var tags = p.tags || [];
    return p.scene === 'photozone'
      || p.category === 'Фотозона'
      || tags.indexOf('Фотозона') >= 0
      || !!p.photozone_type
      || !!opts.photozone_type;
  }
  /** Баннер, круг из полистирола или пусто, пока поверхность не выбрана. Мольберт без отметки остаётся кругом. */
  function inscriptionSurface() {
    if (!p) return '';
    var opts = p.client_options || {};
    var saved = p.inscription_surface || opts.inscription_surface || '';
    if (saved === 'banner' || saved === 'circle') return saved;
    if (!isPhotozoneProduct()) return '';
    var type = p.photozone_type || opts.photozone_type || '';
    var item = String(p.rental_item || (opts.rental && opts.rental.item) || '');
    if (type === 'easel' || /мольбер/i.test(item)) return 'circle';
    return '';
  }
  function isBoardInscription() {
    if (!p || !wantsInscription()) return false;
    return isPhotozoneProduct() || inscriptionSurface() === 'circle' || inscriptionSurface() === 'banner';
  }
  function isEaselCircleInscription() {
    return wantsInscription() && inscriptionSurface() === 'circle';
  }
  function insPreviewSrc() {
    if (inscriptionSurface() === 'banner') return 'icons/ins-banner-gloss.webp?v=2';
    if (inscriptionSurface() === 'circle') return 'icons/ins-circle-white.webp?v=3';
    // Каркас без выбранной поверхности: показываем глянцевое полотно, подпись пока общая.
    if (isPhotozoneProduct() && wantsInscription()) return 'icons/ins-banner-gloss.webp?v=2';
    return 'icons/ins-foil-round.webp?v=5';
  }
  function insCopy() {
    var surface = inscriptionSurface();
    if (surface === 'banner') {
      return {
        title: 'Надпись на баннере',
        hint: 'Напишите текст на баннере',
        place: 'на баннере',
        need: 'Напишите надпись на баннере',
        field: 'Надпись на баннере'
      };
    }
    if (surface === 'circle') {
      return {
        title: 'Надпись на кругу',
        hint: 'Напишите текст на круге',
        place: 'на кругу',
        need: 'Напишите надпись на круге',
        field: 'Надпись на круге'
      };
    }
    if (isPhotozoneProduct()) {
      return {
        title: 'Надпись на фотозоне',
        hint: 'Напишите текст для фотозоны',
        place: 'на фотозоне',
        need: 'Напишите надпись для фотозоны',
        field: 'Надпись на фотозоне'
      };
    }
    return {
      title: 'Надпись на шаре',
      hint: 'Напишите текст на шаре',
      place: 'на шаре',
      need: 'Напишите надпись на шаре',
      field: 'Надпись на шаре'
    };
  }
  function inscriptionStepHint() {
    var t = String(inscription || '').trim();
    return t || insCopy().hint;
  }
  function classicStepNums() {
    var ids = [];
    if (isUnit() || (p && p.has_digit_choice)) ids.push('params');
    if (!isUnit() && wantsInscription()) ids.push('inscription');
    if (!isUnit()) ids.push('date');
    var nums = {};
    if (ids.length > 1) {
      ids.forEach(function (id, i) { nums[id] = String(i + 1); });
    }
    return nums;
  }
  function classicStepTitle(num, title) {
    return (num ? num + '. ' : '') + title;
  }
  function inscriptionOk() { return !wantsInscription() || !!String(inscription || '').trim(); }
  function syncSurpriseInscriptionFromDom() {
    if (!root || !surpriseNeedsOptions()) return;
    var input = visibleRootEl('#client-surprise [data-act="inscription"]') || visibleRootEl('#product-step-surprise [data-act="inscription"]');
    if (input) inscription = input.value;
  }
  /** После надписи на шаре-сюрпризе открыть следующий шаг, когда клавиатура ушла. */
  function revealSurpriseAfterInscription() {
    if (!useMobileFlow() || !root || !surpriseNeedsOptions()) return;
    syncSurpriseInscriptionFromDom();
    if (!surpriseColor || !String(inscription || '').trim()) return;
    if (surpriseMoney() && !surpriseBillsReady()) {
      softScrollTo('client-surprise');
      var bill = visibleRootEl('[data-act="surprise-bill"]');
      if (bill && bill.scrollIntoView) {
        try { bill.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) {}
      }
      return;
    }
    if (!surpriseReady()) return;
    if (root.querySelector('#client-ful')) return;
    render();
  }
  function whenOk() { return !!(orderDate && orderTime); }
  /** Formats phone as +7 XXX XXX-XX-XX, auto-inserts +7, caps at 10 digits after 7. */
  function sanitizePhoneInput(raw) {
    var s = String(raw == null ? '' : raw);
    // Extract only digits
    var digits = s.replace(/\D/g, '');
    // Normalize leading country code: 8 or 7 → treat as country code
    if (digits.charAt(0) === '8') digits = '7' + digits.slice(1);
    if (digits.charAt(0) === '7') digits = digits.slice(1);
    // Cap at 10 digits (after country code)
    digits = digits.slice(0, 10);
    if (!digits) return '';
    // Build formatted string: +7 XXX XXX-XX-XX
    var d = digits;
    var out = '+7';
    if (d.length > 0) out += ' ' + d.slice(0, 3);
    if (d.length > 3) out += ' ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return out;
  }
  function phoneDigits() {
    var d = String(customerPhone || '').replace(/\D/g, '');
    // Normalize 8-XXX → 7-XXX
    if (d.length === 11 && d.charAt(0) === '8') d = '7' + d.slice(1);
    // Do NOT auto-pad to 11: +7 is already included in our format,
    // so 10 digits means only 9 local digits — not a complete number.
    return d;
  }
  function phoneOk() {
    var d = phoneDigits();
    return d.length === 11 && d.charAt(0) === '7';
  }
  function isOrderReady() { return digitsOk() && genderReady() && henReady() && inscriptionOk() && surpriseReady() && fulfillmentOk() && whenOk(); }
  function isSubmitReady() { return isOrderReady() && phoneOk(); }
  function apiBase() {
    return (window.VIG_API || 'https://vigsharm-api.vigsharm.workers.dev').replace(/\/$/, '');
  }
  function useMobileFlow() {
    if (typeof window.matchMedia !== 'function') return false;
    if (!flowMedia) flowMedia = window.matchMedia('(max-width:1020px)');
    return !!flowMedia.matches;
  }
  function mobileBarActionsHtml() {
    return '<button type="button" class="mobile-order-cta" data-act="order">' + esc(orderCta('short')) + '</button>';
  }
  function flowStepList() {
    var steps = [];
    if (p && p.has_digit_choice) {
      steps.push('digit1');
      if (canAdd() || canRemove()) steps.push('delta');
      if (effDigits() >= 2) steps.push('digit2');
    }
    if (isUnit() && !isDigitUnit() && !isNamedUnit()) steps.push('qty');
    if (wantsInscription()) steps.push('inscription');
    if (!isUnit()) {
      steps.push('fulfill');
      if (fulfillment && fulfillment !== 'pickup') steps.push('address');
    }
    return steps;
  }
  function flowStepDone(step) {
    if (step === 'digit1') return !!digit;
    if (step === 'delta') return !(canAdd() || canRemove()) || deltaAck;
    if (step === 'digit2') return !!digit2;
    if (step === 'qty') return qty >= 1;
    if (step === 'inscription') return inscriptionOk();
    if (step === 'fulfill') return !!fulfillment;
    if (step === 'address') return addressOk();
    return true;
  }
  function currentFlowStep() {
    if (flowEditTarget) return flowEditTarget;
    var steps = flowStepList();
    var i;
    for (i = 0; i < steps.length; i++) {
      if (!flowStepDone(steps[i])) return steps[i];
    }
    return 'done';
  }
  function flowInStories() {
    return false;
  }
  function digitsChipLabel() {
    if (!p || !p.has_digit_choice) return '';
    if (!digitsOk()) return '··';
    return effDigits() >= 2 ? (digit + ' и ' + digit2) : digit;
  }
  function orderCta(kind) {
    if (!digitsOk()) return kind === 'short' ? 'Выберите цифру' : ('Выберите ' + (effDigits() === 2 ? 'обе цифры' : 'цифру'));
    if (isUnit()) return 'В набор';
    if (isGenderProduct() && !genderFill) return kind === 'short' ? 'Выберите начинку' : 'Выберите начинку шара';
    if (surpriseNeedsOptions() && !surpriseColor) return kind === 'short' ? 'Выберите цвет' : 'Выберите цвет шара';
    if (surpriseNeedsOptions() && !String(inscription || '').trim()) return kind === 'short' ? 'Нужна надпись' : 'Напишите надпись на шаре';
    if (surpriseMoney() && !surpriseBillsReady()) return kind === 'short' ? (surpriseCustom ? ('Наберите ' + surpriseBillNeed + ' купюр') : 'Укажите купюры') : (surpriseCustom ? ('Наберите ' + surpriseBillNeed + ' купюр') : 'Укажите купюры');
    if (isHenParty() && !henMainText()) return kind === 'short' ? 'Фамилия на шаре' : 'Напишите фамилию на большом шаре';
    if (isHenParty() && !henHeartText()) return kind === 'short' ? 'Фамилия на сердце' : 'Напишите фамилию на сердце';
    if (!inscriptionOk()) return kind === 'short' ? 'Нужна надпись' : insCopy().need;
    if (!fulfillment) return kind === 'short' ? 'Выберите получение' : 'Выберите способ получения';
    if (!fulfillmentOk()) return kind === 'short' ? 'Укажите адрес' : 'Укажите адрес доставки';
    if (!orderDate) return kind === 'short' ? 'Укажите дату' : 'Выберите дату';
    if (!orderTime) return kind === 'short' ? 'Укажите время' : 'Выберите время';
    if (!phoneOk()) return kind === 'short' ? 'Укажите телефон' : 'Оставьте телефон для заявки';
    return kind === 'short' ? 'Оформить заказ' : 'Оформить заказ';
  }
  function digitDeltaPrice() { return effDelta() * 900; }
  function inscriptionPrice() { return (wantsInscription() && inscription.trim()) ? (p.inscription_price || 0) : 0; }
  var cityDelivery = 200;

  function cityRub() {
    return (Number(cityDelivery) || 0).toLocaleString('ru-RU') + ' ₽';
  }

  function applyDeliverySettings(data) {
    if (!data) return;
    var n = Math.max(0, Math.round(Number(data.city)));
    if (Number.isFinite(n)) cityDelivery = n;
  }

  function loadDeliverySettings() {
    var api = (window.VIG_API || 'https://vigsharm-api.vigsharm.workers.dev') + '/api/delivery';
    return fetch((window.vigSameOrigin ? window.vigSameOrigin('data/delivery.json') : 'data/delivery.json'), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
      .catch(function () {
        return fetch(api, { cache: 'no-store' }).then(function (r) {
          if (!r.ok) throw new Error('x');
          return r.json();
        });
      })
      .then(function (data) {
        if (data && data.ok !== false) applyDeliverySettings(data);
      })
      .catch(function () { /* keep 200 */ });
  }

  function deliveryPrice() { return fulfillment === 'armavir' ? cityDelivery : 0; }
  function goodsPrice() {
    if (!p) return 0;
    if (isFlowerBouquet()) return flowerGoodsPrice();
    return Number(p.price) * (pricedByCount() ? qty : 1) + surpriseBillSum();
  }
  function total() { return goodsPrice() + digitDeltaPrice() + inscriptionPrice() + deliveryPrice(); }

  function mainImageKey() {
    var keys = (p && p.image_keys) || [];
    return keys[0] || '';
  }
  /** Resolve gallery key: digit variant if present, else current slide, else main. Never empty when product has photos. */
  function resolveGalleryKey() {
    if (henReveal === 'inside') {
      var inside = henInsidePhoto();
      if (inside) return inside;
    }
    var fillPhoto = genderPhoto();
    if (fillPhoto) return fillPhoto;
    var keys = (p && p.image_keys) || [];
    var main = keys[0] || '';
    var digMap = p && p.digit_images;
    if (digMap && typeof digMap === 'object') {
      var pair = (digit || '') + (effDigits() >= 2 && digit2 ? digit2 : '');
      if (pair && digMap[pair]) return digMap[pair];
      if (digit && digMap[digit]) return digMap[digit];
    }
    if (imgIdx < 0 || imgIdx >= keys.length) imgIdx = 0;
    return keys[imgIdx] || main;
  }
  function galleryImgHtml(key, alt, attrs, width) {
    var main = mainImageKey();
    var show = key || main;
    if (!show) return '';
    var extra = attrs || '';
    var w = width || 1200;
    var src = window.vigImage(show, w);
    // Inline onerror: digit/variant failure → main composition photo (never empty block).
    var onerr = 'var m=this.getAttribute(\'data-main-key\');var k=this.getAttribute(\'data-key\');if(m&&k!==m){this.onerror=null;this.setAttribute(\'data-key\',m);this.setAttribute(\'data-fb\',\'0\');this.src=(window.vigImage?window.vigImage(m,' + w + '):m);}';
    return '<img src="' + src + '" data-key="' + esc(show) + '" data-main-key="' + esc(main) + '" alt="' + esc(alt || '') + '" decoding="async" onload="this.classList.add(\'is-ready\')" onerror="' + onerr + '" ' + extra + '/>';
  }

  function paramsSummary() {
    var parts = [];
    if (isUnit()) parts.push(isPerMeter() ? 'длина' : 'количество');
    if (p.has_digit_choice) parts.push('цифры');
    if (p.has_rental) parts.push('условия аренды');
    if (!parts.length) return 'Доступные варианты';
    var s = parts.join(', ');
    return s.replace(/, ([^,]*)$/, ' и $1');
  }
  function paramsTitle() {
    if (p.has_digit_choice && digitsOk()) {
      return 'Выбрано: ' + (effDigits() === 2 ? digit + digit2 : digit);
    }
    return paramsSummary();
  }
  function fulfillmentTitle() {
    if (fulfillment === 'pickup') return 'Самовывоз из студии';
    if (fulfillment === 'armavir') return address.trim() ? 'Доставка: ' + address.trim() : 'Укажите адрес по Армавиру';
    if (fulfillment === 'nearby') return address.trim() ? 'За город: ' + address.trim() : 'Укажите населённый пункт';
    return 'Когда подготовить и куда доставить';
  }
  function fulStatusText() {
    if (fulfillment === 'pickup') return 'Выбрано: самовывоз';
    if (fulfillment === 'armavir') return 'Выбрано: по городу';
    if (fulfillment === 'nearby') return 'Выбрано: за город';
    return 'Выберите, как получить';
  }
  function whenStatusText() {
    var months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    var parts = [];
    if (orderDate) {
      var a = String(orderDate).split('-');
      if (a.length === 3) parts.push(Number(a[2]) + ' ' + months[Number(a[1]) - 1]);
      else parts.push(dateLabel());
    }
    if (orderTime) parts.push(timeLabel());
    if (!parts.length) return 'Выберите дату и время';
    return 'Выбрано: ' + parts.join(', ');
  }
  function whenCompactDateText() {
    var months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    if (!orderDate) return '';
    var a = String(orderDate).split('-');
    if (a.length === 3) return Number(a[2]) + ' ' + months[Number(a[1]) - 1];
    return dateLabel();
  }
  function showWhenPad() {
    return !whenOk() || whenEditOpen;
  }
  function whenPadHtml() {
    return '<div class="order-date-row" role="group" aria-label="Дата и время">' +
      '<div class="order-date-field">' + calendarHtml() + '</div>' +
      '<div class="order-time-field">' + timeHtml() + '</div></div>';
  }
  function whenCompactHtml() {
    var dateText = whenCompactDateText();
    var timeText = orderTime ? timeLabel() : '';
    if (!dateText && !timeText) return '';
    var strong = '';
    if (dateText) strong += '<span class="when-picked-date">' + esc(dateText) + (timeText ? ',' : '') + '</span>';
    if (timeText) strong += '<span class="when-picked-time">' + esc(timeText) + '</span>';
    return '<div class="when-picked-card">' +
      '<span class="when-picked-icons" aria-hidden="true">' +
      '<img src="icons/dt-date.webp?v=2" alt="" width="56" height="56"/>' +
      '<img src="icons/dt-time.webp?v=2" alt="" width="56" height="56"/>' +
      '</span>' +
      '<div class="when-picked-meta"><strong>' + strong + '</strong><span>к получению</span></div>' +
      '<button type="button" class="digit-picked-edit" data-act="when-edit">Изменить</button>' +
      '</div>';
  }
  function contactStatusText() {
    if (!phoneOk()) return 'Укажите телефон';
    var name = String(customerName || '').trim();
    var phone = String(customerPhone || '').trim();
    return 'Выбрано: ' + (name ? name + ', ' + phone : phone);
  }
  function showContactPad() {
    // Телефон, имя и комментарий остаются на экране: закрытие клавиатуры
    // больше не прячет необязательные поля сразу после номера.
    return true;
  }
  function contactPadHtml() {
    return '<div class="contact-clay' + (phoneOk() ? ' is-on' : '') + '"><img src="icons/phone-smartphone.webp?v=1" alt="" width="72" height="72"/></div>' +
      contactFieldsHtml();
  }
  function contactCompactHtml() {
    var phone = String(customerPhone || '').trim();
    var name = String(customerName || '').trim();
    var note = String(orderNote || '').trim();
    var sub = name || (note ? 'есть комментарий' : 'для заявки');
    return '<div class="contact-picked-card">' +
      '<span class="contact-picked-icon" aria-hidden="true"><img src="icons/phone-smartphone.webp?v=1" alt="" width="72" height="72"/></span>' +
      '<div class="contact-picked-meta"><strong>' + esc(phone) + '</strong><span>' + esc(sub) + '</span></div>' +
      '<button type="button" class="digit-picked-edit" data-act="contact-edit">Изменить</button>' +
      '</div>';
  }
  function maybeCollapseContactPad() {
    // Контакт не сворачиваем: после телефона ещё имя и комментарий.
  }
  function isOrderTextField(el) {
    if (!el || !root || !root.contains(el)) return false;
    var tag = el.tagName;
    if (tag === 'TEXTAREA') return true;
    if (tag !== 'INPUT') return false;
    var type = String(el.type || 'text').toLowerCase();
    return !({ checkbox: 1, radio: 1, button: 1, submit: 1, file: 1, hidden: 1, range: 1, color: 1, image: 1 }[type]);
  }
  /**
   * Android often hides the keyboard without blurring the field, so edit pads
   * stay open until the user taps elsewhere. When the visual viewport grows
   * (keyboard closed) while a text field is still focused — force blur so the
   * existing handlers can collapse inscription / address / etc.
   * Contact stays open after blur, so the phone field can lose focus and the sticky bar returns.
   */
  var kbCollapseBound = false;
  function ensureKeyboardCollapseWatch() {
    if (kbCollapseBound) return;
    kbCollapseBound = true;
    var vv = window.visualViewport;
    var prevH = vv ? vv.height : window.innerHeight;
    var timer = 0;
    function onMaybeKeyboardClosed() {
      var h = vv ? vv.height : window.innerHeight;
      var grew = h - prevH;
      prevH = h;
      if (grew < 100) return;
      if (!useMobileFlow() || !root) return;
      var active = document.activeElement;
      if (isOrderTextField(active)) {
        try { active.blur(); } catch (e) {}
      }
      /* Android может спрятать клавиатуру и оставить поле без blur. */
      setTimeout(function () { revealSurpriseAfterInscription(); }, 0);
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(onMaybeKeyboardClosed, 70);
    }
    if (vv && vv.addEventListener) vv.addEventListener('resize', schedule);
    window.addEventListener('resize', schedule);
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateLabel() {
    if (!orderDate) return 'уточнить';
    var a = String(orderDate).split('-');
    if (a.length === 3) return a[2] + '.' + a[1] + '.' + a[0];
    try { return new Date(orderDate + 'T12:00:00').toLocaleDateString('ru-RU'); } catch (e) { return orderDate; }
  }
  function dateCardLabel() {
    if (!orderDate) return { title: 'Дата', hint: 'выбрать' };
    var a = String(orderDate).split('-');
    if (a.length === 3) {
      var short = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
      return { title: Number(a[2]) + ' ' + short[Number(a[1]) - 1], hint: a[0] };
    }
    return { title: dateLabel(), hint: '' };
  }
  function timeCardLabel() {
    if (!orderTime) return { title: 'Время', hint: 'выбрать' };
    return { title: timeLabel(), hint: '\u00a0' };
  }
  function ensureCalView() {
    var src = String(orderDate || todayMin).split('-');
    if (!calView.y) {
      calView.y = Number(src[0]) || new Date().getFullYear();
      calView.m = Number(src[1]) || (new Date().getMonth() + 1);
    }
  }
  function calendarHtml() {
    ensureCalView();
    var y = calView.y, m = calView.m;
    var firstWd = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    var dim = new Date(y, m, 0).getDate();
    var cells = '';
    var i;
    for (i = 0; i < firstWd; i++) cells += '<span class="cal-empty"></span>';
    for (i = 1; i <= dim; i++) {
      var iso = y + '-' + pad2(m) + '-' + pad2(i);
      var disabled = iso < todayMin;
      var selected = iso === orderDate;
      cells += '<button type="button" class="cal-day' + (selected ? ' is-selected' : '') + (iso === todayMin ? ' is-today' : '') + '" data-act="date-day" data-v="' + iso + '"' + (disabled ? ' disabled' : '') + '>' + i + '</button>';
    }
    var dCard = dateCardLabel();
    return '<div class="order-date-picker' + (datePickerOpen ? ' is-open' : '') + (orderDate ? ' has-value' : '') + '">' +
      '<button type="button" class="order-date-toggle order-dt-card' + (orderDate ? ' is-picked' : '') + '" data-act="date-toggle" aria-expanded="' + datePickerOpen + '" aria-haspopup="dialog" aria-label="' + (orderDate ? 'Дата: ' + dateLabel() : 'Выбрать дату') + '">' +
      '<span class="ful-icon dt-icon" aria-hidden="true"><img src="icons/dt-date.webp?v=2" alt="" width="56" height="56"/></span>' +
      '<strong>' + esc(dCard.title) + '</strong><small>' + esc(dCard.hint) + '</small></button>' +
      '<div class="order-cal" role="dialog" aria-label="Календарь">' +
      '<div class="order-cal-head">' +
      '<button type="button" data-act="cal-prev" aria-label="Предыдущий месяц">‹</button>' +
      '<strong>' + MONTHS_RU[m - 1] + ' ' + y + '</strong>' +
      '<button type="button" data-act="cal-next" aria-label="Следующий месяц">›</button></div>' +
      '<div class="order-cal-week">' + WEEK_RU.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>' +
      '<div class="order-cal-grid">' + cells + '</div>' +
      '</div></div>';
  }
  function timeLabel() {
    if (!orderTime) return 'уточнить';
    var p = String(orderTime).split(':');
    if (p.length >= 2) return pad2(Number(p[0]) || 0) + ':' + pad2(Number(p[1]) || 0);
    return orderTime;
  }
  function timeHtml() {
    var slots = [];
    var h;
    for (h = 7; h <= 24; h++) {
      slots.push(h === 24 ? '24:00' : pad2(h) + ':00');
      if (h < 24) slots.push(pad2(h) + ':30');
    }
    var cells = slots.map(function (t) {
      return '<button type="button" class="time-slot' + (orderTime === t ? ' is-selected' : '') + '" data-act="time-slot" data-v="' + t + '">' + t + '</button>';
    }).join('');
    var tCard = timeCardLabel();
    return '<div class="order-date-picker order-time-picker' + (timePickerOpen ? ' is-open' : '') + (orderTime ? ' has-value' : '') + '">' +
      '<button type="button" class="order-date-toggle order-dt-card' + (orderTime ? ' is-picked' : '') + '" data-act="time-toggle" aria-expanded="' + timePickerOpen + '" aria-haspopup="dialog" aria-label="' + (orderTime ? 'Время: ' + timeLabel() : 'Выбрать время') + '">' +
      '<span class="ful-icon dt-icon" aria-hidden="true"><img src="icons/dt-time.webp?v=2" alt="" width="56" height="56"/></span>' +
      '<strong>' + esc(tCard.title) + '</strong><small>' + esc(tCard.hint) + '</small></button>' +
      '<div class="order-cal order-time-list" role="dialog" aria-label="Время">' +
      '<div class="order-time-grid">' + cells + '</div>' +
      '</div></div>';
  }
  function fulfillmentLabel() {
    if (fulfillment === 'pickup') return 'Самовывоз';
    if (fulfillment === 'armavir') return 'Доставка по Армавиру';
    if (fulfillment === 'nearby') return 'Доставка за город';
    return 'Уточнить';
  }
  function fulMeta() {
    if (fulfillment === 'pickup') return { icon: 'icons/ful-pickup.webp?v=4', title: 'Самовывоз', hint: 'Бесплатно' };
    if (fulfillment === 'armavir') return { icon: 'icons/ful-city.webp?v=4', title: 'По городу', hint: '+' + cityRub() };
    if (fulfillment === 'nearby') return { icon: 'icons/ful-far.webp?v=4', title: 'За город', hint: 'Рассчитаем' };
    return null;
  }
  function studioMapsHref() {
    return 'https://yandex.ru/maps/?text=%D0%90%D1%80%D0%BC%D0%B0%D0%B2%D0%B8%D1%80%20%D0%A1%D1%82%D0%B0%D1%80%D0%B0%D1%8F%20%D1%81%D1%82%D0%B0%D0%BD%D0%B8%D1%86%D0%B0%20%D0%97%D0%B0%D1%80%D0%B5%D1%87%D0%BD%D0%B0%D1%8F%20193';
  }
  function studioMapsLinkHtml(mod) {
    if (!allowsPickup()) return '';
    return '<a class="pickup-studio' + (mod ? ' ' + mod : '') + '" href="' + studioMapsHref() + '" target="_blank" rel="noreferrer">Студия, Заречная, 193 · Старая станица</a>';
  }
  function showFulPad() {
    return !fulfillment || fulEditOpen;
  }
  function fulPadHtml() {
    return '<div class="client-ful fulfillment-options is-pick' + (allowsPickup() ? '' : ' is-delivery-only') + '">' +
      (allowsPickup()
        ? '<button type="button" class="' + (fulfillment === 'pickup' ? 'selected' : '') + '" data-act="ful" data-v="pickup" aria-label="Самовывоз" aria-pressed="' + (fulfillment === 'pickup') + '"><span class="ful-icon"><img src="icons/ful-pickup.webp?v=4" alt="" width="48" height="48"/></span><strong>Самовывоз</strong><small>Бесплатно</small></button>'
        : '') +
      '<button type="button" class="' + (fulfillment === 'armavir' ? 'selected' : '') + '" data-act="ful" data-v="armavir" aria-label="По городу" aria-pressed="' + (fulfillment === 'armavir') + '"><span class="ful-icon"><img src="icons/ful-city.webp?v=4" alt="" width="48" height="48"/></span><strong>По городу</strong><small>+' + cityRub() + '</small></button>' +
      '<button type="button" class="' + (fulfillment === 'nearby' ? 'selected' : '') + '" data-act="ful" data-v="nearby" aria-label="За город" aria-pressed="' + (fulfillment === 'nearby') + '"><span class="ful-icon"><img src="icons/ful-far.webp?v=4" alt="" width="48" height="48"/></span><strong>За город</strong><small>Рассчитаем</small></button>' +
      '</div>';
  }
  function fulCompactHtml() {
    var m = fulMeta();
    if (!m) return '';
    return '<div class="ful-picked-card">' +
      '<span class="ful-picked-icon" aria-hidden="true"><img src="' + m.icon + '" alt="" width="72" height="72"/></span>' +
      '<div class="ful-picked-meta"><strong>' + esc(m.title) + '</strong><span>' + esc(m.hint) + '</span></div>' +
      '<button type="button" class="digit-picked-edit" data-act="ful-edit">Изменить</button>' +
      '</div>' +
      (fulfillment === 'pickup' ? studioMapsLinkHtml() : '');
  }

  function storyProgressHtml(activeStep) {
    var steps = flowStepList();
    var idx = steps.indexOf(activeStep);
    if (idx < 0) idx = steps.length;
    return '<div class="order-story-bars" aria-hidden="true">' +
      steps.map(function (s, i) {
        return '<i class="' + (i < idx ? 'is-done' : i === idx ? 'is-on' : '') + '"></i>';
      }).join('') + '</div>';
  }

  function pickedDigitList() {
    var list = [];
    if (digit) list.push(String(digit));
    if (effDigits() >= 2 && digit2) list.push(String(digit2));
    return list;
  }
  function storyDigitsPad() {
    var digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    var picked = pickedDigitList();
    return '<div class="order-story-digits client-digits">' + digits.map(function (d) {
      var on = picked.indexOf(d) !== -1;
      var offSrc = 'icons/digits/off-' + d + '.webp?v=1';
      var onSrc = 'icons/digits/on-' + d + '.webp?v=1';
      return '<button type="button" class="order-story-digit' + (on ? ' selected' : '') + '" data-act="digit" data-v="' + d + '" aria-label="Цифра ' + d + '" aria-pressed="' + on + '">' +
        '<span class="order-story-digit-ring" aria-hidden="true"></span>' +
        '<span class="order-story-digit-face">' +
        '<img class="digit-clay digit-clay-off" src="' + offSrc + '" alt="" width="96" height="96" decoding="async"/>' +
        '<img class="digit-clay digit-clay-on" src="' + onSrc + '" alt="" width="96" height="96" decoding="async"/>' +
        '</span></button>';
    }).join('') + '</div>';
  }
  function showDigitPad() {
    return !digitsOk() || digitEditOpen;
  }
  function showInsPad() {
    return !inscriptionOk() || insEditOpen;
  }
  function insLiveSizeClass(text) {
    var n = String(text || '').trim().length;
    if (n > 36) return ' is-xl';
    if (n > 22) return ' is-long';
    if (n > 12) return ' is-mid';
    return '';
  }
  function insPadHtml() {
    var raw = String(inscription || '').trim();
    var shown = raw || 'Ваш текст';
    var circle = isBoardInscription();
    return '<div class="ins-stage' + (circle ? ' is-circle' : '') + '">' +
      '<div class="ins-live' + (raw ? ' is-filled' : ' is-empty') + '" aria-hidden="true">' +
      '<img class="ins-live-foil" src="' + insPreviewSrc() + '" alt="" width="560" height="560" decoding="async"/>' +
      '<span class="ins-live-text' + insLiveSizeClass(raw) + '"><span class="ins-live-ink">' + esc(shown) + '</span></span>' +
      '</div>' +
      '<label class="client-ins' + (raw ? ' is-filled' : '') + '">' +
      '<input value="' + esc(inscription) + '" maxlength="40" data-act="inscription" placeholder="Напишите здесь" inputmode="text" autocomplete="off"/>' +
      '</label>' +
      '</div>';
  }
  function keepBlockOnScreen(block, mutate) {
    if (!block) {
      mutate();
      return;
    }
    var top = block.getBoundingClientRect().top;
    mutate();
    var delta = block.getBoundingClientRect().top - top;
    if (delta) window.scrollTo(0, (window.scrollY || window.pageYOffset || 0) + delta);
  }
  function collapseInscriptionStep() {
    if (!useMobileFlow() || !root || !inscriptionOk()) return false;
    var block = root.querySelector('#client-ins');
    if (!block || !block.querySelector('.ins-stage')) return false;
    keepBlockOnScreen(block, function () {
      var hint = block.querySelector('.client-digit-picked');
      var stage = block.querySelector('.ins-stage');
      if (hint) hint.remove();
      if (stage) stage.remove();
      block.insertAdjacentHTML('beforeend', insCompactHtml());
      block.classList.add('is-done');
      block.classList.remove('is-next');
      wire(block);
      markClientNext();
      refreshTotals();
    });
    return true;
  }
  function insCompactHtml() {
    var raw = String(inscription || '').trim();
    if (!raw) return '';
    var circle = isBoardInscription();
    return '<div class="ins-picked-card' + (circle ? ' is-circle' : '') + '">' +
      '<div class="ins-picked-foil" aria-hidden="true">' +
      '<img class="ins-live-foil" src="' + insPreviewSrc() + '" alt="" width="560" height="560" decoding="async"/>' +
      '</div>' +
      '<div class="ins-picked-meta"><strong>' + esc(raw) + '</strong><span>' + insCopy().place + '</span></div>' +
      '<button type="button" class="digit-picked-edit" data-act="ins-edit">Изменить</button>' +
      '</div>';
  }
  function digitsCompactHtml() {
    var list = pickedDigitList();
    if (!list.length) return '';
    var label = list.length >= 2 ? (list[0] + list[1]) : list[0];
    var faces = list.map(function (d) {
      return '<span class="digit-picked-face" aria-hidden="true">' +
        '<img class="digit-clay" src="icons/digits/on-' + d + '.webp?v=1" alt="" width="120" height="120" decoding="async"/>' +
        '</span>';
    }).join('');
    return '<div class="digit-picked-card">' +
      '<div class="digit-picked-row" aria-label="Выбрано: ' + esc(label) + '">' + faces + '</div>' +
      '<div class="digit-picked-meta"><strong>' + esc(label) + '</strong><span>на композиции</span></div>' +
      '<button type="button" class="digit-picked-edit" data-act="digits-edit">Изменить</button>' +
      '</div>';
  }
  function applyDigitTap(v) {
    v = String(v);
    if (effDigits() < 2) {
      digit = digit === v ? '' : v;
      digit2 = '';
    } else if (!digit) {
      digit = v;
    } else if (!digit2) {
      digit2 = v;
    } else if (v === digit || v === digit2) {
      digit2 = '';
    } else {
      digit2 = v;
    }
    var key = (effDigits() >= 2 && digit && digit2) ? (digit + digit2) : digit;
    if (!(p.digit_images && key && p.digit_images[key])) imgIdx = 0;
    clearFlowEditIf(digit2 ? 'digit2' : 'digit1');
    if (digitsOk()) digitEditOpen = false;
    render();
    afterDigitsMaybeScroll();
  }

  function storyHtml() {
    return '';
  }

  function clientNextId() {
    if (isDigitUnit()) return (p.has_digit_choice && !digitsOk()) ? 'client-digits' : '';
    if (!digitsOk()) return 'client-digits';
    if (isGenderProduct() && !genderReady()) return 'client-gender';
    if (surpriseNeedsOptions() && !surpriseReady()) return 'client-surprise';
    if (isHenParty() && !henMainText()) return 'client-hen-main';
    if (isHenParty() && !henHeartText()) return 'client-hen-heart';
    if (!inscriptionOk()) return 'client-ins';
    if (isUnit()) return '';
    if (!fulfillment) return 'client-ful';
    if (!fulfillmentOk()) return 'client-addr';
    if (!whenOk()) return 'client-when';
    if (!phoneOk()) return 'client-contact';
    return '';
  }

  function markClientNext() {
    if (!useMobileFlow()) return;
    var nid = clientNextId();
    root.querySelectorAll('.client-block.is-next').forEach(function (b) {
      b.classList.remove('is-next');
    });
    if (!nid) return;
    var nb = root.querySelector('#' + nid);
    if (nb) nb.classList.add('is-next');
  }

  /** Progressive mobile form: only current + completed steps are visible. */
  function clientStepVisible(id) {
    if (id === 'client-qty') return (isUnit() && !isBubbleUnit() && !isNamedUnit() && !isPrintedDigit() && (!isDigitUnit() || !p.has_digit_choice)) || (isPerMeter() && !isUnit());
    if (id === 'client-digits') return !!(p && p.has_digit_choice);
    if (id === 'client-ins') return wantsInscription() && digitsOk();
    if (id === 'client-hen-main') return isHenParty() && digitsOk();
    if (id === 'client-hen-heart') return isHenParty() && digitsOk();
    if (surpriseNeedsOptions() && !surpriseReady() && (id === 'client-ful' || id === 'client-addr' || id === 'client-when' || id === 'client-contact')) return false;
    if (isGenderProduct() && !genderReady() && (id === 'client-ful' || id === 'client-addr' || id === 'client-when' || id === 'client-contact')) return false;
    if (isHenParty() && !henReady() && (id === 'client-ful' || id === 'client-addr' || id === 'client-when' || id === 'client-contact')) return false;
    if (id === 'client-rental') return !!(p && p.has_rental) && digitsOk();
    if (isUnit() && (id === 'client-ful' || id === 'client-addr' || id === 'client-when' || id === 'client-contact')) return false;
    if (id === 'client-ful') return digitsOk();
    if (id === 'client-addr') return digitsOk() && !!fulfillment && fulfillment !== 'pickup';
    if (id === 'client-when') return digitsOk();
    if (id === 'client-contact') return whenOk();
    return false;
  }

  function henPreviewHtml(which) {
    var name = which === 'heart' ? henHeartText() : henMainText();
    return '<div class="hen-preview' + (name ? ' is-filled' : '') + (name.length > 11 ? ' is-long' : '') + '">' +
      '<b>' + esc(henPhrase(which)) + '</b><span>' + esc(name || 'Фамилия') + '</span></div>';
  }
  function henSurnameBlock(which, client) {
    var heart = which === 'heart';
    var value = heart ? surnameHeart : surnameMain;
    var filled = heart ? !!henHeartText() : !!henMainText();
    var label = heart ? 'Фамилия на сердце' : 'Фамилия на большом шаре';
    var hint = heart ? 'Новая — после свадьбы' : 'Девичья — с ней прощаемся';
    var act = heart ? 'hen-heart' : 'hen-main';
    var wait = heart && !henMainText();
    var field = '<input value="' + esc(value) + '" maxlength="24" data-act="' + act + '" placeholder="' + (heart ? 'Например, Петрова' : 'Например, Иванова') + '" inputmode="text" autocomplete="off" aria-label="' + label + '. ' + hint + '"' + (wait ? ' disabled' : '') + '/>';
    if (!client) {
      return '<label class="config-input hen-field' + (filled ? ' is-filled' : '') + '"><span>' + label + '</span>' +
        '<small class="hen-hint">' + hint + '</small>' +
        henPreviewHtml(which) +
        (heart ? '<small class="hen-wait"' + (wait ? '' : ' hidden') + '>Сначала фамилия на большом шаре</small>' : '') +
        field + '</label>';
    }
    var id = heart ? 'client-hen-heart' : 'client-hen-main';
    var nid = clientNextId();
    return '<section class="client-block' + (nid === id ? ' is-next' : filled ? ' is-done' : '') + '" id="' + id + '">' +
      '<h3 class="client-block-title">' + label + '</h3>' +
      '<small class="hen-hint">' + hint + '</small>' +
      henPreviewHtml(which) +
      (heart ? '<small class="hen-wait"' + (wait ? '' : ' hidden') + '>Сначала фамилия на большом шаре</small>' : '') +
      '<label class="client-ins' + (filled ? ' is-filled' : '') + '">' + field + '</label></section>';
  }
  function clientOrderHtml() {
    if (!useMobileFlow() && !isBubbleUnit() && !isNamedUnit()) return '';
    var H = effDelta();
    var B = canAdd();
    var U = effDigits();
    var ready = isOrderReady();
    var next = clientNextId();
    var html = '<div class="client-order">';

    if (isPrintedDigit()) {
      html += '<section class="client-block" id="client-qty">' +
        '<button type="button" class="button product-unit-add" data-act="unit-add">В набор</button>' +
        '</section>';
    } else if (clientStepVisible('client-qty')) {
      html += '<section class="client-block" id="client-qty">' +
        '<h3 class="client-block-title">' + (isPerMeter() ? 'Длина' : 'Количество') + '</h3>' +
        qtyStepperHtml() +
        (isFlowerBouquet()
          ? (flowerSumHtml() ? '<p class="flower-qty-sum">' + flowerSumHtml() + '</p>' : '')
          : (isPerMeter() && !isUnit()
            ? '<p class="flower-qty-sum"><strong>' + goodsPrice().toLocaleString('ru-RU') + ' ₽</strong><small>' + qty + ' м</small></p>'
            : '<button type="button" class="button product-unit-add" data-act="unit-add">В набор</button>')) +
        '</section>';
    }

    if (clientStepVisible('client-digits')) {
      html += '<section class="client-block' + (next === 'client-digits' ? ' is-next' : digitsOk() ? ' is-done' : '') + '" id="client-digits">' +
        '<h3 class="client-block-title">Цифры на композиции</h3>';
      if (showDigitPad()) {
        html += '<p class="client-digit-picked">' + esc(digit
          ? ('Выбрано: ' + ((U >= 2 && digit2) ? (digit + digit2) : digit))
          : (U === 2 ? 'Выберите обе цифры' : 'Выберите цифру')) + '</p>';
        html += storyDigitsPad();
      } else {
        html += digitsCompactHtml();
      }
      if (isDigitUnit() && digitsOk()) {
        html += '<button type="button" class="button product-unit-add" data-act="unit-add">В набор</button>';
      }
      var showDigitDelta = digitsOk() ? (canAdd() && H === 0) : (!(U === 2 && digit) && (canAdd() || canRemove()) && !!digit);
      if (showDigitDelta) {
        html += '<div class="client-delta order-story-delta client-delta-compact">' +
          '<button type="button" class="' + (H === 0 ? 'selected' : '') + '" data-act="delta" data-v="0" aria-pressed="' + (H === 0) + '"><strong>' + (B ? '1' : '2') + '</strong><small>' + (B ? 'как на фото' : 'две') + '</small></button>' +
          (B
            ? '<button type="button" class="' + (H === 1 ? 'selected' : '') + '" data-act="delta" data-v="1" aria-pressed="' + (H === 1) + '"><strong>2</strong><small>+900 ₽</small></button>'
            : '<button type="button" class="' + (H === -1 ? 'selected' : '') + '" data-act="delta" data-v="-1" aria-pressed="' + (H === -1) + '"><strong>1</strong><small>−900 ₽</small></button>') +
          '</div>';
      }
      html += '</section>';
    }

    if (isGenderProduct()) {
      html += '<section class="client-block' + (next === 'client-gender' ? ' is-next' : genderReady() ? ' is-done' : '') + '" id="client-gender">' +
        '<h3 class="client-block-title">Начинка</h3>' +
        '<p class="client-digit-picked">' + esc(genderLabel() ? ('Выбрано: ' + genderLabel()) : 'Розовая или голубая') + '</p>' +
        genderOptionsHtml() +
        '</section>';
    }

    if (surpriseNeedsOptions()) {
      html += '<section class="client-block' + (next === 'client-surprise' ? ' is-next' : surpriseReady() ? ' is-done' : '') + '" id="client-surprise">' +
        '<h3 class="client-block-title">Шар</h3>' +
        surpriseOptionsHtml() +
        '</section>';
    }

    if (clientStepVisible('client-hen-main')) html += henSurnameBlock('main', true);
    if (clientStepVisible('client-hen-heart')) html += henSurnameBlock('heart', true);

    if (clientStepVisible('client-ins')) {
      if (isNamedUnit()) {
        html += '<section class="client-block" id="client-ins">' +
          bubbleVinylRow('Цвет надписи', BUBBLE_INK, bubbleInk, 'bubble-ink') +
          '<label class="client-ins' + (inscriptionOk() ? ' is-filled' : '') + '">' +
          '<span class="client-digit-label">Ваша надпись</span>' +
          '<input value="' + esc(inscription) + '" maxlength="60" data-act="inscription" placeholder="Ваш текст" inputmode="text" autocomplete="off"' + bubbleInkInputAttr() + '/>' +
          '</label>' +
          '<button type="button" class="button product-unit-add" data-act="unit-add">В набор</button></section>';
      } else if (isBubbleUnit()) {
        html += '<section class="client-block" id="client-ins">' +
          bubbleOptionsHtml() +
          '<label class="client-ins bubble-ins' + (inscriptionOk() ? ' is-filled' : '') + '">' +
          '<span class="client-digit-label">Надпись</span>' +
          bubbleInkPreviewHtml() +
          '<input value="' + esc(inscription) + '" maxlength="60" data-act="inscription" placeholder="С Днём рождения!" inputmode="text" autocomplete="off"' + bubbleInkInputAttr() + '/>' +
          '</label></section>';
      } else {
        html += '<section class="client-block' + (next === 'client-ins' ? ' is-next' : inscriptionOk() ? ' is-done' : '') + '" id="client-ins">' +
          '<h3 class="client-block-title">' + insCopy().title + '</h3>';
        if (showInsPad()) {
          html += '<p class="client-digit-picked">' + (inscriptionOk() ? 'Можно поменять' : insCopy().hint) + '</p>' +
            insPadHtml();
        } else {
          html += insCompactHtml();
        }
        html += '</section>';
      }
    }

    if (clientStepVisible('client-rental')) {
      html += '<section class="client-block client-info" id="client-rental"><h3 class="client-block-title">Аренда</h3>' +
        '<p class="client-rental"><strong>' + esc(p.rental_item || 'элемент фотозоны') + '</strong> · до ' + (p.rental_days || 3) + ' суток</p></section>';
    }

    if (clientStepVisible('client-ful')) {
      html += '<section class="client-block' + (next === 'client-ful' ? ' is-next' : fulfillment ? ' is-done' : '') + '" id="client-ful">' +
        '<h3 class="client-block-title">Как получить</h3>';
      if (showFulPad()) {
        html += '<p class="client-digit-picked">' + (fulfillment ? 'Можно поменять' : 'Выберите, как получить') + '</p>' +
          studioMapsLinkHtml('pickup-studio--hint') +
          fulPadHtml();
      } else {
        html += fulCompactHtml();
      }
      html += '</section>';
    }

    if (clientStepVisible('client-addr')) {
      html += '<section class="client-block' + (next === 'client-addr' ? ' is-next' : addressOk() ? ' is-done' : '') + '" id="client-addr">' +
        '<h3 class="client-block-title">Адрес</h3>' +
        '<label class="client-ins' + (addressOk() ? ' is-filled' : '') + '">' +
        '<input value="' + esc(address) + '" maxlength="140" data-act="address" placeholder="' + (fulfillment === 'armavir' ? 'Улица, дом, квартира' : 'Населённый пункт и адрес') + '"/>' +
        '</label></section>';
    }

    if (clientStepVisible('client-when')) {
      html += '<section class="client-block client-when' + (next === 'client-when' ? ' is-next' : whenOk() ? ' is-done' : '') + '" id="client-when">' +
        '<h3 class="client-block-title">Дата и время</h3>';
      if (showWhenPad()) {
        html += '<p class="client-digit-picked">' + (whenOk() ? 'Можно поменять' : 'Выберите дату и время') + '</p>' +
          whenPadHtml();
      } else {
        html += whenCompactHtml();
      }
      html += '</section>';
    }

    if (clientStepVisible('client-contact')) {
      html += '<section class="client-block client-contact' + (next === 'client-contact' ? ' is-next' : phoneOk() ? ' is-done' : '') + '" id="client-contact">' +
        '<h3 class="client-block-title">Контакт для заявки</h3>';
      if (showContactPad()) {
        html += '<p class="client-digit-picked">' + (phoneOk() ? 'Можно поменять' : 'Укажите телефон') + '</p>' +
          contactPadHtml();
      } else {
        html += contactCompactHtml();
      }
      html += '</section>';
    }

    html += '</div>';
    return html;
  }

  function summaryFlowHtml() {
    return clientOrderHtml();
  }

  function orderMessage() {
    if (!p) return '';
    var lines = [];
    if (p.has_digit_choice) {
      if (effDigits() === 1) lines.push('Цифра: ' + digit);
      if (effDigits() === 2) lines.push('Цифры: ' + digit + ' и ' + digit2);
      if (canAdd()) lines.push('Вторая цифра: ' + (effDelta() === 1 ? 'добавить (+900 ₽)' : 'не добавлять'));
      if (canRemove()) lines.push('Вторая цифра: ' + (effDelta() === -1 ? 'убрать (-900 ₽)' : 'оставить как на фото'));
    }
    if (isGenderProduct()) lines.push('Начинка: ' + (genderLabel() || 'не выбрана'));
    if (isPerMeter()) lines.push('Длина: ' + qty + ' м');
    else if (isUnit()) lines.push('Количество: ' + qty + ' шт.');
    if (surpriseNeedsOptions()) {
      lines.push('Цвет шара: ' + (surpriseColor || 'не выбран'));
      lines.push('Надпись: ' + (String(inscription || '').trim() || 'не указана'));
      if (surpriseMoney()) {
        lines.push(surpriseBillsReady()
          ? ('Купюры: ' + surpriseBillLine())
          : 'Купюры: не выбраны');
      }
    } else if (isHenParty()) {
      lines.push('Большой шар: ' + henPhrase('main') + ' / ' + (henMainText() || 'не указана'));
      lines.push('Сердце: ' + henPhrase('heart') + ' / ' + (henHeartText() || 'не указана'));
    } else if (wantsInscription()) {
      var t = (p.inscription_price || 0) > 0 ? ' (+' + p.inscription_price + ' ₽)' : ' (входит в стоимость)';
      lines.push('Надпись: ' + (inscription.trim() ? inscription.trim() + t : 'не указана'));
    }
    if (p.has_rental) lines.push('Аренда: ' + (p.rental_item || 'арендный элемент уточнить') + ' — бесплатно до ' + (p.rental_days || 3) + ' суток, далее ' + (p.keep_price_delta || 500) + ' ₽/сутки');
    lines.push('Дата: ' + dateLabel());
    lines.push('Желаемое время: ' + (orderTime || 'уточнить'));
    var fmap = { pickup: 'самовывоз из студии, Заречная, 193 (Старая станица)', armavir: 'доставка по Армавиру (+' + cityRub() + ')', nearby: 'доставка за пределы Армавира (стоимость уточним при подтверждении заказа)' };
    lines.push('Получение: ' + (fulfillment ? fmap[fulfillment] : 'уточнить'));
    if (fulfillment && fulfillment !== 'pickup' && address.trim()) lines.push('Адрес: ' + address.trim());
    var note = String(orderNote || '').trim();
    if (note) lines.push('Комментарий: ' + note);
    var opts = lines.length ? '\n' + lines.join('\n') : '';
    var cost = fulfillment === 'nearby'
      ? 'Предварительная стоимость: ' + (priceFrom() ? 'от ' : '') + total().toLocaleString('ru-RU') + ' ₽ + доставка.'
      : (priceFrom() ? 'Ориентировочная стоимость: от' : 'Стоимость:') + ' ' + total().toLocaleString('ru-RU') + ' ₽.';
    // Контакты клиента (если заполнены в форме)
    var clientLines = [];
    var clientName = String(customerName || '').trim();
    var clientPhone = String(customerPhone || '').trim();
    if (clientName) clientLines.push('Имя: ' + clientName);
    if (clientPhone) clientLines.push('Телефон: ' + clientPhone);
    var clientBlock = clientLines.length ? '\n' + clientLines.join('\n') : '';
    // OG План Б: /p/<slug>.html — статика с og:* для мессенджеров (серые облака CF)
    return 'Здравствуйте! Хочу заказать «' + p.title + '», артикул ' + p.sku + '.' + opts + '\n' + cost + clientBlock + '\nКарточка: https://vigsharm.ru/p/' + encodeURIComponent(canonicalSlug()) + '.html';
  }

  function contactFieldsHtml() {
    return '<label class="client-ins' + (phoneOk() ? ' is-filled' : '') + '">' +
      '<span class="client-digit-label">Телефон</span>' +
      '<input value="' + esc(customerPhone) + '" data-act="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="17" pattern="[0-9+()\\-\\s]*" placeholder="+7 928 000-00-00"/>' +
      '</label>' +
      '<label class="client-ins' + (String(customerName || '').trim() ? ' is-filled' : '') + '" style="margin-top:10px">' +
      '<span class="client-digit-label">Имя <small style="font-weight:600;color:#9a9aa3">(необязательно)</small></span>' +
      '<input value="' + esc(customerName) + '" data-act="name" type="text" autocomplete="name" maxlength="80" placeholder="Как к вам обратиться"/>' +
      '</label>' +
      '<label class="client-ins' + (String(orderNote || '').trim() ? ' is-filled' : '') + '" style="margin-top:10px">' +
      '<span class="client-digit-label">Комментарий <small style="font-weight:600;color:#9a9aa3">(необязательно)</small></span>' +
      '<textarea data-act="note" maxlength="200" rows="2" placeholder="' + esc(orderNotePlaceholder()) + '">' + esc(orderNote) + '</textarea>' +
      '</label>' +
      giftInsideCommentHintHtml() +
      '<input class="order-hp" tabindex="-1" autocomplete="off" data-act="hp" value="' + esc(honeypot) + '" aria-hidden="true"/>' +
      privacyNoteHtml();
  }

  function orderAltHtml() {
    if (!isOrderReady()) return '';
    var msg = encodeURIComponent(orderMessage());
    return '<p class="order-alt-contacts">Или написать: ' +
      '<a href="https://wa.me/' + PHONE + '?text=' + msg + '" target="_blank" rel="noreferrer" data-act="flow-msg" data-msg="wa">WhatsApp</a> · ' +
      '<a href="' + TG_URL + '?text=' + msg + '" target="_blank" rel="noreferrer" data-act="flow-msg" data-msg="tg">Telegram</a> · ' +
      '<a href="' + MAX_URL + '" target="_blank" rel="noreferrer" data-act="flow-msg" data-msg="max">MAX</a> · ' +
      '<a href="tel:+' + PHONE + '">позвонить</a></p>';
  }

  function saveDraft() {
    if (!slug || !draftReady) return;
    try {
      localStorage.setItem('vigsharm_order_draft_' + slug, JSON.stringify({
        digit: digit, additionalDigit: digit2, digitCountChange: digitDelta,
        inscription: inscription, surnameMain: surnameMain, surnameHeart: surnameHeart, orderDate: orderDate, orderTime: orderTime,
        fulfillment: fulfillment, address: address, quantity: qty,
        customerPhone: customerPhone, customerName: customerName, orderNote: orderNote,
        bubbleInk: bubbleInk, bubbleFill: bubbleFill, bubbleConfetti: bubbleConfetti,
        surpriseColor: surpriseColor, surpriseBill: surpriseBill, surpriseCustom: surpriseCustom, surpriseMix: surpriseMix, surpriseBillNeed: surpriseBillNeed, genderFill: genderFill, henReveal: henReveal
      }));
    } catch (e) {}
  }
  function loadDraft() {
    try {
      var d = JSON.parse(localStorage.getItem('vigsharm_order_draft_' + slug) || 'null');
      if (!d) {
        draftReady = true;
        return;
      }
      if (typeof d.digit === 'string') digit = d.digit;
      if (typeof d.additionalDigit === 'string') digit2 = d.additionalDigit;
      if (d.digitCountChange === -1 || d.digitCountChange === 0 || d.digitCountChange === 1) {
        digitDelta = d.digitCountChange;
        deltaAck = true;
      }
      if (typeof d.digit === 'string' && d.digit) deltaAck = true;
      if (typeof d.inscription === 'string') inscription = d.inscription;
      if (typeof d.surnameMain === 'string') surnameMain = d.surnameMain;
      if (typeof d.surnameHeart === 'string') surnameHeart = d.surnameHeart;
      if (typeof d.orderDate === 'string' && d.orderDate >= todayMin) orderDate = d.orderDate;
      if (typeof d.orderTime === 'string') orderTime = d.orderTime;
      if (['', 'pickup', 'armavir', 'nearby'].indexOf(d.fulfillment || '') >= 0) fulfillment = d.fulfillment || '';
      if (typeof d.address === 'string') address = d.address;
      if (typeof d.quantity === 'number') qty = Math.max(1, Math.min(100, d.quantity));
      if (typeof d.customerPhone === 'string') customerPhone = d.customerPhone;
      if (typeof d.customerName === 'string') customerName = d.customerName;
      if (typeof d.orderNote === 'string') orderNote = d.orderNote.slice(0, 200);
      if (typeof d.bubbleInk === 'string') bubbleInk = d.bubbleInk;
      if (typeof d.bubbleFill === 'string') bubbleFill = d.bubbleFill;
      if (typeof d.bubbleConfetti === 'string') bubbleConfetti = d.bubbleConfetti;
      if (typeof d.surpriseColor === 'string') surpriseColor = d.surpriseColor;
      surpriseCustom = d.surpriseCustom === true;
      surpriseMix = emptySurpriseMix();
      surpriseBill = 0;
      surpriseBillNeed = SURPRISE_MIX_TOTAL;
      if (surpriseBillNeedOk(d.surpriseBillNeed)) surpriseBillNeed = Number(d.surpriseBillNeed);
      if (surpriseCustom) {
        var restoredTotal = 0;
        if (d.surpriseMix && typeof d.surpriseMix === 'object') {
          SURPRISE_MIX_BILLS.forEach(function (denom) {
            var count = Math.max(0, Math.min(surpriseBillNeed, Number(d.surpriseMix[denom]) || 0));
            if (restoredTotal + count > surpriseBillNeed) count = surpriseBillNeed - restoredTotal;
            surpriseMix[denom] = count;
            restoredTotal += count;
          });
        } else if (SURPRISE_MIX_BILLS.indexOf(Number(d.surpriseBill)) >= 0) {
          surpriseMix[Number(d.surpriseBill)] = surpriseBillNeed;
        }
      } else if (SURPRISE_BILLS.indexOf(Number(d.surpriseBill)) >= 0) {
        surpriseBill = Number(d.surpriseBill);
      }
      if (d.genderFill === 'girl' || d.genderFill === 'boy') genderFill = d.genderFill;
      if (d.henReveal === 'inside') henReveal = 'inside';
      draftRestored = true;
    } catch (e) {}
    draftReady = true;
  }
  function pushRecent() {
    if (!p) return;
    try {
      var arr = JSON.parse(localStorage.getItem('vigsharm_recent_products') || '[]');
      arr = (Array.isArray(arr) ? arr : []).filter(function (x) { return Number.isInteger(x); });
      localStorage.setItem('vigsharm_recent_products', JSON.stringify([p.id].concat(arr.filter(function (x) { return x !== p.id; })).slice(0, 8)));
    } catch (e) {}
  }

  function relatedSectionHtml() {
    if (!p) return '';
    if (useMobileFlow() && !isOrderReady() && !isUnit()) return '';
    var rel = related();
    return '<section class="related-products"><div class="related-products-heading"><div>' +
      '<h2>' + (rel.length ? 'Похожие композиции' : 'Нужен другой вариант?') + '</h2>' +
      '</div>' +
      '<div class="related-products-actions"><a href="catalog.html?max=' + p.price + '">Не дороже ' + Number(p.price).toLocaleString('ru-RU') + ' ₽</a><a href="catalog.html">Весь каталог</a></div></div>' +
      (rel.length
        ? '<div class="related-products-grid">' + rel.map(function (o, i) {
          var k = (window.vigCatalogThumb ? window.vigCatalogThumb(o) : '') ||
            (window.vigGridPhoto ? window.vigGridPhoto(o) : '') || o.thumb_photo || (o.image_keys && o.image_keys[0]) || '';
          var img = k ? '<img src="' + window.vigImage(k, 480) + '" data-key="' + esc(k) + '" alt="' + esc(o.title) + '" loading="lazy" decoding="async" width="480" height="480"/>' : '';
          var heroSrc = window.vigHeroSrc ? window.vigHeroSrc(o) : '';
          var heroAttr = heroSrc ? ' data-hero="' + esc(heroSrc) + '"' : '';
          return '<a class="catalog-card color-' + ((i + 1) % 5) + '" href="product.html?slug=' + encodeURIComponent(o.slug || o.id) + '"' + heroAttr + ' aria-label="Подробнее: ' + esc(o.title) + '">' +
            '<span class="catalog-card-image">' + img + '</span>' +
            '<span class="catalog-card-copy"><small>' + esc((!o.category || o.category === 'Универсальные') ? 'Композиция' : o.category) + '</small><strong>' + esc(o.title) + '</strong>' +
            '<b><em>' + Number(o.price).toLocaleString('ru-RU') + ' ₽</em><span class="related-cta">Подробнее</span></b></span></a>';
        }).join('') + '</div>'
        : '<div class="related-custom-card"><div><strong>Сделаем под ваш праздник</strong><p>Напишите повод и бюджет — предложим идеи.</p></div><button type="button" data-act="order">Обсудить идею</button></div>') +
      '</section>';
  }
  function paintRelated() {
    if (!p || !root) return;
    var html = relatedSectionHtml();
    if (!html) return;
    var current = root.querySelector('.related-products');
    if (current) {
      current.outerHTML = html;
      return;
    }
    var bar = root.querySelector('.mobile-order-bar');
    var main = root.querySelector('.product-page');
    if (bar) bar.insertAdjacentHTML('beforebegin', html);
    else if (main) main.insertAdjacentHTML('beforeend', html);
  }

  function related() {
    if (!p || !allProducts.length) return [];
    var mine = {};
    [p.category].concat(p.tags || []).filter(Boolean).forEach(function (t) { mine[t] = 1; });
    var myChar = String(p.character_name || p.character || '').trim().toLowerCase().replace(/ё/g, 'е');
    var myAge = String(p.age_group || '').trim();
    var mySeries = String(p.series_name || '').trim().toLowerCase();
    var myPrice = Number(p.price) || 0;
    var viewingUnit = isUnit();

    function relatedIsUnit(o) {
      var cat = o.category || '';
      var tags = o.tags || [];
      if (cat === 'Шары поштучно' || tags.indexOf('Шары поштучно') >= 0) return true;
      return !!(o.client_options && o.client_options.unit_type);
    }
    function charOf(o) {
      return String(o.character_name || o.character || '').trim().toLowerCase().replace(/ё/g, 'е');
    }
    function score(o) {
      var s = 0;
      if (o.category === p.category) s += 12;
      s += [o.category].concat(o.tags || []).filter(function (t) { return mine[t]; }).length * 4;
      var och = charOf(o);
      if (myChar && och && (och === myChar || och.indexOf(myChar) >= 0 || myChar.indexOf(och) >= 0)) s += 22;
      else if (myChar) {
        var title = String(o.title || '').toLowerCase().replace(/ё/g, 'е');
        if (title.indexOf(myChar) >= 0) s += 14;
      }
      if (myAge && o.age_group === myAge) s += 10;
      if (mySeries && String(o.series_name || '').trim().toLowerCase() === mySeries) s += 10;
      s += Math.max(0, 8 - Math.abs((Number(o.price) || 0) - myPrice) / 500);
      /* Looking at a composition — prefer other compositions over piece balloons */
      if (!viewingUnit && relatedIsUnit(o)) s -= 16;
      return s;
    }
    return allProducts
      .filter(function (o) { return o.id !== p.id; })
      .sort(function (a, b) {
        var d = score(b) - score(a);
        if (d) return d;
        return Math.abs((Number(a.price) || 0) - myPrice) - Math.abs((Number(b.price) || 0) - myPrice);
      })
      .slice(0, 3);
  }

  /* ---------------- OG / Schema.org sync ---------------- */

  function setMeta(attr, val, content) {
    var sel = 'meta[' + attr + '="' + val + '"]';
    var el = document.querySelector(sel);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, val);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  function syncMetaTags() {
    if (!p) return;

    var title = pageTitle();

    // Description: short_description → первый абзац description → fallback
    var rawDesc = String(p.short_description || p.description || '').trim();
    var firstLine = rawDesc.split(/\n+/)[0].trim();
    var desc = (firstLine.length > 20 ? firstLine : rawDesc).slice(0, 160)
      || (p.title + ' — заказать воздушные шары в Армавире от студии Вигшарм.');

    // Изображение: главный ключ → Cloudinary URL
    var imgKey = mainImageKey();
    var imgUrl = imgKey
      ? window.vigImage(imgKey, 1200)
      : 'https://vigsharm.ru/images/hero-balloon-character-party.webp';

    var slug_ = canonicalSlug();
    var pageUrl = slug_
      ? 'https://vigsharm.ru/product.html?slug=' + encodeURIComponent(slug_)
      : 'https://vigsharm.ru/product.html';

    // --- Open Graph ---
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:image', imgUrl);
    setMeta('property', 'og:image:alt', String(p.title));
    setMeta('property', 'og:image:width', '1200');
    setMeta('property', 'og:image:height', '1200');
    setMeta('property', 'og:url', pageUrl);
    setMeta('property', 'og:type', 'product');
    setMeta('property', 'product:price:amount', String(p.price));
    setMeta('property', 'product:price:currency', 'RUB');

    // --- meta description ---
    setMeta('name', 'description', desc);

    // --- canonical ---
    var canon = document.querySelector('link[rel="canonical"]');
    if (canon) canon.href = pageUrl;

    // --- JSON-LD Product ---
    var ldId = 'vig-product-ld';
    var existing = document.getElementById(ldId);
    if (existing) existing.remove();
    var ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.id = ldId;
    var availability = p.available_on_request
      ? 'https://schema.org/PreOrder'
      : 'https://schema.org/InStock';
    // priceValidUntil: +30 дней от текущей даты
    var expire = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      'name': p.title,
      'image': imgUrl,
      'description': desc,
      'sku': String(p.sku || p.id || ''),
      'brand': { '@type': 'Brand', 'name': 'Вигшарм' },
      'offers': {
        '@type': 'Offer',
        'url': pageUrl,
        'price': p.price,
        'priceCurrency': 'RUB',
        'availability': availability,
        'priceValidUntil': expire,
        'seller': { '@type': 'Organization', 'name': 'Вигшарм' }
      }
    });
    document.head.appendChild(ld);
  }

  /* ---------------- render ---------------- */

  var HEN_CONFETTI = ['#f4a7bd', '#e57f9f', '#d8ac5c', '#f1d58e', '#ffffff', '#c7a3d9', '#fbd3dd'];
  /** Шар надувается и лопается поверх уже показанного сердца; сцена удаляется сама. */
  function playHenPop(gal) {
    if (!gal) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var old = gal.querySelector('.hen-scene');
    if (old) old.remove();
    var size = gal.clientWidth || 360;
    var scene = document.createElement('div');
    scene.className = 'hen-scene';
    scene.setAttribute('aria-hidden', 'true');
    var ball = document.createElement('img');
    ball.className = 'hen-scene-ball is-ready';
    ball.alt = '';
    ball.src = window.vigImage ? window.vigImage(mainImageKey(), 1200) : mainImageKey();
    scene.appendChild(ball);
    var flash = document.createElement('i');
    flash.className = 'hen-flash';
    scene.appendChild(flash);
    var scale = Math.max(0.8, size / 420);
    for (var i = 0; i < 60; i++) {
      var c = document.createElement('i');
      var ang = Math.random() * Math.PI * 2;
      var dist = size * (0.18 + Math.random() * 0.36);
      var w = (7 + Math.random() * 8) * scale;
      c.className = 'hen-confetti' + (i % 3 === 0 ? ' is-dot' : '');
      c.style.setProperty('--x', (Math.cos(ang) * dist).toFixed(1) + 'px');
      c.style.setProperty('--y', (Math.sin(ang) * dist * 0.8 - size * 0.08).toFixed(1) + 'px');
      c.style.setProperty('--fall', (size * (0.25 + Math.random() * 0.35)).toFixed(1) + 'px');
      c.style.setProperty('--r', ((Math.random() - 0.5) * 900).toFixed(0) + 'deg');
      c.style.setProperty('--d', (Math.random() * 0.12).toFixed(2) + 's');
      c.style.width = w.toFixed(1) + 'px';
      c.style.height = (i % 3 === 0 ? w : w * (1.6 + Math.random())).toFixed(1) + 'px';
      c.style.background = HEN_CONFETTI[i % HEN_CONFETTI.length];
      scene.appendChild(c);
    }
    gal.classList.remove('is-hen-pop');
    void gal.offsetWidth;
    gal.classList.add('is-hen-pop');
    gal.appendChild(scene);
    setTimeout(function () {
      if (scene.parentNode) scene.remove();
      gal.classList.remove('is-hen-pop');
    }, 2200);
  }
  function henRevealRowHtml() {
    var insideKey = henInsidePhoto();
    if (!insideKey) return '';
    var main = mainImageKey();
    function btn(value, label, key) {
      var on = value === 'inside' ? henReveal === 'inside' : henReveal !== 'inside';
      var src = window.vigImage ? window.vigImage(key, 320) : key;
      return '<button type="button" class="' + (on ? 'selected' : '') + '" data-act="hen-reveal" data-v="' + value + '" aria-pressed="' + on + '">' +
        '<img src="' + esc(src) + '" alt="" width="320" height="320" decoding="async"/>' +
        '<span>' + label + '</span></button>';
    }
    return '<div class="hen-reveal-row" role="group" aria-label="Шар и то, что внутри">' +
      btn('', 'Шар', main) + btn('inside', 'Внутри', insideKey) + '</div>';
  }
  function render() {
    if (!p) return;
    if (isNamedUnit() && !bubbleInk) bubbleInk = namedInkTone() === 'dark' ? 'чёрный' : 'белый';
    if (!henInsidePreloaded && henInsidePhoto() && window.vigImage && typeof Image !== 'undefined') {
      henInsidePreloaded = true;
      var henPre = new Image();
      henPre.src = window.vigImage(henInsidePhoto(), 1200);
    }
    if (!allowsPickup() && fulfillment === 'pickup') fulfillment = '';
    saveDraft();
    var keys = p.image_keys || [];
    if (imgIdx < 0 || imgIdx >= keys.length) imgIdx = 0;
    var galleryKey = resolveGalleryKey();
    var mainKey = mainImageKey();
    var stepNums = classicStepNums();
    var needDigit = pickHints && p.has_digit_choice && !digitsOk();
    var U = effDigits(), H = effDelta();

    var paramsDetails = '';
    if (isUnit() || p.has_digit_choice) {
      var inner = '';
      if (isUnit() && !isDigitUnit() && !isBubbleUnit() && !isNamedUnit()) {
        inner += '<div class="config-input"><span>' + (isPerMeter() ? 'Длина арки' : 'Количество') + '</span>' +
          qtyStepperHtml() + '</div>';
      }
      if (p.has_digit_choice && U >= 1) {
        if (showDigitPad()) {
          inner += '<fieldset class="' + (needDigit ? 'needs-pick' : '') + '"><legend>Какая цифра нужна?</legend>' +
            storyDigitsPad() + '</fieldset>';
        } else {
          inner += digitsCompactHtml();
        }
        if (p.digit_count_locked || p.is_floor_composition) {
          inner += '<p class="digit-count-note">' + (U === 2
            ? 'В этой композиции две цифры — выберите обе. Количество менять нельзя.'
            : 'В этой композиции одна цифра. Количество менять нельзя.') + '</p>';
        }
      }
      if (canAdd() || canRemove()) {
        var B = canAdd();
        inner += '<fieldset><legend>' + (B ? 'Добавить вторую цифру?' : 'Оставить вторую цифру?') + '</legend><div class="digit-count-options">' +
          '<button type="button" class="' + (H === 0 ? 'selected' : '') + '" data-act="delta" data-v="0" aria-pressed="' + (H === 0) + '"><strong>' + (B ? 'Нет, оставить одну' : 'Да, оставить две') + '</strong><small>Без доплаты</small></button>' +
          (B ? '<button type="button" class="' + (H === 1 ? 'selected' : '') + '" data-act="delta" data-v="1" aria-pressed="' + (H === 1) + '"><strong>Да, добавить вторую</strong><small>+900 ₽</small></button>' : '') +
          (!B ? '<button type="button" class="' + (H === -1 ? 'selected' : '') + '" data-act="delta" data-v="-1" aria-pressed="' + (H === -1) + '"><strong>Нет, оставить одну</strong><small>−900 ₽</small></button>' : '') +
          '</div><p class="digit-count-note">' + (B ? 'В гелиевую композицию можно добавить не более двух цифр.' : 'При отказе от второй цифры стоимость уменьшится на 900 ₽.') + '</p></fieldset>';
      }
      paramsDetails = '<section class="product-configurator product-step is-open" id="product-step-params" data-details="params">' +
        '<header class="config-title"><div><strong>' + classicStepTitle(stepNums.params || '1', 'Параметры') + '</strong><small>' + esc(paramsTitle()) + '</small></div></header>' +
        '<div class="product-step-content">' + inner + '</div></section>';
    }

    var inscriptionDetails = '';
    if (!isUnit() && wantsInscription()) {
      inscriptionDetails = '<section class="product-configurator product-step is-open" id="product-step-inscription" data-details="inscription">' +
        '<header class="config-title"><div><strong>' + esc(classicStepTitle(stepNums.inscription, insCopy().title)) + '</strong><small>' + esc(inscriptionStepHint()) + '</small></div></header>' +
        '<div class="product-step-content">' +
        '<label class="config-input inscription-field' + (pickHints && !inscriptionOk() ? ' needs-pick' : '') + '">' +
        '<input value="' + esc(inscription) + '" maxlength="60" required aria-required="true" aria-label="' + esc(insCopy().field) + '" data-act="inscription" placeholder="Например: С Днём рождения!"/></label>' +
        '</div></section>';
    }

    var fulfilled = fulfillment;
    var extraOrderFields = '';
    if (isHenParty()) {
      extraOrderFields += henSurnameBlock('main', false) + henSurnameBlock('heart', false);
    }
    if (p.has_rental) {
      extraOrderFields += '<fieldset><legend>Условия аренды</legend><div class="config-choice selected"><span><strong>В аренду: ' + esc(p.rental_item || 'элемент фотозоны') + '</strong>' +
        '<small>Бесплатно до ' + (p.rental_days || 3) + ' суток. Далее — ' + Number(p.keep_price_delta != null ? p.keep_price_delta : 500).toLocaleString('ru-RU') + ' ₽/сутки.</small></span><b>включено</b></div></fieldset>';
    }
    var dateInner = extraOrderFields +
      '<div class="order-date-row" role="group" aria-label="Дата и время">' +
      '<div class="order-date-field">' + calendarHtml() + '</div>' +
      '<div class="order-time-field">' + timeHtml() + '</div></div>' +
      '<fieldset class="fulfillment-field' + (pickHints && !fulfilled ? ' needs-pick' : '') + '"><legend>Как получить</legend>' +
      studioMapsLinkHtml('pickup-studio--hint') +
      '<div class="fulfillment-options' + (allowsPickup() ? '' : ' is-delivery-only') + '">' +
      (allowsPickup()
        ? '<button type="button" class="' + (fulfilled === 'pickup' ? 'selected' : '') + '" data-act="ful" data-v="pickup" aria-label="Выбрать самовывоз, бесплатно" aria-pressed="' + (fulfilled === 'pickup') + '"><span class="ful-icon ful-pickup" aria-hidden="true"><img src="icons/ful-pickup.webp?v=4" alt="" width="40" height="40"/></span><strong>Самовывоз</strong><small>Бесплатно</small></button>'
        : '') +
      '<button type="button" class="' + (fulfilled === 'armavir' ? 'selected' : '') + '" data-act="ful" data-v="armavir" aria-label="Выбрать доставку по Армавиру, ' + cityRub() + '" aria-pressed="' + (fulfilled === 'armavir') + '"><span class="ful-icon ful-city" aria-hidden="true"><img src="icons/ful-city.webp?v=4" alt="" width="40" height="40"/></span><strong>По городу</strong><small>+' + cityRub() + '</small></button>' +
      '<button type="button" class="' + (fulfilled === 'nearby' ? 'selected' : '') + '" data-act="ful" data-v="nearby" aria-label="Выбрать доставку за город, стоимость рассчитывается отдельно" aria-pressed="' + (fulfilled === 'nearby') + '"><span class="ful-icon ful-far" aria-hidden="true"><img src="icons/ful-far.webp?v=4" alt="" width="40" height="40"/></span><strong>За город</strong><small>Рассчитаем</small></button>' +
      '</div></fieldset>' +
      (fulfilled && fulfilled !== 'pickup'
        ? '<label class="config-input' + (pickHints && !addressOk() ? ' needs-pick' : '') + '"><span>Адрес доставки</span><input value="' + esc(address) + '" maxlength="140" data-act="address" placeholder="' + (fulfilled === 'armavir' ? 'Улица, дом, квартира' : 'Населённый пункт и адрес') + '"/></label>'
        : '') +
      '<div class="order-contact-fields">' +
      '<label class="config-input' + (isOrderReady() && !phoneOk() ? ' needs-pick' : '') + '"><span>Телефон для заявки</span>' +
      '<input value="' + esc(customerPhone) + '" data-act="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="17" pattern="[0-9+()\\-\\s]*" placeholder="+7 928 000-00-00"/></label>' +
      '<label class="config-input"><span>Имя (необязательно)</span>' +
      '<input value="' + esc(customerName) + '" data-act="name" type="text" autocomplete="name" maxlength="80" placeholder="Как к вам обратиться"/></label>' +
      '<label class="config-input"><span>Комментарий (необязательно)</span>' +
      '<textarea data-act="note" maxlength="200" rows="2" placeholder="' + esc(orderNotePlaceholder()) + '">' + esc(orderNote) + '</textarea></label>' +
      giftInsideCommentHintHtml() +
      '<input class="order-hp" tabindex="-1" autocomplete="off" data-act="hp" value="' + esc(honeypot) + '" aria-hidden="true"/>' +
      privacyNoteHtml() +
      '</div>';

    var dp = digitDeltaPrice(), ip = inscriptionPrice(), yp = deliveryPrice(), billSum = surpriseBillSum(), T = total();
    var totalLabel = fulfilled === 'nearby' ? 'Предварительная стоимость' : (fulfilled ? 'Итого' : 'Цена композиции');
    var hasPriceExtras = ip > 0 || dp !== 0 || yp > 0 || billSum > 0 || fulfilled === 'nearby';
    var ready = isOrderReady();
    var orderBtn = orderCta('full');
    var mobileFlowOn = useMobileFlow();
    var pageClass = 'product-page' + (mobileFlowOn ? ' is-mobile-flow is-client-order' : '') + (isBubbleUnit() ? ' is-bubble-card' : '') + (isNamedUnit() ? ' is-named-card' : '') + (surpriseMoney() ? ' is-money-surprise' : '') + (mobileFlowOn && ready ? ' is-order-ready' : '');

    var desc = String(p.description || '').trim();
    var compItems = String(p.composition || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var leadText = p.short_description || (desc ? desc.split(/\n+/)[0] : '');
    var compositionHtml = compositionWorthShowing(compItems)
      ? ('<section class="product-page-description product-page-description--solo product-composition-inline" aria-label="Состав композиции"><article class="product-composition-card">' +
        '<p class="eyebrow">Что входит</p>' +
        '<h2>Состав</h2>' +
        '<div class="composition-list">' + compItems.map(function (t, i) {
          var label = String(t).replace(/[;.\s]+$/, '');
          return '<div class="composition-item tone-' + (i % 4) + '"><span class="comp-mark" aria-hidden="true">' + compIcon(label, i) + '</span><strong>' + esc(label) + '</strong></div>';
        }).join('') + '</div></article></section>')
      : '';
    var mobileBarActions = mobileBarActionsHtml(ready);

    root.innerHTML =
      '<main class="' + pageClass + '">' +
      '<nav class="product-page-toolbar" aria-label="Действия с композицией">' +
      '<a href="catalog.html"><span aria-hidden="true">←</span> Вернуться в каталог</a>' +
      '<button type="button" data-act="share"><span aria-hidden="true">↗</span>' +
      (shareState === 'shared' ? 'Отправлено ✓' : shareState === 'copied' ? 'Ссылка скопирована ✓' : shareState === 'failed' ? 'Не удалось скопировать' : 'Поделиться') + '</button></nav>' +
      '<section class="product-page-card"><div class="product-page-gallery">' +
      '<div class="product-page-main-image" role="button" aria-label="Фото композиции. Нажмите, чтобы увеличить" tabindex="0" data-gallery>' +
      galleryImgHtml(galleryKey || mainKey, p.title, 'fetchpriority="high" width="1200" height="1200"') +
      namedOverlayHtml() +
      '</div>' +
      henRevealRowHtml() +
      (keys.length > 1
        ? '<div class="product-gallery-controls"><button type="button" data-act="prev" aria-label="Предыдущая фотография">←</button><span role="status" aria-live="polite">Фото ' + (imgIdx + 1) + ' из ' + keys.length + '</span><button type="button" data-act="next" aria-label="Следующая фотография">→</button></div>' +
          '<div class="product-thumbnails" aria-label="Все фотографии товара">' +
          keys.map(function (k, i) {
            return '<button type="button" class="' + (imgIdx === i ? 'active' : '') + '" data-act="thumb" data-v="' + i + '" aria-label="Показать фотографию ' + (i + 1) + '" aria-pressed="' + (imgIdx === i) + '">' +
              galleryImgHtml(k, '', 'loading="lazy" width="160" height="160"', 320) + '</button>';
          }).join('') + '</div>'
        : '') +
      '</div><div class="product-page-info">' +
      '<div class="product-page-tags">' +
      '<span class="product-tag">' + esc((!p.category || p.category === 'Универсальные') ? 'Композиция' : p.category) + '</span>' +
      (p.available_on_request ? '<span class="product-tag product-tag-request">Под заказ</span>' : '') +
      (p.needs_advance_order ? '<span class="product-tag product-tag-advance">Заказ за 1–2 дня</span>' : '') +
      '</div>' +
      '<h1>' + esc(p.title) + '</h1>' +
      (function () {
        var opts = p.client_options || {};
        var size = String(opts.balloon_size || '').trim();
        return size ? '<p class="product-balloon-size">Размер: ' + esc(size) + '</p>' : '';
      })() +
      '<div class="product-base-price"><small>' + (isFlowerBouquet() ? 'Цена букета' : (isUnit() && !isPerMeter()) ? 'Цена за штуку' : isPerMeter() ? 'Цена за метр' : 'Цена за композицию') + '</small><strong>' + (priceFrom() ? 'от ' : '') + Number(p.price).toLocaleString('ru-RU') + ' ₽</strong></div>' +
      surpriseMoneyPriceNoteHtml() +
      surpriseHangNoteHtml() +
      surpriseGiftNoteHtml() +
      ledFlightNoteHtml() +
      giftInsideNoteHtml() +
      (leadText
        ? '<div class="product-lead"><p>' + esc(leadText) + '</p></div>'
        : '') +
      compositionHtml +
      summaryFlowHtml() +
      '<div class="order-classic-flow">' +
      paramsDetails +
      (isPerMeter() && !isUnit() && !isFlowerBouquet() ? (
      '<section class="product-configurator product-step is-open product-flower-qty"><header class="config-title"><div><strong>Длина</strong><small>' + qty + ' м</small></div>' +
      qtyStepperHtml() +
      '</header>' +
      '<p class="flower-qty-sum"><strong>' + goodsPrice().toLocaleString('ru-RU') + ' ₽</strong><small>' + qty + ' м</small></p>' +
      '</section>') : '') +
      (isGenderProduct() ? (
      '<section class="product-configurator product-step is-open" id="product-step-gender" data-details="gender">' +
      '<header class="config-title"><div><strong>Начинка</strong><small>' + esc(genderLabel() || 'выберите') + '</small></div></header>' +
      '<div class="product-step-content">' + genderOptionsHtml() + '</div></section>') : '') +
      (surpriseNeedsOptions() ? (
      '<section class="product-configurator product-step is-open" id="product-step-surprise" data-details="surprise">' +
      '<header class="config-title"><div><strong>Шар</strong><small>' + esc(surpriseStepHint()) + '</small></div></header>' +
      '<div class="product-step-content">' + surpriseOptionsHtml() + '</div></section>') : '') +
      inscriptionDetails +
      (isUnit() ? '' : (
      '<section class="order-details product-step is-open" id="product-step-date" data-details="date">' +
      '<header class="config-title"><div><strong>' + esc(classicStepTitle(stepNums.date, 'Дата и получение')) + '</strong><small>' + esc(fulfillmentTitle()) + '</small></div></header>' +
      '<div class="product-step-content">' + dateInner + '</div></section>')) +
      '<div class="product-order-total' + (hasPriceExtras ? ' is-detailed' : '') + '"><span>' + totalLabel +
      (ip > 0 ? '<small>Включая надпись: +' + ip.toLocaleString('ru-RU') + ' ₽</small>' : '') +
      (billSum > 0 ? '<small>Купюры: +' + billSum.toLocaleString('ru-RU') + ' ₽</small>' : '') +
      (dp !== 0 ? '<small>' + (dp > 0 ? 'Дополнительная цифра: +' : 'Без второй цифры: −') + Math.abs(dp).toLocaleString('ru-RU') + ' ₽</small>' : '') +
      (yp > 0 ? '<small>Доставка по Армавиру: +' + yp.toLocaleString('ru-RU') + ' ₽</small>' : '') +
      (fulfilled === 'nearby' ? '<small>Доставку за город уточним при подтверждении</small>' : '') +
      '</span><strong>' + (priceFrom() ? 'от ' : '') + T.toLocaleString('ru-RU') + ' ₽</strong></div>' +
      (isUnit() ? '' : (
      '<button type="button" class="button button-primary product-order-button" data-act="order"' + (orderSending ? ' disabled' : '') + '>' + esc(orderSending ? 'Отправляем…' : orderBtn) + '</button>')) +
      (isUnit()
        ? (isBubbleUnit()
          ? '<label class="config-input inscription-field"><span>Надпись на шаре</span>' + bubbleInkPreviewHtml() + '<input value="' + esc(inscription) + '" maxlength="60" data-act="inscription" placeholder="Например: Мамочка"' + bubbleInkInputAttr() + '/></label>' + bubbleOptionsHtml()
          : (isNamedUnit()
            ? '<div class="inscription-field">' + bubbleVinylRow('Цвет надписи', BUBBLE_INK, bubbleInk, 'bubble-ink') + '<label class="config-input"><span>Ваша надпись</span><input value="' + esc(inscription) + '" maxlength="60" data-act="inscription" placeholder="Ваш текст"' + bubbleInkInputAttr() + '/></label></div>'
            : '')) +
          '<button type="button" class="button product-unit-add" data-act="unit-add">В набор</button>'
        : '') +
      '<p class="product-order-explainer">Оплата позже — сначала подтвердим наличие и время.</p>' +
      (draftRestored
        ? '<p class="product-draft-note" role="status" aria-live="polite">Черновик восстановлен на этом устройстве.</p>'
        : '') +
      '</div>' +
      '</div></section>' +
      relatedSectionHtml() +
      '<aside class="mobile-order-bar' + (isSubmitReady() ? ' is-ready' : '') + (datePickerOpen || timePickerOpen ? ' is-away' : '') + '" aria-label="Отправить заявку"><div class="mobile-order-price"><small>' + (isSubmitReady() ? 'Можно отправить' : (fulfilled === 'nearby' ? 'От' : fulfilled ? 'Итого' : 'Цена')) + '</small><strong>' + (priceFrom() ? 'от ' : '') + T.toLocaleString('ru-RU') + ' ₽</strong></div>' +
      '<div class="mobile-order-actions">' + mobileBarActions + '</div></aside>' +
      '</main>';

    document.title = pageTitle();
    syncCanonicalUrl();
    syncMetaTags();
    document.body.classList.remove('order-story-lock');
    root.querySelectorAll('.product-page-main-image img, .product-thumbnails img').forEach(function (img) {
      if (img.complete && img.naturalWidth) img.classList.add('is-ready');
    });
    wire();
  }

  function orderScrollPad() {
    var header = document.querySelector('.site-header, .header');
    var headerH = header ? header.getBoundingClientRect().height : 76;
    var bar = root.querySelector('.mobile-order-bar');
    var barH = 0;
    if (bar && !bar.classList.contains('is-away')) {
      var br = bar.getBoundingClientRect();
      if (br.height && br.bottom >= window.innerHeight - 4) barH = br.height;
    }
    return { top: headerH + 12, bottom: barH + 12 };
  }

  function visibleRootEl(selector) {
    var list = root.querySelectorAll(selector);
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return list[i];
    }
    return list[0] || null;
  }

  var CLIENT_STEP_ORDER = ['client-qty', 'client-digits', 'client-gender', 'client-surprise', 'client-hen-main', 'client-hen-heart', 'client-ins', 'client-rental', 'client-ful', 'client-addr', 'client-when', 'client-contact'];

  function insertClientStep(wrap, node, id) {
    var idx = CLIENT_STEP_ORDER.indexOf(id);
    for (var i = idx + 1; i < CLIENT_STEP_ORDER.length; i++) {
      var later = wrap.querySelector('#' + CLIENT_STEP_ORDER[i]);
      if (later) {
        wrap.insertBefore(node, later);
        return;
      }
    }
    wrap.appendChild(node);
  }

  function paintSurpriseBills() {
    var html = surpriseBillsHtml();
    if (!html) return;
    var holder = document.createElement('div');
    holder.innerHTML = html;
    var fresh = holder.firstElementChild;
    if (!fresh) return;
    var fields = root.querySelectorAll('fieldset.surprise-bills');
    for (var i = 0; i < fields.length; i++) {
      var node = i === 0 ? fresh : fresh.cloneNode(true);
      fields[i].replaceWith(node);
      wire(node);
    }
  }

  function syncSurpriseClientSteps() {
    var surprise = root.querySelector('#client-surprise');
    if (surprise) surprise.classList.toggle('is-done', surpriseReady());
    if (useMobileFlow()) {
      var wrap = root.querySelector('.client-order');
      if (wrap) {
        var parsed = document.createElement('div');
        parsed.innerHTML = clientOrderHtml();
        var freshWrap = parsed.querySelector('.client-order') || parsed;
        var tail = ['client-rental', 'client-ful', 'client-addr', 'client-when', 'client-contact'];
        for (var t = 0; t < tail.length; t++) {
          var id = tail[t];
          var old = wrap.querySelector('#' + id);
          var neu = freshWrap.querySelector('#' + id);
          if (old && !neu) old.remove();
          else if (!old && neu) {
            insertClientStep(wrap, neu, id);
            wire(neu);
          } else if (old && neu) {
            old.classList.toggle('is-next', neu.classList.contains('is-next'));
            old.classList.toggle('is-done', neu.classList.contains('is-done'));
          }
        }
      }
    }
    markClientNext();
  }

  function afterSurpriseBillsChange(focusSel) {
    syncSurpriseInscriptionFromDom();
    saveDraft();
    paintSurpriseBills();
    var hint = root.querySelector('#product-step-surprise .config-title small');
    if (hint) hint.textContent = surpriseStepHint();
    syncSurpriseClientSteps();
    refreshTotals();
    if (!focusSel) return;
    var focusEl = visibleRootEl(focusSel);
    if (focusEl && !focusEl.disabled && focusEl.focus) {
      try { focusEl.focus({ preventScroll: true }); } catch (e) { try { focusEl.focus(); } catch (_) {} }
    }
  }

  /** Reliable step scroll: sticky header + bottom CTA must not cover the target. */
  function scrollToOrderEl(el, opt) {
    if (!el) return;
    opt = opt || {};
    var pad = orderScrollPad();
    var rect = el.getBoundingClientRect();
    var viewH = Math.max(120, window.innerHeight - pad.top - pad.bottom);
    var y;
    if (opt.block === 'center' && rect.height < viewH) {
      y = rect.top + window.scrollY - pad.top - (viewH - rect.height) / 2;
    } else {
      y = rect.top + window.scrollY - pad.top;
    }
    var maxY = Math.max(0, document.scrollingElement.scrollHeight - window.innerHeight);
    y = Math.max(0, Math.min(maxY, Math.round(y)));
    try {
      window.scrollTo({ top: y, behavior: opt.instant ? 'auto' : 'smooth' });
    } catch (e) {
      window.scrollTo(0, y);
    }
  }

  function openDetails(which) {
    var d = root.querySelector('[data-details="' + which + '"]');
    if (!d) return;
    requestAnimationFrame(function () {
      scrollToOrderEl(d, { block: 'start' });
      var focusEl = null;
      if (which === 'params') {
        focusEl = d.querySelector('.digit-options button:not(.selected)') || d.querySelector('[data-act="digit"]');
      } else if (which === 'surprise') {
        if (!surpriseColor) focusEl = d.querySelector('[data-act="surprise-color"]');
        else if (!String(inscription || '').trim()) focusEl = d.querySelector('[data-act="inscription"]');
        else focusEl = d.querySelector(surpriseCustom ? '[data-act="surprise-mix"][data-d="1"]' : '[data-act="surprise-bill"]');
      } else if (which === 'inscription') {
        focusEl = d.querySelector('[data-act="inscription"]');
      } else if (which === 'date') {
        if (!fulfillment) focusEl = d.querySelector('[data-act="ful"]');
        else if (!addressOk()) focusEl = d.querySelector('[data-act="address"]');
        else focusEl = d.querySelector('[data-act="date-toggle"]');
      }
      if (focusEl && focusEl.focus) {
        try { focusEl.focus({ preventScroll: true }); } catch (e) { try { focusEl.focus(); } catch (_) {} }
      }
    });
  }

  function clearFlowEditIf(step) {
    if (flowEditTarget === step && flowStepDone(step)) flowEditTarget = '';
  }

  function softScrollTo(id) {
    if (!useMobileFlow() || !id) return;
    clearTimeout(softScrollTimer);
    /* After render the next block may still be laying out (images). */
    softScrollTimer = setTimeout(function () {
      requestAnimationFrame(function () {
        var el = root.querySelector('#' + id);
        if (!el) return;
        /* Instant after DOM swap — smooth scrollIntoView was overshooting / stalling. */
        scrollToOrderEl(el, { block: 'start', instant: true });
        /* Correct once images/fonts settle. */
        setTimeout(function () {
          var again = root.querySelector('#' + id);
          if (!again) return;
          var top = again.getBoundingClientRect().top;
          var pad = orderScrollPad();
          if (Math.abs(top - pad.top) > 36) {
            scrollToOrderEl(again, { block: 'start', instant: true });
          }
        }, 280);
      });
    }, 60);
  }

  function revealOpenCal(box) {
    if (!box || !box.classList.contains('is-open')) return;
    var cal = box.querySelector('.order-cal');
    if (!cal) return;
    setTimeout(function () { scrollToOrderEl(cal, { block: 'start' }); }, 160);
  }

  /** Re-render when a gated step should appear/disappear; keep typing focus when possible. */
  function unlockClientSteps(opt) {
    if (!useMobileFlow()) return;
    opt = opt || {};
    clearTimeout(stepUnlockTimer);
    var run = function () {
      var focusAct = opt.keepFocus || '';
      var selStart = 0;
      var selEnd = 0;
      var active = focusAct ? root.querySelector('[data-act="' + focusAct + '"]') : null;
      if (active && typeof active.selectionStart === 'number') {
        selStart = active.selectionStart;
        selEnd = active.selectionEnd;
      }
      render();
      if (focusAct) {
        var again = root.querySelector('[data-act="' + focusAct + '"]');
        if (again && again.focus) {
          try { again.focus({ preventScroll: true }); } catch (e) { try { again.focus(); } catch (_) {} }
          try {
            if (typeof again.setSelectionRange === 'function') again.setSelectionRange(selStart, selEnd);
          } catch (_) {}
        }
      }
      if (opt.scroll) softScrollTo(clientNextId());
    };
    if (opt.immediate) run();
    else stepUnlockTimer = setTimeout(run, opt.delay != null ? opt.delay : 380);
  }

  function afterDigitsMaybeScroll() {
    if (!digitsOk()) return;
    softScrollTo(clientNextId());
  }

  function qtyStepperHtml() {
    var unit = isPerMeter() ? 'метров' : 'штук';
    return '<div class="qty-stepper">' +
      '<button type="button" data-act="qty-step" data-v="-1" aria-label="Уменьшить число ' + unit + '"' + (qty <= 1 ? ' disabled' : '') + '>−</button>' +
      '<input type="number" inputmode="numeric" min="1" max="100" value="' + qty + '" data-act="qty" aria-label="' + (isPerMeter() ? 'Длина, метры' : 'Количество, штуки') + '"/>' +
      '<button type="button" data-act="qty-step" data-v="1" aria-label="Увеличить число ' + unit + '"' + (qty >= 100 ? ' disabled' : '') + '>+</button>' +
      '</div>';
  }

  function setQty(next) {
    qty = Math.max(1, Math.min(100, Number(next) || 1));
    clearFlowEditIf('qty');
    render();
  }

  function wire(scope) {
    var host = scope && scope.querySelectorAll ? scope : root;
    host.querySelectorAll('[data-act]').forEach(function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'qty') {
        el.addEventListener('change', function () { setQty(el.value); });
      } else if (act === 'qty-step') {
        el.addEventListener('click', function () { setQty(qty + Number(el.getAttribute('data-v') || 0)); });
      } else if (act === 'digit') {
        el.addEventListener('click', function () {
          applyDigitTap(el.getAttribute('data-v'));
        });
      } else if (act === 'digits-edit') {
        el.addEventListener('click', function () {
          digitEditOpen = true;
          render();
          softScrollTo('client-digits');
        });
      } else if (act === 'ins-edit') {
        el.addEventListener('click', function () {
          insEditOpen = true;
          render();
          softScrollTo('client-ins');
          var focusIns = root.querySelector('#client-ins [data-act="inscription"]');
          if (focusIns && focusIns.focus) {
            try { focusIns.focus({ preventScroll: true }); } catch (e) { try { focusIns.focus(); } catch (_) {} }
          }
        });
      } else if (act === 'ful-edit') {
        el.addEventListener('click', function () {
          fulEditOpen = true;
          render();
          softScrollTo('client-ful');
        });
      } else if (act === 'when-edit') {
        el.addEventListener('click', function () {
          whenEditOpen = true;
          datePickerOpen = false;
          timePickerOpen = false;
          render();
          softScrollTo('client-when');
        });
      } else if (act === 'contact-edit') {
        el.addEventListener('click', function () {
          contactEditOpen = true;
          render();
          softScrollTo('client-contact');
          var focusPhone = root.querySelector('#client-contact [data-act="phone"]');
          if (focusPhone && focusPhone.focus) {
            try { focusPhone.focus({ preventScroll: true }); } catch (e) { try { focusPhone.focus(); } catch (_) {} }
          }
        });
      } else if (act === 'digit2') {
        el.addEventListener('click', function () {
          digit2 = el.getAttribute('data-v');
          if (!(p.digit_images && p.digit_images[digit + digit2])) imgIdx = 0;
          clearFlowEditIf('digit2');
          render();
          afterDigitsMaybeScroll();
        });
      } else if (act === 'delta') {
        el.addEventListener('click', function () {
          digitDelta = Number(el.getAttribute('data-v'));
          if (effDigits() < 2 && digit2) digit2 = '';
          deltaAck = true;
          clearFlowEditIf('delta');
          if (!digitsOk()) digitEditOpen = true;
          else digitEditOpen = false;
          render();
          afterDigitsMaybeScroll();
        });
      } else if (act === 'hen-reveal') {
        el.addEventListener('mousedown', function (e) { e.preventDefault(); });
        el.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var v = el.getAttribute('data-v') === 'inside' ? 'inside' : '';
          var changed = henReveal !== v;
          if (!changed && v !== 'inside') return;
          if (changed) {
            henReveal = v;
            saveDraft();
            render();
          }
          if (v === 'inside') {
            requestAnimationFrame(function () {
              var gal = root.querySelector('.product-page-main-image');
              if (!gal) return;
              scrollToOrderEl(gal, { block: 'start', instant: true });
              if (changed) playHenPop(gal);
            });
          }
        });
      } else if (act === 'gender-fill') {
        el.addEventListener('mousedown', function (e) { e.preventDefault(); });
        el.addEventListener('click', function () {
          var v = el.getAttribute('data-v') || '';
          genderFill = genderFill === v ? '' : v;
          saveDraft();
          render();
          var gal = root.querySelector('.product-page-main-image');
          if (gal && gal.scrollIntoView) gal.scrollIntoView({ block: 'nearest' });
        });
      } else if (act === 'surprise-color') {
        el.addEventListener('click', function () {
          var v = el.getAttribute('data-v') || '';
          surpriseColor = surpriseColor === v ? '' : v;
          saveDraft();
          render();
        });
      } else if (act === 'surprise-bill-need') {
        el.addEventListener('click', function () {
          if (!setSurpriseBillNeed(el.getAttribute('data-v'))) return;
          afterSurpriseBillsChange('[data-act="surprise-bill-need"][data-v="' + surpriseBillNeed + '"]');
        });
      } else if (act === 'surprise-bill' || act === 'surprise-custom') {
        el.addEventListener('click', function () {
          var v = el.getAttribute('data-v') || '';
          if (act === 'surprise-custom') {
            surpriseCustom = !surpriseCustom;
            surpriseBill = 0;
            surpriseMix = emptySurpriseMix();
          } else {
            var n = Number(v);
            var samePreset = !surpriseCustom && surpriseBill === n;
            surpriseCustom = false;
            surpriseMix = emptySurpriseMix();
            surpriseBill = samePreset ? 0 : n;
          }
          afterSurpriseBillsChange(act === 'surprise-custom' && surpriseCustom
            ? '[data-act="surprise-mix"][data-d="1"]'
            : '');
        });
      } else if (act === 'surprise-mix') {
        el.addEventListener('click', function () {
          var denom = Number(el.getAttribute('data-v'));
          var delta = Number(el.getAttribute('data-d'));
          if (SURPRISE_MIX_BILLS.indexOf(denom) < 0 || (delta !== 1 && delta !== -1)) return;
          var current = Number(surpriseMix[denom]) || 0;
          var next = current + delta;
          if (next < 0) next = 0;
          if (delta > 0 && surpriseMixCount() >= surpriseBillNeed) return;
          if (next > surpriseBillNeed) next = surpriseBillNeed;
          surpriseCustom = true;
          surpriseBill = 0;
          surpriseMix[denom] = next;
          afterSurpriseBillsChange('[data-act="surprise-mix"][data-v="' + denom + '"][data-d="' + delta + '"]');
        });
      } else if (act === 'bubble-ink' || act === 'bubble-fill' || act === 'bubble-confetti') {
        el.addEventListener('mousedown', function (e) { e.preventDefault(); });
        el.addEventListener('click', function () {
          var y = window.scrollY || window.pageYOffset || 0;
          var v = el.getAttribute('data-v') || '';
          if (act === 'bubble-ink') bubbleInk = isNamedUnit() ? v : (bubbleInk === v ? '' : v);
          else if (act === 'bubble-confetti') bubbleConfetti = bubbleConfetti === v ? '' : v;
          else bubbleFill = bubbleFill === v ? '' : v;
          saveDraft();
          render();
          window.scrollTo(0, y);
          requestAnimationFrame(function () { window.scrollTo(0, y); });
        });
      } else if (act === 'inscription') {
        el.addEventListener('input', function () {
          inscription = el.value;
          var hasText = !!String(inscription || '').trim();
          var shown = hasText ? inscription.trim() : '';
          saveDraft();
          refreshTotals();
          var wrap = el.closest('.client-ins');
          if (wrap) wrap.classList.toggle('is-filled', hasText);
          var insBlock = el.closest('.client-block');
          if (insBlock) insBlock.classList.toggle('is-done', hasText);
          var insFieldWrap = el.closest('.inscription-field');
          if (insFieldWrap) {
            insFieldWrap.classList.toggle('is-empty', pickHints && !hasText);
            insFieldWrap.classList.toggle('needs-pick', pickHints && !hasText);
          }
          var insHint = root.querySelector('#product-step-inscription .config-title small');
          if (insHint) insHint.textContent = hasText ? inscription.trim() : insCopy().hint;
          var live = el.closest('.ins-stage') && el.closest('.ins-stage').querySelector('.ins-live');
          if (live) {
            live.classList.toggle('is-filled', hasText);
            live.classList.toggle('is-empty', !hasText);
            var liveText = live.querySelector('.ins-live-text');
            if (liveText) {
              liveText.className = 'ins-live-text' + insLiveSizeClass(shown);
              var ink = liveText.querySelector('.ins-live-ink');
              if (ink) ink.textContent = shown || 'Ваш текст';
              else liveText.textContent = shown || 'Ваш текст';
            }
          }
          root.querySelectorAll('.bubble-ink-preview').forEach(function (inkPrev) {
            inkPrev.textContent = hasText ? inscription.trim() : 'С Днём рождения!';
            inkPrev.classList.toggle('is-empty', !hasText);
          });
          var letter = root.querySelector('.product-page-main-image .named-letter');
          if (letter) {
            var gloss = bubbleInk ? inkFilm(bubbleInk) : '';
            var tone = gloss
              ? ('is-vinyl' + (inkIsPale(bubbleInk) ? ' is-pale' : ''))
              : (letter.classList.contains('is-dark') ? 'is-dark' : 'is-light');
            letter.className = 'named-letter ' + tone + namedSizeClass(inscription);
            if (gloss) letter.style.setProperty('--ink-gloss', gloss);
            letter.textContent = hasText ? inscription.trim() : '';
            letter.hidden = !hasText;
          }
          markClientNext();
        });
        el.addEventListener('change', function () {
          clearFlowEditIf('inscription');
        });
        el.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          el.blur();
        });
        el.addEventListener('blur', function () {
          clearFlowEditIf('inscription');
          inscription = el.value;
          saveDraft();
          if (surpriseNeedsOptions()) {
            revealSurpriseAfterInscription();
            return;
          }
          if (!inscriptionOk()) return;
          insEditOpen = false;
          if (collapseInscriptionStep()) return;
          var hint = root.querySelector('#product-step-inscription .config-title small');
          if (hint) hint.textContent = inscriptionStepHint();
          refreshTotals();
        });
      } else if (act === 'hen-main' || act === 'hen-heart') {
        el.addEventListener('input', function () {
          if (act === 'hen-main') surnameMain = el.value;
          else surnameHeart = el.value;
          var name = String(el.value || '').trim();
          var block = el.closest('.client-block') || el.closest('.hen-field');
          var preview = block && block.querySelector('.hen-preview');
          if (preview) {
            var span = preview.querySelector('span');
            if (span) span.textContent = name || 'Фамилия';
            preview.classList.toggle('is-filled', !!name);
            preview.classList.toggle('is-long', name.length > 11);
          }
          var wrap = el.closest('.client-ins') || el.closest('.hen-field');
          if (wrap) wrap.classList.toggle('is-filled', !!name);
          if (act === 'hen-main') {
            var heartInput = root.querySelector('[data-act="hen-heart"]');
            var heartWait = root.querySelector('.hen-wait');
            if (heartInput) heartInput.disabled = !name;
            if (heartWait) heartWait.hidden = !!name;
          }
          saveDraft();
          refreshTotals();
          markClientNext();
        });
        el.addEventListener('blur', function () {
          if (!isHenParty() || !useMobileFlow()) return;
          var fulShown = !!root.querySelector('#client-ful');
          var rebuild = (henReady() && !fulShown) || (!henReady() && fulShown);
          if (!rebuild) return;
          var focusId = clientNextId();
          render();
          var focus = focusId && root.querySelector('#' + focusId + ' input');
          if (focus && focus.focus) {
            try { focus.focus({ preventScroll: true }); } catch (e) { try { focus.focus(); } catch (_) {} }
          }
          softScrollTo(focusId);
        });
      } else if (act === 'address') {
        el.addEventListener('input', function () {
          address = el.value;
          var has = addressOk();
          saveDraft();
          refreshTotals();
          var wrap = el.closest('.client-ins');
          if (wrap) wrap.classList.toggle('is-filled', has);
          var addrBlock = el.closest('.client-block');
          if (addrBlock) addrBlock.classList.toggle('is-done', has);
          var ok = root.querySelector('[data-act="flow-addr-ok"]');
          if (ok) ok.disabled = !has;
          markClientNext();
        });
        el.addEventListener('change', function () {
          clearFlowEditIf('address');
        });
        el.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          el.blur();
        });
        el.addEventListener('blur', function () {
          clearFlowEditIf('address');
          if (useMobileFlow() && addressOk()) softScrollTo(clientNextId());
        });
      } else if (act === 'phone') {
        var phonePoll = null;
        function stopPhonePoll() {
          if (phonePoll) { clearInterval(phonePoll); phonePoll = null; }
        }
        function onPhoneEdit() {
          var pos = el.selectionStart;
          var oldVal = el.value;
          var sanitized = sanitizePhoneInput(oldVal);
          if (sanitized !== oldVal) {
            el.value = sanitized;
            // Keep cursor at end after formatting
            var end = sanitized.length;
            try { el.setSelectionRange(end, end); } catch (e) {}
          }
          customerPhone = el.value;
          saveDraft();
          refreshTotals();
          paintContactUi();
        }
        el.addEventListener('input', onPhoneEdit);
        el.addEventListener('change', onPhoneEdit);
        el.addEventListener('blur', function () {
          stopPhonePoll();
          // Clear lonely "+7" prefix if no actual digits entered
          if (el.value === '+7') { el.value = ''; customerPhone = ''; }
          onPhoneEdit();
          maybeCollapseContactPad();
        });
        el.addEventListener('focus', function () {
          stopPhonePoll();
          // Pre-fill +7 on focus so user just types digits
          if (!el.value) { el.value = '+7 '; customerPhone = '+7 '; try { el.setSelectionRange(3, 3); } catch(e){} }
          // Автозаполнение часто не шлёт input — подхватываем значение из DOM.
          phonePoll = setInterval(function () { applyContactFields(); }, 280);
        });
        el.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          if (isSubmitReady()) order();
          else el.blur();
        });
      } else if (act === 'name') {
        var namePoll = null;
        function stopNamePoll() {
          if (namePoll) { clearInterval(namePoll); namePoll = null; }
        }
        function onNameEdit() {
          customerName = el.value;
          saveDraft();
          paintContactUi();
          refreshTotals();
        }
        el.addEventListener('input', onNameEdit);
        el.addEventListener('change', onNameEdit);
        el.addEventListener('blur', function () {
          stopNamePoll();
          onNameEdit();
          maybeCollapseContactPad();
        });
        el.addEventListener('focus', function () {
          stopNamePoll();
          namePoll = setInterval(function () { applyContactFields(); }, 280);
        });
      } else if (act === 'note') {
        el.addEventListener('input', function () {
          orderNote = el.value.slice(0, 200);
          saveDraft();
        });
        el.addEventListener('blur', function () {
          maybeCollapseContactPad();
        });
      } else if (act === 'hp') {
        el.addEventListener('input', function () { honeypot = el.value; });
      } else if (act === 'date-toggle') {
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          datePickerOpen = !datePickerOpen;
          timePickerOpen = false;
          var timeBox = root.querySelector('.order-time-picker');
          if (timeBox) timeBox.classList.remove('is-open');
          var box = root.querySelector('.order-date-picker:not(.order-time-picker)');
          if (box) {
            box.classList.toggle('is-open', datePickerOpen);
            el.setAttribute('aria-expanded', datePickerOpen);
            if (datePickerOpen) revealOpenCal(box);
          }
          syncOrderBar();
        });
      } else if (act === 'cal-prev') {
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          ensureCalView();
          calView.m -= 1;
          if (calView.m < 1) { calView.m = 12; calView.y -= 1; }
          datePickerOpen = true;
          render();
        });
      } else if (act === 'cal-next') {
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          ensureCalView();
          calView.m += 1;
          if (calView.m > 12) { calView.m = 1; calView.y += 1; }
          datePickerOpen = true;
          render();
        });
      } else if (act === 'date-day') {
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          orderDate = el.getAttribute('data-v') || '';
          var parts = orderDate.split('-');
          calView.y = Number(parts[0]) || calView.y;
          calView.m = Number(parts[1]) || calView.m;
          datePickerOpen = false;
          if (whenOk()) whenEditOpen = false;
          render();
          softScrollTo(clientNextId());
        });
      } else if (act === 'time-toggle') {
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          timePickerOpen = !timePickerOpen;
          datePickerOpen = false;
          var dateBox = root.querySelector('.order-date-picker:not(.order-time-picker)');
          if (dateBox) dateBox.classList.remove('is-open');
          var box = root.querySelector('.order-time-picker');
          if (box) {
            box.classList.toggle('is-open', timePickerOpen);
            el.setAttribute('aria-expanded', timePickerOpen);
            if (timePickerOpen) revealOpenCal(box);
          }
          syncOrderBar();
        });
      } else if (act === 'time-slot') {
        el.addEventListener('click', function (e) {
          e.stopPropagation();
          orderTime = el.getAttribute('data-v') || '';
          timePickerOpen = false;
          if (whenOk()) whenEditOpen = false;
          render();
          softScrollTo(clientNextId());
        });
      } else if (act === 'ful') {
        el.addEventListener('click', function () {
          fulfillment = el.getAttribute('data-v');
          if (fulfillment === 'pickup') address = '';
          fulEditOpen = false;
          clearFlowEditIf('fulfill');
          render();
          softScrollTo(clientNextId());
        });
      } else if (act === 'flow-edit') {
        el.addEventListener('click', function () {
          flowEditTarget = el.getAttribute('data-v') || '';
          render();
        });
      } else if (act === 'flow-cancel-edit') {
        el.addEventListener('click', function () {
          flowEditTarget = '';
          render();
        });
      } else if (act === 'flow-ins-ok') {
        el.addEventListener('click', function () {
          if (!inscriptionOk()) return;
          clearFlowEditIf('inscription');
          flowEditTarget = '';
          render();
        });
      } else if (act === 'flow-addr-ok') {
        el.addEventListener('click', function () {
          if (!addressOk()) return;
          clearFlowEditIf('address');
          flowEditTarget = '';
          render();
        });
      } else if (act === 'flow-next') {
        el.addEventListener('click', function () {
          clearFlowEditIf('qty');
          flowEditTarget = '';
          render();
        });
      } else if (act === 'flow-msg') {
        el.addEventListener('click', function () {
          var kind = el.getAttribute('data-msg');
          reachMsg(kind);
          if (kind === 'max') copyOrderText(orderMessage(), null, MAX_COPY_HINT);
          else copyOrderText(orderMessage());
        });
      } else if (act === 'prev') {
        el.addEventListener('click', function () { step(-1); });
      } else if (act === 'next') {
        el.addEventListener('click', function () { step(1); });
      } else if (act === 'thumb') {
        el.addEventListener('click', function () { imgIdx = Number(el.getAttribute('data-v')); render(); });
      } else if (act === 'share') {
        el.addEventListener('click', share);
      } else if (act === 'order') {
        el.addEventListener('click', order);
      } else if (act === 'unit-add') {
        el.addEventListener('click', function () {
          if (!p || !window.vigUnitList) return;
          var photoKey = (p.image_keys && p.image_keys[0]) || '';
          if (isDigitUnit() && !digitsOk()) {
            if (window.vigToast) window.vigToast('Выберите цифру');
            return;
          }
          if (isBubbleUnit() && !bubbleReady()) {
            if (window.vigToast) window.vigToast(!String(inscription || '').trim() ? 'Напишите надпись' : 'Выберите цвет');
            return;
          }
          if (isNamedUnit() && (!String(inscription || '').trim() || !bubbleInk)) {
            if (window.vigToast) window.vigToast(!String(inscription || '').trim() ? 'Напишите надпись' : 'Выберите цвет');
            return;
          }
          var fillKind = bubbleFillKind();
          var fillLabel = fillKind === 'glass' || fillKind === 'glassconf' ? 'цвет шара' : fillKind === 'foam' ? 'пенопласт' : fillKind === 'crush' ? 'дроблёное конфетти' : fillKind === 'confetti' ? 'конфетти' : fillKind === 'feathers' ? 'перья' : fillKind === 'balls' ? 'шарики' : '';
          window.vigUnitList.add({
            id: p.id, slug: p.slug || slug, title: p.title, sku: p.sku,
            price: p.price,
            qty: (isBubbleUnit() || isNamedUnit() || (isDigitUnit() && (p.has_digit_choice || isPrintedDigit()))) ? 1 : qty,
            perMeter: isPerMeter(),
            digit: isDigitUnit() ? digit : '',
            digit2: isDigitUnit() && effDigits() >= 2 ? digit2 : '',
            inscription: (isBubbleUnit() || isNamedUnit()) ? String(inscription || '').trim() : '',
            ink: (isBubbleUnit() || isNamedUnit()) ? bubbleInk : '',
            fill: isBubbleUnit() ? bubbleFill : '',
            fillLabel: isBubbleUnit() ? fillLabel : '',
            confetti: fillKind === 'glassconf' ? bubbleConfetti : '',
            thumb: (function () {
              var grid = (window.vigCatalogThumb ? window.vigCatalogThumb(p) : '') ||
                (window.vigGridPhoto ? window.vigGridPhoto(p) : photoKey);
              return grid && window.vigImage ? window.vigImage(grid, 160) : '';
            })()
          });
        });
      }
    });
    var gal = root.querySelector('[data-gallery]');
    if (gal) {
      gal.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPhotoLightbox(); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      });
      /* Swipe changes photo; open only on click. Opening on touchend races the
         browser's ghost click onto the new overlay and closes it immediately. */
      var sx = 0, sy = 0, skipClick = false;
      gal.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
      gal.addEventListener('touchend', function (e) {
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
          skipClick = true;
          step(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
      gal.addEventListener('click', function () {
        if (skipClick) { skipClick = false; return; }
        if (Date.now() < suppressGalleryOpenUntil) return;
        openPhotoLightbox();
      });
    }
    if (photoLightbox) syncPhotoLightbox();
    if (!dateDocBound) {
      dateDocBound = true;
      document.addEventListener('click', function (e) {
        if (!datePickerOpen && !timePickerOpen) return;
        if (e.target.closest && e.target.closest('.order-date-picker')) return;
        datePickerOpen = false;
        timePickerOpen = false;
        root.querySelectorAll('.order-date-picker').forEach(function (box) {
          box.classList.remove('is-open');
          var tog = box.querySelector('.order-date-toggle');
          if (tog) tog.setAttribute('aria-expanded', 'false');
        });
        syncOrderBar();
      });
      if (typeof window.matchMedia === 'function') {
        flowMedia = window.matchMedia('(max-width:1020px)');
        var onFlowMq = function () { if (p) render(); };
        if (flowMedia.addEventListener) flowMedia.addEventListener('change', onFlowMq);
        else if (flowMedia.addListener) flowMedia.addListener(onFlowMq);
      }
    }
  }

  function syncOrderBar() {
    var bar = root.querySelector('.mobile-order-bar');
    if (bar) bar.classList.toggle('is-away', !!(datePickerOpen || timePickerOpen));
  }

  function syncContactsFromDom() {
    var phoneEl = root.querySelector('[data-act="phone"]');
    var nameEl = root.querySelector('[data-act="name"]');
    var noteEl = root.querySelector('[data-act="note"]');
    var changed = false;
    if (phoneEl && phoneEl.value !== customerPhone) {
      var sanitized = sanitizePhoneInput(phoneEl.value);
      if (sanitized !== phoneEl.value) phoneEl.value = sanitized;
      customerPhone = sanitized;
      changed = true;
    }
    if (nameEl && nameEl.value !== customerName) {
      customerName = nameEl.value;
      changed = true;
    }
    if (noteEl && noteEl.value !== orderNote) {
      orderNote = noteEl.value.slice(0, 200);
      changed = true;
    }
    return changed;
  }

  function paintContactUi() {
    var phoneEl = root.querySelector('[data-act="phone"]');
    if (phoneEl) {
      var wrap = phoneEl.closest('.client-ins') || phoneEl.closest('.config-input');
      if (wrap) {
        wrap.classList.toggle('is-filled', phoneOk());
        wrap.classList.toggle('needs-pick', isOrderReady() && !phoneOk());
      }
      var block = phoneEl.closest('.client-block');
      if (block) {
        block.classList.toggle('is-done', phoneOk());
        block.classList.toggle('is-next', !phoneOk());
        var status = block.querySelector('.client-digit-picked');
        var clay = block.querySelector('.contact-clay');
        if (status) status.textContent = contactStatusText();
        if (clay) clay.classList.toggle('is-on', phoneOk());
      }
    }
    var nameEl = root.querySelector('[data-act="name"]');
    if (nameEl) {
      var nameWrap = nameEl.closest('.client-ins') || nameEl.closest('.config-input');
      if (nameWrap) nameWrap.classList.toggle('is-filled', !!String(customerName || '').trim());
      var nameBlock = nameEl.closest('.client-block');
      var nameStatus = nameBlock && nameBlock.querySelector('.client-digit-picked');
      if (nameStatus) nameStatus.textContent = contactStatusText();
    }
    if (typeof markClientNext === 'function') markClientNext();
  }

  function applyContactFields(opts) {
    opts = opts || {};
    var changed = syncContactsFromDom();
    if (changed || opts.force) {
      saveDraft();
      refreshTotals();
      paintContactUi();
    }
  }

  function refreshTotals() {
    // Autofill (iOS/Android) often fills the DOM without firing input —
    // read fields before computing phoneOk / isSubmitReady.
    syncContactsFromDom();
    // Update only the price-dependent nodes in place. We must NOT call render()
    // here: rebuilding the DOM would detach the inscription input and close the
    // on-screen keyboard on mobile after every keystroke.
    var ip = inscriptionPrice(), dp = digitDeltaPrice(), yp = deliveryPrice(), T = total();
    var fulfilled = fulfillment, U = effDigits();
    var totalLabel = fulfilled === 'nearby' ? 'Предварительная стоимость' : (fulfilled ? 'Итого' : 'Цена композиции');
    var billSum = surpriseBillSum();
    var hasPriceExtras = ip > 0 || dp !== 0 || yp > 0 || billSum > 0 || fulfilled === 'nearby';
    var orderBtn = orderCta('full');

    var totalEl = root.querySelector('.product-order-total');
    if (totalEl) {
      totalEl.classList.toggle('is-detailed', hasPriceExtras);
      totalEl.innerHTML = '<span>' + totalLabel +
        (ip > 0 ? '<small>Включая надпись: +' + ip.toLocaleString('ru-RU') + ' ₽</small>' : '') +
        (billSum > 0 ? '<small>Купюры: +' + billSum.toLocaleString('ru-RU') + ' ₽</small>' : '') +
        (dp !== 0 ? '<small>' + (dp > 0 ? 'Дополнительная цифра: +' : 'Без второй цифры: −') + Math.abs(dp).toLocaleString('ru-RU') + ' ₽</small>' : '') +
        (yp > 0 ? '<small>Доставка по Армавиру: +' + yp.toLocaleString('ru-RU') + ' ₽</small>' : '') +
        (fulfilled === 'nearby' ? '<small>Стоимость доставки уточним при подтверждении заказа</small>' : '') +
        '</span><strong>' + (priceFrom() ? 'от ' : '') + T.toLocaleString('ru-RU') + ' ₽</strong>';
    }

    var btn = root.querySelector('.product-order-button');
    if (btn) {
      btn.textContent = orderSending ? 'Отправляем…' : orderBtn;
      btn.disabled = !!orderSending;
    }

    var submitNow = isSubmitReady();
    var barSmall = root.querySelector('.mobile-order-price small');
    if (barSmall) barSmall.textContent = submitNow ? 'Можно отправить' : (fulfilled === 'nearby' ? 'От' : (fulfilled ? 'Итого' : 'Цена'));
    var barStrong = root.querySelector('.mobile-order-price strong');
    if (barStrong) barStrong.textContent = (priceFrom() ? 'от ' : '') + T.toLocaleString('ru-RU') + ' ₽';

    var bar = root.querySelector('.mobile-order-bar');
    if (bar) {
      bar.classList.toggle('is-ready', submitNow);
      bar.classList.toggle('is-away', !!(datePickerOpen || timePickerOpen));
    }
    var pageEl = root.querySelector('.product-page');
    if (pageEl && useMobileFlow()) pageEl.classList.toggle('is-order-ready', isOrderReady());

    var insField = root.querySelector('.inscription-field');
    if (insField) insField.classList.toggle('is-empty', pickHints && !inscriptionOk());

    var actions = root.querySelector('.mobile-order-actions');
    if (actions) {
      var cta = actions.querySelector('.mobile-order-cta');
      if (cta) cta.textContent = orderCta('short');
    }
    var submitBtn = root.querySelector('.client-submit');
    if (submitBtn) {
      submitBtn.textContent = orderSending ? 'Отправляем…' : orderCta('short');
      submitBtn.disabled = !!orderSending;
    }
    var alt = root.querySelector('.order-alt-contacts');
    if (alt) {
      var nextAlt = orderAltHtml();
      if (nextAlt) {
        var tmp = document.createElement('div');
        tmp.innerHTML = nextAlt;
        alt.replaceWith(tmp.firstChild);
      }
    }
  }

  function ensurePhotoLightbox() {
    var lb = document.getElementById('product-photo-lightbox');
    if (lb) return lb;
    lb = document.createElement('div');
    lb.id = 'product-photo-lightbox';
    lb.className = 'product-photo-lightbox';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Увеличенное фото');
    lb.innerHTML =
      '<button type="button" class="product-photo-lightbox-close" data-lb-close aria-label="Закрыть">×</button>' +
      '<button type="button" class="product-photo-lightbox-nav is-prev" data-lb-prev aria-label="Предыдущее фото">‹</button>' +
      '<img alt="" decoding="async"/>' +
      '<button type="button" class="product-photo-lightbox-nav is-next" data-lb-next aria-label="Следующее фото">›</button>' +
      '<p class="product-photo-lightbox-count" hidden></p>';
    document.body.appendChild(lb);
    function lightboxJustOpened() {
      return photoLightbox && (Date.now() - photoLightboxOpenedAt) < 400;
    }
    function onLightboxTap(e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (btn && btn.getAttribute('data-lb-prev') != null) { step(-1); return; }
      if (btn && btn.getAttribute('data-lb-next') != null) { step(1); return; }
      if (!lightboxJustOpened()) closePhotoLightbox();
    }
    if (window.vigBindPhotoZoom) {
      window.vigBindPhotoZoom(lb, {
        img: function () { return lb.querySelector('img'); },
        justOpened: lightboxJustOpened,
        onSwipe: function (dir) { step(dir); },
        onTap: onLightboxTap
      });
    } else {
      lb.addEventListener('click', onLightboxTap);
    }
    if (!document.documentElement._vigPhotoLbEsc) {
      document.documentElement._vigPhotoLbEsc = true;
      document.addEventListener('keydown', function (e) {
        if (!photoLightbox) return;
        if (e.key === 'Escape') { e.preventDefault(); closePhotoLightbox(); return; }
        if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      });
    }
    return lb;
  }

  function syncPhotoLightbox() {
    if (!photoLightbox || !p) return;
    var lb = ensurePhotoLightbox();
    var keys = p.image_keys || [];
    var key = resolveGalleryKey() || mainImageKey();
    var img = lb.querySelector('img');
    if (img && key && window.vigImage) {
      var nextSrc = window.vigImage(key, 1800);
      if (img.getAttribute('src') !== nextSrc) {
        img.src = nextSrc;
        if (lb._vigPhotoZoom) lb._vigPhotoZoom.reset();
      }
      img.alt = p.title || '';
    }
    var count = lb.querySelector('.product-photo-lightbox-count');
    if (count) {
      if (keys.length > 1) {
        count.hidden = false;
        count.textContent = (imgIdx + 1) + ' / ' + keys.length;
      } else {
        count.hidden = true;
      }
    }
    var prev = lb.querySelector('[data-lb-prev]');
    var next = lb.querySelector('[data-lb-next]');
    if (prev) prev.hidden = keys.length < 2;
    if (next) next.hidden = keys.length < 2;
    lb.hidden = false;
    document.body.classList.add('has-photo-lightbox');
  }

  function openPhotoLightbox() {
    photoLightbox = true;
    photoLightboxOpenedAt = Date.now();
    syncPhotoLightbox();
  }

  function closePhotoLightbox() {
    photoLightbox = false;
    suppressGalleryOpenUntil = Date.now() + 500;
    var lb = document.getElementById('product-photo-lightbox');
    if (lb) {
      if (lb._vigPhotoZoom) lb._vigPhotoZoom.reset();
      lb.hidden = true;
    }
    document.body.classList.remove('has-photo-lightbox');
    if (typeof window.vigResetStuckPageZoom === 'function') {
      setTimeout(window.vigResetStuckPageZoom, 80);
    }
  }

  function step(d) {
    var keys = p.image_keys || [];
    if (keys.length < 2) return;
    imgIdx = (imgIdx + d + keys.length) % keys.length;
    render();
    if (photoLightbox) syncPhotoLightbox();
  }

  function share() {
    var url = window.location.href;
    function done(s) { shareState = s; render(); }
    if (navigator.share) {
      navigator.share({ title: p.title, text: p.title + ' — ' + Number(p.price).toLocaleString('ru-RU') + ' ₽', url: url })
        .then(function () { done('shared'); })
        .catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(url, done);
        });
    } else {
      copyText(url, done);
    }
  }
  function copyText(text, done) {
    window.vigCopy(text).then(function (ok) { done(ok ? 'copied' : 'failed'); });
  }

  var COPY_HINT = 'Текст заказа скопирован! Если он не подставился автоматически — зажмите поле ввода и нажмите «Вставить».';
  var MAX_COPY_HINT = 'Текст заказа скопирован в буфер! Зажмите поле ввода в MAX и нажмите «Вставить».';

  function copyOrderText(text, done, hint) {
    function finish() { window.vigToast(hint || COPY_HINT); if (done) done(); }
    window.vigCopy(text).then(finish);
  }

  function order() {
    if (orderSending) return;
    if (isUnit()) {
      var addBtn = root.querySelector('[data-act="unit-add"]');
      if (addBtn) addBtn.click();
      else if (window.vigToast) window.vigToast('Выберите цифру');
      return;
    }
    if (useMobileFlow()) {
      if (!isOrderReady() || !phoneOk()) {
        clearTimeout(stepUnlockTimer);
        if (window.vigToast) window.vigToast(orderCta('full'));
        /* If only date/time left — open the picker so one tap continues the flow. */
        if (digitsOk() && genderReady() && henReady() && surpriseReady() && inscriptionOk() && fulfillmentOk() && !whenOk()) {
          if (!orderDate) { datePickerOpen = true; timePickerOpen = false; }
          else { timePickerOpen = true; datePickerOpen = false; }
        }
        render();
        softScrollTo(clientNextId());
        return;
      }
      openChoiceModal();
      return;
    }
    if (!isSubmitReady()) {
      pickHints = true;
      render();
    }
    if (!digitsOk()) { openDetails('params'); return; }
    if (isGenderProduct() && !genderReady()) {
      var genderBtn = root.querySelector('[data-act="gender-fill"]');
      if (genderBtn && genderBtn.focus) {
        try { genderBtn.focus({ preventScroll: true }); } catch (e) { try { genderBtn.focus(); } catch (_) {} }
      }
      if (window.vigToast) window.vigToast('Выберите начинку шара');
      return;
    }
    if (surpriseNeedsOptions() && !surpriseReady()) {
      if (useMobileFlow()) softScrollTo('client-surprise');
      else openDetails('surprise');
      var miss = !surpriseColor
        ? '[data-act="surprise-color"]'
        : (!String(inscription || '').trim() ? '[data-act="inscription"]' : (surpriseCustom ? '[data-act="surprise-mix"][data-d="1"]' : '[data-act="surprise-bill"]'));
      var missEl = root.querySelector(miss);
      if (missEl && missEl.focus) {
        try { missEl.focus({ preventScroll: true }); } catch (e) { try { missEl.focus(); } catch (_) {} }
      }
      if (window.vigToast) window.vigToast(orderCta('full'));
      return;
    }
    if (isHenParty() && !henReady()) {
      openDetails('date');
      var henEl = root.querySelector(!henMainText() ? '[data-act="hen-main"]' : '[data-act="hen-heart"]');
      if (henEl && henEl.focus) {
        try { henEl.focus({ preventScroll: true }); } catch (e) { try { henEl.focus(); } catch (_) {} }
      }
      if (window.vigToast) window.vigToast(orderCta('full'));
      return;
    }
    if (!inscriptionOk()) {
      openDetails('inscription');
      var ins = root.querySelector('#product-step-inscription [data-act="inscription"]') || root.querySelector('[data-act="inscription"]');
      if (ins) ins.focus();
      return;
    }
    if (!fulfillmentOk()) { openDetails('date'); return; }
    if (!whenOk()) {
      openDetails('date');
      var focusWhen = root.querySelector(!orderDate ? '[data-act="date-toggle"]' : '[data-act="time-toggle"]');
      if (focusWhen && focusWhen.focus) {
        try { focusWhen.focus({ preventScroll: true }); } catch (e) { try { focusWhen.focus(); } catch (_) {} }
      }
      return;
    }
    if (!phoneOk()) {
      openDetails('date');
      var ph = root.querySelector('[data-act="phone"]');
      if (ph) ph.focus();
      return;
    }
    openChoiceModal();
  }

  function submitOrder() {
    if (orderSending) return;
    if (!p || !isSubmitReady()) {
      if (window.vigToast) window.vigToast(orderCta('full'));
      return;
    }
    orderSending = true;
    refreshTotals();
    var payload = {
      product_id: p.id,
      product_slug: p.slug || slug,
      product_title: p.title,
      product_sku: p.sku,
      quantity: qty,
      digit: digit,
      digit2: digit2,
      digit_delta: digitDelta,
      inscription: inscription,
      fulfillment: fulfillment,
      address: address,
      order_date: orderDate,
      order_time: orderTime,
      customer_name: customerName,
      customer_phone: phoneDigits(),
      total: total(),
      price_from: priceFrom() ? 1 : 0,
      message: orderMessage(),
      website: honeypot
    };
    fetch(apiBase() + '/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.text().then(function (raw) {
        var data = null;
        try { data = raw ? JSON.parse(raw) : null; } catch (e) { data = null; }
        return { okHttp: r.ok, data: data };
      });
    })
      .then(function (res) {
        orderSending = false;
        refreshTotals();
        if (!res.data || !res.data.ok) {
          window.vigToast((res.data && res.data.error) || 'Не получилось отправить. Позвоните нам или напишите в WhatsApp.');
          return;
        }
        reachOrder('order_site');
        showOrderSuccess(res.data.code || '');
      })
      .catch(function () {
        orderSending = false;
        refreshTotals();
        window.vigToast('Нет связи. Позвоните нам или напишите в WhatsApp.');
      });
  }

  function showOrderSuccess(code) {
    var existed = document.querySelector('.order-modal-wrap');
    if (existed) existed.remove();
    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop order-modal-wrap';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML =
      '<section class="contact-modal product-order-modal" role="dialog" aria-modal="true" aria-labelledby="product-order-title">' +
      '<button class="modal-close" type="button" aria-label="Закрыть">×</button>' +
      '<p class="eyebrow">Заявка принята</p>' +
      '<h2 id="product-order-title">Мы получили заказ' + (code ? ' #' + esc(code) : '') + '</h2>' +
      '<p>Перезвоним или напишем, чтобы подтвердить наличие и время. Оплата не списывается.</p>' +
      '<div class="order-confirmation-list" aria-label="Условия заявки">' +
      '<span><small>Композиция</small><strong>' + esc(p.title) + '</strong></span>' +
      '<span><small>Дата</small><strong>' + esc(dateLabel()) + '</strong></span>' +
      '<span><small>Время</small><strong>' + esc(orderTime || 'уточнить') + '</strong></span>' +
      '<span><small>Телефон</small><strong>' + esc(customerPhone) + '</strong></span>' +
      '</div>' +
      '<p class="modal-note">Если передумали — просто скажите при звонке.</p></section>';
    function close() {
      function finish() {
        wrap.remove();
        document.body.style.overflow = '';
      }
      if (window.vigCloseMotion) window.vigCloseMotion(wrap, finish);
      else finish();
    }
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('.modal-close').addEventListener('click', close);
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden';
    wrap.querySelector('.modal-close').focus();
  }

  function messengerListHtml() {
    var msg = encodeURIComponent(orderMessage());
    return '<div class="contact-options order-msg-list">' +
      '<a class="contact-option whatsapp" target="_blank" rel="noreferrer" href="https://wa.me/' + PHONE + '?text=' + msg + '" data-msg="wa"><span>' + WA_ICON + '</span><div><strong>WhatsApp</strong><small>Текст заказа уже готов</small></div></a>' +
      '<a class="contact-option telegram" target="_blank" rel="noreferrer" href="' + TG_URL + '?text=' + msg + '" data-msg="tg"><span>' + TG_ICON + '</span><div><strong>Telegram</strong><small>Текст скопируется · личный чат</small></div></a>' +
      '<a class="contact-option max" target="_blank" rel="noreferrer" href="' + MAX_URL + '" data-msg="max"><span>' + MAX_ICON + '</span><div><strong>MAX</strong><small>Текст скопируется · вставьте в чат</small></div></a>' +
      '</div>' +
      '<p class="order-alt-contacts">Или <a href="tel:+' + PHONE + '" data-msg="call">позвонить ' + PHONE_LABEL + '</a></p>';
  }

  function openChoiceModal() {
    if (document.querySelector('.order-modal-wrap')) return;
    var T = total();
    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop order-modal-wrap';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML =
      '<section class="contact-modal product-order-modal" role="dialog" aria-modal="true" aria-labelledby="product-order-title">' +
      '<button class="modal-close" type="button" aria-label="Закрыть">×</button>' +
      '<p class="eyebrow">Почти готово</p>' +
      '<h2 id="product-order-title">Как удобнее оформить?</h2>' +
      '<div class="order-modal-summary"><span>' + esc(p.title) + '</span><strong>' + (priceFrom() ? 'от ' : '') + T.toLocaleString('ru-RU') + ' ₽</strong></div>' +
      '<div class="order-choice-stack">' +
      '<button type="button" class="order-choice-btn is-primary" data-choice="site"><img class="order-choice-ico" src="icons/phone-smartphone.webp?v=20261215-perf" alt="" width="44" height="44"/><span><strong>Оставить заявку</strong><small>Перезвоним по телефону</small></span></button>' +
      '<button type="button" class="order-choice-btn" data-choice="msg"><img class="order-choice-ico" src="icons/footer-chat.webp?v=20261215-perf" alt="" width="44" height="44"/><span><strong>Написать в мессенджер</strong><small>WhatsApp, Telegram или MAX</small></span></button>' +
      '</div>' +
      '<div class="order-choice-msg" hidden>' + messengerListHtml() + '</div>' +
      '<p class="modal-note">Оплата не списывается: сначала подтвердим наличие и время.</p></section>';
    function close(then) {
      function finish() {
        wrap.remove();
        document.body.style.overflow = '';
        if (typeof then === 'function') then();
      }
      if (window.vigCloseMotion) window.vigCloseMotion(wrap, finish);
      else finish();
    }
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('.modal-close').addEventListener('click', close);
    wrap.querySelector('[data-choice="site"]').addEventListener('click', function () {
      close(function () { submitOrder(); });
    });
    wrap.querySelector('[data-choice="msg"]').addEventListener('click', function () {
      var box = wrap.querySelector('.order-choice-msg');
      var btn = wrap.querySelector('[data-choice="msg"]');
      box.hidden = false;
      btn.hidden = true;
    });
    wrap.querySelectorAll('a[data-msg]').forEach(function (el) {
      el.addEventListener('click', function () {
        var kind = el.getAttribute('data-msg');
        reachMsg(kind);
        if (kind === 'call') return;
        if (kind === 'max') copyOrderText(orderMessage(), null, MAX_COPY_HINT);
        else copyOrderText(orderMessage());
      });
    });
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden';
    wrap.querySelector('.modal-close').focus();
  }

  function openOrderModal() {
    order();
  }

  function renderNotFound(message) {
    root.innerHTML = '<main class="product-page-state"><div><strong>' + esc(message || 'Композиция не найдена') + '</strong>' +
      '<span>Попробуйте загрузить страницу ещё раз или вернитесь в каталог.</span>' +
      '<div class="product-page-state-actions"><button type="button" onclick="window.location.reload()">Попробовать ещё раз</button><a href="catalog.html">Вернуться в каталог</a></div></div></main>';
  }

  // ---------- boot ----------
  function loadProductList() {
    return (window.vigFetchProducts
      ? window.vigFetchProducts()
      : fetch('https://vigsharm-api.vigsharm.workers.dev/api/products', { cache: 'no-store' })
          .then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
          .then(function (data) { return (data.ok && Array.isArray(data.products)) ? data.products : []; }));
  }
  function adoptProduct(raw) {
    if (!raw) return null;
    return window.vigNormalizeProduct ? window.vigNormalizeProduct(raw) : raw;
  }
  function findInList(list) {
    var normalized = window.vigNormalizeProducts ? window.vigNormalizeProducts(list || []) : (list || []);
    for (var i = 0; i < normalized.length; i++) {
      var o = normalized[i];
      if (String(o.slug) === slug || String(o.id) === slug) return o;
    }
    return null;
  }
  function showOpened(item) {
    p = item;
    if (!allProducts.length) allProducts = [p];
    if (window.vigPrefetchHero && window.vigHeroSrc) window.vigPrefetchHero(window.vigHeroSrc(p));
    loadDraft();
    if (isPrintedDigit() || isBubbleUnit() || isNamedUnit()) qty = 1;
    if (isFlowerBouquet()) qty = flowerBaseQty();
    pushRecent();
    ensureKeyboardCollapseWatch();
    render();
  }
  function fillRelated(list) {
    var normalized = window.vigNormalizeProducts ? window.vigNormalizeProducts(list || []) : (list || []);
    allProducts = window.vigIsStorefrontVisible
      ? normalized.filter(window.vigIsStorefrontVisible)
      : normalized;
    if (p && !allProducts.some(function (o) { return o && p && (o.id === p.id || String(o.slug) === String(p.slug)); })) {
      allProducts.push(p);
    }
    paintRelated();
  }
  var cardReady = false;
  loadDeliverySettings().then(function () {
    if (cardReady && p) refreshTotals();
  });
  function openFromCatalog() {
    return loadProductList().then(function (list) {
      var found = findInList(list);
      if (!found) { renderNotFound('Композиция не найдена'); return; }
      fillRelated(list);
      showOpened(found);
      cardReady = true;
    });
  }
  var cardLoad = (window.vigLoadCardProduct && slug)
    ? window.vigLoadCardProduct(slug).then(adoptProduct)
    : Promise.resolve(null);
  cardLoad.then(function (item) {
    if (item) {
      showOpened(item);
      cardReady = true;
      loadProductList().then(fillRelated).catch(function () {});
      return;
    }
    if (!slug) { renderNotFound('Композиция не найдена'); return; }
    return openFromCatalog();
  }).catch(function (err) {
    console.error(err);
    openFromCatalog().catch(function (err2) {
      console.error(err2);
      renderNotFound('Не удалось открыть композицию');
    });
  });
})();
