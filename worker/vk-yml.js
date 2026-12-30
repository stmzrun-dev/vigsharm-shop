// Публичный YML-фид композиций для импорта в товары сообщества ВК.
// Поштучные шары и одноцветные сердца/звёзды по 300 ₽ не выгружаем.

import { joinCompositionFragments } from './composition-join.js';

const UNIT_SUBCATS = [
  'Латексные шары', 'Кристалл Ассорти', 'Металлик Ассорти',
  'Пастель MACARON Ассорти', 'Пастель Ассорти', 'Сердце Ассорти',
  'Шары с рисунком', 'Фольгированные фигуры', 'Ходячие фигуры',
  'Круги, звёзды и сердца', 'Шары с конфетти', 'Шары хром', 'Шары Браш', 'Шары Brush',
  'Дабл стафф', 'Шары Super Agate', 'Шары Bubble', 'Парящие шары', 'Светящиеся шары',
  'Фольгированные цифры', 'Именные шары'
];

function clientOptionsOf(product) {
  let opts = product && product.client_options;
  if (typeof opts === 'string') {
    try { opts = JSON.parse(opts || '{}'); } catch { opts = {}; }
  }
  return opts && typeof opts === 'object' ? opts : {};
}

function tagsOf(product) {
  let tags = product.tags;
  if (typeof tags === 'string') {
    try { tags = JSON.parse(tags || '[]'); } catch { tags = []; }
  }
  return [product.category].concat(Array.isArray(tags) ? tags : []).filter(Boolean);
}

function isUnitProduct(product) {
  const opts = clientOptionsOf(product);
  const tags = tagsOf(product);
  const cat = String(product.category || '');
  return product.scene === 'unit_balloon'
    || cat === 'Шары поштучно'
    || !!opts.unit_type
    || UNIT_SUBCATS.includes(cat)
    || tags.includes('Шары поштучно');
}

function isShapeAssort(product) {
  if (Number(product.price) !== 300) return false;
  const tags = tagsOf(product);
  const opts = clientOptionsOf(product);
  if (!tags.includes('Круги, звёзды и сердца') && opts.unit_type !== 'shapes') return false;
  const title = String(product.title || '').toLowerCase().replace(/ё/g, 'е');
  return title.startsWith('сердце ') || title.startsWith('звезда ');
}

function xml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripMarkup(value) {
  return String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clip(text, max) {
  const s = stripMarkup(text);
  if (s.length <= max) return s;
  return s.slice(0, Math.max(0, max - 1)).trim() + '…';
}

function productUrl(product, env) {
  const origin = String(env.SITE_ORIGIN || 'https://vigsharm.ru').replace(/\/$/, '');
  const slug = String(product.slug || product.id || '').trim();
  if (!slug) return origin + '/catalog.html';
  return origin + '/product.html?slug=' + encodeURIComponent(slug);
}

function httpUrl(raw) {
  const s = typeof raw === 'string' ? raw : (raw && raw.url) || '';
  if (/^https:\/\//i.test(s)) return s;
  // Относительные пути сайта → абсолютный URL для ВК.
  if (s.startsWith('preview/') || s.startsWith('images/')) return 'https://vigsharm.ru/' + s;
  if (s.startsWith('/preview/') || s.startsWith('/images/')) return 'https://vigsharm.ru' + s;
  return '';
}

function isVkPicture(url) {
  if (!url) return false;
  if (/\.webp(?:$|\?)/i.test(url)) return false;
  if (/\.svg(?:$|\?)/i.test(url)) return false;
  return /^https:\/\//i.test(url);
}

function pictureUrls(product) {
  const out = [];
  const seen = new Set();
  const add = (raw) => {
    const url = httpUrl(raw);
    if (!isVkPicture(url) || seen.has(url)) return;
    seen.add(url);
    out.push(url);
  };
  add(product.main_photo);
  const photos = Array.isArray(product.photos) ? product.photos : [];
  for (const photo of photos) add(photo);
  return out.slice(0, 5);
}

function compositionLines(product) {
  let composition = product.composition;
  if (typeof composition === 'string') {
    try { composition = JSON.parse(composition); } catch { composition = []; }
  }
  return Array.isArray(composition) ? joinCompositionFragments(composition.map(stripMarkup).filter(Boolean)) : [];
}

function offerDescription(product) {
  const parts = [];
  const short = stripMarkup(product.short_description);
  const full = stripMarkup(product.full_description);
  if (short) parts.push(short);
  if (full && full !== short) parts.push(full);
  const lines = compositionLines(product);
  if (lines.length) parts.push('Состав: ' + lines.join(', '));
  parts.push('Заказ в сообщениях сообщества или заявка на vigsharm.ru. Доставка по Армавиру, оплата при получении.');
  return clip(parts.filter(Boolean).join(' '), 3900)
    || 'Композиция из воздушных шаров от студии Вигшарм, Армавир.';
}

function offerId(product) {
  const article = String(product.article || '').trim();
  if (article) return article.replace(/[^\w.-]+/g, '-').slice(0, 50);
  return String(product.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50);
}

function offerName(product) {
  let name = clip(product.title, 100);
  if (name.length < 4) name = clip('Шар ' + name, 100) || 'Композиция из шаров';
  return name;
}

function ymlDate() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate())
    + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
}

