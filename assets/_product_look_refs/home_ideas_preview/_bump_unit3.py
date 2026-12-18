from pathlib import Path
import re

root = Path(r"C:\vigsharm-shop")
for rel, pat, rep in [
    ("catalog.html", r"catalog-nav\.js\?v=[^\"'\s]+", "catalog-nav.js?v=20261218-unit3"),
    ("catalog.html", r"catalog-ui\.css\?v=[^\"'\s]+", "catalog-ui.css?v=20261218-unit3"),
]:
    p = root / rel
    if not p.exists():
        continue
    t = p.read_text(encoding="utf-8")
    t2, n = re.subn(pat, rep, t)
    p.write_text(t2, encoding="utf-8")
    print(rel, pat.split("\\")[0], n)
