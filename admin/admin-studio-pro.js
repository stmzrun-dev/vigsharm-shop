// VigSharm Admin - Studio Pro
// Manus AI-пересъёмка: стена / бабл / букет в руке / напольная / фотозона → Master.
// Букет в руке: стена без пола + рука. Стена/бабл: стена без пола, без руки.
// Кривой текст на табличке: программный слой (Canvas) поверх Master Base — буквы из полей, без AI.
// После Master — одно фото. Кропы #2/#3 отключены.

Object.assign(app, {
  MASTER_SIZE: 2048,
  WEBP_QUALITY: 1.0,
  DEFAULT_REFERENCE_BG: '../assets/reference/reference-background.png',
  /** Тёмный фон: светящийся шар, светодиод должен остаться виден. */
  DEFAULT_REFERENCE_LED: '../assets/reference/reference-led-dark.webp?v=v2',
  REFERENCE_LED_VERSION: 'v2',
  /** Стена + линия потолка, без пола. Только сцена ceiling. */
  DEFAULT_REFERENCE_CEILING: '../assets/reference/reference-ceiling.webp',
  REFERENCE_CEILING_VERSION: 'v1',
  /** Круглый столик в той же студии. Только сцена table. */
  DEFAULT_REFERENCE_TABLE: '../assets/reference/reference-table.jpg',
  REFERENCE_TABLE_VERSION: 'v1',
  /** Ветка ёлки. Сцена bauble, положение «На ёлке». */
  DEFAULT_REFERENCE_BAUBLE_TREE: '../assets/reference/reference-bauble-tree.webp',
  REFERENCE_BAUBLE_TREE_VERSION: 'v1',
  /** Тот же круглый столик. Сцена bauble: коробка и россыпь. */
  DEFAULT_REFERENCE_BAUBLE_TABLE: '../assets/reference/reference-bauble-table.jpg',
  REFERENCE_BAUBLE_TABLE_VERSION: 'v1',
  /** Chroma-green plate: fist gripping bouquet base (composited under ribbons) */
  DEFAULT_REFERENCE_HAND: '../assets/reference/reference-hand-bouquet.png',
  /** Bump when replacing hand PNG — forces Cloudinary re-upload */
  REFERENCE_HAND_VERSION: 'v4',
  STUDIO_CHECKPOINT_DB: 'vigsharm_studio_pro',
  STUDIO_CHECKPOINT_STORE: 'checkpoints',
  /** Один незавершённый Master при создании (переживает F5) */
  STUDIO_ACTIVE_DRAFT_KEY: 'active-create',
  _handPlateCanvas: null,

  studioMasterDataUrl: null,
  studioCutoutDataUrl: null,
  studioPlacement: null,
  studioPlacementAspect: 1,
  studioCanvasMasterDataUrl: null,
  studioCompare: { original: null, master: null },
  studioSourceUrl: null,
  studioStoryUrl: null,
  studioStoryBusy: false,
  studioStoryNote: '',
  _studioStoryGen: 0,
  studioMasterBackupUrl: null,
  studioMasterBaseUrl: null,
  signTextFrame: null,
  _signDrag: null,
  _studioDraftKey: null,
  _placementDrag: null,

  /** Cutout / «Персонаж» mode removed — quality ceiling too low for catalog */
  usesCompositeMode() {
    return false;
  },

  /** Ходячие в «поштучно» стоят на полу — кадр как у сцены «Пол». */
  isWalkerOnFloor(scene) {
    return scene === 'unit_balloon' && this.getUnitBalloonType?.() === 'walker';
  },

  /** Парящие: леска и грузик на полу — кадр как у сцены «Пол». */
  isFloatOnFloor(scene) {
    return scene === 'unit_balloon' && this.getUnitBalloonType?.() === 'float';
  },

  isUnitOnFloor(scene) {
    return this.isWalkerOnFloor(scene) || this.isFloatOnFloor(scene);
  },

  isWallOnlyScene(scene) {
    if (this.isUnitOnFloor(scene)) return false;
    return ['wall_only', 'unit_balloon', 'handheld_bouquet'].includes(scene);
  },

  /** All catalog scenes: AI rephotograph (Manus-style) against studio reference */
  usesRephotographMode(scene) {
    return ['floor', 'surprise', 'balloon_figures', 'photozone', 'auto', 'handheld_bouquet', 'wall_only', 'ceiling', 'unit_balloon', 'arch', 'table', 'bauble'].includes(scene || 'floor');
  },

  syncStudioModeHint() {
    const el = document.getElementById('studio-mode-hint');
    const scene = this.currentProduct?.scene || 'floor';
    const earlyPz = document.getElementById('photozone-type-early');
    if (earlyPz) earlyPz.classList.toggle('hidden', scene !== 'photozone');
    const earlyFloor = document.getElementById('floor-type-early');
    if (earlyFloor) earlyFloor.classList.toggle('hidden', scene !== 'floor');
    const earlyBouquet = document.getElementById('bouquet-type-early');
    if (earlyBouquet) earlyBouquet.classList.toggle('hidden', scene !== 'handheld_bouquet');
    const earlyRose = document.getElementById('rose-type-early');
    if (earlyRose) earlyRose.classList.toggle('hidden', scene !== 'table');
    const earlySurprise = document.getElementById('surprise-pose-early');
    if (earlySurprise) earlySurprise.classList.toggle('hidden', scene !== 'surprise');
    const earlyBauble = document.getElementById('bauble-pose-early');
    if (earlyBauble) earlyBauble.classList.toggle('hidden', scene !== 'bauble');
    const earlyUnit = document.getElementById('unit-type-early');
    if (earlyUnit) earlyUnit.classList.toggle('hidden', scene !== 'unit_balloon');
    if (el) {
      el.hidden = true;
      el.textContent = '';
    }
  },

  getReferenceBackgroundUrl() {
    return this.studioReferenceBackgroundUrl || this.DEFAULT_REFERENCE_BG;
  },

  getReferenceHandUrl() {
    return this.studioReferenceHandUrl || this.DEFAULT_REFERENCE_HAND;
  },

  saveReferenceHandUrl() {
    try {
      const saved = localStorage.getItem('vigsharm_admin_settings');
      const settings = saved ? JSON.parse(saved) : {};
      settings.studioReferenceHandUrl = this.studioReferenceHandUrl || '';
      settings.studioReferenceHandVersion = this.studioReferenceHandVersion || '';
      localStorage.setItem('vigsharm_admin_settings', JSON.stringify(settings));
    } catch (e) {
      console.error('Ошибка сохранения эталона руки:', e);
    }
  },

  /** HTTPS URL for hand plate (Cloudinary) — required for canvas on file:// */
  async ensureReferenceHandHttpsUrl(statusEl) {
    const ver = this.REFERENCE_HAND_VERSION || 'v1';
    if (this.studioReferenceHandVersion && this.studioReferenceHandVersion !== ver) {
      this.studioReferenceHandUrl = '';
      this._handPlateCanvas = null;
    }

    let url = this.getReferenceHandUrl();
    if (url && (url.startsWith('https://') || url.startsWith('http://')) && this.studioReferenceHandVersion === ver) {
      return url;
    }

    if (location.protocol === 'file:') {
      throw new Error(
        'Новый эталон руки v4: Настройки → удалите старую руку → загрузите assets/reference/reference-hand-bouquet.png'
      );
    }

    if (statusEl) statusEl.textContent = '✋ Загрузка эталона руки v4 в Cloudinary...';
    const blobRes = await fetch(this.DEFAULT_REFERENCE_HAND);
    if (!blobRes.ok) throw new Error('Не удалось прочитать reference-hand-bouquet.png');
    const blob = await blobRes.blob();
    const file = new File([blob], 'vigsharm-reference-hand-v4.png', { type: blob.type || 'image/png' });
    const uploadResult = await this.uploadPhoto(file);
    if (!uploadResult.ok) {
      throw new Error(uploadResult.error || 'Не удалось загрузить эталон руки в Cloudinary');
    }
    this.studioReferenceHandUrl = uploadResult.url;
    this.studioReferenceHandVersion = ver;
    this._handPlateCanvas = null;
    this.saveReferenceHandUrl();
    return uploadResult.url;
  },

  // === НАСТРОЙКИ ПОЗИЦИОНИРОВАНИЯ (стартовые для ручной постановки) ===
  getProductPositioning(scene, productWidth, productHeight, canvasSize) {
    const positioning = {
      floor: {
        targetWidth: 0.72,
        centerX: 0.5,
        floorY: 0.78,
        useFloorAlignment: true,
        maxHeight: 0.90,
        description: 'Напольная композиция — у стены у плинтуса'
      },
      surprise: {
        targetWidth: 0.72,
        centerX: 0.5,
        floorY: 0.78,
        centerY: 0.46,
        useFloorAlignment: this.getSurprisePose?.() !== 'hang',
        maxHeight: 0.88,
        description: 'Шар-сюрприз — та же комната, висит или стоит'
      },
      bauble: {
        targetWidth: 0.62,
        centerX: 0.5,
        centerY: 0.46,
        useFloorAlignment: false,
        maxHeight: 0.78,
        description: 'Ёлочный шар — на ветке или на новогоднем столе'
      },
      balloon_figures: {
        targetWidth: 0.78,
        centerX: 0.5,
        floorY: 0.78,
        useFloorAlignment: true,
        maxHeight: 0.94,
        description: 'Фигура из шаров ≥1 м — крупно в кадре'
      },
      unit_balloon: {
        targetWidth: 0.50,
        centerX: 0.5,
        centerY: 0.50,
        useFloorAlignment: false,
        maxHeight: 0.75,
        description: 'Шар поштучно - только стена'
      },
      handheld_bouquet: {
        targetWidth: 0.54,
        centerX: 0.5,
        centerY: 0.42,
        useFloorAlignment: false,
        maxHeight: 0.72,
        description: 'Букет в руке — стена + плита руки снизу'
      },
      wall_only: {
        targetWidth: 0.58,
        centerX: 0.5,
        centerY: 0.48,
        useFloorAlignment: false,
        maxHeight: 0.76,
        description: 'Только стена'
      },
      ceiling: {
        targetWidth: 0.88,
        centerX: 0.5,
        centerY: 0.34,
        useFloorAlignment: false,
        maxHeight: 0.70,
        description: 'Связка под потолком — верх кадра, без пола'
      },
      photozone: {
        targetWidth: 0.94,
        centerX: 0.5,
        floorY: 0.82,
        useFloorAlignment: true,
        maxHeight: 0.97,
        description: 'Фотозона на каркасе Ø3 м — почти во весь кадр'
      },
      photozone_frame: {
        targetWidth: 0.96,
        centerX: 0.5,
        floorY: 0.84,
        useFloorAlignment: true,
        maxHeight: 0.98,
        description: 'Круглая фотозона на каркасе Ø3 м'
      },
      photozone_easel: {
        targetWidth: 0.86,
        centerX: 0.5,
        floorY: 0.78,
        useFloorAlignment: true,
        maxHeight: 0.92,
        description: 'Фотозона на мольберте ~180 см'
      },
      auto: {
        targetWidth: 0.70,
        centerX: 0.5,
        floorY: 0.74,
        useFloorAlignment: true,
        maxHeight: 0.88,
        description: 'Авто = напольная у стены'
      }
    };

    const posKey = scene === 'photozone'
      ? ((this.getPhotozoneType?.() || 'frame') === 'easel' ? 'photozone_easel' : 'photozone_frame')
      : (this.isUnitOnFloor?.(scene) ? 'floor' : scene);
    const config = positioning[posKey] || positioning[scene] || positioning.floor;
    const aspectRatio = productWidth / productHeight;
    let drawWidth = canvasSize * config.targetWidth;
    let drawHeight = drawWidth / aspectRatio;

    const maxH = canvasSize * (config.maxHeight || 0.85);
    if (drawHeight > maxH) {
      drawHeight = maxH;
      drawWidth = drawHeight * aspectRatio;
    }

    let drawX, drawY;
    if (config.useFloorAlignment && config.floorY !== undefined) {
      drawX = (canvasSize * config.centerX) - (drawWidth / 2);
      drawY = (canvasSize * config.floorY) - drawHeight;
    } else {
      drawX = (canvasSize * config.centerX) - (drawWidth / 2);
      drawY = (canvasSize * config.centerY) - (drawHeight / 2);
    }

    return {
      drawX,
      drawY,
      drawWidth,
      drawHeight,
      config,
      debug: {
        scene,
        targetWidth: config.targetWidth,
        centerX: config.centerX,
        centerY: config.centerY,
        floorY: config.floorY,
        useFloorAlignment: config.useFloorAlignment,
        productAspectRatio: aspectRatio.toFixed(2),
        description: config.description
      }
    };
  },

  analyzeAlphaChannel(imageData) {
    const { data, width, height } = imageData;
    const totalPixels = width * height;
    let opaque = 0, partial = 0, transparent = 0;
    for (let i = 3; i < data.length; i += 4) {
      const a = data[i];
      if (a >= 250) opaque++;
      else if (a <= 5) transparent++;
      else partial++;
    }
    return {
      percentageOpaque: (opaque / totalPixels) * 100,
      percentagePartial: (partial / totalPixels) * 100,
      percentageTransparent: (transparent / totalPixels) * 100
    };
  },

  hardenAlphaChannel(imageData, { solidAt = 72, killBelow = 12 } = {}) {
    // Softer than before: keep partial alpha for ribbons/chrome edges (was 48/24 → cut spheres flat)
    const { data } = imageData;
    for (let i = 3; i < data.length; i += 4) {
      const a = data[i];
      if (a >= solidAt) data[i] = 255;
      else if (a <= killBelow) {
        data[i] = 0;
        data[i - 3] = 0;
        data[i - 2] = 0;
        data[i - 1] = 0;
      }
    }
    return imageData;
  },

  getAlphaBoundingBox(imageData, threshold = 16) {
    const { data, width, height } = imageData;
    let minX = width, minY = height, maxX = 0, maxY = 0, foundPixel = false;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const a = data[(y * width + x) * 4 + 3];
        if (a > threshold) {
          foundPixel = true;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (!foundPixel) return { x: 0, y: 0, width, height };

    // Padding so sphere edges / ribbons aren't flush-cropped (straight-cut artifact)
    const pad = Math.max(4, Math.round(Math.min(width, height) * 0.02));
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad);
    maxY = Math.min(height - 1, maxY + pad);

    return {
      x: minX,
      y: minY,
      width: maxX - minX + 1,
      height: maxY - minY + 1
    };
  },

  /**
   * Catalog-grade cutout cleanup (no AI): white fringe / halo → soft edge like Manus masters.
   */
  refineCutoutAlpha(imageData) {
    const { data, width, height } = imageData;
    const w = width;
    const h = height;
    const a0 = new Uint8ClampedArray(w * h);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let a = data[i + 3];
        if (a <= 4) {
          data[i] = data[i + 1] = data[i + 2] = 0;
          data[i + 3] = 0;
          a0[y * w + x] = 0;
          continue;
        }
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const maxc = Math.max(r, g, b);
        const minc = Math.min(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = maxc - minc;
        // Pale fringe from old room / remove-bg halo
        const paleFringe = a < 250 && lum > 175 && sat < 42;
        const nearWhite = a < 230 && lum > 210 && sat < 28;
        if (nearWhite) a = Math.round(a * 0.15);
        else if (paleFringe) a = Math.round(a * 0.35);
        if (a < 18) a = 0;
        else if (a < 255) a = Math.min(255, Math.round(14 + a * 0.92));
        data[i + 3] = a;
        if (a === 0) data[i] = data[i + 1] = data[i + 2] = 0;
        a0[y * w + x] = a;
      }
    }

    // 1px erode on fringe + light blur → soft photographic edge
    const a1 = new Uint8ClampedArray(w * h);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const c = a0[idx];
        if (c === 0) { a1[idx] = 0; continue; }
        if (c === 255) {
          const minN = Math.min(a0[idx - 1], a0[idx + 1], a0[idx - w], a0[idx + w]);
          a1[idx] = minN < 200 ? Math.min(c, minN + 40) : c;
        } else {
          a1[idx] = Math.min(c, a0[idx - 1], a0[idx + 1], a0[idx - w], a0[idx + w]);
        }
      }
    }
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const i = idx * 4;
        const blur = Math.round(
          (a1[idx] * 4 + a1[idx - 1] + a1[idx + 1] + a1[idx - w] + a1[idx + w]) / 8
        );
        data[i + 3] = blur;
        if (blur < 8) {
          data[i] = data[i + 1] = data[i + 2] = 0;
          data[i + 3] = 0;
        }
      }
    }
    return imageData;
  },

  /** Soft alpha + padded bbox → PNG */
  async prepareCutoutFromPng(transparentPngDataUrl, opts = {}) {
    const catalogGrade = opts.catalogGrade !== false;
    const productImg = await this.loadImage(transparentPngDataUrl);
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = productImg.width;
    tempCanvas.height = productImg.height;
    tempCtx.drawImage(productImg, 0, 0);

    let imageData = tempCtx.getImageData(0, 0, productImg.width, productImg.height);
    if (catalogGrade) this.refineCutoutAlpha(imageData);
    else this.hardenAlphaChannel(imageData);
    tempCtx.putImageData(imageData, 0, 0);

    const boundingBox = this.getAlphaBoundingBox(imageData, catalogGrade ? 10 : 16);
    const croppedCanvas = document.createElement('canvas');
    croppedCanvas.width = boundingBox.width;
    croppedCanvas.height = boundingBox.height;
    croppedCanvas.getContext('2d').drawImage(
      tempCanvas,
      boundingBox.x, boundingBox.y, boundingBox.width, boundingBox.height,
      0, 0, boundingBox.width, boundingBox.height
    );

    return {
      dataUrl: croppedCanvas.toDataURL('image/png'),
      width: boundingBox.width,
      height: boundingBox.height
    };
  },

  clampPlacementInset(placement, inset = 0.06) {
    if (!placement) return placement;
    let { x, y, w, h } = placement;
    w = Math.min(w, 1 - inset * 2);
    h = Math.min(h, 1 - inset * 2);
    x = Math.max(inset, Math.min(x, 1 - inset - w));
    y = Math.max(inset, Math.min(y, 1 - inset - h));
    return { x, y, w, h };
  },

  /**
   * Contact shadow like catalog masters: soft ellipse near the feet / base,
   * not a full-silhouette glow (that reads as "sticker").
   */
  drawSoftContactShadow(ctx, sourceCanvas, drawX, drawY, drawWidth, drawHeight, { wall = false, catalog = false } = {}) {
    if (catalog && !wall) {
      const cx = drawX + drawWidth * 0.5;
      const cy = drawY + drawHeight * 0.935;
      const rx = Math.max(28, drawWidth * 0.30);
      const ry = Math.max(10, drawHeight * 0.038);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, 'rgba(35,28,22,0.40)');
      g.addColorStop(0.5, 'rgba(35,28,22,0.14)');
      g.addColorStop(1, 'rgba(35,28,22,0)');
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
      if (drawWidth > drawHeight * 0.85) {
        const cx2 = drawX + drawWidth * 0.62;
        ctx.save();
        ctx.translate(cx2, cy);
        ctx.scale(1, (ry * 0.9) / (rx * 0.7));
        const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 0.7);
        g2.addColorStop(0, 'rgba(35,28,22,0.24)');
        g2.addColorStop(1, 'rgba(35,28,22,0)');
        ctx.beginPath();
        ctx.arc(0, 0, rx * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = g2;
        ctx.fill();
        ctx.restore();
      }
      return;
    }
    ctx.save();
    ctx.globalAlpha = wall ? 0.22 : 0.28;
    if (wall) {
      ctx.shadowColor = 'rgba(40,35,30,0.45)';
      ctx.shadowBlur = Math.max(12, drawWidth * 0.04);
      ctx.shadowOffsetX = drawWidth * 0.012;
      ctx.shadowOffsetY = drawHeight * 0.01;
    } else {
      ctx.shadowColor = 'rgba(30,25,20,0.55)';
      ctx.shadowBlur = Math.max(18, drawWidth * 0.05);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.max(6, drawHeight * 0.015);
    }
    ctx.drawImage(sourceCanvas, drawX, drawY, drawWidth, drawHeight);
    ctx.restore();
  },

  /** Green-screen plate → transparent canvas (runtime, no AI) */
  chromaKeyGreenPlate(imageData) {
    const { data } = imageData;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const isGreen = g > 90 && g > r * 1.25 && g > b * 1.25 && (g - Math.max(r, b)) > 28;
      if (isGreen) {
        data[i + 3] = 0;
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        continue;
      }
      // Spill kill on edges: pull green toward skin/neutral
      if (g > r + 18 && g > b + 18) {
        data[i + 1] = Math.min(g, Math.round((r + b) / 2 + 8));
      }
    }
    return imageData;
  },

  async loadHandPlateCanvas() {
    if (this._handPlateCanvas) return this._handPlateCanvas;
    const url = await this.ensureReferenceHandHttpsUrl();
    const img = await this.loadImage(url);
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    let imageData = ctx.getImageData(0, 0, c.width, c.height);

    // Already transparent PNG → skip chroma; green-screen JPEG/PNG → key out
    let transparent = 0;
    const sample = Math.min(imageData.data.length, 4000);
    for (let i = 3; i < sample; i += 4) {
      if (imageData.data[i] < 8) transparent++;
    }
    if (transparent < 20) {
      this.chromaKeyGreenPlate(imageData);
    }
    this.hardenAlphaChannel(imageData, { solidAt: 64, killBelow: 10 });
    ctx.putImageData(imageData, 0, 0);

    const box = this.getAlphaBoundingBox(imageData, 18);
    if (!box || box.width < 8 || box.height < 8) {
      throw new Error('Эталон руки: после chroma-key пусто — проверьте reference-hand-bouquet.png');
    }
    const cropped = document.createElement('canvas');
    cropped.width = box.width;
    cropped.height = box.height;
    cropped.getContext('2d').drawImage(
      c, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height
    );
    this._handPlateCanvas = cropped;
    return cropped;
  },

  /** Place hand under ribbon knot — bouquet sits in the grip */
  getHandDrawRect(drawX, drawY, drawWidth, drawHeight, handW, handH) {
    const targetW = drawWidth * 0.38;
    const scale = targetW / handW;
    const w = handW * scale;
    const h = handH * scale;
    // Top of fist aligns with gathered ribbons; most of hand below bouquet
    const gripY = drawY + drawHeight * 0.88;
    const x = drawX + drawWidth / 2 - w / 2;
    const y = gripY - h * 0.22;
    return { x, y, w, h };
  },

  /** Soft fade at forearm bottom — kills hard plate crop */
  drawHandPlateFaded(ctx, handCanvas, x, y, w, h) {
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, Math.round(w));
    tmp.height = Math.max(1, Math.round(h));
    const tctx = tmp.getContext('2d');
    tctx.drawImage(handCanvas, 0, 0, tmp.width, tmp.height);
    const fadeFrom = tmp.height * 0.55;
    const grad = tctx.createLinearGradient(0, fadeFrom, 0, tmp.height);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.globalCompositeOperation = 'destination-in';
    tctx.fillStyle = grad;
    tctx.fillRect(0, fadeFrom, tmp.width, tmp.height - fadeFrom);
    ctx.drawImage(tmp, x, y, w, h);
  },

  needsGentleEnhance(scene) {
    return this.isWallOnlyScene(scene);
  },

  getStudioProductKey() {
    if (this.currentProduct?.id) return 'id:' + this.currentProduct.id;
    if (!this._studioDraftKey) this._studioDraftKey = 'draft:' + Date.now();
    return this._studioDraftKey;
  },

  resetStudioDraftKey() {
    this._studioDraftKey = null;
  },

  openStudioCheckpointDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.STUDIO_CHECKPOINT_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(this.STUDIO_CHECKPOINT_STORE)) {
          db.createObjectStore(this.STUDIO_CHECKPOINT_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
  },

  async saveStudioCheckpoint(extra = {}) {
    if (!this.studioCutoutDataUrl) return null;
    const record = {
      key: this.getStudioProductKey(),
      productId: this.currentProduct?.id || null,
      scene: this.currentProduct?.scene || 'floor',
      cutoutDataUrl: this.studioCutoutDataUrl,
      aspect: this.studioPlacementAspect,
      placement: this.studioPlacement ? { ...this.studioPlacement } : null,
      originalUrl: this.studioSourceUrl || this.studioCompare?.original || this.currentProduct?.photos?.[0]?.url || null,
      ts: Date.now(),
      ...extra
    };
    try {
      const db = await this.openStudioCheckpointDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(this.STUDIO_CHECKPOINT_STORE, 'readwrite');
        tx.objectStore(this.STUDIO_CHECKPOINT_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      await this.refreshStudioCheckpointUi();
      return record;
    } catch (err) {
      console.warn('[Studio Pro] checkpoint save failed:', err);
      this.toast('Cutout в памяти, но checkpoint не сохранился', 'error');
      return null;
    }
  },

  async loadStudioCheckpoint(key = null) {
    const k = key || this.getStudioProductKey();
    try {
      const db = await this.openStudioCheckpointDb();
      const record = await new Promise((resolve, reject) => {
        const tx = db.transaction(this.STUDIO_CHECKPOINT_STORE, 'readonly');
        const req = tx.objectStore(this.STUDIO_CHECKPOINT_STORE).get(k);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return record;
    } catch (err) {
      console.warn('[Studio Pro] checkpoint load failed:', err);
      return null;
    }
  },

  async clearStudioCheckpoint() {
    const k = this.getStudioProductKey();
    try {
      const db = await this.openStudioCheckpointDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(this.STUDIO_CHECKPOINT_STORE, 'readwrite');
        tx.objectStore(this.STUDIO_CHECKPOINT_STORE).delete(k);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (err) {
      console.warn('[Studio Pro] checkpoint clear failed:', err);
    }
    this.studioCutoutDataUrl = null;
    this.studioPlacement = null;
    this.studioPlacementAspect = 1;
    this.studioCanvasMasterDataUrl = null;
    this.studioMasterDataUrl = null;
    this.studioMasterBackupUrl = null;
    this.studioMasterBaseUrl = null;
    this.signTextFrame = null;
    this.studioCompare = { original: null, master: null };
    this.studioSourceUrl = null;
    this.clearStudioStory?.();
    this.hidePlacementEditor(true);
    this.hideCropEditor?.();
    this.hideSignTextEditor?.();
    this.renderStudioCompare();
    await this.refreshStudioCheckpointUi();
    const statusEl = document.getElementById('studio-status');
    if (statusEl) statusEl.textContent = 'Cutout сброшен — запустите Studio Pro заново';
    this.toast('Checkpoint cutout очищен', 'info');
  },

  collectActiveStudioDraftPayload(extra = {}) {
    const masterUrl = this.studioMasterDataUrl
      || this.studioCompare?.master
      || this.studioMasterBackupUrl
      || this.currentProduct?.photos?.[0]?.url
      || null;
    if (!masterUrl) return null;
    const priceEl = document.getElementById('product-price');
    const compEl = document.getElementById('product-composition');
    return {
      key: this.STUDIO_ACTIVE_DRAFT_KEY,
      masterUrl,
      originalUrl: this.studioSourceUrl || this.studioCompare?.original || null,
      scene: this.currentProduct?.scene || document.getElementById('scene-select')?.value || 'floor',
      price: priceEl?.value || '',
      composition: compEl?.value || '',
      composition_hints: Array.isArray(this.currentProduct?.composition_hints)
        ? this.currentProduct.composition_hints
        : [],
      digit_from_marker: Number(this.currentProduct?.digit_from_marker) || 0,
      holiday_only: this.currentProduct?.holiday_only || '',
      photozone_type: this.getPhotozoneType?.() || 'frame',
      floor_type: this.getFloorType?.() || '',
      bouquet_type: this.getBouquetType?.() || '',
      extra_photos: this.bouquetAllowsExtraPhotos?.()
        ? (this.currentProduct?.photos || []).slice(1).map((p) => p?.url).filter(Boolean)
        : [],
      surprise_pose: this.getSurprisePose?.() || '',
      bauble_pose: this.getBaublePose?.() || '',
      surprise_money: this.surpriseMoneyOn?.() ? 1 : 0,
      surprise_gift: this.surpriseGiftOn?.() ? 1 : 0,
      unit_type: this.getUnitBalloonType?.() || '',
      unit_who: this.getUnitBalloonWho?.() || '',
      unit_holiday: this.getUnitHoliday?.() || '',
      balloon_size: document.getElementById('unit-balloon-size')?.value || '',
      letter_ink: this.getLetterInk?.() || '',
      ts: Date.now(),
      ...extra
    };
  },

  async saveActiveStudioDraft(extra = {}) {
    if (this._restoringStudioDraft || this._clearingStudioDraft) return null;
    if (this.currentProduct?.id) return null;
    const record = this.collectActiveStudioDraftPayload(extra);
    if (!record) return null;
    try {
      const db = await this.openStudioCheckpointDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(this.STUDIO_CHECKPOINT_STORE, 'readwrite');
        tx.objectStore(this.STUDIO_CHECKPOINT_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return record;
    } catch (err) {
      console.warn('[Studio Pro] active draft save failed:', err);
      return null;
    }
  },

  scheduleSaveActiveStudioDraft() {
    if (this._restoringStudioDraft || this.currentProduct?.id) return;
    if (!(this.studioMasterDataUrl || this.studioCompare?.master || this.currentProduct?.photos?.[0]?.url)) {
      return;
    }
    clearTimeout(this._activeDraftSaveTimer);
    this._activeDraftSaveTimer = setTimeout(() => {
      this.saveActiveStudioDraft?.();
    }, 400);
  },

  async loadActiveStudioDraft() {
    try {
      const db = await this.openStudioCheckpointDb();
      const record = await new Promise((resolve, reject) => {
        const tx = db.transaction(this.STUDIO_CHECKPOINT_STORE, 'readonly');
        const req = tx.objectStore(this.STUDIO_CHECKPOINT_STORE).get(this.STUDIO_ACTIVE_DRAFT_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return record;
    } catch (err) {
      console.warn('[Studio Pro] active draft load failed:', err);
      return null;
    }
  },

  async clearActiveStudioDraft() {
    clearTimeout(this._activeDraftSaveTimer);
    this._clearingStudioDraft = true;
    try {
      const db = await this.openStudioCheckpointDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(this.STUDIO_CHECKPOINT_STORE, 'readwrite');
        tx.objectStore(this.STUDIO_CHECKPOINT_STORE).delete(this.STUDIO_ACTIVE_DRAFT_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (err) {
      console.warn('[Studio Pro] active draft clear failed:', err);
    } finally {
      this._clearingStudioDraft = false;
    }
  },

  async restoreActiveStudioDraftIfAny(opts = {}) {
    const keepClosed = !!opts.keepClosed;
    if (this.currentProduct?.id) return false;
    const draft = await this.loadActiveStudioDraft();
    if (!draft?.masterUrl) return false;

    this._restoringStudioDraft = true;
    this.clearStudioStory?.();
    try {
      this.currentProduct = this.currentProduct || {
        photos: [], scene: 'floor', tags: [], client_options: {}
      };
      const scene = draft.scene || 'floor';
      this.currentProduct.scene = scene;
      this.currentProduct.composition_hints = Array.isArray(draft.composition_hints)
        ? draft.composition_hints
        : [];
      this.currentProduct.digit_from_marker = Number(draft.digit_from_marker) || 0;
      this.currentProduct.holiday_only = draft.holiday_only || '';

      const sceneSelect = document.getElementById('scene-select');
      if (sceneSelect) sceneSelect.value = scene;
      this.syncSceneRailUi?.(scene);

      const isRemote = /^https?:\/\//i.test(draft.masterUrl);
      this.studioMasterDataUrl = draft.masterUrl;
      this.studioMasterBackupUrl = draft.masterUrl;
      this.studioMasterBaseUrl = draft.masterUrl;
      this.studioSourceUrl = draft.originalUrl || null;
      this.studioCompare = {
        original: draft.originalUrl || null,
        master: draft.masterUrl
      };
      const extraPhotos = Array.isArray(draft.extra_photos) ? draft.extra_photos.filter(Boolean) : [];
      this.currentProduct.photos = [{
        id: 'restored_master',
        url: draft.masterUrl,
        uploaded: isRemote,
        type: 'master'
      }].concat(extraPhotos.map((url, index) => ({
        id: 'restored_extra_' + index,
        url,
        uploaded: /^https?:\/\//i.test(url),
        type: 'extra'
      })));

      if (draft.photozone_type) this.setPhotozoneType?.(draft.photozone_type);
      if (draft.floor_type) this.setFloorType?.(draft.floor_type);
      this.setBouquetType?.(draft.bouquet_type || '');
      this.setSurprisePose?.(draft.surprise_pose || '');
      this.setBaublePose?.(draft.bauble_pose || 'tree');
      this.setSurpriseGift?.(!!draft.surprise_gift);
      this.setSurpriseMoney?.(!!draft.surprise_money);
      this.setUnitBalloonType?.(draft.unit_type || '');
      this.setUnitBalloonWho?.(draft.unit_who || '');
      this.setUnitHoliday?.(draft.unit_holiday || draft.holiday_only || '');
      const sizeEl = document.getElementById('unit-balloon-size');
      if (sizeEl && draft.balloon_size != null) sizeEl.value = draft.balloon_size;
      this.setLetterInk?.(draft.letter_ink === 'dark' || draft.letter_ink === 'light' ? draft.letter_ink : '');

      const priceEl = document.getElementById('product-price');
      if (priceEl && draft.price != null && draft.price !== '') {
        priceEl.value = draft.price;
        this.syncBudgetFromPrice?.();
      }
      const compEl = document.getElementById('product-composition');
      if (compEl && draft.composition != null) {
        compEl.value = draft.composition;
      }

      this.renderPhotos?.();
      this.renderStudioCompare?.();
      this.showSignTextEditor?.();
      this.setStudioBusy?.(false);
      this.showSourceWorkPreview?.(draft.masterUrl);
      this.syncStudioModeHint?.();
      this.syncEditorSteps?.();
      this.syncAIFillGate?.();
      this.syncAdvanceOrderFromScene?.();
      this.syncRequiredFieldHighlights?.();
      this.refreshStudioCheckpointUi?.();

      const statusEl = document.getElementById('studio-status');
      if (statusEl) {
        statusEl.textContent = '✅ Master восстановлен после обновления страницы — можно продолжить цену + состав → ИИ';
      }

      if (!keepClosed) {
        this.switchTab?.('create');
        this.toast('Master восстановлен после обновления', 'success');
      }
      return true;
    } catch (err) {
      console.warn('[Studio Pro] active draft restore failed:', err);
      return false;
    } finally {
      this._restoringStudioDraft = false;
    }
  },

  getStudioRemasterSourceUrl() {
    return this.studioSourceUrl
      || this.studioCompare?.original
      || this.currentProduct?.client_options?.studio_original_url
      || this.currentProduct?.photos?.find((p) => p.type !== 'master')?.url
      || this.currentProduct?.photos?.[0]?.url
      || this.studioMasterDataUrl
      || this.studioCompare?.master
      || null;
  },

  studioRetryButtons() {
    return [...document.querySelectorAll('[data-studio-retry]')];
  },

  async refreshStudioCheckpointUi() {
    const src = this.getStudioRemasterSourceUrl?.();
    this.studioRetryButtons?.().forEach((btn) => btn.classList.toggle('hidden', !src));
    this.renderStudioStory?.();
  },

  hasStudioMaster() {
    return !!(
      this.studioMasterDataUrl
      || this.studioCompare?.master
      || this.currentProduct?.photos?.some((p) => p?.type === 'master')
    );
  },

  getStudioStorySourceUrl() {
    const master = this.currentProduct?.photos?.find((p) => p?.type === 'master')?.url
      || this.currentProduct?.photos?.[0]?.url
      || '';
    return this.studioMasterDataUrl
      || this.studioCompare?.master
      || master
      || '';
  },

  clearStudioStory() {
    this._studioStoryGen = (this._studioStoryGen || 0) + 1;
    this.studioStoryUrl = null;
    this.studioStoryBusy = false;
    this.studioStoryNote = '';
    this.clearSocialExport?.();
    this.renderStudioStory?.();
  },

  renderStudioStory() {
    const ready = !!this.hasStudioMaster?.();
    const masterBusy = !!document.getElementById('product-form')?.classList.contains('is-studio-busy');
    const busy = !!this.studioStoryBusy || masterBusy;
    document.querySelectorAll('[data-studio-story]').forEach((btn) => {
      btn.classList.toggle('hidden', !ready);
      btn.disabled = busy;
      btn.textContent = this.studioStoryBusy ? 'Сторис…' : 'Сторис 9:16';
    });
    if (this.studioStoryBusy) {
      this.studioRetryButtons?.().forEach((btn) => { btn.disabled = true; });
    }
    const panel = document.getElementById('studio-story-panel');
    const img = document.getElementById('studio-story-preview');
    const status = document.getElementById('studio-story-status');
    const download = document.getElementById('studio-story-download');
    const show = !!(ready || this.studioStoryUrl || this.studioStoryBusy || this.studioStoryNote);
    if (panel) {
      panel.classList.toggle('hidden', !show);
      panel.hidden = !show;
    }
    if (img) {
      if (this.studioStoryUrl) {
        img.src = this.studioStoryUrl;
        img.hidden = false;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
      }
    }
    if (status) {
      status.textContent = this.studioStoryNote
        || (this.studioStoryBusy ? 'Снимаем сторис с фото карточки…' : '')
        || (this.studioStoryUrl
          ? 'Готово. В карточку не попадает — скачайте, пока эта карточка открыта.'
          : 'Кропы и пост скачиваются отсюда. В карточку они не записываются.');
    }
    if (download) download.hidden = !this.studioStoryUrl;
    this.renderSocialTools?.();
  },

  /**
   * У сторис бока ближе к шарам, низ композиции не режется.
   * Лишняя высота 9:16 остаётся сверху: набор шире, чем кадр высок.
   */
  async fitStudioStoryEdges(url) {
    const img = await this.loadImageForCheck(url);
    const blobSrc = String(img.src || '');
    try {
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      if (!iw || !ih) return url;
      const dw = 180;
      const dh = Math.max(1, Math.round(dw * ih / iw));
      const data = this.sampleImage(img, 0, 0, iw, ih, dw, dh);
      const at = (x, y) => {
        const i = (y * dw + x) * 4;
        return [data[i], data[i + 1], data[i + 2]];
      };
      const topLeft = at(2, 2);
      const topRight = at(Math.max(0, dw - 3), 2);
      const wall = [0, 1, 2].map((channel) => Math.round((topLeft[channel] + topRight[channel]) / 2));
      const row = new Array(dh).fill(0);
      const col = new Array(dw).fill(0);
      for (let y = 0; y < dh; y++) {
        for (let x = 0; x < dw; x++) {
          const pixel = at(x, y);
          const dist = Math.abs(pixel[0] - wall[0]) + Math.abs(pixel[1] - wall[1]) + Math.abs(pixel[2] - wall[2]);
          if (dist < 72) continue;
          row[y] += 1;
          col[x] += 1;
        }
      }
      const rowMin = Math.max(4, Math.round(dw * 0.04));
      const colMin = Math.max(4, Math.round(dh * 0.04));
      let x0 = -1;
      let x1 = -1;
      let y0 = -1;
      let y1 = -1;
      for (let y = 0; y < dh; y++) {
        if (row[y] < rowMin) continue;
        if (y0 < 0) y0 = y;
        y1 = y;
      }
      for (let x = 0; x < dw; x++) {
        if (col[x] < colMin) continue;
        if (x0 < 0) x0 = x;
        x1 = x;
      }
      if (x0 < 0 || y0 < 0 || x1 <= x0 || y1 <= y0) return url;
      const boxW = x1 - x0 + 1;
      const boxH = y1 - y0 + 1;
      const padX = Math.max(4, Math.round(boxW * 0.06));
      const padTop = Math.max(2, Math.round(boxH * 0.03));
      const padBot = Math.max(3, Math.round(boxH * 0.05));
      const px0 = Math.max(0, x0 - padX);
      const py0 = Math.max(0, y0 - padTop);
      const px1 = Math.min(dw - 1, x1 + padX);
      const py1 = Math.min(dh - 1, y1 + padBot);
      const bw = px1 - px0 + 1;
      const bh = py1 - py0 + 1;
      const aspect = 9 / 16;
      let winW;
      let winH;
      if (bw / bh > aspect) {
        winW = bw;
        winH = bw / aspect;
      } else {
        winH = bh;
        winW = bh * aspect;
      }
      if (winW > dw || winH > dh) {
        const fit = Math.min(dw / winW, dh / winH);
        winW *= fit;
        winH *= fit;
      }
      if (winW > dw * 0.96 && winH > dh * 0.96) return url;
      let wx = px0 + (bw - winW) / 2;
      let wy = py1 - winH + 1;
      wx = Math.max(0, Math.min(wx, dw - winW));
      wy = Math.max(0, Math.min(wy, dh - winH));
      if (x0 < wx || x1 > wx + winW || y0 < wy || y1 > wy + winH) return url;
      if ((y0 - wy) / winH > y0 / dh - 0.04) return url;
      const sx = Math.max(0, Math.round(wx / dw * iw));
      const sy = Math.max(0, Math.round(wy / dh * ih));
      const sw = Math.max(1, Math.min(iw - sx, Math.round(winW / dw * iw)));
      const sh = Math.max(1, Math.min(ih - sy, Math.round(winH / dh * ih)));
      // Пиксели модели сохраняем: файл 1080 здесь съел бы запас для крупных кропов.
      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      return await this.ensureHttpsPhotoUrl(canvas.toDataURL('image/jpeg', 0.92), 'studio-story.webp');
    } finally {
      if (blobSrc.startsWith('blob:')) URL.revokeObjectURL(blobSrc);
    }
  },

  async generateStudioStory() {
    if (document.getElementById('product-form')?.classList.contains('is-studio-busy')) {
      this.toast('Дождитесь окончания Master', 'info');
      return;
    }
    if (this.studioStoryBusy) return;
    if (!this.hasStudioMaster?.()) {
      this.toast('Сначала дождитесь Master', 'error');
      return;
    }
    const src = String(this.getStudioStorySourceUrl?.() || '').trim();
    if (!src) {
      this.toast('Нет фото карточки — сначала дождитесь Master', 'error');
      return;
    }
    const gen = (this._studioStoryGen || 0) + 1;
    this._studioStoryGen = gen;
    this.studioStoryBusy = true;
    this.studioStoryNote = '';
    this.studioStoryUrl = null;
    this.renderStudioStory();
    const statusEl = document.getElementById('studio-story-status');
    try {
      let scene = this.currentProduct?.scene || 'floor';
      if (!scene || scene === 'auto') scene = 'floor';
      let imageUrl = src;
      if (!/^https?:\/\//i.test(imageUrl)) {
        imageUrl = await this.ensureHttpsPhotoUrl(imageUrl, 'studio-card.webp');
        if (gen !== this._studioStoryGen) return;
      }
      const resultUrl = await this.callRephotographMaster(imageUrl, scene, statusEl, {
        aspect_ratio: '9:16',
        frame: 'story'
      });
      if (gen !== this._studioStoryGen) return;
      let url = String(resultUrl || '').trim();
      if (url.startsWith('data:') || url.startsWith('blob:')) {
        if (statusEl) statusEl.textContent = 'Сохраняю сторис для скачивания…';
        url = await this.ensureHttpsPhotoUrl(url, 'studio-story.webp');
      }
      if (gen !== this._studioStoryGen) return;
      if (!/^https?:\/\//i.test(url)) throw new Error('Сторис не сохранился');
      if (scene !== 'wall_only') {
        if (statusEl) statusEl.textContent = 'Поджимаю края кадра…';
        try {
          const fitted = await this.fitStudioStoryEdges(url);
          if (gen !== this._studioStoryGen) return;
          if (fitted) url = fitted;
        } catch (err) {
          console.warn('[Studio Pro] story edges', err);
        }
      }
      if (gen !== this._studioStoryGen) return;
      this.clearSocialStoryCrops?.();
      this.studioStoryUrl = url;
      this.studioStoryNote = 'Готово. В карточку не попадает — скачайте, пока эта карточка открыта.';
      this.toast('Сторис 9:16 готов — можно скачать', 'success');
    } catch (err) {
      if (gen !== this._studioStoryGen) return;
      console.error('[Studio Pro] story 9:16', err);
      this.studioStoryUrl = null;
      this.studioStoryNote = err?.message || 'Сторис не получился';
      this.toast(this.studioStoryNote, 'error');
    } finally {
      if (gen === this._studioStoryGen) {
        this.studioStoryBusy = false;
        this.renderStudioStory();
        this.studioRetryButtons?.().forEach((btn) => { btn.disabled = false; });
      }
    }
  },

  async downloadStudioStory() {
    const url = this.studioStoryUrl;
    if (!url) {
      this.toast('Сначала снимите сторис 9:16', 'info');
      return;
    }
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Файл не скачался');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = 'vigsharm-story-9x16.jpg';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
    } catch (err) {
      console.warn('[Studio Pro] story download', err);
      window.open(url, '_blank', 'noopener');
      this.toast('Файл открыт в новой вкладке — сохраните его оттуда', 'info');
    }
  },

  async ensureCeilingReferenceHttpsUrl() {
    const ver = this.REFERENCE_CEILING_VERSION || 'v1';
    const cached = this.studioReferenceCeilingUrl || '';
    if (this.studioReferenceCeilingVersion === ver && /^https?:\/\//i.test(cached)) return cached;

    const blobRes = await fetch(this.DEFAULT_REFERENCE_CEILING);
    if (!blobRes.ok) throw new Error('Не удалось загрузить эталон потолка');
    const blob = await blobRes.blob();
    const file = new File([blob], 'vigsharm-reference-ceiling.webp', { type: blob.type || 'image/webp' });
    const uploadResult = await this.uploadPhoto(file);
    if (!uploadResult.ok) {
      throw new Error(uploadResult.error || 'Не удалось загрузить эталон потолка');
    }
    this.studioReferenceCeilingUrl = uploadResult.url;
    this.studioReferenceCeilingVersion = ver;
    this.saveReferenceCeilingUrl?.();
    return uploadResult.url;
  },

  saveReferenceCeilingUrl() {
    try {
      this.writeAdminSettings?.({
        studioReferenceCeilingUrl: this.studioReferenceCeilingUrl || '',
        studioReferenceCeilingVersion: this.studioReferenceCeilingVersion || ''
      });
    } catch (e) {
      console.error('Ошибка сохранения эталона потолка:', e);
    }
  },

  async ensureTableReferenceHttpsUrl() {
    const ver = this.REFERENCE_TABLE_VERSION || 'v1';
    const cached = this.studioReferenceTableUrl || '';
    if (this.studioReferenceTableVersion === ver && /^https?:\/\//i.test(cached)) return cached;

    const blobRes = await fetch(this.DEFAULT_REFERENCE_TABLE);
    if (!blobRes.ok) throw new Error('Не удалось загрузить эталон столика');
    const blob = await blobRes.blob();
    const file = new File([blob], 'vigsharm-reference-table.jpg', { type: blob.type || 'image/jpeg' });
    const uploadResult = await this.uploadPhoto(file);
    if (!uploadResult.ok) {
      throw new Error(uploadResult.error || 'Не удалось загрузить эталон столика');
    }
    this.studioReferenceTableUrl = uploadResult.url;
    this.studioReferenceTableVersion = ver;
    this.saveReferenceTableUrl?.();
    return uploadResult.url;
  },

  async ensureBaubleTreeReferenceHttpsUrl() {
    const ver = this.REFERENCE_BAUBLE_TREE_VERSION || 'v1';
    const cached = this.studioReferenceBaubleTreeUrl || '';
    if (this.studioReferenceBaubleTreeVersion === ver && /^https?:\/\//i.test(cached)) return cached;

    const blobRes = await fetch(this.DEFAULT_REFERENCE_BAUBLE_TREE);
    if (!blobRes.ok) throw new Error('Нет эталона ёлки: assets/reference/reference-bauble-tree.webp');
    const blob = await blobRes.blob();
    const file = new File([blob], 'vigsharm-reference-bauble-tree.webp', { type: blob.type || 'image/webp' });
    const uploadResult = await this.uploadPhoto(file);
    if (!uploadResult.ok) {
      throw new Error(uploadResult.error || 'Не удалось загрузить эталон ёлки');
    }
    this.studioReferenceBaubleTreeUrl = uploadResult.url;
    this.studioReferenceBaubleTreeVersion = ver;
    this.saveReferenceBaubleTreeUrl?.();
    return uploadResult.url;
  },

  saveReferenceBaubleTreeUrl() {
    try {
      this.writeAdminSettings?.({
        studioReferenceBaubleTreeUrl: this.studioReferenceBaubleTreeUrl || '',
        studioReferenceBaubleTreeVersion: this.studioReferenceBaubleTreeVersion || ''
      });
    } catch (e) {
      console.error('Ошибка сохранения эталона ёлки:', e);
    }
  },

  async ensureBaubleTableReferenceHttpsUrl() {
    const ver = this.REFERENCE_BAUBLE_TABLE_VERSION || 'v1';
    const cached = this.studioReferenceBaubleTableUrl || '';
    if (this.studioReferenceBaubleTableVersion === ver && /^https?:\/\//i.test(cached)) return cached;

    const blobRes = await fetch(this.DEFAULT_REFERENCE_BAUBLE_TABLE);
    if (!blobRes.ok) throw new Error('Нет эталона новогоднего стола');
    const blob = await blobRes.blob();
    const file = new File([blob], 'vigsharm-reference-bauble-table.jpg', { type: blob.type || 'image/jpeg' });
    const uploadResult = await this.uploadPhoto(file);
    if (!uploadResult.ok) {
      throw new Error(uploadResult.error || 'Не удалось загрузить эталон новогоднего стола');
    }
    this.studioReferenceBaubleTableUrl = uploadResult.url;
    this.studioReferenceBaubleTableVersion = ver;
    this.saveReferenceBaubleTableUrl?.();
    return uploadResult.url;
  },

  saveReferenceBaubleTableUrl() {
    try {
      this.writeAdminSettings?.({
        studioReferenceBaubleTableUrl: this.studioReferenceBaubleTableUrl || '',
        studioReferenceBaubleTableVersion: this.studioReferenceBaubleTableVersion || ''
      });
    } catch (e) {
      console.error('Ошибка сохранения эталона новогоднего стола:', e);
    }
  },

  saveReferenceTableUrl() {
    try {
      this.writeAdminSettings?.({
        studioReferenceTableUrl: this.studioReferenceTableUrl || '',
        studioReferenceTableVersion: this.studioReferenceTableVersion || ''
      });
    } catch (e) {
      console.error('Ошибка сохранения эталона столика:', e);
    }
  },

  async ensureLedReferenceHttpsUrl() {
    const ver = this.REFERENCE_LED_VERSION || 'v1';
    const cached = this.studioReferenceLedUrl || '';
    if (this.studioReferenceLedVersion === ver && /^https?:\/\//i.test(cached)) return cached;

    const blobRes = await fetch(this.DEFAULT_REFERENCE_LED);
    if (!blobRes.ok) throw new Error('Не удалось загрузить тёмный эталон для светящихся шаров');
    const blob = await blobRes.blob();
    const file = new File([blob], 'vigsharm-reference-led-dark.webp', { type: blob.type || 'image/webp' });
    const uploadResult = await this.uploadPhoto(file);
    if (!uploadResult.ok) {
      throw new Error(uploadResult.error || 'Не удалось загрузить тёмный эталон для светящихся шаров');
    }
    this.studioReferenceLedUrl = uploadResult.url;
    this.studioReferenceLedVersion = ver;
    return uploadResult.url;
  },

  async ensureReferenceHttpsUrl(scene) {
    if (scene === 'unit_balloon' && this.getUnitBalloonType?.() === 'led') {
      return this.ensureLedReferenceHttpsUrl();
    }
    if (scene === 'ceiling') return this.ensureCeilingReferenceHttpsUrl();
    if (scene === 'table') return this.ensureTableReferenceHttpsUrl();
    if (scene === 'bauble') {
      return (this.getBaublePose?.() || 'tree') === 'tree'
        ? this.ensureBaubleTreeReferenceHttpsUrl()
        : this.ensureBaubleTableReferenceHttpsUrl();
    }
    let url = this.getReferenceBackgroundUrl();
    if (!url) throw new Error('Эталонный фон не найден');
    if (url.startsWith('https://') || url.startsWith('http://')) return url;

    const blobRes = await fetch(url);
    if (!blobRes.ok) throw new Error('Не удалось загрузить эталонный фон');
    const blob = await blobRes.blob();
    const file = new File([blob], 'vigsharm-reference.webp', { type: blob.type || 'image/webp' });
    const uploadResult = await this.uploadPhoto(file);
    if (!uploadResult.ok) {
      throw new Error(uploadResult.error || 'Не удалось загрузить эталон в Cloudinary');
    }
    this.studioReferenceBackgroundUrl = uploadResult.url;
    this.saveReferenceBackgroundUrl?.();
    return uploadResult.url;
  },

  async callRephotographMaster(imageUrl, scene, statusEl, format) {
    // Без restore: лишний шаг (часто content-policy на персонажах) и +1–3 мин.
    const keepBg = scene === 'arch';
    const shotLabel = format?.frame === 'story' ? 'Сторис 9:16' : 'Master';
    const referenceUrl = keepBg ? '' : await this.ensureReferenceHttpsUrl(scene);
    const startJob = async (prefer) => {
      let lastErr = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const res = await fetch(`${this.workerUrl}/api/studio/rephotograph`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
            body: JSON.stringify({
              image_url: imageUrl,
              ...(keepBg ? {} : { reference_url: referenceUrl }),
              scene,
              unit_type: scene === 'unit_balloon' ? (this.getUnitBalloonType?.() || '') : '',
              bouquet_type: scene === 'handheld_bouquet' ? (this.getBouquetType?.() || '') : '',
              surprise_pose: scene === 'surprise' ? (this.getSurprisePose?.() || 'stand') : '',
              bauble_pose: scene === 'bauble' ? (this.getBaublePose?.() || 'tree') : '',
              photozone_type: scene === 'photozone' ? (this.getPhotozoneType?.() || 'frame') : undefined,
              resolution: format?.frame === 'story' ? '4K' : '2K',
              prefer,
              ...(format?.aspect_ratio ? { aspect_ratio: format.aspect_ratio, frame: format.frame } : {})
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok || (!data.job_id && !data.result_url)) {
            throw new Error(data.error || `Rephotograph HTTP ${res.status}`);
          }
          return data;
        } catch (err) {
          lastErr = err;
          const net = /failed to fetch|networkerror|load failed|connection/i.test(String(err?.message || err));
          if (!net || attempt === 2) throw err;
          console.warn('[Studio Pro] rephotograph fetch retry', attempt, err);
          if (statusEl) statusEl.textContent = `↻ Сеть сбойнула — повтор ${attempt + 1}/2…`;
          await new Promise((r) => setTimeout(r, 800 * attempt));
        }
      }
      throw lastErr;
    };

    if (statusEl) {
      statusEl.textContent = scene === 'arch'
        ? '🌈 Арка: переснимаем гирлянду, фон как на фото...'
        : scene === 'handheld_bouquet'
        ? '✋ Manus: AI переснимает букет — стена + рука...'
        : this.isWalkerOnFloor?.(scene)
          ? '🪵 Ходячая фигура: стена + пол, как напольная...'
        : this.isFloatOnFloor?.(scene)
          ? '🎈 Парящий шар: леска, грузик и пол...'
          : scene === 'ceiling'
          ? '☁️ Потолок: связка сверху, линия потолка, без пола...'
          : scene === 'table'
          ? '🪑 Столик: подарок на крышке, стол не убираем...'
          : scene === 'bauble'
          ? ((this.getBaublePose?.() || 'tree') === 'tree'
            ? '🎄 Ёлка: шар вешаем на ветку...'
            : '🎄 Стол: шары лежат на новогоднем столе...')
          : (scene === 'unit_balloon' && this.getUnitBalloonType?.() === 'led')
          ? '💡 Светящийся шар: тёмный фон, светодиод оставляем...'
          : (scene === 'wall_only' || scene === 'unit_balloon')
          ? '🧱 Manus: sunburst → banana pro → banana...'
          : '📸 AI переснимает в студии (sunburst → banana pro → banana)...';
    }

    const takeResult = async (data, maxAttempts) => {
      if (data?.result_url) return data.result_url;
      return this.pollStudioStatusSimple(data.job_id, {
        maxAttempts,
        statusEl,
        label: data.model || shotLabel
      });
    };

    // quality (sunburst/gpt) ждём дольше.
    // При сбое: Nano Banana Pro с товаром и эталоном.
    // Чат — только если Pro не принял два фото. Banana 2 — последний шанс.
    const genFailRe = /не удалось сгенерировать|возвращены на баланс|обработка не удалась|модель отклонила|таймаут обработки|failed to fetch|networkerror|load failed|rephotograph http|ошибка rephotograph|не вернул job_id|abort|content.?policy|copyright|авторск|safety|nsfw|moderation|rejected|violat/i;
    const jobRanRe = /обработка не удалась|таймаут обработки|модель отклонила/;
    let data;
    try {
      data = await startJob('quality');
      if (statusEl) statusEl.textContent = `⏳ ${shotLabel} (${data.model || 'quality'}, до ~4.5 мин)...`;
      const firstUrl = await takeResult(data, 90);
      const needsRoom = !keepBg && format?.frame !== 'story';
      if (needsRoom && await this.looksLikeStretchedSource(imageUrl, firstUrl)) {
        if (statusEl) statusEl.textContent = 'Кадр не изменился — повтор не запускаю';
        throw new Error('Модель вернула то же фото — кадр не изменился');
      }
      return firstUrl;
    } catch (err) {
      const msg = String(err?.message || err);
      // Do NOT match bare "failed" — that catches "Failed to fetch" (503/CORS) incorrectly
      if (!genFailRe.test(msg)) throw err;
      console.warn('[Studio Pro] quality job failed, fallback pro:', msg);
      if (statusEl) statusEl.textContent = '↻ sunburst/gpt не выдал кадр — пробуем nano-banana pro...';
      this.toast('Дорогая модель не выдала кадр — пробуем banana pro', 'info');
      try {
        data = await startJob('pro');
        if (statusEl) statusEl.textContent = `⏳ ${shotLabel} (${data.model || 'banana pro'})...`;
        return await takeResult(data, 100);
      } catch (proErr) {
        const proMsg = String(proErr?.message || proErr);
        if (!genFailRe.test(proMsg)) throw proErr;
        if (!jobRanRe.test(proMsg)) {
          console.warn('[Studio Pro] banana pro rejected the pair, fallback chat:', proMsg);
          if (statusEl) statusEl.textContent = '↻ Pro не принял два фото — пробуем чат...';
          this.toast('Banana Pro не принял эталон — пробуем чат', 'info');
          try {
            data = await startJob('pro-chat');
            if (statusEl) statusEl.textContent = `⏳ ${shotLabel} (${data.model || 'чат'})...`;
            return await takeResult(data, 40);
          } catch (chatErr) {
            const chatMsg = String(chatErr?.message || chatErr);
            if (!genFailRe.test(chatMsg)) throw chatErr;
            console.warn('[Studio Pro] pro chat failed, fallback banana:', chatMsg);
          }
        } else {
          console.warn('[Studio Pro] banana pro job failed, fallback banana:', proMsg);
        }
        if (statusEl) statusEl.textContent = '↻ Последний шанс — nano-banana...';
        this.toast('Пробуем banana', 'info');
        data = await startJob('banana');
        if (statusEl) statusEl.textContent = `⏳ ${shotLabel} (${data.model || 'banana'})...`;
        return await takeResult(data, 100);
      }
    }
  },

  bouquetAllowsExtraPhotos() {
    if (this.isCardGalleryProduct?.()) return true;
    const scene = this.currentProduct?.scene || document.getElementById('scene-select')?.value || '';
    const cat = document.getElementById('product-category')?.value || this.currentProduct?.category || '';
    const type = this.getBouquetType?.() || '';
    return scene === 'handheld_bouquet' || !!type || /букет/i.test(String(cat));
  },

  async finishMasterWorkflow(masterImageUrl, statusEl) {
    let url = String(masterImageUrl || '').trim();
    if (!url) throw new Error('Модель не вернула фото');
    if (url.startsWith('data:') || url.startsWith('blob:')) {
      if (statusEl) statusEl.textContent = '☁️ Сохраняю новое фото...';
      url = await this.ensureHttpsPhotoUrl(url, 'studio-master.webp');
    }
    if (!/^https?:\/\//i.test(url)) throw new Error('Новое фото не сохранилось');
    const source = this.studioSourceUrl || this.studioCompare?.original || '';
    if (source && url.split('?')[0] === String(source).split('?')[0]) {
      throw new Error('Модель вернула то же фото — кадр не изменился');
    }

    this.studioMasterBackupUrl = url;
    this.studioMasterBaseUrl = url;
    this.studioMasterDataUrl = url;
    this.studioCompare.master = url;
    this.renderStudioCompare();
    this.hidePlacementEditor(true);
    this.showSignTextEditor();

    const masterPhoto = { id: Date.now() + '_master', url, uploaded: true, type: 'master' };
    if (this.bouquetAllowsExtraPhotos?.()) {
      const sourceBase = String(source || '').split('?')[0];
      const masterBase = url.split('?')[0];
      const extras = (this.currentProduct.photos || []).filter((photo) => {
        const base = String(photo?.url || '').split('?')[0];
        if (!base || base === masterBase || base === sourceBase) return false;
        if (photo.type === 'master') return false;
        return true;
      });
      this.currentProduct.photos = [masterPhoto].concat(extras);
    } else {
      this.currentProduct.photos = [masterPhoto];
    }
    this.renderPhotos();
    this.setStudioBusy?.(false);
    this.showSourceWorkPreview?.(masterImageUrl);
    this.invalidateAiAutoFill?.({ clearFilled: true });
    this.syncEditorSteps?.();

    if (statusEl) {
      statusEl.textContent = this.isUnitBalloonMode?.()
        ? '✅ Master готов — цена → ИИ определит персонажа'
        : '✅ Master готов — цена + состав → ИИ заполнит сам';
    }
    this.toast(
      this.isUnitBalloonMode?.()
        ? 'Master готов — укажите цену'
        : 'Master готов — укажите цену и состав',
      'success'
    );
    this.notifyMasterDone?.('ok', {
      title: 'Master готов',
      body: this.isUnitBalloonMode?.()
        ? 'Цена — ИИ определит персонажа'
        : 'Цена и состав — ИИ заполнит карточку сам'
    });
    this.syncAIFillGate?.();
    this.syncUnitCharacterWrap?.();
    this.scheduleUnitCharacterDetect?.();
    this.saveActiveStudioDraft?.();
    this.goStep1Phase?.('c', { skipGate: true });
    // Если цена и состав уже заполнены — сразу открыть шаг 2 (ИИ стартует сам)
    if (this.canUnlockEditorStep2?.()) {
      setTimeout(() => this.goEditorStep2?.(), 300);
    }
  },

  async callCompositeMaster(imageUrl, scene, statusEl) {
    if (statusEl) statusEl.textContent = '✂️ Маска товара: удаление фона...';
    const res = await fetch(`${this.workerUrl}/api/studio/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
      body: JSON.stringify({ image_url: imageUrl, scene, prompt: '' })
    });
    if (!res.ok) {
      throw new Error(`Remove BG API error (${res.status}): ${await res.text()}`);
    }
    const data = await res.json();
    if (!data.ok || !data.job_id) {
      throw new Error(data.error || 'Не удалось запустить Remove BG');
    }

    if (statusEl) statusEl.textContent = '⏳ Remove BG... (30–90 сек)';
    const transparentPng = await this.pollStudioStatusSimple(data.job_id, {
      maxAttempts: 40,
      statusEl,
      label: 'Remove BG'
    });

    if (statusEl) statusEl.textContent = '🖼️ Композит на эталон + маска...';
    const cutout = await this.prepareCutoutFromPng(transparentPng, { catalogGrade: true });
    const MASTER_SIZE = this.MASTER_SIZE || 2048;
    const pos = this.getProductPositioning(scene, cutout.width, cutout.height, MASTER_SIZE);
    const placement = this.clampPlacementInset({
      x: pos.drawX / MASTER_SIZE,
      y: pos.drawY / MASTER_SIZE,
      w: pos.drawWidth / MASTER_SIZE,
      h: pos.drawHeight / MASTER_SIZE
    }, this.isWallOnlyScene(scene) ? 0.07 : 0.04);

    const bgUrl = await this.ensureReferenceHttpsUrl();
    const layers = await this.composeWithBackground(cutout.dataUrl, bgUrl, scene, placement, {
      alreadyCropped: true,
      catalogCutout: true,
      returnLayers: true
    });

    // AI: only room/shadows; then force product pixels back (mask lock)
    try {
      if (statusEl) statusEl.textContent = '☁️ Загрузка композита для сшивки фона...';
      const compositeHttps = await this.ensureHttpsPhotoUrl(layers.masterDataUrl, 'studio-bg-lock.webp');
      if (statusEl) statusEl.textContent = '✨ ИИ сшивает только фон (товар зафиксирован)...';
      const enhRes = await fetch(`${this.workerUrl}/api/studio/enhance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
        body: JSON.stringify({
          image_url: compositeHttps,
          reference_url: bgUrl,
          scene,
          resolution: '2K',
          mode: 'bg_lock'
        })
      });
      const enhData = await enhRes.json().catch(() => ({}));
      if (!enhRes.ok || !enhData.ok || !enhData.job_id) {
        throw new Error(enhData.error || `bg_lock HTTP ${enhRes.status}`);
      }
      if (statusEl) statusEl.textContent = '⏳ Сшивка фона... (1–3 мин)';
      const aiUrl = await this.pollStudioStatusSimple(enhData.job_id, {
        maxAttempts: 70,
        statusEl,
        label: 'Сшивка фона'
      });
      if (statusEl) statusEl.textContent = '🔒 Возвращаем товар по маске...';
      return await this.lockProductOverAi(aiUrl, layers.masterDataUrl, layers.maskDataUrl);
    } catch (err) {
      console.warn('[Studio Pro] bg_lock failed, plain composite:', err);
      this.toast('ИИ не сшил фон — оставляем композит на эталоне', 'info');
      if (statusEl) statusEl.textContent = '⚠️ Без ИИ-сшивки — композит на эталоне';
      return layers.masterDataUrl;
    }
  },

  async createMasterForScene(imageUrl, scene, statusEl) {
    return await this.callRephotographMaster(imageUrl, scene, statusEl);
  },

  async retryStudioMaster() {
    const src = this.getStudioRemasterSourceUrl?.();
    if (!src) {
      this.toast('Нет исходного фото для пересоздания — загрузите фото', 'error');
      return;
    }

    this.ensureNotifyPermission?.();

    const btns = this.studioRetryButtons?.() || [];
    btns.forEach((btn) => { btn.disabled = true; });
    const statusEl = document.getElementById('studio-status');

    const keptMaster = this.studioMasterDataUrl || this.studioMasterBackupUrl || this.studioCompare?.master
      || this.currentProduct?.photos?.[0]?.url;
    this.studioMasterBackupUrl = keptMaster || this.studioMasterBackupUrl;
    // Запомнить исходник (если пересоздаём со старого Master — он станет «оригиналом» для следующих раз)
    if (!this.studioSourceUrl && !this.studioCompare?.original) {
      this.studioSourceUrl = src;
      this.studioCompare = this.studioCompare || {};
      this.studioCompare.original = src;
    }

    try {
      let scene = this.currentProduct?.scene || 'floor';
      if (!scene || scene === 'auto') scene = 'floor';
      if (statusEl) statusEl.textContent = '↻ Новый Master… предыдущий сохранён до успеха';
      this.setStudioBusy?.(true);
      this.showSourceWorkPreview?.(src);
      const masterImageUrl = await this.createMasterForScene(src, scene, statusEl);
      await this.finishMasterWorkflow(masterImageUrl, statusEl);
    } catch (err) {
      console.error('[Studio Pro] retry', err);
      this.setStudioBusy?.(false);
      if (keptMaster) {
        this.studioMasterDataUrl = keptMaster;
        this.studioCompare.master = keptMaster;
        this.renderStudioCompare();
        if (statusEl) statusEl.textContent = '❌ Новый Master не вышел — оставлен предыдущий';
        this.toast('Ошибка — предыдущий Master сохранён', 'error');
      } else {
        if (statusEl) statusEl.textContent = '❌ ' + err.message;
        this.toast(err.message, 'error');
      }
      this.notifyMasterDone?.('error', {
        title: 'Master не готов',
        body: err.message || 'Ошибка пересоздания'
      });
    } finally {
      this.setStudioBusy?.(false);
      btns.forEach((btn) => { btn.disabled = false; });
      await this.refreshStudioCheckpointUi();
    }
  },

  renderStudioCompare() {
    const root = document.getElementById('studio-compare');
    if (!root) return;
    const slots = [
      { key: 'original', imgId: 'studio-compare-original', emptyId: 'studio-compare-original-empty', emptyText: '—' },
      { key: 'master', imgId: 'studio-compare-master', emptyId: 'studio-compare-master-empty', emptyText: '—' }
    ];
    let any = false;
    for (const s of slots) {
      const url = this.studioCompare?.[s.key] || null;
      const img = document.getElementById(s.imgId);
      const empty = document.getElementById(s.emptyId);
      if (url) {
        any = true;
        if (img) {
          img.src = url;
          img.classList.remove('hidden');
        }
        empty?.classList.add('hidden');
      } else {
        if (img) {
          img.removeAttribute('src');
          img.classList.add('hidden');
        }
        if (empty) {
          empty.textContent = s.emptyText;
          empty.classList.remove('hidden');
        }
      }
    }
    root.classList.toggle('hidden', !any);
    const fold = document.getElementById('studio-compare-fold');
    if (fold) fold.classList.toggle('hidden', !any);
  },

  openStudioCompareSlot(key) {
    const url = this.studioCompare?.[key];
    if (!url) return;
    this.openLightbox(url);
  },

  async getDisplayBackgroundUrl(scene) {
    const bgUrl = this.getReferenceBackgroundUrl();
    if (!this.isWallOnlyScene(scene)) return bgUrl;

    const bgImg = await this.loadImage(bgUrl);
    const wallH = Math.round(bgImg.height * 0.58);
    const c = document.createElement('canvas');
    c.width = bgImg.width;
    c.height = wallH;
    c.getContext('2d').drawImage(bgImg, 0, 0, bgImg.width, wallH, 0, 0, bgImg.width, wallH);
    return c.toDataURL('image/png');
  },

  // === Studio Pro FLOW (Manus-style rephotograph) ===
  async processStudioProNew() {
    if (this.currentProduct.photos.length === 0) {
      this.toast('Загрузите хотя бы одно фото', 'error');
      return;
    }

    this.ensureNotifyPermission?.();

    const btn = document.getElementById('process-studio-btn');
    const statusEl = document.getElementById('studio-status');
    const nextBtn = document.getElementById('step1-a-next');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Обработка...';
    }
    if (nextBtn) {
      nextBtn.disabled = true;
      nextBtn.textContent = 'Создаём Master…';
    }
    this.hideCropEditor();
    this.hidePlacementEditor(true);
    this.hideSignTextEditor?.();
    this.signTextFrame = null;
    this.studioMasterBaseUrl = null;
    this.studioCompare = { original: null, master: null };
    this.clearStudioStory?.();
    this.renderStudioCompare();

    try {
      const scene = this.currentProduct.scene || 'floor';
      const mode = this.usesCompositeMode(scene) ? 'composite' : 'rephotograph';
      console.log('[Studio Pro] ====== START ======', { scene, mode });
      this.syncStudioModeHint();

      const mainPhoto = this.currentProduct.photos[0];
      const savedOriginal = this.studioSourceUrl
        || this.studioCompare?.original
        || this.currentProduct?.client_options?.studio_original_url
        || null;
      // При редактировании: если главное уже Master и есть сохранённый оригинал — переснимаем с него
      const remasterFromOriginal = !!(mainPhoto?.type === 'master' && savedOriginal && !mainPhoto.file);

      let imageUrl = remasterFromOriginal ? savedOriginal : mainPhoto.url;
      if (!remasterFromOriginal && !mainPhoto.uploaded && mainPhoto.file) {
        statusEl.textContent = '☁️ Загрузка в Cloudinary...';
        const uploadResult = await this.uploadPhoto(mainPhoto.file);
        if (!uploadResult.ok) {
          throw new Error(`Cloudinary upload failed: ${uploadResult.error}`);
        }
        imageUrl = uploadResult.url;
        mainPhoto.url = imageUrl;
        mainPhoto.uploaded = true;
      }

      this.studioSourceUrl = remasterFromOriginal ? savedOriginal : imageUrl;
      this.studioCompare.original = this.studioSourceUrl;
      this.setStudioBusy?.(true);
      this.showSourceWorkPreview?.(imageUrl);
      this.goStep1Phase?.('c', { skipGate: true });

      const masterImageUrl = await this.createMasterForScene(imageUrl, scene, statusEl);
      await this.finishMasterWorkflow(masterImageUrl, statusEl);
    } catch (error) {
      console.error('[Studio Pro] ❌', error);
      statusEl.textContent = '❌ Ошибка: ' + error.message;
      this.toast(error.message, 'error');
      this.setStudioBusy?.(false);
      this.notifyMasterDone?.('error', {
        title: 'Master не готов',
        body: error.message || 'Ошибка генерации'
      });
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '✨ Создать Master';
      }
      if (nextBtn) {
        nextBtn.disabled = false;
        nextBtn.textContent = this.isUnitBalloonMode?.() ? 'Далее: цена →' : 'Далее: состав →';
      }
      this.setStudioBusy?.(false);
      await this.refreshStudioCheckpointUi();
    }
  },

  // === Placement editor ===
  async showPlacementEditor(scene) {
    const editor = document.getElementById('placement-editor');
    const bgEl = document.getElementById('placement-bg');
    const cutEl = document.getElementById('placement-cutout');
    const scaleEl = document.getElementById('placement-scale');
    if (!editor || !bgEl || !cutEl) return;

    const displayBg = await this.getDisplayBackgroundUrl(scene);
    bgEl.src = displayBg;
    cutEl.src = this.studioCutoutDataUrl;

    editor.classList.remove('hidden');
    this.syncPlacementDom();
    this.setupPlacementInteractions();

    if (scaleEl && this.studioPlacement) {
      scaleEl.value = Math.round(this.studioPlacement.w * 100);
    }
  },

  hidePlacementEditor(clearCutout = true) {
    const editor = document.getElementById('placement-editor');
    if (editor) editor.classList.add('hidden');
    this._placementDrag = null;
    if (clearCutout) {
      this.studioCutoutDataUrl = null;
      this.studioPlacement = null;
    }
  },

  syncPlacementDom() {
    const cutEl = document.getElementById('placement-cutout');
    const p = this.studioPlacement;
    if (!cutEl || !p) return;
    cutEl.style.left = (p.x * 100) + '%';
    cutEl.style.top = (p.y * 100) + '%';
    cutEl.style.width = (p.w * 100) + '%';
    cutEl.style.height = (p.h * 100) + '%';
  },

  resetPlacement() {
    if (!this.studioCutoutDataUrl || !this.studioPlacementAspect) return;
    const scene = this.currentProduct?.scene || 'floor';
    const MASTER_SIZE = this.MASTER_SIZE || 2048;
    const fakeW = 1000;
    const fakeH = fakeW / this.studioPlacementAspect;
    const pos = this.getProductPositioning(scene, fakeW, fakeH, MASTER_SIZE);
    this.studioPlacement = this.clampPlacementInset({
      x: pos.drawX / MASTER_SIZE,
      y: pos.drawY / MASTER_SIZE,
      w: pos.drawWidth / MASTER_SIZE,
      h: pos.drawHeight / MASTER_SIZE
    });
    this.syncPlacementDom();
    const scaleEl = document.getElementById('placement-scale');
    if (scaleEl) scaleEl.value = Math.round(this.studioPlacement.w * 100);
    const status = document.getElementById('placement-status');
    if (status) status.textContent = 'Стартовая позиция восстановлена';
  },

  onPlacementScaleInput(value) {
    if (!this.studioPlacement || !this.studioPlacementAspect) return;
    let w = Math.max(0.25, Math.min(0.86, Number(value) / 100));
    let h = w / this.studioPlacementAspect;
    if (h > 0.86) {
      h = 0.86;
      w = h * this.studioPlacementAspect;
    }
    const cx = this.studioPlacement.x + this.studioPlacement.w / 2;
    const cy = this.studioPlacement.y + this.studioPlacement.h / 2;
    let x = cx - w / 2;
    let y = cy - h / 2;
    this.studioPlacement = this.clampPlacementInset({ x, y, w, h });
    this.syncPlacementDom();
  },

  setupPlacementInteractions() {
    const stage = document.getElementById('placement-stage');
    const cutEl = document.getElementById('placement-cutout');
    if (!stage || !cutEl || stage.dataset.placeWired === '1') return;
    stage.dataset.placeWired = '1';

    const onMove = (clientX, clientY) => {
      if (!this._placementDrag || !this.studioPlacement) return;
      const rect = stage.getBoundingClientRect();
      const dx = (clientX - this._placementDrag.startX) / rect.width;
      const dy = (clientY - this._placementDrag.startY) / rect.height;
      const start = this._placementDrag.start;
      this.studioPlacement = this.clampPlacementInset({
        ...start,
        x: start.x + dx,
        y: start.y + dy
      });
      this.syncPlacementDom();
    };

    const endDrag = () => { this._placementDrag = null; };

    cutEl.addEventListener('pointerdown', (e) => {
      if (!this.studioPlacement) return;
      e.preventDefault();
      this._placementDrag = {
        startX: e.clientX,
        startY: e.clientY,
        start: { ...this.studioPlacement }
      };
      cutEl.setPointerCapture?.(e.pointerId);
    });

    stage.addEventListener('pointermove', (e) => onMove(e.clientX, e.clientY));
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  },

  async uploadDataUrlToCloudinary(dataUrl, filename = 'studio-master.webp') {
    const blobRes = await fetch(dataUrl);
    const blob = await blobRes.blob();
    const file = new File([blob], filename, { type: blob.type || 'image/webp' });
    const upload = typeof this.uploadPhoto === 'function' ? this.uploadPhoto.bind(this) : null;
    if (!upload) {
      throw new Error('uploadPhoto недоступен — обновите страницу (Ctrl+F5)');
    }
    const uploadResult = await upload(file);
    if (!uploadResult || !uploadResult.ok) {
      throw new Error((uploadResult && uploadResult.error) || 'Cloudinary upload failed');
    }
    return uploadResult.url;
  },

  async ensureHttpsPhotoUrl(url, filename = 'photo.webp') {
    if (!url) throw new Error('Пустой URL фото');
    if (url.startsWith('https://') || url.startsWith('http://')) return url;
    if (!window.CloudinaryUploader) {
      throw new Error('Cloudinary не загружен — обновите страницу (Ctrl+F5)');
    }
    return this.uploadDataUrlToCloudinary(url, filename);
  },

  async ensurePhotosOnCloudinary(urls) {
    const out = [];
    for (let i = 0; i < urls.length; i++) {
      out.push(await this.ensureHttpsPhotoUrl(urls[i], `studio-${i + 1}.webp`));
    }
    return out;
  },

  async restoreSourcePhoto(imageUrl, statusEl) {
    const res = await fetch(`${this.workerUrl}/api/studio/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
      body: JSON.stringify({ image_url: imageUrl, resolution: '2K' })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok || !data.job_id) {
      throw new Error(data.error || `Restore HTTP ${res.status}`);
    }
    if (statusEl) statusEl.textContent = '⏳ Restore исходника... (1–2 мин)';
    return await this.pollStudioStatusSimple(data.job_id);
  },

  async enhanceMasterWithAI(masterDataUrl, scene, statusEl, opts = {}) {
    const gentle = !!opts.gentle || this.isWallOnlyScene(scene);
    statusEl.textContent = '☁️ Загрузка Master для AI...';
    const httpsUrl = await this.uploadDataUrlToCloudinary(masterDataUrl, 'studio-compose.webp');

    statusEl.textContent = gentle
      ? '✨ AI: только шов и тень (геометрия locked)...'
      : '✨ AI переснимает в комнате (2K)...';
    const res = await fetch(`${this.workerUrl}/api/studio/enhance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
      body: JSON.stringify({
        image_url: httpsUrl,
        scene,
        resolution: gentle ? '2K' : '2K',
        mode: gentle ? 'gentle' : 'rephotograph'
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok || !data.job_id) {
      throw new Error(data.error || `Enhance HTTP ${res.status}`);
    }

    statusEl.textContent = gentle ? '⏳ Лёгкая AI-доводка...' : '⏳ AI-доводка 2K... (1–2 мин)';
    return await this.pollStudioStatusSimple(data.job_id);
  },

  /**
   * @param placement normalized {x,y,w,h} optional — if set, used instead of auto floorY
   * @param opts.alreadyCropped if true, skip harden+bbox (cutout already prepared)
   */
  async composeWithBackground(transparentPngDataUrl, backgroundUrl, scene, placement = null, opts = {}) {
    const MASTER_SIZE = this.MASTER_SIZE || 2048;
    const bgImg = await this.loadImage(backgroundUrl);
    const productImg = await this.loadImage(transparentPngDataUrl);

    let croppedCanvas;
    let boxW, boxH;

    if (opts.alreadyCropped) {
      croppedCanvas = document.createElement('canvas');
      croppedCanvas.width = productImg.width;
      croppedCanvas.height = productImg.height;
      croppedCanvas.getContext('2d').drawImage(productImg, 0, 0);
      boxW = productImg.width;
      boxH = productImg.height;
    } else {
      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      tempCanvas.width = productImg.width;
      tempCanvas.height = productImg.height;
      tempCtx.drawImage(productImg, 0, 0);
      let imageData = tempCtx.getImageData(0, 0, productImg.width, productImg.height);
      this.hardenAlphaChannel(imageData);
      tempCtx.putImageData(imageData, 0, 0);
      const boundingBox = this.getAlphaBoundingBox(imageData);
      croppedCanvas = document.createElement('canvas');
      croppedCanvas.width = boundingBox.width;
      croppedCanvas.height = boundingBox.height;
      croppedCanvas.getContext('2d').drawImage(
        tempCanvas,
        boundingBox.x, boundingBox.y, boundingBox.width, boundingBox.height,
        0, 0, boundingBox.width, boundingBox.height
      );
      boxW = boundingBox.width;
      boxH = boundingBox.height;
    }

    let drawX, drawY, drawWidth, drawHeight;
    if (placement) {
      drawX = placement.x * MASTER_SIZE;
      drawY = placement.y * MASTER_SIZE;
      drawWidth = placement.w * MASTER_SIZE;
      drawHeight = placement.h * MASTER_SIZE;
    } else {
      const positioning = this.getProductPositioning(scene, boxW, boxH, MASTER_SIZE);
      drawX = positioning.drawX;
      drawY = positioning.drawY;
      drawWidth = positioning.drawWidth;
      drawHeight = positioning.drawHeight;
    }

    console.log('[Canvas] placement', { drawX, drawY, drawWidth, drawHeight, manual: !!placement });

    const finalCanvas = document.createElement('canvas');
    const finalCtx = finalCanvas.getContext('2d');
    finalCanvas.width = MASTER_SIZE;
    finalCanvas.height = MASTER_SIZE;
    finalCtx.imageSmoothingEnabled = true;
    finalCtx.imageSmoothingQuality = 'high';

    if (this.isWallOnlyScene(scene)) {
      const wallH = Math.round(bgImg.height * 0.58);
      finalCtx.drawImage(bgImg, 0, 0, bgImg.width, wallH, 0, 0, MASTER_SIZE, MASTER_SIZE);
      this.drawSoftContactShadow(finalCtx, croppedCanvas, drawX, drawY, drawWidth, drawHeight, {
        wall: true,
        catalog: !!opts.catalogCutout
      });
    } else {
      finalCtx.drawImage(bgImg, 0, 0, MASTER_SIZE, MASTER_SIZE);
      this.drawSoftContactShadow(finalCtx, croppedCanvas, drawX, drawY, drawWidth, drawHeight, {
        wall: false,
        catalog: !!opts.catalogCutout
      });
    }

    // Hand plate composite disabled — handheld uses Manus AI rephotograph instead
    finalCtx.drawImage(croppedCanvas, drawX, drawY, drawWidth, drawHeight);

    const masterDataUrl = finalCanvas.toDataURL('image/webp', this.WEBP_QUALITY ?? 1.0);
    if (!opts.returnLayers) return masterDataUrl;

    // Product-only layer + soft mask (for bg_lock: AI paints room, we restore product pixels)
    const productCanvas = document.createElement('canvas');
    productCanvas.width = MASTER_SIZE;
    productCanvas.height = MASTER_SIZE;
    const pctx = productCanvas.getContext('2d');
    pctx.drawImage(croppedCanvas, drawX, drawY, drawWidth, drawHeight);

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = MASTER_SIZE;
    maskCanvas.height = MASTER_SIZE;
    const mctx = maskCanvas.getContext('2d');
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, MASTER_SIZE, MASTER_SIZE);
    mctx.drawImage(productCanvas, 0, 0);
    const mdata = mctx.getImageData(0, 0, MASTER_SIZE, MASTER_SIZE);
    const md = mdata.data;
    for (let i = 0; i < md.length; i += 4) {
      const a = md[i + 3];
      md[i] = md[i + 1] = md[i + 2] = a;
      md[i + 3] = 255;
    }
    mctx.putImageData(mdata, 0, 0);
    // Feather mask ~3px so AI can own the seam
    const feather = document.createElement('canvas');
    feather.width = MASTER_SIZE;
    feather.height = MASTER_SIZE;
    const fctx = feather.getContext('2d');
    fctx.filter = 'blur(2.5px)';
    fctx.drawImage(maskCanvas, 0, 0);
    fctx.filter = 'none';
    mctx.clearRect(0, 0, MASTER_SIZE, MASTER_SIZE);
    mctx.drawImage(feather, 0, 0);

    return {
      masterDataUrl,
      productDataUrl: productCanvas.toDataURL('image/png'),
      maskDataUrl: maskCanvas.toDataURL('image/png')
    };
  },

  /**
   * AI may redraw the room; force original product pixels back via soft mask.
   * out = lerp(ai, lockedComposite, mask)
   */
  async lockProductOverAi(aiUrl, lockedCompositeUrl, maskUrl) {
    const SIZE = this.MASTER_SIZE || 2048;
    const [aiImg, lockedImg, maskImg] = await Promise.all([
      this.loadImage(aiUrl),
      this.loadImage(lockedCompositeUrl),
      this.loadImage(maskUrl)
    ]);
    const out = document.createElement('canvas');
    out.width = SIZE;
    out.height = SIZE;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(aiImg, 0, 0, SIZE, SIZE);
    const aiData = ctx.getImageData(0, 0, SIZE, SIZE);

    const lc = document.createElement('canvas');
    lc.width = SIZE;
    lc.height = SIZE;
    lc.getContext('2d').drawImage(lockedImg, 0, 0, SIZE, SIZE);
    const lockedData = lc.getContext('2d').getImageData(0, 0, SIZE, SIZE);

    const mc = document.createElement('canvas');
    mc.width = SIZE;
    mc.height = SIZE;
    mc.getContext('2d').drawImage(maskImg, 0, 0, SIZE, SIZE);
    const maskData = mc.getContext('2d').getImageData(0, 0, SIZE, SIZE);

    const a = aiData.data;
    const l = lockedData.data;
    const m = maskData.data;
    for (let i = 0; i < a.length; i += 4) {
      const t = m[i] / 255; // white = keep locked product
      if (t <= 0.02) continue;
      if (t >= 0.98) {
        a[i] = l[i];
        a[i + 1] = l[i + 1];
        a[i + 2] = l[i + 2];
        a[i + 3] = 255;
        continue;
      }
      a[i] = Math.round(a[i] * (1 - t) + l[i] * t);
      a[i + 1] = Math.round(a[i + 1] * (1 - t) + l[i + 1] * t);
      a[i + 2] = Math.round(a[i + 2] * (1 - t) + l[i + 2] * t);
      a[i + 3] = 255;
    }
    ctx.putImageData(aiData, 0, 0);
    return out.toDataURL('image/webp', this.WEBP_QUALITY ?? 1.0);
  },

  async pollStudioStatusSimple(jobId, opts = {}) {
    const maxAttempts = opts.maxAttempts || 90; // ~4.5 min default
    const statusEl = opts.statusEl || null;
    const label = opts.label || 'Master';
    let netFails = 0;
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      if (statusEl && i > 0 && i % 10 === 0) {
        const min = Math.round((i * 3) / 60 * 10) / 10;
        statusEl.textContent = `⏳ ${label}... (~${min} мин)`;
      }
      let res;
      try {
        res = await fetch(`${this.workerUrl}/api/studio/status/${jobId}`, { headers: this.authHeaders() });
        netFails = 0;
      } catch (netErr) {
        netFails++;
        console.warn('[Studio Pro] status network error', netFails, netErr?.message);
        if (netFails >= 5) throw new Error(netErr?.message || 'Failed to fetch status');
        continue;
      }
      if (res.status === 503 || res.status === 502 || res.status === 504) {
        netFails++;
        console.warn('[Studio Pro] status', res.status, '— retry', netFails);
        if (netFails >= 8) throw new Error(`Status check failed: ${res.status}`);
        continue;
      }
      if (!res.ok) throw new Error(`Status check failed: ${res.status}`);
      const data = await res.json();
      if (!data.ok && data.status !== 'failed') throw new Error(data.error || 'Ошибка проверки статуса');
      if (data.status === 'done' && data.result_url) return data.result_url;
      if (data.status === 'failed') {
        throw new Error(data.error || 'Обработка не удалась (модель отклонила задачу)');
      }
    }
    throw new Error('Таймаут обработки');
  },

  // === Обрезка исходного фото до генерации ===
  // Отражение в зеркале или в глянцевом полу модель считает отдельными шарами.
  // Надёжнее не описывать это промптом, а не показывать модели вовсе.

  /** Запасной цвет, если замазан почти весь кадр и соседних пикселей нет. */
  SOURCE_PAINT_FILL: '#E9DFD4',
  SOURCE_CROP_ZOOM_MIN: 1,
  SOURCE_CROP_ZOOM_MAX: 4,

  /** Сохранённое фото с Яндекса браузер не отдаёт холсту. Берём его через прокси Worker. */
  async sourceCropReadableUrl(url) {
    const raw = String(url || '');
    if (!raw) throw new Error('нет фото');
    if (/^(data:|blob:)/i.test(raw)) return raw;
    if (!/^https?:/i.test(raw)) throw new Error('фото не открывается');
    if (this._sourceCropBlobFor === raw && this._sourceCropBlobUrl) return this._sourceCropBlobUrl;
    const res = await fetch(`${this.workerUrl}/api/admin/proxy-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
      body: JSON.stringify({ url: raw })
    });
    if (!res.ok) throw new Error('фото не открылось для обрезки');
    const blob = await res.blob();
    if (!blob || !blob.size) throw new Error('фото не открылось для обрезки');
    if (this._sourceCropBlobUrl) URL.revokeObjectURL(this._sourceCropBlobUrl);
    this._sourceCropBlobUrl = URL.createObjectURL(blob);
    this._sourceCropBlobFor = raw;
    return this._sourceCropBlobUrl;
  },

  async openSourceCrop() {
    const photo = this.currentProduct?.photos?.[0];
    if (!photo?.url) {
      this.toast('Сначала загрузите фото', 'info');
      return;
    }
    const overlay = document.getElementById('source-crop-overlay');
    const img = document.getElementById('source-crop-img');
    if (!overlay || !img) return;
    // Выносим из формы: внутри модалки position:fixed ломается трансформом родителя.
    if (overlay.parentElement !== document.body) document.body.appendChild(overlay);

    const token = (this._sourceCropLoad || 0) + 1;
    this._sourceCropLoad = token;
    overlay.classList.remove('hidden');

    const ready = () => {
      if (token !== this._sourceCropLoad) return;
      this.resetSourceCropBox();
      this.clearSourcePaint();
      this.resetSourceCropZoom();
      this.setSourceCropTool('brush');
      this.bindSourceCropDrag();
      this.layoutSourceCropView();
      this.renderSourcePaint();
    };
    img.onload = ready;
    img.onerror = () => {
      if (token !== this._sourceCropLoad) return;
      this.toast('Фото не открылось для обрезки', 'error');
    };
    img.removeAttribute('crossorigin');

    try {
      const src = await this.sourceCropReadableUrl(photo.url);
      if (token !== this._sourceCropLoad) return;
      if (img.getAttribute('src') === src && img.complete && img.naturalWidth) ready();
      else img.src = src;
    } catch (error) {
      if (token !== this._sourceCropLoad) return;
      console.error('[SourceCrop]', error);
      this.closeSourceCrop();
      this.toast(error.message || 'Фото не открылось для обрезки', 'error');
    }
  },

  closeSourceCrop() {
    this._sourceCropLoad = (this._sourceCropLoad || 0) + 1;
    document.getElementById('source-crop-overlay')?.classList.add('hidden');
  },

  setSourceCropTool(tool) {
    this._sourceCropTool = tool === 'frame' || tool === 'pan' ? tool : 'brush';
    const frame = this._sourceCropTool === 'frame';
    const pan = this._sourceCropTool === 'pan';
    document.querySelectorAll('.source-crop-tool[data-crop-tool]').forEach((btn) => {
      btn.classList.toggle('is-on', btn.dataset.cropTool === this._sourceCropTool);
    });
    document.getElementById('source-crop-box')?.classList.toggle('hidden', frame === false);
    document.getElementById('source-crop-size-row')?.classList.toggle('hidden', frame || pan);
    document.getElementById('source-crop-stage')?.classList.toggle('is-pan', pan);
    // Рамка во весь кадр прячет углы за краем сцены — вводим её чуть внутрь.
    if (frame && this._sourceCrop?.w > 0.99) {
      this._sourceCrop = { x: 0.04, y: 0.04, w: 0.92, h: 0.92 };
      this.renderSourceCropBox();
    }
    const hint = document.getElementById('source-crop-hint');
    if (hint) {
      hint.textContent = frame
        ? 'Утяните края рамки: всё за ней отрежется. Годится, когда зеркало или пол стоят сбоку от букета.'
        : pan
          ? 'Тяните кадр, чтобы рассмотреть край. «+» и колёсико увеличивают фото.'
          : 'Проведите по отражению или лишнему предмету — область закроется соседним фоном. Стол под шарами замазывать не нужно: его уберёт генерация. «+» и колёсико увеличивают кадр.';
    }
  },

  resetSourceCropBox() {
    this._sourceCrop = { x: 0, y: 0, w: 1, h: 1 };
    this.renderSourceCropBox();
    if (this._sourceCropTool === 'frame') this.setSourceCropTool('frame');
  },

  clearSourcePaint() {
    this._sourcePaint = [];
    this.renderSourcePaint();
  },

  /** Мазки храним долями кадра — не зависят от размера окна. */
  renderSourcePaint() {
    const canvas = document.getElementById('source-crop-paint');
    const view = document.getElementById('source-crop-view');
    if (!canvas || !view) return;
    const width = view.clientWidth;
    const height = view.clientHeight;
    if (!width || !height) return;
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(233, 223, 212, 0.78)';
    (this._sourcePaint || []).forEach((dab) => {
      ctx.beginPath();
      ctx.arc(dab.x * canvas.width, dab.y * canvas.height, dab.r * canvas.width, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  layoutSourceCropView() {
    const stage = document.getElementById('source-crop-stage');
    const view = document.getElementById('source-crop-view');
    const img = document.getElementById('source-crop-img');
    if (!stage || !view || !img?.naturalWidth) return;
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    if (!sw || !sh) return;
    const fit = Math.min(sw / img.naturalWidth, sh / img.naturalHeight);
    const fitW = Math.max(1, Math.round(img.naturalWidth * fit));
    const fitH = Math.max(1, Math.round(img.naturalHeight * fit));
    this._sourceCropFit = { w: fitW, h: fitH, stageW: sw, stageH: sh };
    view.style.width = `${fitW}px`;
    view.style.height = `${fitH}px`;
    this.applySourceCropTransform();
    this.renderSourcePaint();
  },

  resetSourceCropZoom() {
    this._sourceCropZoom = 1;
    this._sourceCropPanX = 0;
    this._sourceCropPanY = 0;
    this.layoutSourceCropView();
  },

  nudgeSourceCropZoom(delta) {
    const stage = document.getElementById('source-crop-stage');
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    this.zoomSourceCropAt(rect.left + rect.width / 2, rect.top + rect.height / 2, (this._sourceCropZoom || 1) + delta);
  },

  zoomSourceCropAt(clientX, clientY, nextZoom) {
    const stage = document.getElementById('source-crop-stage');
    const fit = this._sourceCropFit;
    if (!stage || !fit) return;
    const zoom = Math.min(this.SOURCE_CROP_ZOOM_MAX, Math.max(this.SOURCE_CROP_ZOOM_MIN, nextZoom));
    const prev = this._sourceCropZoom || 1;
    const rect = stage.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const imgX = (sx - (this._sourceCropPanX || 0)) / prev;
    const imgY = (sy - (this._sourceCropPanY || 0)) / prev;
    this._sourceCropZoom = zoom;
    this._sourceCropPanX = sx - imgX * zoom;
    this._sourceCropPanY = sy - imgY * zoom;
    this.applySourceCropTransform();
  },

  applySourceCropTransform() {
    const view = document.getElementById('source-crop-view');
    const fit = this._sourceCropFit;
    if (!view || !fit) return;
    const zoom = this._sourceCropZoom || 1;
    const viewW = fit.w * zoom;
    const viewH = fit.h * zoom;
    let panX = this._sourceCropPanX || 0;
    let panY = this._sourceCropPanY || 0;
    if (viewW <= fit.stageW) panX = (fit.stageW - viewW) / 2;
    else panX = Math.min(0, Math.max(fit.stageW - viewW, panX));
    if (viewH <= fit.stageH) panY = (fit.stageH - viewH) / 2;
    else panY = Math.min(0, Math.max(fit.stageH - viewH, panY));
    this._sourceCropPanX = panX;
    this._sourceCropPanY = panY;
    view.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
    const label = document.getElementById('source-crop-zoom-label');
    if (label) label.textContent = `${Math.round(zoom * 100)}%`;
  },

  sourceBrushRadius() {
    const el = document.getElementById('source-crop-brush');
    return (Number(el?.value) || 7) / 100;
  },

  renderSourceCropBox() {
    const box = document.getElementById('source-crop-box');
    const c = this._sourceCrop;
    if (!box || !c) return;
    box.style.left = `${c.x * 100}%`;
    box.style.top = `${c.y * 100}%`;
    box.style.width = `${c.w * 100}%`;
    box.style.height = `${c.h * 100}%`;
  },

  bindSourceCropDrag() {
    const stage = document.getElementById('source-crop-stage');
    const box = document.getElementById('source-crop-box');
    const view = document.getElementById('source-crop-view');
    if (!stage || !box || !view || this._sourceCropBound) return;
    this._sourceCropBound = true;

    const MIN = 0.15;
    let drag = null;
    const pointers = new Map();

    const point = (e) => {
      const r = view.getBoundingClientRect();
      if (!r.width || !r.height) return { x: 0, y: 0 };
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    };

    const paintAt = (e) => {
      const p = point(e);
      if (p.x < 0 || p.y < 0 || p.x > 1 || p.y > 1) return;
      this._sourcePaint = this._sourcePaint || [];
      this._sourcePaint.push({ x: p.x, y: p.y, r: this.sourceBrushRadius() });
      this.renderSourcePaint();
    };

    const pinchState = () => {
      const pts = [...pointers.values()];
      if (pts.length < 2) return null;
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      return {
        dist: Math.hypot(dx, dy) || 1,
        cx: (pts[0].x + pts[1].x) / 2,
        cy: (pts[0].y + pts[1].y) / 2
      };
    };

    stage.addEventListener('pointerdown', (e) => {
      stage.setPointerCapture(e.pointerId);
      e.preventDefault();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2) {
        drag = { pinch: pinchState(), zoom: this._sourceCropZoom || 1, panX: this._sourceCropPanX || 0, panY: this._sourceCropPanY || 0 };
        return;
      }
      if (this._sourceCropTool === 'pan' || (((this._sourceCropZoom || 1) > 1.01) && e.button === 1)) {
        drag = { pan: true, x: e.clientX, y: e.clientY, panX: this._sourceCropPanX || 0, panY: this._sourceCropPanY || 0 };
        return;
      }
      if (this._sourceCropTool !== 'frame') {
        drag = { paint: true };
        paintAt(e);
        return;
      }
      const handle = e.target.getAttribute?.('data-crop-handle');
      if (!handle && e.target !== box) return;
      drag = { handle, start: point(e), from: { ...this._sourceCrop } };
    });

    stage.addEventListener('pointermove', (e) => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!drag) return;
      if (drag.pinch) {
        const now = pinchState();
        if (!now) return;
        this.zoomSourceCropAt(now.cx, now.cy, (this._sourceCropZoom || 1) * (now.dist / drag.pinch.dist));
        this._sourceCropPanX += now.cx - drag.pinch.cx;
        this._sourceCropPanY += now.cy - drag.pinch.cy;
        this.applySourceCropTransform();
        drag.pinch = now;
        return;
      }
      if (drag.pan) {
        this._sourceCropPanX = drag.panX + (e.clientX - drag.x);
        this._sourceCropPanY = drag.panY + (e.clientY - drag.y);
        this.applySourceCropTransform();
        return;
      }
      if (drag.paint) {
        paintAt(e);
        return;
      }
      const p = point(e);
      const dx = p.x - drag.start.x;
      const dy = p.y - drag.start.y;
      const f = drag.from;
      let next;

      if (!drag.handle) {
        next = {
          x: Math.min(Math.max(f.x + dx, 0), 1 - f.w),
          y: Math.min(Math.max(f.y + dy, 0), 1 - f.h),
          w: f.w,
          h: f.h
        };
      } else {
        const left = drag.handle.includes('w');
        const top = drag.handle.includes('n');
        let x1 = left ? f.x + dx : f.x;
        let y1 = top ? f.y + dy : f.y;
        let x2 = left ? f.x + f.w : f.x + f.w + dx;
        let y2 = top ? f.y + f.h : f.y + f.h + dy;
        x1 = Math.min(Math.max(x1, 0), 1);
        y1 = Math.min(Math.max(y1, 0), 1);
        x2 = Math.min(Math.max(x2, 0), 1);
        y2 = Math.min(Math.max(y2, 0), 1);
        if (x2 - x1 < MIN || y2 - y1 < MIN) return;
        next = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
      }

      this._sourceCrop = next;
      this.renderSourceCropBox();
    });

    const end = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2 && drag?.pinch) drag = null;
      else if (pointers.size === 0) drag = null;
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);

    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      this.zoomSourceCropAt(e.clientX, e.clientY, (this._sourceCropZoom || 1) * factor);
    }, { passive: false });

    if (!this._sourceCropResize) {
      this._sourceCropResize = new ResizeObserver(() => {
        if (document.getElementById('source-crop-overlay')?.classList.contains('hidden')) return;
        this.layoutSourceCropView();
      });
      this._sourceCropResize.observe(stage);
    }
  },

  async applySourceCrop() {
    const photo = this.currentProduct?.photos?.[0];
    const c = this._sourceCrop;
    if (!photo?.url || !c) return;

    try {
      const img = await this.loadImageForCrop(this._sourceCropBlobUrl || photo.url);
      const sx = Math.round(c.x * img.naturalWidth);
      const sy = Math.round(c.y * img.naturalHeight);
      const sw = Math.round(c.w * img.naturalWidth);
      const sh = Math.round(c.h * img.naturalHeight);

      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      this.paintOverSource(ctx, img, { sx, sy, sw, sh });
      const dataUrl = canvas.toDataURL('image/webp', 0.92);
      const blob = await (await fetch(dataUrl)).blob();

      this.currentProduct.photos[0] = {
        id: Date.now() + Math.random(),
        url: dataUrl,
        file: new File([blob], 'source-cropped.webp', { type: 'image/webp' }),
        uploaded: false
      };

      // Обрезали — прежний Master снят не с этого кадра.
      this.studioMasterDataUrl = null;
      this.studioMasterBackupUrl = null;
      this.studioMasterBaseUrl = null;
      this.studioSourceUrl = null;
      this.studioCompare = { original: null, master: null };
      this.clearStudioStory?.();
      this.renderStudioCompare?.();
      this.renderPhotos?.();

      this.closeSourceCrop();
      this.toast('Готово — в модель уйдёт этот кадр', 'success');
    } catch (error) {
      console.error('[SourceCrop]', error);
      this.toast('Не удалось обрезать фото: ' + error.message, 'error');
    }
  },

  /** Замазанное закрываем соседними пикселями: стол — цветом пола рядом, отражение — цветом стены. */
  paintOverSource(ctx, img, { sx, sy, sw, sh }) {
    const dabs = this._sourcePaint || [];
    if (!dabs.length) return;
    const mask = this.rasterizeSourcePaintMask(img, sx, sy, sw, sh);
    const imageData = ctx.getImageData(0, 0, sw, sh);
    this.inpaintMaskedRegion(imageData, mask, sw, sh);
    ctx.putImageData(imageData, 0, 0);
  },

  rasterizeSourcePaintMask(img, sx, sy, sw, sh) {
    const mask = new Uint8Array(sw * sh);
    (this._sourcePaint || []).forEach((dab) => {
      const cx = dab.x * img.naturalWidth - sx;
      const cy = dab.y * img.naturalHeight - sy;
      const r = Math.max(1, dab.r * img.naturalWidth);
      const r2 = r * r;
      const x0 = Math.max(0, Math.floor(cx - r));
      const x1 = Math.min(sw - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r));
      const y1 = Math.min(sh - 1, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          if (dx * dx + dy * dy <= r2) mask[y * sw + x] = 1;
        }
      }
    });
    return mask;
  },

  inpaintMaskedRegion(imageData, mask, w, h) {
    const data = imageData.data;
    const n = w * h;
    let unknown = 0;
    for (let i = 0; i < n; i++) if (mask[i]) unknown++;
    if (!unknown) return;

    const fill = this.SOURCE_PAINT_FILL;
    const fallback = [
      parseInt(fill.slice(1, 3), 16),
      parseInt(fill.slice(3, 5), 16),
      parseInt(fill.slice(5, 7), 16)
    ];
    const satAt = (i) => {
      const p = i * 4;
      return Math.max(data[p], data[p + 1], data[p + 2]) - Math.min(data[p], data[p + 1], data[p + 2]);
    };

    const filled = new Uint8Array(n);
    const qx = [];
    const qy = [];
    const seed = (maxSat) => {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (mask[i] || filled[i]) continue;
          if (satAt(i) > maxSat) continue;
          filled[i] = 1;
          qx.push(x);
          qy.push(y);
        }
      }
    };
    seed(46);
    if (!qx.length) seed(255);

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let head = 0;
    while (head < qx.length) {
      const x = qx[head];
      const y = qy[head];
      head++;
      const src = (y * w + x) * 4;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!mask[j] || filled[j]) continue;
        const dst = j * 4;
        data[dst] = data[src];
        data[dst + 1] = data[src + 1];
        data[dst + 2] = data[src + 2];
        filled[j] = 1;
        qx.push(nx);
        qy.push(ny);
      }
    }

    for (let i = 0; i < n; i++) {
      if (!mask[i] || filled[i]) continue;
      const p = i * 4;
      data[p] = fallback[0];
      data[p + 1] = fallback[1];
      data[p + 2] = fallback[2];
    }

    for (let pass = 0; pass < 4; pass++) {
      const copy = new Uint8ClampedArray(data);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!mask[y * w + x]) continue;
          let r = 0;
          let g = 0;
          let bch = 0;
          let c = 0;
          for (const [dx, dy] of dirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const p = (ny * w + nx) * 4;
            r += copy[p];
            g += copy[p + 1];
            bch += copy[p + 2];
            c++;
          }
          if (!c) continue;
          const p = (y * w + x) * 4;
          data[p] = Math.round(r / c);
          data[p + 1] = Math.round(g / c);
          data[p + 2] = Math.round(bch / c);
        }
      }
    }
  },

  loadImageForCrop(url) {
    return new Promise((resolve, reject) => {
      this.sourceCropReadableUrl(url).then((src) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('фото не читается для обрезки'));
        img.src = src;
      }).catch(reject);
    });
  },

  hideCropEditor(clearMaster = true) {
    if (clearMaster) this.studioMasterDataUrl = null;
    if (clearMaster) this.hideSignTextEditor();
  },

  showSignTextEditor() {
    const editor = document.getElementById('sign-text-editor');
    if (!editor) return;
    editor.classList.remove('hidden');
    editor.open = false; // свёрнут — открывается кликом по заголовку
  },

  collapseSignTextEditor() {
    const editor = document.getElementById('sign-text-editor');
    if (editor) editor.open = false;
  },

  hideSignTextEditor() {
    const editor = document.getElementById('sign-text-editor');
    if (editor) {
      editor.classList.add('hidden');
      editor.open = false;
    }
    this._signDrag = null;
  },

  /**
   * Авто: detect → кроп звезды → gpt in-place на кропе → вклейка в ПОЛНЫЙ Master.
   * Кроп никогда не становится Master целиком.
   */
  async fixBalloonInscription(opts = {}) {
    const masterUrl = opts.masterUrl || this.studioMasterDataUrl || this.studioCompare?.master || this.studioMasterBackupUrl;
    if (!masterUrl) {
      this.toast('Сначала создайте Master', 'error');
      return;
    }
    // Снимок полной фигуры — только в него вклеиваем; кроп сам по себе не коммитим
    const masterBase = masterUrl;

    const ta = document.getElementById('sign-text-exact');
    const exact = String(opts.exact != null ? opts.exact : (ta?.value || '')).replace(/\r\n/g, '\n').trim();
    if (!exact) {
      this.toast('Впишите правильный текст надписи', 'error');
      if (!opts.skipCommit) ta?.focus();
      return;
    }

    const lines = exact.split('\n').map((l) => l.trim()).filter(Boolean);
    const btn = opts.skipCommit ? null : document.getElementById('sign-text-apply-btn');
    const statusEl = opts.statusEl || document.getElementById('studio-status');
    if (btn) btn.disabled = true;

    const startFixCrop = async (imageUrl, prefer) => {
      const res = await fetch(`${this.workerUrl}/api/studio/sign-text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
        body: JSON.stringify({
          image_url: imageUrl,
          text: exact,
          line1: lines[0] || '',
          line2: lines[1] || '',
          line3: lines[2] || '',
          mode: 'fix',
          resolution: '2K',
          prefer
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.job_id) {
        throw new Error(data.error || `Sign-fix HTTP ${res.status}`);
      }
      return data;
    };

    const runFixCrop = async (imageUrl) => {
      try {
        if (statusEl) statusEl.textContent = '✏️ 3/4 Правлю буквы на кропе (gpt, in-place)…';
        const data = await startFixCrop(imageUrl, 'quality');
        return await this.pollStudioStatusSimple(data.job_id, {
          maxAttempts: 100,
          statusEl,
          label: `кроп ${data.model || 'gpt'}`
        });
      } catch (firstErr) {
        const msg = String(firstErr?.message || firstErr || '');
        if (!/таймаут|timeout|failed|отклонила|Status check/i.test(msg)) throw firstErr;
        if (statusEl) statusEl.textContent = '↻ Кроп: banana…';
        this.toast('gpt на кропе не успел — banana', 'info');
        const data = await startFixCrop(imageUrl, 'banana');
        return await this.pollStudioStatusSimple(data.job_id, {
          maxAttempts: 100,
          statusEl,
          label: `кроп ${data.model || 'banana'}`
        });
      }
    };

    try {
      if (statusEl) statusEl.textContent = '☁️ Загрузка Master…';
      const httpsMaster = await this.ensureHttpsPhotoUrl(masterBase, 'studio-sign-src.webp');

      if (statusEl) statusEl.textContent = '🔎 1/4 Ищу звезду / надпись…';
      const detRes = await fetch(`${this.workerUrl}/api/studio/sign-detect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
        body: JSON.stringify({ image_url: httpsMaster })
      });
      const det = await detRes.json().catch(() => ({}));
      if (!detRes.ok || !det.ok || !det.region) {
        throw new Error(det.error || 'Не удалось найти область надписи');
      }
      let region = { ...det.region };
      // Защита: область не больше ~36% кадра
      if (region.w > 0.42 || region.h > 0.42) {
        const cx = region.x + region.w / 2;
        const cy = region.y + region.h / 2;
        region.w = Math.min(region.w, 0.36);
        region.h = Math.min(region.h, 0.36);
        region.x = Math.max(0, Math.min(1 - region.w, cx - region.w / 2));
        region.y = Math.max(0, Math.min(1 - region.h, cy - region.h / 2));
      }
      console.log('[SignText] region', region, det.surface);

      if (statusEl) statusEl.textContent = '✂️ 2/4 Кроп и увеличение…';
      const crop = await this.cropSignRegion(masterBase, region, { pad: 0.12, targetMin: 1024 });
      if (crop.sw / (await this._imageSize(masterBase)).w > 0.55) {
        throw new Error('Область надписи слишком большая — пересоздайте Master и попробуйте снова');
      }
      const cropHttps = await this.ensureHttpsPhotoUrl(crop.dataUrl, 'studio-sign-crop.webp');

      let fixedCrop = await runFixCrop(cropHttps);

      // Если модель «пересняла» звезду на бежевом — не вклеиваем, пробуем banana ещё раз или стоп
      if (await this.signCropLooksRecomposed(crop.dataUrl, fixedCrop)) {
        console.warn('[SignText] recomposed crop from gpt — retry banana');
        if (statusEl) statusEl.textContent = '↻ Модель пересняла кроп — повтор banana…';
        const data = await startFixCrop(cropHttps, 'banana');
        fixedCrop = await this.pollStudioStatusSimple(data.job_id, {
          maxAttempts: 100,
          statusEl,
          label: 'кроп banana'
        });
        if (await this.signCropLooksRecomposed(crop.dataUrl, fixedCrop)) {
          throw new Error('Модель снова пересняла звезду вместо правки букв. Пересоздайте Master и попробуйте ещё раз.');
        }
      }

      if (statusEl) statusEl.textContent = '📎 4/4 Вклеиваю в полный Master…';
      const merged = await this.pasteSignCrop(masterBase, fixedCrop, crop.sx, crop.sy, crop.sw, crop.sh, { feather: true });

      const baseSize = await this._imageSize(masterBase);
      const mergedSize = await this._imageSize(merged);
      if (mergedSize.w !== baseSize.w || mergedSize.h !== baseSize.h) {
        throw new Error('Сбой вклейки: размер Master изменился');
      }

      if (opts.skipCommit) {
        if (statusEl) statusEl.textContent = '✅ Надпись вклеена';
        this.toast('Надпись обновлена', 'success');
        return merged;
      }

      this.commitMasterImage(merged, '✅ Надпись вклеена в полную фигуру — проверьте Master');
      this.showSignTextEditor();
      this.toast('Надпись обновлена', 'success');
    } catch (err) {
      console.error('[SignText]', err);
      if (statusEl) statusEl.textContent = '❌ Надпись: ' + (err.message || err);
      this.toast('Не удалось исправить надпись: ' + (err.message || err), 'error');
      if (opts.skipCommit) throw err;
    } finally {
      if (btn) btn.disabled = false;
    }
  },

  async _imageSize(src) {
    const img = await this.loadImage(src);
    return { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
  },

  /** Эвристика: углы стали плоским бежевым студийным фоном, а в исходном кропе были пёстрые. */
  async signCropLooksRecomposed(originalCropSrc, fixedCropSrc) {
    const sampleCorners = async (src) => {
      const img = await this.loadImage(src);
      const W = img.naturalWidth || img.width;
      const H = img.naturalHeight || img.height;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const pts = [
        [2, 2], [W - 3, 2], [2, H - 3], [W - 3, H - 3],
        [Math.floor(W / 2), 2], [Math.floor(W / 2), H - 3]
      ];
      return pts.map(([x, y]) => {
        const d = ctx.getImageData(x, y, 1, 1).data;
        return [d[0], d[1], d[2]];
      });
    };

    const variance = (cols) => {
      const mean = cols.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0])
        .map((v) => v / cols.length);
      let s = 0;
      for (const p of cols) {
        s += (p[0] - mean[0]) ** 2 + (p[1] - mean[1]) ** 2 + (p[2] - mean[2]) ** 2;
      }
      return s / cols.length;
    };

    const isFlatBeige = (cols) => {
      const mean = cols.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0])
        .map((v) => v / cols.length);
      // тёплый светлый беж студии
      const beige = mean[0] > 170 && mean[1] > 160 && mean[2] > 140
        && Math.abs(mean[0] - mean[1]) < 35;
      return beige && variance(cols) < 180;
    };

    try {
      const before = await sampleCorners(originalCropSrc);
      const after = await sampleCorners(fixedCropSrc);
      const beforeVar = variance(before);
      const afterFlat = isFlatBeige(after);
      // Исходный кроп был «живым», результат — плоская студия по краям → пересъёмка
      if (beforeVar > 400 && afterFlat) return true;
      // Или сильно упала пестрота углов
      if (beforeVar > 500 && variance(after) < beforeVar * 0.15) return true;
      return false;
    } catch (e) {
      console.warn('[SignText] recomposed check failed', e);
      return false;
    }
  },

  /** Вырезать область надписи и увеличить для ИИ (буквы крупнее → меньше каши). */
  async cropSignRegion(src, region, opts = {}) {
    const pad = Number(opts.pad) || 0.15;
    const targetMin = Number(opts.targetMin) || 1024;
    const img = await this.loadImage(src);
    const W = img.naturalWidth || img.width;
    const H = img.naturalHeight || img.height;

    let bw = Math.max(8, (Number(region.w) || 0.2) * W);
    let bh = Math.max(8, (Number(region.h) || 0.2) * H);
    let bx = Math.max(0, (Number(region.x) || 0) * W);
    let by = Math.max(0, (Number(region.y) || 0) * H);

    const px = bw * pad;
    const py = bh * pad;
    bx = Math.max(0, bx - px);
    by = Math.max(0, by - py);
    bw = Math.min(W - bx, bw + px * 2);
    bh = Math.min(H - by, bh + py * 2);

    const scale = Math.max(1, targetMin / Math.max(bw, bh));
    const outW = Math.max(64, Math.round(bw * scale));
    const outH = Math.max(64, Math.round(bh * scale));
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, bx, by, bw, bh, 0, 0, outW, outH);

    return {
      dataUrl: c.toDataURL('image/webp', this.WEBP_QUALITY ?? 1.0),
      sx: bx,
      sy: by,
      sw: bw,
      sh: bh,
      outW,
      outH
    };
  },

  /** Вклеить исправленный кроп обратно в Master в исходные координаты (с лёгким feather). */
  async pasteSignCrop(baseSrc, cropSrc, sx, sy, sw, sh, opts = {}) {
    const base = await this.loadImage(baseSrc);
    const crop = await this.loadImage(cropSrc);
    const W = base.naturalWidth || base.width;
    const H = base.naturalHeight || base.height;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.drawImage(base, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const cw = crop.naturalWidth || crop.width;
    const ch = crop.naturalHeight || crop.height;
    const dw = Math.max(1, Math.round(sw));
    const dh = Math.max(1, Math.round(sh));
    const dx = Math.round(sx);
    const dy = Math.round(sy);

    if (opts.feather === false) {
      ctx.drawImage(crop, 0, 0, cw, ch, dx, dy, dw, dh);
      return c.toDataURL('image/webp', this.WEBP_QUALITY ?? 1.0);
    }

    const tmp = document.createElement('canvas');
    tmp.width = dw;
    tmp.height = dh;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(crop, 0, 0, cw, ch, 0, 0, dw, dh);

    const fade = Math.max(2, Math.round(Math.min(dw, dh) * 0.05));
    const mask = document.createElement('canvas');
    mask.width = dw;
    mask.height = dh;
    const mctx = mask.getContext('2d');
    mctx.fillStyle = '#fff';
    mctx.fillRect(0, 0, dw, dh);
    mctx.globalCompositeOperation = 'destination-out';
    let g = mctx.createLinearGradient(0, 0, fade, 0);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g;
    mctx.fillRect(0, 0, fade, dh);
    g = mctx.createLinearGradient(dw, 0, dw - fade, 0);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g;
    mctx.fillRect(dw - fade, 0, fade, dh);
    g = mctx.createLinearGradient(0, 0, 0, fade);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g;
    mctx.fillRect(0, 0, dw, fade);
    g = mctx.createLinearGradient(0, dh, 0, dh - fade);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g;
    mctx.fillRect(0, dh - fade, dw, fade);

    tctx.globalCompositeOperation = 'destination-in';
    tctx.drawImage(mask, 0, 0);
    ctx.drawImage(tmp, dx, dy);

    return c.toDataURL('image/webp', this.WEBP_QUALITY ?? 1.0);
  },

  commitMasterImage(dataUrl, statusMsg) {
    this.studioMasterDataUrl = dataUrl;
    this.studioMasterBackupUrl = dataUrl;
    this.studioMasterBaseUrl = dataUrl;
    this.studioCompare.master = dataUrl;
    this.renderStudioCompare();
    const masterPhoto = { id: Date.now() + '_master', url: dataUrl, uploaded: false, type: 'master' };
    if (this.bouquetAllowsExtraPhotos?.()) {
      const extras = (this.currentProduct.photos || []).slice(1);
      this.currentProduct.photos = [masterPhoto].concat(extras);
    } else {
      this.currentProduct.photos = [masterPhoto];
    }
    this.renderPhotos();
    const studioStatus = document.getElementById('studio-status');
    if (studioStatus) studioStatus.textContent = statusMsg;
    this.syncAIFillGate?.();
    this.saveActiveStudioDraft?.();
  },

  /** Map square-stage frame (object-fit:contain) → image pixel rect */
  stageFrameToImageRect(img, frame) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const scale = Math.min(1 / iw, 1 / ih);
    const ox = (1 - iw * scale) / 2;
    const oy = (1 - ih * scale) / 2;
    let sx = (frame.x - ox) / scale;
    let sy = (frame.y - oy) / scale;
    let sw = frame.size / scale;
    let sh = frame.size / scale;
    sx = Math.max(0, Math.min(sx, iw - 1));
    sy = Math.max(0, Math.min(sy, ih - 1));
    sw = Math.max(1, Math.min(sw, iw - sx));
    sh = Math.max(1, Math.min(sh, ih - sy));
    return { sx, sy, sw, sh };
  },

  async loadImageForCheck(url) {
    if (!url || /^data:|^blob:/i.test(url)) return this.loadImage(url);
    const res = await fetch(`${this.workerUrl}/api/admin/proxy-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...this.authHeaders() },
      body: JSON.stringify({ url })
    });
    if (!res.ok) throw new Error(`proxy-image HTTP ${res.status}`);
    const blob = await res.blob();
    return this.loadImage(URL.createObjectURL(blob));
  },

  sampleImage(img, sx, sy, sw, sh, dw, dh) {
    const canvas = document.createElement('canvas');
    canvas.width = dw;
    canvas.height = dh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
    return ctx.getImageData(0, 0, dw, dh).data;
  },

  meanAbsDiff(a, b) {
    const n = Math.min(a.length, b.length);
    const pixels = n / 4;
    if (!pixels) return 255;
    let sum = 0;
    for (let i = 0; i < n; i += 4) {
      sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    }
    return sum / (pixels * 3);
  },

  /** Исходник, который только растянули в квадрат. Настоящая смена комнаты сюда не попадает. */
  async looksLikeStretchedSource(sourceUrl, resultUrl) {
    try {
      const source = await this.loadImageForCheck(sourceUrl);
      const result = await this.loadImageForCheck(resultUrl);
      const sw = source.naturalWidth || source.width;
      const sh = source.naturalHeight || source.height;
      const rw = result.naturalWidth || result.width;
      const rh = result.naturalHeight || result.height;
      if (!sw || !sh || !rw || !rh) return false;
      const tw = 64;
      const th = Math.max(16, Math.round(tw * sh / sw));
      const sourceThumb = this.sampleImage(source, 0, 0, sw, sh, tw, th);
      const stretchedThumb = this.sampleImage(result, 0, 0, rw, rh, tw, th);
      const side = Math.max(sw, sh);
      const windowThumb = this.sampleImage(
        result,
        ((side - sw) / 2 / side) * rw,
        ((side - sh) / 2 / side) * rh,
        (sw / side) * rw,
        (sh / side) * rh,
        tw,
        th
      );
      const sameStretch = this.meanAbsDiff(sourceThumb, stretchedThumb);
      const sameWindow = this.meanAbsDiff(sourceThumb, windowThumb);
      console.log('[Studio Pro] frame diff', {
        sameStretch: Math.round(sameStretch),
        sameWindow: Math.round(sameWindow)
      });
      return sameStretch < 12 || (sameWindow < 12 && sameStretch < 18);
    } catch (e) {
      console.warn('[Studio Pro] stretch check skipped', e);
      return false;
    }
  },

  loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const absoluteHttp = /^https?:\/\//i.test(src);
      // crossOrigin only for remote URLs — on file:// it breaks local assets
      if (absoluteHttp) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Не удалось загрузить изображение'));
      img.src = src;
    });
  },

});

console.log('✓ Studio Pro (Manus rephotograph → one Master photo) loaded');