function parseRow(row) {
  let photos = [];
  try { photos = JSON.parse(row.photos || '[]'); } catch { photos = []; }
  let tags = [];
  try { tags = JSON.parse(row.tags || '[]'); } catch { tags = []; }
  let composition = [];
  try { composition = JSON.parse(row.composition || '[]'); } catch { composition = []; }
  return {
    ...row,
    photos,
    tags,
    composition,
    client_options: clientOptionsOf(row),
    show_on_site: !!row.show_on_site
  };
}

export async function handleVkYmlFeed(env) {
  if (!env.DB) {
    return new Response('Database unavailable', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const { results } = await env.DB.prepare(
    "SELECT * FROM products WHERE status = 'published' ORDER BY created_at DESC"
  ).all();

  const products = (results || []).map(parseRow);
  const origin = String(env.SITE_ORIGIN || 'https://vigsharm.ru').replace(/\/$/, '');
  const categories = new Map();
  const offers = [];

  for (const product of products) {
    if (!product.show_on_site) continue;
    if (isUnitProduct(product)) continue;
    if (isShapeAssort(product)) continue;
    const price = Number(product.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    const pictures = pictureUrls(product);
    if (!pictures.length) continue;
    const id = offerId(product);
    if (!id) continue;
    const catName = String(product.category || '').trim() || 'Композиция';
    if (!categories.has(catName)) categories.set(catName, String(categories.size + 1));
    offers.push({
      id,
      name: offerName(product),
      url: productUrl(product, env),
      price: String(Math.round(price)),
      categoryId: categories.get(catName),
      pictures,
      description: offerDescription(product)
    });
  }

  const catXml = [...categories.entries()].map(([name, id]) => (
    '      <category id="' + xml(id) + '">' + xml(name) + '</category>'
  )).join('\n');

  const offerXml = offers.map((offer) => {
    const pics = offer.pictures.map((url) => '        <picture>' + xml(url) + '</picture>').join('\n');
    return [
      '      <offer id="' + xml(offer.id) + '" available="true">',
      '        <name>' + xml(offer.name) + '</name>',
      '        <url>' + xml(offer.url) + '</url>',
      '        <price>' + xml(offer.price) + '</price>',
      '        <currencyId>RUB</currencyId>',
      '        <categoryId>' + xml(offer.categoryId) + '</categoryId>',
      pics,
      '        <vendor>Вигшарм</vendor>',
      '        <description>' + xml(offer.description) + '</description>',
      '        <sales_notes>Заказ в сообщениях сообщества. Оплата при получении.</sales_notes>',
      '      </offer>'
    ].join('\n');
  }).join('\n');

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<yml_catalog date="' + xml(ymlDate()) + '">',
    '  <shop>',
    '    <name>Вигшарм</name>',
    '    <company>Вигшарм — студия аэродизайна</company>',
    '    <url>' + xml(origin) + '</url>',
    '    <currencies>',
    '      <currency id="RUB" rate="1"/>',
    '    </currencies>',
    '    <categories>',
    catXml,
    '    </categories>',
    '    <offers>',
    offerXml,
    '    </offers>',
    '  </shop>',
    '</yml_catalog>',
    ''
  ].join('\n');

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'X-VK-Offers': String(offers.length)
    }
  });
}
