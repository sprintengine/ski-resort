// The camera that you take out to look through and take photos with. main.js holds you still meanwhile and draws the picture. Whoever wants
// to know about each photo can listen here:
//   onPhoto(({ canvas, camera, hour, blob }) => ..)   `canvas` holds the whole photo only until the listener returns, `camera` is where it was
//                                                     taken from, and `blob` is a promise of the finished file, or of null
// It answers with a function that stops the listening.
import { stroke } from './strokes.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const half = (fov) => Math.tan((fov * Math.PI) / 360)

const heard = new Set()
export const onPhoto = Object.assign((f) => (heard.add(f), () => heard.delete(f)), {
  tell(photo) {
    for (const f of heard)
      try {
        f(photo)
      } catch (e) {
        console.error(e) // a photo is saved whatever becomes of it elsewhere
      }
  },
})

/* ---------- the lens ---------- */
const WIDE = 75,
  LONG = 12, // which a longer lens may change, see `lengthen`
  PLAIN = 55 // degrees from the bottom of the picture to the top, as it is taken out
let longest = LONG
export const lengthen = (fov) => (longest = Math.min(longest, fov))
export const newLens = (yaw) => ({ yaw, up: 0, fov: PLAIN, to: PLAIN })
// Turns it, in radians.
export function turn(l, yaw, up) {
  l.yaw = Math.atan2(Math.sin(l.yaw + yaw), Math.cos(l.yaw + yaw))
  l.up = clamp(l.up + up, -1.2, 1.3)
}
// Makes the picture `k` times as wide. The glass takes a moment to get there.
export const zoom = (l, k) => (l.to = clamp(l.to * k, longest, WIDE))
export const settle = (l, dt) => (l.fov += (l.to - l.fov) * (1 - Math.exp(-14 * dt)))
// How many times as big everything is as without the lens.
export const power = (fov) => half(PLAIN) / half(fov)
// How much finer the strokes have to be for that, for `U.zoom` in paint.js.
export const finer = (fov) => Math.min(1, 1 / power(fov))
// A long lens turns as many metres of the picture in a second as a short one, or nobody could hold it still.
export const steady = (l) => l.fov / PLAIN
export function point(l, eye, at) {
  const flat = Math.cos(l.up)
  return at.set(eye.x + Math.sin(l.yaw) * flat, eye.y + Math.sin(l.up), eye.z + Math.cos(l.yaw) * flat)
}

/* ---------- the photo ---------- */
let count = 0
export const nameFor = (area, hour, n = ++count) => {
  const m = Math.floor(hour * 60) % 1440,
    two = (v) => String(v).padStart(2, '0')
  return `fresh-paint-${area}-${two(Math.floor(m / 60))}${two(m % 60)}-${n}.jpg`
}
// Puts a photo where photos go: among the pictures of the computer, to whatever a phone can share it with, or among the downloads. The
// answer says which, and it is empty when somebody has changed their mind.
export async function save(blob, name, touch, { desktop, navigator, document } = globalThis) {
  if (desktop?.savePhoto) {
    await desktop.savePhoto(await blob.arrayBuffer())
    return 'Saved in your pictures'
  }
  const files = touch ? [new File([blob], name, { type: blob.type })] : []
  if (touch && navigator.canShare?.({ files }))
    try {
      await navigator.share({ files })
      return 'Shared'
    } catch (e) {
      if (e.name === 'AbortError') return ''
      // Some browsers only share right after a tap, and drawing the photo took too long for that.
    }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4)
  return 'Saved in your downloads'
}

/* ---------- what you see round the picture ---------- */
// None of this is in the photo. `take` and `close` are called for its buttons, and the picture is turned by dragging it.
export function finder(l, { take, close, hint }) {
  const el = document.createElement('div'),
    make = (name, className, label, f) => {
      const b = Object.assign(document.createElement('button'), { className, ariaLabel: label, innerHTML: name })
      b.onclick = (e) => {
        if (e.detail) b.blur() // or space would press it again
        f()
      }
      el.append(b)
      return b
    },
    cross = '<svg viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>',
    more = document.createElement('output'),
    note = document.createElement('p')
  el.id = 'photo'
  el.role = 'group'
  el.ariaLabel = 'Camera'
  el.innerHTML = '<i></i><i></i><i></i><i></i>'
  el.append(more)
  make('−', 'wider', 'Zoom out', () => zoom(l, 1.25))
  make('+', 'closer', 'Zoom in', () => zoom(l, 0.8))
  make('', 'shutter', 'Take a photo', take)
  make(cross, 'away', 'Put the camera away', close)
  note.role = 'status'
  note.innerHTML = hint
  el.append(note)
  let hush = setTimeout(() => (note.innerHTML = ''), 6000)
  const say = (text, ms = 2500) => {
    clearTimeout(hush)
    note.textContent = text
    hush = setTimeout(() => (note.textContent = ''), ms)
  }
  // What is in the picture, and under it what the sketchbook still waits for.
  const about = document.createElement('div'),
    names = document.createElement('span'),
    want = document.createElement('b')
  about.className = 'sees'
  want.style.clipPath = stroke(5, 0.02, 0.05)
  about.append(names, want)
  el.append(about)

  const fingers = new Map(),
    apart = () => {
      const [a, b] = [...fingers.values()]
      return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
    }
  el.onpointerdown = (e) => {
    if (e.target.closest('button')) return
    el.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  el.onpointermove = (e) => {
    const f = fingers.get(e.pointerId)
    if (!f) return
    const was = apart(),
      [dx, dy] = [e.clientX - f.x, e.clientY - f.y],
      // The picture stays under the finger. With two of them, each one moves it half as far.
      k = (l.fov * Math.PI) / 180 / innerHeight / fingers.size
    Object.assign(f, { x: e.clientX, y: e.clientY })
    turn(l, dx * k, dy * k)
    if (was) l.fov = zoom(l, was / Math.max(1, apart()))
  }
  el.onpointerup = el.onpointercancel = (e) => fingers.delete(e.pointerId)
  el.addEventListener('wheel', (e) => (e.preventDefault(), zoom(l, Math.exp(clamp(e.deltaY, -200, 200) * 0.001))), {
    passive: false,
  })
  document.body.append(el)
  document.body.classList.add('photo')
  let written = ''
  return {
    say,
    sees({ names: all, want: text }) {
      const line = all.join(', ')
      if (names.textContent !== line) names.textContent = line
      if (want.textContent !== text) want.textContent = text
    },
    step() {
      const text = `${power(l.fov).toFixed(1)}×`
      if (text !== written) more.textContent = written = text
    },
    flash() {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const o = document.createElement('div')
      o.className = 'flash'
      el.append(o)
      o.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' }).onfinish = () => o.remove()
    },
    // The photo itself, small, for a moment. With `words`, as { head, text }, it is a print that goes into the sketchbook.
    show(blob, words) {
      el.querySelector('figure')?.remove()
      const o = document.createElement('figure'),
        img = Object.assign(new Image(), { src: URL.createObjectURL(blob), alt: 'The photo that you have taken' })
      o.append(img)
      if (words) {
        const line = document.createElement('figcaption')
        line.append(Object.assign(document.createElement('small'), { textContent: words.head }), Object.assign(document.createElement('b'), { textContent: words.text }))
        o.className = 'kept'
        o.append(line)
      }
      el.append(o)
      setTimeout(
        () => {
          o.remove()
          URL.revokeObjectURL(img.src)
        },
        words ? 4500 : 2500,
      )
    },
    remove() {
      clearTimeout(hush)
      el.remove()
      document.body.classList.remove('photo')
    },
  }
}
