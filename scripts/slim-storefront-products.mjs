/**
 * Снимок каталога для витрины: только опубликованные карточки
 * и поля, которые читают сайт, поиск и OG-страницы.
 * Черновики, даты и служебные поля студии остаются в админке.
 */

const DROP_FIELDS = new Set([
  'created_at',
  'updated_at',
  'budget',
  'occasion',
  'target_audience'
]);

const DROP_OPTIONS = new Set([
  'studio_original_url',
  'photo_dhash'
]);

export function isStorefrontProduct(product) {
  if (!product) return false;
  if (product.status && product.status !== 'published') return false;
  const show = product.show_on_site;
  if (show === false || show === 0 || show === '0') return false;
  return true;
}

function slimOptions(opts) {
  if (!opts || typeof opts !== 'object' || Array.isArray(opts)) return opts;
  const out = {};
  for (const [key, value] of Object.entries(opts)) {
    if (DROP_OPTIONS.has(key)) continue;
    if (value === null || value === '') continue;
    out[key] = value;
  }
  return out;
}

export function slimStorefrontProduct(product) {
  const out = {};
  for (const [key, value] of Object.entries(product || {})) {
    if (DROP_FIELDS.has(key)) continue;
    if (key === 'client_options') {
      out.client_options = slimOptions(value);
      continue;
    }
    if (value === null || value === '') continue;
    out[key] = value;
  }
  return out;
}

export function slimStorefrontProducts(products) {
  return (Array.isArray(products) ? products : [])
    .filter(isStorefrontProduct)
    .map(slimStorefrontProduct);
}
