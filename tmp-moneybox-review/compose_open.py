# Composite the real money-box photo onto the VigSharm studio plate.
# Banknotes, inscription and balloons stay source pixels.
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter, ImageOps
from rembg import remove

ROOT = Path(r"C:\vigsharm-shop")
OUT = ROOT / "tmp-moneybox-review"
SRC = Path(r"C:\Users\79528\Desktop\Новые фото\Баблс\Баблобокс1\20210914_150819.jpg")
BG = ROOT / "assets" / "reference" / "reference-background.png"


def load_upright(path, max_side=1800):
    im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    return im


def largest_circle(gray):
    blur = cv2.GaussianBlur(gray, (9, 9), 1.6)
    circles = cv2.HoughCircles(
        blur,
        cv2.HOUGH_GRADIENT,
        dp=1.2,
        minDist=80,
        param1=90,
        param2=28,
        minRadius=int(gray.shape[0] * 0.07),
        maxRadius=int(gray.shape[0] * 0.16),
    )
    if circles is None:
        raise RuntimeError("balloon circle not found")
    circles = np.round(circles[0]).astype(int)
    # Prefer the circle in the upper half, nearest horizontal center.
    h, w = gray.shape
    scored = []
    for x, y, r in circles:
        if y > h * 0.48:
            continue
        scored.append((abs(x - w / 2) + abs(y - h * 0.28), x, y, r))
    if not scored:
        x, y, r = circles[0]
        return int(x), int(y), int(r)
    scored.sort()
    _, x, y, r = scored[0]
    return int(x), int(y), int(r)


