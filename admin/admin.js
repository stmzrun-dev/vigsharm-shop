// VigSharm Admin Panel - V3
const CATEGORIES = ['Для девочки', 'Для мальчика', 'Универсальные', 'Для неё', 'Для мамы', 'Для него', 'Геймерам', 'Юбилей', '1 годик', 'Крещение', 'Гендер-пати', 'На выписку', 'Свадьба и девичник', 'Выпускной', 'Новый год', '14 февраля', '23 февраля', '8 марта', '1 сентября', 'День учителя', 'Фигуры из шаров', 'Напольные композиции', 'Букет из шаров', 'Цветы из шаров', 'Букет с мишками', 'Букет с бабочками', 'Букет из мыльных роз', 'Шар-сюрприз', 'Коробка-сюрприз', 'Фотозона', 'Арка из шаров', 'Шары поштучно', 'Шары с конфетти', 'Шары хром', 'Шары Super Agate', 'Дабл стафф', 'Парящие шары', 'Светящиеся шары', 'Мишки из роз', 'Мыльные розы'];

const TAGS = {
  forWho: ['Для девочки', 'Для мальчика', 'Универсальные', 'Для неё', 'Для мамы', 'Для него', 'Геймерам'],
  occasion: ['Юбилей', '1 годик', 'Крещение', 'Гендер-пати', 'На выписку', 'Свадьба и девичник'],
  dates: ['Выпускной', 'Новый год', '14 февраля', '23 февраля', '8 марта', '1 сентября', 'День учителя'],
  type: ['Фигуры из шаров', 'Напольные композиции', 'Букет из шаров', 'Цветы из шаров', 'Букет с мишками', 'Букет с бабочками', 'Букет из мыльных роз', 'Шар-сюрприз', 'Коробка-сюрприз', 'Фотозона', 'Арка из шаров', 'Шары поштучно', 'Мишки из роз', 'Мыльные розы']
};

/** Полки-поводы/даты: возраст ставится автоматически; персонаж/серия нужны везде */
const OCCASION_SHELVES = [...TAGS.occasion, ...TAGS.dates];

/** Праздничные категории: в составе пишите метку в скобках, напр. (1 сентября) — в состав клиенту не попадёт. */
const HOLIDAY_CATEGORIES = ['Выпускной', 'Новый год', '14 февраля', '23 февраля', '8 марта', '1 сентября', 'День учителя'];
/** Тематики для метки в скобках: аудитория / повод / праздник (не тип изделия). */
const THEME_CATEGORIES = [...TAGS.forWho, ...TAGS.occasion, ...TAGS.dates];
/** Пусто: «Шар-сюрприз» снова в каталоге. */
const DEFERRED_TYPE_TAGS = [];

const SCENES = [
  { value: 'auto', icon: '✨', title: 'Автоматически', short: 'Авто', desc: 'ИИ определит по содержимому' },
  { value: 'unit_balloon', icon: '🎈', title: 'Шар поштучно', short: 'Поштучно', desc: 'Один шар у стены, без пола' },
  { value: 'handheld_bouquet', icon: '💐', title: 'Букет в руке', short: 'Букет', desc: 'Букет в руке, без бирок' },
  { value: 'wall_only', icon: '🖼️', title: 'Только стена', short: 'Стена', desc: 'Композиция на стене, без пола' },
  { value: 'ceiling', icon: '☁️', title: 'Под потолком', short: 'Потолок', desc: 'Связка висит сверху: стена и линия потолка, без пола' },
  { value: 'floor', icon: '🪵', title: 'Напольная композиция', short: 'Пол', desc: 'Стоит на полу: стена + плинтус + ламинат' },
  { value: 'table', icon: '🪑', title: 'На столике', short: 'Столик', desc: 'Подарок сидит на круглом столике в той же студии' },
  { value: 'surprise', icon: '🎁', title: 'Шар-сюрприз', short: 'Сюрприз', desc: 'Та же комната: висит на ленте или стоит на своей подставке' },
  { value: 'bauble', icon: '🎄', title: 'Ёлочный шар', short: 'Ёлочный', desc: 'На ёлке, в коробке на столе или россыпь на том же столе' },
  { value: 'balloon_figures', icon: '🧸', title: 'Фигуры из шаров', short: 'Фигуры', desc: 'Крупная фигура из шаров на полу' },
  { value: 'photozone', icon: '🎪', title: 'Фотозона', short: 'Фотозона', desc: 'Каркас или мольберт' },
  { value: 'arch', icon: '🌈', title: 'Арка', short: 'Арка', desc: 'Улучшить фото, фон как на снимке' }
];

/** Типы фотозоны → что в аренде */
const PHOTOZONE_TYPES = {
  frame: {
    value: 'frame',
    title: 'На каркасе',
    hint: 'Каркас сдаётся только в аренду',
    rental_item: 'Каркас фотозоны'
  },
  easel: {
    value: 'easel',
    title: 'На мольберте с кругом',
    hint: 'Мольберт + круг из полистирола (с надписью) — только аренда',
    rental_item: 'Мольберт с кругом из полистирола',
    has_inscription: true
  }
};

function photozoneRentalExtraPhrase(extra) {
  const s = String(extra || '').trim();
  if (!s) return '';
  return s.charAt(0).toLocaleLowerCase('ru-RU') + s.slice(1);
}

/** Русский список: «А и Б», «А, Б и В». */
function joinRuList(parts) {
  const items = (parts || []).map((s) => String(s || '').trim()).filter(Boolean);
  if (items.length <= 1) return items[0] || '';
  if (items.length === 2) return items[0] + ' и ' + items[1];
  return items.slice(0, -1).join(', ') + ' и ' + items[items.length - 1];
}

function splitRuList(text) {
  return String(text || '').split(/\s*,\s*|\s+и\s+/).map((s) => s.trim()).filter(Boolean);
}

/** Дописать пункт к уже собранной фразе аренды, без второго «и». */
function appendRuListPhrase(base, phrase) {
  const extra = String(phrase || '').trim();
  const head = String(base || '').trim();
  if (!extra) return head;
  if (!head) return extra.charAt(0).toLocaleUpperCase('ru-RU') + extra.slice(1);
  if (head.toLowerCase().indexOf(extra.toLowerCase()) >= 0) return head;
  return joinRuList(splitRuList(head).concat([extra]));
}

/** Текст аренды: стойка, поверхность для надписи и дополнительный декор. */
function composePhotozoneRental(type, surface, extra) {
  const pz = type === 'easel' ? 'easel' : 'frame';
  const parts = [];
  if (surface === 'banner') {
    parts.push(pz === 'easel' ? 'Мольберт' : 'Каркас фотозоны', 'баннер');
  } else if (surface === 'circle' && pz === 'frame') {
    parts.push('Каркас фотозоны', 'круг из полистирола');
  } else {
    parts.push(pz === 'easel' ? 'Мольберт с кругом из полистирола' : 'Каркас фотозоны');
  }
  const phrase = photozoneRentalExtraPhrase(extra);
  if (phrase) parts.push(phrase);
  return joinRuList(parts);
}

/** Тип напольной: опциональный чип «заказ за 1–2 дня» (не выбирается сам). */
const FLOOR_TYPES = {
  air: {
    value: 'air',
    title: 'Заказ за 1–2 дня',
    hint: 'Напольная «под заказ» — клиент видит бейдж заранее',
    advance_order: true
  }
};

/** Положение шара-сюрприза в студии. */
const SURPRISE_POSES = {
  hang: { value: 'hang', title: 'Висит', hint: 'На ленте сверху, на пол не ставить' },
  stand: { value: 'stand', title: 'Стоит', hint: 'На ламинате. Подставка и купюры — часть товара' }
};

/** Положение ёлочного шара. Стол у «коробки» и «россыпи» один и тот же. */
const BAUBLE_POSES = {
  tree: { value: 'tree', title: 'На ёлке', hint: 'Шар висит на ветке' },
  box: { value: 'box', title: 'В коробке', hint: 'Коробка лежит на новогоднем столе' },
  scatter: { value: 'scatter', title: 'Несколько', hint: 'Россыпь лежит на том же столе' }
};

/** Подтип сцены «На столике»: мишка или мыльные розы. */
const ROSE_TYPES = {
  bear: { value: 'bear', title: 'Мишки из роз', category: 'Мишки из роз' },
  soap: { value: 'soap', title: 'Мыльные розы', category: 'Мыльные розы' }
};
const BOUQUET_TYPES = {
  foil: { value: 'foil', title: 'Из шаров', category: 'Букет из шаров' },
  flowers: { value: 'flowers', title: 'Цветы из шаров', category: 'Цветы из шаров' },
  teddy: { value: 'teddy', title: 'С мишками', category: 'Букет с мишками' },
  butterfly: { value: 'butterfly', title: 'С бабочками', category: 'Букет с бабочками' },
  soap: { value: 'soap', title: 'Из мыльных роз', category: 'Букет из мыльных роз' }
};

function bouquetTypeFromCategory(cat) {
  const name = String(cat || '').trim();
  const hit = Object.values(BOUQUET_TYPES).find((row) => row.category === name);
  return hit ? hit.value : '';
}

/** Полка ассорти латекса по названию. Та же проверка на витрине (latexAssortLabel). */
const LATEX_ASSORT_TAGS = ['Кристалл Ассорти', 'Металлик Ассорти', 'Пастель MACARON Ассорти', 'Пастель Ассорти', 'Сердце Ассорти'];
function latexAssortLabel(title) {
  const name = String(title || '').trim().toLowerCase();
  if (name.indexOf('сердце ') === 0) return 'Сердце Ассорти';
  if (name.indexOf('макарон') >= 0) return 'Пастель MACARON Ассорти';
  if (name.indexOf('кристалл ') === 0) return 'Кристалл Ассорти';
  if (name.indexOf('металлик ') === 0) return 'Металлик Ассорти';
  if (name.indexOf('пастель ') === 0) return 'Пастель Ассорти';
  return '';
}

/** Подтип «Шары поштучно»: полка каталога + размер у фольги. */
const UNIT_BALLOON_TYPES = {
  latex: { value: 'latex', title: 'Латекс', tag: 'Латексные шары' },
  confetti: { value: 'confetti', title: 'Конфетти', tag: 'Шары с конфетти', plainShelf: true },
  chrome: { value: 'chrome', title: 'Хром', tag: 'Шары хром', plainShelf: true },
  brush: { value: 'brush', title: 'Браш', tag: 'Шары Браш', plainShelf: true },
  double: { value: 'double', title: 'Дабл стафф', tag: 'Дабл стафф', plainShelf: true },
  agate: { value: 'agate', title: 'Super Agate', tag: 'Шары Super Agate', plainShelf: true },
  bubble: { value: 'bubble', title: 'Bubble', tag: 'Шары Bubble', plainShelf: true },
  float: { value: 'float', title: 'Парящие', tag: 'Парящие шары', plainShelf: true },
  led: { value: 'led', title: 'Светящиеся', tag: 'Светящиеся шары', plainShelf: true },
  print: { value: 'print', title: 'С рисунком', tag: 'Шары с рисунком', hasWho: true, hasHoliday: true },
  foil: { value: 'foil', title: 'Фольга', tag: 'Фольгированные фигуры', hasSize: true, hasWho: true, hasHoliday: true },
  digit: { value: 'digit', title: 'Цифры', tag: 'Фольгированные цифры', hasDigit: true, hasHoliday: true },
  walker: { value: 'walker', title: 'Ходячие', tag: 'Ходячие фигуры', hasSize: true, hasWho: true, hasHoliday: true },
  shapes: { value: 'shapes', title: 'Сердца/звёзды', tag: 'Круги, звёзды и сердца', hasHoliday: true },
  named: { value: 'named', title: 'С надписью', tag: 'Именные шары', hasSize: true, hasInk: true, plainShelf: true }
};

/** Праздник у поштучных с рисунком / фольги / ходячих / кругов — та же полка, что у готовых работ. */
const UNIT_HOLIDAYS = ['Новый год', '14 февраля', '23 февраля', '8 марта', '9 мая', 'Выпускной', '1 сентября', 'День учителя', 'Хэллоуин'];

/** «Для кого» только у поштучных с рисунком / фольги — тег = якорь в каталоге. */
const UNIT_WHO_PICKS = [
  { label: 'Для неё', tag: 'Для неё' },
  { label: 'Для него', tag: 'Для него' },
  { label: 'Девочкам', tag: 'Для девочки' },
  { label: 'Мальчикам', tag: 'Для мальчика' },
  { label: 'Геймерам', tag: 'Геймерам' },
  { label: 'Выписка', tag: 'На выписку' },
  { label: 'Свадьба&Девичник', tag: 'Свадьба и девичник' },
  { label: '1 годик', tag: '1 годик' },
  { label: 'Гендер-пати', tag: 'Гендер-пати' }
];
const PHOTOZONE_RENTAL_DAYS = 3;
const PHOTOZONE_RENTAL_EXTRA_PER_DAY = 500;

/** Группы списка товаров (как в старой админке / витрине) — свёрнуты по умолчанию */
const LIST_GROUPS = [
  { id: 'ready', title: 'Готовые решения', note: 'Композиции для любого повода', icon: '🎁' },
  { id: 'characters', title: 'Персонажи', note: 'Любимые герои детей', icon: '🦸' },
  { id: 'unit', title: 'Шары поштучно', note: 'Отдельные шары и фигуры', icon: '🎈' },
  { id: 'holidays', title: 'Праздники', note: 'Сезонные коллекции', icon: '✨' }
];
const LIST_HOLIDAYS = ['Новый год', '14 февраля', '23 февраля', '8 марта', '9 мая', 'Выпускной', '1 сентября', 'День учителя', 'Хэллоуин'];

