// Сторис 9:16 снимается в 4K. Крупные кадры режутся из него и не растягиваются.
(function () {
  const app = window.app;
  if (!app || app._storyCropBound) return;
  app._storyCropBound = true;

  function isSquare(w, h) {
    if (!w || !h) return false;
    const ratio = w / h;
    return ratio > 0.92 && ratio < 1.08;
  }

  function storyCloseup(img, heightFrac, cy) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    let sh = Math.round(ih * heightFrac);
    let sw = Math.round(sh * 9 / 16);
    if (sw > iw) {
      sw = iw;
      sh = Math.round(sw * 16 / 9);
    }
    if (sh > ih) {
      sh = ih;
      sw = Math.round(sh * 9 / 16);
    }
    const sx = Math.max(0, Math.round((iw - sw) / 2));
    let sy = Math.round((Number(cy) || 0) * ih - sh / 2);
    sy = Math.max(0, Math.min(sy, Math.max(0, ih - sh)));
    const fit = Math.min(1080 / sw, 1920 / sh);
    const outW = fit >= 1 ? sw : Math.max(1, Math.round(sw * fit));
    const outH = fit >= 1 ? sh : Math.max(1, Math.round(sh * fit));
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    return canvas.toDataURL('image/jpeg', 0.92);
  }

  const refresh = app.refreshPublishShots?.bind(app);
  if (refresh) {
    app.refreshPublishShots = async function () {
      await refresh();
      if (!this.publishStoryCrops?.length || !this.publishPack) return;
      const have = new Set((this.publishPack.stories || []).map((item) => item.file));
      const extra = this.publishStoryCrops.filter((item) => item?.file && !have.has(item.file));
      if (!extra.length) return;
      this.publishPack = {
        posts: this.publishPack.posts || [],
        stories: (this.publishPack.stories || []).concat(extra),
        captions: this.publishPack.captions || this.buildPublishCaptions()
      };
      this.renderPublishThumbs(this.publishPack);
    };
  }

  const shoot = app.shootPublishFormat?.bind(app);
  if (shoot) {
    app.shootPublishFormat = async function (frame) {
      await shoot(frame);
      if (frame === 'story' || !this.publishStoryCrops?.length || !this.publishPostUrl) return;
      const status = document.getElementById('publish-status');
      if (status) status.textContent = 'Пост готов. Сторис снимается отдельно, в 4K.';
    };
  }

  const create = app.createPublishMaster?.bind(app);
  if (create) {
    app.createPublishMaster = async function () {
      this.publishStoryCrops = null;
      this.publishStoryUrl = null;
      return create();
    };
  }

  const loadFile = app.loadPublishFile?.bind(app);
  if (loadFile) {
    app.loadPublishFile = async function (file) {
      this.publishStoryCrops = null;
      this.publishStoryUrl = null;
      return loadFile(file);
    };
  }

  const shootStory = app.buildPublishStories.bind(app);

  app.buildPublishStories = async function () {
    if (!this.publishMasterUrl) {
      this.toast?.('Сначала дождитесь квадрата', 'error');
      return;
    }
    const status = document.getElementById('publish-status');
    const previous = this.publishStoryUrl;
    this.publishStoryCrops = null;
    await shootStory();
    if (!this.publishStoryUrl || this.publishStoryUrl === previous) return;
    let storyImg;
    try {
      storyImg = await this.loadPublishImage(this.publishStoryUrl);
    } catch (e) {
      this.toast?.(e.message || 'Сторис не открылась для кропа', 'error');
      return;
    }
    const sw = storyImg.naturalWidth || storyImg.width;
    const sh = storyImg.naturalHeight || storyImg.height;
    if (isSquare(sw, sh)) {
      if (status) status.textContent = 'Модель вернула квадрат — крупные кадры не режу.';
      return;
    }
    const crops = [
      { file: 'story-02-top.jpg', label: 'Сторис · верх крупно', height: 0.7, cy: 0.42 },
      { file: 'story-03-closer.jpg', label: 'Сторис · ещё крупнее', height: 0.5, cy: 0.38 }
    ].map((spec) => ({
      file: spec.file,
      label: spec.label,
      dataUrl: storyCloseup(storyImg, spec.height, spec.cy)
    }));
    this.publishStoryCrops = crops;
    const stories = this.publishPack?.stories || [];
    const have = new Set(stories.map((item) => item.file));
    this.publishPack = {
      posts: this.publishPack?.posts || [],
      stories: stories.concat(crops.filter((item) => !have.has(item.file))),
      captions: this.publishPack?.captions || this.buildPublishCaptions()
    };
    this.renderPublishThumbs(this.publishPack);
    if (status) status.textContent = 'Сторис 4K готова. Крупные кадры вырезаны из неё, без растягивания.';
  };
})();
