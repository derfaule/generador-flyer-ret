/* Dibujo del flyer en un <canvas>. Sin dependencias.
 *
 * Todas las medidas están en el espacio del PSD original (4501 px de ancho) y
 * se escalan al ancho de salida. `ASSETS` (nombre -> data URI) lo genera build.py.
 */
'use strict'

const W = 4501

// Formatos de Instagram. head: [dx, dy, escala] del encabezado (logo y textos),
// fr: lo mismo para el marco con la foto, wm: [centro y, ancho] de la dirección web.
const FM = {
  post:  { H: 5626, head: [0, 0, 1],    fr: [0, 120, 1],    wm: [5405, 3000] },
  sq:    { H: 4501, head: [0, 0, 1],    fr: [460, 100, .8], wm: [4320, 2400] },
  story: { H: 8002, head: [0, 1000, 1], fr: [0, 1120, 1],   wm: [6384, 3000] },
}
const BOX = { x: 274, y: 1379, w: 3928, h: 3585 } // hueco de la foto dentro del marco
const MAXW = 3100                                  // ancho máximo de un texto
const WWW_R = 95.5 / 2283                          // alto / ancho de la dirección web
const TY = -200                                    // los textos suben este valor
const LX = 4215, LY = 259                          // esquina superior derecha del logo

// Posiciones medidas del PSD: x, línea base y ancho del texto original (wd).
// El tamaño de letra se calcula para que el texto de ejemplo ocupe ese ancho.
const LINES = [
  { t: 'DIGGING WITH DOM',   f: 'Titulo', w: 400, x: 221, y: 658,  wd: 1750, up: true },
  { t: 'SABANA ALTA',        f: 'Anon',   w: 400, x: 209, y: 861,  wd: 869,  up: true },
  { t: 'Lunes 20.10.2025',   f: 'Anon',   w: 700, x: 210, y: 1032, wd: 1123 },
  { t: '19:00 – 21:00 EST',  f: 'Anon',   w: 700, x: 207, y: 1203, wd: 1197 },
]
const PLACEHOLDERS = ['Nombre del programa', 'Subtítulo', 'Día 00.00.0000', '00:00 – 00:00']

// Tamaño con el que se dibuja cada logo (ancho, alto) en espacio PSD.
const LOGOS = [
  [618, 675], [622, 679], [620, 678], [621, 678], [619, 677], [623, 874], [623, 874],
  [619, 877], [619, 877], [624, 876], [621, 879], [621, 879], [688, 283], [800, 327],
]
const LOGO_FILES = LOGOS.map((_, i) => 'logos/' + String(i).padStart(2, '0') + '.png')

/* ---------- Contraste WCAG 2.x ---------- */
const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }
const lum = h => .2126 * lin(parseInt(h.slice(1, 3), 16)) + .7152 * lin(parseInt(h.slice(3, 5), 16)) + .0722 * lin(parseInt(h.slice(5, 7), 16))
// Relación de contraste entre dos colores #rrggbb (1 a 21)
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
// Blanco o negro, el que más contraste da sobre el fondo (siempre >= 4.5:1, nivel AA)
const autoInk = bg => contrast(bg, '#000000') >= contrast(bg, '#ffffff') ? '#000000' : '#ffffff'

/* ---------- Carga de recursos ---------- */
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })

// Foto de ejemplo, dibujada en código (no pesa nada en el archivo)
function makePlaceholder() {
  const c = document.createElement('canvas'); c.width = 982; c.height = 896
  const g = c.getContext('2d')
  g.fillStyle = '#dddddd'; g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = g.strokeStyle = '#b2b2b2'; g.lineWidth = 12; g.lineJoin = 'round'
  const r = 12, x0 = 263, y0 = 204, x1 = 721, y1 = 527                  // marco redondeado del icono
  g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x1, y0, x1, y1, r); g.arcTo(x1, y1, x0, y1, r)
  g.arcTo(x0, y1, x0, y0, r); g.arcTo(x0, y0, x1, y0, r); g.closePath(); g.stroke()
  g.beginPath(); g.arc(601, 263, 40, 0, 6.2832); g.fill()               // sol
  g.beginPath(); g.moveTo(282, 503); g.lineTo(432, 328); g.lineTo(512, 407)
  g.lineTo(576, 357); g.lineTo(701, 503); g.closePath(); g.fill()       // montañas
  // textos: el tamaño se ajusta para que ocupen un ancho dado
  const fit = (t, font, width, y, color) => {
    g.font = '100px ' + font; const fs = 100 * width / g.measureText(t).width
    g.font = fs + 'px ' + font; g.fillStyle = color; g.fillText(t, 488, y)
  }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  fit('TU FOTO AQUÍ', 'Titulo, Anon, monospace', 416, 663, '#676767')
  fit('Súbela con el botón "Foto"', 'Anon, monospace', 447, 714, '#7e7e7e')
  return c
}

