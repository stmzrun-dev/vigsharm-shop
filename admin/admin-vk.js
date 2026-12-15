Object.assign(app, {
  vkMarketReady: null,

  isVkMarketCandidate(product) {
    const p = product || this.currentProduct || {};
    const opts = p.client_options || {};
    if (p.scene === 'unit_balloon' || p.category === 'Шары поштучно' || opts.unit_type) return false;
    return true;
  },

  syncVkMarketUi() {
    const block = document.getElementById('vk-market-block');
    const status = document.getElementById('vk-market-status');
    const btn = document.getElementById('vk-market-btn');
    const link = document.getElementById('vk-market-link');
    if (!block || !status || !btn || !link) return;

    const product = this.currentProduct || {};
    const opts = product.client_options || {};
    const hasId = !!product.id;
    const published = product.status === 'published';
    const candidate = this.isVkMarketCandidate(product);
    const vkUrl = opts.vk_market_url || '';
    const inVk = !!opts.vk_market_id;

    if (!hasId || !candidate) {
      block.classList.add('hidden');
      return;
    }
    block.classList.remove('hidden');

    if (inVk) {
      status.textContent = 'Карточка уже в товарах группы. Можно обновить фото, название и цену.';
      btn.textContent = 'Обновить во ВК';
    } else if (!published) {
      status.textContent = 'Сначала опубликуйте на сайте, затем выложите в товары группы.';
      btn.textContent = 'Выложить во ВК';
    } else {
      status.textContent = 'Появится в разделе «Товары» группы vigsharm. Заказ — в сообщениях сообщества.';
      btn.textContent = 'Выложить во ВК';
    }
    btn.disabled = !published;

    if (vkUrl) {
      link.href = vkUrl;
      link.classList.remove('hidden');
    } else {
      link.classList.add('hidden');
    }
  },

  async refreshVkSettingsStatus() {
    const el = document.getElementById('vk-settings-status');
    if (!el) return;
    if (!this.workerUrl || !this.adminApiKey) {
      el.textContent = 'Сначала сохраните Worker URL и Admin API Key.';
      this.vkMarketReady = false;
      return;
    }
    el.textContent = 'Проверяем ВКонтакте…';
    try {
      const res = await fetch(`${this.workerUrl}/api/admin/vk-market`, {
        headers: this.authHeaders()
      });
      const data = await res.json().catch(() => ({}));
      this.vkMarketReady = !!(data.ok && data.configured);
      if (!data.configured) {
        el.textContent = data.hint || 'Ключ ВК ещё не задан. См. шаги выше.';
        return;
      }
      if (!data.ok) {
        el.textContent = data.error || 'Ключ есть, но ВК не ответил.';
        return;
      }
      el.innerHTML = 'Подключено. Товары группы: <a href="'
        + this.escapeHtml(data.market_url)
        + '" target="_blank" rel="noopener">открыть раздел</a>.';
    } catch (e) {
      this.vkMarketReady = false;
      el.textContent = 'Не удалось проверить: ' + (e.message || String(e));
    }
  },

  offerVkMarketAfterPublish(id, data) {
    if (!id || this.vkMarketReady !== true) return;
    if (!this.isVkMarketCandidate(data || this.currentProduct)) return;
    const go = window.confirm('Карточка на сайте. Выложить её в товары группы ВКонтакте?');
    if (go) this.publishToVkMarketFromList(id);
  },

  async publishToVkMarket() {
    const id = this.currentProduct && this.currentProduct.id;
    if (!id) {
      this.toast('Сначала сохраните карточку на сайте', 'error');
      return;
    }
    if (!this.isVkMarketCandidate()) {
      this.toast('Поштучные шары во ВК не выкладываем', 'info');
      return;
    }
    if (this.currentProduct.status !== 'published') {
      this.toast('Сначала нажмите «Опубликовать»', 'info');
      return;
    }
    return this.publishToVkMarketFromList(id, { fromEditor: true });
  },

  async publishToVkMarketFromList(id, opts = {}) {
    if (!id) return;
    const product = (this.products || []).find((p) => String(p.id) === String(id));
    if (product && !this.isVkMarketCandidate(product)) {
      this.toast('Поштучные шары во ВК не выкладываем', 'info');
      return;
    }
    const btn = opts.fromEditor ? document.getElementById('vk-market-btn') : null;
    if (btn) btn.disabled = true;
    this.toast('Выкладываем во ВКонтакте…', '');
    try {
      const res = await fetch(`${this.workerUrl}/api/admin/vk-market`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
        body: JSON.stringify({ product_id: id })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `ВК ответил ${res.status}`);
      }
      if (this.currentProduct && String(this.currentProduct.id) === String(id)) {
        this.currentProduct.client_options = {
          ...(this.currentProduct.client_options || {}),
          vk_market_id: data.vk_market_id,
          vk_market_url: data.vk_market_url
        };
        this.syncVkMarketUi();
      }
      const local = (this.products || []).find((p) => String(p.id) === String(id));
      if (local) {
        local.client_options = {
          ...(local.client_options || {}),
          vk_market_id: data.vk_market_id,
          vk_market_url: data.vk_market_url
        };
        this.renderProducts?.();
      }
      this.toast(data.updated ? 'Товар во ВК обновлён' : 'Карточка появилась в товарах группы', 'success');
    } catch (e) {
      this.toast(e.message || String(e), 'error');
    } finally {
      if (btn) btn.disabled = this.currentProduct.status !== 'published';
    }
  }
});

if (app.adminApiKey) app.refreshVkSettingsStatus?.();
