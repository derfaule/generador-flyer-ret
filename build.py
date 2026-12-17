#!/usr/bin/env python3
"""Arma docs/index.html: un solo archivo con el HTML, el CSS, el JS y todos los
recursos incrustados. Solo usa la biblioteca estándar de Python 3.

    python3 build.py

Lee src/ y assets/, escribe docs/index.html. Ese archivo funciona sin conexión.
"""
import base64, json, pathlib, re

ROOT = pathlib.Path(__file__).parent
MIME = {'.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf'}


def data_uri(path):
    return 'data:%s;base64,%s' % (MIME[path.suffix], base64.b64encode(path.read_bytes()).decode())


# Imágenes: se exponen al JS como ASSETS['logos/00.png'], ASSETS['marco.png'], etc.
assets = {p.relative_to(ROOT / 'assets').as_posix(): data_uri(p)
          for p in sorted((ROOT / 'assets').rglob('*')) if p.suffix in ('.png', '.svg')}

# Fuentes: se incrustan donde el CSS las pide con url(../assets/fonts/...)
css = (ROOT / 'src/style.css').read_text()
css = re.sub(r'url\(\.\./assets/([^)]+)\)', lambda m: 'url(%s)' % data_uri(ROOT / 'assets' / m.group(1)), css)

# Los dos archivos JS van juntos, dentro de una función para no ensuciar el ámbito global
js = "(function () {\n'use strict'\n" + '\n'.join(
    (ROOT / 'src' / f).read_text().replace("'use strict'\n", '', 1) for f in ('render.js', 'app.js')) + "\n})()"

html = (ROOT / 'src/index.html').read_text()
html = html.replace('<!--FAVICON-->', assets.pop('favicon.png'))
html = html.replace('<!--STYLE-->', css.strip())
html = html.replace('<!--ASSETS-->', 'var ASSETS = ' + json.dumps(assets, separators=(',', ':')) + ';')
html = html.replace('<!--SCRIPT-->', js)

out = ROOT / 'docs' / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html)
print('docs/index.html: %.0f KB' % (out.stat().st_size / 1024))
