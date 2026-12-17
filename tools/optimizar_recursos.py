#!/usr/bin/env python3
"""Reduce los recursos originales (PSD exportado) al tamaño que realmente usa el flyer.

    pip install pillow fonttools brotli
    python3 tools/optimizar_recursos.py ORIGINALES assets

ORIGINALES debe tener: marco.png y mask.png (4501 px de ancho), logos/00.png ... 13.png,
www.svg y fonts/ (anon-400.ttf, anon-700.ttf, titulo.ttf).
El flyer se descarga a 1080 px de ancho, así que no hace falta más resolución que esta.
"""
import pathlib, re, shutil, sys
from PIL import Image
from fontTools import subset

src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
(dst / 'logos').mkdir(parents=True, exist_ok=True); (dst / 'fonts').mkdir(exist_ok=True)

# Marco y máscara: solo importa la transparencia. Una imagen de gris + alfa, a mitad de tamaño.
for n in ('marco', 'mask'):
    a = Image.open(src / f'{n}.png').convert('RGBA').split()[3].resize((2250, 2813), Image.LANCZOS)
    Image.merge('LA', (Image.new('L', a.size, 255), a)).save(dst / f'{n}.png', optimize=True)

# Logos: de ~1000 px a 400 px (480 los dos de solo texto), con paleta de 48 colores.
for i in range(14):
    im = Image.open(src / 'logos' / f'{i:02d}.png').convert('RGBA'); w = 480 if i >= 12 else 400
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.quantize(colors=48, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(dst / 'logos' / f'{i:02d}.png', optimize=True)

# Favicon: el logo 4 (color, sin texto) a 64 px.
fav = Image.open(src / 'logos' / '03.png').convert('RGBA'); fav.thumbnail((64, 64), Image.LANCZOS)
fav.quantize(colors=32, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(dst / 'favicon.png', optimize=True)

# SVG de la dirección web: un decimal en los trazos (la diferencia no se ve a 1080 px).
svg = (src / 'www.svg').read_text()
svg = re.sub(r'd="([^"]*)"', lambda m: 'd="' + re.sub(r'-?\d+\.\d+', lambda n: '%g' % round(float(n.group(0)), 1), m.group(1)) + '"', svg)
(dst / 'www.svg').write_text(re.sub(r'\s+', ' ', svg).replace('> <', '><'))

# Fuentes. Anonymous Pro: solo latín y puntuación, en woff2, y se renombra a "Anon"
# porque la licencia OFL reserva el nombre original en versiones modificadas.
shutil.copy(src / 'fonts' / 'titulo.ttf', dst / 'fonts' / 'titulo.ttf')
UNI = 'U+0020-007E,U+00A0-017F,U+2010-2015,U+2018-201E,U+2022,U+2026,U+20AC,U+2122,U+00B7'
for w in ('400', '700'):
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['kern', 'liga']; opt.name_IDs = [1, 2, 3, 4, 6, 13, 14]
    f = subset.load_font(str(src / 'fonts' / f'anon-{w}.ttf'), opt)
    sub = subset.Subsetter(opt); sub.populate(unicodes=subset.parse_unicodes(UNI)); sub.subset(f)
    for rec in f['name'].names:
        if rec.nameID in (1, 4, 6, 16, 17):
            rec.string = rec.toUnicode().replace('Anonymous Pro', 'Anon').replace('AnonymousPro', 'Anon')
    subset.save_font(f, str(dst / 'fonts' / f'anon-{w}.woff2'), opt)
print('Listo:', dst)
