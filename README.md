# Generador de flyers · Radio Estruendo Tinansucá

Una página para armar flyers de Instagram con la plantilla de la radio: se cambian los
textos, la foto (dentro del marco, se puede mover y ampliar), los colores y el logo, y se
descarga en PNG o JPG a 1080 px de ancho. Formatos: post 4:5, cuadrado 1:1 e historia 9:16.

**En línea:** https://derfaule.github.io/generador-flyer-ret/

## Usarlo sin conexión

Toda la página es **un solo archivo**: `docs/index.html` (unos 730 KB). Descárgalo, ábrelo con
doble clic en cualquier navegador y funciona sin internet. Se puede mandar por correo, guardar en
un USB o alojar en cualquier servidor, porque no depende de ningún servicio.

## Privacidad

Nada sale del dispositivo. La foto se lee en el navegador y no se sube a ningún lado; no hay
cuentas, cookies, analítica ni almacenamiento. Al cerrar o recargar la pestaña todo se borra, y el
botón "Empezar de nuevo" lo borra sin recargar. Lo que se descarga queda en la carpeta de
descargas del dispositivo.

## Estructura

```
src/index.html   estructura de la página
src/style.css    estilos (CSS plano)
src/render.js    dibujo del flyer en un <canvas>: medidas, formatos, contraste WCAG
src/app.js       campos, vista previa, descargas
assets/          marco, máscara, logos, dirección web (SVG), fuentes
tools/           script para reducir los recursos originales
build.py         junta todo en docs/index.html
docs/index.html  el resultado, lo que publica GitHub Pages
```

No hay frameworks ni dependencias: HTML, CSS y JavaScript planos. El código del archivo
publicado es el mismo de `src/`, sin minificar, así que se puede leer y modificar.

## Modificarlo

```
python3 build.py        # solo necesita Python 3, sin instalar nada
```

- **Textos de ejemplo, posiciones y formatos:** `src/render.js` (`LINES`, `FM`, `PLACEHOLDERS`).
  Las medidas están en el espacio del PSD original (4501 px de ancho).
- **Logos:** reemplaza los archivos de `assets/logos/` (PNG con fondo transparente, en orden
  `00.png`, `01.png`...) y ajusta su tamaño en `LOGOS`, en `src/render.js`.
- **Recursos originales:** `tools/optimizar_recursos.py` baja el marco, la máscara, los logos,
  el SVG y las fuentes al tamaño que se usa (requiere `pillow`, `fonttools` y `brotli`).
- **Publicar:** en GitHub, Settings → Pages → Deploy from a branch → `main` → `/docs`.

## Principios de permacomputing

Se revisó contra los [principios de permacomputing.net](https://permacomputing.net/Principles/).

- **Sin dependencias ni servicios:** funciona sin conexión y no pide nada a ningún servidor.
- **Ligero:** el archivo pasó de 3,8 MB a unos 730 KB. Los recursos tienen el tamaño justo para
  1080 px y la foto de ejemplo se dibuja con código.
- **Simple:** sin frameworks ni paso de compilación complicado; `build.py` solo usa Python.
- **Transparente:** el código fuente está en el repositorio y el archivo final es legible.
- **Formatos abiertos:** HTML, Canvas, SVG, PNG y JPG.

Pendiente o por mejorar: solo se ha probado en Chromium (Firefox y Safari no se han probado, y
las máquinas muy viejas podrían no abrirlo); la copia en línea depende de GitHub Pages.

## Licencias

- **Código** (`src/`, `build.py`, `tools/`): licencia MIT, ver `LICENSE`.
- **Anonymous Pro** (fuente de los textos): © 2009 Mark Simonson, SIL Open Font License 1.1
  (`assets/fonts/OFL-AnonymousPro.txt`). Se usa un subconjunto en woff2, renombrado "Anon"
  porque la licencia reserva el nombre original en versiones modificadas.
- **Circle20** (fuente de los títulos, `assets/fonts/titulo.ttf`): no es de licencia abierta.
  Confirmar con quien la distribuye si se puede incluir en un repositorio público.
- **Logos, marco y dirección web** (`assets/`): pertenecen a Radio Estruendo Tinansucá y **no**
  están bajo la licencia MIT.
