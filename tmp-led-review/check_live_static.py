import urllib.request

urls = [
    "https://vigsharm.ru/assets/reference/reference-led-dark.webp?v=v2",
    "https://vigsharm.ru/admin/index.html",
    "https://stmzrun-dev.github.io/vigsharm-shop/assets/reference/reference-led-dark.webp?v=v2",
    "https://stmzrun-dev.github.io/vigsharm-shop/admin/index.html",
]
for u in urls:
    try:
        req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0", "Cache-Control": "no-cache"})
        with urllib.request.urlopen(req, timeout=20) as r:
            data = r.read()
        print(r.status, len(data), u)
        if u.endswith("index.html"):
            print("  led2", b"20261228-led2" in data)
    except Exception as e:
        print("FAIL", u, type(e).__name__, e)