async function loadAssets() {
  await Promise.all(['100px Titulo', '100px Anon', '700 100px Anon'].map(f => document.fonts.load(f)))
  const names = ['marco.png', 'mask.png', 'www.svg'].concat(LOGO_FILES)
  const imgs = await Promise.all(names.map(n => loadImg(ASSETS[n])))
  imgs.forEach((im, i) => { im.tid = names[i] })
  return { marco: imgs[0], mask: imgs[1], www: imgs[2], logos: imgs.slice(3), photo: makePlaceholder() }
}

// La foto solo vive en memoria: el enlace temporal se libera apenas se decodifica
function loadPhoto(file) {
  const u = URL.createObjectURL(file)
  return loadImg(u).then(im => { URL.revokeObjectURL(u); return im }, e => { URL.revokeObjectURL(u); throw e })
}
const dropPhoto = im => { if (im && im.removeAttribute) im.removeAttribute('src') }
const sizeFor = (fmt, w) => Math.round(FM[fmt].H * w / W)

/* ---------- Dibujo ---------- */
// Pinta una imagen (solo cuenta su transparencia) de un color. Guarda el último resultado.
const tintCache = {}
function tint(im, col, w) {
  const key = col + '|' + w + '|' + im.tid
  if (tintCache[key]) return tintCache[key]
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * im.height / im.width)
  const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height)
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height)
  for (const k in tintCache) if (k.split('|')[2] === im.tid && k !== key) delete tintCache[k]
  return tintCache[key] = c
}
const fontOf = (l, size) => l.w + ' ' + size + 'px ' + l.f + ', Anon, monospace'

// s: { fmt, texts, cf, ct, cm, logo, photo, zoom, view: {ox, oy} }
function render(cv, width, s, A) {
  const F = FM[s.fmt], k = width / W, OH = Math.round(F.H * k)
  cv.width = width; cv.height = OH
  const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'
  g.fillStyle = s.cf; g.fillRect(0, 0, width, OH)
  const T = (c, d) => c.setTransform(k * d[2], 0, 0, k * d[2], d[0] * k, d[1] * k)
  const tw = sc => Math.round(width * sc)

  // foto, recortada por la máscara del marco
  const photo = s.photo || A.photo
  const sc = Math.max(BOX.w / photo.width, BOX.h / photo.height) * s.zoom
  const pw = photo.width * sc, ph = photo.height * sc, mx = (pw - BOX.w) / 2, my = (ph - BOX.h) / 2
  s.view.ox = Math.max(-mx, Math.min(mx, s.view.ox)); s.view.oy = Math.max(-my, Math.min(my, s.view.oy))
  const p = document.createElement('canvas'); p.width = width; p.height = OH
  const q = p.getContext('2d'); q.imageSmoothingQuality = 'high'; T(q, F.fr)
  q.drawImage(photo, BOX.x - mx + s.view.ox, BOX.y - my + s.view.oy, pw, ph)
  q.globalCompositeOperation = 'destination-in'; q.drawImage(A.mask, 0, 0, W, 5626)
  g.drawImage(p, 0, 0)

  // marco
  T(g, F.fr); g.drawImage(tint(A.marco, s.cm, tw(F.fr[2])), 0, 0, W, 5626)

  // logo, arriba a la derecha
  T(g, F.head)
  const L = LOGOS[s.logo]; g.drawImage(A.logos[s.logo], LX - L[0], LY, L[0], L[1])

  // dirección web: centrada debajo del marco, en blanco o negro según el fondo
  const ww = F.wm[1]; T(g, [0, 0, 1])
  g.drawImage(tint(A.www, autoInk(s.cf), tw(ww / W)), (W - ww) / 2, F.wm[0] - ww * WWW_R / 2, ww, ww * WWW_R)

  // textos
  T(g, F.head)
  g.fillStyle = s.ct; g.textBaseline = 'alphabetic'
  LINES.forEach((l, i) => {
    let v = s.texts[i].trim() || PLACEHOLDERS[i]; if (l.up) v = v.toLocaleUpperCase('es')
    g.font = fontOf(l, 100)
    let fs = 100 * l.wd / g.measureText(l.t).width; g.font = fontOf(l, fs)
    const n = g.measureText(v).width
    if (n > MAXW) { fs *= MAXW / n; g.font = fontOf(l, fs) }
    g.fillText(v, l.x, l.y + TY)
  })
}
