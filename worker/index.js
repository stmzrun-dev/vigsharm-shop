// VigSharm API — Cloudflare Worker
// Хранит ключ NordRouter, проксирует запросы, управляет D1 + R2 / Yandex Object Storage

import { AwsClient } from 'aws4fetch';
import { handleVkYmlFeed } from './vk-yml.js';
import { joinCompositionFragments } from './composition-join.js';

export default {
  async fetch(request, env) {
    let response;
    try {
      response = await handleRequest(request, env);
    } catch (e) {
      response = errorResponse(e);
    }
    return withCors(response, request);
  }
};

async function handleRequest(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // CORS (в т.ч. file:// → Origin: null)
    if (method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders(request) });
    }

    try {
      // Sprint 2: динамический Open Graph для карточки товара.
      // Route на vigsharm.ru/product.html* (см. worker/OG_DNS_SETUP.md).
      // Люди — pass-through на GitHub Pages; боты — D1 + HTMLRewriter.
      if ((method === 'GET' || method === 'HEAD') && isProductPagePath(path)) {
        return handleProductPageOg(request, env, url);
      }

      // Публичное чтение каталога и медиа — доступно витрине без авторизации.
      // Всё остальное (создание/изменение/удаление товаров, загрузка фото,
      // ИИ-генерация, Studio Pro) требует заголовок Authorization: Bearer <ADMIN_API_KEY>.
      const isPublicMedia = method === 'GET' && /^\/api\/media\/[^/]+$/.test(path);
      const isPublicVkFeed = (method === 'GET' || method === 'HEAD') && path === '/api/vk-feed.yml';
      const isPublicRead = isPublicVkFeed || (method === 'GET' && (
        path === '/api/products' || /^\/api\/products\/[^/]+$/.test(path)
        || path === '/api/price-list'
        || path === '/api/delivery'
        || path === '/api/season'
        || isPublicMedia
      ));
      const isPublicOrder = path === '/api/orders' && method === 'POST';
      if (!isPublicRead && !isPublicOrder) {
        const authHeader = request.headers.get('Authorization') || '';
        const expected = 'Bearer ' + (env.ADMIN_API_KEY || '');
        if (!env.ADMIN_API_KEY || authHeader !== expected) {
          return json({ ok: false, error: 'Unauthorized' }, 401);
        }
      }

      if (isPublicMedia) {
        return handleGetMedia(path, env);
      }

      // Router
      if (path === '/api/ai/read-foil-digits' && method === 'POST')
        return handleReadFoilDigits(request, env);
      if (path.startsWith('/api/ai/job/') && method === 'GET')
        return handleAiFillJobStatus(path, env);
      if (path === '/api/ai/detect-character' && method === 'POST')
        return handleDetectCharacter(request, env);
      if (path === '/api/ai/same-composition' && method === 'POST')
        return handleSameComposition(request, env);
      if (path === '/api/ai/generate-card' && method === 'POST')
        return handleGenerateCard(request, env);
      if (path === '/api/ai/more-titles' && method === 'POST')
        return handleMoreTitles(request, env);
      if (path === '/api/ai/social-post' && method === 'POST')
        return handleSocialPost(request, env);
      if (path === '/api/ai/suggest-category' && method === 'POST')
        return handleSuggestCategory(request, env);
      if (path === '/api/studio/process' && method === 'POST')
        return handleStudioProcess(request, env);
      if (path === '/api/studio/rephotograph' && method === 'POST')
        return handleStudioRephotograph(request, env);
      if (path === '/api/studio/enhance' && method === 'POST')
        return handleStudioEnhance(request, env);
      if (path === '/api/studio/restore' && method === 'POST')
        return handleStudioRestore(request, env);
      if (path === '/api/studio/upscale' && method === 'POST')
        return handleStudioUpscale(request, env);
      if (path === '/api/studio/sign-text' && method === 'POST')
        return handleStudioSignText(request, env);
      if (path === '/api/studio/sign-detect' && method === 'POST')
        return handleStudioSignDetect(request, env);
      if (path.startsWith('/api/studio/status/') && method === 'GET')
        return handleStudioStatus(path, env);
      if (path === '/api/studio/upload' && method === 'POST')
        return handleStudioUpload(request, env);
      if (path === '/api/studio/generate-reference' && method === 'POST')
        return handleGenerateReference(request, env);
      if (path === '/api/orders' && method === 'POST')
        return handleCreateOrder(request, env);
      if (path === '/api/orders' && method === 'GET')
        return handleListOrders(env);
      if (path.match(/^\/api\/orders\/[^/]+\/status$/) && method === 'PATCH')
        return handleOrderStatus(path, request, env);
      if (path === '/api/products' && method === 'GET')
        return handleGetProducts(request, env, url);
      if (path.match(/^\/api\/products\/[^/]+$/) && method === 'GET')
        return handleGetProduct(path, env);
      if (path === '/api/products' && method === 'POST')
        return handleCreateProduct(request, env);
      if (path.match(/^\/api\/products\/[^/]+$/) && method === 'PUT')
        return handleUpdateProduct(path, request, env);
      if (path.match(/^\/api\/products\/[^/]+$/) && method === 'DELETE')
        return handleDeleteProduct(path, env);
      if (path.match(/^\/api\/products\/[^/]+\/status$/) && method === 'PATCH')
        return handleToggleStatus(path, request, env);
      if (path.match(/^\/api\/products\/[^/]+\/photo-dhash$/) && method === 'PATCH')
        return handlePatchPhotoDhash(path, request, env);
      if (path === '/api/price-list' && method === 'GET')
        return handleGetPriceList(env);
      if (path === '/api/price-list' && method === 'PUT')
        return handlePutPriceList(request, env);
      if (path === '/api/price-list/reprice' && method === 'POST')
        return handleRepriceFromList(request, env);
      if (path === '/api/delivery' && method === 'GET')
        return handleGetDelivery(env);
      if (path === '/api/delivery' && method === 'PUT')
        return handlePutDelivery(request, env);
      if (path === '/api/season' && method === 'GET')
        return handleGetSeason(env);
      if (path === '/api/season' && method === 'PUT')
        return handlePutSeason(request, env);
      if (path === '/api/upload/photo' && method === 'POST')
        return handleUploadPhoto(request, env);
      if (path === '/api/upload/thumb' && method === 'POST')
        return handleUploadThumb(request, env);
      if (path.match(/^\/api\/upload\/photo\/[^/]+$/) && method === 'DELETE')
        return handleDeletePhoto(path, env);
      if (path === '/api/admin/proxy-image' && method === 'POST')
        return handleProxyImage(request, env);
      if (path === '/api/admin/sync-storefront' && method === 'POST')
        return handleSyncStorefront(request, env);
      if (path === '/api/admin/migrate-cloudinary' && method === 'POST')
        return json(await migrateCloudinaryBatch(env));
      if (path === '/api/vk-feed.yml' && (method === 'GET' || method === 'HEAD'))
        return handleVkYmlFeed(env);

      return json({ ok: false, error: 'Not found' }, 404);
    } catch (e) {
      return errorResponse(e);
    }
}

function errorResponse(e) {
  console.error(e);
  const msg = e?.name === 'TimeoutError' || e?.name === 'AbortError'
    ? 'ИИ не ответил вовремя (таймаут). Нажмите ещё раз через несколько секунд.'
    : (e?.message || String(e));
  return json({ ok: false, error: msg }, 500);
}

// ─── CORS ────────────────────────────────────────────────

/** CORS ставится на выходе по Origin этого запроса: воркер обслуживает запросы параллельно. */
function withCors(response, request) {
  if (!new URL(request.url).pathname.startsWith('/api/')) return response;
  if (response.headers.has('Access-Control-Allow-Origin')) return response;
  const out = new Response(response.body, response);
  for (const [k, v] of Object.entries(corsHeaders(request))) out.headers.set(k, v);
  return out;
}

function corsHeaders(request) {
  const origin = request?.headers?.get('Origin');
  // Chrome: для file:// Origin === "null", нельзя отвечать "*"
  let allowOrigin = '*';
  if (origin === 'null') allowOrigin = 'null';
  else if (origin) allowOrigin = origin;

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

/** Chunked base64 — avoids O(n²) string concat that kills Worker CPU on 2K images */
function bytesToBase64(bytes) {
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunk, bytes.length)));
  }
  return btoa(binary);
}

// ─── NordRouter ──────────────────────────────────────────

// HTTP-вызов воркера Cloudflare обрывает примерно на 30 с. Страница ошибки
// без Access-Control-Allow-Origin — в админке это «Failed to fetch» / CORS.
// Ответ NordRouter должен прийти раньше, чтобы воркер успел вернуть JSON.
const AI_HTTP_BUDGET_MS = 24000;
// Фоновая задача не держит браузер: модель может отвечать дольше.
const AI_JOB_CARD_MS = 90000;
const AI_JOB_DIGITS_MS = 60000;
const AI_JOB_CHAR_MS = 60000;

async function nordRequest(endpoint, method, body, env, timeoutMs = 20000) {
  const opts = {
    method,
    headers: {
      'Authorization': 'Bearer ' + env.NORDROUTER_API_KEY,
      'Content-Type': 'application/json'
    },
    signal: AbortSignal.timeout(timeoutMs)
  };
  if (body) opts.body = JSON.stringify(body);
  let resp;
  try {
    resp = await fetch('https://nordrouter.com' + endpoint, opts);
  } catch (e) {
    if (e?.name === 'TimeoutError' || e?.name === 'AbortError') {
      throw new Error(`NordRouter таймаут ${Math.round(timeoutMs / 1000)}с (${endpoint}). Попробуйте ещё раз.`);
    }
    throw e;
  }

  const responseText = await resp.text();

  if (!resp.ok) {
    console.error('[NordRouter] HTTP ERROR', {
      endpoint,
      status: resp.status,
      body: responseText.slice(0, 500)
    });
    throw new Error(`NordRouter HTTP ${resp.status}: ${responseText.slice(0, 300)}`);
  }

  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error('NordRouter вернул не-JSON: ' + responseText.slice(0, 200));
  }
}

async function nordUpload(file, env) {
  const form = new FormData();
  form.append('file', file);
  const resp = await fetch('https://nordrouter.com/media/upload', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + env.NORDROUTER_API_KEY },
    body: form
  });
  return resp.json();
}

// ─── AI: Generate Card ───────────────────────────────────

const CARD_CATEGORIES = [
  'Для девочки', 'Для мальчика', 'Универсальные', 'Для неё', 'Для мамы', 'Для него', 'Геймерам',
  'Юбилей', '1 годик', 'Крещение', 'Гендер-пати', 'На выписку', 'Свадьба и девичник',
  'Выпускной', 'Новый год', '14 февраля', '23 февраля', '8 марта', '1 сентября', 'День учителя',
  'Фигуры из шаров', 'Напольные композиции', 'Букет из шаров', 'Цветы из шаров',
  'Букет с мишками', 'Букет с бабочками', 'Букет из мыльных роз',
  'Шар-сюрприз', 'Коробка-сюрприз', 'Фотозона', 'Арка из шаров',
  'Шары поштучно'
];

/** Основная категория карточки — аудитория / явный повод (не тип изделия) */
const AUDIENCE_CATEGORIES = [
  'Для девочки', 'Для мальчика', 'Универсальные', 'Для неё', 'Для мамы', 'Для него', 'Геймерам',
  'Юбилей', '1 годик', 'Крещение', 'Гендер-пати', 'На выписку', 'Свадьба и девичник',
  'Выпускной', 'Новый год', '14 февраля', '23 февраля', '8 марта', '1 сентября', 'День учителя'
];

const TYPE_TAGS = [
  'Фигуры из шаров', 'Напольные композиции', 'Букет из шаров', 'Цветы из шаров',
  'Букет с мишками', 'Букет с бабочками', 'Букет из мыльных роз',
  'Крафтовый букет', 'Шар-сюрприз', 'Коробка-сюрприз', 'Фотозона', 'Арка из шаров',
  'Шары поштучно'
];

/** Пусто: раздел «Шар-сюрприз» открыт. */
const DEFERRED_TYPE_TAGS = [];

const HOLIDAY_CATEGORIES = [
  'Выпускной', 'Новый год', '14 февраля', '23 февраля', '8 марта', '1 сентября', 'День учителя'
];

/** Тематики в скобках состава: аудитория / повод / праздник */
const THEME_CATEGORIES = [...AUDIENCE_CATEGORIES];

const CARD_TAGS = [...AUDIENCE_CATEGORIES, ...TYPE_TAGS];

function normalizeHolidayKey(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[.\u00a0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function holidayFromHints(hints) {
  if (!Array.isArray(hints)) return null;
  for (const h of hints) {
    const hit = matchHolidayCategory(h);
    if (hit) return hit;
  }
  return null;
}

function matchHolidayCategory(raw) {
  const key = normalizeHolidayKey(raw);
  if (!key) return null;
  const aliases = {
    '1 сентября': '1 сентября',
    '1сентября': '1 сентября',
    '1 сент': '1 сентября',
    'первое сентября': '1 сентября',
    'день учителя': 'День учителя',
    'деньучителя': 'День учителя',
    'новый год': 'Новый год',
    'новогод': 'Новый год',
    'нг': 'Новый год',
    '14 февраля': '14 февраля',
    '14февраля': '14 февраля',
    'валентин': '14 февраля',
    '23 февраля': '23 февраля',
    '23февраля': '23 февраля',
    '8 марта': '8 марта',
    '8марта': '8 марта',
    'выпускной': 'Выпускной',
    'для нее': 'Для неё',
    'для него': 'Для него',
    'для девочки': 'Для девочки',
    'для мальчика': 'Для мальчика',
    'универсальные': 'Универсальные',
    'универсальн': 'Универсальные',
    'для мамы': 'Для мамы',
    'на выписку': 'На выписку',
    'выписка': 'На выписку',
    'выписку': 'На выписку',
    'из роддома': 'На выписку',
    'роддом': 'На выписку'
  };
  for (const [alias, canon] of Object.entries(aliases)) {
    if (key === alias || key.includes(alias)) return canon;
  }
  for (const h of THEME_CATEGORIES) {
    const hk = normalizeHolidayKey(h);
    if (key === hk || key.includes(hk) || hk.includes(key)) return h;
  }
  return null;
}

/** Всё в скобках — подсказки (не состав). Спец: тематика → holiday; (цифра) снимается. */
function parseCompositionHolidayMeta(text) {
  const src = String(text || '');
  let holiday = null;
  const hints = [];
  const clean = src.replace(/\(([^)]{1,80})\)/g, (full, inner) => {
    const raw = String(inner || '').trim();
    if (!raw) return ' ';
    hints.push(raw);
    const hit = matchHolidayCategory(inner);
    if (hit) holiday = hit;
    return ' ';
  })
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { holiday, hints, cleanText: clean };
}

function applyHolidayOnlyCard(data, holiday) {
  if (!holiday) return data;
  data.category = holiday;
  data.occasion = '';
  data.target_audience = '';
  // Доп. разделы: только тематика (персонаж/серия сохраняем)
  data.tags = [holiday];
  data.holiday_only = holiday;
  data.age_group = ageFromCategory(holiday) || 'Для любого возраста';
  return data;
}

/** Возраст по полке (для поводов/дат и fallback). */
function ageFromCategory(cat) {
  const c = String(cat || '').trim();
  if (!c) return '';
  if (c === 'На выписку' || c === '1 годик' || c === 'Крещение') return 'Для малышей';
  if (c === 'Гендер-пати' || c === '1 сентября' || c === 'Для девочки' || c === 'Для мальчика'
    || c === 'Геймерам' || c === 'Фотозона' || c === 'Коробка-сюрприз') {
    return 'Для детей';
  }
  // «Универсальные» и «Юбилей» — возраст НЕ авто: ИИ/оператор по фото
  if (c === 'Выпускной') return 'Для подростков';
  if (c === 'Для неё' || c === 'Для него' || c === 'Для мамы'
    || c === 'Свадьба и девичник' || c === '8 марта' || c === '14 февраля' || c === '23 февраля') {
    return 'Для взрослых';
  }
  if (c === 'Новый год' || c === 'День учителя') return 'Для любого возраста';
  return '';
}

/** Полки-поводы/даты: возраст из категории; персонаж/серия сохраняются. */
const OCCASION_SHELVES = [
  'Юбилей', '1 годик', 'Крещение', 'Гендер-пати', 'На выписку', 'Свадьба и девичник',
  'Выпускной', 'Новый год', '14 февраля', '23 февраля', '8 марта', '1 сентября', 'День учителя'
];

/** Аудитория «для кого» — можно держать рядом с полкой-поводом (Юбилей + Для него). */
const FOR_WHO_TAGS = [
  'Для девочки', 'Для мальчика', 'Универсальные', 'Для неё', 'Для мамы', 'Для него', 'Геймерам'
];

function pickAudienceTags(tags) {
  const list = Array.isArray(tags) ? tags : [];
  const out = [];
  for (const t of list) {
    if (FOR_WHO_TAGS.includes(t) && !out.includes(t)) out.push(t);
  }
  return out.slice(0, 1);
}

function pickKeptTypeTags(tags) {
  const list = Array.isArray(tags) ? tags : [];
  const out = [];
  for (const t of list) {
    if (t === 'Фотозона' && !out.includes(t)) out.push(t);
  }
  return out;
}

function compositionLooksLikePhotozone(text) {
  const t = String(text || '').toLowerCase().replace(/ё/g, 'е');
  if (!t) return false;
  return /фотозон|мольбер|полистирол|круг\s+на\s+мольбер|каркас|кругл\w*\s+рам|рамк\w*\s+фотозон|обруч|\bhoop\b|\beasel\b/.test(t);
}

function applyPhotozoneTypeTag(data, scene, rawComposition) {
  const tags = Array.isArray(data.tags) ? [...data.tags] : [];
  const hit = (scene || '') === 'photozone'
    || compositionLooksLikePhotozone(rawComposition)
    || tags.includes('Фотозона')
    || String(data.category || '') === 'Фотозона';
  if (!hit) return data;
  if (!tags.includes('Фотозона')) tags.push('Фотозона');
  data.tags = tags;
  return data;
}

function applyOccasionShelfCard(data) {
  const cat = String(data.category || '').trim();
  if (!OCCASION_SHELVES.includes(cat)) return data;
  if (cat !== 'Юбилей') {
    data.age_group = ageFromCategory(cat) || data.age_group || 'Для любого возраста';
  }
  const audience = pickAudienceTags(data.tags).filter((t) => t !== cat);
  const types = pickKeptTypeTags(data.tags);
  data.tags = [cat, ...audience, ...types];
  return data;
}

/** Круглые юбилейные числа на фольге (10, 20, … 90, 100). */
const JUBILEE_FOIL_NUMBERS = new Set(['10', '20', '30', '40', '50', '60', '70', '80', '90', '100']);

/** Нормализация foil_digits / foil_digit → строка цифр слева направо («1», «28», «20»). */
function takeFoilDigits(data) {
  const raw = data.foil_digits != null && String(data.foil_digits).trim() !== ''
    ? data.foil_digits
    : data.foil_digit;
  delete data.foil_digits;
  delete data.foil_digit;
  return String(raw ?? '').replace(/\D/g, '');
}

/** Возраст по прочитанному числу: 1–3 малыши, 4–11 дети, 12–17 подростки, 18+ взрослые. */
function ageGroupFromFoilNumber(digits) {
  const d = String(digits || '').replace(/\D/g, '');
  if (!d) return '';
  const n = parseInt(d, 10);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n <= 3) return 'Для малышей';
  if (n <= 11) return 'Для детей';
  if (n <= 17) return 'Для подростков';
  return 'Для взрослых';
}

function applyAgeFromFoilNumber(data, digits) {
  const age = ageGroupFromFoilNumber(digits);
  if (age) data.age_group = age;
  return data;
}

/** «16», «60», «19», «90» часто хвост одной «6» или «9», а не два шара. */
const FOIL_TAIL_AMBIGUOUS = new Set(['16', '61', '60', '06', '19', '91', '90', '09']);

/** Взрослое число (18+) не оставляем детской полкой и названием «на пять лет». 12–17 — подростки, полку не переписываем. */
function applyTrustedFoilReading(data, digits, opts = {}) {
  const d = String(digits || '').replace(/\D/g, '');
  if (!d) return data;
  const n = parseInt(d, 10);
  if (!Number.isFinite(n)) return data;
  const jubilee = JUBILEE_FOIL_NUMBERS.has(d);
  const adultNumber = !jubilee && n >= 18;
  if (adultNumber && !opts.lockCategory) {
    if (data.category === 'Для девочки' || data.category === '1 годик') data.category = 'Для неё';
    else if (data.category === 'Для мальчика') data.category = 'Для него';
    else if (data.category === 'Юбилей') data.category = 'Универсальные';
    if (Array.isArray(data.tags)) {
      data.tags = data.tags
        .map((t) => {
          if (t === 'Для девочки' && data.category === 'Для неё') return 'Для неё';
          if (t === 'Для мальчика' && data.category === 'Для него') return 'Для него';
          if (t === '1 годик' || t === 'Юбилей') return '';
          return t;
        })
        .filter(Boolean);
      if ((data.category === 'Для неё' || data.category === 'Для него') && !data.tags.includes(data.category)) {
        data.tags.unshift(data.category);
      }
      data.tags = [...new Set(data.tags)].slice(0, 5);
    }
  }
  if (d) {
    const badAgeTitle = (t) => /летн|годик|на \d+\s*лет|\d+\s*лет|(?<![а-яё])(шестнадцать|восемнадцать|тринадцать|четырнадцать|пятнадцать|семнадцать|девятнадцать|одиннадцать|двенадцать|двадцать|тридцать|сорок|пятьдесят)(?![а-яё])/i.test(String(t || ''));
    const alts = (Array.isArray(data.title_alts) ? data.title_alts : []).filter((t) => !badAgeTitle(t));
    if (badAgeTitle(data.title)) {
      data.title = alts[0] || '';
      data.title_alts = alts.slice(1, 3);
      if (!data.title) data.ask_title = true;
    } else {
      data.title_alts = alts.slice(0, 2);
    }
  }
  return data;
}

/** Только крупные фольгированные цифры слева направо. 4 и 5 → «45», не «5». */
async function handleReadFoilDigits(request, env) {
  const body = await request.json().catch(() => ({}));
  if (body?.async) {
    if (!body.image_url) return json({ ok: false, error: 'Missing image_url' }, 400);
    return startAiFillJob(env, 'read-foil-digits', body);
  }
  return runReadFoilDigits(body, env, 15000);
}

async function runReadFoilDigits(body, env, budgetMs) {
  const image_url = body.image_url;
  if (!image_url) return json({ ok: false, error: 'Missing image_url' }, 400);

  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'claude-sonnet-5',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `Ты читаешь ТОЛЬКО крупные фольгированные цифры на фото воздушного шара.
Верни ТОЛЬКО JSON: {"foil_digits":"45"}
- Смотри слева направо. Каждая отдельная цифра-шар — один символ.
- Два шара «4» и «5» → "45". Никогда не отбрасывай левую цифру и не возвращай одну «5», если рядом есть «4».
- Одна цифра → "5". Нет крупных цифр-шаров → "".
- Хвост, завиток, петля и лента — часть ЭТОГО шара, любого цвета. Одна «6» или «9» (зелёная, золотая, розовая, серебро) — это "6" или "9". НЕ "16", "61", "60", "19", "91", "90". "16" только если рядом стоят ДВА отдельных шара-цифры.
- Игнорируй мелкий текст, Happy Birthday, даты на бабле, цены, надписи на бутылке и звёздах.`
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Перечисли крупные фольгированные цифры слева направо.' },
          { type: 'image_url', image_url: { url: image_url } }
        ]
      }
    ]
  }, env, budgetMs);

  if (aiResp.error) {
    return json({ ok: false, error: 'NordRouter API ошибка: ' + (aiResp.error.message || JSON.stringify(aiResp.error)) });
  }
  const text = aiResp.choices?.[0]?.message?.content || '';
  let digits = '';
  try {
    digits = String(JSON.parse(text).foil_digits || '').replace(/\D/g, '').slice(0, 4);
  } catch {
    digits = String(text).replace(/\D/g, '').slice(0, 4);
  }
  if (FOIL_TAIL_AMBIGUOUS.has(digits)) {
    digits = await confirmFoilTail(image_url, digits, env, Math.min(30000, budgetMs));
  }
  return json({ ok: true, foil_digits: digits });
}

