import json
import urllib.request

headers = {
    "User-Agent": "Mozilla/5.0",
    "Accept": "application/json",
    "Origin": "https://vigsharm.ru",
    "Referer": "https://vigsharm.ru/",
}
urls = [
    "https://vigsharm-api.vigsharm.workers.dev/api/products",
    "https://vigsharm.ru/data/products.json",
]
for u in urls:
    try:
        req = urllib.request.Request(u, headers=headers)
        with urllib.request.urlopen(req, timeout=40) as r:
            data = json.load(r)
        items = data.get("products") if isinstance(data, dict) else data
        print("OK", u, "count", len(items) if isinstance(items, list) else type(data))
        if isinstance(items, list):
            for p in items:
                title = str(p.get("title") or "")
                tags = " ".join(p.get("tags") or [])
                if "Светящ" in title or "Светящ" in tags or p.get("article") in ("UNT-729", "UNT-730"):
                    print(p.get("id"), p.get("article"), title, p.get("price"), p.get("main_photo"), p.get("updated_at"))
    except Exception as e:
        print("FAIL", u, type(e).__name__, e)
