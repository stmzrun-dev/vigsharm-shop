from pathlib import Path
import re

root = Path(r"C:\vigsharm-shop")
v = "20261218-discharge3"
for rel in ["assets/catalog-nav.js", "index.html", "catalog.html"]:
    p = root / rel
    t = p.read_text(encoding="utf-8")
    t2, n = re.subn(r"idea-discharge\.webp\?v=[^\"'\s]+", f"idea-discharge.webp?v={v}", t)
    if rel == "catalog.html":
        t2, n2 = re.subn(
            r"catalog-nav\.js\?v=[^\"'\s]+",
            "catalog-nav.js?v=20261218-discharge3",
            t2,
        )
        print(rel, n, n2)
    else:
        print(rel, n)
    p.write_text(t2, encoding="utf-8")