def main():
    src = load_upright(SRC)
    src.save(OUT / "src-work.jpg", quality=94)
    rgb = np.array(src)
    h, w = rgb.shape[:2]
    cut_path = OUT / "cut-work.png"
    if cut_path.exists():
        cut = Image.open(cut_path).convert("RGBA")
        if cut.size != src.size:
            cut = remove(src)
            cut.save(cut_path)
    else:
        cut = remove(src)
        cut.save(cut_path)
    alpha = np.array(cut.split()[-1]).astype(np.float32)

    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    cx, cy, r = largest_circle(gray)
    print("circle", cx, cy, r, "image", w, h)

    yy, xx = np.ogrid[:h, :w]
    dist = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    balloon = dist <= (r + 2)

    # Keep rembg product, restore full balloon disk, drop table/stool under the box.
    mask = alpha.copy()
    mask[balloon] = np.maximum(mask[balloon], 235)

    ys, xs = np.where(alpha > 80)
    # Box and tulle sit low. Glass table starts where the center band turns darker and loses purple.
    box_top = int(h * 0.70)
    box_bottom = int(h * 0.93)
    for y in range(int(h * 0.68), h):
        band = rgb[y, w // 2 - 160:w // 2 + 160]
        purple = ((band[:, 2] > band[:, 1] + 4) & (band[:, 0] > 90)).mean()
        dark = (band.mean(axis=1) < 70).mean()
        if purple > 0.45 and y < box_top + 40:
            box_top = min(box_top, y)
        if y > int(h * 0.88) and (dark > 0.08 or purple < 0.35):
            box_bottom = y - 1
            break
    print("box", box_top, box_bottom)

    # In the base zone keep only the box, tulle and ribbons. Drop glass table and stool.
    yy = np.arange(h)[:, None]
    xx = np.arange(w)[None, :]
    lum = rgb.mean(axis=2)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    purple = (rgb[:, :, 2] > rgb[:, :, 1] + 6) & (rgb[:, :, 0] > 90)
    white_box = (lum > 175) & (np.abs(xx - cx) < 130)
    ribbon = (lum > 168) & (np.abs(xx - cx) < 145)
    base_zone = yy >= box_top
    keep_base = purple | white_box | ribbon
    mask[base_zone & ~keep_base] = 0
    mask[(yy > (box_bottom + 36))[:, 0]] = 0
    # balloon disk must stay complete, including the clear rim
    mask[balloon] = np.maximum(mask[balloon], 240)

    # Keep the real money garland fully opaque. Do not let the base cleanup punch holes in notes.
    garland_top = min(h - 1, cy + r - 8)
    garland_bot = min(h - 1, box_top + 90)
    strip = np.zeros((h, w), dtype=bool)
    strip[garland_top:garland_bot, max(0, cx - 34):min(w, cx + 34)] = True
    note_like = (hsv[:, :, 1] > 18) | (lum < 205)
    mask[strip & note_like] = 255

    mask = cv2.GaussianBlur(mask, (0, 0), 0.8)
    mask = np.clip(mask, 0, 255)
    mask[strip & note_like] = 255
    mask[balloon] = np.maximum(mask[balloon], 245)

    # Replace wallpaper seen through the clear balloon with studio wall later.
    sat = hsv[:, :, 1].astype(np.float32)
    val = hsv[:, :, 2].astype(np.float32)
    lum = rgb.mean(axis=2)
    interior = dist <= (r - 3)
    keep = interior & (
        (sat > 48)  # mini balloons, bow tint
        | (lum < 110)  # inscription
        | ((val > 242) & (sat < 40))  # hard highlights
    )
    # soft keep for balloon rim
    rim = (dist >= (r - 7)) & (dist <= (r + 2))

    bg = Image.open(BG).convert("RGB").resize((1200, 1200), Image.Resampling.LANCZOS)
    bg_np = np.array(bg).astype(np.float32)

    # Place product: balloon top near 8% and box on the laminate.
    prod_top = max(0, cy - r - 6)
    prod_bot = box_bottom
    prod_h = prod_bot - prod_top + 1
    target_h = int(1200 * 0.88)
    scale = target_h / prod_h
    # crop product bounds
    x0 = max(0, int(min(cx - r - 18, xs.min() if len(xs) else cx - r)))
    x1 = min(w, int(max(cx + r + 18, xs.max() if len(xs) else cx + r)))
    # widen for ribbons
    x0 = max(0, x0 - 10)
    x1 = min(w, x1 + 10)

    crop_rgb = rgb[prod_top:prod_bot + 1, x0:x1]
    crop_mask = mask[prod_top:prod_bot + 1, x0:x1]
    crop_keep = keep[prod_top:prod_bot + 1, x0:x1]
    crop_interior = interior[prod_top:prod_bot + 1, x0:x1]
    crop_rim = rim[prod_top:prod_bot + 1, x0:x1]

    new_w = max(1, int(round(crop_rgb.shape[1] * scale)))
    new_h = max(1, int(round(crop_rgb.shape[0] * scale)))
    crop_rgb_i = cv2.resize(crop_rgb, (new_w, new_h), interpolation=cv2.INTER_AREA)
    crop_mask_i = cv2.resize(crop_mask, (new_w, new_h), interpolation=cv2.INTER_AREA)
    crop_keep_i = cv2.resize(crop_keep.astype(np.uint8) * 255, (new_w, new_h), interpolation=cv2.INTER_AREA) > 80
    crop_interior_i = cv2.resize(crop_interior.astype(np.uint8) * 255, (new_w, new_h), interpolation=cv2.INTER_AREA) > 80
    crop_rim_i = cv2.resize(crop_rim.astype(np.uint8) * 255, (new_w, new_h), interpolation=cv2.INTER_AREA) > 60

    canvas = bg_np.copy()
    # floor line in reference is around 70% — place box just above lower area
    dest_x = (1200 - new_w) // 2
    dest_y = int(1200 * 0.90) - new_h
    dest_y = max(24, dest_y)

    # Build product rgba with cleaned balloon interior
    prod = crop_rgb_i.astype(np.float32)
    # sample destination wall behind balloon
    y1 = dest_y
    x1d = dest_x
    wall = canvas[y1:y1 + new_h, x1d:x1d + new_w]
    if wall.shape[:2] != prod.shape[:2]:
        # clamp if near edge
        hh = min(wall.shape[0], prod.shape[0])
        ww = min(wall.shape[1], prod.shape[1])
        prod = prod[:hh, :ww]
        crop_mask_i = crop_mask_i[:hh, :ww]
        crop_keep_i = crop_keep_i[:hh, :ww]
        crop_interior_i = crop_interior_i[:hh, :ww]
        crop_rim_i = crop_rim_i[:hh, :ww]
        wall = wall[:hh, :ww]
        new_h, new_w = hh, ww

    see_through = crop_interior_i & ~crop_keep_i
    # glass: studio wall shows through, original glare stays faint
    src_part = crop_rgb_i[:new_h, :new_w].astype(np.float32)
    glare = np.clip((src_part.mean(axis=2) - 200) / 55.0, 0, 1)[..., None]
    mixed = wall * 0.985 + src_part * 0.015
    mixed = mixed * (1 - glare * 0.45) + np.minimum(255, mixed + 34) * (glare * 0.45)
    prod[see_through] = mixed[see_through]
    # restore rim shine from source
    prod[crop_rim_i] = src_part[crop_rim_i]
    crop_mask_i = crop_mask_i.copy()
    crop_mask_i[crop_rim_i] = np.maximum(crop_mask_i[crop_rim_i], 230)

    alpha_f = (crop_mask_i / 255.0)[..., None]
    # balloon disk should be visible even where glass is clear
    region = canvas[dest_y:dest_y + new_h, dest_x:dest_x + new_w]
    blended = prod * alpha_f + region * (1 - alpha_f)
    canvas[dest_y:dest_y + new_h, dest_x:dest_x + new_w] = blended

    # soft contact shadow under the box
    shadow = np.zeros((1200, 1200), np.float32)
    box_y = dest_y + new_h - 8
    cv2.ellipse(
        shadow,
        (600, min(1170, box_y + 10)),
        (max(40, new_w // 5), 16),
        0, 0, 360, 1.0, -1,
    )
    shadow = cv2.GaussianBlur(shadow, (0, 0), 10)
    canvas *= (1 - shadow[..., None] * 0.22)

    # Feather away leftover glass-table pixels by copying clean floor from the same row.
    floor_y0 = dest_y + int(new_h * 0.82)
    for y in range(floor_y0, 1185):
        row = canvas[y]
        lum_r = row.mean(axis=1)
        sat_r = row.max(axis=1) - row.min(axis=1)
        purple_r = (row[:, 2] > row[:, 1] + 6) & (row[:, 0] > 90)
        protect = purple_r | (lum_r > 186) | ((lum_r > 168) & (sat_r < 32))
        ghost = ~protect & (lum_r < 168) & (np.arange(1200) > 380) & (np.arange(1200) < 820)
        if not ghost.any():
            continue
        clean = row[900:1100].mean(axis=0)
        row[ghost] = row[ghost] * 0.25 + clean * 0.75
        canvas[y] = row

    out = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
    out.save(OUT / "catalog-open.jpg", quality=92)
    # debug masks
    Image.fromarray(mask.astype(np.uint8)).save(OUT / "mask-open.png")
    dbg = rgb.copy()
    cv2.circle(dbg, (cx, cy), r, (255, 0, 0), 2)
    Image.fromarray(dbg).save(OUT / "circle-debug.jpg", quality=90)
    print("wrote", OUT / "catalog-open.jpg", "scale", round(scale, 3), "dest", dest_x, dest_y, new_w, new_h)


if __name__ == "__main__":
    main()
