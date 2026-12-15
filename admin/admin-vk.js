Object.assign(app, {
  vkFeedUrl() {
    const base = String(this.workerUrl || 'https://api.vigsharm.ru').replace(/\/$/, '');
    return base + '/api/vk-feed.yml';
  },

  async copyVkFeedUrl() {
    const url = this.vkFeedUrl();
    const input = document.getElementById('vk-feed-url');
    if (input) input.value = url;
    try {
      await navigator.clipboard.writeText(url);
      this.clearVkFeedStale?.();
      this.toast('Ссылка скопирована. Во ВК: Добавить товар → Из файла', 'success');
    } catch {
      this.toast('Скопируйте ссылку вручную: ' + url, 'info');
    }
  },

  async refreshVkSettingsStatus() {
    const el = document.getElementById('vk-settings-status');
    const input = document.getElementById('vk-feed-url');
    const url = this.vkFeedUrl();
    if (input) input.value = url;
    if (!el) return;
    el.textContent = 'Проверяем фид…';
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const count = res.headers.get('X-VK-Offers') || '';
      if (!res.ok) {
        el.textContent = 'Фид не открылся (HTTP ' + res.status + ').';
        return;
      }
      el.textContent = count
        ? ('Фид готов: ' + count + ' композиций. Во ВК вставьте ссылку в «Из файла».')
        : 'Фид открывается. Во ВК: Добавить товар → Из файла → вставить ссылку.';
    } catch (e) {
      el.textContent = 'Не удалось открыть фид: ' + (e.message || String(e));
    }
  }
});

if (app.adminApiKey) app.refreshVkSettingsStatus?.();
