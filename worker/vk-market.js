// Товары сообщества ВКонтакте. Токен только в Worker secrets.

const VK_API = 'https://api.vk.ru/method/';
const VK_VERSION = '5.199';
const SCREEN_DEFAULT = 'vigsharm';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function clientOptionsOf(product) {
  let opts = product && product.client_options;
  if (typeof opts === 'string') {
    try { opts = JSON.parse(opts || '{}'); } catch { opts = {}; }
  }
  return opts && typeof opts === 'object' ? opts : {};
}

function isUnitProduct(product) {
  const opts = clientOptionsOf(product);
  return product.scene === 'unit_balloon'
    || product.category === 'Шары поштучно'
    || !!opts.unit_type;
}

function clip(text, max) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return s.slice(0, Math.max(0, max - 1)).trim() + '…';
}

function productUrl(product, env) {
  const origin = String(env.SITE_ORIGIN || 'https://vigsharm.ru').replace(/\/$/, '');
  const slug = String(product.slug || product.id || '').trim();
  if (!slug) return origin + '/catalog.html';
  return origin + '/product.html?slug=' + encodeURIComponent(slug);
}

function photoUrl(product) {
  const raw = product.main_photo
    || (Array.isArray(product.photos) ? product.photos[0] : '');
  const s = typeof raw === 'string' ? raw : (raw && raw.url) || '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.startsWith('preview/')) return 'https://vigsharm.ru/' + s;
  if (s.startsWith('/preview/')) return 'https://vigsharm.ru' + s;
  return '';
}

function productDescription(product) {
  const opts = clientOptionsOf(product);
  const parts = [];
  const short = String(product.short_description || '').trim();
  const full = String(product.full_description || '').trim();
  if (short) parts.push(short);
  if (full && full !== short) parts.push(full);
  let composition = product.composition;
  if (typeof composition === 'string') {
    try { composition = JSON.parse(composition); } catch { composition = []; }
  }
  if (Array.isArray(composition) && composition.length) {
    parts.push('Состав: ' + composition.filter(Boolean).join(', '));
  }
  parts.push('Заказ — в сообщениях сообщества или заявка на vigsharm.ru. Доставка по Армавиру, оплата при получении.');
  if (opts.advance_order_1_2_days) parts.push('Такую композицию лучше заказывать заранее.');
  const text = parts.filter(Boolean).join('\n\n');
  return clip(text, 3900) || 'Композиция из воздушных шаров от студии Вигшарм, Армавир.';
}

function vkErrorMessage(err) {
  const code = err && err.error_code;
  const msg = (err && err.error_msg) || 'Ошибка ВКонтакте';
  if (code === 1438) {
    return 'В группе не включены товары. Управление сообществом → Разделы → Товары.';
  }
  if (code === 15 || code === 7 || code === 205) {
    return 'Нет доступа к товарам. Нужен ключ сообщества с правами «Товары» и «Фотографии», и вы — администратор группы.';
  }
  if (code === 5) return 'Ключ ВК недействителен. Создайте новый в группе → Работа с API.';
  if (code === 1405) return 'В группе слишком много товаров. Удалите старые или обновите уже выложенную карточку.';
  return msg + (code ? ' (' + code + ')' : '');
}

async function vkCall(method, params, env) {
  const token = String(env.VK_ACCESS_TOKEN || '').trim();
  if (!token) throw new Error('Не задан секрет VK_ACCESS_TOKEN');
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
    if (value === undefined || value === null || value === '') continue;
    body.set(key, String(value));
  }
  body.set('v', VK_VERSION);
  body.set('access_token', token);
  const res = await fetch(VK_API + method, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Bearer ' + token
    },
    body
  });
  const data = await res.json().catch(() => ({}));
  if (data.error) {
    const e = new Error(vkErrorMessage(data.error));
    e.vk = data.error;
    throw e;
  }
  return data.response;
}

