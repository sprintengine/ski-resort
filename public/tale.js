// The story of a discovery: a painting of the place fills the screen, and what happened there stands in a broad stroke of cream paint beside it.
// finds.js knows the stories, and main.js paints the picture. The world waits while it is open.
import { brush, CREAM } from './found.js'
import { found as heard } from './sound.js'
import { pad } from './pads.js'
import { stroke } from './strokes.js'
import { DISCOVERY, fill } from './text.js'

// What colour the paint is behind each sort of story.
export const TONES = {
  History: '#b5482a',
  Legend: '#6b4bb0',
  Mystery: '#2f3a86',
  Wartime: '#5c6b3a',
  'Film and books': '#b0366a',
  Sport: '#1f7f9e',
  Nature: '#2f8a5e',
  Village: '#262060',
}
const { min } = Math
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside.filter(Boolean))
  return o
}
// Draws the stroke that the words stand in: first the colour of the story, and then the cream over it, as in the moment when it was found. It
// comes in from the side of the screen, or from below where that is taller than wide.
function paintOn(c, tone, there) {
  const dots = min(2, devicePixelRatio || 1),
    up = innerWidth < innerHeight,
    [w, h] = [c.clientWidth * dots, c.clientHeight * dots],
    g = c.getContext('2d'),
    [long, wide] = up ? [h, w] : [w, h]
  c.width = w
  c.height = h
  // `brush` goes from the left to the right.
  if (up) g.setTransform(0, -1, 1, 0, 0, h)
  else g.setTransform(-1, 0, 0, 1, w, 0)
  const colour = tone.match(/\w\w/g).map((v) => parseInt(v, 16)),
    strokes = [
      [0, 0.75, brush(g, long, wide, { colour, mid: 0.5, tall: 1.5, from: -0.12, to: 1, thin: 0.2 })],
      [0.2, 1, brush(g, long, wide, { colour: CREAM, mid: 0.5, tall: 1.5, from: -0.12, to: 0.965 })],
    ],
    draw = (part) => {
      for (const [from, to, f] of strokes) if (part > from) f(min(1, (part - from) / (to - from)))
    },
    began = performance.now()
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(1)
  const step = () => {
    const part = min(1, (performance.now() - began) / 850)
    draw(part)
    if (part < 1 && there()) requestAnimationFrame(step)
  }
  step()
}
let now = null
export const tale = {
  // Whether somebody is reading.
  get on() {
    return !!now
  },
  close: () => now?.(),
  // `find` is an entry of finds.js, `picture` a promise of a picture as a blob or null, and `n` of `of` discoveries here have been made, near
  // `place`. `done` is called when it has been closed.
  open(find, { picture, n, of, place, on: next = DISCOVERY.on, done = () => {} }) {
    now?.()
    const from = document.activeElement,
      on = make('button', { type: 'button', textContent: next }),
      sort = make('span', { className: 'sort', textContent: find.sort }),
      dabs = make('div', { className: 'dabs', ariaHidden: true }, ...Array.from({ length: of }, (_, i) => make('i', { className: i < n ? 'have' : '' }))),
      paint = make('canvas', {}),
      words = make(
        'div',
        { className: 'words' },
        make('div', { className: 'when' }, sort, find.when && make('time', { textContent: find.when })),
        make('h2', { id: 'tale-name', textContent: find.name }),
        make('p', { className: 'story', textContent: find.story }),
        make('footer', {}, make('div', {}, make('b', { textContent: fill(DISCOVERY.count, { n, of }) }), dabs), on),
      ),
      el = make('div', { id: 'tale', className: picture ? '' : 'bare' }, picture && make('p', { className: 'under', textContent: fill(DISCOVERY.painted, { place }) }), make('div', { className: 'side' }, paint, words))
    el.setAttribute('role', 'dialog')
    el.setAttribute('aria-modal', true)
    el.setAttribute('aria-labelledby', 'tale-name')
    el.style.setProperty('--tone', TONES[find.sort])
    sort.style.clipPath = stroke(find.name.length, 0.05, 0.06)
    for (const [i, o] of [...dabs.children].entries()) o.style.clipPath = stroke(i * 3 + 1, 0.12, 0.12)
    let url = null
    picture?.then((b) => {
      if (!b || !el.isConnected) return
      url = URL.createObjectURL(b)
      el.prepend(make('img', { src: url, alt: find.name }))
    })
    // Whatever lies under it, such as the menu, does not hear anything until it is gone.
    const behind = [...document.body.children].filter((o) => !o.inert && !/^(SCRIPT|CANVAS)$/.test(o.tagName))
    for (const o of behind) o.inert = true
    const release = pad.screen({ stops: () => [on], back: close })
    function close() {
      if (now !== close) return
      now = null
      release?.()
      removeEventListener('keydown', onKey, true)
      for (const o of behind) o.inert = false
      el.classList.add('gone')
      setTimeout(() => {
        el.remove()
        if (url) URL.revokeObjectURL(url)
      }, 260)
      if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true })
      done()
    }
    function onKey(e) {
      if (e.key === 'Tab') {
        e.preventDefault()
        on.focus()
      } else if (/^(Escape|KeyE)$/.test(e.code) || e.key === 'Escape') {
        e.preventDefault()
        if (!e.repeat) close()
      }
      // Nothing else goes on to the skier.
      e.stopImmediatePropagation()
    }
    addEventListener('keydown', onKey, true)
    on.onclick = close
    now = close
    document.body.append(el)
    paintOn(paint, TONES[find.sort], () => el.isConnected)
    heard(false)
    on.focus({ preventScroll: true })
  },
}
