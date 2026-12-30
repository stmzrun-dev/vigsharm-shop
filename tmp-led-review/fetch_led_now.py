import json
import os
import urllib.request

headers = {
    "User-Agent": "Mozilla/5.0",
    "Accept": "application/json",
    "Origin": "https://vigsharm.ru",
    "Referer": "https://vigsharm.ru/",
}
out = r"C:\vigsharm-shop\tmp-led-review"
ids = [
    "048a8c77-cea9-48ca-b4cc-e4bcf85838be",
    "28522191-f03f-4a32-9fc4-809c6dc2b3d5",
]
for pid in ids:
    req = urllib.request.Request(
        "https://vigsharm-api.vigsharm.workers.dev/api/products/" + pid,
        headers=headers,
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        p = json.load(r)["product"]
    print("====", p.get("article"), p.get("title"))
    print("price", p.get("price"))
    print("short", p.get("short_description"))
    print("slug", p.get("slug"))
    print("status", p.get("status"), "show", p.get("show_on_site"))
    print("tags", p.get("tags"))
    print("unit", (p.get("client_options") or {}).get("unit_type"))
    print("main", p.get("main_photo"))
    print("thumb", p.get("thumb_photo"))
    print("photos", p.get("photos"))
    print("updated", p.get("updated_at"))
    for key, url in (("main", p.get("main_photo")), ("thumb", p.get("thumb_photo"))):
        if not url:
            continue
        ext = ".webp" if ".webp" in url else ".jpg"
        path = os.path.join(out, f"live-{p.get('article')}-{key}{ext}")
        img_req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(img_req, timeout=40) as r:
            data = r.read()
        with open(path, "wb") as f:
            f.write(data)
        print("saved", os.path.basename(path), len(data))
