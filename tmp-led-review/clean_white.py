from PIL import Image, ImageFilter

src = Image.open(r"C:\vigsharm-shop\tmp-led-review\white-glow.jpg").convert("RGB")
w, h = src.size
px = src.load()

mask = Image.new("L", (w, h), 0)
mp = mask.load()


def gray_door(p):
    mx = max(p)
    mn = min(p)
    return 26 <= mx <= 150 and (mx - mn) <= 48


# left lintel, jambs, handle, and the slightly lighter door leaf
for y in range(575, h):
    for x in range(0, 220):
        p = px[x, y]
        if gray_door(p):
            mp[x, y] = 255
        # dark doorway reads as a rectangle; include it only below the lintel
        elif y >= 600 and 58 <= x <= 156 and max(p) < 22:
            mp[x, y] = 255

# right frame
for y in range(300, h):
    for x in range(1188, w):
        p = px[x, y]
        left = px[max(0, x - 14), y]
        if gray_door(p) or max(p) >= max(left) + 8:
            mp[x, y] = 255

mask = mask.filter(ImageFilter.MaxFilter(5))
mp = mask.load()

out = src.copy()
op = out.load()


def thin_ribbon(x, y):
    p = px[x, y]
    if max(p) < 140:
        return False
    run = 1
    xx = x - 1
    while xx >= 0 and max(px[xx, y]) >= 125:
        run += 1
        xx -= 1
        if run > 8:
            return False
    xx = x + 1
    while xx < w and max(px[xx, y]) >= 125:
        run += 1
        xx += 1
        if run > 8:
            return False
    return True


def row_fill(y, x0, x1):
    cols = [px[x, y] for x in range(x0, x1) if max(px[x, y]) < 50]
    if not cols:
        return (16, 15, 20)
    cols.sort(key=lambda p: p[0] + p[1] + p[2])
    return cols[len(cols) // 2]


painted = 0
kept = 0
for y in range(h):
    left = row_fill(y, 250, 320)
    right = row_fill(y, 1100, 1168)
    for x in range(w):
        if mp[x, y] < 128:
            continue
        if thin_ribbon(x, y):
            kept += 1
            continue
        op[x, y] = left if x < 700 else right
        painted += 1

out.save(r"C:\vigsharm-shop\tmp-led-review\white-clean.jpg", quality=92)
mask.save(r"C:\vigsharm-shop\tmp-led-review\door-mask.png")
out.crop((0, 540, 280, 980)).save(r"C:\vigsharm-shop\tmp-led-review\clean-left.jpg", quality=90)
out.crop((1080, 280, 1254, 860)).save(r"C:\vigsharm-shop\tmp-led-review\clean-right.jpg", quality=90)
out.crop((0, 540, 1254, 700)).save(r"C:\vigsharm-shop\tmp-led-review\clean-lintel.jpg", quality=90)
print("painted", painted, "kept", kept)
