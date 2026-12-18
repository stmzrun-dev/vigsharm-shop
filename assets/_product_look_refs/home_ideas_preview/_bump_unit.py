from pathlib import Path
import re

p = Path(r"C:\vigsharm-shop\catalog.html")
t = p.read_text(encoding="utf-8")
t2, n = re.subn(
    r"catalog-nav\.js\?v=[^\"'\s]+",
    "catalog-nav.js?v=20261218-unit",
    t,
)
p.write_text(t2, encoding="utf-8")
print("catalog.html nav", n)