/** Повторный взгляд: хвост одной «6»/«9» или правда два шара. Сбой проверки оставляет первое чтение. */
async function confirmFoilTail(image_url, guessed, env, timeoutMs = 8000) {
  let aiResp;
  try {
    aiResp = await nordRequest('/v1/chat/completions', 'POST', {
      model: 'claude-sonnet-5',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Первое чтение дало "${guessed}". Проверь, это один шар-цифра или два отдельных.
Верни ТОЛЬКО JSON: {"separate_balloons":1,"foil_digits":"6"}
- separate_balloons — сколько ОТДЕЛЬНЫХ фольгированных шаров-цифр.
- Хвост, петля и лента одной «6» или «9» любого цвета — это один шар: separate_balloons = 1, foil_digits = "6" или "9".
- Два шара стоят рядом (шар «1» и шар «6», шар «6» и шар «0») — separate_balloons = 2, foil_digits слева направо, например "16" или "60".`
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Сколько отдельных шаров-цифр на фото? Хвост одной цифры не считай.' },
            { type: 'image_url', image_url: { url: image_url } }
          ]
        }
      ]
    }, env, timeoutMs);
  } catch {
    return guessed;
  }
  if (!aiResp || aiResp.error) return guessed;
  const text = aiResp.choices?.[0]?.message?.content || '';
  let separate = 0;
  let next = '';
  try {
    const data = JSON.parse(text);
    separate = Number(data.separate_balloons) || 0;
    next = String(data.foil_digits || '').replace(/\D/g, '').slice(0, 4);
  } catch {
    return guessed;
  }
  if (separate === 1) {
    if (next === '6' || next === '9') return next;
    if (guessed.includes('6')) return '6';
    if (guessed.includes('9')) return '9';
  }
  if (separate >= 2 && next.length >= 2) return next;
  return guessed;
}

/** Та же композиция шаров, даже если фон уже студийный. */
async function handleSameComposition(request, env) {
  const body = await request.json().catch(() => ({}));
  const imageUrl = String(body.image_url || '');
  const candidates = (Array.isArray(body.candidates) ? body.candidates : [])
    .map((item) => ({
      id: String(item?.id || '').trim(),
      title: String(item?.title || '').replace(/\s+/g, ' ').trim().slice(0, 80),
      image_url: String(item?.image_url || '').trim()
    }))
    .filter((item) => item.id && /^https:\/\//i.test(item.image_url))
    .slice(0, 3);
  const imageOk = imageUrl.startsWith('data:image/') || imageUrl.startsWith('https://');
  if (!imageOk || !candidates.length) {
    return json({ ok: false, error: 'Нужны фото и кандидаты' }, 400);
  }

  const content = [
    {
      type: 'text',
      text: 'Новое фото — первое. Дальше фото карточек, которые уже есть на сайте. Верни id только тех карточек, где собраны те же шары.'
    },
    { type: 'image_url', image_url: { url: imageUrl } }
  ];
  for (const item of candidates) {
    content.push({
      type: 'text',
      text: `Карточка id=${item.id}, название «${item.title || 'без названия'}».`
    });
    content.push({ type: 'image_url', image_url: { url: item.image_url } });
  }

  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'claude-sonnet-5',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `Ты сравниваешь композиции из воздушных шаров для каталога.
Верни ТОЛЬКО JSON: {"matches":["id"]}
В matches — id карточек с ТОЙ ЖЕ композицией, что на новом фото.
Та же композиция: те же фольгированные фигуры и цифры, те же цвета и принты латекса, та же группировка. Другая стена, пол или студийный фон — всё ещё та же композиция.
Не та: другая цифра, другой персонаж, другой цвет, другой букет, другой набор шаров.
Если не уверен — не включай id. Пустой список, если совпадений нет.`
      },
      { role: 'user', content }
    ]
  }, env, AI_HTTP_BUDGET_MS);

  if (aiResp.error) {
    return json({
      ok: false,
      error: 'NordRouter API ошибка: ' + (aiResp.error.message || JSON.stringify(aiResp.error))
    });
  }
  const text = aiResp.choices?.[0]?.message?.content || '';
  let matches = [];
  try {
    const data = JSON.parse(text);
    const allowed = new Set(candidates.map((item) => item.id));
    matches = (Array.isArray(data.matches) ? data.matches : [])
      .map((id) => String(id || '').trim())
      .filter((id) => allowed.has(id));
  } catch {
    return json({ ok: false, error: 'Не удалось разобрать ответ ИИ' }, 502);
  }
  return json({ ok: true, matches: [...new Set(matches)] });
}

/** Персонаж и серия по фото: один шар или целая композиция. */
async function handleDetectCharacter(request, env) {
  const body = await request.json().catch(() => ({}));
  if (body?.async) {
    if (!body.image_url) return json({ ok: false, error: 'Missing image_url' }, 400);
    return startAiFillJob(env, 'detect-character', body);
  }
  return runDetectCharacter(body, env, AI_HTTP_BUDGET_MS);
}

async function runDetectCharacter(body, env, budgetMs) {
  const image_url = body.image_url;
  if (!image_url) return json({ ok: false, error: 'Missing image_url' }, 400);
  const titleHint = String(body.title_hint || '').trim().slice(0, 80);

  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'claude-sonnet-5',
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `Ты определяешь персонажа на фото товара из воздушных шаров для каталога VigSharm.
На фото может быть один шар или целая композиция: напольная, букет, фотозона, фигура, коробка.
Верни ТОЛЬКО JSON:
{
  "character": "имя героя по-русски или пустая строка",
  "character_alts": ["вариант 1", "вариант 2"],
  "character_confidence": "high|medium|low",
  "series_name": "франшиза/тема или пустая строка",
  "series_alts": [],
  "series_confidence": "high|medium|low"
}
Правила:
- Смотри всё фото: принт на шаре, фольгированную фигуру, скрутку, героя на коробке, надписи (ВЛАД БУМАГА, А4, Spiderman, Labubu…).
- Если героев несколько одной серии — character = главный узнаваемый герой (например «Лабубу»), series_name = франшиза.
- character по-русски: «Влад А4», «Человек-паук», «Миньон», «Пикачу», «Лабубу» — не английский бренд в латинице, если есть русское имя.
- Если на товаре явная надпись с именем героя — character = это имя (нормализуй: «ВЛАД БУМАГА А4» → «Влад А4»).
- ЛАБУБУ vs LOL SURPRISE — не путай пушистую игрушку с куклой: мохнатое тело/уши, острые зубки в широкой ухмылке, маленькие круглые глазки-бусинки → «Лабубу». Гладкая пластиковая кукла с ОГРОМНЫМИ глазами на половину лица, без меха и без зубов → «LOL». Мех и зубастая ухмылка — решающий признак Лабубу.
- Нет узнаваемого героя (однотонные шары, сердце без персонажа, только цифра) → character "".
- series_name — франшиза/канал/вселенная («Влад А4», «Marvel», «Миньоны», «Labubu») или пусто.
- При medium/low заполни character_alts (2–3 варианта). Не выдумывай героя без признаков.`
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: titleHint
              ? `Кто персонаж на этом фото? Подсказка названия: «${titleHint}».`
              : 'Кто персонаж на этом фото? Если героя нет — пустые строки.'
          },
          { type: 'image_url', image_url: { url: image_url } }
        ]
      }
    ]
  }, env, budgetMs);

  if (aiResp.error) {
    return json({
      ok: false,
      error: 'NordRouter API ошибка: ' + (aiResp.error.message || JSON.stringify(aiResp.error))
    });
  }

  const text = aiResp.choices?.[0]?.message?.content || '';
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'Не удалось разобрать ответ ИИ' }, 502);
  }

  const strip = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const normAlts = (list, primary) => {
    const main = strip(primary).toLowerCase();
    return (Array.isArray(list) ? list : [])
      .map(strip)
      .filter(Boolean)
      .filter((t) => t.toLowerCase() !== main)
      .filter((t, i, arr) => arr.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i)
      .slice(0, 3);
  };
  const normConf = (v) => {
    const c = String(v || '').toLowerCase();
    return c === 'high' || c === 'medium' || c === 'low' ? c : '';
  };

  const character = strip(data.character);
  const series_name = strip(data.series_name);
  const character_alts = normAlts(data.character_alts, character);
  const series_alts = normAlts(data.series_alts, series_name);
  const character_confidence = normConf(data.character_confidence)
    || (character_alts.length ? 'medium' : (character ? 'high' : ''));
  const series_confidence = normConf(data.series_confidence)
    || (series_alts.length ? 'medium' : (series_name ? 'high' : ''));

  return json({
    ok: true,
    data: {
      character,
      character_alts,
      character_confidence,
      series_name,
      series_alts,
      series_confidence,
      ask_character: character_confidence === 'medium' || character_confidence === 'low'
        || series_confidence === 'medium' || series_confidence === 'low'
    }
  });
}

/** Крупная фольгированная «1» (одна цифра) → «1 годик». «10» сюда не попадает. */
function applyFirstBirthdayFromFoilDigit(data, digits) {
  const d = String(digits || '');
  if (d !== '1') return data;
  if (String(data.category || '') === 'На выписку') return data;
  data.category = '1 годик';
  return applyOccasionShelfCard(data);
}

/** Круглые 10/20/30… → «Юбилей». 18, 28, 35 и одиночные 2–9 — НЕ юбилей. */
function applyJubileeFromFoilDigits(data, digits) {
  const d = String(digits || '');
  if (JUBILEE_FOIL_NUMBERS.has(d)) {
    if (String(data.category || '') === 'На выписку') return data;
    data.category = 'Юбилей';
    return applyOccasionShelfCard(data);
  }
  // ИИ иногда ставит «Юбилей» на обычный ДР (28 и т.п.) — снимаем, если цифры известны и некруглые
  if (String(data.category || '') === 'Юбилей' && d && !JUBILEE_FOIL_NUMBERS.has(d)) {
    data.category = 'Универсальные';
  }
  return data;
}

function cardAgeBlob(data) {
  return [
    data.character, data.series_name,
    Array.isArray(data.tags) ? data.tags.join(' ') : '',
    data.title, data.short_description, data.full_description
  ].join(' ').toLowerCase().replace(/ё/g, 'е');
}

const KIDS_HERO_RE = /гарри\s*поттер|хогварт|поттер|для девочки|для мальчика|геймерам|мульт|пикачу|человек-паук|спайдер|миньон|lol|барби|единорог|щеняч|трактор|принцесс|\bdisney\b|\bmarvel\b/;

function jubileeLooksKids(data) {
  return KIDS_HERO_RE.test(cardAgeBlob(data));
}

function cardLooksLikeKidsHero(data) {
  if (jubileeLooksKids(data)) return true;
  const extra = Array.isArray(data.composition) ? data.composition.join(' ') : '';
  return KIDS_HERO_RE.test(String(extra).toLowerCase().replace(/ё/g, 'е'));
}

/** Детский герой и число до 18: «Для неё/него» — детская полка. Возраст ставит число. Маму, свадьбу и праздники не трогаем. */
function applyKidsHeroChildDigit(data, digits, opts = {}) {
  if (opts.lockCategory) return data;
  const cat = String(data.category || '').trim();
  if (cat !== 'Для неё' && cat !== 'Для него') return data;
  if (OCCASION_SHELVES.includes(cat)) return data;
  const d = String(digits || '').replace(/\D/g, '');
  if (!d) return data;
  const n = parseInt(d, 10);
  if (!Number.isFinite(n)) return data;
  if (!(d.length === 1 || (n >= 1 && n < 18))) return data;
  if (JUBILEE_FOIL_NUMBERS.has(d)) return data;
  if (!cardLooksLikeKidsHero(data)) return data;

  const next = cat === 'Для неё' ? 'Для девочки' : 'Для мальчика';
  data.category = next;
  const tags = Array.isArray(data.tags) ? data.tags.map((t) => (t === cat ? next : t)) : [];
  if (!tags.includes(next)) tags.unshift(next);
  data.tags = [...new Set(tags)].slice(0, 5);
  return data;
}

function jubileeLooksAdult(data) {
  const blob = cardAgeBlob(data);
  return /для неё|для него|для мамы|виски|коньяк|шампанск|вино\b|кубок|сигар|галстук/.test(blob);
}

/** Юбилей: возраст по фото, не «всегда взрослые». 10 → дети, если нет взрослого стиля; 20+ → взрослые, если нет детского героя. */
function applyJubileeAgeFromPhoto(data, digits) {
  if (String(data.category || '') !== 'Юбилей') return data;
  const d = String(digits || '');
  const kids = jubileeLooksKids(data);
  const adult = jubileeLooksAdult(data);
  if (kids && !adult) {
    data.age_group = 'Для детей';
  } else if (adult && !kids) {
    data.age_group = 'Для взрослых';
  } else if (d === '10') {
    data.age_group = kids || !adult ? 'Для детей' : 'Для взрослых';
  } else if (JUBILEE_FOIL_NUMBERS.has(d)) {
    data.age_group = adult || !kids ? 'Для взрослых' : 'Для детей';
  } else if (!data.age_group || data.age_group === 'Для любого возраста') {
    data.age_group = kids ? 'Для детей' : 'Для взрослых';
  }
  return data;
}

function applyTypeOnlyCard(data, typeTag) {
  data.category = typeTag;
  data.tags = [typeTag];
  // Букет/фигуры — без аудитории в полях. Фотозона — аудиторию/повод/возраст сохраняем.
  if (typeTag !== 'Фотозона') {
    data.target_audience = '';
    data.occasion = '';
  }
  return data;
}

function compositionLooksLikeBouquet(text) {
  const t = String(text || '').toLowerCase().replace(/ё/g, 'е');
  if (!t) return false;
  if (/крафтов/.test(t)) return false;
  if (/цвет\w*\s+из\s+шар/.test(t)) return false;
  return /букет/.test(t);
}

function compositionLooksLikeBalloonFigure(text) {
  const t = String(text || '').toLowerCase().replace(/ё/g, 'е');
  if (!t) return false;
  if (/фольг\w*\s+фигур/.test(t)) return false;
  return /фигур[аыуе]?(?:\s+\w+){0,2}\s+из\s+шар/.test(t)
    || /скрутк\w*\s+из\s+шар/.test(t);
}

/** Коробка / коробка-сюрприз в составе → тип «Коробка-сюрприз». */
function compositionLooksLikeSurpriseBox(text) {
  const t = String(text || '').toLowerCase().replace(/ё/g, 'е');
  if (!t) return false;
  return /коробк/.test(t);
}

const GENERIC_OCCASIONS = new Set([
  'день рождения', 'др', 'birthday', 'праздник', 'любой повод', 'без повода'
]);

const BOUQUET_TYPE_CATEGORY = {
  foil: 'Букет из шаров',
  flowers: 'Цветы из шаров',
  teddy: 'Букет с мишками',
  butterfly: 'Букет с бабочками',
  soap: 'Букет из мыльных роз'
};

function bouquetCategoryFromType(type) {
  return BOUQUET_TYPE_CATEGORY[type] || '';
}

function sceneTypeHint(scene) {
  switch (scene) {
    case 'unit_balloon': return 'Шары поштучно';
    case 'photozone': return 'Фотозона';
    case 'handheld_bouquet': return 'Букет из шаров';
    // wall_only: фольга/бабл на стене — НЕ «Фигуры» и НЕ авто-«Букет» (букет = сцена handheld)
    case 'wall_only': return '';
    case 'ceiling': return '';
    case 'table': return '';
    case 'floor': return '';
    case 'surprise': return 'Шар-сюрприз';
    case 'balloon_figures': return 'Фигуры из шаров';
    default: return '';
  }
}

/** «Напольные композиции» только если на сцене «Пол» включён чип «Заказ за 1–2 дня». */
function applyFloorShelfTag(data, scene, floorAdvance) {
  if (!data || scene !== 'floor') return;
  const tags = (Array.isArray(data.tags) ? data.tags : []).filter((t) => t !== 'Напольные композиции');
  if (floorAdvance) tags.push('Напольные композиции');
  else if (data.category === 'Напольные композиции') {
    data.category = tags.find((t) => AUDIENCE_CATEGORIES.includes(t)) || '';
  }
  data.tags = [...new Set(tags)];
}

function budgetFromPrice(price) {
  const n = Number(price);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1000) return 'до 1 000 ₽';
  if (n < 2000) return '1 000–2 000 ₽';
  if (n < 3500) return '2 000–3 500 ₽';
  if (n < 5000) return '3 500–5 000 ₽';
  if (n < 8000) return '5 000–8 000 ₽';
  return 'от 8 000 ₽';
}

const BUDGET_OPTIONS = [
  'до 1 000 ₽',
  '1 000–2 000 ₽',
  '2 000–3 500 ₽',
  '3 500–5 000 ₽',
  '5 000–8 000 ₽',
  'от 8 000 ₽'
];

/** Столик: мишка из роз / мыльные розы. Короткий запрос, полка уже выбрана. */
function cleanOperatorCharacter(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 80);
}

/** Имя, которое оператор вписал сам, не отдаём на откуп узнаванию с фото. */
function lockOperatorCharacter(data, name) {
  const character = cleanOperatorCharacter(name);
  if (!character || !data) return data;
  data.character = character;
  data.character_alts = [];
  data.character_confidence = 'high';
  const seriesDoubt = data.series_confidence === 'medium' || data.series_confidence === 'low';
  data.ask_character = seriesDoubt;
  return data;
}

function operatorCharacterRule(name) {
  const character = cleanOperatorCharacter(name);
  if (!character) return '';
  return `
ПЕРСОНАЖ ЗАДАН ОПЕРАТОРОМ — это факт, важнее того, что кажется на фото:
- character = ровно «${character}». character_alts = [], character_confidence = high. Не оставляй пустым и не подменяй другим героем.
- series_name — франшиза этого героя, если она известна; иначе пустая строка или то же имя.
- title, title_alts, short_description, full_description, seo_title, seo_description — в духе «${character}», не про другого персонажа.
- В title по-прежнему крючок (настроение), не голое имя и не перечень состава. Имя можно не писать в title, но смысл крючка — про этого героя.`;
}

async function fillRoseTableCard(env, {
  image_url,
  title_hint,
  priceNum,
  rawComposition,
  takenTitles,
  roseCategory,
  scene,
  operator_character,
  budgetMs
}) {
  const takenBlock = takenTitles.length
    ? `Занятые названия (не повторяй и не копируй близко):\n${takenTitles.slice(0, 40).map((t) => `• ${t}`).join('\n')}`
    : '';
  const systemPrompt = `Ты копирайтер каталога VigSharm. На фото подарок на столе, не воздушные шары.
Полка уже выбрана: «${roseCategory}». category и tags — только она.
Пиши коротко, грамотно, без эмодзи. Верни ТОЛЬКО JSON:
{
  "title": "крючок 1–4 слова, настроение, не перечень фото",
  "title_alts": ["запасной крючок"],
  "short_description": "одно предложение, макс 110 символов",
  "full_description": "1–2 предложения: что на фото",
  "composition": [],
  "category": "${roseCategory}",
  "character": "",
  "character_alts": [],
  "character_confidence": "",
  "age_group": "Для любого возраста",
  "occasion": "",
  "target_audience": "",
  "series_name": "",
  "series_alts": [],
  "series_confidence": "",
  "budget": "",
  "seo_title": "макс 70 символов",
  "seo_description": "макс 155 символов",
  "slug": "latin-slug",
  "tags": ["${roseCategory}"]
}
Название — не «мишка из роз», не цвет списком и не состав.
composition: всегда []. Состав подставит сервер из текста оператора, с фото не дополняй.${operatorCharacterRule(operator_character)}`;
  const userPrompt = `Полка: ${roseCategory}
Подсказка названия: ${title_hint || 'нет'}
Цена (₽): ${priceNum > 0 ? priceNum : 'не указана'}
Сырой состав (только для понимания; composition = []): ${rawComposition || 'не указан'}
${takenBlock}`;
  const messages = [
    { role: 'system', content: systemPrompt },
    {
      role: 'user',
      content: image_url
        ? [
          { type: 'text', text: userPrompt },
          { type: 'image_url', image_url: { url: image_url } }
        ]
        : userPrompt
    }
  ];
  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'claude-sonnet-5',
    messages,
    temperature: 0.4,
    response_format: { type: 'json_object' }
  }, env, budgetMs || 18000);
  if (aiResp.error) {
    console.error('NordRouter API error:', aiResp.error);
    return json({ ok: false, error: 'NordRouter API ошибка: ' + (aiResp.error.message || JSON.stringify(aiResp.error)) }, 502);
  }
  const text = aiResp.choices?.[0]?.message?.content || '';
  if (!text) return json({ ok: false, error: 'AI не вернул ответ' }, 502);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'AI вернул некорректный JSON: ' + text.slice(0, 200) }, 502);
  }
  data = sanitizeCardMetadata(data, scene || 'table', priceNum, rawComposition, takenTitles, 0);
  lockOperatorCharacter(data, operator_character);
  applyTypeOnlyCard(data, roseCategory);
  data.occasion = '';
  data.target_audience = '';
  if (!data.age_group) data.age_group = 'Для любого возраста';
  if (Array.isArray(data.composition)) {
    data.composition = data.composition
      .map((line) => parseCompositionHolidayMeta(line).cleanText)
      .filter(Boolean);
  }
  lockOperatorCharacter(data, operator_character);
  return json({ ok: true, data });
}

async function handleMoreTitles(request, env) {
  const body = await request.json();
  const imageUrl = String(body.image_url || '').trim();
  const character = cleanOperatorCharacter(body.character || body.operator_character);
  const series = String(body.series_name || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 80);
  const composition = String(body.composition || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  const currentTitle = String(body.current_title || '').trim().slice(0, 80);
  const rejected = normalizeExistingTitlesList(body.reject_titles).slice(0, 24);
  const taken = normalizeExistingTitlesList([
    ...(Array.isArray(body.existing_titles) ? body.existing_titles : []),
    ...rejected,
    currentTitle
  ]).slice(0, 80);
  const avoid = normalizeExistingTitlesList([...rejected, currentTitle]);

  const systemPrompt = `Ты копирайтер каталога VigSharm (воздушные шары, Армавир).
Придумай РОВНО 3 новых крючковых названия. Верни ТОЛЬКО JSON: {"titles":["крючок 1","крючок 2","крючок 3"]}
Стиль эталона: «Герой Готэма», «Тёмный рыцарь», «Качок», «Выше облаков».
Это настроение / шутка / метафора, 1–4 слова. НЕ перечень фото, НЕ «Набор с…», НЕ «Композиция …».
ЗАПРЕЩЕНО: цифры, возраст, «годик», «на N лет» и числительные.
Не повторяй занятые и отвергнутые названия и не делай на них похожие (другой порядок слов — тоже нельзя).
${character ? `Персонаж карточки — факт: «${character}». Крючки в духе этого героя, не про другого. Голое имя героя названием не ставь.` : 'Персонаж не задан — крючок по фото и составу.'}
${series ? `Серия: «${series}».` : ''}`;

  const userPrompt = `Текущее название (не повторяй): ${currentTitle || 'нет'}
Состав: ${composition || 'не указан'}
Уже занято или отвергнуто:
${taken.length ? taken.map((t) => `• ${t}`).join('\n') : '• нет'}
Дай 3 других крючка.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    {
      role: 'user',
      content: imageUrl
        ? [
          { type: 'text', text: userPrompt },
          { type: 'image_url', image_url: { url: imageUrl } }
        ]
        : userPrompt
    }
  ];

  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'claude-sonnet-5',
    messages,
    temperature: 0.85,
    response_format: { type: 'json_object' }
  }, env, AI_HTTP_BUDGET_MS);

  if (aiResp.error) {
    console.error('NordRouter API error:', aiResp.error);
    return json({ ok: false, error: 'NordRouter API ошибка: ' + (aiResp.error.message || JSON.stringify(aiResp.error)) }, 502);
  }
  const text = aiResp.choices?.[0]?.message?.content || '';
  if (!text) return json({ ok: false, error: 'AI не вернул ответ' }, 502);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'AI вернул некорректный JSON: ' + text.slice(0, 200) }, 502);
  }

  const stripEmoji = (s) => String(s || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  let pool = Array.isArray(data.titles) ? data.titles : [];
  if (!pool.length) pool = [data.title, ...(Array.isArray(data.title_alts) ? data.title_alts : [])];
  const titles = [];
  for (const raw of pool) {
    const t = stripEmoji(raw).slice(0, 80);
    if (!t || titleLocksToDigit(t)) continue;
    if (titleCollidesWithTaken(t, [...taken, ...titles])) continue;
    if (avoid.some((ex) => titlesTooSimilar(t, ex)) || titles.some((ex) => titlesTooSimilar(t, ex))) continue;
    titles.push(t);
    if (titles.length === 3) break;
  }
  if (!titles.length) {
    return json({ ok: false, error: 'ИИ не придумал новых названий — нажмите ещё раз' }, 502);
  }
  return json({ ok: true, titles });
}

