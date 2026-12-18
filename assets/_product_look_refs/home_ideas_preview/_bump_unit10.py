from pathlib import Path
import re

p = Path(r"C:\vigsharm-shop\catalog.html")
t = p.read_text(encoding="utf-8")
for pat, rep in [
    (r"catalog-nav\.js\?v=[^\"'\s]+", "catalog-nav.js?v=20261218-unit10"),
    (r"catalog-ui\.css\?v=[^\"'\s]+", "catalog-ui.css?v=20261218-unit10"),
]:
    t, n = re.subn(pat, rep, t)
    print(n, rep)
p.write_text(t, encoding="utf-8")
