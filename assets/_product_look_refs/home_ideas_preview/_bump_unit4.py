from pathlib import Path
import re

p = Path(r"C:\vigsharm-shop\catalog.html")
t = p.read_text(encoding="utf-8")
for pat, rep in [
    (r"catalog-nav\.js\?v=[^\"'\s]+", "catalog-nav.js?v=20261218-unit4"),
    (r"catalog-ui\.css\?v=[^\"'\s]+", "catalog-ui.css?v=20261218-unit4"),
]:
    t, n = re.subn(pat, rep, t)
    print(pat.split("\\")[0], n)
p.write_text(t, encoding="utf-8")