function socialTag(raw) {
  const tag = String(raw || '')
    .replace(/^#+/g, '')
    .replace(/[\s#]+/g, '')
    .replace(/[^0-9A-Za-zА-Яа-яЁё_]/g, '')
    .toLowerCase()
    .slice(0, 40);
  if (/[а-яё]/i.test(tag) && /[a-z]/i.test(tag)) return '';
  return tag;
}

function socialTrack(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const artist = String(raw.artist || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const why = String(raw.why || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!title || !artist) return null;
  return { title, artist, why };
}

function socialCaption(raw) {
  const kept = [];
  String(raw || '').replace(/\r/g, '').split('\n').forEach((line) => {
    const clean = line.replace(/[ \t]+$/g, '');
    if (/^\s*#/.test(clean)) return;
    kept.push(clean);
  });
  while (kept.length && !kept[0].trim()) kept.shift();
  while (kept.length && !kept[kept.length - 1].trim()) kept.pop();
  const out = [];
  let blank = 0;
  let content = 0;
  for (const line of kept) {
    if (!line.trim()) {
      blank += 1;
      if (blank === 1 && out.length) out.push('');
      continue;
    }
    blank = 0;
    content += 1;
    if (content > 12) break;
    out.push(line.trim());
  }
  const body = out.join('\n')
    .replace(/\n*VigSharm\s*[•·\-]\s*Армавир\s*$/i, '')
    .replace(/\n*https?:\/\/(?:www\.)?vigsharm\.ru\/?\s*$/i, '')
    .trim()
    .slice(0, 1200);
  if (!body) return '';
  return body + '\n\nVigSharm • Армавир\nhttps://vigsharm.ru';
}

async function handleSocialPost(request, env) {
  const body = await request.json().catch(() => ({}));
  const imageUrl = String(body.image_url || '').trim();
  if (!/^https?:\/\//i.test(imageUrl)) {
    return json({ ok: false, error: 'Нужен адрес фото карточки' }, 400);
  }
  const title = String(body.title || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
  const priceDigits = String(body.price || '').replace(/[^\d]/g, '').slice(0, 8);
  const avoid = [];
  const seenAvoid = new Set(['вигшарм', 'армавир']);
  const avoidRaw = Array.isArray(body.avoid_hashtags) ? body.avoid_hashtags : [];
  for (const item of avoidRaw) {
    const tag = socialTag(item);
    if (!tag || seenAvoid.has(tag) || avoid.length >= 40) continue;
    seenAvoid.add(tag);
    avoid.push(tag);
  }

  const facts = [];
  if (title) facts.push(`Название в карточке — только подсказка, в пост копируй, если звучит естественно: ${title}`);
  if (priceDigits) facts.push(`Цена ${priceDigits} ₽ оператору известна. В пост её не ставь.`);
  if (!facts.length) facts.push('Название не передано. Имя набора не выдумывай.');

  const systemPrompt = `Ты SMM-менеджер студии воздушных шаров VigSharm. Смотри на фото и напиши праздничный пост для Instagram. Верни ТОЛЬКО JSON:
{"caption":"...","hashtags":["тег"],"ig_track":{"title":"...","artist":"...","why":"..."},"vk_track":{"title":"...","artist":"...","why":"..."}}
Тон — как в примере: тепло, празднично, с смайликами, чтобы пост хотелось выложить. Подпись «VigSharm • Армавир» не пиши — её добавит система.
Сначала яркая строка про повод. Потом строка, почему это праздник. Потом что реально на фото: фигура, цифра, цвета, конфетти, надпись. Потом одна строка, чем это украсит праздник. Потом вопрос гостю и приглашение написать в личные сообщения и заказать заранее.
Пример только про тон. Слова примера не копируй, сюжет бери с фото. «Именинницу» пиши, только если набор женский; если мужской — «именинника»; если неясно — «именинника».
💖 Юбилей в ярких розовых красках! 🎈

55 лет — прекрасный повод устроить настоящий праздник! 🌸

Роскошная роза, нежные розовые оттенки, прозрачные шары с конфетти и эффектные цифры фуксия — сочетание, которое точно не останется незамеченным! ✨

Такое оформление станет стильным украшением праздника, эффектной фотозоной и подарит атмосферу настоящего торжества! 🥰

🎀 Хотите удивить именинницу и сделать её день особенным?

Заказывайте праздничные композиции заранее!

💌 Для заказа и консультации пишите в личные сообщения.
Имя и цифру пиши, только если они читаются на фото. Не выдумывай героя и надпись, которых нет. Не ставь цену, телефон, сайт и хэштеги в текст поста.
hashtags: ровно 5 тегов без решётки, одним словом, строчными русскими буквами, только про ЭТОТ кадр: герой, цвет или повод. Общие теги вроде «воздушныешары» не пиши — их добавит система. Латиницу в русское слово не вмешивай. Не ставь тег про дату, если на шаре возраст, а не число дня. Теги «вигшарм» и «армавир» не ставь. Запрещённые теги не повторяй.
ig_track — песня для поиска в музыке Instagram. vk_track — песня для поиска во ВКонтакте. Обе реальные, по настроению фото. title и artist пиши точно. why — одна короткая фраза по-русски, почему трек подходит. Без ссылок.`;

  const userPrompt = `${facts.join('\n')}
Запрещённые тематические хэштеги (их недавно уже ставили):
${avoid.length ? avoid.join(', ') : 'нет'}
Опиши то, что видно на фото, и подбери другие теги и два трека.`;

  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'openai/gpt-6-sol',
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: [
          { type: 'text', text: userPrompt },
          { type: 'image_url', image_url: { url: imageUrl } }
        ]
      }
    ],
    temperature: 0.7,
    response_format: { type: 'json_object' }
  }, env, AI_HTTP_BUDGET_MS);

  if (aiResp.error) {
    console.error('NordRouter social-post:', aiResp.error);
    return json({ ok: false, error: 'NordRouter API ошибка: ' + (aiResp.error.message || JSON.stringify(aiResp.error)) }, 502);
  }
  const text = aiResp.choices?.[0]?.message?.content || '';
  if (!text) return json({ ok: false, error: 'AI не вернул ответ' }, 502);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    const fenced = String(text).match(/\{[\s\S]*\}/);
    try {
      data = fenced ? JSON.parse(fenced[0]) : null;
    } catch {
      data = null;
    }
  }
  if (!data || typeof data !== 'object') {
    return json({ ok: false, error: 'AI вернул некорректный JSON' }, 502);
  }

  const caption = socialCaption(data.caption);
  if (!caption) return json({ ok: false, error: 'ИИ не написал пост — нажмите ещё раз' }, 502);

  const reach = ['воздушныешары', 'шарыназаказ', 'гелиевыешары', 'шарыармавир', 'доставкашаров'];
  const hashtags = [];
  const used = new Set(seenAvoid);
  for (const tag of reach) {
    used.add(tag);
    hashtags.push(tag);
  }
  const pool = Array.isArray(data.hashtags) ? data.hashtags : [];
  for (const item of pool) {
    const tag = socialTag(item);
    if (!tag || used.has(tag) || /^\d+$/.test(tag)) continue;
    used.add(tag);
    hashtags.push(tag);
    if (hashtags.length === 10) break;
  }
  const fallback = ['воздушныешары', 'аэродизайн', 'фольгированныешары', 'гелиевыешары', 'шарыназаказ', 'шарынапраздник', 'доставкашаров', 'букетизшаров', 'фотозона', 'шарынаденьрождения', 'шарынавыписку', 'латексныешары'];
  for (const tag of fallback) {
    if (hashtags.length >= 6) break;
    if (used.has(tag)) continue;
    used.add(tag);
    hashtags.push(tag);
  }
  if (hashtags.length < 4) {
    return json({ ok: false, error: 'ИИ не собрал хэштеги — нажмите ещё раз' }, 502);
  }

  const ig = socialTrack(data.ig_track);
  const vk = socialTrack(data.vk_track);
  if (!ig || !vk) return json({ ok: false, error: 'ИИ не назвал трек — нажмите ещё раз' }, 502);

  return json({ ok: true, caption, hashtags: hashtags.slice(0, 10), ig_track: ig, vk_track: vk });
}

async function handleGenerateCard(request, env) {
  const body = await request.json();
  if (body?.async) return startAiFillJob(env, 'generate-card', body);
  return runGenerateCard(body, env, AI_HTTP_BUDGET_MS);
}

async function runGenerateCard(body, env, budgetMs) {
  const {
    title_hint,
    description,
    scene,
    image_url,
    price,
    composition_raw,
    composition_hints,
    existing_titles,
    holiday_only,
    foil_digits,
    floor_type,
    rose_type,
    bouquet_type,
    operator_character
  } = body;
  const operatorCharacter = cleanOperatorCharacter(operator_character);
  const trustedDigits = String(foil_digits || '').replace(/\D/g, '').slice(0, 4);
  const rawIn = String(composition_raw || description || '').trim();
  const holidayMeta = parseCompositionHolidayMeta(rawIn);
  const rawComposition = holidayMeta.cleanText || rawIn;
  const hintsFromBody = Array.isArray(composition_hints)
    ? composition_hints.map((h) => String(h || '').trim()).filter(Boolean)
    : [];
  const compositionHints = [...new Set([...(holidayMeta.hints || []), ...hintsFromBody])];
  const themeHit = matchHolidayCategory(holiday_only)
    || holidayMeta.holiday
    || holidayFromHints(compositionHints)
    || null;
  const holidayOnly = themeHit && OCCASION_SHELVES.includes(themeHit) ? themeHit : null;
  const floorAdvance = (scene || '') === 'floor' && String(floor_type || '') === 'air';
  const typeHint = floorAdvance ? 'Напольные композиции' : sceneTypeHint(scene || 'floor');
  const priceNum = Number(price) || 0;
  const takenTitles = normalizeExistingTitlesList(existing_titles);

  const hintsBlock = compositionHints.length
    ? `Подсказки оператора (из скобок в составе — НЕ пункты состава, учти при category/audience/occasion/age/опциях):\n${compositionHints.map((h) => `• ${h}`).join('\n')}`
    : '';

  const holidayRule = holidayOnly
    ? `
ТЕМАТИЧЕСКАЯ КАРТОЧКА (метка в скобках уже снята из состава; правило для ЛЮБОЙ сцены, в т.ч. balloon_figures): category = РОВНО «${holidayOnly}».
- Не ставь category/tags «Фигуры из шаров» / букет / фотозона — тип изделия не перебивает праздник
- ОБЯЗАТЕЛЬНО character по фото: скрутка И фольгированный герой (Дед Мороз, Снегурочка, снеговик, кошка, заяц, мишка, солдат, LOL…). series_name — по теме или пусто
- age_group можно не заполнять — система поставит сама по категории
- tags: ТОЛЬКО «${holidayOnly}» — без type-тегов («Букет из шаров», «Фигуры…» и т.п.), без других разделов
- composition: БЕЗ скобок и БЕЗ текста тематики — только физический состав шаров`
    : '';

  const bouquetType = BOUQUET_TYPE_CATEGORY[bouquet_type]
    ? bouquet_type
    : ((scene || '') === 'handheld_bouquet' ? 'foil' : '');
  const bouquetCategory = bouquetCategoryFromType(bouquetType);
  const roseType = rose_type === 'soap' ? 'soap' : (rose_type === 'bear' ? 'bear' : '');
  const roseOnly = (scene || '') === 'table' && !!roseType;
  const roseCategory = roseType === 'soap' ? 'Мыльные розы' : (roseType === 'bear' ? 'Мишки из роз' : '');
  if (roseOnly && roseCategory) {
    return fillRoseTableCard(env, {
      image_url,
      title_hint,
      priceNum,
      rawComposition,
      takenTitles,
      roseCategory,
      scene: scene || 'table',
      operator_character: operatorCharacter,
      budgetMs
    });
  }
  const surpriseOnly = (scene || '') === 'surprise';
  const boxOnly = (scene || '') !== 'bauble' && !surpriseOnly && !holidayOnly && !roseOnly && compositionLooksLikeSurpriseBox(rawComposition);
  const bouquetOnly = !holidayOnly && !boxOnly && !roseOnly && (
    (scene || '') === 'handheld_bouquet'
    || compositionLooksLikeBouquet(rawComposition)
  );
  const figuresOnly = !holidayOnly && !boxOnly && !bouquetOnly && (
    (scene || '') === 'balloon_figures'
    || compositionLooksLikeBalloonFigure(rawComposition)
  );
  const photozoneOnly = !holidayOnly && !boxOnly && !bouquetOnly && !figuresOnly
    && (scene || '') === 'photozone';

  const boxRule = boxOnly
    ? `
КОРОБКА-СЮРПРИЗ (в составе есть «коробка»; без тематики в скобках): category = РОВНО «Коробка-сюрприз».
- tags: ТОЛЬКО «Коробка-сюрприз» — БЕЗ «Для неё/него/девочки/мальчика» и прочих аудиторий/поводов
- ОБЯЗАТЕЛЬНО заполни age_group по фото (герои/цифры/дети → «Для детей»)
- ПЕРСОНАЖ НА КОРОБКЕ: смотри принт/наклейку/иллюстрацию на стенках и крышке коробки (не только фольгу).
  Узнаваемый герой на коробке → character ОБЯЗАТЕЛЕН (и series_name по франшизе, если есть).
  Сомнение → character_confidence medium/low + character_alts (2–3 варианта). НЕ оставляй character пустым, если герой на принте виден.
- target_audience и occasion оставь пустыми (пол/повод — не в этих полях)`
    : '';
  const bouquetShelf = bouquetCategory || 'Букет из шаров';
  const bouquetRule = bouquetOnly
    ? `
БУКЕТ (без тематики в скобках): category = РОВНО «${bouquetShelf}».
- tags: ТОЛЬКО «${bouquetShelf}» — БЕЗ «Для неё/него/девочки/мальчика» и прочих аудиторий/поводов
- target_audience и occasion оставь пустыми`
    : '';
  const figuresRule = figuresOnly
    ? `
ФИГУРА ИЗ ШАРОВ (скрутка; без тематики в скобках): category = РОВНО «Фигуры из шаров».
- tags: ТОЛЬКО «Фигуры из шаров» — БЕЗ «Для неё/него/девочки/мальчика» и прочих аудиторий/поводов
- target_audience и occasion оставь пустыми`
    : '';
  const photozoneRule = photozoneOnly
    ? `
ФОТОЗОНА (мольберт / каркас / круг; без тематики в скобках):
- В tags ВСЕГДА «Фотозона»
- Если на фото одна крупная фольгированная «1» (foil_digits = "1"): category = «1 годик», tags ["1 годик","Фотозона"] (+ пол если явный). НЕ ставь category «Фотозона» вместо «1 годик»
- Иначе: category = «Фотозона», tags только «Фотозона» (пол/повод не дублируй)
- ОБЯЗАТЕЛЬНО age_group по фото
- target_audience и occasion пустые
- character / series_name — по герою на фото`
    : '';

  const systemPrompt = `Ты — копирайтер каталога VigSharm (воздушные шары, Армавир).
Пиши коротко. Без маркетинговой воды и эмодзи.
Верни ТОЛЬКО валидный JSON.

Структура JSON:
{
  "title": "Крючковое название 1–4 слова. НЕ описание фото",
  "title_alts": ["запасной крючок 1", "запасной крючок 2"],
  "short_description": "Одно предложение по фото (макс 110)",
  "full_description": "1–2 предложения: что на фото. Без «заказать»",
  "composition": [],
  "category": "ОДНА аудитория/повод из списка AUDIENCE",
  "character": "имя героя с фото или пустая строка",
  "character_alts": ["запасной персонаж 1", "запасной персонаж 2"],
  "character_confidence": "high|medium|low",
  "age_group": "Для малышей|Для детей|Для подростков|Для взрослых|Для любого возраста",
  "occasion": "только ЯВНЫЙ узкий повод или пустая строка",
  "target_audience": "Для мальчика / Для девочки / …",
  "series_name": "тематическая серия/франшиза если видна или пустая строка",
  "series_alts": ["запасная серия 1"],
  "series_confidence": "high|medium|low",
  "budget": "РОВНО одно значение из BUDGET",
  "seo_title": "SEO макс 70, можно «Армавир»",
  "seo_description": "SEO макс 155",
  "slug": "url-slug-latin",
  "tags": ["1–4 тега из списка"],
  "foil_digits": "крупные фольгированные цифры слева направо: «1», «28», «20» или пустая строка"
}

AUDIENCE (поле category):
${AUDIENCE_CATEGORIES.join(', ')}

TYPE (только tags, НЕ category):
${TYPE_TAGS.filter((t) => !DEFERRED_TYPE_TAGS.includes(t)).join(', ')}

BUDGET (ровно одно):
${BUDGET_OPTIONS.join(' | ')}

НАЗВАНИЯ — критично:
- Стиль эталона: «Герой Готэма», «Тёмный рыцарь», «Качок», «Готик-шифр», «Выше облаков», «Большая прогулка»
- Это бренд-крючок / настроение / шутка / метафора — НЕ перечень того, что на фото
- ЗАПРЕЩЕНО: «Набор с…», «Композиция …», «… с зайчиком», «… на крестины», «Фонтан из шаров…», просто имя героя одним словом без крючка
- Персонаж и повод — в character / category / tags, не в title
- title_alts: ещё 1–2 крючка в том же духе, не пересказ состава
- УНИКАЛЬНОСТЬ: title и title_alts НЕ должны совпадать и НЕ должны быть похожи на уже занятые названия каталога (другой порядок слов, синоним-близнец, «почти то же» — тоже запрещены). Придумай свежие крючки.
- ЦИФРЫ НА ФОТО:
  • foil_digits — крупные фольгированные цифры слева направо («1», «28», «20»), иначе ""
  • В title и title_alts ЗАПРЕЩЕНО писать цифру, возраст, «годик», «на N лет» и числительные («шесть», «шестнадцать», «восемнадцать») — крючок без числа
  • Клиент может сменить цифру при заказе — category от цифр всё равно по правилам ниже

ПРОЧИЕ ПРАВИЛА:
- category = ОДНА главная полка из AUDIENCE (аудитория ИЛИ явный повод), НЕ тип изделия
- ПРИОРИТЕТ category (важнее цвета, пола и «Универсальные»):
  1) «На выписку» — если на фото/в тексте признаки выписки из роддома: бабл/таблица с датой+временем+весом (гр)+ростом (см), следы ножек, «Добро пожаловать домой», «выписка», «из роддома», метрики новорождённого. Розовый/голубой и имя малыша НЕ отменяют выписку: category = «На выписку»
  2) «1 годик» — только ОДНА крупная фольгированная цифра «1» (foil_digits = "1"). НЕ путать с «10». НЕ ставь «Универсальные» / пол вместо «1 годик»
  3) «Юбилей» — ТОЛЬКО круглые даты foil_digits ∈ {10,20,30,40,50,60,70,80,90,100}. ЗАПРЕЩЕНО ставить «Юбилей» за 18, 25, 28, 35, 45, одну цифру 2–9 или любые некруглые пары
     • При category = полка-повод (Юбилей, 1 годик, Крещение, выписка, праздники…): в tags ВСЕГДА эта же category.
       Если на фото ЯВНЫЙ пол/адресат — ДОБАВЬ в tags ещё ОДИН тег аудитории.
       Пример: 40 + кубок + футбольный мяч → category «Юбилей», tags ["Юбилей","Для него"].
       Розовое/бантики на юбилее → tags ["Юбилей","Для неё"]. Без явного пола — только ["Юбилей"] или ["Юбилей","Универсальные"].
  4) Другой узкий повод (Крещение, Гендер-пати, Свадьба…) — если явно виден на фото/в подсказках
  5) Явный пол/стиль: «Для девочки» / «Для мальчика» / «Для неё» / «Для него» / «Для мамы» / «Геймерам»
     • ИМЯ НА НАДПИСИ (бабл / звезда / сердце / табличка) — сильный сигнал пола. Читай текст на фото.
       Мужские/мужские уменьшительные (Алекс, Александр, Саша→если явно муж., Максим, Иван, Дима, Артём…) → «Для него» (взрослый стиль) или «Для мальчика» (детский), НЕ «Для неё»
       Женские (Анна, Мария, Алина, Катя…) → «Для неё» / «Для девочки»
       Неоднозначные (Саша, Женя, Валя без других сигналов) → «Универсальные», не угадывай «Для неё»
     • ЗАПРЕЩЕНО ставить «Для неё» только из‑за золота, каллиграфии, звезды, чёрно-золотой палитры или «элегантного» вида — без явного женского имени/розового/сердечек этого мало
     • Имя на надписи — пример персонализации клиента: НЕ пиши это имя в title / title_alts / seo
     • ДЕТСКАЯ ПАЛИТРА (age_group «Для детей», нет полки-повода): цвет шаров — явный пол.
       Доминирует розовый / фуксия / бантики / сердечки → category «Для девочки» (не «Универсальные» и не «Для неё»).
       Доминирует голубой / синий → category «Для мальчика».
       Розовый вместе с голубым или нет одного цвета → «Универсальные».
       Розовый Хагги / Кисси Мисси — тоже «Для девочки». Синий Хагги без розовой палитры — «Для мальчика», если рядом нет розовых шаров.
  6) «Универсальные» — нейтральная композиция / цифры некруглые (напр. 28, 5+7) / нет явного пола, нет однозначного имени и нет доминирующего розового или голубого у детской карточки. НЕ оставляй category пустым
- тип изделия — только в tags
- «Букет из шаров» в tags — ТОЛЬКО если сцена handheld_bouquet или в составе явно «букет». Сцена wall_only сама по себе НЕ букет
- Сцена wall_only / ceiling / unit_balloon: ЗАПРЕЩЕНО ставить тег «Напольные композиции» (это не полка «пол»)
- Сцена ceiling («под потолком»): готовая висящая связка. ЗАПРЕЩЕНО теги «Фотозона», «Напольные композиции», «Фигуры из шаров». Это не аренда каркаса и не скрутка на полу
- Сцена bauble («ёлочный шар»): это ёлочные шары к Новому году. category «Новый год». ЗАПРЕЩЕНО теги «Коробка-сюрприз», «Шар-сюрприз», «Напольные композиции», «Фотозона», «Фигуры из шаров», «Букет из шаров». Коробка на фото — упаковка шара, не коробка-сюрприз
- «Шар-сюрприз» — ТОЛЬКО если сцена surprise. На остальных сценах этот тег и категорию не ставь
- «Фигуры из шаров» — ТОЛЬКО скрутка/лепка из множества шаров, стоящая на полу. НЕ ставь этот тег для фольгированных персонажей (Пикачу, Гонщик, зайчик, жираф), баблов, фонтанов и композиций на стене
- Мольберт / пенопластовый круг / каркас-обруч (фотозона) → в tags «Фотозона». Если foil_digits = "1", category всё равно «1 годик», тег «Фотозона» рядом
- ПЕРСОНАЖ И СЕРИЯ — критично, определяй по фото:
  • Смотри фигуры (скрутка из шаров тоже!), принты/наклейки/иллюстрации на коробке и шарах, цвета, декор, паутину, логотипы, типичные сочетания
  • Принт на коробке-сюрпризе = тот же character, что и фольгированная фигура: герой на стенке/крышке коробки ОБЯЗАТЕЛЕН в character
  • Скрутка: красная шуба + белая борода + шапка + чёрные сапоги → character «Дед Мороз» (Санта). НЕ «принцесса», не «барышня», не «для девочки» только из‑за красного
  • Снегурочка, снеговик, кошка/заяц/мишка из шаров — тоже character, не пустая строка
  • УЭНСДЕЙ / СЕМЕЙКА АДДАМС — не оставляй character пустым при готике «в общем»:
    девочка с двумя косичками, чёрное платье с белым воротником, бледное лицо; и/или чёрно-фиолетовая палитра + готический декор на коробке/шарах → character «Уэнсдей Аддамс», series_name «Уэнсдей»
    НЕ только «готический крючок» в title без персонажа («Готическая загадка» ок в title, но character всё равно «Уэнсдей Аддамс»)
    сомнение → character_confidence medium + character_alts: «Уэнсдей Аддамс», «Семейка Аддамс»
  • БУБА — не оставляй character пустым при узнаваемом принте/фигуре:
    маленький бородатый зверёк (длинная борода, большие глаза, два крупных зуба, круглый нос), часто чёрно-белый контур на коробке; рядом часто сырные треугольники/кубики с дырками → character «Буба»
    фольгированная фигура Бубы или шар поштучно с ним — тоже character «Буба»
    сомнение → character_confidence medium/low + character_alts: «Буба»
  • КОШКА vs ЗАЯЦ (скрутка) — не ставь «зайчик» любому белому зверю:
    короткие/треугольные уши, усы, круглая морда, часто букет в лапах → character «Кошка» (не «Заяц»)
    длинные уши (торчат вверх/назад, длиннее головы) → «Заяц»
    сомнение → character_confidence medium/low, character_alts: «Кошка», «Заяц»; в title/title_alts НЕ пиши «зайка/заяц», если уши короткие
  • ХАГГИ ВАГГИ vs ЧЕШИРСКИЙ КОТ — розовое сердце с улыбкой НЕ значит «Чешир»:
    гладкое розовое или синее сердце/фигура-монстр, круглые глаза, широкая улыбка в ряд зубов, без полос, усов и кошачьих ушей → character «Хагги Вагги», series_name «Poppy Playtime». НЕ «Чеширский кот», НЕ «Алиса в стране чудес», НЕ «Кот»
    полосатый кот (розово-фиолетовые полосы), кошачьи уши, усы, морда кота → character «Чеширский кот», series_name «Алиса в стране чудес»
    сомнение → character_confidence medium, character_alts: «Хагги Вагги», «Чеширский кот»; не ставь high на Чешира без полос и ушей
  • СОЛДАТ vs МУЗЫКАНТ (скрутка): автомат/винтовка (приклад, ствол, магазин, ремень), пилотка/каска, сапоги, зелёная форма → character «Солдат». НЕ скрипач и не гитарист.
    Скрипка/гитара — корпус-резонатор, гриф с головкой, струны, смычок. «Палка в руках» без корпуса ≠ инструмент.
    title: армейский крючок («На посту», «Боевой расчёт»), НЕ «Скрипичный виртуоз» / «Струнный маэстро»
  • ЛАБУБУ vs LOL SURPRISE — не путай пушистую игрушку с куклой:
    мохнатое тело/уши (плюш, мех, круглый зад-кролик или монстрик), острые зубки в широкой зубастой ухмылке, маленькие круглые глазки-бусинки → character «Лабубу», series_name «Labubu». НЕ «LOL», НЕ «LOL Surprise»
    гладкая пластиковая кукла с ОГРОМНЫМИ глазами (занимают половину лица), гладкое кукольное личико без меха и без зубов, часто с аксессуаром в руке → character «LOL», series_name «LOL Surprise»
    сомнение → character_confidence medium, character_alts: «Лабубу», «LOL»; мех и зубастая ухмылка — решающий признак Лабубу, не ставь high на LOL без гладкого кукольного лица
  • Примеры: красно-синие шары + паутина / звезда → character «Человек-паук», series_name «Человек-паук»
  • Миньоны, Единорог, LOL, Холодное сердце, Гонщик, Пикачу, Барби, Уэнсдей, Буба — по узнаваемым признакам
  • title при зимнем герое — зимний крючок («Зимний гость», «Мешок подарков»), НЕ «Красная принцесса» / «Алая барышня»
  • series_name = франшиза/тематика (Человек-паук, Marvel, Миньоны, Уэнсдей…), не «День рождения»
  • character = конкретный герой по-русски («Человек-паук», не Spider-Man; «Уэнсдей Аддамс», не Wednesday), если героя нет — пустая строка
  • character_confidence / series_confidence: high если уверен, medium если вероятнее всего, low если сомневаешься
  • При medium/low ОБЯЗАТЕЛЬНО заполни character_alts / series_alts (2–3 варианта для выбора оператором)
  • При high тоже можно дать 1 alt, если есть близкий синоним
  • НЕ выдумывай героя без признаков на фото
  • Мишка/зайчик/сердце на выписке — character = «Мишка»/«Зайчик» и т.п. (это персонаж карточки), не франшиза Marvel
  • На ЛЮБОЙ полке (включая «Универсальные», «1 годик», выписку, «Коробка-сюрприз», «Шары поштучно») — если на фото есть узнаваемый фольгированный зверёк/герой ИЛИ принт героя на коробке/шаре (в т.ч. один шар поштучно), character ОБЯЗАТЕЛЕН: карточка попадёт в раздел «Персонажи»
  • series_name — франшиза или та же тема; если франшизы нет — можно пусто или имя зверя
- age_group: если на фото есть число из фольгированных цифр — возраст ТОЛЬКО по числу. Кубок, мяч и цвет полку не меняют:
  • 1, 2, 3 → «Для малышей». Полка «1 годик» только у цифры «1». «2» и «3» — не «1 годик»
  • 4–11 → «Для детей». Круглая 10 тоже «Для детей», category «Юбилей»
  • 12–17 → «Для подростков»
  • 18 и старше → «Для взрослых». Круглые 20/30/40… — category «Юбилей» и возраст «Для взрослых»
  • нет цифры: выписка / 1 годик / крещение → «Для малышей»; девочка|мальчик|геймерам / мультики → «Для детей»; выпускной → «Для подростков»; для неё|него|мамы и праздники пары → «Для взрослых»
  • детский герой (LOL, Барби, единорог, Пикачу, Человек-паук) и число меньше 18 → category «Для девочки» или «Для мальчика». Возраст всё равно по числу выше. ЗАПРЕЩЕНО «Для неё», «Для него». «Для мамы» и праздники не подменяй
  • «Универсальные» без цифры: детский стиль/звери/герои → «Для детей»; нейтральные шары → не ставь «Для детей» по умолчанию
  • «Для любого возраста» — только если цифры нет и сцена совсем неоднозначна
- occasion и target_audience: ВСЕГДА оставляй пустыми (повод/аудитория — только category и tags; свободные поля в админке убраны)
- composition: ВСЕГДА возвращай пустой массив []. Состав подставит сервер из текста оператора. НЕ пиши composition, НЕ дополняй с фото, НЕ пересказывай фото в состав
- Во всех текстовых полях (title, descriptions, composition, seo): грамотный русский, без орфографических ошибок
- budget: только из BUDGET по цене пользователя
- НЕ возвращай article и price${holidayRule}${boxRule}${bouquetRule}${figuresRule}${photozoneRule}${operatorCharacterRule(operatorCharacter)}`;

  const takenBlock = takenTitles.length
    ? `Уже занятые названия в каталоге (НЕ предлагай эти и похожие):\n${takenTitles.slice(0, 80).map((t) => `• ${t}`).join('\n')}`
    : 'Занятых названий пока нет.';

  const trustedNum = trustedDigits ? parseInt(trustedDigits, 10) : 0;
  const foilFact = trustedDigits
    ? `
ЦИФРЫ НА ФОТО УЖЕ ПРОЧИТАНЫ ОТДЕЛЬНО — это факт, не пересчитывай и не отбрасывай цифру:
foil_digits = "${trustedDigits}" (число ${trustedNum}).
Две фольгированные цифры — одно число слева направо: «4» и «5» = 45, это НЕ пять лет и НЕ одна цифра 5.
- title и title_alts БЕЗ числа, возраста, «лет», «пятилетний», «на ${trustedNum} лет», «шестнадцать» и любых числительных
- ${JUBILEE_FOIL_NUMBERS.has(trustedDigits)
      ? `Круглая дата: category «Юбилей». age_group = «${ageGroupFromFoilNumber(trustedDigits)}».`
      : trustedDigits === '1'
        ? 'Одна цифра 1: category «1 годик». age_group = «Для малышей».'
        : trustedNum >= 18
          ? 'Взрослый возраст. ЗАПРЕЩЕНО «Для девочки», «Для мальчика», «1 годик» и «Юбилей». Розовый/сердечки → «Для неё», явный мужской стиль → «Для него», иначе «Универсальные». age_group = «Для взрослых».'
          : trustedNum >= 12
            ? 'Подросток. НЕ ставь «Юбилей» и «Для взрослых». Детский герой → «Для девочки» или «Для мальчика». age_group = «Для подростков».'
            : trustedNum <= 3
              ? 'Малыш. НЕ ставь «1 годик» (это только цифра 1) и не «Юбилей». age_group = «Для малышей».'
              : 'Детская цифра. НЕ ставь «Юбилей». Детский герой (LOL, Барби, единорог, мульт) → «Для девочки» или «Для мальчика», age_group «Для детей». ЗАПРЕЩЕНО «Для неё», «Для него» и «Для взрослых».'}`
    : '';

  const userPrompt = `Сгенерируй карточку:${foilFact}
Подсказка названия: ${title_hint || 'не указано'}
Цена (₽): ${priceNum > 0 ? priceNum : 'не указана'}
Сырой состав от пользователя (только для понимания карточки; в JSON composition = [] — сервер подставит сам): ${rawComposition || 'не указан'}
${hintsBlock}
Сцена Studio Pro: ${scene || 'floor'}
Подсказка типа изделия для tags: ${['wall_only', 'unit_balloon', 'ceiling', 'table'].includes(scene) || ((scene || '') === 'floor' && !floorAdvance) ? 'НЕ ставь «Напольные композиции»' : (typeHint || 'по фото')}
${scene === 'ceiling' ? 'Сцена «под потолком»: готовая связка у потолка. ЗАПРЕЩЕНО теги «Фотозона», «Напольные композиции», «Фигуры из шаров». Аудиторию и персонажа определяй по фото как обычно.' : ''}
${scene === 'table' ? 'Сцена «на столике»: подарок сидит на столе. ЗАПРЕЩЕНО теги «Напольные композиции», «Фотозона», «Фигуры из шаров», «Букет из шаров», «Коробка-сюрприз». Слово «упаковка» — не коробка-сюрприз.' : ''}
${scene === 'bauble' ? 'Сцена «ёлочный шар»: category «Новый год», тег «Новый год». ЗАПРЕЩЕНО «Коробка-сюрприз», «Шар-сюрприз», «Напольные композиции», «Фотозона», «Фигуры из шаров», «Букет из шаров». Коробка на фото — упаковка ёлочного шара.' : ''}
${roseOnly ? `Сцена «на столике», подтип выбран: category и tags РОВНО «${roseCategory}». Не ставь аудиторию вместо этой полки.` : ''}
${holidayOnly ? `Праздничная/тематическая категория (обязательно): ${holidayOnly}` : ''}
${boxOnly ? 'В составе коробка — category и tags только «Коробка-сюрприз». age_group обязателен.' : ''}
${bouquetOnly ? `Это букет без тематики в скобках — category и tags только «${bouquetShelf}».` : ''}
${figuresOnly ? 'Это фигура из шаров без тематики в скобках — category и tags только «Фигуры из шаров».' : ''}
${photozoneOnly ? 'Это фотозона. В tags всегда «Фотозона». Если foil_digits=1 — category «1 годик» + тег Фотозона, иначе category «Фотозона».' : ''}
${surpriseOnly ? 'Это шар-сюрприз. category и tags только «Шар-сюрприз». Надпись на шаре не делает карточку праздничной полкой.' : ''}
${takenBlock}
${image_url
    ? (holidayOnly || boxOnly || bouquetOnly || figuresOnly
      ? 'Фото приложено — опиши товар в short/full description. ОБЯЗАТЕЛЬНО age_group. НЕ заполняй target_audience и occasion.'
      : (photozoneOnly
        ? 'Фото приложено — category/tags только «Фотозона». ОБЯЗАТЕЛЬНО age_group и character/series по фото. target_audience и occasion пустые. Имена/цифры на круге — пример персонализации, не в title.'
        : 'Фото приложено — ОБЯЗАТЕЛЬНО foil_digits. Имя на надписи учитывай для пола. Детская карточка без повода: розовая палитра → «Для девочки», голубая/синяя → «Для мальчика», смесь или без одного цвета → «Универсальные». Юбилей (10/20/40…) + явный мужской стиль (кубок, мяч…) → tags ["Юбилей","Для него"]; category остаётся «Юбилей». Некруглые цифры → не юбилей. Имя с шара НЕ в title. age_group обязателен. Персонаж/серия по фото. Сомневаешься — medium/low + alts. Логотипы игнорируй.'))
    : ''}${operatorCharacterRule(operatorCharacter)}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  if (image_url) {
    messages[1].content = [
      { type: 'text', text: userPrompt },
      { type: 'image_url', image_url: { url: image_url } }
    ];
  }

  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'claude-sonnet-5',
    messages,
    temperature: 0.4,
    response_format: { type: 'json_object' }
  }, env, budgetMs);

  if (aiResp.error) {
    console.error('NordRouter API error:', aiResp.error);
    return json({ ok: false, error: 'NordRouter API ошибка: ' + (aiResp.error.message || JSON.stringify(aiResp.error)) }, 502);
  }

  const text = aiResp.choices?.[0]?.message?.content || '';
  if (!text) {
    return json({ ok: false, error: 'AI не вернул ответ' }, 502);
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'AI вернул некорректный JSON: ' + text.slice(0, 200) }, 502);
  }

  const digitHint = digitCountFromText([rawIn, ...compositionHints].join('\n'));
  const digitFromPhoto = trustedDigits.length >= 2 ? 2 : (trustedDigits.length === 1 ? 1 : 0);
  data = sanitizeCardMetadata(data, scene || 'floor', priceNum, rawComposition, takenTitles, digitHint || digitFromPhoto);
  lockOperatorCharacter(data, operatorCharacter);
  if (surpriseOnly) {
    applyTypeOnlyCard(data, 'Шар-сюрприз');
  } else if (holidayOnly) {
    applyHolidayOnlyCard(data, holidayOnly);
  } else if (boxOnly) {
    applyTypeOnlyCard(data, 'Коробка-сюрприз');
    if (!data.age_group || data.age_group === 'Для любого возраста') {
      data.age_group = 'Для детей';
    }
  } else if (bouquetOnly) {
    applyTypeOnlyCard(data, bouquetShelf);
  } else if (figuresOnly) {
    applyTypeOnlyCard(data, 'Фигуры из шаров');
  } else if (photozoneOnly) {
    applyTypeOnlyCard(data, 'Фотозона');
  } else if (roseOnly && roseCategory) {
    applyTypeOnlyCard(data, roseCategory);
  } else if ((scene || '') === 'bauble') {
    const bannedBauble = ['Коробка-сюрприз', 'Напольные композиции', 'Фотозона', 'Фигуры из шаров', 'Букет из шаров', 'Шар-сюрприз'];
    if (!data.category || bannedBauble.includes(data.category)) data.category = 'Новый год';
  } else {
    applyDischargeCategoryPriority(data, rawComposition);
  }
  // Отдельное чтение цифр важнее того, что карточка угадала сама
  if (trustedDigits) data.foil_digits = trustedDigits;
  // Цифра на фото не перебивает коробку/букет/фигуру
  const foilDigits = takeFoilDigits(data);
  if (!boxOnly && !bouquetOnly && !figuresOnly) {
    applyFirstBirthdayFromFoilDigit(data, foilDigits);
    applyJubileeFromFoilDigits(data, foilDigits);
  }
  applyOccasionShelfCard(data);
  applyJubileeAgeFromPhoto(data, foilDigits);
  applyPhotozoneTypeTag(data, scene || 'floor', rawComposition);
  // Свободные поля occasion / target_audience в админке убраны
  data.occasion = '';
  data.target_audience = '';
  if (!data.age_group || data.age_group === 'Для любого возраста') {
    const autoAge = ageFromCategory(data.category);
    if (autoAge) data.age_group = autoAge;
  }
  const foilLock = !!(holidayOnly || boxOnly || bouquetOnly || figuresOnly || photozoneOnly);
  applyTrustedFoilReading(data, trustedDigits || foilDigits, { lockCategory: foilLock });
  applyKidsHeroChildDigit(data, trustedDigits || foilDigits, { lockCategory: foilLock });
  applyAgeFromFoilNumber(data, trustedDigits || foilDigits);
  applyFloorShelfTag(data, scene || 'floor', floorAdvance);
  // Убрать случайно оставшиеся скобки-подсказки из состава
  if (Array.isArray(data.composition)) {
    data.composition = data.composition
      .map((line) => parseCompositionHolidayMeta(line).cleanText)
      .filter(Boolean);
  }
  lockOperatorCharacter(data, operatorCharacter);
  return json({ ok: true, data });
}

function looksLikeDischargeText(...parts) {
  const t = normalizeHolidayKey(parts.filter(Boolean).join(' '));
  if (!t) return false;
  if (/на выписку|выписк|из роддома|роддом|новорожден|новорожд|добро пожаловать домой|welcome home/.test(t)) {
    return true;
  }
  // Метрики рождения: вес + рост и/или дата+время рядом с гр/см
  const hasWeight = /\d{3,4}\s*(г|гр|грамм)/.test(t) || /\bвес\b/.test(t);
  const hasHeight = /\d{2}\s*(см|сантиметр)/.test(t) || /\bрост\b/.test(t);
  const hasBirthDate = /\d{1,2}[./]\d{1,2}[./]\d{2,4}/.test(t);
  const hasFootprints = /след(ы|ов)?\s*(ножек|малыша)|отпечатк\w*\s*ножек|footprint/.test(t);
  if ((hasWeight && hasHeight) || (hasBirthDate && (hasWeight || hasHeight)) || hasFootprints) {
    return true;
  }
  return false;
}

function applyDischargeCategoryPriority(data, rawComposition = '') {
  const blob = [
    rawComposition,
    data.title,
    data.short_description,
    data.full_description,
    data.occasion,
    data.seo_description,
    ...(Array.isArray(data.composition) ? data.composition : [])
  ].join(' ');
  if (!looksLikeDischargeText(blob)) return data;

  const prev = String(data.category || '').trim();
  data.category = 'На выписку';
  let tags = Array.isArray(data.tags) ? [...data.tags] : [];
  // Пол оставляем в тегах, если ИИ уже угадал
  if (prev === 'Для девочки' || prev === 'Для мальчика') {
    if (!tags.includes(prev)) tags.push(prev);
  }
  tags = tags.filter((t) => t !== 'На выписку');
  tags.unshift('На выписку');
  data.tags = [...new Set(tags)].slice(0, 5);
  if (!data.occasion || GENERIC_OCCASIONS.has(String(data.occasion).toLowerCase())) {
    data.occasion = 'На выписку';
  }
  if (!data.age_group || data.age_group === 'Для любого возраста') {
    data.age_group = 'Для малышей';
  }
  return data;
}

/**
 * Оборот «с X и Y» / «с X, Y и Z» остаётся одним пунктом: «баблс с перьями, купюрами и надписью».
 * Делим, если дальше начинается самостоятельный пункт («… и коробка», «…, 5 шаров»).
 */
function continuesWithPhrase(left, right, strict) {
  const l = String(left || '').toLowerCase().replace(/ё/g, 'е');
  const r = String(right || '').toLowerCase().replace(/ё/g, 'е');
  if (!/(?:^|\s)со?\s+\S/.test(l)) return false;
  if (/(?:^|\s)с\s+\S+\s+сторон/.test(l)) return false;
  // Строки с «цифра» и «фигура» дальше схлопываются в одно слово, поэтому их не склеиваем.
  const collapses = (s) => /цифр/.test(s) || (/фигур/.test(s) && !/из\s+шар/.test(s));
  if (collapses(l) || collapses(r)) return false;

  const words = r.split(/\s+/).map((w) => w.replace(/^[^a-zа-я0-9]+|[^a-zа-я0-9]+$/g, '')).filter(Boolean);
  if (!words.length) return false;
  if (words[0] === 'с' || words[0] === 'со') return !strict;

  const counted = /^\d/.test(words[0]);
  const start = counted ? 1 : 0;
  const nominative = /^(?:хром|дом|гном|альбом|объем|шлем|крем|герой|слой|змей|хоккей|юбилей|музей|клей|дисплей|ручей|воробей|соловей)$/;
  const indeclinable = /^(?:конфетти|фото|лого|видео|эмодзи|какао|манго|киви|рафф?аэлло|киндер|мини|макси|тассел)$/;
  // «большой шар» — отдельный пункт, «большой звездой» — продолжение: решает следующее слово.
  const adjOy = /^(?:(?:не)?больш|золот|голуб|друг|втор|шест|седьм|восьм|прост|дорог|молод|крут|цветн|резн|смешн|жив|родн|прям|морск|двойн|именн|надувн|подвесн|расписн|ручн|стальн|светов|озорн|пуст|боков|шаров)ой$/;
  const instrumental = /(?:[ое]м|[ое]й|[ое]ю|ью|[аяыиь]ми)$/;

  for (let i = start; i < words.length && i < 4; i++) {
    const w = words[i];
    if (/^(?:с|со|из|в|во|на|для|без|под|над|от|по|к)$/.test(w)) return i > start;
    if (nominative.test(w)) return false;
    if (indeclinable.test(w) || /^[a-z]/.test(w)) return !counted && !strict;
    if (adjOy.test(w) && i + 1 < words.length) continue;
    return instrumental.test(w);
  }
  return false;
}

function splitCompositionOnAnd(piece) {
  const out = [];
  for (const group of String(piece || '').split(/\s+\+\s+/)) {
    const bits = group.split(/\s+и\s+/i).map((s) => s.trim()).filter(Boolean);
    if (!bits.length) continue;
    let current = bits[0];
    for (const bit of bits.slice(1)) {
      if (continuesWithPhrase(current, bit)) {
        current += ' и ' + bit;
      } else {
        out.push(current);
        current = bit;
      }
    }
    out.push(current);
  }
  return out;
}

/** Части одной строки, разделённые запятыми → пункты состава. */
function splitCompositionList(pieces) {
  const out = [];
  const head = (s) => String(s || '').split(/\s+(?:и|\+)\s+/i)[0];
  // «конфетти» или «фото» после запятой держим, только если перечисление закрывается «и».
  const closesWithAnd = (left, from) => {
    for (let j = from; j < pieces.length; j++) {
      const bits = pieces[j].split(/\s+и\s+/i);
      if (!continuesWithPhrase(left, bits[0])) return false;
      if (bits.length > 1) return continuesWithPhrase(left, bits[1]);
    }
    return false;
  };
  pieces.forEach((piece, i) => {
    const prev = out[out.length - 1];
    const first = head(piece);
    const joined = !!prev && !/\sи\s/i.test(prev.split(/(?:^|\s)со?\s/i).pop())
      && (continuesWithPhrase(prev, first, true) || closesWithAnd(prev, i));
    if (joined) {
      out.pop();
      out.push(...splitCompositionOnAnd(prev + ', ' + piece));
    } else {
      out.push(...splitCompositionOnAnd(piece));
    }
  });
  return out;
}

/**
 * Состав только из текста оператора. Ответ ИИ по composition не используем.
 * «5 шаров и напольная композиция» → ["5 латексных шаров", "напольная композиция"].
 */
function formatCompositionFromRaw(rawComposition) {
  const raw = String(rawComposition || '').trim();
  if (!raw) return [];

  const stripBullet = (s) => String(s || '')
    .replace(/^[\s•\-\u2014\u2013\*]+/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const chunks = raw.split(/\n+|;\s*/).map(stripBullet).filter(Boolean);
  const parts = [];
  for (const chunk of chunks) {
    const byComma = chunk.split(/,\s*/).map(stripBullet).filter(Boolean);
    parts.push(...splitCompositionList(byComma).map(stripBullet).filter(Boolean));
  }

  return parts.map(formatOneCompositionItem).filter(Boolean);
}

function fixCompositionSpelling(value) {
  return String(value || '').replace(/бабалс/gi, (word) => {
    if (word === word.toUpperCase()) return 'БАБЛС';
    if (word[0] === word[0].toUpperCase()) return 'Баблс';
    return 'баблс';
  });
}

function fixCompositionLines(lines) {
  if (!Array.isArray(lines)) return lines;
  return lines.map((line) => fixCompositionSpelling(line));
}

function ruCountForm(n) {
  const abs = Math.abs(Number(n)) || 0;
  const n100 = abs % 100;
  const n10 = abs % 10;
  if (n100 >= 11 && n100 <= 14) return 'many';
  if (n10 === 1) return 'one';
  if (n10 >= 2 && n10 <= 4) return 'few';
  return 'many';
}

/** 1 латексный шар / 2 латексных шара / 5 латексных шаров */
function latexBalloonsPhrase(num) {
  const n = Number(num);
  const form = ruCountForm(n);
  if (form === 'one') return `${n} латексный шар`;
  if (form === 'few') return `${n} латексных шара`;
  return `${n} латексных шаров`;
}

function foilFigurePhrase(n, walking) {
  const form = ruCountForm(n);
  if (walking) {
    if (!n) return 'ходячая фигура';
    if (form === 'one') return `${n} ходячая фигура`;
    if (form === 'few') return `${n} ходячие фигуры`;
    return `${n} ходячих фигур`;
  }
  if (!n) return 'фигура';
  if (form === 'one') return `${n} фигура`;
  if (form === 'few') return `${n} фигуры`;
  return `${n} фигур`;
}

function formatOneCompositionItem(line) {
  let s = fixCompositionSpelling(String(line || '').trim());
  if (!s) return '';

  s = s.replace(/фольгированн[а-яё]*/gi, '').replace(/\s{2,}/g, ' ').trim();

  // «фигура из шаров» не схлопываем; «фигура Пикачу» / «2 фигуры бабочек» → без имени
  if (/фигур/i.test(s) && !/из\s+шаров/i.test(s)) {
    const countM = s.match(/^(\d+)\s+/);
    const n = countM ? Number(countM[1]) : 0;
    return foilFigurePhrase(n, /ходяч/i.test(s));
  }

  s = s.replace(
    /^(\d+)\s+латексн(?:ый|ых)\s+шар(?:а|ов|ы|в)?(?=\s|$)/i,
    (_, num) => latexBalloonsPhrase(num)
  );

  // «N шаров» без материала → «N латексных шара/шаров»
  if (!/латекс|фольг|хром|агат|кристалл/i.test(s)) {
    s = s.replace(
      /^(\d+)\s+шар(?:а|ов|ы|в)?(?=\s|$)/i,
      (_, num) => latexBalloonsPhrase(num)
    );
  }

  return s.replace(/\s{2,}/g, ' ').trim();
}

function sanitizeCompositionColors(lines, rawComposition) {
  const raw = String(rawComposition || '').toLowerCase();
  const colorRe = /жёлт\w*|желт\w*|син\w*|голуб\w*|роз\w*|красн\w*|зелён\w*|зелен\w*|фиолет\w*|оранж\w*|бел\w*|чёрн\w*|черн\w*|золот\w*|серебр\w*|хром\w*/gi;
  const rawHasColor = colorRe.test(raw);
  colorRe.lastIndex = 0;
  if (rawHasColor) return lines;

  return lines.map((line) => {
    let s = String(line || '');
    // «5 жёлтых шаров» → «5 латексных шаров»; «2 жёлтых шара» → «2 латексных шара»
    s = s.replace(
      /(\d+)\s+(?:жёлт\w*|желт\w*|син\w*|голуб\w*|роз\w*|красн\w*|зелён\w*|зелен\w*|фиолет\w*|оранж\w*|бел\w*|чёрн\w*|черн\w*|золот\w*|серебр\w*)\s+шар(?:а|ов|ы)?/gi,
      (_, num) => latexBalloonsPhrase(num)
    );
    // «жёлтых шаров» без числа → «латексных шаров»
    s = s.replace(
      /(?:жёлт\w*|желт\w*|син\w*|голуб\w*|роз\w*|красн\w*|зелён\w*|зелен\w*|фиолет\w*|оранж\w*)\s+шаров/gi,
      'латексных шаров'
    );
    return s.replace(/\s{2,}/g, ' ').trim();
  }).filter(Boolean);
}

/** «индивидуальная надпись» → «надпись». «стеклянный баблс» не трогаем. */
function sanitizeCompositionWording(lines) {
  return (lines || []).map((line) => fixCompositionSpelling(String(line || ''))
    .replace(/индивидуальн[а-яё]*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;])/g, '$1')
    .trim()
  ).filter(Boolean);
}

/** Шляпная, Raffaello и прочие нестандартные коробки в состав не схлопываем. */
function isGenericSurpriseBoxLine(s) {
  const raw = String(s || '').trim();
  if (!/коробк/i.test(raw)) return false;
  const t = raw.toLowerCase().replace(/ё/g, 'е');
  if (/шляпн|raffaello|раффаэлл|киндер|конфет/.test(t)) return false;
  const rest = t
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

/** «коробка» → размер и декор. «с надписью» → плюс индивидуальная надпись. */
function surpriseBoxCompositionLine(s) {
  const sizeM = String(s || '').match(/(\d+)\s*[xх×]\s*(\d+)\s*[xх×]\s*(\d+)/i);
  const size = sizeM ? `${sizeM[1]}x${sizeM[2]}x${sizeM[3]}` : '70x70x70';
  const countM = String(s || '').match(/^(\d+)\s+/);
  const count = countM ? `${countM[1]} ` : '';
  if (/надпис/i.test(s)) {
    return `${count}коробка ${size} с индивидуальной надписью и декором`;
  }
  return `${count}коробка ${size} с декором`;
}

function sanitizeCompositionBoxes(lines) {
  return (lines || []).map((line) => {
    const s = String(line || '').trim();
    if (!isGenericSurpriseBoxLine(s)) return s;
    return surpriseBoxCompositionLine(s);
  }).filter(Boolean);
}

function digitCountFromText(text) {
  const t = String(text || '').toLowerCase().replace(/ё/g, 'е');
  if (!t) return 0;
  if (/(?:^|[^\d])2\s*(?:(?!фигур)[а-яa-z-]*\s*){0,3}цифр/.test(t)
    || /(?:^|[^а-яa-z0-9])две\s*(?:(?!фигур)[а-яa-z-]*\s*){0,2}цифр/.test(t)) {
    return 2;
  }
  if (/(?:^|[^\d])1\s*(?:[а-яa-z-]*\s*){0,3}цифр/.test(t)
    || /(?:^|[^а-яa-z0-9])одн[аоуы]\s*(?:[а-яa-z-]*\s*){0,2}цифр/.test(t)
    || /(?:^|[^а-яa-z0-9])цифр/.test(t)
    || /фольг\w*\s*цифр/.test(t)) {
    return 1;
  }
  return 0;
}

function sanitizeCompositionDigitLines(lines, rawComposition, forcedCount) {
  const raw = String(rawComposition || '').toLowerCase().replace(/ё/g, 'е');
  const userMentionedDigit = /цифр/.test(raw);
  // Цифра с фото / из скобок «(цифра)» — только для галочки клиенту, в состав не подмешиваем.
  const fromText = digitCountFromText(raw);
  const n = fromText || (userMentionedDigit && (forcedCount === 1 || forcedCount === 2) ? forcedCount : 0);
  const userAskedTwo = n === 2 || (userMentionedDigit && forcedCount === 2);
  return (lines || []).map((line) => String(line || '').trim()).filter(Boolean).flatMap((line) => {
    const t = line.toLowerCase().replace(/ё/g, 'е');
    if (!/цифр/.test(t)) return [line];
    if (!userMentionedDigit) return [];
    if (userAskedTwo) return ['2 цифры'];
    return ['цифра'];
  });
}

/** Названия не должны цепляться к цифре на фото — клиент меняет 0–9. */
function titleLocksToDigit(title) {
  const t = String(title || '').toLowerCase().replace(/ё/g, 'е');
  if (!t) return false;
  if (/\d/.test(t)) return true;
  if (/(^|[^а-я])(ноль|один|одна|два|две|три|четыре|пять|шесть|семь|восемь|девять)([^а-я]|$)/.test(t)) return true;
  // шестилетка, модный шестой, стильная шестерка, пятерка… (\w не ловит кириллицу)
  if (/(нулев|перв|втор|трет|четверт|пят|шест|седьм|восьм|девят)[а-я]*?(летк|ерк|ый|ая|ое|ой|ому|ого)/.test(t)) return true;
  if (/годик/.test(t) || /на\s+\d+\s*лет/.test(t)) return true;
  return false;
}

function normalizeTitleKey(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeExistingTitlesList(list) {
  const raw = Array.isArray(list) ? list : [];
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    const t = String(item || '').trim();
    if (!t) continue;
    const key = normalizeTitleKey(t);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

/** Точное совпадение или «почти то же» (общие слова / одно содержит другое). */
function titlesTooSimilar(a, b) {
  const na = normalizeTitleKey(a);
  const nb = normalizeTitleKey(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const shorter = na.length <= nb.length ? na : nb;
  const longer = na.length <= nb.length ? nb : na;
  if (shorter.length >= 6 && longer.includes(shorter) && shorter.length / longer.length >= 0.55) {
    return true;
  }

  const wa = na.split(' ').filter((w) => w.length > 1);
  const wb = nb.split(' ').filter((w) => w.length > 1);
  if (!wa.length || !wb.length) return false;
  if (wa.length === 1 && wb.length === 1) return wa[0] === wb[0];

  const setB = new Set(wb);
  let inter = 0;
  for (const w of wa) if (setB.has(w)) inter++;
  const union = wa.length + wb.length - inter;
  if (union > 0 && inter / union >= 0.75 && inter >= 2) return true;
  // Одинаковый набор слов в другом порядке
  if (wa.length === wb.length && inter === wa.length) return true;
  return false;
}

function titleCollidesWithTaken(title, takenTitles) {
  const t = String(title || '').trim();
  if (!t) return false;
  return (takenTitles || []).some((ex) => titlesTooSimilar(t, ex));
}

function sanitizeTitleAgainstDigitLock(data) {
  const charHint = String(data.character || data.series_name || '').trim();
  const fallback = charHint
    ? (charHint.length <= 24 ? charHint : charHint.slice(0, 24))
    : 'Яркий праздник';

  let pool = [data.title, ...(Array.isArray(data.title_alts) ? data.title_alts : [])]
    .map((t) => String(t || '').trim())
    .filter(Boolean);
  pool = [...new Set(pool)];

  const good = pool.filter((t) => !titleLocksToDigit(t));
  if (good.length) {
    data.title = good[0];
    data.title_alts = good.slice(1, 3);
    return;
  }
  // Все варианты привязаны к цифре — сбрасываем крючок без числа
  data.title = fallback;
  data.title_alts = [];
}

/** Убрать title/alts, которые уже есть или похожи на каталог. */
function sanitizeTitleAgainstExisting(data, takenTitles = []) {
  if (!takenTitles.length) return;

  const charHint = String(data.character || data.series_name || '').trim();
  const fallbacks = [
    charHint,
    charHint ? `${charHint} стиль` : '',
    'Яркий акцент',
    'Праздничный вайб',
    'Цветной момент'
  ].map((t) => String(t || '').trim()).filter(Boolean);

  let pool = [data.title, ...(Array.isArray(data.title_alts) ? data.title_alts : [])]
    .map((t) => String(t || '').trim())
    .filter(Boolean);
  pool = [...new Set(pool)];

  const free = pool.filter((t) => !titleCollidesWithTaken(t, takenTitles));
  if (free.length) {
    data.title = free[0];
    data.title_alts = free.slice(1, 3).filter((t) => !titlesTooSimilar(t, data.title));
    return;
  }

  const rescue = fallbacks.find((t) => !titleCollidesWithTaken(t, takenTitles) && !titleLocksToDigit(t));
  data.title = rescue || '';
  data.title_alts = [];
  if (!data.title) data.ask_title = true;
}

function sanitizeCardMetadata(data, scene = 'floor', price = 0, rawComposition = '', takenTitles = [], digitCount = 0) {
  const stripEmoji = (s) => String(s || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const fields = [
    'title', 'short_description', 'full_description',
    'seo_title', 'seo_description', 'character', 'slug',
    'age_group', 'occasion', 'target_audience', 'series_name', 'budget'
  ];
  for (const key of fields) {
    if (data[key] != null) data[key] = stripEmoji(data[key]);
  }

  let alts = Array.isArray(data.title_alts) ? data.title_alts : [];
  if (!alts.length && data.title_alt) alts = [data.title_alt];
  data.title_alts = alts.map(stripEmoji).filter(Boolean)
    .filter((t) => t.toLowerCase() !== String(data.title || '').toLowerCase())
    .slice(0, 2);

  sanitizeTitleAgainstDigitLock(data);
  sanitizeTitleAgainstExisting(data, takenTitles);

  const normAlts = (list, primary) => {
    const main = String(primary || '').trim().toLowerCase();
    return (Array.isArray(list) ? list : [])
      .map(stripEmoji)
      .filter(Boolean)
      .filter((t) => t.toLowerCase() !== main)
      .filter((t, i, arr) => arr.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i)
      .slice(0, 3);
  };
  data.character_alts = normAlts(data.character_alts, data.character);
  data.series_alts = normAlts(data.series_alts, data.series_name);

  const normConf = (v) => {
    const c = String(v || '').toLowerCase();
    return c === 'high' || c === 'medium' || c === 'low' ? c : '';
  };
  data.character_confidence = normConf(data.character_confidence)
    || (data.character_alts.length ? 'medium' : (data.character ? 'high' : ''));
  data.series_confidence = normConf(data.series_confidence)
    || (data.series_alts.length ? 'medium' : (data.series_name ? 'high' : ''));
  data.ask_character = data.character_confidence === 'medium' || data.character_confidence === 'low'
    || data.series_confidence === 'medium' || data.series_confidence === 'low';

  // Состав — только текст оператора. Ответ ИИ по composition отбрасываем (не дописываем с фото).
  data.composition = formatCompositionFromRaw(rawComposition).map(stripEmoji).filter(Boolean);

  delete data.article;
  delete data.price;
  delete data.client_options;

  const tagSet = new Set(CARD_TAGS);
  let tags = Array.isArray(data.tags) ? data.tags.map(stripEmoji).filter((t) => tagSet.has(t)) : [];

  let category = stripEmoji(data.category);
  if (TYPE_TAGS.includes(category)) {
    if (!tags.includes(category)) tags.unshift(category);
    category = '';
  }
  if (!AUDIENCE_CATEGORIES.includes(category)) {
    const fromAudience = stripEmoji(data.target_audience);
    const hit = AUDIENCE_CATEGORIES.find((a) =>
      a === fromAudience || tags.includes(a) || (fromAudience && fromAudience.includes(a.replace(/^Для /, '')))
    );
    category = hit || AUDIENCE_CATEGORIES.find((a) => tags.includes(a)) || '';
  }
  data.category = category;

  const typeHint = sceneTypeHint(scene);
  // «Фигуры из шаров» — только со сцены balloon_figures (не навязывать с floor/wall)
  if (typeHint && !tags.includes(typeHint)) {
    if (typeHint !== 'Фигуры из шаров' || scene === 'balloon_figures') {
      tags.push(typeHint);
    }
  }
  // Фольга на стене / букет / поштучно — тег скруток запрещён
  if (['wall_only', 'unit_balloon', 'handheld_bouquet', 'ceiling', 'table'].includes(scene)) {
    tags = tags.filter((t) => t !== 'Фигуры из шаров');
  }
  // Стена / поштучно / потолок / столик — не полка «Напольные композиции»
  if (['wall_only', 'unit_balloon', 'ceiling', 'table'].includes(scene)) {
    tags = tags.filter((t) => t !== 'Напольные композиции');
  }
  if (scene === 'table') {
    tags = tags.filter((t) => t !== 'Букет из шаров' && t !== 'Фотозона' && t !== 'Коробка-сюрприз');
    if (['Напольные композиции', 'Фотозона', 'Фигуры из шаров', 'Букет из шаров', 'Коробка-сюрприз'].includes(data.category)) {
      data.category = '';
    }
  }
  if (scene === 'ceiling') {
    tags = tags.filter((t) => t !== 'Фотозона');
    if (data.category === 'Фотозона' || data.category === 'Напольные композиции' || data.category === 'Фигуры из шаров') {
      data.category = '';
    }
  }
  if (scene === 'bauble') {
    const banned = ['Коробка-сюрприз', 'Шар-сюрприз', 'Напольные композиции', 'Фотозона', 'Фигуры из шаров', 'Букет из шаров'];
    tags = tags.filter((t) => !banned.includes(t));
    if (!data.category || banned.includes(data.category)) data.category = 'Новый год';
    if (!tags.includes('Новый год')) tags.push('Новый год');
  }
  // Отложенные разделы (пока без карточек)
  tags = tags.filter((t) => !DEFERRED_TYPE_TAGS.includes(t));
  if (DEFERRED_TYPE_TAGS.includes(category)) {
    category = AUDIENCE_CATEGORIES.find((a) => tags.includes(a)) || '';
  }
  if (category && !tags.includes(category)) tags.unshift(category);
  data.category = category;
  data.tags = [...new Set(tags)].slice(0, 5);

  // Состав: убрать цвет шаров, если в сыром тексте цвета не было
  if (Array.isArray(data.composition) && rawComposition) {
    data.composition = sanitizeCompositionColors(data.composition, rawComposition);
  }
  if (Array.isArray(data.composition)) {
    data.composition = sanitizeCompositionWording(data.composition);
    data.composition = sanitizeCompositionBoxes(data.composition);
    data.composition = sanitizeCompositionDigitLines(data.composition, rawComposition, digitCount);
  }

  const occ = String(data.occasion || '').toLowerCase();
  if (!data.occasion || GENERIC_OCCASIONS.has(occ)) {
    data.occasion = '';
  }
  // Если повод пуст, а category — узкий повод из списка, подставь category
  const occasionFromCategory = [
    'На выписку', 'Крещение', 'Гендер-пати', 'Юбилей', '1 годик', 'Свадьба и девичник',
    'Выпускной', 'Новый год', '14 февраля', '23 февраля', '8 марта', '1 сентября', 'День учителя'
  ];
  if (!data.occasion && occasionFromCategory.includes(data.category)) {
    data.occasion = data.category;
  }

  if (!data.budget || !BUDGET_OPTIONS.includes(data.budget)) {
    data.budget = budgetFromPrice(price);
  }

  const ages = ['Для малышей', 'Для детей', 'Для подростков', 'Для взрослых', 'Для любого возраста'];
  if (data.age_group && !ages.includes(data.age_group)) {
    const low = data.age_group.toLowerCase();
    if (/малыш|0-3|ясел/.test(low)) data.age_group = 'Для малышей';
    else if (/подрост/.test(low)) data.age_group = 'Для подростков';
    else if (/взросл/.test(low)) data.age_group = 'Для взрослых';
    else if (/дет/.test(low)) data.age_group = 'Для детей';
    else data.age_group = '';
  }
  // Дозаполнение возраста по category, если ИИ оставил пусто / «любой»
  if (!data.age_group || data.age_group === 'Для любого возраста') {
    const autoAge = ageFromCategory(data.category);
    if (autoAge) data.age_group = autoAge;
    else {
      const tagBlob = (Array.isArray(data.tags) ? data.tags : []).join(' ');
      if (/Для девочки|Для мальчика|Универсальные|Коробка-сюрприз|Фотозона/.test(tagBlob)) {
        data.age_group = 'Для детей';
      }
    }
  }

  applyDischargeCategoryPriority(data, rawComposition);
  // Пустая category → «Универсальные» (не оставляем карточку без полки)
  if (!data.category) {
    const fromTags = (data.tags || []).find((t) => AUDIENCE_CATEGORIES.includes(t));
    data.category = fromTags || 'Универсальные';
  }
  if (data.category === 'Универсальные' && Array.isArray(data.tags)) {
    if (!data.tags.includes('Универсальные')) data.tags.unshift('Универсальные');
    data.tags = [...new Set(data.tags)].slice(0, 5);
  }

  return data;
}


// ─── AI: Suggest Category ────────────────────────────────

async function handleSuggestCategory(request, env) {
  const { description, title } = await request.json();

  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'claude-sonnet-5',
    messages: [
      {
        role: 'system',
        content: `Определи категорию и теги для карточки товара магазина шаров.
Верни ТОЛЬКО JSON: { "category": "...", "tags": ["..."] }
Категории: Для девочки, Для мальчика, Универсальные, Для неё, Для мамы, Для него, Геймерам, Юбилей, 1 годик, Крещение, Гендер-пати, На выписку, Свадьба и девичник, Выпускной, Новый год, 14 февраля, 23 февраля, 8 марта, 1 сентября, День учителя, Фигуры из шаров, Напольные композиции, Букет из шаров, Цветы из шаров, Букет с мишками, Букет с бабочками, Букет из мыльных роз, Коробка-сюрприз, Фотозона, Арка из шаров, Шары поштучно.
Приоритет: выписка/метрики рождения/«добро пожаловать домой» → category «На выписку» (пол — в tags). Нейтральное детское без явного пола → «Универсальные». Не используй «Шар-сюрприз».`
      },
      { role: 'user', content: `Название: ${title}\nОписание: ${description}` }
    ],
    temperature: 0.2
  }, env);

  // Проверяем ошибки от NordRouter API
  if (aiResp.error) {
    console.error('NordRouter API error:', aiResp.error);
    return json({ ok: false, error: 'NordRouter API ошибка: ' + (aiResp.error.message || JSON.stringify(aiResp.error)) });
  }

  const text = aiResp.choices?.[0]?.message?.content || '';
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const result = JSON.parse(cleaned);
    return json({ ok: true, ...result });
  } catch {
    return json({ ok: false, error: 'AI error' });
  }
}

// ─── Studio Pro: Process (NEW FLOW - Remove BG + Canvas) ───────────────────

async function handleStudioProcess(request, env) {
  const { image_url, scene, prompt: userPrompt } = await request.json();
  
  // Validation: accept both data:image/... and https:// URLs
  if (!image_url) {
    return json({ ok: false, error: 'Missing image_url parameter' }, 400);
  }
  
  const isDataUrl = image_url.startsWith('data:image/');
  const isHttpsUrl = image_url.startsWith('https://');
  
  if (!isDataUrl && !isHttpsUrl) {
    return json({ 
      ok: false, 
      error: 'Invalid image format. Expected data:image/... or https:// URL' 
    }, 400);
  }
  
  console.log('[Studio Pro NEW] ====== NEW REMOVE BG FLOW ======');
  console.log('[Studio Pro NEW] Input image type:', isDataUrl ? 'data-url' : 'cloudinary-url');
  console.log('[Studio Pro NEW] Input image URL:', isHttpsUrl ? image_url : `${image_url.substring(0, 50)}...`);
  console.log('[Studio Pro NEW] Scene:', scene);
  
  // NEW FLOW: Remove background only, no AI editing
  console.log('[Studio Pro NEW] Sending Remove BG request');
  console.log('[Studio Pro NEW] Model: image/recraft-remove-bg');
  
  const generateResp = await nordRequest('/media/generate', 'POST', {
    model: 'image/recraft-remove-bg',
    input: {
      image: image_url
    }
  }, env, 30000);

  console.log('[Studio Pro NEW] Remove BG job started', {
    job_id: generateResp.id,
    model: generateResp.model
  });

  if (generateResp.error) {
    return json({ 
      ok: false, 
      error: 'Ошибка Remove BG: ' + (generateResp.error.message || JSON.stringify(generateResp.error))
    }, 500);
  }

  if (!generateResp.id) {
    return json({ 
      ok: false, 
      error: 'NordRouter не вернул job_id: ' + JSON.stringify(generateResp)
    }, 500);
  }
  
  console.log('[Studio Pro NEW] ? Remove BG job created:', generateResp.id);
  console.log('[Studio Pro NEW] ? Returning job_id to frontend:', generateResp.id);
  
  return json({ 
    ok: true, 
    job_id: generateResp.id, 
    status: 'processing',
    scene: scene
  });
}

// ─── Studio Pro: Rephotograph (Manus-style: original + room reference → Master) ───────

function isWallOnlyScene(scene) {
  return ['wall_only', 'unit_balloon'].includes(scene);
}

/** Ходячая фольга в «поштучно»: каталог тот же, кадр как у напольной — фигура стоит на полу. */
function isWalkerOnFloor(scene, opts) {
  return scene === 'unit_balloon' && opts?.unit_type === 'walker';
}

/** Парящий шар: леска, мелкие шарики и грузик на полу — кадр с полом, не «только стена». */
function isFloatOnFloor(scene, opts) {
  return scene === 'unit_balloon' && opts?.unit_type === 'float';
}

function isUnitOnFloor(scene, opts) {
  return isWalkerOnFloor(scene, opts) || isFloatOnFloor(scene, opts);
}

function baublePoseOf(opts) {
  return opts?.bauble_pose === 'box' || opts?.bauble_pose === 'scatter' ? opts.bauble_pose : 'tree';
}

/** Сердце у рамы зеркала — один товар. Считать по грузикам на полу, не по стеклу. */
const mirrorHeartLock = `HEART AGAINST A MIRROR FRAME — still ONE heart:
- A foil heart standing against or overlapping a vanity/mirror frame is ONE product, even when the glass or the white bulb frame makes a second heart seem to sit behind it
- Count hearts by weights and ribbon bundles on the REAL floor in front of the mirror, not by shapes in the glass or along the frame
- One red weight on the real floor → output EXACTLY ONE heart and ONE ribbon bundle. Do NOT split it into a pair while erasing the mirror`;

/** Замазка до генерации: плоские пятна на исходнике — не товар. */
function hidePaintMaskHint() {
  return 'HIDE-MASK: flat patched areas on the SOURCE photo are operator hide-masks (a mirror reflection or clutter painted over with nearby colors). They are NOT product and NOT a finished studio surface. Replace every such patch with the matching studio surface from the SECOND reference — wall above the baseboard, laminate below it. Do NOT copy a flat beige, white, or wood-colored blob onto the floor or the wall. A pale table-shaped patch under the balloons is leftover furniture: replace it with laminate.';
}

/** Напольная сцена: стол под шарами — мебель, композиция стоит на ламинате. */
function floorTableOffHint() {
  return `TABLE UNDER THE PRODUCT — FURNITURE, NOT A STAND:
- If the balloons sit on a table, stolik, white table, glass table, stool, or any furniture, DELETE the entire piece: tabletop, apron, legs, and any leftover pale platform
- A white or pale tabletop under the balloons is NOT a product base and NOT a gift box
- After removal the lowest existing balloons sit directly on the light laminate. Laminate planks must be visible in front of the balloons and beside them
- Do NOT keep a hexagonal, rectangular, or smeared pale patch under the composition. Do NOT leave a table leg
- A printed gift box that presents the balloons stays. Soft contact shadow only under the balloons on the laminate`;
}

function buildRephotographPrompt(scene, opts = {}) {
  const photozoneType = opts.photozone_type === 'easel' ? 'easel' : 'frame';
  if (scene === 'arch') {
    return `Improve this photo. Make it a brighter, cleaner, sharper catalog photo of the same balloon arch on the same storefront. Keep the place, the garland shape, and the balloon colors.

TEXT LOCK — do not distort any writing:
- Every letter on the shop sign, posters, banners, and balloon prints stays EXACTLY as in the source
- Do NOT rewrite, translate, invent, blur, or restyle words
- If a word is unclear, copy the original glyphs; do not guess a new word

Do not add or remove balloons. Square 1:1. Real photograph, not plastic CGI.

OUTPUT: one improved photo of the same arch. All text identical to the source.`;
  }
  const lock = `LOCKED — count ONLY the real product. This overrides “do not remove balloons”:
- MIRROR FIRST: a mirror, vanity, or glass edge is ROOM. Everything on the glass side is a reflection, NOT a balloon, even if it looks like a different foil digit (a side-view 6 looks like 1 — output the one real digit, NEVER 16) and even if the reflection shows its own floor, crown, and flower base. Count foil whose ribbon and weight sit on the real floor IN FRONT of the glass. Drop the reflection. Do not give it a crown or a second flower base
- LATEX IN THE GLASS IS NOT PART OF THE CLUSTER (common failure): a latex balloon inside the mirror — often a partial green, pink, or gold circle under the ivy, inside the frame, in the gap between the real cluster and a foil digit — is a reflection. Do NOT copy it into the studio and do NOT complete that partial circle into a full balloon beside the digit. If the only balloon in that gap sits on the glass, the gap becomes empty studio wall. A shiny tile floor that mirrors the bouquet is not extra balloons — do not lift those shapes into the cluster
- ROOM PROPS are not product: a potted plant, ivy on the mirror frame, and flowers standing NEXT TO the mirror. Erase them in place. Do NOT move the pot or greenery onto the studio wall. A flower twisted INTO the balloon base stays
- Then preserve without any change: exact REAL balloon count, shapes, sizes, colors, positions, overlaps, clustering density
- ALL decorative text that is PART OF THE PRODUCT PRINT on balloons (character art, foil prints, custom names/numbers meant to stay on the item) — copy exactly, never retype or autocorrect
- characters, foil figures, chrome/metallic surfaces, ribbons, knots, product stickers that belong to the item
- do NOT add, remove, redraw, densify, beautify, or “improve” any REAL product element (except the ALLOWED EXCEPTION below). Removing a reflection, mirror, houseplant, or pot is required
- do NOT invent extra small filler balloons between larger ones; keep the original sparsity/density of every column and cluster
- when uncertain whether a shape is a mirror reflection, DROP it. Do not keep both

GENDER / AUDIENCE PALETTE LOCK (critical — common failure):
- Keep the product's gender coding and color family EXACTLY as in the source
- Pink / lilac / rose / “для девочки” sets stay in that family — NEVER recolor toward blue/teal/navy “boy” tones
- Blue / teal / navy / green / “для мальчика” sets stay in that family — NEVER recolor toward pink/lilac/rose “girl” tones
- Character sets (Minions yellow-gold, Marvel, etc.) keep their franchise colors — do not “soften” into a different audience palette
- Recipient names and greetings on the box/balloons stay EXACTLY as printed — do not invent a different name or switch implied gender
- FORBIDDEN: flipping masculine↔feminine palette, “beautifying” by swapping audience colors, inventing a different birthday recipient`;

  const logoClean = `ALLOWED EXCEPTION — REMOVE supplier / marketplace packaging overlays and watermarks (critical for catalog photos, especially «шары поштучно» / unit balloons from Sima-land and similar):
REMOVE completely (inpaint as if never there):
- Corner and floating badges/boxes: brand logos (MARVEL, Disney, etc. as separate rectangular stickers on the photo), size labels («12" / 30 CM», «18"», diameter), usage labels («ДЛЯ ГЕЛИЯ И ВОЗДУХА», «для гелия», «воздух», helium/air icons)
- Marketplace / shop watermarks and URLs anywhere on the image: sima-land.ru, wildberries, ozon, sharomem.ru, sharomen.ru, Instagram/VK handles, translucent stamps, shop names, banners
- Small © copyright stamps and supplier URL text overlaid on or near balloons that are NOT part of the balloon's own printed design
- Any colored pill/rectangle with white text glued onto the catalog photo (packaging chrome), not printed into the latex/foil artwork
- Circular / round hang tags and brand discs on ribbons or wrap (shop logos like «МАИК», heart+name discs, cardboard circle tags, plastic logo badges dangling from the bouquet)
Erase each hang-tag IN PLACE (inpaint the ribbon or balloon that was already under it). NEVER relocate, reattach, or carry a tag onto another balloon, another ribbon, or a new spot in the frame. A moved tag is a failure.
Inpaint the wall / balloon / ribbon surface underneath cleanly — no blur blotches, no leftover letters or half a circle.
KEEP: Spider-Man / character art printed ON the balloon latex or foil; decorative words that are clearly part of that print (e.g. «HERO» baked into the balloon design); bubble lettering and custom personalization on the product itself; foil heart texts that are printed ON the balloon face.`;

  const peopleClean = `ALLOWED EXCEPTION — REMOVE REAL PEOPLE (critical for catalog):
REMOVE completely (inpaint as if they were never in the photo):
- Every real human: woman, man, child, model posing with balloons, photographer, bystander
- Face, hair, torso, legs, full body, silhouette, shadow of a person on wall/floor
- Clothes that belong to a person (dress, jeans, shoes) — not balloon wrap
KEEP the balloon product; fill the hole with studio wall / laminate / more of the same balloons already in the set.
Do NOT confuse: foil/latex balloon sculptures, printed cartoon characters ON balloons, and balloon “фигуры из шаров” are PRODUCT — keep them. Only living photographed people go.
FORBIDDEN leftover: ghost face, floating hair, half a dress, a person cropped at the edge.`;

  const forbidden = `FORBIDDEN: people / models / faces / full human bodies in the catalog photo, sticker/cutout appearance, white or dark halo, invented text, changed colors, gender/audience palette flip (pink↔blue, boy↔girl tones), plastic CGI look, furniture, mirrors, vanity light frames, window, curtains from the original room, melting ribbons, harsh cast shadows, yellow/orange color cast, duplicate objects, collage, copying mirror reflections as extra balloons, dark moody look, evening lighting, underexposure, extra balloons, denser balloon columns than the original, new mini filler balloons, new foreground balloon clusters, inventing extra foil hearts/figures, objects not present in the original, store watermarks, supplier packaging badges, size/helium labels, marketplace URL overlays (sima-land.ru etc.), leftover half-erased text, circular shop hang-tags on ribbons`;

  const light = `LIGHTING: soft even professional studio product photography. Remove harsh window backlight. Match exposure and white balance to the studio room. Real photograph, not CGI render.`;

  const brightLight = `LIGHTING — NATURAL CATALOG DAYLIGHT (critical):
- Well-lit professional catalog photo — clear and clean, NOT dark, NOT evening, NOT underexposed
- Soft daylight / softbox look — NATURAL brightness, not overexposed high-key wash
- Do NOT blow out whites: white balloons, white signs, pale wall stay detailed (no clipped highlights)
- Neutral white balance; wall reads as warm light beige-grey (like the reference), not blown pure white
- Soft diffuse light; gentle contact shadows OK — no dramatic cinematic grade, no muddy underexposure`;

  const brightFloor = `FLOOR LUMINANCE — CRITICAL (catalog floors go too dark OR too washed):
- Laminate MUST match the SECOND reference floor — LIGHT pale oak / light grey-beige planks
- Floor brightness ≈ reference (not darker charcoal, not glowing white wash)
- FORBIDDEN: dark brown, walnut, charcoal, muddy grey, cool slate laminate
- Soft contact shadow only under product contact points — no large dark wash across the floor
- Do NOT copy dark floor tones from the source photo; replace with the reference laminate`;

  const nearWall = `PLACEMENT — CLOSE TO THE WALL (move as a RIGID photo — do not rebuild):
- Translate the WHOLE original product closer to the white baseboard as one locked unit (same internal layout)
- Only a SHORT strip of laminate between product base and baseboard (about 1–3 plank widths)
- Change ONLY room, lighting, and distance to wall — NEVER redraw balloons while moving
- FORBIDDEN while placing: adding balloons, densifying garlands/columns, inventing mini fillers, reshaping clusters, “beautifying” the arrangement
- Soft contact shadow under the original base only; tiny soft wall-contact shadow OK
- Camera still shows full product; do not crop tops`;

  /** Зеркало: отражение ≠ товар. Не оставлять «фантомные» шары из стекла. */
  const mirrorHazard = `MIRROR / VANITY BEHIND THE PRODUCT — CRITICAL (common failure mode):
- Full-length mirrors, vanity mirrors with light bulbs, dressing tables, LED strip frames = ROOM BACKGROUND ONLY — REMOVE completely and replace with the VigSharm studio wall + laminate from the SECOND reference
- ONLY balloons that physically stand IN THE ROOM in front of the mirror are the real product (ribbons go down to weights on the real floor)
- Balloons that appear ONLY inside the mirror glass are REFLECTIONS — NOT product. Do NOT count them. Do NOT copy them into the studio scene
- Example: one red foil heart in front of the mirror + the same heart visible again in the reflection → output EXACTLY ONE heart (drop the reflection)
- Same for any foil figure / latex cluster: if a duplicate exists only as a reflection, discard the duplicate when removing the mirror
- FOIL DIGIT BESIDE A MIRROR — the reflection is NOT a second number (common failure: one rose-gold «6» becomes «16»):
  - A vertical mirror edge splits the frame. Everything on the GLASS side of that edge is a reflection, even when the reflected digit reads as a DIFFERENT number (a «6» seen from the side looks like «1» or «9») and even when the reflection shows its own floor, base, crown, and flower
  - Count ONLY foil whose ribbon and weight sit on the REAL floor in front of the glass, outside the mirror. One real «6» to the right of the frame → output EXACTLY that one «6». Drop the shape inside the glass
  - Do NOT complete the reflection: no second crown, no second flower base, no extra digit
- LATEX BESIDE THE DIGIT — a latex circle inside the glass (under ivy, inside the frame, tucked between the real cluster and the foil number) is NOT another balloon of the set. Drop it. Do not finish the partial circle into a full balloon in that gap. Glossy-floor reflections of balloons and ribbons are not product either
- Ivy on the mirror frame, a potted plant, and real or artificial flowers standing NEXT TO the mirror are ROOM, not product. Erase them in place. Do NOT carry the pot or the greenery into the studio beside the balloons. A flower that is twisted INTO the balloon base (part of the sculpture) stays
- Keep real product balloons pixel-faithful (shapes, colors, prints, ribbons, weights) — but count REAL items only, not mirror ghosts
- Do NOT “rebuild” or beautify the bouquet while removing the mirror — erase glass/frame/furniture, drop reflection-only balloons, inpaint studio wall behind the real product
${mirrorHeartLock}
- FORBIDDEN: inventing extra foil hearts/figures from the reflection; reading a reflected digit as a different number and keeping both; keeping two copies of an item that was one real + one reflection; splitting one heart that touches the frame into a pair; moving a houseplant or mirror ivy into the studio; changing Superman/chrome layout while clearing the mirror`;

  if (scene === 'handheld_bouquet') {
    const flowers = opts.bouquet_type === 'flowers';
    const flowerHand = flowers ? `
FLOWER BOUQUET — hold the STEMS from behind, never the blooms:
- The hand is BEHIND the green stems, just under the bow or wrap. Flower heads stay fully in front of the hand.
- Forearm enters from the RIGHT edge, roughly horizontal. Fingers wrap the stem bundle from behind; only a little of the fingers and the thumb show on the near side.
- Do NOT pinch, cover, or grab balloon petals, flower heads, or the bow loops.
- Do NOT put a fist under the center of the bouquet. Do NOT rise from the bottom.
` : '';
    return `Rephotograph this VigSharm balloon BOUQUET for a square catalog card — Manus style: bouquet held by a FEMALE HAND ONLY against the studio wall (no model, no face, no body).

TASK:
1. Replace the background with the SECOND reference image — VigSharm studio WALL ONLY (warm beige-grey plaster). NO floor, NO baseboard, NO laminate, NO furniture.
2. The PRODUCT is only the balloon bouquet: balloons, wrap, bow, and ribbons. DELETE every support and room prop from the source — easel, wooden tripod legs, crossbar, vase, glass, table, houseplant, mirror, vanity light bulbs, furniture, floor. Do NOT carry the stand or vase into the studio. The hand holds the bouquet itself.
3. The bouquet must be HELD by ONE realistic adult FEMALE hand (woman's hand only — never male, never child's) the way a person standing BESIDE the bouquet would hold a gift: hand enters from the ${flowers ? 'RIGHT' : 'LEFT or RIGHT'} at the wrap, fingers around the gathered stems under the bow. NOT a hand rising from the bottom. NOT a vertical stick grip. NOT a floating wrist with empty wall under it.
4. If the original shows a person (woman, girl, man, child) standing with the balloons: DELETE the entire person — face, hair, torso, legs, clothes. Keep ONLY a correct female HAND + short wrist at the bouquet base. Inpaint studio wall where the body was.
5. If a hand is already in the original: keep the grip idea but REPLACE with a correct female hand/wrist if the original looks male, CGI, crooked, or stretched. Fix lighting to match the studio.
6. If there is NO hand in the original, ADD one photoreal female hand holding the bouquet base — physically gripping the ribbons, same light as the product — NOT a sticker, NOT a separate cutout plate, NOT floating.
7. REMOVE any circular hang-tag / logo disc on the ribbons or wrap (shop brand tags). Replace with clean ribbons only.
${flowerHand}
FRAMING — ribbons fully inside, arm exits the side:
- Ribbon tails hang freely BELOW the hand and end in visible pointed tips. Leave about 8% empty wall under the lowest ribbon tip. Do not cut ribbons on the bottom edge.
- The hand and wrist are fully visible. The short forearm leaves through the LEFT or RIGHT edge, toward where the person would stand. It does NOT leave through the bottom and does NOT stop in mid-air above a wall band.
- If the bouquet is tall, SCALE IT DOWN so every ribbon tip stays inside. Do NOT zoom until the ribbons are cut off.

${lock}

${logoClean}

HAND — critical anatomy (allowed exception — only this may be added/replaced):
- ONE woman's hand only: feminine proportions, natural nails, soft skin — NEVER a man's hand
- Natural side hold: the person is cropped out, only the hand remains. Fingers wrap the gathered stems at the wrap, thumb on the near side. The bouquet hangs in the hand; ribbons fall past the fist.
- Forearm is SHORT and enters from the left or right side of the frame, roughly horizontal or a gentle diagonal, then the hand turns up to hold the stems. NEVER a vertical forearm rising from the bottom center. NEVER a long arm slashing in from a corner.
- Wrist and fingers stay fully inside. Only the forearm may leave the side edge.
- NEVER show a face, head, shoulders, torso, or full model posing next to the bouquet
- Correct perspective: hand size matches bouquet base
- No rubbery stretch, no liquid morphing, no extra-long forearm diagonally across the frame
- Match skin lighting to soft studio daylight on the balloons
- Do not cover balloon faces or printed foil text with fingers
- Optional plain sleeve at wrist OK; no logos on sleeve

${light}
Do NOT add artificial balloon shadows on the wall. Soft natural contact only where hand/ribbons need grounding.

FORBIDDEN: full person / model / face / body in frame, floor, baseboard, laminate, easel, wooden stand, tripod legs, vase, glass, table, houseplant, mirror, vanity lights, furniture, cropped ribbon tails, hand rising from the bottom, vertical stick grip, floating wrist with empty wall under it, sticker/cutout look, white halo, invented balloon text, changed balloon colors/counts, extra balloons, plastic CGI, collage of a pasted fist, dark moody grade, store watermarks, supplier logos, circular hang-tags, male hand, child's hand, stretched/elongated forearm, long diagonal arm from a corner, warped anatomy.

OUTPUT: one square 1:1 catalog photo — studio wall, bouquet held from the side by one female hand, forearm leaving the left or right edge, ribbon tails fully visible with wall under the tips, NO hand from the bottom, NO easel/vase/room props, NO person/face/body, no hang-tags, bright and sharp.`;
  }

  if (scene === 'ceiling') {
    return `Rephotograph this VigSharm HANGING balloon set for a square catalog card. The set hangs from above. Change ONLY the room and lighting — NEVER rebuild the balloons.

TASK:
1. Replace the original room (white wall, brick, drop-ceiling tiles, lamps, windows) with the VigSharm studio.
2. The SECOND reference is the ceiling studio: a narrow plain ceiling band at the top and warm light beige-grey plaster below. Copy that corner and that wall. The reference has no floor — do not add one.
3. Keep the ceiling band narrow, plain, and slightly lighter than the wall, with one clean horizontal corner.
4. NO floor, NO baseboard, NO laminate, NO furniture. The lower part of the frame is empty studio wall.
5. Keep the cluster hung at the TOP: the highest balloons touch or nearly touch the ceiling line. Ribbons may leave the top edge. Do NOT drop the set into the middle of the wall and do NOT stand it on a floor.
6. Do NOT copy the source ceiling grid, acoustic tiles, brick, or painted white wall.

${lock}

${logoClean}

${peopleClean}

FORBIDDEN: floor, baseboard, laminate, drop-ceiling tiles, ceiling grid, lamps, brick wall, standing the product on the floor, centering the cluster mid-wall, people, sticker/cutout look, extra balloons, changed prints or colors, plastic CGI.

OUTPUT: one square 1:1 catalog photo — the same hanging set under a plain studio ceiling line, beige-grey wall below, no floor.`;
  }

  if (scene === 'unit_balloon' && opts?.unit_type === 'led') {
    return `Rephotograph this LED balloon for a square catalog card. Keep the real balloon and the light inside it.

TASK:
1. Replace ONLY the room with the SECOND reference: a dark studio wall. Copy that dark tone. Do not brighten the wall into beige, grey daylight, or white.
2. KEEP THE LIGHT ON. White balloons stay softly lit from inside, brighter at the bottom by the LED. Colored balloons keep their own colored glow. Do not turn them into ordinary unlit latex. Do not relight them with daylight or a bright softbox. Do not make white balloons flat grey-white.
3. Keep balloon count, colors, shape, knot, and ribbon. Do not add balloons.
4. Remove doors, door frames, windows, people, packaging badges, size labels, and watermarks.
5. Square 1:1. Balloons stay large in the upper part of the frame. Keep the ribbons. Real photograph, not CGI.

FORBIDDEN: bright studio wall, daylight wash that kills the glow, unlit white latex, dark muddy recolor of the balloon itself, extra balloons, sticker cutout, people, text, doors.

OUTPUT: one square catalog photo of the same glowing balloons on the dark reference background.`;
  }

  if (isWallOnlyScene(scene) && !isUnitOnFloor(scene, opts)) {
    const unit = scene === 'unit_balloon';
    return `Rephotograph this VigSharm balloon product for a square catalog card — Manus style: one REAL photograph shot by a professional product photographer in a commercial catalog studio (NOT a cutout/sticker composite, NOT a phone snap in a dark room).

TASK:
1. Replace ONLY the room/background with the SECOND reference image — VigSharm studio WALL section (warm light beige-grey plaster).
2. NO floor, NO baseboard, NO laminate, NO furniture, NO LED strips from the original room.
3. Keep the product as one continuous photograph in the new room — remove cutout halo, white fringe, hard sticker edges.
4. Do NOT add a hand. Do NOT add balloons, bows, or ribbons that were not in the original. REMOVE every real person from the source (model, child, photographer) — product and studio wall only.
5. DELETE room props in place. A mirror reflection is not a second balloon (a side-view 6 is not a 1). A potted plant, ivy, and flowers beside the mirror are not product — erase them, do not move them onto the studio wall.
${unit ? `6. UNIT / «шары поштучно» SOURCE PHOTOS often come from marketplace catalogs (Sima-land etc.) with heavy packaging overlays — you MUST strip ALL of them (MARVEL/Disney badge boxes, «ДЛЯ ГЕЛИЯ И ВОЗДУХА», size «12" / 30 CM», sima-land.ru / © stamps) while keeping the balloon artwork itself.` : ''}

STUDIO LOOK (critical — fix dark muddy walls):
- Shoot like a pro e-commerce session: softboxes + large soft daylight, high-key bright catalog lighting
- Wall must read as LIGHT bright beige-grey — lift wall exposure to match (or brighter than) the reference plaster; NOT taupe, NOT grey-brown, NOT underexposed
- Even illumination across the whole wall; no vignette, no muddy patches, no dirty fill artifacts
- Neutral white balance; foil/chrome stay vivid; bubble balloons stay clear and bright
- Clean commercial finish — as if for a premium balloon shop lookbook

${lock}

${logoClean}

${peopleClean}

EXTRA LOCK for bubble / chrome / tulle sets:
- Exact count of balloons INSIDE any clear bubble balloon
- Exact lettering on bubble balloons — every character identical
- Black tulle bows, mesh ribbons, curls — keep separate strands, do not melt or smear
- Sphere edges stay round — never flatten or clip

Minimal soft edge integration only — no graphic drop shadow on the wall.

FORBIDDEN: people / models / faces, dark/muddy/taupe wall, underexposed background, floor, baseboard, laminate, sticker/cutout look, white/dark halo, invented text, changed balloon counts (including inside bubbles), melting tulle, plastic CGI, adding a hand, dark moody cinematic grade, store watermarks, supplier packaging badges, size/helium labels, marketplace URLs, leftover half-erased text, copying a mirror reflection as an extra balloon or digit, moving a houseplant, pot, or mirror ivy into the studio.

OUTPUT: one square 1:1 bright professional catalog photo — ${unit ? 'single balloon / small set' : 'full product'} large in frame on a LIGHT studio wall only${unit ? ', with zero packaging badges or marketplace watermarks' : ''}.`;
  }

  if (scene === 'photozone') {
    if (photozoneType === 'easel') {
      return `Edit the provided photozone on an EASEL (~1.8 m tall) with polystyrene circle for a square VigSharm catalog card. Change ONLY the room background, lighting, and distance to the wall.

${lock}

${logoClean}

${peopleClean}

PHOTOZONE PRODUCT LOCK (critical — do not rebuild the set):
- Keep the easel, round board, text on the board, giraffe/foil figures, and EVERY balloon column/cluster EXACTLY as in the source
- Same balloon count and density — no extra pink/white/gold mini balloons stuffed into the column
- Do NOT redesign, densify, or “upgrade” the garland while moving it nearer the wall
- FORBIDDEN: inventing a round metal hoop / circular arch frame if the source has an easel (or no frame)
- If the source has no easel, do NOT invent one — only rephotograph what is already there against the studio

Use the SECOND reference image as the real VigSharm photozone studio — full room: warm beige-grey wall, white baseboard, grey-beige laminate floor with horizontal planks. Match that reference background as closely as possible.

SCALE — easel photozone height ~1.8 meters:
- Tall floor installation on a wooden easel with a round board — NOT a small tabletop prop
- Product must fill approximately 78–90% of the frame HEIGHT — minimal empty wall above
- Keep full width visible; do NOT shrink into a tiny object in the center
- Preserve human-scale proportions: a person standing next to it would see ~180 cm height

${nearWall}

Only minimal soft contact shadows where objects genuinely touch the floor.

${brightLight}

${brightFloor}

${forbidden}

OUTPUT: one square 1:1 professional catalog photo, easel photozone (~1.8 m) unchanged product, near the wall, natural catalog light.`;
    }

    return `Edit the provided ROUND FRAME photozone (circular arch / hoop on a metal frame) for a square VigSharm catalog card. Change ONLY the room background, lighting, and distance to the wall.

${lock}

${logoClean}

${peopleClean}

PHOTOZONE PRODUCT LOCK (critical — do not rebuild the set):
- Keep the round frame and EVERY balloon on it EXACTLY as in the source — same count, colors, density, attachments
- Do NOT redesign, densify, or invent new balloon clusters
- FORBIDDEN: inventing a round metal hoop / circular arch if the source does NOT already have that frame
- FORBIDDEN: turning an easel photozone into a round hoop, or adding a hoop behind a freestanding balloon set
- If the source has no circular frame, do NOT add one — only rephotograph the existing product against the studio

Use the SECOND reference image as the real VigSharm photozone studio — full room: warm beige-grey wall, white baseboard, grey-beige laminate floor with horizontal planks. Match that reference background as closely as possible.

SCALE — CRITICAL: round frame diameter is about 3 METERS (huge party installation):
- This is a MASSIVE circular photozone frame filling most of a room — NOT a small wreath, NOT a 1 m hoop
- The circle/arch must dominate the catalog frame: fill approximately 88–96% of WIDTH and HEIGHT
- Minimal empty wall/floor around the ring; edges of the frame may come close to the photo borders

${nearWall}

Only minimal soft contact shadows where the frame base genuinely touches the floor.

${brightLight}

${brightFloor}

${forbidden}

OUTPUT: one square 1:1 professional catalog photo — round Ø3 m photozone frame nearly filling the frame, near the wall, natural catalog light.`;
  }

  if (scene === 'bauble') {
    const pose = baublePoseOf(opts);
    const lockBauble = `PRODUCT LOCK:
- Keep the exact ornament: shape, color, pattern, cap, ribbon, and any text printed on it
- Do not redraw, recolor, or invent ornaments, people, or a different box`;
    if (pose === 'tree') {
      return `Edit this Christmas ornament photo for a square VigSharm catalog card. Change ONLY the setting. Do not redraw the ornament.

${lockBauble}
- Hang every ornament from the source on the tree. Same count. Do not add ornaments and do not drop any
- If the source ornament is inside a box, take it out and hang it. Do not keep the box

ROOM — the SECOND reference is a close-up Christmas tree: green needles and warm lights. Copy that tree.
- Hang the ornament in the open gap among the branches, large and fully visible
- No floor, no beige studio wall, no table

OUTPUT: one square 1:1 real catalog photo. The same ornament hanging on that tree. Not a 3D render.`;
    }
    const tableRoom = `ROOM — copy the SECOND reference, including its round pale-oak table and the New Year decor on the back of the tabletop (pine, small gold baubles, warm lights).
- Keep THAT table and THAT decor. Do not remove them. Do not swap the table. Do not put the product on the floor
- The center of the tabletop is for the product`;
    if (pose === 'box') {
      return `Edit this boxed Christmas ornament photo for a square VigSharm catalog card. Change ONLY the room. Do not redraw the product.

${lockBauble}
- The ornament stays in its box. Keep the box, lid, ribbon, and the ornament inside
- Do not unpack it. Do not hang it on a tree. Do not add ornaments

${tableRoom}

PLACEMENT: the box lies or sits in the center of the tabletop, in front of the decor, fully visible. Soft contact shadow only. Do not crop the box or the table legs.

OUTPUT: one square 1:1 real catalog photo. The same boxed ornament on that decorated table. Not a 3D render.`;
    }
    return `Edit this photo of Christmas ornaments for a square VigSharm catalog card. Change ONLY the room. Do not redraw the ornaments.

${lockBauble}
- Keep EVERY ornament from the source: same count, colors, patterns, caps, and ribbons
- They lie loose on the table. Do not put them in a box. Do not hang them on a tree. Do not add ornaments

${tableRoom}

PLACEMENT: lay the ornaments together in the center of the tabletop, in front of the decor. Keep their colors and count. Soft shadows. All ornaments fully visible. Do not crop the table legs.

OUTPUT: one square 1:1 real catalog photo. The same ornaments lying on that decorated table. Not a 3D render.`;
  }

  if (scene === 'surprise') {
    const hanging = opts.surprise_pose === 'hang';
    const pose = hanging
      ? `POSE — HANGING (critical):
- The balloon HANGS from its ribbon or string at the TOP of the frame. It does NOT stand on the floor and does NOT rest on a pedestal.
- Keep the suspension ribbon, bow, curly ribbons, and everything inside the balloon (mini balloons, confetti, money).
- Do NOT add a stand, cup, weight cluster, or floor base.
- The studio floor is visible below, but the balloon floats above it. Soft shadow on the laminate only — the balloon does not touch the floor.`
      : `POSE — STANDING (critical):
- The balloon STANDS on the laminate, close to the white baseboard: on its own base, or on the gift box that belongs to this product.
- KEEP every support that belongs to THIS gift: latex ring base, balloon pedestal, black cylinder, white platform, clear tube, and the column of banknotes. These are the PRODUCT, not furniture.
- KEEP the gift with the balloon: the box, candy, chocolate, and soap roses. They are PRODUCT. Do not empty the box, do not delete the filling, and do not replace candy or soap roses with other flowers.
- If a hand is holding the box, REMOVE the hand and PLACE the box with the balloon on the studio floor, close to the white baseboard.
- Do NOT delete money, bills, or the stand that holds them.
- REMOVE a foreign table, a mirror, plants, and any hand. If the product already has its own base or gift box, that base or box sits directly on the laminate. Do NOT invent extra balloons under it.`;
    return `Edit the provided SURPRISE BALLOON photo for a square VigSharm catalog card. Change ONLY the room background and lighting — NEVER rebuild the balloon.

${lock}

${logoClean}

${peopleClean}

${pose}

ROOM — same VigSharm studio as a floor composition. Use the SECOND reference: warm beige-grey wall, white baseboard, LIGHT pale-oak / light grey-beige laminate with horizontal planks.

SCALE: the surprise balloon fills approximately 70–85% of frame height.

${brightLight}

${brightFloor}

${forbidden}

OUTPUT: one square 1:1 catalog photo — same surprise balloon, ${hanging ? 'hanging from the top on its ribbon, not standing on the floor' : 'standing on the studio floor with its product base or gift box kept (money column, candy, chocolate, and soap roses kept)'}, studio room only, natural catalog light.`;
  }

  if (scene === 'table') {
    return `Edit this gift photo for a square VigSharm catalog card. Change ONLY the room. The product stays exactly as photographed.

PRODUCT LOCK:
- Keep the exact object: shape, size, colors, texture, ribbon, bow, and any text printed on the ribbon
- Do not add or remove roses, flowers, or parts
- Do not redraw, beautify, or turn it into a balloon
- No people, no hands, no extra objects

ROOM — copy the SECOND reference image:
- Same beige wall, white baseboard, light wood floor
- The round pale-oak side table in that reference is part of the scene. Keep THAT table: same top, four legs, size, and place in the frame
- Do NOT remove the table. Do NOT swap it for another table. Do NOT stand the product on the floor

PLACEMENT:
- Sit the product in the center of the tabletop, upright, facing the camera
- Its base rests on the table. Soft contact shadow only under the product
- Ribbon may hang over the front edge but must stay inside the frame
- The product should read large: fully visible, not a tiny object in an empty room
- Do not crop the product. Do not crop the table legs

OUTPUT: one square 1:1 real catalog photo. Same product sitting on the reference table. Not a 3D render.`;
  }

  if (scene === 'balloon_figures') {
    return `Edit the provided balloon FIGURE / sculpture photo (скрутка «фигуры из шаров») for a square VigSharm catalog card. Change the room background/lighting AND fix posture/support as specified below.

${lock}

${logoClean}

${peopleClean}

ALLOWED EXCEPTION — POSTURE & SUPPORT (critical for catalog):
- STRAIGHTEN aggressively: head, body and green base on ONE vertical plumb line, parallel to the side edges of the frame / wall corners.
- Correct ANY remaining lean/tilt left or right — even a slight list. The sculpture must look perfectly upright and balanced.
- If bouquet / number foil weight makes it lean, rotate/rebalance the WHOLE figure upright without changing balloon counts or colors.
- REMOVE any non-balloon support under or around the sculpture: small table, stolik, glass table, wire stand, metal rack, stool, chair, crate, box, furniture legs, mirrors, vanity lights — as if never there.
- A foil digit in a mirror is a reflection, not a second number: a side-view «6» that looks like «1» must be dropped. One real digit outside the glass → output that one digit only. Do not give the reflection its own crown or flower base. A latex balloon inside the glass, even a partial circle between the cluster and the digit, is not product — do not complete it. Ivy and a potted plant by the mirror are room — erase them, do not move them.
- Place the EXISTING balloon BASE (usually the large green / bottom cluster already in the photo) DIRECTLY on the laminate floor.
- Soft contact shadow ONLY under those original base spheres that touch the floor — no large dark pool.
- Do NOT invent a new stand. Do NOT invent NEW balloons under the base (no extra white, clear, translucent, “feet”, “shoes”, filler spheres, or stabilizer cluster that was not in the original).
- After removing the table: the lowest balloons that already existed in the sculpture must sit on the floor unchanged — zero added balloons below them.
- Keep ALL original balloon parts (head, body, arms, bouquet, number foil, colors, counts) — only fix orientation and remove furniture. ZERO new balloons anywhere.

ROOM / FLOOR (critical — match reference, not wash out):
- Use the SECOND reference image as the real VigSharm studio — warm LIGHT beige-grey wall, white baseboard, LIGHT pale oak laminate with horizontal planks.
- Floor brightness ≈ reference pale oak — not darker charcoal, not glowing white wash.
- Explicitly REPLACE any dark/grey/brown floor from the source photo with the reference laminate.
- FORBIDDEN floor look: dark brown, walnut, charcoal, muddy grey, cool slate.
- Soft contact shadow ONLY under the original base balloons that touch the floor — tiny soft spots, not a dark pool.

${nearWall}

SCALE — CRITICAL for balloon figures (typically 1 m tall and taller):
- This is a LARGE human-scale balloon sculpture standing on the floor — NOT a small toy, NOT a tabletop prop
- The figure must fill approximately 80–92% of the frame HEIGHT — dominate the catalog card
- Minimal empty wall above the head/top; do NOT shrink the figure into a tiny object in the middle of the room
- Preserve real proportions: a person standing next to it would see a figure about 1–1.5+ meters tall
- FORBIDDEN: miniaturizing, floating tiny figure, excessive empty floor/wall that makes it look under ~1 m, leaving the figure leaning (even slightly), keeping a table/stand under the base, dark/muddy laminate floor, inventing extra balloons under the base

${brightLight}

${brightFloor}

${forbidden}

OUTPUT: one square 1:1 professional catalog photo — balloon figure LARGE, perfectly VERTICAL, near the wall on LIGHT pale-oak laminate (no table, no invented feet balloons), natural catalog light, human scale ≥1 m.`;
  }

  if (isFloatOnFloor(scene, opts)) {
    return `Edit this FLOATING BALLOON photo (парящий шар) for a square VigSharm catalog card. Change ONLY the room and lighting. Do not rebuild the product.

PRODUCT — the whole strand is the product:
- Large helium balloon, a thin fishing line (леска) down from its knot, small balloons tied along that line, and a weight (грузик) on the floor
- KEEP the fishing line. It must stay slightly visible: a thin clear or pale-grey thread against the wall, from the large balloon down to the weight — like a real photo of this product, not a thick ribbon and not erased
- Small balloons stay tied on that same line, same count and places as the source
- If the source shows several strands, keep every strand, every line, every small balloon, and every weight
- Do NOT leave balloons hanging in empty air with no line. Do NOT replace the fishing line with a satin ribbon. Do NOT invent extra strands or extra small balloons

${lock}

${logoClean}

${peopleClean}

ROOM — use the SECOND reference: warm beige-grey wall, white baseboard, LIGHT pale-oak laminate.
- The weight stands on the laminate. Soft contact shadow only under the weight
- Show the floor. Do NOT crop to a wall-only frame and do NOT put the large balloon on the floor
- Remove furniture, tables, chairs, chandelier, people, venue walls, watermarks, and packaging badges
- The full strand fills most of the frame height: large balloon toward the top, weight toward the bottom, line visible between them

${brightLight}

${brightFloor}

FORBIDDEN: erased fishing line, balloons floating with no line, thick ribbon instead of леска, wall-only crop with no floor, furniture, people, extra balloons, changed colors, plastic CGI.

OUTPUT: one square 1:1 catalog photo — same floating balloon strand, fishing line slightly visible, weight on the studio floor.`;
  }

  const walkerNote = isWalkerOnFloor(scene, opts) ? `WALKING FOIL FIGURE (подтип «Ходячие», сцена поштучно):
- ONE walking foil figure. It STANDS ON THE FLOOR on its own feet or cardboard base — same room as a floor composition: warm beige-grey wall, white baseboard, LIGHT laminate.
- Feet / base touch the laminate. Soft contact shadow only under the feet. Do NOT float the figure on a wall-only background and do NOT crop the floor away.
- Strip marketplace packaging badges, size labels, and watermarks. Keep the character print exactly.
- Do NOT add extra balloons, a bouquet, a weight cluster, or a second figure.

` : '';

  return `${walkerNote}Edit the provided floor-standing balloon composition photo for a square VigSharm catalog card. Change ONLY the room background and lighting — NEVER rebuild the balloon product.

${lock}

${logoClean}

${peopleClean}

${mirrorHazard}

Use the SECOND reference image as the real VigSharm studio environment — match it as closely as possible: warm beige-grey wall, white baseboard, LIGHT pale-oak / light grey-beige laminate floor with horizontal planks.

WHAT MOVES INTO THE STUDIO — product only:
- Carry ONLY the product: balloons, ribbons, balloon weights that belong to those balloons, and a gift / surprise box when it is part of the composition (printed birthday box, open lid with balloons).
- A thin fishing line (леска) is PRODUCT when the source has it. Keep it slightly visible from the balloon down to its weight. Do not erase the line as a scratch or a room prop, and do not leave those balloons hanging with no line. Small balloons tied on that line stay on the line.
- Room props are NOT product. DELETE them in place — do NOT translate them with the composition: vase, glass, dried flowers, pampas grass, houseplant, random object on the floor, decor that is not tied to the balloons.
- Hang-tags / бирки: do not move them. Erase each tag where it already hangs (ribbon or balloon underneath) OR leave it pixel-locked on the SAME balloon. FORBIDDEN: a tag in a new position, on a different balloon, or dangling in empty space.

SUPPORT — remove furniture, keep the balloon base and any gift box that IS the product:
- REMOVE any non-balloon support under or around the composition: small table, stolik, glass table, wire stand, metal rack, stool, chair, crate, furniture legs — as if never there.
- A printed gift / surprise box that holds or presents the balloons is PRODUCT — keep it. Do NOT delete it as furniture.
- Place the EXISTING balloon base (green / bottom cluster already in the photo) DIRECTLY on the laminate floor.
- Soft contact shadow ONLY under those original base spheres that touch the floor — no large dark pool.
- Do NOT invent a new stand. Do NOT invent NEW balloons under the base.
- After removing the table: the lowest balloons that already existed must sit on the floor unchanged — zero added balloons below them.

${floorTableOffHint()}

${nearWall}
When sliding the product toward the wall, slide ONLY the product unit above. Leave room props behind and delete them. Do not drag a vase, pampas, plant, or stray floor object into the studio.

SCALE: floor composition should fill approximately 70–85% of frame height — not a small object floating in empty room.

${brightLight}

${brightFloor}

${forbidden}

OUTPUT: one square 1:1 professional catalog photo — SAME balloon product as source (exact counts), gift box kept if it is part of the set, studio room only, large near the wall on LIGHT laminate, no table or furniture under the base, no vase / pampas / stray floor props, no relocated hang-tags, natural catalog light.`;
}

/** Flux edit limit is 5000 characters. Keep this well under that. */
function buildFluxPrompt(scene, opts = {}) {
  if (scene === 'bauble') {
    const pose = baublePoseOf(opts);
    if (pose === 'tree') {
      return `Edit this Christmas ornament photo. Hang the same ornament on the Christmas tree from the SECOND reference. Keep color, pattern, cap, ribbon, and text. Same count. No box, no table, no floor, no extra ornaments. Square 1:1, real photo.`.trim();
    }
    if (pose === 'box') {
      return `Edit this boxed Christmas ornament. Keep the box and the ornament inside. Put the box on the decorated round table from the SECOND reference. Keep that table and its New Year decor. Do not hang the ornament. Do not unpack it. Square 1:1, real photo.`.trim();
    }
    return `Edit this photo of several Christmas ornaments. Lay every ornament from the source on the decorated round table from the SECOND reference. Same count and colors. Keep that table and its decor. Do not box them and do not hang them. Square 1:1, real photo.`.trim();
  }
  if (scene === 'arch') {
    return `Improve this balloon arch photo: brighter, cleaner, sharper, same place and same garland. Do not change any text on the sign, posters, or balloons — copy letters exactly. Do not add balloons. Square 1:1. Real photo, not CGI.`.trim();
  }
  if (scene === 'ceiling') {
    return `Edit this VigSharm hanging balloon set. Change only the room and lighting. Do not rebuild the product.

The set HANGS from the top. Match the SECOND reference: narrow plain ceiling band, warm beige-grey wall, no floor.
Highest balloons touch that ceiling line. Ribbons may leave the top edge.
NO floor, NO baseboard, NO laminate, NO ceiling tiles, NO brick, NO lamps.
Square 1:1, bright catalog light. Real photo, not CGI.
KEEP exactly: balloon count, colors, prints, foil characters, ribbons.
Do not add balloons. Do not stand the set on a floor.`.trim();
  }
  if (scene === 'table') {
    return `Edit this gift photo. Change only the room. Do not redraw the product.

Use the SECOND reference as the room, including its round pale-oak side table. Keep that exact table: top, four legs, place in the frame.
Sit the product centered on the tabletop, upright. Soft shadow under it. Do not put it on the floor. Do not remove or replace the table.
Square 1:1, bright catalog light, real photo.
KEEP exactly: shape, colors, texture, ribbon, bow, and text on the ribbon.
Do not add flowers or people.`.trim();
  }
  if (scene === 'surprise') {
    const hanging = opts.surprise_pose === 'hang';
    return `Edit this VigSharm surprise-balloon photo. Change only the room and lighting. Do not rebuild the product.

Replace the room with the SECOND reference: warm light beige-grey wall, white baseboard, LIGHT pale-oak laminate.
${hanging
    ? 'The balloon HANGS from its ribbon at the top. Do not stand it on the floor. Do not add a pedestal. Keep the bow and whatever is inside.'
    : 'The balloon STANDS near the baseboard on its own base or on its gift box. Keep the pedestal, money tube, and banknotes — they are the product, not furniture. Keep the box, candy, chocolate, and soap roses. If a hand holds the box, remove the hand and place the box on the studio floor. Remove a foreign table, mirror, plants, and any hand.'}
Square 1:1, bright natural catalog light, soft shadow only. Real photo, not CGI.
KEEP exactly: balloon count, colors, prints, ribbons, inscription, the fill inside the balloon${hanging ? '' : ', and the gift box with candy, chocolate, or soap roses'}.
Do not add balloons.`.trim();
  }
  const walkerFloor = isWalkerOnFloor(scene, opts);
  const floatFloor = isFloatOnFloor(scene, opts);
  if (scene === 'unit_balloon' && opts?.unit_type === 'led') {
    return `Edit this LED balloon photo. Change only the room. Keep the balloon and the light inside it.

Replace the room with the SECOND reference: dark studio wall. Copy that dark tone. Do not brighten it into a beige daylight wall.
KEEP THE LIGHT ON. White balloons stay lit from inside. Colored balloons keep their colored glow. Do not turn the light off. Do not relight the balloons as ordinary daylight latex.
Remove doors and door frames. Keep count, colors, knot, and ribbon. Do not add balloons.
Square 1:1, real photo.`.trim();
  }
  if (floatFloor) {
    return `Edit this floating balloon photo. Change only the room. Keep the product.

Large balloon, thin fishing line down to a weight, small balloons tied on that line. KEEP the fishing line slightly visible from the balloon to the weight. Do not erase the line. Do not leave balloons floating with no line. Do not turn the line into a ribbon.
Room from the SECOND reference: beige-grey wall, white baseboard, light laminate. Weight stands on the floor. Remove furniture and people.
Square 1:1, real photo.
KEEP balloon count, colors, line, small balloons, and weight.`.trim();
  }
  const wallRoom = ['wall_only', 'unit_balloon', 'handheld_bouquet'].includes(scene) && !walkerFloor;
  const room = wallRoom
    ? 'Replace the room with the SECOND reference: warm light beige-grey studio WALL only. No floor, no baseboard, no laminate.'
    : 'Replace the room with the SECOND reference: warm light beige-grey wall, white baseboard, LIGHT pale-oak laminate. Put the product close to the baseboard.';
  const extra = scene === 'handheld_bouquet'
    ? (opts.bouquet_type === 'flowers'
      ? 'Flower bouquet: one adult female hand BEHIND the green stems, forearm from the RIGHT. Do not grab the blooms. No face, no body. Ribbon tips stay inside the frame.'
      : 'Bouquet held by one adult female hand from the left or right. No face, no body. Ribbon tips stay inside the frame.')
    : walkerFloor
      ? 'ONE walking foil figure standing on its own feet on the laminate (floor scene). Strip marketplace badges. Keep the character print. Do not add balloons.'
      : scene === 'unit_balloon'
      ? 'Single balloon or small set. Strip marketplace badges, size labels, and watermarks. Keep the balloon print.'
      : '';
  return `Edit this VigSharm catalog photo. Change only the room and lighting. Do not rebuild the product.

${room}
Square 1:1, bright natural catalog light, soft contact shadow only. Real photo, not CGI.

KEEP exactly: balloon count, colors, shapes, prints, foil characters, ribbons, and a gift box if it is part of the set.
Keep the same gender/audience palette as the source (no pink↔blue or boy↔girl color flip; names on the product stay identical).
DELETE in place, do not move: vase, glass, pampas, dried flowers, plants, ivy on a mirror, potted plants, stray floor objects, tables, chairs, mirrors, real people.
If the product sits on a table, remove the whole table and its legs. The lowest balloons stand on the laminate. Do not keep a pale tabletop under them.
Hang-tags: erase where they hang or leave them on the same balloon. Never move a tag.
Do not add balloons. Do not copy mirror reflections. A foil digit in the glass is a reflection even if it looks like a different number (a side-view 6 is not a 1). One real digit → output that one digit only. A latex balloon inside the mirror, even a partial circle between the cluster and the digit, is not a real balloon — do not complete it. Floor-tile reflections are not extra balloons. Do not move a plant into the studio.
${mirrorHeartLock}
${extra}`.trim();
}

function buildRephotographAttempts(imageUrl, referenceUrl, prompt, resolution = '2K', prefer = 'quality', scene = 'floor', opts = {}) {
  const res = ['1K', '2K', '4K'].includes(resolution) ? resolution : '2K';
  const aspect = ['1:1', '4:5', '9:16'].includes(opts.aspect_ratio) ? opts.aspect_ratio : '1:1';
  const keepBg = scene === 'arch';
  const ceiling = scene === 'ceiling';
  const table = scene === 'table';
  const tableHint = '\n\nTABLE SCENE: the SECOND reference includes a round pale-oak side table. KEEP that exact table (top, four legs, position in the frame). Sit the product centered on the tabletop. Do NOT remove the table. Do NOT put the product on the floor. Do NOT invent another table.';
  const floatFloor = isFloatOnFloor(scene, opts);
  const wallOnly = ceiling || (['wall_only', 'unit_balloon', 'handheld_bouquet'].includes(scene) && !isUnitOnFloor(scene, opts));
  const wallHint = '\n\nTarget room: VigSharm studio wall from the SECOND reference — warm light beige-grey plaster, natural catalog softbox daylight (not overexposed wash). Copy reference wall tone; do NOT darken into taupe/muddy grey and do NOT blow out to pure white. NO invented mottled/smudged wall.';
  const floorHint = '\n\nTarget FLOOR from the SECOND reference — LIGHT pale oak / light grey-beige laminate matching reference brightness. Place ONLY the product CLOSE to the white baseboard (short floor strip only — not mid-room): balloons, ribbons, their weights, and a gift/surprise box if it is part of the composition. DELETE room props in place — do NOT move them with the product: vase, glass, dried flowers, pampas grass, houseplant, random floor object. Hang-tags: erase in place or keep pixel-locked on the same balloon — NEVER relocate a tag. Soft contact shadows only under the original balloon base. REMOVE any table, stolik, glass table, stool, chair, wire stand or other furniture from the source — the existing balloon base sits directly on the laminate. A white or pale tabletop under the balloons is furniture: delete the whole table and its legs, do not keep a pale platform. Laminate must show in front of the lowest balloons. A printed gift box that presents the balloons is PRODUCT, not furniture — keep it. Do NOT invent new balloons under the base. FORBIDDEN: dark brown/charcoal laminate; large empty floor toward the wall; keeping a table under the product; a pale table-shaped patch under the balloons; a leftover table leg; carrying a vase/pampas/stray object into the studio; a hang-tag moved to a new spot or another balloon; any real people/models in the frame. If source has a person posing with balloons: erase them completely, keep only the balloon product. If source has a mirror/vanity: remove it; count ONLY real balloons on the floor in front of the glass — NEVER copy balloons that exist only as mirror reflections (e.g. one real heart + reflection → output one heart). A foil heart touching the vanity frame is still ONE heart: one red weight on the real floor means ONE heart and ONE ribbon bundle. Do NOT split it into a pair while erasing the mirror. A foil digit beside a mirror is ONE digit: the shape inside the glass is a reflection even if it reads as another number (a side-view 6 looks like 1 — do NOT output 16) and even if the reflection shows a crown, flower base, and floor. A latex balloon seen only in the glass — a partial circle under the ivy or in the gap beside the digit — is a reflection: drop it, do not draw it as a full balloon. Shapes of balloons on a glossy floor are reflections too. Ivy on the frame and a potted plant next to the mirror are room props — erase them, do not move them into the studio. A thin fishing line (леска) is PRODUCT: keep it slightly visible from the balloon to its weight. Do NOT erase the line.';
  const floatHint = '\n\nFLOATING BALLOON: keep the thin fishing line slightly visible from each large balloon down to its weight on the laminate. Small balloons stay tied on that line. Do NOT erase the line. Do NOT leave balloons hanging in empty air. Do NOT put the large balloon on the floor. The weight stands on the laminate. Remove furniture, people, and the original room.';
  const floorishHint = floatFloor ? floatHint : floorHint;
  const surpriseHang = scene === 'surprise' && opts?.surprise_pose === 'hang';
  const ceilingHint = ceiling
    ? '\n\nCEILING HANG: copy the SECOND reference room — narrow plain ceiling band at the top, beige-grey wall below, no floor. Highest balloons meet that ceiling line. Ribbons may leave the top edge. NO floor, NO baseboard, NO laminate, NO tiles, NO lamps. Do NOT copy brick or a drop ceiling from the source. Do NOT stand the product on a floor and do NOT center it mid-wall.'
    : '';
  const surpriseHint = scene !== 'surprise' ? ''
    : (surpriseHang
      ? '\n\nSURPRISE BALLOON HANGING: same studio wall, baseboard and LIGHT laminate, but the balloon stays suspended from its ribbon at the top. Do NOT set it on the floor. Do NOT add a stand. Soft shadow on the floor only.'
      : '\n\nSURPRISE BALLOON STANDING: same studio wall, baseboard and LIGHT laminate. Keep the product base, pedestal, money tube and banknotes. KEEP the gift box, candy, chocolate, and soap roses — they are PRODUCT. If a hand holds the box, remove the hand and place the box on the studio floor. REMOVE a foreign table, mirror, plants, and any hand. Do NOT delete the gift as furniture. Do NOT invent new balloons under the base.');
  const baublePose = scene === 'bauble' ? baublePoseOf(opts) : '';
  const baubleHint = baublePose === 'tree'
    ? '\n\nBAUBLE ON TREE: the SECOND reference is a Christmas tree close-up. Hang the ornament on that tree. Same ornament, same count. No studio floor, no table, no box, no extra ornaments.'
    : baublePose === 'box'
      ? '\n\nBAUBLE IN BOX: the SECOND reference is the decorated round table. KEEP that table and its New Year decor. The boxed ornament lies on the tabletop. Do NOT hang it. Do NOT unpack it. Do NOT put it on the floor.'
      : baublePose === 'scatter'
        ? '\n\nBAUBLE SCATTER: the SECOND reference is the decorated round table. KEEP that table and its New Year decor. Every ornament from the source lies on the tabletop. Same count. Do NOT hang them. Do NOT put them in a box. Do NOT put them on the floor.'
        : '';
  const ledDark = scene === 'unit_balloon' && opts?.unit_type === 'led';
  const ledHint = '\n\nTarget room: dark studio wall from the SECOND reference. Copy that dark tone; do NOT brighten the wall. KEEP THE LIGHT ON: white balloons lit from inside, colored balloons glowing in their own color. Do NOT replace the wall with a beige studio wall, do NOT wash the balloons with daylight, and do NOT turn the light off. Remove doors and door frames.';
  const roomHint = keepBg
    ? '\n\nKeep the original background exactly. Do not use a studio wall or floor.'
    : ledDark
      ? ledHint
      : scene === 'bauble'
      ? baubleHint
      : (scene === 'surprise'
      ? (wallHint + surpriseHint)
      : (ceiling ? (wallHint + ceilingHint) : (table ? (wallHint + tableHint) : (wallOnly ? wallHint : (wallHint + floorishHint)))));
  const withRef = (input) => (keepBg ? input : { ...input, reference_image: referenceUrl });
  const asInput = (input) => (storyFrame ? input : withRef(input));
  const storyFrame = opts.frame === 'story' || aspect === '9:16';
  const wallStory = storyFrame && scene === 'wall_only';
  const storyPlace = wallStory
    ? '\n\nWALL STORY: Make the arrangement larger so the blank wall above is modest. Every balloon stays fully inside the frame. A slim strip of studio wall remains on the left and on the right. Do not touch either edge with a balloon. Do not lengthen, continue, or redraw ribbons. Shift the whole set down until the existing ribbon tips cross the bottom edge. Balloons must not be cut. Circles stay circles.'
    : (storyFrame
    ? '\n\nSTORY, SAME FOR EVERY PRODUCT: Do not slide the arrangement up or down and do not treat this photo as a special case. 9:16 studio frame. Keep the set as it is: every balloon and every ribbon tip inside the frame, uncropped and not stretched. Do not add a large empty floor under it. Do not crop the bottom.'
    : '');
  const squareFit = wallStory
    ? 'VERTICAL FIT: Wall scene, 9:16. Make the arrangement larger so the blank wall above is modest. Every balloon stays fully inside. A slim wall strip on both sides. Do not touch the side edges. Do not lengthen or redraw ribbons. Shift the whole set down until the existing ribbon tips cross the bottom edge. Do not cut balloons. Circles stay circles. Do not rebuild the product.\n\n'
    : (storyFrame
    ? 'VERTICAL FIT: 9:16 story, the same rule for every product. Do not slide the arrangement up or down. Keep every balloon and every ribbon tip inside the frame, uncropped and not stretched. Do not add a large empty floor. Do not crop the bottom. Circles stay circles. Do not rebuild the product, digits, lettering, or balloon count.\n\n'
    : (keepBg
    ? 'SQUARE FIT: Do not stretch or squash the photo to fill 1:1. Circles stay circles. Do not rebuild the product, digits, lettering, or balloon count.\n\n'
    : 'SQUARE FIT: Do not stretch or squash the source to fill 1:1. Circles stay circles. Replace empty margins and the original room with the studio from the SECOND reference. Do not rebuild the product, digits, lettering, or balloon count.\n\n'));
  const sunburstPrompt = storyFrame ? prompt : (squareFit + prompt + roomHint);
  const attempts = [];

  const pushBanana = () => {
    const bananaExtra = scene === 'bauble' ? baubleHint : (keepBg ? '' : (scene === 'surprise' ? surpriseHint : (ceiling ? ceilingHint : (table ? tableHint : (wallOnly ? '' : floorishHint)))));
    attempts.push({
      model: 'image/nano-banana-2',
      input: asInput({
        prompt: storyFrame ? prompt : (prompt + bananaExtra + storyPlace),
        image: imageUrl,
        aspect_ratio: aspect
      })
    });
    if (!opts.frame) {
      attempts.push({
        model: 'image/nano-banana-edit',
        input: asInput({
          prompt: prompt + bananaExtra,
          image: imageUrl
        })
      });
    }
  };

  // Mid-run fallback: Flux only. This model rejects prompts over 5000 characters.
  if (prefer === 'flux') {
    const fluxPrompt = (buildFluxPrompt(scene, opts) + (scene === 'arch' ? '' : (' ' + hidePaintMaskHint()))).trim();
    console.log('[Studio Rephotograph] flux prompt chars=', fluxPrompt.length);
    attempts.push({
      model: 'image/flux2-pro-edit',
      input: asInput({
        prompt: fluxPrompt,
        image: imageUrl,
        aspect_ratio: aspect,
        resolution: res === '4K' ? '2K' : res
      })
    });
    return attempts;
  }

  // After Sunburst refuses: Pro gets the product and the studio as two images.
  // reference_image is not in this model's schema, so the room goes in `image`.
  if (prefer === 'pro') {
    if (storyFrame) {
      attempts.push({
        model: 'image/nano-banana-pro',
        input: {
          prompt,
          image: imageUrl,
          aspect_ratio: aspect,
          resolution: res
        }
      });
      return attempts;
    }
    const bananaExtra = scene === 'bauble' ? baubleHint : (keepBg ? '' : (scene === 'surprise' ? surpriseHint : (ceiling ? ceilingHint : (table ? tableHint : (wallOnly ? '' : floorishHint)))));
    const pair = !keepBg && referenceUrl;
    attempts.push({
      model: 'image/nano-banana-pro',
      input: {
        prompt: prompt + bananaExtra + (pair
          ? '\n\nTWO IMAGES in order: image 1 is the product photo to keep. image 2 is the VigSharm studio reference. Copy the room from image 2 only (wall, baseboard, floor or ceiling as that photo shows). Do not invent a different room.'
          : '') + (storyFrame ? '' : storyPlace),
        image: pair ? [imageUrl, referenceUrl] : imageUrl,
        aspect_ratio: aspect,
        resolution: res
      }
    });
    return attempts;
  }

  // Last chance after Pro and chat. nano-banana-2 and Flux reject this studio text
  // over 5000 characters. Sunburst and GPT Image 2 still take it whole — same request as the first shot.
  if (prefer === 'banana' || prefer === 'fast') {
    const bananaExtra = scene === 'bauble' ? baubleHint : (keepBg ? '' : (scene === 'surprise' ? surpriseHint : (ceiling ? ceilingHint : (table ? tableHint : (wallOnly ? '' : floorishHint)))));
    const full = prompt + bananaExtra;
    if (full.length > 5000) {
      console.log('[Studio Rephotograph] banana prompt chars=', full.length, 'full text → sunburst/gpt');
      attempts.push({
        model: 'image/gpt-image-2.5-sunburst-edit',
        input: asInput({
          prompt: sunburstPrompt,
          image: imageUrl,
          aspect_ratio: aspect,
          resolution: res
        })
      });
      attempts.push({
        model: 'image/gpt-image-2-edit',
        input: asInput({
          prompt: sunburstPrompt,
          image: imageUrl,
          aspect_ratio: aspect,
          resolution: res
        })
      });
      return attempts;
    }
    pushBanana();
    return attempts;
  }

  // One model per request. Client starts flux, then banana, if this job fails.
  // A long chain in one Worker call gets cut by Cloudflare (browser then shows a CORS error).
  attempts.push({
    model: 'image/gpt-image-2.5-sunburst-edit',
    input: withRef({
      prompt: sunburstPrompt,
      image: imageUrl,
      aspect_ratio: aspect,
      resolution: res
    })
  });
  attempts.push({
    model: 'image/gpt-image-2-edit',
    input: withRef({
      prompt: sunburstPrompt,
      image: imageUrl,
      aspect_ratio: aspect,
      resolution: res
    })
  });
  return attempts;
}

function extractChatImageDataUrl(aiResp) {
  const msg = aiResp?.choices?.[0]?.message || {};
  const bags = [msg.images, msg.image].flat().filter(Boolean);
  for (const img of bags) {
    const url = img?.image_url?.url || img?.url || (typeof img === 'string' ? img : '');
    if (typeof url === 'string' && (url.startsWith('data:image/') || url.startsWith('https://'))) return url;
  }
  const content = msg.content;
  if (typeof content === 'string') {
    const trimmed = content.trim();
    if (trimmed.startsWith('data:image/') || trimmed.startsWith('https://')) return trimmed;
  }
  if (Array.isArray(content)) {
    for (const part of content) {
      const url = part?.image_url?.url || part?.url || '';
      if (typeof url === 'string' && (url.startsWith('data:image/') || url.startsWith('https://'))) return url;
    }
  }
  return '';
}

async function handleStudioRephotograph(request, env) {
  const body = await request.json();
  const { image_url, reference_url, scene = 'floor', resolution = '2K' } = body;
  const frame = body.frame === 'post' || body.frame === 'story' ? body.frame : '';
  const aspect_ratio = ['1:1', '4:5', '9:16'].includes(body.aspect_ratio) ? body.aspect_ratio : '1:1';
  const prefer = body.prefer === 'banana' || body.prefer === 'fast'
    ? 'banana'
    : (body.prefer === 'flux' ? 'flux'
      : (body.prefer === 'pro' ? 'pro'
        : (body.prefer === 'pro-chat' ? 'pro-chat' : 'quality')));
  const photozone_type = body.photozone_type === 'easel' ? 'easel' : 'frame';
  const unit_type = body.unit_type === 'walker' || body.unit_type === 'float' || body.unit_type === 'led' ? body.unit_type : '';
  const bouquet_type = body.bouquet_type === 'flowers' ? 'flowers' : '';
  const surprise_pose = body.surprise_pose === 'hang' ? 'hang' : (scene === 'surprise' ? 'stand' : '');
  const bauble_pose = body.bauble_pose === 'box' || body.bauble_pose === 'scatter'
    ? body.bauble_pose
    : (scene === 'bauble' ? 'tree' : '');

  const keepBg = scene === 'arch';
  if (!image_url || (!keepBg && !reference_url)) {
    return json({ ok: false, error: 'Missing image_url or reference_url' }, 400);
  }

  for (const url of keepBg ? [image_url] : [image_url, reference_url]) {
    const ok = String(url).startsWith('data:image/') || String(url).startsWith('https://');
    if (!ok) {
      return json({ ok: false, error: 'Images must be data:image/... or https:// URLs' }, 400);
    }
  }

  let prompt = buildRephotographPrompt(scene, { photozone_type, unit_type, bouquet_type, surprise_pose, bauble_pose });
  if (!keepBg && frame !== 'story') prompt += '\n\n' + hidePaintMaskHint();
  const floorTableOff = scene === 'floor' || scene === 'balloon_figures'
    || (scene === 'surprise' && surprise_pose !== 'hang')
    || (scene === 'unit_balloon' && (unit_type === 'walker' || unit_type === 'float'));
  if (floorTableOff && frame !== 'story') prompt += '\n\n' + floorTableOffHint();
  if (frame === 'post') {
    prompt += '\n\nOUTPUT 4:5 portrait. Keep the ENTIRE balloon arrangement fully inside the frame: every balloon, digit, character, ribbon tip, fishing line and weight complete, with studio wall visible around the set. Do not crop, do not zoom in, do not cut off any balloon.';
  } else if (frame === 'story' && scene === 'wall_only') {
    prompt = 'This photo is already the finished VigSharm studio card. Output 9:16. Copy the balloons, digits, lettering, and ribbons. Do not rebuild them. Circles stay circles. Do not squash or stretch any balloon. Make the arrangement larger, so the blank wall above it is modest. Every balloon stays fully inside the frame. A slim strip of the same studio wall remains visible on the left and on the right. Do not touch either side edge with a balloon. Do not leave a wide empty wall on only one side. Do not lengthen, continue, or redraw ribbons. Keep each ribbon the same length and the same curls as in this photo. Shift the whole arrangement down until those existing ribbon tips cross the bottom edge. The wall under the ribbons must not remain. Do not cut a balloon to do this. Extra frame height is studio wall above the balloons. Do not bring back the old room, flowers, or furniture.';
  } else if (frame === 'story') {
    prompt = 'This photo is already the finished VigSharm studio card. Output 9:16. Do not rebuild the balloons, digits, lettering, ribbons, or fishing line. Keep the product and the studio already in this photo. Do not restore flowers, furniture, or colors from an older room, including the view through a digit hole. Do not add a large empty floor. Do not crop the product.';
  }
  if (prefer === 'pro-chat') {
    if (keepBg || !reference_url) {
      return json({ ok: false, error: 'Ошибка rephotograph: для чата нужны фото товара и эталон' }, 400);
    }
    const chatPrompt = `${prompt}\n\nThe FIRST image is the product photo. Keep that product. The SECOND image is the VigSharm studio reference. Copy the room from the second image only.`;
    const chatModels = ['google/gemini-3-pro-image', 'google/gemini-3.1-flash-image-preview'];
    let aiResp = null;
    let usedChat = '';
    let lastChatErr = null;
    for (const model of chatModels) {
      try {
        aiResp = await nordRequest('/v1/chat/completions', 'POST', {
          model,
          modalities: ['image', 'text'],
          messages: [{
            role: 'user',
            content: [
              { type: 'text', text: chatPrompt },
              { type: 'image_url', image_url: { url: image_url } },
              { type: 'image_url', image_url: { url: reference_url } }
            ]
          }]
        }, env, 26000);
        usedChat = model;
        lastChatErr = null;
        break;
      } catch (err) {
        lastChatErr = err;
        const em = String(err?.message || err);
        console.warn('[Studio Rephotograph] chat model failed', model, em.slice(0, 300));
        if (/таймаут|timeout/i.test(em)) break;
      }
    }
    if (!usedChat) {
      return json({ ok: false, error: 'Ошибка rephotograph: ' + (lastChatErr?.message || String(lastChatErr)) }, 500);
    }
    const resultUrl = extractChatImageDataUrl(aiResp);
    if (!resultUrl) {
      return json({ ok: false, error: 'Ошибка rephotograph: чат не вернул фото' }, 500);
    }
    return json({
      ok: true,
      sync: true,
      result_url: resultUrl,
      model: usedChat,
      prefer,
      scene,
      pipeline: 'rephotograph'
    });
  }
  const attempts = buildRephotographAttempts(image_url, reference_url, prompt, resolution, prefer, scene, {
    unit_type, bouquet_type, surprise_pose, bauble_pose, aspect_ratio, frame
  });

  let generateResp = null;
  let usedModel = null;

  for (const attempt of attempts) {
    console.log('[Studio Rephotograph] scene=', scene, 'photozone_type=', photozone_type, 'prefer=', prefer, 'try model=', attempt.model);
    for (let shot = 1; shot <= 2; shot++) {
      try {
        generateResp = await nordRequest('/media/generate', 'POST', {
          model: attempt.model,
          input: attempt.input
        }, env);
      } catch (err) {
        generateResp = { error: { message: err.message || String(err) } };
      }

      if (!generateResp.error && generateResp.id) {
        usedModel = attempt.model;
        console.log('[Studio Rephotograph] using model=', usedModel, 'job_id=', generateResp.id);
        break;
      }
      const errText = String(generateResp?.error?.message || generateResp?.error || '');
      console.warn('[Studio Rephotograph] model failed:', attempt.model, generateResp.error || generateResp);
      const resubmit = shot === 1 && /generation_failed|не поняла запрос|перезалейте параметры/i.test(errText);
      if (!resubmit) break;
      console.warn('[Studio Rephotograph] same model again:', attempt.model);
    }
    if (usedModel) break;
  }

  if (generateResp?.error) {
    return json({
      ok: false,
      error: 'Ошибка rephotograph: ' + (generateResp.error.message || JSON.stringify(generateResp.error))
    }, 500);
  }

  if (!generateResp?.id) {
    return json({ ok: false, error: 'NordRouter не вернул job_id: ' + JSON.stringify(generateResp) }, 500);
  }

  return json({
    ok: true,
    job_id: generateResp.id,
    status: 'processing',
    scene,
    resolution,
    model: usedModel,
    prefer,
    pipeline: 'rephotograph'
  });
}

// ─── Studio Pro: Enhance (legacy / fallback) ───────

function buildGentleEnhancePrompt(scene) {
  return `LIGHT seam/shadow finish ONLY for VigSharm balloon catalog. Do NOT rephotograph or redraw the product.

The balloons are ALREADY correctly placed on the studio wall. Touch only the silhouette edge and contact shadow.

ABSOLUTE LOCK — leave these pixels unchanged:
- Sphere outlines must stay ROUND (never flatten, clip, or straighten any balloon edge)
- Exact chrome/metallic colors (rose gold, gold, pink) — no purple/blue recolor
- Balloon counts, sizes, overlaps
- ALL text/lettering on bubble balloons — every character identical
- Ribbons, curls, butterfly stickers — keep separate strands, do not melt or smear
- Product position and scale

ONLY ALLOWED:
- Soften cutout halo / white fringe along the outer silhouette
- Soft natural contact shadow of the product on the wall behind it
- Tiny light match at the very edge

FORBIDDEN: reshaping balloons, straight vertical cuts on spheres, melting ribbons, changing text, chrome color shift, plastic CGI rewrite, moving the product.

SCENE: ${scene === 'handheld_bouquet' ? 'wall only; FEMALE hand + short wrist ONLY — no face, no body, no full model; remove circular hang-tags on ribbons' : 'wall only — no floor, no people'}.`;
}

function buildEnhancePrompt(scene, mode = 'rephotograph') {
  if (mode === 'gentle') {
    return buildGentleEnhancePrompt(scene);
  }
  if (mode === 'bg_lock') {
    return `VigSharm balloon catalog — background integration ONLY.

This image is a composite: REAL product (foil balloons, gift box, latex) already cut and placed on the VigSharm studio reference room.

ABSOLUTE PRODUCT LOCK (copyright-safe — do not regenerate characters):
- Keep EVERY product pixel unchanged: foil figures, cartoon prints, gift-box lettering, ribbons, balloon colors/counts/shapes
- Do NOT redraw, restyle, beautify, or invent Disney/Marvel/cartoon characters
- Do NOT move or resize the product plate

ONLY change the ROOM around the product:
- Continuity of warm beige-grey wall + white baseboard + light pale-oak laminate (match a real studio photo)
- Remove white cutout halo / sticker fringe along the silhouette
- Soft realistic contact shadows on the floor under product contact points
- Match softbox catalog daylight on wall/floor only

FORBIDDEN: full rephotograph of the product, new balloons, text changes, plastic CGI rewrite of foil art, people/models.

SCENE: ${scene || 'floor'}. Output one square 1:1 real catalog photograph.`;
  }

  const base = `Rephotograph this VigSharm balloon product in the studio room — make it look like ONE real catalog photo taken in this space, not a cutout pasted on top.

The product is ALREADY placed correctly. Do NOT move, resize, or recompose it.

KEEP STRICTLY IDENTICAL:
- Every balloon: exact colors, counts, shapes, foil prints, text, numbers, names, characters
- Sphere edges must remain perfectly round — never clip or flatten
- Ribbons must stay as separate strands — do not melt together
- Product arrangement and composition — pixel-accurate
- Room layout (wall, baseboard, laminate) — same geometry

REPHOTOGRAPH / INTEGRATE:
- If any real person remains in the frame (face, body, model posing): REMOVE them completely; keep only the balloon product in the studio
- Remove cutout halo, white fringe, hard sticker edges
- Match product lighting to soft daylight in the room (reduce harsh studio HDR on foil balloons)
- Real contact shadows where balloons meet floor/wall — soft ambient occlusion under each sphere
- Subtle bounce light from floor onto the bottom of the product
- Natural edge blending so the product feels physically in the room

Do NOT reposition to fix floating. Do NOT redesign the product. No plastic 3D render. No full background replacement.`;

  if (scene === 'ceiling') {
    return `${base}

SCENE: hanging balloon set under the ceiling line from the SECOND reference. Copy that narrow ceiling band and beige-grey wall. NO floor, NO baseboard, NO laminate, NO ceiling tiles. Do not drop the cluster into the middle of the wall.`;
  }

  if (scene === 'photozone') {
    return `${base}

SCENE: large photozone on laminate NEAR baseboard (short floor strip only — not mid-room). Contact shadow under the base. Keep full structure and LARGE real-world scale (round frame ~3 m diameter OR easel ~1.8 m — do not miniaturize). Natural catalog light, not overexposed.`;
  }

  if (scene === 'balloon_figures') {
    return `${base}

SCENE: large balloon FIGURE sculpture (≥1 m tall) standing PERFECTLY VERTICAL on LIGHT pale-oak laminate NEAR baseboard — no lean, no table/stand, not mid-room. Soft contact shadow only under ORIGINAL base balloons. Do NOT invent extra white/clear/feet balloons under the base. Natural catalog light (not washed out). Keep LARGE human scale — do not shrink.`;
  }

  return `${base}

SCENE: floor composition on laminate NEAR baseboard (short floor strip — not floating mid-room). Soft contact shadow under balloon cluster on the floor. Natural catalog light.`;
}

async function handleStudioEnhance(request, env) {
  const body = await request.json();
  const { image_url, scene = 'floor', resolution = '2K', reference_url = null } = body;
  let mode = body.mode || 'rephotograph';

  // wall_only / unit_balloon / handheld use full enhance/rephotograph prompts (Manus), not gentle-only

  if (!image_url) {
    return json({ ok: false, error: 'Missing image_url' }, 400);
  }

  const isDataUrl = String(image_url).startsWith('data:image/');
  const isHttpsUrl = String(image_url).startsWith('https://');
  if (!isDataUrl && !isHttpsUrl) {
    return json({ ok: false, error: 'Invalid image_url' }, 400);
  }

  const prompt = buildEnhancePrompt(scene, mode);
  const res = ['1K', '2K', '4K'].includes(resolution) ? resolution : '2K';
  const referenceUrl = reference_url || null;

  // bg_lock: models less likely to refuse characters; prefer banana/seedream/flux over GPT
  const enhanceAttempts = mode === 'bg_lock'
    ? [
        {
          model: 'image/nano-banana-2',
          input: {
            prompt,
            image: image_url,
            aspect_ratio: '1:1',
            ...(referenceUrl ? { reference_image: referenceUrl } : {})
          }
        },
        {
          model: 'image/nano-banana-edit',
          input: {
            prompt,
            image: image_url,
            ...(referenceUrl ? { reference_image: referenceUrl } : {})
          }
        },
        {
          model: 'image/seedream-5.0-pro-edit',
          input: { prompt, image: image_url, aspect_ratio: '1:1', quality: 'high' }
        },
        {
          model: 'image/flux2-pro-edit',
          input: {
            prompt: prompt.slice(0, 4800),
            image: image_url,
            aspect_ratio: '1:1',
            resolution: res === '4K' ? '2K' : res,
            ...(referenceUrl ? { reference_image: referenceUrl } : {})
          }
        },
        {
          model: 'image/qwen3-pro-edit',
          input: { prompt, image: image_url }
        }
      ]
    : mode === 'gentle'
    ? [
        { model: 'image/nano-banana-edit', input: { prompt, image: image_url } },
        { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url, aspect_ratio: '1:1', resolution: res } },
        { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url } },
        { model: 'image/nano-banana-pro', input: { prompt, image: image_url } }
      ]
    : [
        { model: 'image/gpt-image-2.5-sunburst-edit', input: { prompt, image: image_url, aspect_ratio: '1:1', resolution: res } },
        { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url, aspect_ratio: '1:1', resolution: res } },
        { model: 'image/flux2-pro-edit', input: { prompt, image: image_url, aspect_ratio: '1:1', resolution: res === '4K' ? '2K' : res } },
        { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url } },
        { model: 'image/nano-banana-pro', input: { prompt, image: image_url } },
        { model: 'image/nano-banana-edit', input: { prompt, image: image_url } }
      ];

  let generateResp = null;
  for (const attempt of enhanceAttempts) {
    console.log('[Studio Enhance] scene=', scene, 'mode=', mode, 'try model=', attempt.model);
    generateResp = await nordRequest('/media/generate', 'POST', {
      model: attempt.model,
      input: attempt.input
    }, env);

    if (!generateResp.error && generateResp.id) {
      console.log('[Studio Enhance] using model=', attempt.model, 'job_id=', generateResp.id);
      break;
    }
    console.warn('[Studio Enhance] model failed:', attempt.model, generateResp.error || generateResp);
  }

  if (generateResp.error) {
    return json({
      ok: false,
      error: 'Ошибка AI-доводки: ' + (generateResp.error.message || JSON.stringify(generateResp.error))
    }, 500);
  }

  if (!generateResp.id) {
    return json({ ok: false, error: 'NordRouter не вернул job_id: ' + JSON.stringify(generateResp) }, 500);
  }

  console.log('[Studio Enhance] job_id=', generateResp.id);
  return json({ ok: true, job_id: generateResp.id, status: 'processing', scene, resolution: res, mode });
}

/** Restore phone photo: exposure, noise, mild sharpen — keep product identical */
async function handleStudioRestore(request, env) {
  const { image_url, resolution = '2K' } = await request.json();

  if (!image_url) {
    return json({ ok: false, error: 'Missing image_url' }, 400);
  }

  const prompt = `Professional product photo restore for e-commerce balloons catalog.

Fix a phone photo taken in poor lighting:
- Correct exposure and white balance (neutral, not yellow)
- Reduce noise and compression artifacts
- Mild sharpening, recover detail in foil prints and latex texture
- Keep the REAL product: same balloons, colors, counts, shapes, text, numbers, characters
- Do NOT change composition, background content, or add objects
- Do NOT restyle as CGI or plastic render
- Output a clean, sharp catalog-ready source photo`;

  const res = ['1K', '2K', '4K'].includes(resolution) ? resolution : '2K';
  const attempts = [
    { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url, resolution: res } },
    { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url } },
    { model: 'image/nano-banana-edit', input: { prompt, image: image_url } }
  ];

  let generateResp = null;
  for (const attempt of attempts) {
    console.log('[Studio Restore] try', attempt.model);
    generateResp = await nordRequest('/media/generate', 'POST', {
      model: attempt.model,
      input: attempt.input
    }, env);
    if (!generateResp.error && generateResp.id) break;
    console.warn('[Studio Restore] failed', attempt.model, generateResp.error || generateResp);
  }

  if (generateResp?.error || !generateResp?.id) {
    return json({
      ok: false,
      error: 'Ошибка restore: ' + JSON.stringify(generateResp?.error || generateResp)
    }, 500);
  }

  return json({ ok: true, job_id: generateResp.id, status: 'processing' });
}

/**
 * Vision: найти область надписи (звезда/сердце/бабл/коробка/табличка) — нормализованный bbox 0–1.
 */
async function handleStudioSignDetect(request, env) {
  const body = await request.json();
  const image_url = body.image_url;
  if (!image_url) {
    return json({ ok: false, error: 'Missing image_url' }, 400);
  }

  const aiResp = await nordRequest('/v1/chat/completions', 'POST', {
    model: 'claude-sonnet-5',
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You locate personalization lettering on VigSharm balloon catalog photos.
Return ONLY JSON: {"x":0,"y":0,"w":0,"h":0,"surface":"star|heart|bubble|box|plaque|other"}
Coordinates are normalized 0–1 relative to full image width/height.
Box must cover the FULL foil STAR / heart / bubble / plaque that has personalization text (include the whole gold star face, not only the letters, and not the whole balloon man).
Prefer the gold foil STAR if present.`
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: 'Find the foil star (or other lettering surface) and return a box around that whole surface.'
          },
          { type: 'image_url', image_url: { url: image_url } }
        ]
      }
    ]
  }, env);

  if (aiResp.error) {
    return json({
      ok: false,
      error: 'Sign-detect API: ' + (aiResp.error.message || JSON.stringify(aiResp.error))
    }, 500);
  }

  const raw = aiResp.choices?.[0]?.message?.content || '';
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const m = String(raw).match(/\{[\s\S]*\}/);
    if (!m) {
      return json({ ok: false, error: 'Sign-detect: неверный JSON', raw: String(raw).slice(0, 200) }, 500);
    }
    try {
      parsed = JSON.parse(m[0]);
    } catch {
      return json({ ok: false, error: 'Sign-detect: не разобрать JSON', raw: String(raw).slice(0, 200) }, 500);
    }
  }

  let x = Number(parsed.x);
  let y = Number(parsed.y);
  let w = Number(parsed.w);
  let h = Number(parsed.h);
  if (![x, y, w, h].every((n) => Number.isFinite(n))) {
    return json({ ok: false, error: 'Sign-detect: нет bbox', parsed }, 500);
  }

  // clamp + pad; не даём боксу съесть весь кадр (иначе вклейка сотрёт фигуру)
  const pad = 0.04;
  x = Math.max(0, Math.min(1, x - pad));
  y = Math.max(0, Math.min(1, y - pad));
  w = Math.max(0.06, Math.min(1 - x, w + pad * 2));
  h = Math.max(0.06, Math.min(1 - y, h + pad * 2));
  if (w > 0.42 || h > 0.42) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    w = Math.min(w, 0.36);
    h = Math.min(h, 0.36);
    x = Math.max(0, Math.min(1 - w, cx - w / 2));
    y = Math.max(0, Math.min(1 - h, cy - h / 2));
  }

  return json({
    ok: true,
    region: { x, y, w, h },
    surface: String(parsed.surface || 'other')
  });
}

