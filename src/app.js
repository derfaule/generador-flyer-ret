/* Interfaz: lee los campos, dibuja la vista previa y descarga el flyer.
 * Nada se guarda ni se envía: todo vive en memoria mientras la pestaña esté abierta. */
'use strict'

const OUT_W = 1080 // ancho de descarga: el tamaño nativo de Instagram
const HELP = {
  post: 'Para el feed de Instagram. Es el formato más común y ocupa más pantalla que el cuadrado.',
  sq: 'Para la cuadrícula del perfil y publicaciones que no deben recortarse.',
  story: 'Pantalla completa para historias y reels. Deja libres arriba y abajo lo que tapa Instagram.',
}
const PRESETS = {
  oscuro: { cf: '#000000', ct: '#ffffff', cm: '#ffffff', logo: 0 },
  claro: { cf: '#ffffff', ct: '#000000', cm: '#000000', logo: 1 },
}

const $ = id => document.getElementById(id)
const state = { fmt: 'post', texts: ['', '', '', ''], cf: '#000000', ct: '#ffffff', cm: '#ffffff', logo: 0, photo: null, zoom: 1, view: { ox: 0, oy: 0 } }
let A = null, frame = 0, drag = null

const cv = $('preview'), strip = $('logos'), zoomEl = $('zoom'), statusEl = $('status')
const dlButtons = [$('dl-png'), $('dl-jpg')]

/* ---------- Dibujo ---------- */
function draw() {
  if (!A || frame) return
  frame = requestAnimationFrame(() => { frame = 0; render(cv, OUT_W, state, A) })
}

/* ---------- Campos de texto ---------- */
for (let i = 0; i < 4; i++) {
  const el = $('t' + i); el.placeholder = PLACEHOLDERS[i]
  el.addEventListener('input', () => { state.texts[i] = el.value; draw() })
}

/* ---------- Tipo de publicación y foto ---------- */
function showHelp() { $('fmt-help').textContent = HELP[state.fmt] + ' Se descarga en ' + OUT_W + ' × ' + sizeFor(state.fmt, OUT_W) + ' px.' }
$('fmt').addEventListener('change', e => { state.fmt = e.target.value; showHelp(); draw() })

function setZoom(v) {
  state.zoom = v; zoomEl.value = v
  zoomEl.style.setProperty('--p', ((v - 1) / 2 * 100) + '%')
}
zoomEl.addEventListener('input', () => { setZoom(parseFloat(zoomEl.value)); draw() })

$('foto').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return
  loadPhoto(f).then(im => {
    dropPhoto(state.photo); state.photo = im; state.view = { ox: 0, oy: 0 }; setZoom(1); statusEl.textContent = ''; draw()
  }, () => { statusEl.textContent = 'No se pudo abrir esa imagen. Usa un JPG o PNG.' })
})

/* ---------- Colores y logos ---------- */
const colorEls = { cf: $('cf'), ct: $('ct'), cm: $('cm') }
function paintThumbs() { Array.prototype.forEach.call(strip.children, b => { b.style.backgroundColor = state.cf }) }
Object.keys(colorEls).forEach(k => colorEls[k].addEventListener('input', () => { state[k] = colorEls[k].value; if (k === 'cf') paintThumbs(); draw() }))

function selectLogo(i) {
  state.logo = i
  Array.prototype.forEach.call(strip.children, (b, j) => b.setAttribute('aria-pressed', j === i ? 'true' : 'false'))
  $('logo-count').textContent = 'Logo ' + (i + 1) + ' de ' + LOGOS.length
  draw()
}
function scrollToLogo(i) { strip.scrollTo({ left: strip.children[i].offsetLeft, behavior: 'smooth' }) }
function applyColors(c) {
  Object.keys(colorEls).forEach(k => { state[k] = c[k]; colorEls[k].value = c[k] })
  paintThumbs(); selectLogo(c.logo); scrollToLogo(c.logo)
}
$('preset-oscuro').addEventListener('click', () => applyColors(PRESETS.oscuro))
$('preset-claro').addEventListener('click', () => applyColors(PRESETS.claro))

LOGO_FILES.forEach((f, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'logo'
  b.setAttribute('aria-label', 'Logo ' + (i + 1))
  const im = document.createElement('img'); im.alt = ''; im.src = ASSETS[f]; b.appendChild(im)
  b.addEventListener('click', () => selectLogo(i))
  strip.appendChild(b)
})
const prev = $('logos-prev'), next = $('logos-next')
function arrows() { prev.disabled = strip.scrollLeft < 2; next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2 }
const step = () => (strip.children[1].offsetLeft - strip.children[0].offsetLeft) * 2
prev.addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: 'smooth' }))
next.addEventListener('click', () => strip.scrollBy({ left: step(), behavior: 'smooth' }))
strip.addEventListener('scroll', arrows)
window.addEventListener('resize', arrows)
$('brand').src = ASSETS['logos/03.png']

/* ---------- Mover la foto con el dedo o el mouse ---------- */
cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId) })
cv.addEventListener('pointermove', e => {
  if (!drag) return
  const k = W / cv.clientWidth / FM[state.fmt].fr[2]
  if (state.zoom < 1.15) setZoom(1.15)
  state.view.ox += (e.clientX - drag[0]) * k; state.view.oy += (e.clientY - drag[1]) * k
  drag = [e.clientX, e.clientY]; draw()
})
const endDrag = () => { drag = null }
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag)

/* ---------- Descargar y empezar de nuevo ---------- */
function save(type, ext) {
  statusEl.textContent = 'Generando…'
  setTimeout(() => {
    const out = document.createElement('canvas'); render(out, OUT_W, state, A)
    out.toBlob(b => {
      if (!b) { statusEl.textContent = 'Este dispositivo no pudo generar la imagen.'; return }
      const name = state.texts[0].trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (name || 'flyer') + '.' + ext; a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      statusEl.textContent = 'Listo: ' + a.download
    }, type, 0.94)
  }, 30)
}
$('dl-png').addEventListener('click', () => save('image/png', 'png'))
$('dl-jpg').addEventListener('click', () => save('image/jpeg', 'jpg'))

$('reset').addEventListener('click', () => {
  dropPhoto(state.photo); state.photo = null; state.view = { ox: 0, oy: 0 }; setZoom(1)
  state.fmt = 'post'; $('fmt').value = 'post'; showHelp()
  state.texts = ['', '', '', '']; for (let i = 0; i < 4; i++) $('t' + i).value = ''
  $('foto').value = ''; statusEl.textContent = ''
  applyColors(PRESETS.oscuro)
})

/* ---------- Inicio ---------- */
dlButtons.forEach(b => { b.disabled = true })
showHelp(); setZoom(1); selectLogo(0); arrows()
loadAssets().then(a => { A = a; dlButtons.forEach(b => { b.disabled = false }); draw() },
  () => { statusEl.textContent = 'No se pudo cargar la plantilla. Recarga la página.' })
