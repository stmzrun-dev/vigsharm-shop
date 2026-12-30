from PIL import Image, ImageFilter, ImageChops, ImageStat
import os

src = Image.open(r"C:\vigsharm-shop\assets\reference\reference-ceiling.webp").convert("L")
# Wall only: the ceiling reference has a brighter band and a seam near the top.
wall = src.crop((0, 140, src.size[0], src.size[1])).resize((1024, 1024), Image.Resampling.LANCZOS)
# Remove the studio spotlight so the model does not copy a bright left side.
light = wall.filter(ImageFilter.GaussianBlur(48))
flat = ImageChops.subtract(wall, light, scale=1, offset=128)
fp = flat.load()
w, h = flat.size
out = Image.new("RGB", (w, h))
op = out.load()
for y in range(h):
    for x in range(w):
        # fine plaster only, around a constant dark tone
        grain = fp[x, y] - 128
        v = 30 + int(grain * 0.55)
        v = max(22, min(40, v))
        op[x, y] = (v, v, min(255, v + 1))

path = r"C:\vigsharm-shop\assets\reference\reference-led-dark.webp"
out.save(path, "WEBP", quality=82, method=6)
st = ImageStat.Stat(out.convert("L"))
print(path, os.path.getsize(path), "mean", round(st.mean[0], 1), "std", round(st.stddev[0], 2))
px = out.convert("L").load()
print("row512", [px[x, 512] for x in range(0, 1024, 128)])
print("top", [px[x, 0] for x in range(0, 1024, 128)])