/**
 * Rewrite ONLY personalization lettering on an existing Master.
 * mode=erase — fully clear letters; mode=print — paint exact text on blank surface.
 * Admin runs erase → canvas print for sharp exact Cyrillic.
 */
async function handleStudioSignText(request, env) {
  const body = await request.json();
  const {
    image_url,
    text = '',
    line1 = '',
    line2 = '',
    line3 = '',
    region = null,
    resolution = '2K',
    mode: rawMode = 'print'
  } = body;

  if (!image_url) {
    return json({ ok: false, error: 'Missing image_url' }, 400);
  }

  const mode = rawMode === 'erase' ? 'erase' : (rawMode === 'fix' ? 'fix' : 'print');
  const fromText = String(text || '').replace(/\r\n/g, '\n').trim();
  const l1 = String(line1 || '').trim();
  const l2 = String(line2 || '').trim();
  const l3 = String(line3 || '').trim();
  const exactText = fromText || [l1, l2, l3].filter(Boolean).join('\n');
  if ((mode === 'print' || mode === 'fix') && !exactText) {
    return json({ ok: false, error: 'Укажите правильный текст надписи' }, 400);
  }

  let regionHint = `This image is often a CLOSE-UP crop of the lettering surface (gold foil star / heart / bubble / plaque).
Edit ONLY the lettering on that foil/plaque. Keep the foil material.`;
  if (region && typeof region.x === 'number' && typeof region.y === 'number' && typeof region.size === 'number') {
    const cx = Math.round((region.x + region.size / 2) * 100);
    const cy = Math.round((region.y + region.size / 2) * 100);
    const sz = Math.round(region.size * 100);
    regionHint = `The lettering surface is near ${cx}% from left, ${cy}% from top, roughly ${sz}% of frame size — edit ONLY that area.`;
  }

  const locked = `LOCKED — do not change:
- foil star/heart/bubble outer silhouette and chrome material
- wrinkles and lighting of the foil (except where letters sit)
- do NOT add balloons, hands, or background objects
- do NOT replace the foil with a flat gray sticker or rectangle plaque`;

  const printRules = `Typography: clean simple sans-serif, sharp edges, even baseline, uniform size, high-contrast white (or matching original ink color) on foil.
Letters must be CRISP — NEVER melt, warp, smear, liquify, or scramble Cyrillic.
Copy NEW TEXT character-by-character — do NOT autocorrect, translate, or invent (keep exact spelling).

NEW TEXT:
---
${exactText}
---`;

  let prompt;
  if (mode === 'erase') {
    prompt = `Edit this photo. ERASE lettering ONLY — blank clean foil/plaque.

TASK: remove every letter/glyph from the personalization surface; inpaint matching foil. Zero ghost letters.

${regionHint}

${locked}

OUTPUT: same framing, blank lettering surface.`;
  } else if (mode === 'fix') {
    prompt = `IN-PLACE LETTERING EDIT of a CLOSE-UP CROP. This is NOT a new catalog photo.

CRITICAL — SAME PIXELS / SAME FRAMING:
- Keep the EXACT same crop framing, camera, scale, and background fragments already in this crop
- Do NOT rephotograph, do NOT center the star alone on a clean studio wall
- Do NOT remove hands, ribbons, figure parts, or room bits visible at the edges of this crop
- Do NOT turn this into a "product shot of only the star"
- Output must match the input composition — only the letters on the foil change

TASK:
1. Erase distorted letters on the foil star/heart/bubble/plaque in this crop.
2. Print NEW TEXT exactly on that same foil surface.

${printRules}

${regionHint}

${locked}

FORBIDDEN: full-bleed star on empty beige wall, gray sticker plaques, recomposing the scene, scrambled Cyrillic.

OUTPUT: same crop framing as input, foil intact, crisp exact NEW TEXT only.`;
  } else {
    prompt = `Edit this photo. The inscription surface is blank (or nearly). PRINT new lettering ONLY.

${printRules}

${regionHint}

${locked}

OUTPUT: same framing, only crisp exact NEW TEXT on the blank surface.`;
  }

  const res = ['1K', '2K', '4K'].includes(resolution) ? resolution : '2K';
  const prefer = body.prefer === 'banana' || body.prefer === 'fast' ? 'banana' : 'quality';

  const bananaAttempts = [
    { model: 'image/nano-banana-edit', input: { prompt, image: image_url } },
    { model: 'image/nano-banana-2', input: { prompt, image: image_url, resolution: res } },
    { model: 'image/nano-banana-pro', input: { prompt, image: image_url } }
  ];
  // fix-кроп: НЕ форсировать aspect_ratio 1:1 — иначе модель делает «звезду на бежевом» вместо in-place
  const gptAttempts = mode === 'fix'
    ? [
      { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url, resolution: res } },
      { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url } }
    ]
    : [
      { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url, aspect_ratio: '1:1', resolution: res } },
      { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url, aspect_ratio: '1:1' } }
    ];
  const attempts = prefer === 'banana'
    ? [...bananaAttempts, ...gptAttempts]
    : [...gptAttempts, ...bananaAttempts];

  let generateResp = null;
  let usedModel = '';
  for (const attempt of attempts) {
    console.log('[Studio SignText] try', attempt.model, 'mode=', mode, 'prefer=', prefer);
    generateResp = await nordRequest('/media/generate', 'POST', {
      model: attempt.model,
      input: attempt.input
    }, env);
    if (!generateResp.error && generateResp.id) {
      usedModel = attempt.model;
      break;
    }
    console.warn('[Studio SignText] failed', attempt.model, generateResp.error || generateResp);
  }

  if (generateResp?.error || !generateResp?.id) {
    return json({
      ok: false,
      error: 'Ошибка sign-text: ' + JSON.stringify(generateResp?.error || generateResp)
    }, 500);
  }

  console.log('[Studio SignText] job_id=', generateResp.id, 'mode=', mode, 'model=', usedModel,
    mode === 'print' ? ('text=' + exactText.replace(/\n/g, ' | ')) : 'erase');
  return json({
    ok: true,
    job_id: generateResp.id,
    status: 'processing',
    model: usedModel,
    prefer,
    mode
  });
}

