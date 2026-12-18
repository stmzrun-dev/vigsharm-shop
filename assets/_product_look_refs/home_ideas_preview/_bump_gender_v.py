from pathlib import Path
import re

root = Path(r"C:\vigsharm-shop")
v = "20261218-gender-circle"

for rel in ["assets/catalog-nav.js", "index.html", "catalog.html"]:
    p = root / rel
    t = p.read_text(encoding="utf-8")
    t2, n = re.subn(r"idea-gender\.webp\?v=[^\"'\s]+", f"idea-gender.webp?v={v}", t)
    if rel == "catalog.html":
        t2, n2 = re.subn(
            r"catalog-nav\.js\?v=[^\"'\s]+",
            "catalog-nav.js?v=20261218-gender",
            t2,
        )
        print(rel, "gender", n, "nav", n2)
    else:
        print(rel, "gender", n)
    p.write_text(t2, encoding="utf-8")