async function resolveGroupId(env) {
  const raw = String(env.VK_GROUP_ID || '').trim().replace(/^-/, '');
  if (/^\d+$/.test(raw)) return raw;
  const screen = raw || String(env.VK_GROUP_SCREEN || SCREEN_DEFAULT).replace(/^@/, '');
  const response = await vkCall('groups.getById', {
    group_id: screen,
    group_ids: screen,
    fields: 'market'
  }, env);
  const group = Array.isArray(response) ? response[0] : (response && response.groups && response.groups[0]);
  const id = group && group.id;
  if (!id) throw new Error('Не удалось найти группу ' + screen);
  return String(id);
}

async function fetchPhotoBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Не удалось скачать фото карточки для ВК');
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (!bytes.length) throw new Error('Фото карточки пустое');
  const type = (res.headers.get('content-type') || '').split(';')[0].trim();
  let mime = type;
  if (!/^image\//i.test(mime)) {
    if (/\.webp(?:$|\?)/i.test(url)) mime = 'image/webp';
    else if (/\.png(?:$|\?)/i.test(url)) mime = 'image/png';
    else mime = 'image/jpeg';
  }
  const ext = mime.includes('png') ? 'png' : (mime.includes('webp') ? 'webp' : 'jpg');
  return { bytes, mime, filename: 'product.' + ext };
}

async function uploadMarketPhoto(groupId, photoHttpUrl, env) {
  const file = await fetchPhotoBytes(photoHttpUrl);
  const blob = new Blob([file.bytes], { type: file.mime });

  try {
    const server = await vkCall('market.getProductPhotoUploadServer', { group_id: groupId }, env);
    const uploadUrl = server && server.upload_url;
    if (!uploadUrl) throw new Error('VK не вернул адрес загрузки фото');
    const fd = new FormData();
    fd.append('file', blob, file.filename);
    const uploaded = await fetch(uploadUrl, { method: 'POST', body: fd }).then((r) => r.json());
    if (uploaded.error) throw new Error(uploaded.error_descr || uploaded.error || 'Ошибка загрузки фото во ВК');
    const saved = await vkCall('market.saveProductPhoto', {
      upload_response: JSON.stringify(uploaded)
    }, env);
    const photoId = saved && (saved.photo_id || saved.id);
    if (!photoId) throw new Error('VK не вернул id фото товара');
    return String(photoId);
  } catch (first) {
    const server = await vkCall('photos.getMarketUploadServer', { group_id: groupId, main_photo: 1 }, env);
    const uploadUrl = server && server.upload_url;
    if (!uploadUrl) throw first;
    const fd = new FormData();
    fd.append('file', blob, file.filename);
    const uploaded = await fetch(uploadUrl, { method: 'POST', body: fd }).then((r) => r.json());
    if (uploaded.error) throw first;
    const saved = await vkCall('photos.saveMarketPhoto', {
      group_id: groupId,
      photo: uploaded.photo,
      server: uploaded.server,
      hash: uploaded.hash,
      crop_data: uploaded.crop_data,
      crop_hash: uploaded.crop_hash
    }, env);
    const photo = Array.isArray(saved) ? saved[0] : saved;
    const photoId = photo && photo.id;
    if (!photoId) throw first;
    return String(photoId);
  }
}

function itemLink(groupId, itemId) {
  return 'https://vk.com/market-' + groupId + '?w=product-' + groupId + '_' + itemId;
}

async function patchVkFields(env, productId, fields) {
  const existing = await env.DB.prepare('SELECT client_options FROM products WHERE id = ?').bind(productId).first();
  if (!existing) return;
  let opts = {};
  try { opts = JSON.parse(existing.client_options || '{}') || {}; } catch { opts = {}; }
  Object.assign(opts, fields);
  await env.DB.prepare('UPDATE products SET client_options = ?, updated_at = ? WHERE id = ?')
    .bind(JSON.stringify(opts), new Date().toISOString(), productId)
    .run();
}