/** Upscale crop to 2K for sharp catalog zooms */
async function handleStudioUpscale(request, env) {
  const { image_url, resolution = '2K' } = await request.json();

  if (!image_url) {
    return json({ ok: false, error: 'Missing image_url' }, 400);
  }

  const prompt = `Upscale this square product crop. KEEP geometry identical.

LOCK: round balloon edges (no flat/clipped sides), exact colors, text lettering, separate ribbons (do not melt).
Only increase resolution/sharpness. No restyle, no recolor, no recomposition.`;

  const res = ['1K', '2K', '4K'].includes(resolution) ? resolution : '2K';
  const attempts = [
    { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url, aspect_ratio: '1:1', resolution: res } },
    { model: 'image/gpt-image-2-edit', input: { prompt, image: image_url, aspect_ratio: '1:1' } },
    { model: 'image/nano-banana-edit', input: { prompt, image: image_url } }
  ];

  let generateResp = null;
  for (const attempt of attempts) {
    console.log('[Studio Upscale] try', attempt.model);
    generateResp = await nordRequest('/media/generate', 'POST', {
      model: attempt.model,
      input: attempt.input
    }, env);
    if (!generateResp.error && generateResp.id) break;
    console.warn('[Studio Upscale] failed', attempt.model, generateResp.error || generateResp);
  }

  if (generateResp?.error || !generateResp?.id) {
    return json({
      ok: false,
      error: 'Ошибка upscale: ' + JSON.stringify(generateResp?.error || generateResp)
    }, 500);
  }

  return json({ ok: true, job_id: generateResp.id, status: 'processing' });
}


