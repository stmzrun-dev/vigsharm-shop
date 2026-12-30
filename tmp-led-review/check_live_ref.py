import urllib.request

urls = [
    "https://vigsharm.ru/assets/reference/reference-led-dark.webp",
    "https://vigsharm.ru/admin/admin-studio-pro.js",
    "https://api.vigsharm.ru/api/products",
]
for u in urls:
    try:
        req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=25) as r:
            data = r.read()
        print(r.status, len(data), u)
        if "admin-studio-pro" in u:
            print(" live v2", b"REFERENCE_LED_VERSION: 'v2'" in data)
    except Exception as e:
        print("FAIL", u, e)