const app = {
  workerUrl: 'https://api.vigsharm.ru',
  studioReferenceBackgroundUrl: '',
  studioReferenceHandUrl: '',
  adminApiKey: '',
  cloudinaryCloudName: '',
  cloudinaryUploadPreset: '',
  imgbbApiKey: '',

  // Заголовок авторизации для admin-only запросов к Worker (создание/изменение/удаление
  // товаров, загрузка фото, ИИ-генерация, Studio Pro). Публичное чтение каталога
  // (GET /api/products) авторизации не требует.
  authHeaders() {
    return this.adminApiKey ? { 'Authorization': 'Bearer ' + this.adminApiKey } : {};
  },

  currentStep: 1,
  products: [],
  listPageSize: 20,
  listVisible: 20,
  /** Какие группы раскрыты: { ready: true, ... } — по умолчанию все свёрнуты */
  listExpandedGroups: {},
  /** Полки внутри группы: { 'ready::Для него': true } */
  listExpandedSubgroups: {},
  /** Лимит строк внутри раскрытой группы */
  listGroupVisible: {},
  /** Свёрнутые палитры сердец и звёзд внутри полки кругов */
  listExpandedAssort: {},
  currentProduct: { photos: [], scene: 'auto', tags: [], client_options: {} },

  init() {
    const refreshedWhileOpen = this.consumeEditorOpenFlag();
    this.loadSettings();
    this.setupTabs();
    this.setupPhotoUpload();
    this.setupSceneSelector();
    this.syncStudioModeHint?.();
    this.setupAIFillGate?.();
    this.setupRequiredFieldHighlights?.();
    this.setupFormEvents();
    this.renderCategories();
    this.renderTags();
    this.renderShelfWhoPicks();
    if (!this._shelfWhoAgeWired) {
      this._shelfWhoAgeWired = true;
      document.getElementById('product-age')?.addEventListener('change', () => this.renderShelfWhoPicks());
    }
    this.wireFormHelpers();
    this.wireFilters();
    this.switchTab('products');
    this.installAuthGate();
    document.getElementById('admin-logout')?.addEventListener('click', () => this.logoutAdmin());
    document.getElementById('admin-gate-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submitAdminGate();
    });
    if (!this.adminApiKey) this.showAdminGate();
    else this.loadProducts();
    this.restoreStorefrontDirty?.();
    this.restoreVkFeedStale?.();
    if (refreshedWhileOpen) this.saveOpenEditorAsDraftAfterRefresh?.();
    this.setupEditorAutosave?.();
    this.updateParkedDraftBanner?.();
    this.updateLastTemplateButton?.();
    window.addEventListener('pagehide', () => {
      if (!document.body.classList.contains('admin-editor-open')) return;
      this.parkEditorDraft?.(true);
      this.markEditorOpen(true);
    });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        if (document.body.classList.contains('admin-editor-open')) {
          e.preventDefault();
          this.parkEditorDraft?.(true);
          this.saveDraft?.({ andNew: false });
        }
        return;
      }
      if (e.key === 'Escape') {
        const lightbox = document.getElementById('photo-lightbox');
        if (lightbox && !lightbox.classList.contains('hidden')) {
          e.preventDefault();
          if (typeof this.closeLightbox === 'function') this.closeLightbox();
          return;
        }
        const review = document.getElementById('ai-review-overlay');
        if (review && !review.classList.contains('hidden')) {
          e.preventDefault();
          this.closeAiReviewOverlay?.();
          return;
        }
        if (document.body.classList.contains('admin-editor-open')) this.cancelProductEdit();
      }
    });
  },

  /** Напоминание: Worker уже обновлён, а data/products.json на витрине — ещё нет */
  restoreStorefrontDirty() {
    try {
      const raw = sessionStorage.getItem('vigsharm_storefront_dirty');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && data.dirty) {
        this._storefrontDirty = true;
        this._storefrontDirtyReason = data.reason || '';
        this.updateStorefrontSyncUi();
      }
    } catch { /* ignore */ }
  },

  markStorefrontDirty(reason = '') {
    this._storefrontDirty = true;
    this._storefrontDirtyReason = reason || '';
    try {
      sessionStorage.setItem(
        'vigsharm_storefront_dirty',
        JSON.stringify({ dirty: true, reason: this._storefrontDirtyReason, at: Date.now() })
      );
    } catch { /* ignore */ }
    this.updateStorefrontSyncUi();
  },

  clearStorefrontDirty() {
    this._storefrontDirty = false;
    this._storefrontDirtyReason = '';
    try { sessionStorage.removeItem('vigsharm_storefront_dirty'); } catch { /* ignore */ }
    this.updateStorefrontSyncUi();
  },

  restoreVkFeedStale() {
    try {
      const raw = localStorage.getItem('vigsharm_vk_feed_stale');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && data.stale) {
        this._vkFeedStale = true;
        this.updateStorefrontSyncUi();
      }
    } catch { /* ignore */ }
  },

  markVkFeedStale() {
    this._vkFeedStale = true;
    try {
      localStorage.setItem(
        'vigsharm_vk_feed_stale',
        JSON.stringify({ stale: true, at: Date.now() })
      );
    } catch { /* ignore */ }
    this.updateStorefrontSyncUi();
  },

  clearVkFeedStale() {
    this._vkFeedStale = false;
    try { localStorage.removeItem('vigsharm_vk_feed_stale'); } catch { /* ignore */ }
    this.updateStorefrontSyncUi();
  },

  dismissStorefrontDirty() {
    this.clearStorefrontDirty();
    this.toast('Напоминание скрыто. Скачать каталог можно в меню «Ещё»', 'info');
  },

  updateStorefrontSyncUi() {
    const banner = document.getElementById('storefront-sync-banner');
    const reasonEl = document.getElementById('storefront-sync-reason');
    const btn = document.getElementById('export-storefront-btn');
    const vkBtn = document.getElementById('vk-feed-copy-btn');
    const more = document.getElementById('products-more');
    const dirty = !!this._storefrontDirty;
    const vkStale = !!this._vkFeedStale;
    if (banner) {
      banner.classList.toggle('hidden', !dirty);
      banner.hidden = !dirty;
    }
    if (reasonEl && dirty) {
      const map = {
        published: 'Только что опубликовали товар — нажмите «Выложить на сайт» или подождите часовой sync.',
        unpublished: 'Сняли с сайта — выложите каталог, чтобы карточка пропала с витрины.',
        price: 'Цена изменилась — выложите каталог, иначе на сайте останется старая до часового sync.',
        deleted: 'Товар удалён — выложите каталог, чтобы убрать его с витрины.',
        updated: 'Опубликованный товар изменили — выложите каталог на сайт.',
        budget: 'Бюджет/цена изменились — выложите каталог на сайт.'
      };
      reasonEl.textContent = map[this._storefrontDirtyReason] ||
        'Нажмите «Выложить на сайт» — через 2–5 минут витрина подтянет каталог и цены.';
    }
    if (btn) {
      btn.classList.toggle('is-attention', dirty);
      btn.textContent = dirty ? 'Выложить на сайт · нужно' : 'Выложить на сайт';
    }
    if (vkBtn) {
      vkBtn.classList.toggle('is-attention', vkStale);
      vkBtn.textContent = vkStale ? 'Ссылка каталога для ВК · обновить' : 'Ссылка каталога для ВК';
    }
    if (more) more.classList.toggle('is-attention', dirty || vkStale);
  },

  showPhotoUploadProgress(pct, text) {
    const wrap = document.getElementById('photo-upload-progress');
    const fill = document.getElementById('photo-upload-progress-fill');
    const label = document.getElementById('photo-upload-progress-text');
    if (!wrap) return;
    wrap.classList.remove('hidden');
    wrap.hidden = false;
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, Number(pct) || 0))}%`;
    if (label && text) label.textContent = text;
  },

  hidePhotoUploadProgress() {
    const wrap = document.getElementById('photo-upload-progress');
    const fill = document.getElementById('photo-upload-progress-fill');
    if (!wrap) return;
    wrap.classList.add('hidden');
    wrap.hidden = true;
    if (fill) fill.style.width = '0%';
  },

  LAST_TEMPLATE_KEY: 'vigsharm_last_product_template',

  rememberLastProductTemplate(data) {
    try {
      const tags = Array.isArray(data?.tags) ? data.tags : [];
      const checks = {};
      document.querySelectorAll(
        '#tags-for-who input, #tags-occasion input, #tags-dates input, #tags-type input, #product-form input[type="checkbox"]'
      ).forEach((cb) => {
        if (cb.id) checks[cb.id] = !!cb.checked;
      });
      const payload = {
        v: 1,
        savedAt: Date.now(),
        category: data?.category || '',
        scene: data?.scene || this.currentProduct?.scene || 'auto',
        tags,
        checks,
        client_options: data?.client_options && typeof data.client_options === 'object'
          ? { ...data.client_options }
          : {},
        title: data?.title || ''
      };
      localStorage.setItem(this.LAST_TEMPLATE_KEY, JSON.stringify(payload));
      this.updateLastTemplateButton();
    } catch (e) {
      if (this.isStorageQuotaError?.(e)) {
        try { localStorage.removeItem(this.LAST_TEMPLATE_KEY); } catch { /* ignore */ }
      } else {
        console.warn('[last template]', e);
      }
    }
  },

  readLastProductTemplate() {
    try {
      const raw = localStorage.getItem(this.LAST_TEMPLATE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && data.v === 1 ? data : null;
    } catch {
      return null;
    }
  },

  updateLastTemplateButton() {
    const btn = document.getElementById('template-from-last-btn');
    if (!btn) return;
    const t = this.readLastProductTemplate();
    btn.hidden = !t;
    if (t) {
      const label = (t.title || t.category || 'прошлый').slice(0, 28);
      btn.title = `Категория, сцена и теги как у «${label}»`;
    }
  },

  applyLastProductTemplate(opts = {}) {
    const t = this.readLastProductTemplate();
    if (!t) {
      this.toast('Пока нет шаблона — сохраните хотя бы один товар', 'info');
      return;
    }
    const tagsOnly = !!opts.tagsOnly;

    if (!tagsOnly) {
      const cat = document.getElementById('product-category');
      if (cat && t.category) cat.value = t.category;
      if (t.scene) {
        this.setScene?.(t.scene);
      }
    }

    const tagSet = new Set(Array.isArray(t.tags) ? t.tags : []);
    document.querySelectorAll(
      '#tags-for-who input, #tags-occasion input, #tags-dates input, #tags-type input'
    ).forEach((cb) => {
      cb.checked = tagSet.has(cb.value) || !!(t.checks && t.checks[cb.id]);
    });

    if (!tagsOnly && t.checks) {
      Object.entries(t.checks).forEach(([id, checked]) => {
        if (id.startsWith('tags-') || id.includes('tag')) return;
        const el = document.getElementById(id);
        if (el && el.type === 'checkbox' && !el.closest('#tags-for-who, #tags-occasion, #tags-dates, #tags-type')) {
          // Не трогаем show-on-site и прочие критичные — только клиентские опции
          if (id === 'show-on-site') return;
          el.checked = !!checked;
        }
      });
    }

    this.currentProduct.tags = Array.isArray(t.tags) ? [...t.tags] : [];
    this.toast(tagsOnly ? 'Теги как у прошлого' : 'Категория и теги как у прошлого', 'success');
  },

  // === Локальный черновик формы (выход без потери + автосейв) ===
  EDITOR_PARK_KEY: 'vigsharm_editor_park',
  EDITOR_OPEN_FLAG: 'vigsharm_editor_open',

  valById(id) {
    return document.getElementById(id)?.value ?? '';
  },

  editorHasMeaningfulContent() {
    const title = this.valById('product-title').trim();
    const price = this.valById('product-price').trim();
    const composition = this.valById('product-composition').trim();
    const photos = this.currentProduct?.photos?.length || 0;
    return !!(title || price || composition || photos || this.currentProduct?.id);
  },

  collectEditorParkPayload() {
    if (!this.editorHasMeaningfulContent()) return null;
    const fieldIds = [
      'product-title', 'product-article', 'product-slug', 'product-price', 'product-budget',
      'product-category', 'product-composition', 'product-short-desc', 'product-full-desc',
      'product-seo-title', 'product-seo-desc', 'product-character', 'product-age', 'product-series',
      'rental-item', 'rental-extra', 'scene-select', 'unit-balloon-size'
    ];
    const fields = {};
    fieldIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) fields[id] = el.value;
    });
    const checks = {};
    document.querySelectorAll(
      '#tags-for-who input, #tags-occasion input, #tags-dates input, #tags-type input, #product-form input[type="checkbox"]'
    ).forEach((cb) => {
      if (cb.id) checks[cb.id] = !!cb.checked;
    });
    const photos = (this.currentProduct?.photos || []).map((p) => {
      const url = this.parkableMediaUrl(p.url);
      return {
        id: p.id,
        url,
        uploaded: !!p.uploaded,
        type: p.type || undefined
      };
    });
    return {
      v: 1,
      savedAt: Date.now(),
      productId: this.currentProduct?.id || null,
      status: this.currentProduct?.status || 'draft',
      scene: this.currentProduct?.scene || fields['scene-select'] || 'auto',
      tags: this.currentProduct?.tags || [],
      client_options: this.currentProduct?.client_options || {},
      inscription_surface: this.getInscriptionSurface?.() || '',
      unit_type: this.getUnitBalloonType?.() || '',
      fields,
      checks,
      photos,
      studio: {
        sourceUrl: this.parkableMediaUrl(this.studioSourceUrl),
        masterUrl: this.parkableMediaUrl(this.studioMasterDataUrl || this.studioCompare?.master),
        originalUrl: this.parkableMediaUrl(this.studioCompare?.original),
        hasIdbDraft: !this.currentProduct?.id
      },
      title: fields['product-title'] || 'Без названия'
    };
  },

  /** Только короткие http(s) — data-URL в localStorage раздувают квоту. Master живёт в IndexedDB. */
  parkableMediaUrl(url) {
    const s = String(url || '');
    if (!/^https?:\/\//i.test(s)) return '';
    if (s.length > 4000) return '';
    return s;
  },

  isStorageQuotaError(e) {
    const name = String(e?.name || '');
    const msg = String(e?.message || e || '');
    return name === 'QuotaExceededError'
      || name === 'NS_ERROR_DOM_QUOTA_REACHED'
      || e?.code === 22
      || /quota|exceeded/i.test(msg);
  },

  slimEditorParkPayload(payload, level) {
    const base = {
      ...payload,
      photos: [],
      studio: { hasIdbDraft: true }
    };
    if (level !== 'http') return base;
    base.photos = (payload.photos || [])
      .map((p) => ({
        id: p.id,
        url: this.parkableMediaUrl(p.url),
        uploaded: !!p.uploaded,
        type: p.type || undefined
      }))
      .filter((p) => p.url);
    const st = payload.studio || {};
    base.studio = {
      sourceUrl: this.parkableMediaUrl(st.sourceUrl),
      masterUrl: this.parkableMediaUrl(st.masterUrl),
      originalUrl: this.parkableMediaUrl(st.originalUrl),
      hasIdbDraft: true
    };
    return base;
  },

  writeEditorParkPayload(payload) {
    const attempts = [
      payload,
      this.slimEditorParkPayload(payload, 'http'),
      this.slimEditorParkPayload(payload, 'meta')
    ];
    let lastErr = null;
    for (const body of attempts) {
      try {
        localStorage.setItem(this.EDITOR_PARK_KEY, JSON.stringify(body));
        return true;
      } catch (e) {
        lastErr = e;
        if (!this.isStorageQuotaError(e)) break;
        try { localStorage.removeItem(this.EDITOR_PARK_KEY); } catch { /* ignore */ }
      }
    }
    if (this.isStorageQuotaError(lastErr)) {
      console.warn('[editor park] квота localStorage — поля без тяжёлых фото (Master в IndexedDB)');
    } else if (lastErr) {
      console.warn('[editor park]', lastErr);
    }
    return false;
  },

  parkEditorDraft(silent = false) {
    const payload = this.collectEditorParkPayload();
    if (!payload) {
      if (!silent) this.discardParkedEditorDraft(false);
      return false;
    }
    if (this.writeEditorParkPayload(payload)) {
      this._editorParkedAt = payload.savedAt;
      this.updateEditorAutosaveHint(payload.savedAt);
      this.updateParkedDraftBanner();
      return true;
    }
    if (!silent) this.toast('Не удалось сохранить локальный черновик (мало места?)', 'error');
    return false;
  },

  readParkedEditorDraft() {
    try {
      const raw = localStorage.getItem(this.EDITOR_PARK_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && data.v === 1 ? data : null;
    } catch {
      return null;
    }
  },

  hasParkedEditorDraft() {
    return !!this.readParkedEditorDraft();
  },

  discardParkedEditorDraft(toast = false) {
    try { localStorage.removeItem(this.EDITOR_PARK_KEY); } catch { /* ignore */ }
    this._editorParkedAt = null;
    this.updateParkedDraftBanner();
    this.updateEditorAutosaveHint('');
    if (toast) this.toast('Локальный черновик удалён', 'info');
  },

  updateParkedDraftBanner() {
    const banner = document.getElementById('editor-park-banner');
    const reason = document.getElementById('editor-park-reason');
    const draft = this.readParkedEditorDraft();
    const show = !!draft && !document.body.classList.contains('admin-editor-open');
    if (banner) {
      banner.classList.toggle('hidden', !show);
      banner.hidden = !show;
    }
    if (reason && draft) {
      const when = new Date(draft.savedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
      const label = (draft.title || 'Без названия').slice(0, 48);
      reason.textContent = `«${label}» · автосейв ${when}. Не на сервере — «Продолжить» или сохраните черновиком из редактора`;
    }
  },

  updateEditorAutosaveHint(ts) {
    let el = document.getElementById('editor-autosave-hint');
    if (!el) {
      const anchor = document.getElementById('editor-progress') || document.querySelector('.editor-header');
      if (!anchor) return;
      el = document.createElement('p');
      el.id = 'editor-autosave-hint';
      el.className = 'editor-autosave-hint';
      anchor.insertAdjacentElement('afterend', el);
    }
    if (!ts) {
      el.textContent = 'Ctrl+S — черновик на сервер · автосейв локально';
      return;
    }
    const when = new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    el.textContent = `Локальный автосейв ${when} · Ctrl+S — на сервер`;
  },

  setupEditorAutosave() {
    if (this._editorAutosaveWired) return;
    this._editorAutosaveWired = true;
    const form = document.getElementById('product-form');
    if (form) {
      form.addEventListener('input', () => {
        clearTimeout(this._editorParkDebounce);
        this._editorParkDebounce = setTimeout(() => {
          if (document.body.classList.contains('admin-editor-open')) this.parkEditorDraft(true);
        }, 1200);
      });
      form.addEventListener('change', () => {
        if (document.body.classList.contains('admin-editor-open')) this.parkEditorDraft(true);
      });
    }
    setInterval(() => {
      if (document.body.classList.contains('admin-editor-open') && this.editorHasMeaningfulContent()) {
        this.parkEditorDraft(true);
      }
    }, 30000);
    this.updateEditorAutosaveHint('');
  },

  consumeEditorOpenFlag() {
    try {
      const open = sessionStorage.getItem(this.EDITOR_OPEN_FLAG) === '1';
      sessionStorage.removeItem(this.EDITOR_OPEN_FLAG);
      return open;
    } catch {
      return false;
    }
  },

  markEditorOpen(open) {
    try {
      if (open) sessionStorage.setItem(this.EDITOR_OPEN_FLAG, '1');
      else sessionStorage.removeItem(this.EDITOR_OPEN_FLAG);
    } catch { /* ignore */ }
  },

  /** Обновление при открытом редакторе: сохранить на сервер черновиком и не открывать окно снова. */
  async saveOpenEditorAsDraftAfterRefresh() {
    if (this._flushingRefreshDraft) return;
    this._flushingRefreshDraft = true;
    try {
      const parked = this.readParkedEditorDraft();
      const studio = await this.loadActiveStudioDraft?.();
      if (!parked && !studio?.masterUrl) return;

      if (parked) await this.restoreParkedEditorDraft({ keepClosed: true });
      const snap = {
        title: document.getElementById('product-title')?.value || '',
        price: document.getElementById('product-price')?.value || '',
        composition: document.getElementById('product-composition')?.value || ''
      };
      const needsStudio = !!(studio?.masterUrl) && !(this.currentProduct?.photos || []).some((p) => p.url);
      if (needsStudio || (!parked && studio?.masterUrl)) {
        await this.restoreActiveStudioDraftIfAny?.({ keepClosed: true });
        const put = (id, value) => {
          const el = document.getElementById(id);
          if (el && value) el.value = value;
        };
        put('product-title', snap.title);
        put('product-price', snap.price);
        put('product-composition', snap.composition);
      }
      if (!this.editorHasMeaningfulContent?.()) return;

      const titleEl = document.getElementById('product-title');
      if (titleEl && !titleEl.value.trim()) titleEl.value = 'Черновик';

      const status = this.currentProduct?.status === 'published' ? 'published' : 'draft';
      await this.saveProduct(status, { andNew: false });
    } catch (err) {
      console.warn('[editor] refresh draft save failed:', err);
      this.toast('Не удалось убрать карточку в черновик. Она в зелёном баннере — «Продолжить».', 'error');
    } finally {
      this._flushingRefreshDraft = false;
    }
  },

  async restoreParkedEditorDraft(opts = {}) {
    const keepClosed = !!opts.keepClosed;
    const draft = this.readParkedEditorDraft();
    if (!draft) {
      this.toast('Локальный черновик не найден', 'error');
      this.updateParkedDraftBanner();
      return;
    }
    this.resetForm({ preserveStudioDraft: true });
    this.currentProduct = {
      id: draft.productId || null,
      status: draft.status || 'draft',
      photos: [],
      scene: draft.scene || 'auto',
      tags: Array.isArray(draft.tags) ? draft.tags : [],
      client_options: draft.client_options && typeof draft.client_options === 'object'
        ? { ...draft.client_options }
        : {}
    };

    Object.entries(draft.fields || {}).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el && value != null) el.value = value;
    });
    if ((draft.status || 'draft') !== 'published') {
      const articleEl = document.getElementById('product-article');
      if (articleEl) articleEl.value = '';
    }
    Object.entries(draft.checks || {}).forEach(([id, checked]) => {
      const el = document.getElementById(id);
      if (el && el.type === 'checkbox') el.checked = !!checked;
    });

    const sceneSelect = document.getElementById('scene-select');
    if (sceneSelect) sceneSelect.value = draft.scene || 'auto';
    this.currentProduct.scene = draft.scene || 'auto';
    this.syncSceneRailUi?.(this.currentProduct.scene);

    this.currentProduct.photos = (draft.photos || [])
      .filter((p) => p.url)
      .map((p) => ({
        id: p.id || Date.now() + Math.random(),
        url: p.url,
        uploaded: !!p.uploaded,
        type: p.type
      }));

    if (draft.studio) {
      this.studioSourceUrl = draft.studio.sourceUrl || draft.studio.originalUrl || null;
      this.studioMasterDataUrl = draft.studio.masterUrl || null;
      this.studioMasterBackupUrl = draft.studio.masterUrl || null;
      this.studioMasterBaseUrl = draft.studio.masterUrl || null;
      this.studioCompare = {
        original: draft.studio.originalUrl || draft.studio.sourceUrl || null,
        master: draft.studio.masterUrl || null
      };
    }

    this.renderPhotos?.();
    this.renderStudioCompare?.();
    this.syncStudioModeHint?.();
    this.setUnitBalloonType?.(draft.unit_type || draft.client_options?.unit_type || '');
    this.setUnitBalloonWho?.(draft.unit_who || draft.client_options?.unit_who || '');
    this.setUnitHoliday?.(draft.client_options?.unit_holiday || '');
    this.setInscriptionSurface?.(draft.inscription_surface || draft.client_options?.inscription_surface || '');
    const extraEl = document.getElementById('rental-extra');
    if (extraEl && draft.fields?.['rental-extra'] == null) {
      extraEl.value = draft.client_options?.rental_extra || '';
    }
    this.syncPhotozoneRentalPreview?.();
    this.syncEditorSteps?.();
    this.syncAIFillGate?.();
    this.syncAdvanceOrderFromScene?.();
    this.syncRequiredFieldHighlights?.();
    this.syncEditorTitle?.(draft.fields?.['product-title'] || '');

    if (!draft.productId) {
      const hasMaster = !!(draft.studio?.masterUrl || this.hasStudioMasterReady?.());
      const hasPhotos = (this.currentProduct.photos || []).length > 0;
      if (hasMaster || (draft.fields?.['product-composition'] || draft.fields?.['product-price'])) {
        this.goStep1Phase?.('c', { skipGate: true });
      } else {
        this.goStep1Phase?.('a', { skipGate: true });
      }
    }

    const modeLabel = document.getElementById('editor-mode-label');
    if (modeLabel) modeLabel.textContent = draft.productId ? 'РЕДАКТИРОВАНИЕ' : 'СОЗДАНИЕ';
    const titleEl = document.getElementById('editor-title');
    if (titleEl) titleEl.textContent = draft.title || 'Черновик';

    if (!keepClosed) this.switchTab('create');
    this.updateParkedDraftBanner();

    if (!draft.productId && draft.studio?.hasIdbDraft && !this.currentProduct.photos.length) {
      await this.restoreActiveStudioDraftIfAny?.({ keepClosed });
    }

    this.updateEditorAutosaveHint(draft.savedAt);
    if (!keepClosed) this.toast('Локальный черновик восстановлен', 'success');
  },

  // === Автозаполнение: артикул и slug ===
  wireFormHelpers() {
    const titleEl = document.getElementById('product-title');
    const slugEl = document.getElementById('product-slug');
    if (titleEl && slugEl) {
      titleEl.addEventListener('blur', () => {
        if (!slugEl.value.trim()) slugEl.value = this.slugify(titleEl.value);
      });
    }
    const catEl = document.getElementById('product-category');
    if (catEl && !catEl.dataset.articleWired) {
      catEl.dataset.articleWired = '1';
      catEl.addEventListener('change', () => {
        this.syncUnitBalloonForm?.(true);
        this.syncAdvanceOrderFromScene?.();
        this.renderShelfWhoPicks?.();
      });
    }

    const priceEl = document.getElementById('product-price');
    if (priceEl && !priceEl.dataset.budgetWired) {
      priceEl.dataset.budgetWired = '1';
      priceEl.addEventListener('change', () => {
        this.syncBudgetFromPrice?.();
        this.scheduleSaveActiveStudioDraft?.();
      });
      priceEl.addEventListener('input', () => {
        this.syncBudgetFromPrice?.();
        this.scheduleSaveActiveStudioDraft?.();
      });
    }

    const compEl = document.getElementById('product-composition');
    if (compEl && !compEl.dataset.optsWired) {
      compEl.dataset.optsWired = '1';
      const syncOpts = () => {
        this.syncAdvanceOrderFromScene?.();
        this.scheduleSaveActiveStudioDraft?.();
      };
      compEl.addEventListener('input', syncOpts);
      compEl.addEventListener('change', syncOpts);
    }

    ['product-title', 'product-short-desc', 'product-full-desc'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.dataset.optsWired) return;
      el.dataset.optsWired = '1';
      const syncOpts = () => this.syncAdvanceOrderFromScene?.();
      el.addEventListener('input', syncOpts);
      el.addEventListener('change', syncOpts);
    });

    this.syncUnitBalloonForm?.(false);
  },

  isUnitBalloonMode() {
    const cat = document.getElementById('product-category')?.value || '';
    if (cat === 'Шары поштучно') return true;
    const shelves = (typeof UNIT_BALLOON_TYPES !== 'undefined')
      ? Object.values(UNIT_BALLOON_TYPES).map((t) => t.tag)
      : [];
    return shelves.includes(cat);
  },

  /** Клик по другой сцене отпускает «Шары поштучно», иначе рельс сразу возвращается. */
  releaseUnitSceneLock() {
    if (!this.isUnitBalloonMode()) return;
    const cat = document.getElementById('product-category');
    if (cat) cat.value = '';
  },

  syncUnitBalloonForm(fromUser = false) {
    if (this._resettingForm) return;
    const form = document.getElementById('product-form');
    const titleEl = document.getElementById('product-title');
    const catEl = document.getElementById('product-category');
    const sceneEl = document.getElementById('scene-select');

    // Сцена «Шар поштучно» → категория
    if (fromUser && sceneEl?.value === 'unit_balloon' && catEl && catEl.value !== 'Шары поштучно') {
      catEl.value = 'Шары поштучно';
    }

    const unit = this.isUnitBalloonMode();
    if (form) form.classList.toggle('is-unit-balloon', unit);

    if (unit) {
      if (this.currentProduct) this.currentProduct.scene = 'unit_balloon';
      if (sceneEl && sceneEl.value !== 'unit_balloon') sceneEl.value = 'unit_balloon';
      this.syncSceneRailUi?.('unit_balloon');
      if (titleEl) titleEl.placeholder = 'Точное название как у поставщика';
      this.syncStudioModeHint?.();
      this.syncUnitCharacterWrap?.();
      this.syncUnitHolidayControl?.();
      this.scheduleUnitCharacterDetect?.();
    } else {
      if (fromUser && sceneEl?.value === 'unit_balloon') {
        if (this.currentProduct) this.currentProduct.scene = 'auto';
        sceneEl.value = 'auto';
        this.syncSceneRailUi?.('auto');
      }
      if (titleEl) titleEl.placeholder = 'Например: Тёмный рыцарь';
      this.syncStudioModeHint?.();
      this.syncUnitCharacterWrap?.();
      this.syncUnitHolidayControl?.();
    }
    this.syncEditorSteps?.();
  },

  wireFilters() {
    ['search-products', 'filter-status'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const resetAndRender = () => {
        this.listVisible = this.listPageSize;
        this.listGroupVisible = {};
        this.renderProducts();
      };
      el.addEventListener('input', resetAndRender);
      el.addEventListener('change', resetAndRender);
    });
  },

  showMoreProducts(groupId) {
    if (groupId) {
      const cur = this.listGroupVisible[groupId] || this.listPageSize;
      this.listGroupVisible[groupId] = cur + this.listPageSize;
    } else {
      this.listVisible += this.listPageSize;
    }
    this.renderProducts();
  },

  /** Полка внутри группы. Праздники — по дате, персонажи — по герою, поштучные — по подтипу. */
  productShelfLabel(groupId, product) {
    if (groupId === 'holidays') {
      const tags = [product.category].concat(product.tags || []).filter(Boolean);
      return LIST_HOLIDAYS.find((h) => tags.includes(h)) || product.category || 'Другое';
    }
    if (groupId === 'characters') {
      return String(product.character || product.character_name || '').trim() || 'Без имени';
    }
    if (groupId === 'unit') {
      const UNIT_SHELF_ORDER = ['Шары с рисунком', 'Ходячие фигуры', 'Круги, звёзды и сердца', 'Фольгированные фигуры', 'Фольгированные цифры', 'Латексные шары', 'Шары с конфетти', 'Шары хром', 'Шары Super Agate', 'Шары Браш', 'Дабл стафф', 'Шары Bubble', 'Парящие шары', 'Светящиеся шары'];
      const allTags = [product.category].concat(product.tags || []).filter(Boolean);
      const found = UNIT_SHELF_ORDER.find((s) => allTags.includes(s));
      if (found) return found;
      if (LIST_HOLIDAYS.includes(product.category)) return product.category;
      return 'Разное';
    }
    return product.category || 'Без категории';
  },

  /** Все полки карточки: категория и каждая отмеченная галочка. */
  productPlacements(p) {
    const labels = [p.category].concat(Array.isArray(p.tags) ? p.tags : [])
      .map((t) => String(t || '').trim())
      .filter(Boolean);
    const unique = [...new Set(labels)];
    const isUnit = p.category === 'Шары поштучно' || unique.includes('Шары поштучно');
    const who = ((typeof TAGS !== 'undefined' && TAGS.forWho) || []).filter((t) => t !== 'Универсальные');
    const occasions = (typeof TAGS !== 'undefined' && TAGS.occasion) || [];
    const types = ((typeof TAGS !== 'undefined' && TAGS.type) || [])
      .filter((t) => t !== 'Напольные композиции' && t !== 'Шары поштучно');
    const readyLabels = [...who, ...occasions, ...types];
    const places = [];
    const seen = new Set();
    const add = (group, shelf) => {
      const key = group + '\0' + shelf;
      if (!shelf || seen.has(key)) return;
      seen.add(key);
      places.push({ product: p, group, shelf });
    };
    if (isUnit) add('unit', this.productShelfLabel('unit', p));
    LIST_HOLIDAYS.forEach((h) => { if (unique.includes(h)) add('holidays', h); });
    if (!isUnit) readyLabels.forEach((label) => { if (unique.includes(label)) add('ready', label); });
    if (!isUnit) this.universalWhoShelves(p).forEach((shelf) => add('ready', shelf));
    if (!isUnit && (p.category === 'Универсальные' || unique.includes('Универсальные'))) add('ready', 'Универсальные');
    const character = String(p.character || p.character_name || '').trim();
    if (character && !isUnit) add('characters', character);
    if (!places.length) add('ready', p.category || 'Без категории');
    return places;
  },

  /** Нейтральная карточка без явного «кому»: дети — мальчикам и девочкам, взрослые — ему и ей. */
  universalWhoShelves(p) {
    const labels = [p?.category].concat(Array.isArray(p?.tags) ? p.tags : [])
      .map((t) => String(t || '').trim())
      .filter(Boolean);
    if (!labels.includes('Универсальные')) return [];
    const explicit = ['Для мальчика', 'Для девочки', 'Для него', 'Для неё', 'Для мамы', 'Геймерам'];
    if (explicit.some((name) => labels.includes(name))) return [];
    if (p?.category === 'Шары поштучно' || labels.includes('Шары поштучно')) return [];
    if (labels.includes('На выписку') || labels.includes('1 годик')) return [];
    const age = String(p?.age_group || '').trim();
    const shelves = [];
    if (age !== 'Для взрослых') shelves.push('Для мальчика', 'Для девочки');
    if (age === 'Для взрослых' || age === 'Для любого возраста') shelves.push('Для него', 'Для неё');
    return shelves;
  },

  renderGroupBody(groupId, items, searching) {
    if (!items.length) return '';
    const rows = items.map((item) => (
      item && item.product ? item : { product: item, shelf: this.productShelfLabel(groupId, item) }
    ));
    if (searching) {
      const seen = new Set();
      return rows.filter(({ product }) => {
        const id = String(product?.id ?? '');
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      }).map(({ product }) => this.renderProductRow(product)).join('');
    }

    const UNIT_SHELF_ORDER = ['Шары с рисунком', 'Ходячие фигуры', 'Круги, звёзды и сердца', 'Фольгированные фигуры', 'Фольгированные цифры', 'Латексные шары', 'Шары с конфетти', 'Шары хром', 'Шары Super Agate', 'Шары Браш', 'Дабл стафф', 'Шары Bubble', 'Парящие шары', 'Светящиеся шары'];
    const who = ((typeof TAGS !== 'undefined' && TAGS.forWho) || []).filter((t) => t !== 'Универсальные');
    const occasions = (typeof TAGS !== 'undefined' && TAGS.occasion) || [];
    const types = ((typeof TAGS !== 'undefined' && TAGS.type) || [])
      .filter((t) => t !== 'Напольные композиции' && t !== 'Шары поштучно');
    const shelfOrder = groupId === 'holidays'
      ? LIST_HOLIDAYS
      : (groupId === 'unit'
        ? [...UNIT_SHELF_ORDER, ...LIST_HOLIDAYS, 'Разное']
        : [...who, 'Универсальные', ...occasions, ...types]);
    const buckets = new Map();
    rows.forEach(({ product, shelf }) => {
      const label = shelf || 'Без категории';
      if (!buckets.has(label)) buckets.set(label, []);
      const list = buckets.get(label);
      if (!list.some((row) => row.id === product.id)) list.push(product);
    });
    const sorted = [...buckets.entries()].sort((a, b) => {
      const ai = shelfOrder.indexOf(a[0]);
      const bi = shelfOrder.indexOf(b[0]);
      if (ai >= 0 && bi >= 0) return ai - bi;
      if (ai >= 0) return -1;
      if (bi >= 0) return 1;
      return a[0].localeCompare(b[0], 'ru');
    });
    if (sorted.length <= 1) return this.renderShelfRows(sorted[0][0], sorted[0][1]);
    return sorted.map(([label, shelfItems]) => {
      const key = `${groupId}::${label}`;
      const subOpen = !!(this.listExpandedSubgroups && this.listExpandedSubgroups[key]);
      const labelJs = String(label).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const body = subOpen ? this.renderShelfRows(label, shelfItems) : '';
      return `
        <section class="product-subgroup${subOpen ? ' is-open' : ''}">
          <button type="button" class="product-subgroup-header" onclick="app.toggleListSubgroup('${groupId}', '${labelJs}')" aria-expanded="${subOpen}">
            <strong>${this.escapeHtml(label)}</strong>
            <span class="product-subgroup-count">${shelfItems.length}</span>
            <span class="product-subgroup-toggle" aria-hidden="true">${subOpen ? '−' : '+'}</span>
          </button>
          <div class="product-subgroup-body${subOpen ? '' : ' hidden'}">${body}</div>
        </section>`;
    }).join('');
  },

  toggleListSubgroup(groupId, label) {
    const key = `${groupId}::${label}`;
    this.listExpandedSubgroups = this.listExpandedSubgroups || {};
    this.listExpandedSubgroups[key] = !this.listExpandedSubgroups[key];
    this.renderProducts();
  },

  /** Одноцветные сердца и звёзды по 300 ₽. Та же проверка на витрине. */
  shapeAssortKind(p) {
    if (Number(p && p.price) !== 300) return '';
    const tags = [p.category].concat(p.tags || []);
    const opts = p.client_options || {};
    if (!tags.includes('Круги, звёзды и сердца') && opts.unit_type !== 'shapes') return '';
    const title = String(p.title || '').toLowerCase().replace(/ё/g, 'е');
    if (title.startsWith('сердце ')) return 'heart';
    if (title.startsWith('звезда ')) return 'star';
    return '';
  },

  renderShelfRows(label, shelfItems) {
    const rows = shelfItems || [];
    if (label !== 'Круги, звёзды и сердца') return rows.map((p) => this.renderProductRow(p)).join('');
    const groups = { heart: [], star: [] };
    const rest = [];
    rows.forEach((p) => {
      const kind = this.shapeAssortKind(p);
      if (kind) groups[kind].push(p);
      else rest.push(p);
    });
    const blocks = ['heart', 'star'].map((kind) => {
      const items = groups[kind];
      if (items.length < 2) {
        rest.unshift(...items);
        return '';
      }
      items.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'ru'));
      const open = !!(this.listExpandedAssort && this.listExpandedAssort[kind]);
      const name = kind === 'heart' ? 'Сердца' : 'Звёзды';
      const body = open ? items.map((p) => this.renderProductRow(p)).join('') : '';
      return `
        <section class="product-subgroup product-assort${open ? ' is-open' : ''}">
          <button type="button" class="product-subgroup-header" onclick="app.toggleListAssort('${kind}')" aria-expanded="${open}">
            <strong>${name}</strong>
            <span class="product-subgroup-count">${items.length}</span>
            <span class="product-subgroup-toggle" aria-hidden="true">${open ? '−' : '+'}</span>
          </button>
          <div class="product-subgroup-body${open ? '' : ' hidden'}">${body}</div>
        </section>`;
    }).join('');
    return blocks + rest.map((p) => this.renderProductRow(p)).join('');
  },

  toggleListAssort(kind) {
    this.listExpandedAssort = this.listExpandedAssort || {};
    this.listExpandedAssort[kind] = !this.listExpandedAssort[kind];
    this.renderProducts();
  },

  toggleListGroup(groupId) {
    this.listExpandedGroups = this.listExpandedGroups || {};
    const opening = !this.listExpandedGroups[groupId];
    if (opening) {
      Object.keys(this.listExpandedGroups).forEach((id) => {
        if (id !== groupId) this.listExpandedGroups[id] = false;
      });
    }
    this.listExpandedGroups[groupId] = opening;
    if (opening && !this.listGroupVisible[groupId]) {
      this.listGroupVisible[groupId] = this.listPageSize;
    }
    this.renderProducts();
  },

  productListGroupId(p) {
    const tags = [p.category].concat(p.tags || []).filter(Boolean);
    const isUnit = p.category === 'Шары поштучно' || tags.includes('Шары поштучно');
    const isHoliday = tags.some((t) => LIST_HOLIDAYS.includes(t));
    const hasChar = !!(String(p.character || p.character_name || '').trim());
    if (isUnit) return 'unit';
    if (isHoliday) return 'holidays';
    if (hasChar) return 'characters';
    return 'ready';
  },

  /** Герой остаётся в «Персонажах» и ещё раз попадает на полку своей категории. */
  categoryShelfForCharacter(p) {
    if (this.productListGroupId(p) !== 'characters') return '';
    const cat = String(p.category || '').trim();
    if (!cat || cat === 'Шары поштучно') return '';
    return cat;
  },

  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },

  nextArticle(category) {
    const prefix = this.articlePrefixFor(category || document.getElementById('product-category')?.value);
    const used = new Set(
      (this.products || []).map((p) => String(p.article || '').trim().toUpperCase()).filter(Boolean)
    );
    let n = 1;
    let candidate;
    do {
      candidate = `${prefix}-${String(n).padStart(3, '0')}`;
      n += 1;
    } while (used.has(candidate) && n < 10000);
    return candidate;
  },

  articlePrefixFor(category) {
    // Новая полка каталога добавляется сюда в том же изменении, что и в CATEGORIES.
    // Иначе «Опубликовать» выдаст префикс DG.
    const map = {
      'Для мальчика': 'BOY',
      'Для девочки': 'GRL',
      'Универсальные': 'UNI',
      'Для неё': 'HER',
      'Для мамы': 'MOM',
      'Для него': 'HIM',
      'Геймерам': 'GMR',
      'Юбилей': 'JUB',
      '1 годик': 'Y1',
      'Крещение': 'CHR',
      'Гендер-пати': 'GND',
      'На выписку': 'BAB',
      'Свадьба и девичник': 'WED',
      'Выпускной': 'GRD',
      'Новый год': 'NY',
      '14 февраля': 'V14',
      '23 февраля': 'F23',
      '8 марта': 'M8',
      '1 сентября': 'S1',
      'День учителя': 'TCH',
      'Фигуры из шаров': 'FIG',
      'Напольные композиции': 'FLR',
      'Букет из шаров': 'BQT',
      'Цветы из шаров': 'FLW',
      'Букет с мишками': 'TDY',
      'Букет с бабочками': 'BTF',
      'Букет из мыльных роз': 'BSR',
      'Крафтовый букет': 'CRF',
      'Мишки из роз': 'MRS',
      'Мыльные розы': 'MLR',
      'Шар-сюрприз': 'SUR',
      'Коробка-сюрприз': 'BOX',
      'Фотозона': 'PHT',
      'Арка из шаров': 'ARK',
      'Шары поштучно': 'UNT',
      'Парящие шары': 'UNT',
      'Дабл стафф': 'UNT',
      'Светящиеся шары': 'UNT'
    };
    return map[category] || 'DG';
  },

  /**
   * Артикул на «Опубликовать» — по разделу, который оставил оператор.
   * Тот же раздел и уже выданный номер не меняем. Другой раздел — новый префикс.
   * Поштучные шары всегда UNT: полка у них часто праздник, а не «Шары поштучно».
   */
  articleCategoryForPublish(category) {
    const scene = this.currentProduct?.scene || document.getElementById('scene-select')?.value || '';
    if (scene === 'unit_balloon') return 'Шары поштучно';
    return category || document.getElementById('product-category')?.value || '';
  },

  syncArticlePreview(category) {
    const articleEl = document.getElementById('product-article');
    if (!articleEl) return '';
    const cat = this.articleCategoryForPublish(category);
    const sameShelf = !!this._articleBasisValue && cat === this._articleBasisCategory;
    articleEl.value = sameShelf ? this._articleBasisValue : (cat ? this.nextArticle(cat) : '');
    const meta = document.getElementById('ai-review-meta');
    if (meta) meta.textContent = articleEl.value ? `Арт. ${articleEl.value}` : 'Артикул при публикации';
    return articleEl.value;
  },

  /** Главная полка «для кого»: обе стороны или «Универсальные» дают UNI. */
  whoCategoryFromTags(tags) {
    const list = Array.isArray(tags) ? tags : [];
    const boy = list.includes('Для мальчика');
    const girl = list.includes('Для девочки');
    const him = list.includes('Для него');
    const her = list.includes('Для неё');
    if (list.includes('Универсальные') || (boy && girl) || (him && her)) return 'Универсальные';
    const singles = ['Для мальчика', 'Для девочки', 'Для него', 'Для неё', 'Для мамы', 'Геймерам'];
    return singles.find((name) => list.includes(name)) || '';
  },

  checkedSectionTags() {
    const overlay = document.getElementById('ai-review-overlay');
    const reviewOpen = !!(overlay && !overlay.hidden && !overlay.classList.contains('hidden'));
    const selector = reviewOpen
      ? '#ai-review-tags-for-who input:checked, #ai-review-tags-occasion input:checked, #ai-review-tags-dates input:checked, #ai-review-tags-type input:checked'
      : '#tags-for-who input:checked, #tags-occasion input:checked, #tags-dates input:checked, #tags-type input:checked';
    return [...document.querySelectorAll(selector)].map((el) => el.value);
  },

  /**
   * Ручная галочка раздела в окне проверки или в форме.
   * Включённый раздел становится категорией и получает свой префикс.
   * Снятие текущего раздела отдаёт артикул другому отмеченному разделу.
   * Полка-повод остаётся главной, пока её галочка включена.
   */
  applyManualShelfChoice(tag, checked) {
    const name = String(tag || '').trim();
    if (!name || this.articlePrefixFor(name) === 'DG') return;
    const catEl = document.getElementById('product-category');
    const reviewCat = document.getElementById('ai-review-category');
    const setCat = (value) => {
      const next = String(value || '').trim();
      if (catEl) catEl.value = next;
      if (reviewCat) {
        const has = [...reviewCat.options].some((opt) => opt.value === next);
        if (has || !next) reviewCat.value = next;
      }
      this.syncArticlePreview?.(next);
    };
    const forWho = (typeof TAGS !== 'undefined' && TAGS.forWho) || [];
    const tags = this.checkedSectionTags();
    const current = String(catEl?.value || '').trim();
    if (forWho.includes(name)) {
      if (current && !forWho.includes(current) && tags.includes(current)) return;
      setCat(this.whoCategoryFromTags(tags) || this.categoryFromSectionTags?.(tags) || '');
      return;
    }
    if (checked) {
      setCat(name);
      return;
    }
    if (current !== name) return;
    setCat(this.categoryFromSectionTags?.(tags) || '');
  },

  assignArticleForPublish(category) {
    return this.syncArticlePreview(category);
  },

  slugify(str) {
    const map = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
    return String(str || '').toLowerCase().split('')
      .map(ch => (map[ch] !== undefined ? map[ch] : ch)).join('')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  },

  newProduct() {
    if (this.hasParkedEditorDraft?.()) {
      const keep = confirm(
        'Есть локальный черновик (ещё не на сервере).\n\nОК — продолжить его\nОтмена — оставить его в баннере и открыть новую пустую карточку'
      );
      if (keep) {
        this.restoreParkedEditorDraft();
        return;
      }
      // Не удаляем parked — баннер останется; просто новая пустая форма
    }
    this.resetForm();
    this.switchTab('create');
    this.updateParkedDraftBanner?.();
    this.toast('Новая карточка', 'info');
  },

  /** Отложить текущее локально и сразу открыть новую карточку (без удаления parked). */
  parkAndNewProduct() {
    if (document.getElementById('product-form')?.classList.contains('is-studio-busy')) {
      this.toast('Дождитесь окончания Master — потом можно отложить', 'info');
      return;
    }
    if (this.editorHasMeaningfulContent?.()) {
      this.parkEditorDraft?.(true);
    }
    this.clearActiveStudioDraft?.();
    this.resetForm();
    this.switchTab('create');
    this.updateParkedDraftBanner?.();
    this.toast('Отложено локально. Новая карточка — прежнюю вернёте из зелёного баннера', 'success');
  },

  readAdminSettings() {
    try {
      const saved = localStorage.getItem('vigsharm_admin_settings');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  },

  writeAdminSettings(patch = {}) {
    const settings = { ...this.readAdminSettings(), ...patch };
    localStorage.setItem('vigsharm_admin_settings', JSON.stringify(settings));
    return settings;
  },

  loadSettings() {
    try {
      const settings = this.readAdminSettings();
      const savedWorker = String(settings.workerUrl || '').replace(/\/$/, '');
      this.workerUrl = savedWorker || this.workerUrl || 'https://api.vigsharm.ru';
      this.adminApiKey = settings.adminApiKey || '';
      this.cloudinaryCloudName = settings.cloudinaryCloudName || '';
      this.cloudinaryUploadPreset = settings.cloudinaryUploadPreset || '';
      this.imgbbApiKey = settings.imgbbApiKey || '';

      // Миграция: удаляем старый небезопасный ключ
      if (settings.nordrouterKey) {
        delete settings.nordrouterKey;
        localStorage.setItem('vigsharm_admin_settings', JSON.stringify(settings));
        console.warn('⚠️ NordRouter API ключ удалён из localStorage (теперь хранится в Worker secrets)');
      }

      // Загружаем эталонный фон и руку
      this.studioReferenceBackgroundUrl = settings.studioReferenceBackgroundUrl || '';
      this.studioReferenceCeilingUrl = settings.studioReferenceCeilingUrl || '';
      this.studioReferenceCeilingVersion = settings.studioReferenceCeilingVersion || '';
      this.studioReferenceTableUrl = settings.studioReferenceTableUrl || '';
      this.studioReferenceTableVersion = settings.studioReferenceTableVersion || '';
      this.studioReferenceBaubleTreeUrl = settings.studioReferenceBaubleTreeUrl || '';
      this.studioReferenceBaubleTreeVersion = settings.studioReferenceBaubleTreeVersion || '';
      this.studioReferenceBaubleTableUrl = settings.studioReferenceBaubleTableUrl || '';
      this.studioReferenceBaubleTableVersion = settings.studioReferenceBaubleTableVersion || '';
      this.studioReferenceHandUrl = settings.studioReferenceHandUrl || '';
      this.studioReferenceHandVersion = settings.studioReferenceHandVersion || '';

      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || '';
      };
      setVal('worker-url', this.workerUrl);
      setVal('admin-api-key', this.adminApiKey);
      setVal('cloudinary-cloud-name', this.cloudinaryCloudName);
      setVal('cloudinary-upload-preset', this.cloudinaryUploadPreset);
      setVal('imgbb-api-key', this.imgbbApiKey);
    } catch (e) {}
  },

  saveSettings() {
    this.workerUrl = document.getElementById('worker-url')?.value.trim() || this.workerUrl || '';
    this.adminApiKey = document.getElementById('admin-api-key')?.value.trim() || '';
    this.cloudinaryCloudName = document.getElementById('cloudinary-cloud-name')?.value.trim() || '';
    this.cloudinaryUploadPreset = document.getElementById('cloudinary-upload-preset')?.value.trim() || '';
    this.imgbbApiKey = document.getElementById('imgbb-api-key')?.value.trim() || '';
    try {
      // Важно: merge, а не замена объекта — иначе Cloudinary/эталоны сбрасываются
      this.writeAdminSettings({
        workerUrl: this.workerUrl,
        adminApiKey: this.adminApiKey,
        cloudinaryCloudName: this.cloudinaryCloudName,
        cloudinaryUploadPreset: this.cloudinaryUploadPreset,
        imgbbApiKey: this.imgbbApiKey,
        studioReferenceBackgroundUrl: this.studioReferenceBackgroundUrl || '',
        studioReferenceCeilingUrl: this.studioReferenceCeilingUrl || '',
        studioReferenceCeilingVersion: this.studioReferenceCeilingVersion || '',
        studioReferenceTableUrl: this.studioReferenceTableUrl || '',
        studioReferenceTableVersion: this.studioReferenceTableVersion || '',
        studioReferenceBaubleTreeUrl: this.studioReferenceBaubleTreeUrl || '',
        studioReferenceBaubleTreeVersion: this.studioReferenceBaubleTreeVersion || '',
        studioReferenceBaubleTableUrl: this.studioReferenceBaubleTableUrl || '',
        studioReferenceBaubleTableVersion: this.studioReferenceBaubleTableVersion || '',
        studioReferenceHandUrl: this.studioReferenceHandUrl || '',
        studioReferenceHandVersion: this.studioReferenceHandVersion || ''
      });
      this.toast('Настройки сохранены', 'success');
    } catch (e) {
      this.toast('Ошибка сохранения', 'error');
    }
  },

  installAuthGate() {
    if (this._authGateInstalled) return;
    this._authGateInstalled = true;
    const orig = window.fetch.bind(window);
    const self = this;
    // У разных провайдеров и VPN режется то один, то другой адрес воркера.
    // Сетевой обрыв — повторяем запрос на втором адресе и запоминаем рабочий.
    const WORKER_HOSTS = ['https://api.vigsharm.ru', 'https://vigsharm-api.vigsharm.workers.dev'];
    const hostOf = (url) => WORKER_HOSTS.find((h) => String(url).indexOf(h + '/') === 0);
    window.fetch = async function (input, init) {
      let res;
      try {
        res = await orig(input, init);
      } catch (err) {
        const url = typeof input === 'string' ? input : (input instanceof URL ? input.href : '');
        const host = url && hostOf(url);
        if (!host || err?.name === 'AbortError' || init?.signal?.aborted) throw err;
        const other = WORKER_HOSTS.find((h) => h !== host);
        console.warn('[worker] ' + host + ' недоступен, пробую ' + other);
        res = await orig(other + url.slice(host.length), init);
        if (self.workerUrl === host) {
          self.workerUrl = other;
          try { self.writeAdminSettings({ workerUrl: other }); } catch (e) { /* ignore */ }
          const field = document.getElementById('worker-url');
          if (field) field.value = other;
        }
      }
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (res.status === 401 && self.workerUrl && String(url).indexOf(self.workerUrl) === 0) {
          self.showAdminGate(true);
        }
      } catch (e) { /* ignore */ }
      return res;
    };
  },

  showAdminGate(badKey) {
    const gate = document.getElementById('admin-gate');
    const err = document.getElementById('admin-gate-error');
    const input = document.getElementById('admin-gate-key');
    if (!gate) return;
    if (err) err.hidden = !badKey;
    if (input && !badKey) input.value = '';
    gate.classList.remove('hidden');
    input?.focus();
  },

  hideAdminGate() {
    document.getElementById('admin-gate')?.classList.add('hidden');
    const err = document.getElementById('admin-gate-error');
    if (err) err.hidden = true;
  },

  submitAdminGate() {
    const value = document.getElementById('admin-gate-key')?.value.trim() || '';
    if (!value) return;
    this.adminApiKey = value;
    this.writeAdminSettings({ adminApiKey: value });
    const field = document.getElementById('admin-api-key');
    if (field) field.value = value;
    this.hideAdminGate();
    this.loadProducts();
    this.toast('Ключ сохранён', 'success');
  },

  logoutAdmin() {
    this.adminApiKey = '';
    this.writeAdminSettings({ adminApiKey: '' });
    const field = document.getElementById('admin-api-key');
    if (field) field.value = '';
    this.showAdminGate(false);
  },

  clearSettings() {
    if (!confirm('Удалить настройки подключения (Worker, ключ, Cloudinary)? Черновики товаров не трогаем.')) return;
    try {
      localStorage.removeItem('vigsharm_admin_settings');
    } catch (e) { /* ignore */ }
    this.workerUrl = 'https://api.vigsharm.ru';
    this.adminApiKey = '';
    this.cloudinaryCloudName = '';
    this.cloudinaryUploadPreset = '';
    this.imgbbApiKey = '';
    this.studioReferenceBackgroundUrl = '';
    this.studioReferenceCeilingUrl = '';
    this.studioReferenceCeilingVersion = '';
    this.studioReferenceTableUrl = '';
    this.studioReferenceTableVersion = '';
    this.studioReferenceBaubleTreeUrl = '';
    this.studioReferenceBaubleTreeVersion = '';
    this.studioReferenceBaubleTableUrl = '';
    this.studioReferenceBaubleTableVersion = '';
    this.studioReferenceHandUrl = '';
    this.studioReferenceHandVersion = '';
    this.loadSettings();
    this.updateReferenceBackgroundUI?.();
    this.updateReferenceHandUI?.();
    this.toast('Настройки очищены', 'success');
  },

  setupTabs() {
    document.querySelectorAll('.header-link[data-tab]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchTab(link.dataset.tab);
      });
    });
  },

  switchTab(tab) {
    document.querySelectorAll('.header-link[data-tab]').forEach(l => {
      l.classList.toggle('active', l.dataset.tab === tab);
    });
    document.querySelectorAll('.tab-content').forEach(c => {
      const on = c.id === `tab-${tab}`;
      c.classList.toggle('hidden', !on);
      // native [hidden] — страховка, если CSS-класс .hidden перебьют
      if (on) c.removeAttribute('hidden');
      else c.setAttribute('hidden', '');
      c.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    if (tab !== 'create') {
      document.body.classList.remove('admin-editor-open');
      this.markEditorOpen?.(false);
      this.updateParkedDraftBanner?.();
    } else {
      document.body.classList.add('admin-editor-open');
      this.markEditorOpen?.(true);
      this.updateParkedDraftBanner?.();
      this.updateEditorAutosaveHint?.(this._editorParkedAt || '');
      window.scrollTo(0, 0);
    }
    if (tab === 'orders') this.loadOrders?.();
    if (tab === 'price') this.loadPriceList?.();
    if (tab === 'settings') this.refreshVkSettingsStatus?.();
  },

  async loadProductsSnapshot() {
    const res = await fetch('../data/products.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data && data.products);
    if (!Array.isArray(list) || !list.length) throw new Error('пустой снимок');
    return this.renameBrushShelf(list);
  },

  /** Старый тег полки: в списке и в форме показываем «Шары Браш». */
  renameBrushShelf(list) {
    (list || []).forEach((p) => {
      if (!p) return;
      if (p.category === 'Шары Brush') p.category = 'Шары Браш';
      if (Array.isArray(p.tags)) p.tags = p.tags.map((t) => (t === 'Шары Brush' ? 'Шары Браш' : t));
    });
    return list;
  },

  /** Карточки, которые уже лежат в снимке витрины, но ещё не созданы в базе админки. */
  async mergeSnapshotOnlyProducts() {
    let snap = [];
    try { snap = await this.loadProductsSnapshot(); } catch { return; }
    const have = new Set((this.products || []).map((p) => String(p.slug || '')));
    snap.forEach((p) => {
      const page = String(p?.client_options?.order_page || '');
      const slug = String(p?.slug || '');
      if (page !== 'bauble-feather-lite.html' && slug !== 'elochnyj-shar-s-peryami') return;
      if (!slug || have.has(slug)) return;
      const abs = (url) => {
        const s = String(url || '');
        if (s.startsWith('preview/')) return 'https://vigsharm.ru/' + s;
        if (s.startsWith('/preview/')) return 'https://vigsharm.ru' + s;
        return s;
      };
      const photos = (Array.isArray(p.photos) ? p.photos : []).map(abs).filter(Boolean);
      this.products.push({
        ...p,
        photos,
        main_photo: abs(p.main_photo) || photos[0] || '',
        thumb_photo: abs(p.thumb_photo) || photos[0] || '',
        _snapshotOnly: true
      });
      have.add(slug);
    });
  },

  async loadProducts() {
    const container = document.getElementById('products-list');
    const showSnapshot = async () => {
      const list = await this.loadProductsSnapshot();
      this.products = this.renameBrushShelf(list);
      this.catalogFromSnapshot = true;
      this.hydratePhotoDhashesFromCache?.();
      this.startPhotoDhashBackfill?.();
      if (this._pendingPhotoDhash) this.showPhotoDuplicateMatches?.(this._pendingPhotoDhash);
      this.renderProducts();
      this.toast('Каталог из снимка сайта (API недоступен). Сохранение заработает, когда API ответит.', 'info');
    };
    if (!this.workerUrl) {
      try {
        await showSnapshot();
      } catch (e) {
        if (container) container.innerHTML = '<div class="empty-state"><div class="icon">🔗</div><div class="title">Worker не настроен</div><p class="text-muted mt-1">Укажите Worker API URL во вкладке «Настройки»</p></div>';
      }
      return;
    }
    try {
      const res = await fetch(`${this.workerUrl}/api/products`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(25000)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status + (res.status === 401 ? ' — нужен ключ администратора' : ''));
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Ответ API без ok');
      this.catalogFromSnapshot = false;
      this.products = this.renameBrushShelf(data.products || []);
      await this.mergeSnapshotOnlyProducts?.();
      this.hydratePhotoDhashesFromCache?.();
      this.startPhotoDhashBackfill?.();
      if (this._pendingPhotoDhash) this.showPhotoDuplicateMatches?.(this._pendingPhotoDhash);
      this.renderProducts();
    } catch (e) {
      console.error('Failed to load products', e);
      try {
        await showSnapshot();
      } catch (snapErr) {
        const msg = (e && (e.name === 'TimeoutError' || e.name === 'AbortError'))
          ? 'сервер не ответил'
          : (e && e.message ? e.message : 'неизвестная ошибка');
        if (container) {
          container.innerHTML = '<div class="empty-state"><div class="icon">⚠️</div><div class="title">Загрузка не удалась</div><p class="text-muted mt-1">' + this.escapeHtml(msg) + '</p></div>';
        }
      }
    }
  },

  /**
   * Запуск sync-products.yml через Worker → GitHub Actions → Pages.
   * Нужен секрет Worker GITHUB_SYNC_TOKEN (PAT с Actions: write).
   */
  async deployStorefrontSync(opts = {}) {
    const quiet = !!opts.quiet;
    const btn = document.getElementById('export-storefront-btn');
    const bannerBtn = document.getElementById('deploy-storefront-btn');
    const buttons = [btn, bannerBtn].filter(Boolean);
    const prevTexts = buttons.map((el) => el.textContent);
    if (!this.workerUrl) {
      alert('Укажите Worker API URL во вкладке «Настройки».');
      return;
    }
    buttons.forEach((el) => {
      el.disabled = true;
      el.textContent = 'Запуск…';
    });
    try {
      const res = await fetch(`${this.workerUrl}/api/admin/sync-storefront`, {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
        body: '{}'
      });
      let data = {};
      try { data = await res.json(); } catch { /* ignore */ }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      this.clearStorefrontDirty();
      this.markVkFeedStale?.();
      const msg = data.message ||
        'Синхронизация запущена. Через 2–5 минут каталог и цены будут на сайте.';
      if (quiet) this.toast(msg, 'success');
      else alert(msg);
    } catch (e) {
      console.error(e);
      alert(
        'Не удалось запустить выкладку.\n' +
          (e.message || e) +
          '\n\nПроверьте Admin API Key и секрет Worker GITHUB_SYNC_TOKEN.\n' +
          'Запасной путь: «Скачать products.json» в меню «Ещё».'
      );
    } finally {
      buttons.forEach((el, i) => {
        el.disabled = false;
        el.textContent = prevTexts[i] || el.textContent;
      });
      this.updateStorefrontSyncUi();
    }
  },

  /** Тот же отбор, что scripts/slim-storefront-products.mjs: витрине не нужны черновики и поля студии. */
  slimStorefrontProducts(list) {
    const drop = { created_at: 1, updated_at: 1, budget: 1, occasion: 1, target_audience: 1 };
    const dropOpt = { studio_original_url: 1, photo_dhash: 1 };
    return (Array.isArray(list) ? list : []).filter((p) => {
      if (!p) return false;
      if (p.status && p.status !== 'published') return false;
      const show = p.show_on_site;
      return !(show === false || show === 0 || show === '0');
    }).map((p) => {
      const out = {};
      Object.keys(p).forEach((key) => {
        if (drop[key]) return;
        const value = p[key];
        if (key === 'client_options' && value && typeof value === 'object' && !Array.isArray(value)) {
          const opts = {};
          Object.keys(value).forEach((optKey) => {
            if (dropOpt[optKey]) return;
            const optVal = value[optKey];
            if (optVal === null || optVal === '') return;
            opts[optKey] = optVal;
          });
          out.client_options = opts;
          return;
        }
        if (value === null || value === '') return;
        out[key] = value;
      });
      return out;
    });
  },

  /**
   * Снимок каталога для витрины (data/products.json) — ручной запасной путь.
   * Браузер не пишет в репозиторий — скачивает файл; дальше положить в data/ или:
   *   node scripts/export-products-snapshot.mjs
   */
  async exportStorefrontSnapshot(opts = {}) {
    const quiet = !!opts.quiet;
    if (!this.workerUrl) {
      alert('Укажите Worker API URL во вкладке «Настройки».');
      return;
    }
    try {
      const res = await fetch(`${this.workerUrl}/api/products?full=1`, {
        cache: 'no-store',
        headers: this.authHeaders()
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || data.ok !== true || !Array.isArray(data.products) || !data.products.length) {
        throw new Error('Пустой или неверный ответ API');
      }
      const products = this.slimStorefrontProducts(data.products);
      const blob = new Blob(
        [JSON.stringify({ ok: true, products }, null, 2) + '\n'],
        { type: 'application/json;charset=utf-8' }
      );
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'products.json';
      a.click();
      URL.revokeObjectURL(a.href);
      if (quiet) {
        this.toast(`Скачан products.json (${products.length} товаров) → data/`, 'success');
      } else {
        alert(
          `Скачан products.json (${products.length} товаров).\n\n` +
            'Положите файл в data/products.json в репозитории и задеплойте сайт.\n' +
            'Или нажмите «Выложить на сайт» — деплой через GitHub Actions.\n' +
            'Или из корня проекта: node scripts/export-products-snapshot.mjs'
        );
      }
    } catch (e) {
      console.error(e);
      alert(
        'Не удалось выгрузить каталог.\n' +
          (e.message || e) +
          '\nЕсли Worker недоступен (РФ) — включите VPN или запустите скрипт с машины с доступом.'
      );
    }
  },

  setStatusFilter(status) {
    const select = document.getElementById('filter-status');
    if (select) select.value = status || '';
    this.listVisible = this.listPageSize;
    this.listGroupVisible = {};
    this.renderProducts();
  },

  getFilteredProducts() {
    const q = (document.getElementById('search-products')?.value || '').trim().toLowerCase();
    const status = document.getElementById('filter-status')?.value || '';
    return this.products.filter(p => {
      if (status && (p.status || 'draft') !== status) return false;
      if (q) {
        const hay = ((p.title || '') + ' ' + (p.article || '')).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  },

  budgetLabelFromPrice(price) {
    const n = Number(price);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1000) return 'до 1 000 ₽';
    if (n < 2000) return '1 000–2 000 ₽';
    if (n < 3500) return '2 000–3 500 ₽';
    if (n < 5000) return '3 500–5 000 ₽';
    if (n < 8000) return '5 000–8 000 ₽';
    return 'от 8 000 ₽';
  },

  thumbUrl(url) {
    if (!url || url.indexOf('res.cloudinary.com') === -1 || url.indexOf('/image/upload/') === -1) return url;
    const marker = '/image/upload/';
    const i = url.indexOf(marker);
    const rest = url.slice(i + marker.length);
    if (/^[a-z]{1,3}_/.test(rest)) return url;
    return url.slice(0, i) + marker + 'f_auto,q_auto,w_200,c_limit/' + rest;
  },

  renderProductRow(p) {
    const published = p.status === 'published';
    const idJs = String(p.id ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const title = this.escapeHtml(p.title || 'Без названия');
    const article = this.escapeHtml(p.article || '—');
    const category = this.escapeHtml(
      this.productListGroupId(p) === 'unit' ? this.productShelfLabel('unit', p) : (p.category || '—')
    );
    const priceNum = Number(p.price || 0);
    const fullPhoto = p.main_photo
      || (Array.isArray(p.photos) && (typeof p.photos[0] === 'string' ? p.photos[0] : p.photos[0]?.url))
      || '';
    const storedThumb = typeof p.thumb_photo === 'string' && /^https?:\/\//i.test(p.thumb_photo)
      ? p.thumb_photo
      : '';
    const rawPhoto = storedThumb || fullPhoto;
    const photo = this.thumbUrl(this.adminPhotoSrc?.(rawPhoto) || rawPhoto);
    const thumb = photo
      ? `<img src="${this.escapeHtml(photo)}" data-full="${this.escapeHtml(fullPhoto)}" alt="" loading="lazy" decoding="async"/>`
      : '<span class="thumb-fallback" aria-hidden="true">🎈</span>';
    const nextStatus = published ? 'draft' : 'published';
    const thumbAttrs = photo
      ? ` role="button" tabindex="0" title="Увеличить фото" class="product-row-thumb is-zoomable" onclick="event.stopPropagation();app.openLightbox(this.querySelector('img')?.dataset?.full||'')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}"`
      : ' class="product-row-thumb"';
    return `
      <article class="product-row" data-id="${this.escapeHtml(String(p.id ?? ''))}">
        <div${thumbAttrs}>${thumb}</div>
        <div class="product-row-info">
          <div class="product-row-title">${title}</div>
          <div class="product-row-meta">${article} · ${category}</div>
        </div>
        <div class="product-row-price">
          <label class="product-row-price-edit">
            <input type="number" class="product-row-price-input" inputmode="numeric" min="1" step="1"
              value="${priceNum > 0 ? priceNum : ''}"
              aria-label="Цена, рубли"
              onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}"
              onblur="app.updateListPrice('${idJs}', this.value, this)"/>
            <span aria-hidden="true">₽</span>
          </label>
        </div>
        <div class="product-row-status">
          <button type="button" class="badge ${published ? 'success' : 'warning'} product-row-status-btn"
            title="${published ? 'Снять с сайта' : 'Опубликовать на сайте'}"
            onclick="app.toggleStatus('${idJs}', '${nextStatus}')">${published ? 'На сайте' : 'Черновик'}</button>
        </div>
        <div class="product-row-actions">
          <button type="button" class="btn sm primary" onclick="app.editProduct('${idJs}')">Изменить</button>
          <button type="button" class="btn sm outline" onclick="app.duplicateProduct('${idJs}')" title="Копия как черновик">Дубль</button>
          <button type="button" class="btn sm outline" onclick="app.toggleStatus('${idJs}', '${nextStatus}')">${published ? 'Снять' : 'Опубл.'}</button>
          <button type="button" class="btn sm danger" onclick="app.deleteProduct('${idJs}')">Удалить</button>
        </div>
      </article>`;
  },

  renderProducts() {
    const container = document.getElementById('products-list');
    if (!container) return;
    const list = this.getFilteredProducts();

    if (list.length === 0) {
      container.innerHTML = this.products.length === 0
        ? '<div class="empty-state"><div class="icon">🎈</div><div class="title">Нет товаров</div></div>'
        : '<div class="empty-state"><div class="icon">🔍</div><div class="title">Ничего не найдено</div></div>';
      this.renderStats();
      return;
    }

    const q = (document.getElementById('search-products')?.value || '').trim();
    const byGroup = {};
    LIST_GROUPS.forEach((g) => { byGroup[g.id] = []; });
    list.forEach((p) => {
      this.productPlacements(p).forEach((place) => {
        if (!byGroup[place.group]) byGroup[place.group] = [];
        byGroup[place.group].push(place);
      });
    });

    // При поиске — сразу раскрываем группы, где есть совпадения
    if (q) {
      this.listExpandedGroups = this.listExpandedGroups || {};
      LIST_GROUPS.forEach((g) => {
        if ((byGroup[g.id] || []).length) this.listExpandedGroups[g.id] = true;
      });
    }

    const html = LIST_GROUPS.map((g) => {
      const items = byGroup[g.id] || [];
      if (!items.length && q) return '';
      const open = !!(this.listExpandedGroups && this.listExpandedGroups[g.id]);
      const body = open
        ? (this.renderGroupBody(g.id, items, !!q) || '<p class="product-group-empty">Пока пусто</p>')
        : '';
      return `
        <section class="product-group${open ? ' is-open' : ''}" data-group="${g.id}">
          <button type="button" class="product-group-header" onclick="app.toggleListGroup('${g.id}')" aria-expanded="${open}">
            <span class="product-group-icon" aria-hidden="true">${g.icon}</span>
            <span class="product-group-text">
              <strong>${this.escapeHtml(g.title)}</strong>
              <small>${this.escapeHtml(g.note)}</small>
            </span>
            <span class="product-group-count">${new Set(items.map((item) => String((item.product || item).id ?? ''))).size}</span>
            <span class="product-group-toggle" aria-hidden="true">${open ? '−' : '+'}</span>
          </button>
          <div class="product-group-body${open ? '' : ' hidden'}">
            ${body}
          </div>
        </section>`;
    }).filter(Boolean).join('');

    container.innerHTML = html || '<div class="empty-state"><div class="icon">🔍</div><div class="title">Ничего не найдено</div></div>';
    this.renderStats();
  },

  hideCardAudit() {
    const box = document.getElementById('card-audit');
    if (!box) return;
    box.classList.add('hidden');
    box.hidden = true;
    box.innerHTML = '';
  },

  compositionLinesOf(raw) {
    if (Array.isArray(raw)) return raw.map((x) => (typeof x === 'string' ? x : (x && (x.name || x.title)) || '')).map((s) => String(s).trim()).filter(Boolean);
    if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return this.compositionLinesOf(parsed);
      } catch (_) { /* plain text */ }
      return raw.split('\n').map((l) => l.trim()).filter(Boolean);
    }
    return [];
  },

  matchAuditLine(line) {
    let s = String(line || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/гирлянд|фотозон|мольберт|лестниц|табличк|\bарк/.test(s)) return { skip: true };
    let qty = 1;
    const qm = s.match(/^(\d+)\s+(.*)$/);
    if (qm) {
      qty = Math.max(1, Math.min(200, Number(qm[1]) || 1));
      s = qm[2];
    }
    const rules = [
      [/стеклянн.*бабл|бабл.*стеклян/, 'glass-bubble'],
      [/бабл/, 'bubble'],
      [/гендер/, 'gender'],
      [/коробк.*сюрприз|сюрприз.*коробк/, 'box'],
      [/шар[-\s]?сюрприз/, 'surprise'],
      [/крафтов/, 'kraft'],
      [/цвет(ок|ка|ы|ов|ков).*из шаров|из шаров.*цвет/, 'flower'],
      [/фигур.*из шаров|из шаров.*фигур/, 'figure'],
      [/ходяч/, 'walker'],
      [/дабл|double[\s-]?stuff/, 'double'],
      [/конфетти/, 'confetti'],
      [/хром/, 'chrome'],
      [/агат/, 'agate'],
      [/браш|brush/, 'brush'],
      [/парящ/, 'float'],
      [/светящ|светодиод|\bled\b/, 'led'],
      [/рисунк/, 'print'],
      [/цифр/, 'digit'],
      [/фольг.*фигур|фигур.*фольг/, 'foil-figure'],
      [/сердц|звезд|круг/, 'foil-round'],
      [/латекс|гелиев/, 'latex']
    ];
    for (const [re, id] of rules) {
      if (re.test(s)) return { id, qty };
    }
    return null;
  },

  async auditCards() {
    const box = document.getElementById('card-audit');
    if (!box) return;
    if (!this.products || !this.products.length) {
      this.toast('Сначала дождитесь загрузки каталога', 'info');
      return;
    }
    if (!this.priceList || !this.priceList.length) {
      try { await this.loadPriceList?.(); } catch (_) { /* optional */ }
    }
    const prices = {};
    (this.priceList || []).forEach((i) => { prices[i.id] = Number(i.price) || 0; });
    const ages = ['Для малышей', 'Для детей', 'Для подростков', 'Для взрослых', 'Для любого возраста'];
    const budgets = ['до 1 000 ₽', '1 000–2 000 ₽', '2 000–3 500 ₽', '3 500–5 000 ₽', '5 000–8 000 ₽', 'от 8 000 ₽'];
    const issues = [];
    const add = (p, sev, text, field) => issues.push({
      id: p.id, article: p.article || '—', title: p.title || 'Без названия', sev, text, field: field || ''
    });
    const compositionOptional = (p) => {
      const tags = Array.isArray(p.tags) ? p.tags : [];
      return p.category === 'Шары поштучно' || p.category === 'Фотозона' || p.category === 'Арка из шаров'
        || tags.includes('Шары поштучно');
    };
    const normTitle = (t) => String(t || '').toLowerCase().replace(/ё/g, 'е').replace(/\s*\(копия(?:\s*\d+)?\)\s*$/i, '').replace(/\s+/g, ' ').trim();
    const byTitle = new Map();
    const byArticle = new Map();
    (this.products || []).forEach((p) => {
      const key = normTitle(p.title);
      if (key) {
        if (!byTitle.has(key)) byTitle.set(key, []);
        byTitle.get(key).push(p);
      }
      const art = String(p.article || '').trim().toUpperCase();
      if (art) {
        if (!byArticle.has(art)) byArticle.set(art, []);
        byArticle.get(art).push(p);
      }
    });

    (this.products || []).forEach((p) => {
      const published = p.status === 'published' || p.show_on_site === 1 || p.show_on_site === true;
      const price = Number(p.price) || 0;
      const lines = this.compositionLinesOf(p.composition);
      const photos = Array.isArray(p.photos) ? p.photos : [];
      const hasPhoto = !!(p.main_photo || photos.length);
      const short = String(p.short_description || '').trim();
      if (!String(p.title || '').trim()) add(p, 'fix', 'Нет названия', 'title');
      if (!String(p.article || '').trim()) add(p, 'fix', 'Нет артикула', 'article');
      if (!p.category) add(p, 'fix', 'Нет категории', 'category');
      else if (!CATEGORIES.includes(p.category)) add(p, 'fix', 'Категория «' + p.category + '» нет в списке', 'category');
      if (HOLIDAY_CATEGORIES.includes(p.category) && p.category !== 'Шары поштучно') {
        add(p, 'review', 'Праздник стоит основной категорией («' + p.category + '»). Обычно праздник — метка, тип товара — категория', 'category');
      }
      if (!compositionOptional(p) && !lines.length) add(p, published ? 'fix' : 'review', 'Пустой состав', 'composition');
      if (!price) add(p, published ? 'fix' : 'review', 'Цена 0', 'price');
      if (!short) add(p, published ? 'fix' : 'review', 'Нет короткого описания', 'short');
      else if (short.length > 140) add(p, 'review', 'Короткое описание длиннее 140 символов', 'short');
      if (!hasPhoto) add(p, published ? 'fix' : 'review', published ? 'На сайте без фото' : 'Нет фото', 'photos');
      const age = String(p.age_group || '').trim();
      const ageByCategory = {
        'На выписку': 'Для малышей',
        '1 годик': 'Для малышей',
        'Крещение': 'Для малышей',
        'Выпускной': 'Для подростков',
        'Для неё': 'Для взрослых',
        'Для него': 'Для взрослых',
        'Для мамы': 'Для взрослых',
        'Свадьба и девичник': 'Для взрослых',
        '8 марта': 'Для взрослых',
        '14 февраля': 'Для взрослых',
        '23 февраля': 'Для взрослых',
        'День учителя': 'Для любого возраста'
      };
      const expectedAge = ageByCategory[p.category] || '';
      if (expectedAge && age !== expectedAge) {
        add(p, 'review', age
          ? ('Возраст «' + age + '» не сходится с категорией «' + p.category + '» (обычно «' + expectedAge + '»)')
          : ('Для категории «' + p.category + '» обычно возраст «' + expectedAge + '»'), 'age');
      } else if (!compositionOptional(p)) {
        if (!age) add(p, 'review', 'Нет возраста', 'age');
        else if (age === 'Для любого возраста') add(p, 'review', 'Возраст «Для любого возраста» — укажите точнее', 'age');
        else if (ages.indexOf(age) === -1) add(p, 'review', 'Возраст не из списка: «' + age + '»', 'age');
      } else if (age && ages.indexOf(age) === -1) {
        add(p, 'review', 'Возраст не из списка: «' + age + '»', 'age');
      }
      if (p.budget && budgets.indexOf(p.budget) === -1) add(p, 'review', 'Бюджет не из списка: «' + p.budget + '»', 'budget');
      if (p.budget && price) {
        const expected = this.budgetLabelFromPrice(price);
        if (expected && p.budget !== expected) add(p, 'review', 'Бюджет «' + p.budget + '» не совпадает с ценой (ожидается «' + expected + '»)', 'budget');
      }
      if (published && p.status !== 'published') add(p, 'fix', 'Отмечен «на сайте», но статус не «опубликован»', 'site');
      if (p.status === 'published' && (p.show_on_site === 0 || p.show_on_site === false)) add(p, 'review', 'Опубликован, но show_on_site выключен', 'site');

      const unknown = [];
      let sum = 0;
      let matched = 0;
      lines.forEach((line) => {
        const hit = this.matchAuditLine(line);
        if (!hit) unknown.push(line);
        else if (!hit.skip && prices[hit.id]) {
          matched += 1;
          sum += prices[hit.id] * (hit.qty || 1);
        } else if (!hit.skip) matched += 1;
      });
      if (unknown.length && !compositionOptional(p)) add(p, 'review', 'Состав не сопоставился с прайсом: ' + unknown.slice(0, 3).join('; '), 'composition');
      if (!compositionOptional(p) && price && sum && Math.abs(price - sum) / Math.max(price, sum) > 0.35) {
        add(p, 'review', 'Цена ' + price + ' ₽, по совпавшим позициям прайса около ' + sum + ' ₽', 'price');
      }
      const dupT = byTitle.get(normTitle(p.title)) || [];
      if (dupT.length > 1 && String(dupT[0].id) === String(p.id)) {
        add(p, 'extra', 'Похожее название у ' + dupT.length + ' карточек: ' + dupT.map((x) => x.article || x.id).join(', '), 'title');
      }
      const art = String(p.article || '').trim().toUpperCase();
      const dupA = art ? (byArticle.get(art) || []) : [];
      if (dupA.length > 1 && String(dupA[0].id) === String(p.id)) {
        add(p, 'extra', 'Один артикул у ' + dupA.length + ' карточек', 'article');
      }
    });

    const order = { fix: 0, review: 1, extra: 2 };
    issues.sort((a, b) => order[a.sev] - order[b.sev] || String(a.article).localeCompare(String(b.article), 'ru'));
    this._cardAudit = issues;
    if (!this._cardAuditFilter) this._cardAuditFilter = 'all';
    this.renderCardAudit();
    const more = document.getElementById('products-more');
    if (more) more.open = false;
    this.toast(issues.length ? ('Проверка: ' + issues.length + ' замечаний') : 'Замечаний нет', issues.length ? 'info' : 'success');
  },

  renderCardAudit() {
    const box = document.getElementById('card-audit');
    if (!box) return;
    const all = this._cardAudit || [];
    const filter = this._cardAuditFilter || 'all';
    const counts = {
      all: all.length,
      fix: all.filter((i) => i.sev === 'fix').length,
      review: all.filter((i) => i.sev === 'review').length,
      extra: all.filter((i) => i.sev === 'extra').length
    };
    const list = filter === 'all' ? all : all.filter((i) => i.sev === filter);
    const labels = { fix: 'Исправить', review: 'Проверить', extra: 'Лишние' };
    const chips = ['all', 'fix', 'review', 'extra'].map((id) => {
      const name = id === 'all' ? 'Все' : labels[id];
      return '<button type="button" class="badge neutral' + (filter === id ? ' is-on' : '') + '" onclick="app.setCardAuditFilter(\'' + id + '\')">' + name + ': ' + counts[id] + '</button>';
    }).join('');
    const groups = [];
    const seen = new Map();
    list.forEach((i) => {
      const key = String(i.id);
      let group = seen.get(key);
      if (!group) {
        group = { article: i.article, title: i.title, firstIdx: all.indexOf(i), items: [] };
        seen.set(key, group);
        groups.push(group);
      }
      group.items.push(i);
    });
    const shown = groups.slice(0, 200);
    const rows = shown.map((g) => {
      const notes = g.items.map((i) =>
        '<p><span class="card-audit-sev ' + i.sev + '">' + labels[i.sev] + '.</span> ' + this.escapeHtml(i.text) + '</p>'
      ).join('');
      return '<div class="card-audit-item"><div><strong>' + this.escapeHtml(g.article) + ' · ' + this.escapeHtml(g.title) + '</strong>' +
        notes + '</div>' +
        '<button type="button" class="btn sm primary" onclick="app.openAuditedProduct(' + g.firstIdx + ')">Открыть</button></div>';
    }).join('');
    const budgetN = this.auditBudgetFixes().length;
    const siteN = this.auditSiteFixes().length;
    const actions = (budgetN || siteN)
      ? '<div class="card-audit-actions">' +
        (budgetN ? '<button type="button" class="btn sm outline" onclick="app.applyAuditBudgets()">Выставить бюджет по цене (' + budgetN + ')</button>' : '') +
        (siteN ? '<button type="button" class="btn sm outline" onclick="app.applyAuditSite()">Включить «на сайте» у опубликованных (' + siteN + ')</button>' : '') +
        '</div>'
      : '';
    box.classList.remove('hidden');
    box.hidden = false;
    box.innerHTML = '<div class="card-audit-head"><strong>Проверка карточек</strong>' +
      '<button type="button" class="btn sm outline" onclick="app.hideCardAudit()">Закрыть</button></div>' +
      '<div class="card-audit-filters">' + chips + '</div>' +
      actions +
      (rows || '<p class="text-muted">В этом фильтре пусто.</p>') +
      (groups.length > 200 ? '<p class="text-muted">Показаны первые 200 карточек.</p>' : '');
  },

  auditBudgetFixes() {
    const jobs = [];
    (this.products || []).forEach((p) => {
      const price = Number(p.price) || 0;
      const expected = this.budgetLabelFromPrice(price);
      if (!expected || p.budget === expected) return;
      jobs.push({ id: p.id, budget: expected, published: p.status === 'published' });
    });
    return jobs;
  },

  auditSiteFixes() {
    return (this.products || []).filter((p) =>
      p.status === 'published' && (p.show_on_site === 0 || p.show_on_site === false)
    );
  },

  async putProductFields(id, body) {
    const res = await fetch(`${this.workerUrl}/api/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
      body: JSON.stringify(body)
    });
    let data;
    try { data = await res.json(); } catch { data = {}; }
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },

  async applyAuditBudgets() {
    const jobs = this.auditBudgetFixes();
    if (!jobs.length) {
      this.toast('Бюджет уже совпадает с ценой', 'success');
      return;
    }
    if (!confirm('Выставить бюджет по цене у ' + jobs.length + ' карточек?')) return;
    let ok = 0;
    let failed = 0;
    let touchedLive = false;
    for (const job of jobs) {
      try {
        await this.putProductFields(job.id, { budget: job.budget });
        const local = (this.products || []).find((p) => String(p.id) === String(job.id));
        if (local) local.budget = job.budget;
        if (job.published) touchedLive = true;
        ok += 1;
      } catch (_) {
        failed += 1;
      }
    }
    if (touchedLive) this.markStorefrontDirty('budget');
    this.toast(failed ? ('Бюджет обновлён: ' + ok + ', ошибок: ' + failed) : ('Бюджет обновлён: ' + ok), failed ? 'info' : 'success');
    await this.auditCards();
  },

  async applyAuditSite() {
    const jobs = this.auditSiteFixes();
    if (!jobs.length) {
      this.toast('У опубликованных показ уже включён', 'success');
      return;
    }
    if (!confirm('Включить «на сайте» у ' + jobs.length + ' опубликованных карточек? Черновики не публикуются.')) return;
    let ok = 0;
    let failed = 0;
    for (const job of jobs) {
      try {
        await this.putProductFields(job.id, { show_on_site: true });
        const local = (this.products || []).find((p) => String(p.id) === String(job.id));
        if (local) local.show_on_site = true;
        ok += 1;
      } catch (_) {
        failed += 1;
      }
    }
    if (ok) this.markStorefrontDirty('published');
    this.toast(failed ? ('Показ включён: ' + ok + ', ошибок: ' + failed) : ('Показ включён: ' + ok), failed ? 'info' : 'success');
    await this.auditCards();
  },

  setCardAuditFilter(id) {
    this._cardAuditFilter = id;
    this.renderCardAudit();
  },

  async openAuditedProduct(idx) {
    const issue = (this._cardAudit || [])[idx];
    if (!issue) return;
    this._auditFocusField = issue.field || '';
    await this.editProduct(issue.id);
  },

  focusAuditField() {
    const field = this._auditFocusField;
    this._auditFocusField = '';
    if (!field) return;
    const map = {
      title: 'product-title',
      article: 'product-article',
      category: 'product-category',
      composition: 'product-composition',
      price: 'product-price',
      short: 'product-short-desc',
      photos: 'block-photos',
      age: 'product-age',
      budget: 'product-budget',
      site: 'show-on-site'
    };
    const id = map[field];
    if (!id) return;
    setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      const target = el.closest('.form-group, .option-card, section') || el;
      document.querySelectorAll('.audit-focus').forEach((node) => node.classList.remove('audit-focus'));
      target.classList.add('audit-focus');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (typeof el.focus === 'function') {
        try { el.focus({ preventScroll: true }); } catch (_) { /* поле может быть readonly */ }
      }
      setTimeout(() => target.classList.remove('audit-focus'), 2400);
    }, 120);
  },

  renderStats() {
    const total = this.products.length;
    const published = this.products.filter(p => p.status === 'published').length;
    const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    set('stats-total', total);
    set('stats-published', published);
    set('stats-drafts', total - published);
    const status = document.getElementById('filter-status')?.value || '';
    const mark = (id, on) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('is-on', on);
    };
    mark('stat-filter-all', !status);
    mark('stat-filter-published', status === 'published');
    mark('stat-filter-draft', status === 'draft');
  },

  async toggleStatus(id, status) {
    try {
      const res = await fetch(`${this.workerUrl}/api/products/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.ok) {
        const local = this.products.find((p) => String(p.id) === String(id));
        const wasPublished = local && local.status === 'published';
        if (local) local.status = status;
        this.toast(status === 'published' ? 'Товар опубликован' : 'Снят с публикации', 'success');
        this.markStorefrontDirty(status === 'published' ? 'published' : 'unpublished');
        this.renderProducts();
      } else throw new Error(data.error || 'Ошибка');
    } catch (e) {
      this.toast('Ошибка: ' + e.message, 'error');
    }
  },

  async updateListPrice(id, raw, inputEl) {
    const price = parseInt(String(raw ?? '').replace(/\s/g, ''), 10);
    const local = this.products.find((p) => String(p.id) === String(id));
    const prev = local ? Number(local.price || 0) : 0;
    if (!Number.isFinite(price) || price <= 0) {
      this.toast('Цена должна быть больше 0', 'error');
      if (inputEl) inputEl.value = prev > 0 ? String(prev) : '';
      return;
    }
    if (price === prev) return;
    if (inputEl) inputEl.disabled = true;
    try {
      const budget = this.budgetLabelFromPrice(price);
      const res = await fetch(`${this.workerUrl}/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
        body: JSON.stringify({ price, budget })
      });
      let data;
      try { data = await res.json(); } catch { data = {}; }
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (local) {
        local.price = price;
        if (budget) local.budget = budget;
      }
      this.toast(`Цена: ${price.toLocaleString('ru-RU')} ₽`, 'success');
      if (local && local.status === 'published') this.markStorefrontDirty('price');
    } catch (e) {
      this.toast('Не удалось сохранить цену: ' + e.message, 'error');
      if (inputEl) inputEl.value = prev > 0 ? String(prev) : '';
    } finally {
      if (inputEl) inputEl.disabled = false;
    }
  },

  async duplicateProduct(id) {
    if (!confirm('Создать копию товара как черновик?')) return;
    this.toast('Копирую…', 'info');
    try {
      const res = await fetch(`${this.workerUrl}/api/products/${id}`);
      const data = await res.json();
      if (!res.ok || !data.ok || !data.product) throw new Error(data.error || 'Товар не найден');
      const src = data.product;
      const photos = Array.isArray(src.photos) ? src.photos.filter(Boolean) : [];
      const composition = Array.isArray(src.composition)
        ? src.composition
        : (typeof src.composition === 'string' && src.composition.trim()
          ? src.composition.split('\n').map((l) => l.trim()).filter(Boolean)
          : []);
      const tags = Array.isArray(src.tags) ? src.tags : [];
      const clientOptions = src.client_options && typeof src.client_options === 'object'
        ? { ...src.client_options }
        : {};
      const baseTitle = String(src.title || 'Товар').replace(/\s*\(копия(?:\s*\d+)?\)\s*$/i, '').trim() || 'Товар';
      const payload = {
        title: `${baseTitle} (копия)`,
        article: '',
        slug: '',
        price: Number(src.price) || 0,
        short_description: src.short_description || '',
        full_description: src.full_description || '',
        composition,
        category: src.category || '',
        character: src.character || '',
        age_group: src.age_group || '',
        budget: src.budget || this.budgetLabelFromPrice(src.price) || '',
        series_name: src.series_name || '',
        occasion: src.occasion || '',
        target_audience: src.target_audience || '',
        seo_title: '',
        seo_description: '',
        scene: src.scene || 'auto',
        tags,
        client_options: clientOptions,
        photos,
        main_photo: src.main_photo || photos[0] || null,
        status: 'draft',
        show_on_site: false
      };
      const create = await fetch(`${this.workerUrl}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
        body: JSON.stringify(payload)
      });
      let created;
      try { created = await create.json(); } catch { created = {}; }
      if (!create.ok || !created.ok) throw new Error(created.error || `HTTP ${create.status}`);
      this.toast('Копия создана как черновик', 'success');
      await this.loadProducts();
      if (created.id && typeof this.editProduct === 'function') {
        await this.editProduct(created.id);
      }
    } catch (e) {
      this.toast('Не удалось скопировать: ' + e.message, 'error');
    }
  },

  renderCategories() {
    const deferred = (typeof DEFERRED_TYPE_TAGS !== 'undefined' && DEFERRED_TYPE_TAGS) || ['Шар-сюрприз'];
    const options = CATEGORIES
      .filter((cat) => !deferred.includes(cat))
      .map(cat => `<option value="${cat}">${cat}</option>`).join('');
    const formSelect = document.getElementById('product-category');
    if (formSelect) formSelect.innerHTML = '<option value="">— Выберите категорию —</option>' + options;
  },

  toast(msg, type = '') {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.className = `toast show ${type}`;
    const ms = (type === 'info' && String(msg).length > 50) ? 7000 : 3000;
    setTimeout(() => toast.className = `toast ${type}`, ms);
  },

  /** Разрешение на системные уведомления (один раз, при старте Master). */
  ensureNotifyPermission() {
    try {
      if (typeof Notification === 'undefined') return;
      if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    } catch (_) { /* ignore */ }
    // Разблокировать AudioContext жестом «старт Master»
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this._notifyAudioCtx) this._notifyAudioCtx = new AC();
      if (this._notifyAudioCtx.state === 'suspended') this._notifyAudioCtx.resume().catch(() => {});
    } catch (_) { /* ignore */ }
  },

  playNotifyChime(kind = 'ok') {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this._notifyAudioCtx) this._notifyAudioCtx = new AC();
      const ctx = this._notifyAudioCtx;
      const resume = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
      resume.then(() => {
        const now = ctx.currentTime;
        const tones = kind === 'error'
          ? [{ f: 420, t: 0 }, { f: 280, t: 0.14 }]
          : [{ f: 880, t: 0 }, { f: 1175, t: 0.12 }];
        tones.forEach(({ f, t }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = f;
          gain.gain.setValueAtTime(0.0001, now + t);
          gain.gain.exponentialRampToValueAtTime(0.12, now + t + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + t);
          osc.stop(now + t + 0.2);
        });
      }).catch(() => {});
    } catch (_) { /* ignore */ }
  },

  /**
   * Звук + (если вкладка в фоне) системное уведомление.
   * @param {'ok'|'error'} kind
   */
  notifyMasterDone(kind = 'ok', opts = {}) {
    const title = opts.title || (kind === 'error' ? 'Master не готов' : 'Master готов');
    const body = opts.body || (kind === 'error'
      ? 'Ошибка генерации — откройте админку'
      : 'Фото обработано — можно продолжить карточку');
    this.playNotifyChime(kind);
    try {
      if (typeof Notification === 'undefined') return;
      if (Notification.permission !== 'granted') return;
      // В фоне — всегда; на активной вкладке хватает toast + звука
      if (!document.hidden && !opts.force) return;
      const n = new Notification(title, {
        body,
        icon: '../favicon.svg',
        tag: 'vigsharm-master',
        renotify: true
      });
      n.onclick = () => {
        try { window.focus(); } catch (_) { /* ignore */ }
        n.close();
      };
      setTimeout(() => { try { n.close(); } catch (_) { /* ignore */ } }, 12000);
    } catch (_) { /* ignore */ }
  },

  // === Сохранение / публикация ===
  async saveProduct(status, opts = {}) {
    const andNew = !!opts.andNew;
    await this.ensureCurrentPhotoDhash?.();
    const data = this.collectFormData();
    const isDraft = status === 'draft';

    if (this.currentProduct.photos.length === 0) {
      if (isDraft) {
        this.parkEditorDraft?.(true);
        this.resetForm({ preserveStudioDraft: true });
        this.switchTab('products');
        this.updateParkedDraftBanner?.();
        this.toast('Без фото — только локально. Для черновика на сервере загрузите фото', 'info');
        return;
      }
      this.toast('Загрузите фото', 'error');
      this.goStep1Phase?.('b', { skipGate: true });
      document.getElementById('block-photos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (data.scene === 'table' && !data.client_options?.rose_type) {
      this.toast('На столике выберите: мишки из роз или мыльные розы', 'error');
      this.goStep1Phase?.('a');
      return;
    }

    if (data.scene === 'unit_balloon') {
      if (!data.title) {
        this.toast('Введите название как у поставщика', 'error');
        document.getElementById('product-title')?.focus();
        return;
      }
      const unitType = data.client_options?.unit_type || '';
      if (!unitType) {
        this.toast('На сцене выберите подтип шара', 'error');
        this.goStep1Phase?.('a');
        return;
      }
      if ((unitType === 'foil' || unitType === 'walker' || unitType === 'named') && !data.client_options?.balloon_size) {
        this.toast(unitType === 'walker' ? 'Укажите размер ходячей фигуры в см' : (unitType === 'named' ? 'Укажите размер шара в см' : 'Укажите размер фольги в см'), 'error');
        document.getElementById('unit-balloon-size')?.focus();
        return;
      }
      if (unitType === 'named' && data.client_options?.letter_ink !== 'light' && data.client_options?.letter_ink !== 'dark') {
        this.toast('Выберите цвет букв: белые или тёмные', 'error');
        document.querySelector('input[name="unit-letter-ink"]')?.focus();
        return;
      }
    }

    if (isDraft) {
      if (!data.title) {
        const fromComp = String(data.composition || '').trim().split(/\n/)[0].replace(/\s+/g, ' ').slice(0, 48);
        let autoTitle = fromComp || `Черновик ${new Date().toLocaleString('ru-RU', {
          day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
        })}`;
        let n = 2;
        while (this.findSimilarCatalogTitle?.(autoTitle)) {
          autoTitle = `${(fromComp || 'Черновик').slice(0, 40)} · ${n}`;
          n += 1;
          if (n > 20) break;
        }
        data.title = autoTitle;
        const titleEl = document.getElementById('product-title');
        if (titleEl) titleEl.value = autoTitle;
        this.syncEditorTitle?.(autoTitle);
      } else {
        const titleClash = this.findSimilarCatalogTitle?.(data.title);
        if (titleClash) {
          this.toast(`Название похоже на «${titleClash.title}» — придумайте другое`, 'error');
          this.goEditorStep2?.();
          document.getElementById('product-title')?.focus();
          return;
        }
      }
      if (!data.price || data.price <= 0) data.price = 0;
      // категория для черновика необязательна
    } else {
      if (!data.title) {
        this.toast('Введите название', 'error');
        document.getElementById('product-title')?.focus();
        document.getElementById('block-main')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const titleClash = this.findSimilarCatalogTitle?.(data.title);
      if (titleClash) {
        this.toast(`Название похоже на «${titleClash.title}» — придумайте другое`, 'error');
        document.getElementById('product-title')?.focus();
        document.getElementById('block-main')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (!data.price || data.price <= 0) {
        this.toast('Укажите цену', 'error');
        document.getElementById('product-price')?.focus();
        this.goStep1Phase?.('c', { skipGate: true });
        return;
      }
      if (!data.category) {
        this.toast('Выберите раздел каталога', 'error');
        document.getElementById('product-category')?.focus();
        document.getElementById('block-main')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    // Артикул — в момент публикации, по разделу, который оставил оператор.
    // Тот же раздел сохраняет номер. Другой раздел получает свой префикс.
    if (status === 'published') {
      this.assignArticleForPublish(data.category);
      const articleCat = this.articleCategoryForPublish(data.category);
      data.article = document.getElementById('product-article')?.value.trim() || this.nextArticle(articleCat);
    }

    const snapshotOnly = !!this.currentProduct._snapshotOnly;
    const isEdit = !!this.currentProduct.id && !snapshotOnly;
    const wasPublished = isEdit && (
      this.currentProduct.status === 'published' ||
      this.products.find((p) => String(p.id) === String(this.currentProduct.id))?.status === 'published'
    );
    if (status === 'published') {
      data.show_on_site = true;
      const showEl = document.getElementById('show-on-site');
      if (showEl) showEl.checked = true;
    }
    this.toast(status === 'published' ? 'Публикация...' : 'Сохранение...', '');

    try {
      // Загружаем локальные файлы И data:/blob: URL (после Studio Pro / AI)
      for (let i = 0; i < this.currentProduct.photos.length; i++) {
        const photo = this.currentProduct.photos[i];
        const needsUpload = (!photo.uploaded && photo.file) ||
          (photo.url && (photo.url.startsWith('data:') || photo.url.startsWith('blob:')));

        if (!needsUpload) continue;

        if (photo.file && !photo.url?.startsWith('https://')) {
          const uploadResult = await this.uploadPhoto(photo.file);
          if (!uploadResult.ok) throw new Error('Не удалось загрузить фото');
          photo.url = uploadResult.url;
        } else if (photo.url && (photo.url.startsWith('data:') || photo.url.startsWith('blob:'))) {
          if (typeof this.ensureHttpsPhotoUrl === 'function') {
            photo.url = await this.ensureHttpsPhotoUrl(photo.url, `product-${i + 1}.webp`);
          } else {
            throw new Error('Фото ещё в dataURL — перезапустите Studio Pro или обновите страницу');
          }
        }
        photo.uploaded = true;
      }

      data.photos = this.currentProduct.photos.map(p => p.url).filter(Boolean);
      data.main_photo = data.photos[0] || null;

      // Превью каталога всегда собирается из текущего главного фото.
      // Иначе сетка может показать старый кадр, даже если ссылка не менялась.
      const prevMain = this.currentProduct.loaded_main_photo || '';
      const mainChanged = !!data.main_photo && data.main_photo !== prevMain;
      const mainPhoto = this.currentProduct.photos[0];
      if (data.main_photo) {
        let thumbSource = mainPhoto?.file || null;
        if (!thumbSource && typeof this.fileFromPhotoSource === 'function') {
          thumbSource = await this.fileFromPhotoSource(mainPhoto?.url || data.main_photo);
        }
        let nextThumb = null;
        if (thumbSource && typeof this.generateAndUploadThumb === 'function') {
          try {
            nextThumb = await this.generateAndUploadThumb(thumbSource);
          } catch (e) {
            console.warn('[saveProduct] thumb generation skipped:', e);
          }
        }
        if (nextThumb) data.thumb_photo = nextThumb;
        else if (mainChanged) data.thumb_photo = null;
        else data.thumb_photo = this.currentProduct.thumb_photo || data.thumb_photo || null;
        this.currentProduct.thumb_photo = data.thumb_photo;
      }

      // data: URL — это нормальный запасной путь без Cloudinary (Worker хранит
      // сжатое фото прямо в товаре). Отклоняем только совсем огромные файлы —
      // они раздуют карточку и базу товаров.
      const MAX_DATA_URL_LEN = 700 * 1024; // ~500 КБ реального файла в base64
      const tooBig = data.photos.find(u => String(u).startsWith('data:') && u.length > MAX_DATA_URL_LEN);
      if (tooBig) {
        throw new Error('Фото слишком большое для сохранения без Cloudinary. Уменьшите фото (сжатие уже применяется автоматически) и попробуйте снова.');
      }

      this.renderPhotos();

      const res = await fetch(
        isEdit ? `${this.workerUrl}/api/products/${this.currentProduct.id}` : `${this.workerUrl}/api/products`,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
          body: JSON.stringify({ ...data, status })
        }
      );

      let result;
      try {
        result = await res.json();
      } catch {
        throw new Error(`Сервер ответил ${res.status} без JSON. Проверьте Admin API Key и Worker.`);
      }
      if (!res.ok || !result.ok) {
        throw new Error(result.error || `Ошибка сохранения (HTTP ${res.status})`);
      }

      if (status === 'published') {
        this.markStorefrontDirty(wasPublished ? 'updated' : 'published');
      } else if (wasPublished) {
        this.markStorefrontDirty('unpublished');
      }
      this.discardParkedEditorDraft(false);
      this.clearActiveStudioDraft?.();
      this.rememberLastProductTemplate?.(data);

      if (isDraft && andNew) {
        this.toast('Черновик на сервере. Новая карточка', 'success');
        this.resetForm();
        this.switchTab('create');
        this.loadProducts();
        this.updateParkedDraftBanner?.();
        return;
      }

      this.toast(
        isEdit ? 'Товар обновлён' : (status === 'published' ? 'Товар опубликован!' : 'Черновик сохранён на сервере'),
        'success'
      );
      this.resetForm();
      this.switchTab('products');
      this.loadProducts();
      this.updateParkedDraftBanner?.();
    } catch (e) {
      this.toast('Ошибка: ' + e.message, 'error');
      console.error('[saveProduct]', e);
    }
  },

  WHO_MARKUP_SHELVES: [
    { id: 'На выписку', label: 'Выписка', picks: [['Мальчик', 'Для мальчика'], ['Девочка', 'Для девочки'], ['Обоим', 'Универсальные']] },
    { id: '1 годик', label: '1 годик', picks: [['Мальчик', 'Для мальчика'], ['Девочка', 'Для девочки'], ['Обоим', 'Универсальные']] },
    { id: 'Юбилей', label: 'Юбилей', picks: [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки'], ['Обоим', 'Универсальные']] },
    { id: 'Фигуры из шаров', label: 'Фигуры', picks: [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки'], ['Обоим', 'Универсальные']] },
    { id: 'Коробка-сюрприз', label: 'Коробка', picks: [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки'], ['Обоим', 'Универсальные']] },
    { id: 'Фотозона', label: 'Фотозона', picks: [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки'], ['Обоим', 'Универсальные']] }
  ],
  WHO_MARKUP_MARKS: ['Для мальчика', 'Для девочки', 'Для него', 'Для неё', 'Для мамы', 'Геймерам', 'Универсальные'],

  whoMarkupLabels(p) {
    return [p?.category].concat(Array.isArray(p?.tags) ? p.tags : [])
      .map((t) => String(t || '').trim())
      .filter(Boolean);
  },

  whoMarkupOnShelf(p, shelf) {
    if (!p || p.category === 'Шары поштучно' || (p.tags || []).includes('Шары поштучно')) return false;
    return this.whoMarkupLabels(p).includes(shelf);
  },

  shelfWhoChoices(labels) {
    const list = labels || [];
    const category = document.getElementById('product-category')?.value
      || document.getElementById('ai-review-category')?.value
      || '';
    const kids = [['Мальчик', 'Для мальчика'], ['Девочка', 'Для девочки'], ['Обоим', 'Универсальные']];
    const shelf = [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки'], ['Обоим', 'Универсальные']];
    const choicesFor = (name) => {
      if (name === 'На выписку' || name === '1 годик') return kids;
      if (name === 'Юбилей' || name === 'Фигуры из шаров' || name === 'Коробка-сюрприз' || name === 'Фотозона') return shelf;
      return null;
    };
    const shelfName = (choicesFor(category) && category) || list.find((name) => choicesFor(name)) || '';
    const rows = choicesFor(shelfName) || [];
    if (!rows.length) return [];
    const both = this.shelfWhoBothLabel(this.shelfWhoAgeValue(), shelfName);
    return rows.map((row) => row[1] === 'Универсальные' ? [both, 'Универсальные'] : row);
  },

  /** Подпись «Обоим» повторяет, кому витрина покажет карточку при этой полке и возрасте. */
  shelfWhoBothLabel(age, shelfName) {
    if (shelfName === 'На выписку' || shelfName === '1 годик') return 'Обоим: мальчик и девочка';
    const value = String(age || '').trim();
    if (value === 'Для любого возраста') return 'Обоим: всем';
    if (value === 'Для взрослых') return 'Обоим: ему и ей';
    return 'Обоим: мальчик и девочка';
  },

  shelfWhoAgeValue() {
    const overlay = document.getElementById('ai-review-overlay');
    const reviewOpen = !!(overlay && !overlay.hidden && !overlay.classList.contains('hidden'));
    if (reviewOpen) {
      const reviewAge = String(document.getElementById('ai-review-age')?.value || '').trim();
      if (reviewAge) return reviewAge;
    }
    return String(document.getElementById('product-age')?.value || '').trim();
  },

  formShelfLabels() {
    const category = document.getElementById('product-category')?.value
      || document.getElementById('ai-review-category')?.value
      || '';
    const overlay = document.getElementById('ai-review-overlay');
    const reviewOpen = !!(overlay && !overlay.hidden && !overlay.classList.contains('hidden'));
    const selector = reviewOpen
      ? '#ai-review-tags-for-who input:checked, #ai-review-tags-occasion input:checked, #ai-review-tags-dates input:checked, #ai-review-tags-type input:checked'
      : '#tags-for-who input:checked, #tags-occasion input:checked, #tags-dates input:checked, #tags-type input:checked';
    const tags = [...document.querySelectorAll(selector)].map((el) => el.value);
    return [category].concat(tags).filter(Boolean);
  },

  shelfWhoShelfName(labels) {
    const list = labels || [];
    const category = document.getElementById('product-category')?.value
      || document.getElementById('ai-review-category')?.value
      || '';
    const known = (name) => name === 'На выписку' || name === '1 годик'
      || name === 'Юбилей' || name === 'Фигуры из шаров'
      || name === 'Коробка-сюрприз' || name === 'Фотозона';
    if (known(category)) return category;
    return list.find((name) => known(name)) || '';
  },

  shelfWhoShelfTitle(name) {
    if (name === 'На выписку') return 'Выписка';
    if (name === 'Фигуры из шаров') return 'Фигуры';
    if (name === 'Коробка-сюрприз') return 'Коробка';
    return name || '';
  },

  renderShelfWhoPicks() {
    const labels = this.formShelfLabels();
    const choices = this.shelfWhoChoices(labels);
    if (this._shelfWhoPick && !choices.some((row) => row[1] === this._shelfWhoPick)) this._shelfWhoPick = '';
    const block = document.getElementById('shelf-who-block');
    const picks = document.getElementById('shelf-who-picks');
    if (block && picks) {
      block.hidden = !choices.length;
      picks.innerHTML = choices.map((row) =>
        '<button type="button" class="' + (this._shelfWhoPick === row[1] ? 'is-on' : '') + '" data-shelf-who-pick="' + row[1] + '">' + row[0] + '</button>'
      ).join('');
      picks.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          const value = btn.getAttribute('data-shelf-who-pick');
          this._shelfWhoPick = this._shelfWhoPick === value ? '' : value;
          this.renderShelfWhoPicks();
        });
      });
    }
    const reviewBlock = document.getElementById('ai-review-shelf-who');
    const reviewSelect = document.getElementById('ai-review-shelf-who-select');
    const reviewLabel = document.getElementById('ai-review-shelf-who-label');
    if (reviewBlock && reviewSelect) {
      reviewBlock.hidden = !choices.length;
      const shelfTitle = this.shelfWhoShelfTitle(this.shelfWhoShelfName(labels));
      if (reviewLabel) reviewLabel.textContent = shelfTitle ? ('Кому на полке «' + shelfTitle + '»') : 'Кому на полке';
      const current = this._shelfWhoPick || '';
      reviewSelect.innerHTML = '<option value="">Не указано</option>' + choices.map((row) =>
        '<option value="' + this.escapeHtml(row[1]) + '">' + this.escapeHtml(row[0]) + '</option>'
      ).join('');
      reviewSelect.value = choices.some((row) => row[1] === current) ? current : '';
      if (!reviewSelect.dataset.wired) {
        reviewSelect.dataset.wired = '1';
        reviewSelect.addEventListener('change', () => {
          this._shelfWhoPick = reviewSelect.value;
          this.renderShelfWhoPicks();
          this.scheduleSaveActiveStudioDraft?.();
        });
      }
    }
  },

  whoMarkupMarked(p) {
    const mark = String(p?.client_options?.shelf_who || '').trim();
    if (mark) return true;
    const labels = this.whoMarkupLabels(p);
    return this.WHO_MARKUP_MARKS.some((name) => labels.includes(name));
  },

  whoMarkupQueue(shelf, includeMarked) {
    return (this.products || [])
      .filter((p) => this.whoMarkupOnShelf(p, shelf) && (includeMarked || !this.whoMarkupMarked(p)))
      .slice()
      .sort((a, b) => String(a.article || '').localeCompare(String(b.article || ''), 'ru'));
  },

  whoMarkupPhoto(p) {
    const photos = Array.isArray(p?.photos) ? p.photos : [];
    const first = typeof photos[0] === 'string' ? photos[0] : photos[0]?.url;
    return p?.main_photo || first || p?.thumb_photo || '';
  },

  openWhoMarkup() {
    this._whoMarkup = { shelf: '', index: 0, includeMarked: false, busy: false, last: null };
    const overlay = document.getElementById('who-markup-overlay');
    if (!overlay) return;
    overlay.hidden = false;
    overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    this.paintWhoMarkup();
    if (!this._whoMarkupKeys) {
      this._whoMarkupKeys = (e) => this.onWhoMarkupKey(e);
      document.addEventListener('keydown', this._whoMarkupKeys);
    }
  },

  closeWhoMarkup() {
    const overlay = document.getElementById('who-markup-overlay');
    if (overlay) {
      overlay.hidden = true;
      overlay.classList.add('hidden');
    }
    document.body.style.overflow = '';
    this._whoMarkup = null;
    if (this._whoMarkupKeys) {
      document.removeEventListener('keydown', this._whoMarkupKeys);
      this._whoMarkupKeys = null;
    }
    this.renderProducts();
  },

  paintWhoMarkup() {
    const body = document.getElementById('who-markup-body');
    const title = document.getElementById('who-markup-title');
    if (!body || !this._whoMarkup) return;
    if (!this._whoMarkup.shelf) {
      if (title) title.textContent = 'Какую полку разметить';
      body.innerHTML = '<p class="who-markup-lead">Фото и одна кнопка. Полка и артикул не меняются. Подпись «Обоим» зависит от возраста карточки: детский — мальчик и девочка, взрослый — ему и ей, любой возраст — всем.</p>' +
        '<div class="who-markup-shelves">' + this.WHO_MARKUP_SHELVES.map((shelf) => {
          const all = this.whoMarkupQueue(shelf.id, true);
          const left = this.whoMarkupQueue(shelf.id, false).length;
          return '<button type="button" class="who-markup-shelf' + (left ? '' : ' is-done') + '" onclick="app.startWhoMarkupShelf(\'' + shelf.id.replace(/'/g, '') + '\')">' +
            '<strong>' + this.escapeHtml(shelf.label) + '</strong>' +
            '<span>' + (left ? ('осталось ' + left + ' из ' + all.length) : ('все ' + all.length + ' размечены')) + '</span></button>';
        }).join('') + '</div>';
      return;
    }
    const shelf = this.WHO_MARKUP_SHELVES.find((row) => row.id === this._whoMarkup.shelf);
    const queue = this.whoMarkupQueue(shelf.id, this._whoMarkup.includeMarked);
    if (this._whoMarkup.index > queue.length) this._whoMarkup.index = queue.length;
    const p = queue[this._whoMarkup.index];
    if (title) title.textContent = shelf.label;
    if (!p) {
      body.innerHTML = '<p class="who-markup-lead">На этой полке не осталось карточек без пометки.</p>' +
        '<div class="who-markup-nav"><button type="button" onclick="app.whoMarkupBackToShelves()">К полкам</button>' +
        '<button type="button" onclick="app.whoMarkupToggleMarked()">Показать уже размеченные</button></div>';
      return;
    }
    const photo = this.whoMarkupPhoto(p);
    const shelfMark = String(p?.client_options?.shelf_who || '').trim();
    const marks = [...new Set([shelfMark].concat(this.whoMarkupLabels(p)).filter((name) => name && this.WHO_MARKUP_MARKS.includes(name)))];
    const bothLabel = this.shelfWhoBothLabel(p.age_group, shelf.id);
    body.innerHTML =
      '<p class="who-markup-progress">' + (this._whoMarkup.index + 1) + ' из ' + queue.length +
        (this._whoMarkup.includeMarked ? ' · вместе с уже размеченными' : ' · без пометки') + '</p>' +
      (photo ? '<img class="who-markup-photo" src="' + this.escapeHtml(photo) + '" alt=""/>' : '<div class="who-markup-photo"></div>') +
      '<div class="who-markup-meta"><strong>' + this.escapeHtml(p.title || 'Без названия') + '</strong>' +
      '<small>' + this.escapeHtml(p.article || 'без артикула') + ' · ' + this.escapeHtml(p.category || '') +
      (p.age_group ? ' · ' + this.escapeHtml(p.age_group) : '') +
      (marks.length ? ' · сейчас: ' + this.escapeHtml(marks.join(', ')) : '') + '</small></div>' +
      '<div class="who-markup-actions">' + shelf.picks.map((row) =>
        '<button type="button" class="' + (row[1] === 'Универсальные' ? 'is-both' : '') + '" onclick="app.saveWhoMarkup(\'' + row[1] + '\')">' +
        this.escapeHtml(row[1] === 'Универсальные' ? bothLabel : row[0]) + '</button>'
      ).join('') + '</div>' +
      '<div class="who-markup-nav">' +
        '<button type="button" onclick="app.whoMarkupStep(-1)"' + (this._whoMarkup.index <= 0 ? ' disabled' : '') + '>Назад</button>' +
        '<button type="button" onclick="app.whoMarkupStep(1)">Пропустить</button>' +
        '<button type="button" onclick="app.whoMarkupUndo()"' + (this._whoMarkup.last ? '' : ' disabled') + '>Отменить последнюю</button>' +
        '<button type="button" onclick="app.whoMarkupToggleMarked()">' + (this._whoMarkup.includeMarked ? 'Только без пометки' : 'Уже размеченные') + '</button>' +
        '<button type="button" onclick="app.whoMarkupBackToShelves()">К полкам</button>' +
      '</div>';
  },

  startWhoMarkupShelf(shelf) {
    if (!this._whoMarkup) return;
    this._whoMarkup.shelf = shelf;
    this._whoMarkup.index = 0;
    this._whoMarkup.includeMarked = false;
    this.paintWhoMarkup();
  },

  whoMarkupBackToShelves() {
    if (!this._whoMarkup) return;
    this._whoMarkup.shelf = '';
    this._whoMarkup.index = 0;
    this.paintWhoMarkup();
  },

  whoMarkupToggleMarked() {
    if (!this._whoMarkup) return;
    this._whoMarkup.includeMarked = !this._whoMarkup.includeMarked;
    this._whoMarkup.index = 0;
    this.paintWhoMarkup();
  },

  whoMarkupStep(dir) {
    if (!this._whoMarkup || !this._whoMarkup.shelf) return;
    const queue = this.whoMarkupQueue(this._whoMarkup.shelf, this._whoMarkup.includeMarked);
    const next = this._whoMarkup.index + dir;
    if (next < 0 || next >= queue.length) return;
    this._whoMarkup.index = next;
    this.paintWhoMarkup();
  },

  whoMarkupNextTags(p, choice) {
    const drop = ['Для мальчика', 'Для девочки', 'Для него', 'Для неё', 'Универсальные'];
    const tags = (Array.isArray(p.tags) ? p.tags : []).map((t) => String(t || '').trim()).filter(Boolean)
      .filter((t) => !drop.includes(t));
    tags.push(choice);
    return [...new Set(tags)];
  },

  async saveWhoMarkup(choice) {
    if (!this._whoMarkup || this._whoMarkup.busy || !this._whoMarkup.shelf) return;
    const shelf = this._whoMarkup.shelf;
    const queue = this.whoMarkupQueue(shelf, this._whoMarkup.includeMarked);
    const p = queue[this._whoMarkup.index];
    if (!p || !p.id || p._snapshotOnly) {
      this.toast('Эту карточку сейчас нельзя сохранить', 'error');
      return;
    }
    const prevTags = Array.isArray(p.tags) ? p.tags.slice() : [];
    const prevOpts = p.client_options && typeof p.client_options === 'object' ? { ...p.client_options } : {};
    const nextOpts = { ...prevOpts, shelf_who: choice };
    this._whoMarkup.busy = true;
    try {
      await this.putProductFields(p.id, { client_options: nextOpts });
      p.client_options = nextOpts;
      this._whoMarkup.last = { id: p.id, tags: prevTags, client_options: prevOpts, shelf: shelf };
      if (p.status === 'published') this.markStorefrontDirty('updated');
      const fresh = this.whoMarkupQueue(shelf, this._whoMarkup.includeMarked);
      if (this._whoMarkup.includeMarked) this._whoMarkup.index = Math.min(this._whoMarkup.index + 1, fresh.length);
      else if (this._whoMarkup.index > fresh.length) this._whoMarkup.index = fresh.length;
      this.paintWhoMarkup();
    } catch (e) {
      this.toast('Не удалось сохранить пометку: ' + e.message, 'error');
    } finally {
      if (this._whoMarkup) this._whoMarkup.busy = false;
    }
  },

  async whoMarkupUndo() {
    const last = this._whoMarkup?.last;
    if (!last || this._whoMarkup.busy) return;
    const p = (this.products || []).find((row) => String(row.id) === String(last.id));
    if (!p) return;
    this._whoMarkup.busy = true;
    try {
      await this.putProductFields(p.id, { tags: last.tags, client_options: last.client_options || {} });
      p.tags = last.tags.slice();
      p.client_options = { ...(last.client_options || {}) };
      this._whoMarkup.last = null;
      this._whoMarkup.shelf = last.shelf;
      this._whoMarkup.includeMarked = true;
      const queue = this.whoMarkupQueue(last.shelf, true);
      const at = queue.findIndex((row) => String(row.id) === String(p.id));
      this._whoMarkup.index = at >= 0 ? at : 0;
      if (p.status === 'published') this.markStorefrontDirty('updated');
      this.paintWhoMarkup();
    } catch (e) {
      this.toast('Не удалось отменить: ' + e.message, 'error');
    } finally {
      if (this._whoMarkup) this._whoMarkup.busy = false;
    }
  },

  onWhoMarkupKey(e) {
    if (!this._whoMarkup) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.closeWhoMarkup();
      return;
    }
    if (!this._whoMarkup.shelf || this._whoMarkup.busy) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      this.whoMarkupStep(1);
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.whoMarkupStep(-1);
      return;
    }
    const shelf = this.WHO_MARKUP_SHELVES.find((row) => row.id === this._whoMarkup.shelf);
    const n = Number(e.key);
    if (shelf && n >= 1 && n <= shelf.picks.length) {
      e.preventDefault();
      this.saveWhoMarkup(shelf.picks[n - 1][1]);
    }
  },

  async publishProduct() {
    return this.saveProduct('published');
  },

  async saveDraft(opts = {}) {
    const hasPhotos = (this.currentProduct?.photos || []).length > 0;
    const andNew = opts.andNew != null ? !!opts.andNew : hasPhotos;
    return this.saveProduct('draft', { andNew });
  },

  async deleteProduct(id) {
    if (confirm('Удалить товар?')) {
      try {
        const local = this.products.find((p) => String(p.id) === String(id));
        const wasPublished = local && local.status === 'published';
        const res = await fetch(`${this.workerUrl}/api/products/${id}`, { method: 'DELETE', headers: this.authHeaders() });
        const data = await res.json();
        if (data.ok) {
          this.toast('Товар удалён', 'success');
          if (wasPublished) this.markStorefrontDirty('deleted');
          this.loadProducts();
        } else {
          this.toast('Ошибка удаления', 'error');
        }
      } catch (e) {
        this.toast('Ошибка удаления', 'error');
      }
    }
  },

};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => app.init());
} else {
  app.init();
}