// ─── Studio Pro: Generate Reference Background ───────────

async function handleGenerateReference(request, env) {
  const { type = 'full' } = await request.json().catch(() => ({}));

  const prompts = {
    full: `Professional empty product photography studio, square 1:1.
Upper 65%: soft warm beige-grey plaster wall with subtle real texture.
Thin clean white baseboard.
Lower 30-35%: light grey-beige oak laminate, planks running LEFT-RIGHT (horizontal), soft grain.
Soft even daylight, neutral white balance, NO yellow/orange cast.
Empty room — no furniture, no objects, no people.
Photorealistic catalog backdrop, real photo NOT 3D render, high resolution.`,
    wall: `Clean empty studio wall only, square 1:1. Soft warm beige-grey plaster texture, even soft light, NO floor, NO yellow cast, photorealistic backdrop.`,
    corner: `Empty product studio corner, square 1:1. Beige-grey walls, white baseboard, light grey-beige laminate floor, soft depth, soft light, NO yellow cast, empty, photorealistic.`
  };

  const prompt = prompts[type] || prompts.full;
  console.log('[Reference BG] Generating type:', type);

  const generateResp = await nordRequest('/media/generate', 'POST', {
    model: 'image/nano-banana-2',
    input: {
      prompt,
      aspect_ratio: '1:1'
    }
  }, env);

  if (generateResp.error) {
    // fallback model
    console.warn('[Reference BG] nano-banana-2 failed, trying flux:', generateResp.error);
    const fluxResp = await nordRequest('/media/generate', 'POST', {
      model: 'image/flux2-pro',
      input: { prompt, aspect_ratio: '1:1' }
    }, env);
    if (fluxResp.error || !fluxResp.id) {
      return json({
        ok: false,
        error: 'Ошибка генерации: ' + JSON.stringify(generateResp.error || fluxResp.error || fluxResp)
      }, 500);
    }
    return json({ ok: true, job_id: fluxResp.id, status: 'processing' });
  }

  if (!generateResp.id) {
    return json({ ok: false, error: 'NordRouter не вернул job_id: ' + JSON.stringify(generateResp) }, 500);
  }

  return json({ ok: true, job_id: generateResp.id, status: 'processing' });
}