export async function handleVkMarketStatus(env) {
  const token = String(env.VK_ACCESS_TOKEN || '').trim();
  if (!token) {
    return json({
      ok: true,
      configured: false,
      hint: 'В группе включите «Товары», создайте ключ API с правами «Товары» и «Фотографии», затем wrangler secret put VK_ACCESS_TOKEN и wrangler deploy.'
    });
  }
  try {
    const groupId = await resolveGroupId(env);
    return json({
      ok: true,
      configured: true,
      group_id: groupId,
      market_url: 'https://vk.com/market-' + groupId
    });
  } catch (e) {
    return json({ ok: false, configured: true, error: e.message || String(e) }, 400);
  }
}

export async function handleVkMarketPublish(request, env) {
  if (!env.DB) return json({ ok: false, error: 'Нет базы товаров' }, 500);
  const token = String(env.VK_ACCESS_TOKEN || '').trim();
  if (!token) {
    return json({
      ok: false,
      error: 'ВКонтакте ещё не подключены. В группе: Управление → Разделы → Товары. Затем Управление → Работа с API → ключ с правами «Товары» и «Фотографии». В папке worker: wrangler secret put VK_ACCESS_TOKEN и wrangler deploy.'
    }, 400);
  }

  const body = await request.json().catch(() => ({}));
  const id = String(body.product_id || body.id || '').trim();
  if (!id) return json({ ok: false, error: 'Нет id товара' }, 400);

  const row = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
  if (!row) return json({ ok: false, error: 'Товар не найден' }, 404);

  let photos = [];
  try { photos = JSON.parse(row.photos || '[]'); } catch { photos = []; }
  const product = { ...row, photos, client_options: clientOptionsOf(row) };

  if (isUnitProduct(product)) {
    return json({ ok: false, error: 'Поштучные шары во ВК не выкладываем — только готовые композиции.' }, 400);
  }
  if (product.status !== 'published') {
    return json({ ok: false, error: 'Сначала опубликуйте карточку на сайте.' }, 400);
  }
  const price = Number(product.price);
  if (!Number.isFinite(price) || price <= 0) {
    return json({ ok: false, error: 'Укажите цену, затем выложите во ВК.' }, 400);
  }
  const image = photoUrl(product);
  if (!image) return json({ ok: false, error: 'Нужно https-фото карточки.' }, 400);

  const groupId = await resolveGroupId(env);
  const categoryId = String(env.VK_MARKET_CATEGORY_ID || '1');
  let name = clip(product.title, 100);
  if (name.length < 4) name = clip('Шар ' + name, 100) || 'Композиция из шаров';

  const photoId = await uploadMarketPhoto(groupId, image, env);
  const payload = {
    owner_id: '-' + groupId,
    name,
    description: productDescription(product),
    category_id: categoryId,
    price: String(Math.round(price)),
    deleted: 0,
    main_photo_id: photoId,
    url: productUrl(product, env),
    sku: clip(product.article || '', 50)
  };

  const existingItem = String(product.client_options.vk_market_id || '').trim();
  let itemId = existingItem;
  let updated = false;
  if (existingItem) {
    try {
      await vkCall('market.edit', { ...payload, item_id: existingItem }, env);
      updated = true;
    } catch (e) {
      const code = e.vk && e.vk.error_code;
      if (code !== 1403 && code !== 1414 && !/not found|не найден/i.test(e.message || '')) throw e;
      itemId = '';
    }
  }
  if (!itemId) {
    const added = await vkCall('market.add', payload, env);
    itemId = String((added && (added.market_item_id || added.item_id)) || added || '').trim();
    if (!itemId) throw new Error('VK не вернул id товара');
  }

  const url = itemLink(groupId, itemId);
  await patchVkFields(env, id, { vk_market_id: itemId, vk_market_url: url });
  return json({
    ok: true,
    updated,
    vk_market_id: itemId,
    vk_market_url: url,
    group_id: groupId
  });
}