// ─── Studio Pro: Status ──────────────────────────────────

async function handleStudioStatus(path, env) {
  const jobId = path.split('/').pop();
  console.log('[Studio Status] ?? Checking job:', jobId);
  
  try {
    const result = await nordRequest('/media/job/' + jobId, 'GET', null, env);

  console.log('[Studio Status] ?? Job:', jobId, '? Status:', result.status);

  if (result.status === 'done' && result.result_url) {
    const remoteUrl = String(result.result_url);
    // Always fetch with Nord auth and return dataURL — raw Nord https URLs
    // often need Bearer and show as black/broken <img> in admin.
    const imgResp = await fetch(remoteUrl, {
      headers: { 'Authorization': 'Bearer ' + env.NORDROUTER_API_KEY }
    });
    if (!imgResp.ok) {
      console.error('[Studio Status] download failed:', imgResp.status);
      return json({ ok: false, error: `Ошибка скачивания: ${imgResp.status}` }, 500);
    }

    const arrayBuffer = await imgResp.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const isPNG = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47;
    const isWebP = bytes.length > 11 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    const isJPEG = bytes[0] === 0xFF && bytes[1] === 0xD8;
    let detectedMimeType = 'image/png';
    if (isWebP) detectedMimeType = 'image/webp';
    else if (isJPEG) detectedMimeType = 'image/jpeg';
    else if (!isPNG) {
      const ct = (imgResp.headers.get('Content-Type') || '').split(';')[0].trim();
      detectedMimeType = ct.startsWith('image/') ? ct : 'image/png';
    }

    // Chunked base64 — no O(n²) concat (that caused Worker 503 on 2K masters)
    const base64 = bytesToBase64(bytes);
    const dataUrl = 'data:' + detectedMimeType + ';base64,' + base64;
    console.log('[Studio Status] done → dataURL', jobId, bytes.length, detectedMimeType);
    return json({ ok: true, status: 'done', result_url: dataUrl, format: 'base64' });
  }

  if (result.status === 'failed') {
    const errDetail = result.error?.message || result.error || result.message || 'Модель отклонила задачу';
    const errText = typeof errDetail === 'string' ? errDetail : JSON.stringify(errDetail);
    console.error('[Studio Status] failed job:', jobId, errText);
    return json({ ok: false, status: 'failed', error: errText });
  }

  return json({ ok: true, status: result.status || 'processing' });
  } catch (error) {
    console.error('[Studio Status] ? Error checking job:', jobId, error);
    return json({ ok: false, error: error.message || 'Status check failed' }, 500);
  }
}

// ─── Studio Pro: Upload ──────────────────────────────────

async function handleStudioUpload(request, env) {
  const formData = await request.formData();
  const file = formData.get('file');
  if (!file) return json({ ok: false, error: 'No file' });

  const result = await nordUpload(file, env);
  if (!result.url) return json({ ok: false, error: 'Upload failed' });

  return json({ ok: true, url: result.url });
}

// ─── Products CRUD ───────────────────────────────────────

/** D1 не принимает undefined — только null / number / string / ArrayBuffer */
function d1(v) {
  return v === undefined ? null : v;
}

function slugifyServer(str) {
  const map = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  return String(str || '').toLowerCase().split('')
    .map((ch) => (map[ch] !== undefined ? map[ch] : ch)).join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'tovar';
}

/** Гарантирует уникальный slug (products.slug UNIQUE). */
async function ensureUniqueSlug(env, desired, excludeId = null) {
  let base = slugifyServer(desired);
  if (!base) base = 'tovar';

  const taken = async (slug) => {
    const row = excludeId
      ? await env.DB.prepare('SELECT id FROM products WHERE slug = ? AND id != ?').bind(slug, excludeId).first()
      : await env.DB.prepare('SELECT id FROM products WHERE slug = ?').bind(slug).first();
    return !!row;
  };

  if (!(await taken(base))) return base;

  for (let n = 2; n < 1000; n++) {
    const candidate = `${base}-${n}`.slice(0, 70);
    if (!(await taken(candidate))) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/** Гарантирует уникальный артикул (products.article UNIQUE). */
async function ensureUniqueArticle(env, desired, excludeId = null) {
  let base = String(desired || '').trim().toUpperCase() || 'DG-001';

  const taken = async (article) => {
    const row = excludeId
      ? await env.DB.prepare('SELECT id FROM products WHERE article = ? AND id != ?').bind(article, excludeId).first()
      : await env.DB.prepare('SELECT id FROM products WHERE article = ?').bind(article).first();
    return !!row;
  };

  if (!(await taken(base))) return base;

  const m = base.match(/^(.*?)[-_]?(\d+)$/);
  const prefix = m ? m[1].replace(/[-_]$/, '') : base;
  let n = m ? (parseInt(m[2], 10) + 1) : 2;
  for (; n < 10000; n++) {
    const candidate = `${prefix}-${String(n).padStart(3, '0')}`;
    if (!(await taken(candidate))) return candidate;
  }
  return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

function httpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value) ? value : '';
}

/** Относительные кадры витрины тоже должны попасть в список, иначе превью пустое. */
function absStorePhoto(value) {
  const raw = typeof value === 'string' ? value : (value && value.url);
  const s = String(raw || '').trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('preview/')) return 'https://vigsharm.ru/' + s;
  if (s.startsWith('/preview/')) return 'https://vigsharm.ru' + s;
  return '';
}

function clientOptionsOf(product) {
  let opts = product && product.client_options;
  if (typeof opts === 'string') {
    try { opts = JSON.parse(opts || '{}'); } catch { opts = {}; }
  }
  return opts && typeof opts === 'object' ? opts : {};
}

/** Именной, фото и перьевой шар: в списке каталога все кадры, не одно превью. */
function galleryPhotos(product) {
  const opts = clientOptionsOf(product);
  const page = String(opts.order_page || '');
  const tags = Array.isArray(product.tags) ? product.tags : [];
  const teddy = product.category === 'Букет с мишками'
    || tags.includes('Букет с мишками')
    || opts.bouquet_type === 'teddy';
  const on = teddy || opts.card_gallery === true || opts.card_gallery === 1 || page.indexOf('bauble-') === 0;
  if (!on) return null;
  const photos = Array.isArray(product.photos) ? product.photos : [];
  const urls = [];
  photos.forEach((photo) => {
    const url = absStorePhoto(photo);
    if (url && !urls.includes(url)) urls.push(url);
  });
  return urls.slice(0, 10);
}

/** Превью для списка: https-адрес, без data:-фотографий. */
function listPreviewUrl(product) {
  const main = httpUrl(product.main_photo);
  if (main) return main;
  const photos = Array.isArray(product.photos) ? product.photos : [];
  for (const photo of photos) {
    const url = httpUrl(typeof photo === 'string' ? photo : photo && photo.url);
    if (url) return url;
  }
  return httpUrl(product.thumb_photo);
}

function slimProductForList(product) {
  const gallery = galleryPhotos(product);
  const preview = (gallery && gallery[0]) || listPreviewUrl(product);
  return {
    ...product,
    photos: gallery && gallery.length ? gallery : (preview ? [preview] : []),
    main_photo: preview || '',
    thumb_photo: httpUrl(product.thumb_photo) || preview || ''
  };
}

async function handleGetProducts(request, env, url) {
  const wantFull = url.searchParams.get('full') === '1';
  if (wantFull) {
    const authHeader = request.headers.get('Authorization') || '';
    const expected = 'Bearer ' + (env.ADMIN_API_KEY || '');
    if (!env.ADMIN_API_KEY || authHeader !== expected) {
      return json({ ok: false, error: 'Unauthorized' }, 401);
    }
  }
  const { results } = await env.DB.prepare(
    "SELECT * FROM products ORDER BY created_at DESC"
  ).all();
  const products = results.map(parseProduct);
  // Обычный JSON: Cloudflare сам сжимает ответ. Свой gzip здесь сжимал каталог второй раз.
  return json({ ok: true, products: wantFull ? products : products.map(slimProductForList) });
}

async function handleGetProduct(path, env) {
  const key = decodeURIComponent(path.split('/').pop() || '');
  const product = await getProductBySlugOrId(env, key);
  if (!product) return json({ ok: false, error: 'Not found' }, 404);
  return json({ ok: true, product });
}

/** Товар по slug (сначала) или по id. */
async function getProductBySlugOrId(env, key) {
  const k = String(key || '').trim();
  if (!k || !env.DB) return null;
  let row = await env.DB.prepare(
    'SELECT * FROM products WHERE slug = ? LIMIT 1'
  ).bind(k).first();
  if (!row) {
    row = await env.DB.prepare(
      'SELECT * FROM products WHERE id = ? LIMIT 1'
    ).bind(k).first();
  }
  if (!row) return null;
  return parseProduct(row);
}

async function handleCreateProduct(request, env) {
  try {
    const data = await request.json();

    const photos = Array.isArray(data.photos) ? data.photos : [];
    // Без Cloudinary фото хранятся прямо в товаре как dataURL — это ок, если
    // они уже сжаты на устройстве. Отклоняем только неадекватно большие файлы.
    const MAX_DATA_URL_LEN = 700 * 1024;
    const hugeDataUrl = photos.find(u => typeof u === 'string' && u.startsWith('data:') && u.length > MAX_DATA_URL_LEN);
    if (hugeDataUrl) {
      return json({
        ok: false,
        error: 'Фото слишком большое (без Cloudinary). Сожмите фото и загрузите заново.'
      }, 400);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const price = Number(data.price);
    const priceSafe = Number.isFinite(price) ? price : 0;
    const slug = await ensureUniqueSlug(env, data.slug || data.title || data.article || id);
    const rawArticle = String(data.article || '').trim();
    const article = rawArticle
      ? await ensureUniqueArticle(env, rawArticle)
      : ((data.status || 'draft') === 'draft' ? null : await ensureUniqueArticle(env, 'DG-001'));

    await env.DB.prepare(`INSERT INTO products (
      id, title, article, price, short_description, full_description, composition,
      category, character, age_group, budget, series_name, occasion, target_audience,
      seo_title, seo_description, slug, scene, tags, client_options, photos, main_photo,
      thumb_photo, status, show_on_site, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
      id,
      d1(data.title),
      article,
      priceSafe,
      d1(data.short_description),
      d1(data.full_description),
      JSON.stringify(fixCompositionLines(data.composition || [])),
      d1(data.category),
      d1(data.character),
      d1(data.age_group),
      d1(data.budget),
      d1(data.series_name),
      d1(data.occasion),
      d1(data.target_audience),
      d1(data.seo_title),
      d1(data.seo_description),
      slug,
      d1(data.scene) || 'auto',
      JSON.stringify(data.tags || []),
      JSON.stringify(data.client_options || {}),
      JSON.stringify(photos),
      d1(data.main_photo) || photos[0] || null,
      d1(data.thumb_photo) || null,
      d1(data.status) || 'draft',
      data.show_on_site ? 1 : 0,
      now,
      now
    ).run();

    return json({ ok: true, id });
  } catch (e) {
    console.error('[CreateProduct]', e);
    return json({ ok: false, error: 'Ошибка БД: ' + (e.message || String(e)) }, 500);
  }
}

async function handleUpdateProduct(path, request, env) {
  try {
    const id = path.split('/').pop();
    const data = await request.json();
    const now = new Date().toISOString();

    const existing = await env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(id).first();
    if (!existing) return json({ ok: false, error: 'Not found' }, 404);

    const photos = data.photos !== undefined
      ? (Array.isArray(data.photos) ? data.photos : [])
      : JSON.parse(existing.photos || '[]');

    const MAX_DATA_URL_LEN = 700 * 1024;
    const hugeDataUrlUpdate = photos.find(u => typeof u === 'string' && u.startsWith('data:') && u.length > MAX_DATA_URL_LEN);
    if (hugeDataUrlUpdate) {
      return json({
        ok: false,
        error: 'Фото слишком большое (без Cloudinary). Сожмите фото и загрузите заново.'
      }, 400);
    }

    let nextOpts = data.client_options;
    if (nextOpts === undefined) {
      try { nextOpts = JSON.parse(existing.client_options || '{}'); } catch { nextOpts = {}; }
    }
    if (!nextOpts || typeof nextOpts !== 'object') nextOpts = {};
    const nextSlug = await ensureUniqueSlug(
      env,
      data.slug ?? existing.slug ?? data.title ?? existing.title ?? id,
      id
    );
    const rawArticle = data.article == null ? null : String(data.article).trim();
    const publishing = (data.status ?? existing.status) === 'published';
    const nextArticle = rawArticle
      ? await ensureUniqueArticle(env, rawArticle, id)
      : (publishing
        ? await ensureUniqueArticle(env, existing.article || 'DG-001', id)
        : null);

    await env.DB.prepare(`UPDATE products SET
      title = ?, article = ?, price = ?, short_description = ?, full_description = ?,
      composition = ?, category = ?, character = ?, age_group = ?, budget = ?,
      series_name = ?, occasion = ?, target_audience = ?,
      seo_title = ?, seo_description = ?, slug = ?, scene = ?,
      tags = ?, client_options = ?, photos = ?, main_photo = ?, thumb_photo = ?,
      status = ?, show_on_site = ?, updated_at = ?
    WHERE id = ?`).bind(
      d1(data.title ?? existing.title),
      nextArticle,
      Number.isFinite(Number(data.price ?? existing.price)) ? Number(data.price ?? existing.price) : 0,
      d1(data.short_description ?? existing.short_description),
      d1(data.full_description ?? existing.full_description),
      JSON.stringify(fixCompositionLines(data.composition ?? JSON.parse(existing.composition || '[]'))),
      d1(data.category ?? existing.category),
      d1(data.character ?? existing.character),
      d1(data.age_group ?? existing.age_group),
      d1(data.budget ?? existing.budget),
      d1(data.series_name ?? existing.series_name),
      d1(data.occasion ?? existing.occasion),
      d1(data.target_audience ?? existing.target_audience),
      d1(data.seo_title ?? existing.seo_title),
      d1(data.seo_description ?? existing.seo_description),
      nextSlug,
      d1(data.scene ?? existing.scene) || 'auto',
      JSON.stringify(data.tags ?? JSON.parse(existing.tags || '[]')),
      JSON.stringify(nextOpts),
      JSON.stringify(photos),
      d1(data.main_photo ?? existing.main_photo) || photos[0] || null,
      d1(data.thumb_photo !== undefined ? data.thumb_photo : existing.thumb_photo) || null,
      d1(data.status ?? existing.status) || 'draft',
      data.show_on_site !== undefined ? (data.show_on_site ? 1 : 0) : (existing.show_on_site ? 1 : 0),
      now,
      id
    ).run();

    return json({ ok: true });
  } catch (e) {
    console.error('[UpdateProduct]', e);
    return json({ ok: false, error: 'Ошибка БД: ' + (e.message || String(e)) }, 500);
  }
}

/** Код исходного фото для быстрой проверки дубля. Не трогает остальные поля карточки. */
async function handlePatchPhotoDhash(path, request, env) {
  const parts = path.split('/');
  const id = decodeURIComponent(parts[3] || '');
  const body = await request.json().catch(() => ({}));
  const hash = String(body?.photo_dhash || '').toLowerCase();
  if (!id || !/^[0-9a-f]{16}$/.test(hash)) {
    return json({ ok: false, error: 'Bad photo_dhash' }, 400);
  }
  const existing = await env.DB.prepare('SELECT client_options FROM products WHERE id = ?').bind(id).first();
  if (!existing) return json({ ok: false, error: 'Not found' }, 404);
  let opts = {};
  try { opts = JSON.parse(existing.client_options || '{}') || {}; } catch { opts = {}; }
  if (opts.photo_dhash === hash) return json({ ok: true, unchanged: true });
  opts.photo_dhash = hash;
  await env.DB.prepare('UPDATE products SET client_options = ? WHERE id = ?')
    .bind(JSON.stringify(opts), id)
    .run();
  return json({ ok: true });
}

async function handleDeleteProduct(path, env) {
  const id = path.split('/').pop();
  await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
  return json({ ok: true });
}

async function handleToggleStatus(path, request, env) {
  const id = path.split('/')[3]; // /api/products/:id/status
  const { status } = await request.json();
  const now = new Date().toISOString();
  // Publish from list → back on storefront. Draft → hide via status; keep show_on_site for re-publish.
  if (status === 'published') {
    await env.DB.prepare(
      'UPDATE products SET status = ?, show_on_site = 1, updated_at = ? WHERE id = ?'
    ).bind(status, now, id).run();
  } else {
    await env.DB.prepare(
      'UPDATE products SET status = ?, updated_at = ? WHERE id = ?'
    ).bind(status, now, id).run();
  }
  return json({ ok: true });
}

// ─── Upload Photo ────────────────────────────────────────

function mediaPublicBase(env, request) {
  const configured = String(env.PUBLIC_API_BASE || '').replace(/\/$/, '');
  if (configured) return configured;
  try {
    return new URL(request.url).origin;
  } catch {
    return 'https://api.vigsharm.ru';
  }
}

function mediaObjectKey(id, mimeType, fileName) {
  const safeId = String(id || crypto.randomUUID()).replace(/[^a-zA-Z0-9_-]/g, '');
  const fromName = String(fileName || '').split('.').pop()?.toLowerCase();
  const fromMime = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif'
  }[String(mimeType || '').toLowerCase()];
  const ext = (fromMime || (fromName && /^[a-z0-9]{2,5}$/.test(fromName) ? fromName : 'jpg'));
  return `products/${safeId}.${ext}`;
}

function yandexConfigured(env) {
  return !!(
    env.YANDEX_ACCESS_KEY_ID &&
    env.YANDEX_SECRET_ACCESS_KEY &&
    env.YANDEX_BUCKET
  );
}

function yandexPublicUrl(env, key) {
  const base = String(env.YANDEX_PUBLIC_BASE || '').replace(/\/$/, '');
  if (base) return `${base}/${key}`;
  const bucket = env.YANDEX_BUCKET;
  return `https://storage.yandexcloud.net/${bucket}/${key}`;
}

/** PUT object в Yandex Object Storage (S3 API via aws4fetch). */
async function yandexPutObject(env, key, bytes, contentType) {
  const accessKey = env.YANDEX_ACCESS_KEY_ID;
  const secretKey = env.YANDEX_SECRET_ACCESS_KEY;
  const bucket = env.YANDEX_BUCKET;
  const region = env.YANDEX_REGION || 'ru-central1';

  const client = new AwsClient({
    accessKeyId: accessKey,
    secretAccessKey: secretKey,
    service: 's3',
    region
  });

  // path-style: https://storage.yandexcloud.net/bucket/key
  const url = `https://storage.yandexcloud.net/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;
  const res = await client.fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType || 'application/octet-stream'
    },
    body: bytes
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Yandex S3 PUT ${res.status}: ${text.slice(0, 400)}`);
  }
  return yandexPublicUrl(env, key);
}

function cloudinaryUrlsInProduct(product) {
  const urls = [];
  const seen = new Set();
  const add = (value) => {
    if (typeof value !== 'string' || !value.includes('res.cloudinary.com') || seen.has(value)) return;
    seen.add(value);
    urls.push(value);
  };
  add(product.main_photo);
  add(product.thumb_photo);
  (Array.isArray(product.photos) ? product.photos : []).forEach(add);
  add(product.client_options && product.client_options.studio_original_url);
  return urls;
}

/** Переносит пачку фото с Cloudinary в Yandex. Повторяется, пока ссылки не кончатся. */
async function migrateCloudinaryBatch(env) {
  if (!env.DB || !yandexConfigured(env)) return { ok: false, error: 'storage' };
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS photo_moves (
    src TEXT PRIMARY KEY,
    dest TEXT,
    ok INTEGER NOT NULL DEFAULT 0,
    tries INTEGER NOT NULL DEFAULT 0
  )`).run();

  const { results } = await env.DB.prepare(
    `SELECT * FROM products
     WHERE photos LIKE '%cloudinary%'
        OR main_photo LIKE '%cloudinary%'
        OR thumb_photo LIKE '%cloudinary%'
        OR client_options LIKE '%cloudinary%'
     LIMIT 20`
  ).all();

  let moved = 0;
  let failed = 0;
  for (const row of results || []) {
    const product = parseProduct(row);
    const urls = cloudinaryUrlsInProduct(product);
    const map = {};
    for (const src of urls) {
      if (moved >= 20) break;
      const known = await env.DB.prepare(
        'SELECT dest, ok, tries FROM photo_moves WHERE src = ?'
      ).bind(src).first();
      if (known && known.ok && known.dest) {
        map[src] = known.dest;
        continue;
      }
      if (known && Number(known.tries) >= 3) continue;
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const buf = await res.arrayBuffer();
        if (buf.byteLength < 32 || buf.byteLength > 12 * 1024 * 1024) throw new Error('size');
        const type = String(res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
        const dest = await yandexPutObject(env, mediaObjectKey(crypto.randomUUID(), type, src), new Uint8Array(buf), type);
        await env.DB.prepare(
          `INSERT INTO photo_moves (src, dest, ok, tries) VALUES (?, ?, 1, 1)
           ON CONFLICT(src) DO UPDATE SET dest = excluded.dest, ok = 1, tries = photo_moves.tries + 1`
        ).bind(src, dest).run();
        map[src] = dest;
        moved += 1;
      } catch (error) {
        failed += 1;
        console.error('[migrate-cloudinary]', src, error && error.message);
        await env.DB.prepare(
          `INSERT INTO photo_moves (src, dest, ok, tries) VALUES (?, ?, 0, 1)
           ON CONFLICT(src) DO UPDATE SET tries = photo_moves.tries + 1, dest = excluded.dest`
        ).bind(src, String((error && error.message) || error || 'fail').slice(0, 220)).run();
      }
    }
    const swap = (value) => (typeof value === 'string' && map[value]) ? map[value] : value;
    const photos = (product.photos || []).map(swap);
    const opts = { ...(product.client_options || {}) };
    if (opts.studio_original_url) opts.studio_original_url = swap(opts.studio_original_url);
    const main = swap(product.main_photo) || null;
    const thumb = swap(product.thumb_photo) || null;
    const samePhotos = photos.every((url, i) => url === (product.photos || [])[i]);
    if (
      samePhotos
      && main === (product.main_photo || null)
      && thumb === (product.thumb_photo || null)
      && opts.studio_original_url === (product.client_options || {}).studio_original_url
    ) continue;
    await env.DB.prepare(
      `UPDATE products SET photos = ?, main_photo = ?, thumb_photo = ?, client_options = ?, updated_at = ? WHERE id = ?`
    ).bind(
      JSON.stringify(photos),
      main,
      thumb,
      JSON.stringify(opts),
      new Date().toISOString(),
      product.id
    ).run();
  }
  return { ok: true, scanned: (results || []).length, moved, failed };
}

async function handleUploadPhoto(request, env) {
  const formData = await request.formData();
  const file = formData.get('file');
  if (!file) return json({ ok: false, error: 'No file' }, 400);

  try {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const mimeType = file.type || 'image/jpeg';
    const id = crypto.randomUUID();
    const key = mediaObjectKey(id, mimeType, file.name);

    // 1) Yandex Object Storage — основной склад (РФ, до 5000+ карточек)
    if (yandexConfigured(env)) {
      const url = await yandexPutObject(env, key, bytes, mimeType);
      console.log('Photo uploaded to Yandex', key, 'bytes=', bytes.length);
      return json({ ok: true, url, id, key, storage: 'yandex' });
    }

    // 2) Cloudflare R2 (если когда-нибудь включат карту)
    if (env.PHOTOS) {
      const r2Key = key.includes('/') ? key.split('/').pop() : key;
      await env.PHOTOS.put(r2Key, bytes, {
        httpMetadata: {
          contentType: mimeType,
          cacheControl: 'public, max-age=31536000, immutable'
        }
      });
      const base = mediaPublicBase(env, request);
      const url = `${base}/api/media/${encodeURIComponent(r2Key)}`;
      console.log('Photo uploaded to R2', r2Key, 'bytes=', bytes.length);
      return json({ ok: true, url, id, key: r2Key, storage: 'r2' });
    }

    // 3) Fallback: data URL (Studio Pro так не работает)
    const base64 = bytesToBase64(bytes);
    const dataUrl = `data:${mimeType};base64,${base64}`;
    console.warn('No Yandex/R2 — stored as data URL, size:', base64.length);
    return json({
      ok: true,
      url: dataUrl,
      id,
      storage: 'data-url',
      warning: 'Yandex Object Storage не настроен. Задайте секреты YANDEX_* (см. scripts/setup-yandex-storage.ps1).'
    });
  } catch (error) {
    console.error('Upload error:', error);
    return json({ ok: false, error: 'Upload failed: ' + error.message }, 500);
  }
}

/**
 * Запуск GitHub Actions: sync-products.yml (каталог, прайс, доставка → Pages).
 * POST /api/admin/sync-storefront — только с Admin API Key.
 * Секрет Worker: GITHUB_SYNC_TOKEN (PAT с Actions: write).
 * Опционально vars: GITHUB_REPO=owner/name, GITHUB_SYNC_WORKFLOW=sync-products.yml, GITHUB_SYNC_REF=main
 */
async function handleSyncStorefront(request, env) {
  const token = String(env.GITHUB_SYNC_TOKEN || '').trim();
  if (!token) {
    return json({
      ok: false,
      error: 'Не задан GITHUB_SYNC_TOKEN. В Worker: wrangler secret put GITHUB_SYNC_TOKEN (GitHub PAT с правом Actions).'
    }, 503);
  }
  const repo = String(env.GITHUB_REPO || 'stmzrun-dev/vigsharm-shop').trim().replace(/^\/+|\/+$/g, '');
  const workflow = String(env.GITHUB_SYNC_WORKFLOW || 'sync-products.yml').trim() || 'sync-products.yml';
  const ref = String(env.GITHUB_SYNC_REF || 'main').trim() || 'main';
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    return json({ ok: false, error: 'Неверный GITHUB_REPO (нужен owner/name)' }, 500);
  }
  const endpoint =
    `https://api.github.com/repos/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`;
  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + token,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'vigsharm-api'
      },
      body: JSON.stringify({ ref })
    });
  } catch (e) {
    return json({ ok: false, error: 'GitHub недоступен: ' + (e.message || e) }, 502);
  }
  if (res.status === 204 || res.status === 200) {
    return json({
      ok: true,
      queued: true,
      repo,
      workflow,
      ref,
      message: 'Синхронизация запущена. Через 2–5 минут цены и каталог будут на сайте.'
    });
  }
  let detail = '';
  try { detail = (await res.text() || '').slice(0, 400); } catch { /* ignore */ }
  let hint = '';
  if (res.status === 401 || res.status === 403) {
    hint = ' Проверьте PAT: право Actions (write) и доступ к репозиторию.';
  } else if (res.status === 404) {
    hint = ' Нет workflow или нет доступа к репо (PAT / GITHUB_REPO).';
  }
  return json({
    ok: false,
    error: `GitHub HTTP ${res.status}${hint}${detail ? ': ' + detail : ''}`
  }, 502);
}

/** Прокси для скачивания фото с Yandex/любого хоста без CORS.
 *  POST /api/admin/proxy-image  body: { url: "https://..." }
 *  Требует Authorization. Возвращает байты изображения. */
async function handleProxyImage(request, env) {
  const body = await request.json().catch(() => ({}));
  const url = body?.url;
  if (!url || !/^https?:\/\//i.test(url)) {
    return json({ ok: false, error: 'Bad url' }, 400);
  }
  let res;
  try {
    res = await fetch(url, { cf: { cacheTtl: 60 } });
  } catch (e) {
    return json({ ok: false, error: 'Fetch failed: ' + e.message }, 502);
  }
  if (!res.ok) {
    return json({ ok: false, error: `Remote HTTP ${res.status}` }, 502);
  }
  const ct = res.headers.get('Content-Type') || 'image/jpeg';
  return new Response(res.body, {
    status: 200,
    headers: {
      'Content-Type': ct,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'private, no-store',
    }
  });
}

async function handleUploadThumb(request, env) {
  const formData = await request.formData();
  const file = formData.get('file');
  if (!file) return json({ ok: false, error: 'No file' }, 400);

  try {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const id = crypto.randomUUID();
    const key = `products-thumb/${id}.webp`;

    if (yandexConfigured(env)) {
      const url = await yandexPutObject(env, key, bytes, 'image/webp');
      return json({ ok: true, url, id, key, storage: 'yandex' });
    }

    if (env.PHOTOS) {
      const r2Key = `thumb-${id}.webp`;
      await env.PHOTOS.put(r2Key, bytes, {
        httpMetadata: { contentType: 'image/webp', cacheControl: 'public, max-age=31536000, immutable' }
      });
      const base = mediaPublicBase(env, request);
      const url = `${base}/api/media/${encodeURIComponent(r2Key)}`;
      return json({ ok: true, url, id, key: r2Key, storage: 'r2' });
    }

    // Хранилище не настроено — превью опционально, не блокируем сохранение
    return json({ ok: false, error: 'No storage configured for thumb', storage: 'none' }, 503);
  } catch (error) {
    console.error('Thumb upload error:', error);
    return json({ ok: false, error: 'Upload failed: ' + error.message }, 500);
  }
}

async function handleGetMedia(path, env) {
  if (!env.PHOTOS) {
    return json({ ok: false, error: 'R2 not configured' }, 503);
  }
  const key = decodeURIComponent(path.replace(/^\/api\/media\//, '')).replace(/^\/+/, '');
  if (!key || key.includes('..') || key.includes('/') || key.length > 180) {
    return json({ ok: false, error: 'Bad key' }, 400);
  }

  const obj = await env.PHOTOS.get(key);
  if (!obj) return json({ ok: false, error: 'Not found' }, 404);

  const headers = new Headers();
  const ct = obj.httpMetadata?.contentType || 'image/jpeg';
  headers.set('Content-Type', ct);
  headers.set('Cache-Control', obj.httpMetadata?.cacheControl || 'public, max-age=31536000, immutable');
  headers.set('Access-Control-Allow-Origin', '*');
  if (obj.httpEtag) headers.set('ETag', obj.httpEtag);

  return new Response(obj.body, { status: 200, headers });
}

async function handleDeletePhoto(path, env) {
  const id = path.split('/').pop();
  if (env.PHOTOS && id) {
    const raw = decodeURIComponent(id);
    const candidates = [raw];
    if (!/\.[a-z0-9]+$/i.test(raw)) {
      candidates.push(`${raw}.jpg`, `${raw}.webp`, `${raw}.png`);
    }
    for (const key of candidates) {
      try { await env.PHOTOS.delete(key); } catch (_) { /* ignore */ }
    }
  }
  return json({ ok: true });
}

// ─── Helpers ─────────────────────────────────────────────

function parseProduct(row) {
  return {
    ...row,
    composition: JSON.parse(row.composition || '[]'),
    tags: JSON.parse(row.tags || '[]'),
    client_options: JSON.parse(row.client_options || '{}'),
    photos: JSON.parse(row.photos || '[]'),
    show_on_site: !!row.show_on_site
  };
}

// ─── Sprint 2: Dynamic Open Graph (product.html) ─────────

const SITE_ORIGIN_DEFAULT = 'https://vigsharm.ru';
/** Origin статики без петли Worker → GitHub Pages project site */
const STOREFRONT_ORIGIN_DEFAULT = 'https://stmzrun-dev.github.io/vigsharm-shop';

/** Только превьюеры/краулеры. Не трогаем in-app браузеры (иначе ломается CSS). */
const OG_BOT_UA_RE = /WhatsApp(?:\/|Bot)|facebookexternalhit|Facebot|Twitterbot|LinkedInBot|Slackbot|Discordbot|TelegramBot|vkShare|VKBot|Applebot|BingPreview|Embedly|Pinterest|Redditbot|SkypeUriPreview|Googlebot|bingbot|Yandex(?:Bot|Metrika|Images)|Baiduspider|DuckDuckBot|Bytespider|PetalBot|SemrushBot|AhrefsBot|ia_archiver|Slack-ImgProxy|meta-externalagent/i;

function isProductPagePath(path) {
  // /product.html?slug=...  — основной формат
  if (path === '/product.html' || path === '/product.html/') return true;
  // /p/slug.html  — короткий формат для мессенджеров (OG Plan Б)
  if (/^\/p\/[^/]+$/.test(path)) return true;
  return false;
}

/**
 * Извлекает slug из URL. Поддерживает два формата:
 *   /product.html?slug=mamina-gordost
 *   /p/mamina-gordost.html  (расширение .html обрезается)
 */
function extractSlug(url) {
  const path = url.pathname;
  // /p/slug.html → slug
  const pMatch = path.match(/^\/p\/(.+?)(?:\.html)?$/);
  if (pMatch) return decodeURIComponent(pMatch[1]).trim();
  // /product.html?slug=...
  return (url.searchParams.get('slug') || '').trim();
}

function siteOrigin(env) {
  return String(env.SITE_ORIGIN || SITE_ORIGIN_DEFAULT).replace(/\/$/, '');
}

function storefrontOrigin(env) {
  return String(env.STOREFRONT_ORIGIN || STOREFRONT_ORIGIN_DEFAULT).replace(/\/$/, '');
}

function isOgBot(request) {
  const ua = request.headers.get('User-Agent') || '';
  if (!ua) return false;
  return OG_BOT_UA_RE.test(ua);
}

function formatPriceRu(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('ru-RU');
}

function formatCompositionDesc(product) {
  let parts = product && product.composition;
  if (Array.isArray(parts)) {
    parts = parts.map((s) => String(s || '').trim()).filter(Boolean);
  } else {
    parts = String(parts || '')
      .split(/\n+|•|;/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (parts.length) return joinCompositionFragments(parts).join(' · ').slice(0, 300);
  const short = String(product?.short_description || product?.seo_description || '').trim();
  return short.slice(0, 300);
}

function productMainImage(product, env) {
  const candidates = [];
  if (product?.main_photo) candidates.push(product.main_photo);
  if (Array.isArray(product?.photos)) {
    for (const p of product.photos) {
      if (typeof p === 'string') candidates.push(p);
      else if (p && typeof p.url === 'string') candidates.push(p.url);
    }
  }
  for (const raw of candidates) {
    const u = String(raw || '').trim();
    if (!u || u.startsWith('data:')) continue;
    if (/^https?:\/\//i.test(u)) return u;
    if (u.startsWith('//')) return 'https:' + u;
    const path = u.replace(/^\.\//, '').replace(/^(\.\.\/)+/, '');
    if (path.startsWith('/')) return siteOrigin(env) + path;
    return siteOrigin(env) + '/' + path;
  }
  return siteOrigin(env) + '/images/hero-balloon-character-party.webp';
}

function buildOgFields(product, slug, env) {
  const origin = siteOrigin(env);
  const canonicalSlug = String(product?.slug || slug || '').trim();
  const pageUrl = canonicalSlug
    ? origin + '/product.html?slug=' + encodeURIComponent(canonicalSlug)
    : origin + '/product.html';
  const titleName = String(product?.title || 'Композиция из шаров').trim();
  const priceLabel = formatPriceRu(product?.price);
  const ogTitle = titleName + ' — ' + priceLabel + ' ₽ | VigSharm';
  const ogDescription = formatCompositionDesc(product)
    || 'Композиция из воздушных шаров с доставкой по Армавиру от студии VigSharm.';
  const ogImage = productMainImage(product, env);
  return { ogTitle, ogDescription, ogImage, pageUrl, titleName };
}

function setMetaContent(el, value) {
  el.setAttribute('content', value);
}

/** Повторяет логику vigIsStorefrontVisible из assets/site.js */
function isStorefrontVisible(product) {
  if (!product) return false;
  if (product.status && product.status !== 'published') return false;
  // show_on_site: null/'' → считаем видимым; 0/false → скрыт
  if (product.show_on_site == null || product.show_on_site === '') return true;
  return !!product.show_on_site;
}

function buildJsonLd(product, fields) {
  const { ogTitle, ogDescription, ogImage, pageUrl } = fields;
  const price = Number(product.price) || 0;
  const sku   = String(product.article || product.id || '').trim();
  const available = isStorefrontVisible(product)
    ? 'https://schema.org/InStock'
    : 'https://schema.org/PreOrder';
  const expire = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    'name': String(product.title || '').trim(),
    'image': ogImage,
    'description': ogDescription,
    'sku': sku,
    'brand': { '@type': 'Brand', 'name': 'Вигшарм' },
    'offers': {
      '@type': 'Offer',
      'url': pageUrl,
      'price': price,
      'priceCurrency': 'RUB',
      'availability': available,
      'priceValidUntil': expire,
      'seller': { '@type': 'Organization', 'name': 'Вигшарм' }
    }
  });
}

/** Относительные ссылки меню/карточек → абсолютные на боевой домен. */
function absolutizeSiteHref(href, env) {
  const t = String(href || '').trim();
  if (!t) return href;
  if (
    t.startsWith('#')
    || t.startsWith('mailto:')
    || t.startsWith('tel:')
    || t.startsWith('javascript:')
    || t.startsWith('data:')
  ) {
    return href;
  }
  if (/^https?:\/\//i.test(t) || t.startsWith('//')) return href;
  try {
    return new URL(t, siteOrigin(env) + '/').href;
  } catch (_) {
    return href;
  }
}

function stripHopHeaders(res) {
  res.headers.delete('content-encoding');
  res.headers.delete('content-length');
  res.headers.set('Content-Type', 'text/html; charset=utf-8');
}

/**
 * Shell HTML всегда с github.io (другой host → нет петли Worker).
 * Для людей: <base> на github.io, чтобы CSS/JS не зависели от CF-прокси apex,
 * а <a href> переписываем на vigsharm.ru.
 */
async function fetchProductShell(request, env, url) {
  const origin = storefrontOrigin(env);
  const target = origin + '/product.html' + (url.search || '');
  const headers = new Headers();
  const ua = request.headers.get('User-Agent');
  const accept = request.headers.get('Accept');
  const acceptLang = request.headers.get('Accept-Language');
  if (ua) headers.set('User-Agent', ua);
  if (accept) headers.set('Accept', accept);
  if (acceptLang) headers.set('Accept-Language', acceptLang);
  headers.set('Accept-Encoding', 'identity');

  return fetch(target, {
    method: 'GET',
    headers,
    redirect: 'follow',
    cf: { cacheTtl: 120, cacheEverything: true }
  });
}

function rewriteHumanProductHtml(response, env) {
  const staticBase = storefrontOrigin(env) + '/';
  return new HTMLRewriter()
    .on('head', {
      element(el) {
        el.prepend('<base href="' + staticBase + '">', { html: true });
      }
    })
    .on('a[href]', {
      element(el) {
        const href = el.getAttribute('href');
        const next = absolutizeSiteHref(href, env);
        if (next && next !== href) el.setAttribute('href', next);
      }
    })
    .transform(response);
}

function rewriteProductOg(response, fields, product) {
  const { ogTitle, ogDescription, ogImage, pageUrl } = fields;
  const jsonLd = buildJsonLd(product, fields);
  const price  = Number(product.price) || 0;
  const imgAlt = String(product.title || '').trim();

  // Теги, которых нет в статическом product.html — инжектируем в конец <head>
  const extraMeta = [
    `<meta property="og:image:alt" content="${escAttr(imgAlt)}"/>`,
    `<meta property="product:price:amount" content="${price}"/>`,
    `<meta property="product:price:currency" content="RUB"/>`,
    `<script type="application/ld+json">${jsonLd}</script>`,
  ].join('\n');

  return new HTMLRewriter()
    .on('head', {
      element(el) {
        el.append(extraMeta, { html: true });
      }
    })
    .on('title', {
      element(el) {
        el.setInnerContent(ogTitle);
      }
    })
    .on('meta[name="description"]', {
      element(el) { setMetaContent(el, ogDescription); }
    })
    .on('meta[property="og:title"]', {
      element(el) { setMetaContent(el, ogTitle); }
    })
    .on('meta[property="og:description"]', {
      element(el) { setMetaContent(el, ogDescription); }
    })
    .on('meta[property="og:image"]', {
      element(el) { setMetaContent(el, ogImage); }
    })
    .on('meta[property="og:url"]', {
      element(el) { setMetaContent(el, pageUrl); }
    })
    .on('meta[property="og:type"]', {
      element(el) { setMetaContent(el, 'product'); }
    })
    .on('meta[property="og:image:width"]', {
      element(el) { el.remove(); }
    })
    .on('meta[property="og:image:height"]', {
      element(el) { el.remove(); }
    })
    .on('meta[property="og:image:type"]', {
      element(el) {
        const lower = ogImage.toLowerCase();
        if (lower.includes('.png')) setMetaContent(el, 'image/png');
        else if (lower.includes('.jpg') || lower.includes('.jpeg')) setMetaContent(el, 'image/jpeg');
        else if (lower.includes('.webp')) setMetaContent(el, 'image/webp');
        else el.remove();
      }
    })
    .on('link[rel="canonical"]', {
      element(el) { el.setAttribute('href', pageUrl); }
    })
    .transform(response);
}

/** Экранирует значения для HTML-атрибутов */
function escAttr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function handleProductPageOg(request, env, url) {
  // Люди: HTML с github.io + base на статику GH + ссылки на vigsharm.ru.
  // Не ходим на vigsharm.ru за CSS (избегаем SSL/прокси-петли на apex).
  if (!isOgBot(request)) {
    const shell = await fetchProductShell(request, env, url);
    const out = new Response(shell.body, {
      status: shell.status,
      statusText: shell.statusText,
      headers: shell.headers
    });
    stripHopHeaders(out);
    out.headers.set('X-Vig-OG', 'passthrough');
    out.headers.set('Cache-Control', 'public, max-age=60');
    return rewriteHumanProductHtml(out, env);
  }

  // Поддерживаем оба формата URL:
  //   /product.html?slug=mamina-gordost   (основной)
  //   /p/mamina-gordost.html              (короткий для мессенджеров)
  const slug = extractSlug(url);
  const productPromise = slug
    ? getProductBySlugOrId(env, slug).catch((e) => {
        console.error('OG product lookup failed', e);
        return null;
      })
    : Promise.resolve(null);

  // Для /p/ формата тянем shell с /product.html (там правильный HTML-шаблон).
  const shellUrl = new URL(url.href);
  if (/^\/p\//.test(url.pathname)) {
    shellUrl.pathname = '/product.html';
    shellUrl.searchParams.set('slug', slug);
  }

  const [shell, product] = await Promise.all([
    fetchProductShell(request, env, shellUrl),
    productPromise
  ]);

  // Черновики / скрытые товары — дефолтные OG из shell (без утечки данных).
  if (!isStorefrontVisible(product)) {
    const out = new Response(shell.body, shell);
    stripHopHeaders(out);
    out.headers.set('X-Vig-OG', product ? 'draft' : 'fallback');
    out.headers.set('Cache-Control', 'public, max-age=60');
    return out;
  }

  const fields = buildOgFields(product, slug, env);
  const base = new Response(shell.body, {
    status: shell.status,
    statusText: shell.statusText,
    headers: shell.headers
  });
  stripHopHeaders(base);
  base.headers.set('Cache-Control', 'public, max-age=300');
  base.headers.set('X-Vig-OG', 'rewritten');

  return rewriteProductOg(base, fields, product);
}

// ─── Storefront orders ───────────────────────────────────

async function ensureOrdersTable(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    public_code TEXT NOT NULL,
    product_id TEXT,
    product_slug TEXT,
    product_title TEXT,
    product_sku TEXT,
    quantity INTEGER DEFAULT 1,
    digit TEXT,
    digit2 TEXT,
    digit_delta INTEGER DEFAULT 0,
    inscription TEXT,
    fulfillment TEXT,
    address TEXT,
    order_date TEXT,
    order_time TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    total INTEGER DEFAULT 0,
    price_from INTEGER DEFAULT 0,
    message TEXT,
    status TEXT DEFAULT 'new',
    ip TEXT,
    created_at TEXT,
    updated_at TEXT
  )`).run();
}

function normalizeRuPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 11 && digits[0] === '8') digits = '7' + digits.slice(1);
  if (digits.length === 10) digits = '7' + digits;
  if (digits.length === 11 && digits[0] === '7') return digits;
  return null;
}

function shortOrderCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  let out = '';
  for (let i = 0; i < 4; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function formatRuPhone(digits) {
  if (!digits || digits.length !== 11) return digits || '';
  return '+7 ' + digits.slice(1, 4) + ' ' + digits.slice(4, 7) + '-' + digits.slice(7, 9) + '-' + digits.slice(9);
}

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP')
    || (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim()
    || 'unknown';
}

function orderNotifyText(order) {
  const phoneNice = formatRuPhone(order.customer_phone);
  return [
    'Новая заявка #' + order.public_code,
    order.customer_name ? ('Имя: ' + order.customer_name) : '',
    'Телефон: ' + phoneNice,
    '',
    order.message || ''
  ].filter(Boolean).join('\n').slice(0, 3900);
}

function splitSecretList(raw) {
  return String(raw || '').split(/[,;\s]+/).map((id) => id.trim()).filter(Boolean);
}

async function telegramChatIdFromUpdates(token) {
  const res = await fetch('https://api.telegram.org/bot' + token + '/getUpdates?limit=20');
  if (!res.ok) return '';
  const data = await res.json().catch(() => null);
  const updates = (data && data.ok && Array.isArray(data.result)) ? data.result : [];
  for (let i = updates.length - 1; i >= 0; i--) {
    const chat = updates[i] && (updates[i].message || updates[i].my_chat_member || updates[i].edited_message);
    const id = chat && chat.chat && chat.chat.id;
    if (id) return String(id);
  }
  return '';
}

async function notifyTelegram(env, order) {
  const tokens = splitSecretList(env.TELEGRAM_BOT_TOKEN);
  let chatIds = splitSecretList(env.TELEGRAM_CHAT_ID);
  if (!tokens.length) return { ok: false, skipped: true };
  if (!chatIds.length) {
    chatIds = [];
    for (const token of tokens) {
      const id = await telegramChatIdFromUpdates(token).catch(() => '');
      chatIds.push(id || '');
    }
  }
  if (chatIds.every((id) => !id)) return { ok: false, skipped: true };
  const text = orderNotifyText(order);
  let anyOk = false;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const chatId = chatIds[i] || chatIds[0];
    if (!token || !chatId) continue;
    try {
      const res = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true
        })
      });
      if (res.ok) anyOk = true;
      else console.error('Telegram notify failed', chatId, res.status, await res.text().catch(() => ''));
    } catch (e) {
      console.error('Telegram notify error', chatId, e);
    }
  }
  return { ok: anyOk };
}

async function notifyMax(env, order) {
  const token = String(env.MAX_BOT_TOKEN || '').trim();
  const userId = String(env.MAX_USER_ID || env.MAX_CHAT_ID || '').trim();
  if (!token || !userId) return { ok: false, skipped: true };
  const asChat = userId.startsWith('-') || (env.MAX_CHAT_ID && String(env.MAX_CHAT_ID) === userId);
  const url = 'https://platform-api2.max.ru/messages?' + (asChat
    ? ('chat_id=' + encodeURIComponent(userId))
    : ('user_id=' + encodeURIComponent(userId)));
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: orderNotifyText(order),
        notify: true
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error('MAX notify failed', res.status, errText);
      return { ok: false, status: res.status };
    }
    return { ok: true };
  } catch (e) {
    console.error('MAX notify error', e);
    return { ok: false, error: e.message };
  }
}

async function notifyShop(env, order) {
  const tg = await notifyTelegram(env, order);
  if (tg.ok) return tg;
  return notifyMax(env, order);
}

async function handleCreateOrder(request, env) {
  await ensureOrdersTable(env);
  let data;
  try {
    data = await request.json();
  } catch (e) {
    return json({ ok: false, error: 'Некорректные данные' }, 400);
  }
  if (String(data.website || data.hp || '').trim()) {
    return json({ ok: true, code: 'OK' });
  }
  const phone = normalizeRuPhone(data.customer_phone || data.phone);
  if (!phone) return json({ ok: false, error: 'Укажите телефон в формате +7 …' }, 400);
  const fulfillment = String(data.fulfillment || '');
  if (!['pickup', 'armavir', 'nearby'].includes(fulfillment)) {
    return json({ ok: false, error: 'Выберите способ получения' }, 400);
  }
  const title = String(data.product_title || data.title || '').trim();
  if (!title) return json({ ok: false, error: 'Нет названия композиции' }, 400);
  const orderDate = String(data.order_date || '').trim();
  const orderTime = String(data.order_time || '').trim();
  if (!orderDate || !orderTime) return json({ ok: false, error: 'Укажите дату и время' }, 400);

  const ip = clientIp(request);
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const counted = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM orders WHERE ip = ? AND created_at > ?'
  ).bind(ip, hourAgo).first();
  if ((counted && counted.n) >= 5) {
    return json({ ok: false, error: 'Слишком много заявок. Позвоните нам или напишите в WhatsApp.' }, 429);
  }

  const id = crypto.randomUUID();
  const publicCode = shortOrderCode();
  const now = new Date().toISOString();
  const name = String(data.customer_name || data.name || '').trim().slice(0, 80);
  const message = String(data.message || '').trim().slice(0, 4000);
  const total = Number(data.total);
  const row = {
    id,
    public_code: publicCode,
    product_id: d1(data.product_id),
    product_slug: d1(data.product_slug || data.slug),
    product_title: title.slice(0, 180),
    product_sku: d1(data.product_sku || data.sku),
    quantity: Math.max(1, Math.min(100, Number(data.quantity) || 1)),
    digit: d1(data.digit),
    digit2: d1(data.digit2),
    digit_delta: Number(data.digit_delta) || 0,
    inscription: d1(String(data.inscription || '').slice(0, 60)),
    fulfillment,
    address: d1(String(data.address || '').slice(0, 140)),
    order_date: orderDate.slice(0, 16),
    order_time: orderTime.slice(0, 40),
    customer_name: d1(name),
    customer_phone: phone,
    total: Number.isFinite(total) ? Math.round(total) : 0,
    price_from: data.price_from ? 1 : 0,
    message: d1(message),
    status: 'new',
    ip: d1(ip),
    created_at: now,
    updated_at: now
  };

  await env.DB.prepare(`INSERT INTO orders (
    id, public_code, product_id, product_slug, product_title, product_sku, quantity,
    digit, digit2, digit_delta, inscription, fulfillment, address, order_date, order_time,
    customer_name, customer_phone, total, price_from, message, status, ip, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(
    row.id, row.public_code, row.product_id, row.product_slug, row.product_title, row.product_sku, row.quantity,
    row.digit, row.digit2, row.digit_delta, row.inscription, row.fulfillment, row.address, row.order_date, row.order_time,
    row.customer_name, row.customer_phone, row.total, row.price_from, row.message, row.status, row.ip, row.created_at, row.updated_at
  ).run();

  const notified = await notifyShop(env, row);
  return json({ ok: true, code: publicCode, notified: !!notified.ok });
}

async function handleListOrders(env) {
  await ensureOrdersTable(env);
  const { results } = await env.DB.prepare(
    'SELECT id, public_code, product_id, product_slug, product_title, product_sku, quantity, digit, digit2, inscription, fulfillment, address, order_date, order_time, customer_name, customer_phone, total, price_from, message, status, created_at FROM orders ORDER BY created_at DESC LIMIT 150'
  ).all();
  return json({ ok: true, orders: results || [] });
}

async function handleOrderStatus(path, request, env) {
  await ensureOrdersTable(env);
  const id = path.split('/')[3];
  let data;
  try { data = await request.json(); } catch (e) {
    return json({ ok: false, error: 'Некорректные данные' }, 400);
  }
  const status = String(data.status || '');
  if (!['new', 'called', 'confirmed', 'cancelled'].includes(status)) {
    return json({ ok: false, error: 'Неизвестный статус' }, 400);
  }
  const now = new Date().toISOString();
  await env.DB.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').bind(status, now, id).run();
  return json({ ok: true });
}

const PRICE_LIST_SEED = [
  ['latex', 'latex', 1, 'Латексный шар', 140, 0, '', 'Шары поштучно', 'Латексный шар', ''],
  ['print', 'latex', 2, 'Шар с рисунком', 140, 0, '', 'Шары поштучно', 'Шар с рисунком', ''],
  ['confetti', 'latex', 3, 'Шар с конфетти', 180, 0, '', 'Шары поштучно', 'Шар с конфетти', ''],
  ['chrome', 'latex', 4, 'Шар хром', 180, 0, '', 'Шары поштучно', 'Шар хром', ''],
  ['agate', 'latex', 5, 'Шары Super Agate', 200, 0, '', 'Шары поштучно', 'Шары Super Agate', ''],
  ['brush', 'latex', 6, 'Шары Браш', 150, 0, '', 'Шары поштучно', 'Шары Браш', ''],
  ['float', 'latex', 7, 'Парящий шар', 250, 0, '', 'Шары поштучно', 'Парящие шары', 'леска, грузик и мелкие шарики'],
  ['double', 'latex', 8, 'Дабл стафф', 220, 0, '', 'Шары поштучно', 'Дабл стафф', 'стекло или конфетти между слоями'],
  ['led', 'latex', 9, 'Светящийся шар', 200, 0, '', 'Шары поштучно', 'Светящиеся шары', 'летает 8–12 часов'],
  ['foil-round', 'foil', 1, 'Круг, звезда или сердце', 300, 0, '', 'Шары поштучно', 'Круг, звезда или сердце', ''],
  ['foil-text', 'foil', 2, 'С надписью', 400, 0, '', 'Шары поштучно', 'С надписью', ''],
  ['foil-figure', 'foil', 3, 'Фольгированная фигура', 500, 1, '', 'Шары поштучно', 'Фольгированная фигура', ''],
  ['walker', 'foil', 4, 'Ходячая фигура', 300, 1, '', 'Шары поштучно', 'Ходячая фигура', ''],
  ['digit', 'foil', 5, 'Фольгированная цифра', 900, 0, '', 'Шары поштучно', 'Фольгированная цифра', ''],
  ['figure', 'special', 1, 'Фигура из шаров', 100, 1, '', 'Фигуры из шаров', 'Фигура из шаров', ''],
  ['flower', 'special', 2, 'Цветок из шаров', 80, 1, '', 'Цветы из шаров', 'Цветок из шаров', ''],
  ['gender', 'special', 3, 'Гендерный шар', 2000, 0, '', '', 'gendernyy-shar', 'Коробки, баблс и сюрпризы'],
  ['devichnik', 'special', 4, 'Шар на девичник', 2500, 0, '', '', 'devichnik-s-familiej', ''],
  ['surprise', 'special', 5, 'Шар-сюрприз', 1000, 1, '', 'Шар-сюрприз', 'Шар-сюрприз', ''],
  ['kraft', 'special', 6, 'Крафтовый букет', 1000, 1, '', 'Крафтовый букет', 'Крафтовый букет', ''],
  ['box', 'special', 7, 'Коробка-сюрприз', 1700, 0, '', 'Коробка-сюрприз', 'Коробка-сюрприз', ''],
  ['bubble', 'special', 8, 'Баблс с наполнением и надписью', 1600, 0, '', 'Шары поштучно', 'Баблс с наполнением и надписью', ''],
  ['glass-bubble', 'special', 9, 'Стеклянный баблс с надписью', 2000, 0, '', 'Шары поштучно', 'Стеклянный баблс с надписью', ''],
  ['arch-classic', 'decor', 1, 'Классическая арка', 650, 0, '/м', 'Арки', 'Классическая арка', ''],
  ['arch-organic', 'decor', 2, 'Разнокалиберная арка', 1200, 0, '/м', 'Арки', 'Разнокалиберная арка', '']
];

async function ensurePriceListTable(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS price_list (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    title TEXT NOT NULL,
    price INTEGER NOT NULL DEFAULT 0,
    price_from INTEGER NOT NULL DEFAULT 0,
    unit TEXT DEFAULT '',
    catalog_category TEXT DEFAULT '',
    catalog_query TEXT DEFAULT '',
    subhead TEXT DEFAULT '',
    updated_at TEXT
  )`).run();
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM price_list').first();
  const now = new Date().toISOString();
  if (!(Number(row?.n) > 0)) {
    for (const item of PRICE_LIST_SEED) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO price_list
          (id, group_id, sort_order, title, price, price_from, unit, catalog_category, catalog_query, subhead, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(...item, now).run();
    }
  }
  await env.DB.prepare(
    `INSERT OR IGNORE INTO price_list
      (id, group_id, sort_order, title, price, price_from, unit, catalog_category, catalog_query, subhead, updated_at)
     VALUES ('float', 'latex', 7, 'Парящий шар', 250, 0, '', 'Шары поштучно', 'Парящие шары', 'леска, грузик и мелкие шарики', ?)`
  ).bind(now).run();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO price_list
      (id, group_id, sort_order, title, price, price_from, unit, catalog_category, catalog_query, subhead, updated_at)
     VALUES ('double', 'latex', 8, 'Дабл стафф', 220, 0, '', 'Шары поштучно', 'Дабл стафф', 'стекло или конфетти между слоями', ?)`
  ).bind(now).run();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO price_list
      (id, group_id, sort_order, title, price, price_from, unit, catalog_category, catalog_query, subhead, updated_at)
     VALUES ('led', 'latex', 9, 'Светящийся шар', 200, 0, '', 'Шары поштучно', 'Светящиеся шары', 'летает 8–12 часов', ?)`
  ).bind(now).run();
  await env.DB.prepare(
    `INSERT OR IGNORE INTO price_list
      (id, group_id, sort_order, title, price, price_from, unit, catalog_category, catalog_query, subhead, updated_at)
     VALUES ('devichnik', 'special', 4, 'Шар на девичник', 2500, 0, '', '', 'devichnik-s-familiej', '', ?)`
  ).bind(now).run();
}

function parsePriceRow(row) {
  return {
    id: row.id,
    group_id: row.group_id,
    sort_order: Number(row.sort_order) || 0,
    title: row.title,
    price: Number(row.price) || 0,
    price_from: Number(row.price_from) ? 1 : 0,
    unit: row.unit || '',
    catalog_category: row.catalog_category || '',
    catalog_query: row.catalog_query || '',
    subhead: row.subhead || '',
    updated_at: row.updated_at || ''
  };
}

async function handleGetPriceList(env) {
  await ensurePriceListTable(env);
  const { results } = await env.DB.prepare(
    'SELECT * FROM price_list ORDER BY group_id, sort_order, id'
  ).all();
  return json({ ok: true, items: (results || []).map(parsePriceRow) });
}

async function handlePutPriceList(request, env) {
  await ensurePriceListTable(env);
  let data;
  try { data = await request.json(); } catch (e) {
    return json({ ok: false, error: 'Некорректные данные' }, 400);
  }
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) return json({ ok: false, error: 'Пустой список' }, 400);
  const now = new Date().toISOString();
  for (const raw of items) {
    const id = String(raw.id || '').trim();
    if (!id) continue;
    const price = Math.max(0, Math.round(Number(raw.price) || 0));
    const priceFrom = raw.price_from ? 1 : 0;
    await env.DB.prepare(
      'UPDATE price_list SET price = ?, price_from = ?, updated_at = ? WHERE id = ?'
    ).bind(price, priceFrom, now, id).run();
  }
  const { results } = await env.DB.prepare(
    'SELECT * FROM price_list ORDER BY group_id, sort_order, id'
  ).all();
  return json({ ok: true, items: (results || []).map(parsePriceRow) });
}

const DELIVERY_DEFAULTS = { city: 200, nearby: 200, nearby_from: 1 };

async function ensureDeliverySettings(env) {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT
  )`).run();
  const now = new Date().toISOString();
  for (const [key, value] of Object.entries({
    delivery_city: String(DELIVERY_DEFAULTS.city),
    delivery_nearby: String(DELIVERY_DEFAULTS.nearby),
    delivery_nearby_from: String(DELIVERY_DEFAULTS.nearby_from)
  })) {
    await env.DB.prepare(
      'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)'
    ).bind(key, value, now).run();
  }
}

function parseDeliverySettings(rows) {
  const map = {};
  (rows || []).forEach((r) => { map[r.key] = r.value; });
  const city = Math.max(0, Math.round(Number(map.delivery_city)));
  const nearby = Math.max(0, Math.round(Number(map.delivery_nearby)));
  return {
    city: Number.isFinite(city) && map.delivery_city != null ? city : DELIVERY_DEFAULTS.city,
    nearby: Number.isFinite(nearby) && map.delivery_nearby != null ? nearby : DELIVERY_DEFAULTS.nearby,
    nearby_from: map.delivery_nearby_from === '0' ? 0 : 1
  };
}

async function readDelivery(env) {
  await ensureDeliverySettings(env);
  const { results } = await env.DB.prepare(
    "SELECT key, value FROM site_settings WHERE key LIKE 'delivery_%'"
  ).all();
  return parseDeliverySettings(results);
}

async function handleGetDelivery(env) {
  const d = await readDelivery(env);
  return json({ ok: true, ...d });
}

async function handlePutDelivery(request, env) {
  await ensureDeliverySettings(env);
  let data;
  try { data = await request.json(); } catch (e) {
    return json({ ok: false, error: 'Некорректные данные' }, 400);
  }
  const city = Math.max(0, Math.round(Number(data.city)));
  const nearby = Math.max(0, Math.round(Number(data.nearby)));
  if (!Number.isFinite(city) || !Number.isFinite(nearby)) {
    return json({ ok: false, error: 'Укажите числа' }, 400);
  }
  const nearbyFrom = data.nearby_from ? 1 : 0;
  const now = new Date().toISOString();
  const pairs = [
    ['delivery_city', String(city)],
    ['delivery_nearby', String(nearby)],
    ['delivery_nearby_from', String(nearbyFrom)]
  ];
  for (const [key, value] of pairs) {
    await env.DB.prepare(
      `INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    ).bind(key, value, now).run();
  }
  return json({ ok: true, city, nearby, nearby_from: nearbyFrom });
}

const HOLIDAY_SEASONS = ['none', 'valentine', 'defender', 'womens', 'victory', 'grad', 'school', 'teacher', 'halloween', 'newyear'];

function normalizeHoliday(value) {
  const season = String(value || '').trim();
  return HOLIDAY_SEASONS.includes(season) ? season : 'none';
}

async function readHoliday(env) {
  await ensureDeliverySettings(env);
  const row = await env.DB.prepare(
    "SELECT value FROM site_settings WHERE key = 'holiday_season'"
  ).first();
  return normalizeHoliday(row && row.value);
}

async function handleGetSeason(env) {
  const season = await readHoliday(env);
  return new Response(JSON.stringify({ ok: true, season }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

async function handlePutSeason(request, env) {
  await ensureDeliverySettings(env);
  let data;
  try { data = await request.json(); } catch (e) {
    return json({ ok: false, error: 'Некорректные данные' }, 400);
  }
  const season = normalizeHoliday(data.season);
  if (data.season != null && !HOLIDAY_SEASONS.includes(String(data.season).trim())) {
    return json({ ok: false, error: 'Неизвестный праздник' }, 400);
  }
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO site_settings (key, value, updated_at) VALUES ('holiday_season', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).bind(season, now).run();
  return json({ ok: true, season });
}

function compositionLines(raw) {
  if (Array.isArray(raw)) return raw.map((x) => String(x || '').trim()).filter(Boolean);
  if (typeof raw !== 'string') return [];
  const t = raw.trim();
  if (t.startsWith('[')) {
    try {
      const parsed = JSON.parse(t);
      if (Array.isArray(parsed)) return compositionLines(parsed);
    } catch (e) { /* text */ }
  }
  return t.split(/\n+/).map((x) => x.trim()).filter(Boolean);
}

function matchCompositionLine(line) {
  let s = String(line || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  if (/гирлянд|фотозон|мольберт|лестниц|табличк/.test(s)) return null;
  if (/\bарк/.test(s)) return null;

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
    [/латекс/, 'latex'],
    [/гелиев/, 'latex']
  ];
  for (const [re, id] of rules) {
    if (re.test(s)) return { id, qty };
  }
  return null;
}

function productRepriceDelta(product, deltas) {
  const lines = compositionLines(product.composition);
  let add = 0;
  const hits = [];
  for (const line of lines) {
    const hit = matchCompositionLine(line);
    if (!hit) continue;
    const d = Number(deltas[hit.id] || 0);
    if (!d) continue;
    const part = d * hit.qty;
    add += part;
    hits.push({ id: hit.id, qty: hit.qty, delta: part, line });
  }
  const oldPrice = Number(product.price) || 0;
  const newPrice = Math.max(0, Math.round(oldPrice + add));
  return { add, hits, oldPrice, newPrice };
}

async function handleRepriceFromList(request, env) {
  let data;
  try { data = await request.json(); } catch (e) {
    return json({ ok: false, error: 'Некорректные данные' }, 400);
  }
  const rawDeltas = data && typeof data.deltas === 'object' ? data.deltas : {};
  const deltas = {};
  for (const [id, val] of Object.entries(rawDeltas)) {
    const n = Math.round(Number(val) || 0);
    if (!n || Math.abs(n) > 20000) continue;
    deltas[id] = n;
  }
  if (!Object.keys(deltas).length) {
    return json({ ok: true, changed: [], count: 0, applied: false });
  }

  const { results } = await env.DB.prepare(
    'SELECT id, title, article, price, composition, budget, status FROM products'
  ).all();
  const changed = [];
  for (const row of results || []) {
    const r = productRepriceDelta(row, deltas);
    if (!r.add) continue;
    changed.push({
      id: row.id,
      title: row.title,
      article: row.article,
      status: row.status,
      old_price: r.oldPrice,
      new_price: r.newPrice,
      add: r.add,
      hits: r.hits
    });
  }

  if (data.apply) {
    const now = new Date().toISOString();
    for (const row of changed) {
      await env.DB.prepare(
        'UPDATE products SET price = ?, budget = ?, updated_at = ? WHERE id = ?'
      ).bind(row.new_price, budgetFromPrice(row.new_price), now, row.id).run();
    }
  }

  return json({
    ok: true,
    applied: !!data.apply,
    count: changed.length,
    changed: changed.slice(0, 80)
  });
}

async function startAiFillJob(env, kind, payload) {
  if (!env.AI_FILL_JOBS) {
    return json({ ok: false, error: 'Фоновое заполнение не настроено' }, 500);
  }
  const id = crypto.randomUUID();
  const stub = env.AI_FILL_JOBS.get(env.AI_FILL_JOBS.idFromName(id));
  const started = await stub.fetch('https://ai-fill-job/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, kind, payload })
  });
  if (!started.ok) {
    return json({ ok: false, error: 'Не удалось запустить ИИ' }, 500);
  }
  return json({ ok: true, job_id: id, status: 'processing' });
}

async function handleAiFillJobStatus(path, env) {
  const id = decodeURIComponent(path.split('/').pop() || '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return json({ ok: false, error: 'Нет задачи' }, 400);
  }
  if (!env.AI_FILL_JOBS) {
    return json({ ok: false, error: 'Фоновое заполнение не настроено' }, 500);
  }
  const stub = env.AI_FILL_JOBS.get(env.AI_FILL_JOBS.idFromName(id));
  const res = await stub.fetch('https://ai-fill-job/status');
  const data = await res.json().catch(() => ({}));
  if (data.status === 'missing') {
    return json({ ok: false, status: 'missing', error: 'Задача не найдена' }, 404);
  }
  return json(data);
}

async function runAiFillJob(kind, payload, env) {
  if (kind === 'read-foil-digits') return runReadFoilDigits(payload, env, AI_JOB_DIGITS_MS);
  if (kind === 'detect-character') return runDetectCharacter(payload, env, AI_JOB_CHAR_MS);
  if (kind === 'generate-card') return runGenerateCard(payload, env, AI_JOB_CARD_MS);
  return json({ ok: false, error: 'Неизвестная задача ИИ' }, 400);
}

export class AiFillJob {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/start' && request.method === 'POST') {
      const body = await request.json();
      await this.ctx.storage.put('job', {
        id: body.id,
        kind: body.kind,
        payload: body.payload || {},
        status: 'queued',
        created: Date.now()
      });
      await this.ctx.storage.setAlarm(Date.now());
      return Response.json({ ok: true });
    }
    if (url.pathname === '/status') {
      const job = await this.ctx.storage.get('job');
      if (!job) return Response.json({ ok: false, status: 'missing', error: 'Задача не найдена' });
      if (job.status === 'done') return Response.json({ ok: true, status: 'done', ...(job.result || {}) });
      if (job.status === 'failed') {
        return Response.json({ ok: false, status: 'failed', error: job.error || 'ИИ не ответил' });
      }
      return Response.json({ ok: true, status: job.status || 'processing' });
    }
    return new Response('not found', { status: 404 });
  }

  async alarm() {
    const job = await this.ctx.storage.get('job');
    if (!job || job.status === 'done' || job.status === 'failed') return;
    job.status = 'processing';
    job.started = Date.now();
    await this.ctx.storage.put('job', job);
    try {
      const resp = await runAiFillJob(job.kind, job.payload || {}, this.env);
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        job.status = 'failed';
        job.error = data.error || 'ИИ не ответил';
      } else {
        job.status = 'done';
        job.result = data;
        job.error = '';
      }
    } catch (e) {
      const timedOut = e?.name === 'TimeoutError' || e?.name === 'AbortError';
      job.status = 'failed';
      job.error = timedOut
        ? 'ИИ не ответил вовремя (таймаут). Нажмите ещё раз через несколько секунд.'
        : (e?.message || String(e));
    }
    job.finished = Date.now();
    await this.ctx.storage.put('job', job);
  }
}


