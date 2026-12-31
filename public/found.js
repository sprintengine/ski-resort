// The moment when something has been discovered: a wide stroke of cream paint is drawn across the picture, and its name stands in the
// wet paint. One after another, and never in the middle of a jump. Everything that is said comes from explorer.js.
import { found as heard } from './sound.js'

const { max, min, random, sin } = Math
const LASTS = { full: 5, half: 3.6 }, // seconds
  READ = 32, // letters below the name that are read in that time
  LETTER = 0.045, // and seconds for every other one
  DRAWN = { full: 0.85, half: 0.55, picture: 2.1 }, // and how long the brush takes for it, also when it paints more than a stroke
  AWAY = 0.7,
  PATIENCE = 15 // seconds that one waits for a good moment at the most
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const make = (tag, className, ...inside) => {
  const o = Object.assign(document.createElement(tag), { className })
  o.append(...inside)
  return o
}
export const CREAM = [255, 243, 222]

// One stroke of a flat brush over a canvas of `w` by `h`, as hairs that each have their own shade and begin and end where they like. It
// swings up from the left and lies flat to the right, as an arm does. The answer draws it on to a part from 0 to 1.
export function brush(g, w, h, { colour, mid, tall, from = 0, to = 1, thin = 0 }) {
  const n = max(30, (tall * h) / 1.25) | 0,
    phase = random() * 9,
    seed = random() * 99,
    // Paint lies in ridges that are some hairs wide.
    ridge = (v) => 0.5 * sin(v * 23 + seed) + 0.3 * sin(v * 61 + seed * 2) + 0.2 * sin(v * 137 + seed * 3)
  const hairs = Array.from({ length: n }, (_, i) => {
    const v = (i + 0.5) / n,
      edge = Math.abs(2 * v - 1),
      tuft = 0.5 + 0.5 * sin(v * 31 + seed),
      shade = 0.955 + 0.05 * ridge(v) + 0.035 * (random() - 0.5) - 0.07 * edge ** 4
    return {
      v,
      start: (from + 0.028 * random() + 0.022 * tuft + 0.06 * edge ** 4) * w,
      end: (to - 0.09 * random() ** 2 - 0.09 * tuft * random() - 0.09 * edge ** 3) * w,
      colour: `rgb(${colour.map((c) => min(255, c * shade) | 0).join()})`,
      load: 0.9 + 0.1 * random() - thin * random(),
      wide: ((tall * h) / n) * (1.5 + 1.3 * random()),
      wave: random() * 6,
      x: null,
      y: null,
      dry: 0.6 + 0.35 * random() - 0.2 * tuft * edge, // where it begins to run out of paint
    }
  })
  return (part) => {
    // The hand sets off quickly and slows down.
    const front = from * w + (to - from) * w * (1 - (1 - part) ** 2.2)
    for (const a of hairs) {
      const x = min(a.end, front - (1 - part) * h * 0.22 * sin(a.wave * 3) ** 2)
      if (a.x === null) {
        if (x <= a.start) continue
        a.x = a.start
      }
      while (a.x < x - 0.5) {
        const next = min(x, a.x + w * 0.012),
          u = next / w,
          press = 0.86 + 0.16 * sin(min(1, u * 1.35) * 2.4) - 0.12 * max(0, u - 0.75),
          y = (mid + 0.075 * (1 - u) ** 2 - 0.028 * sin(u * 3.1 + 0.4) + 0.005 * sin(u * 17 + phase) + (a.v - 0.5) * tall * press) * h,
          left = u > a.dry ? max(0, 1 - (u - a.dry) * 1.9) : 1
        if (a.load * left > 0.1 + 0.6 * (sin(u * 47 + a.wave * 7) * 0.5 + 0.5) * (1 - left)) {
          g.strokeStyle = a.colour
          g.globalAlpha = min(1, a.load * (0.5 + 0.5 * left))
          g.lineWidth = a.wide * (0.6 + 0.4 * left)
          g.beginPath()
          g.moveTo(a.x, a.y ?? y)
          g.lineTo(next + 0.6, y)
          g.stroke()
        }
        a.y = y
        a.x = next
      }
    }
    g.globalAlpha = 1
  }
}
// A few drops that fly off the brush where it sets down and where it lifts.
function drops(g, w, h, colour, n) {
  g.fillStyle = `rgb(${colour.join()})`
  for (let i = 0; i < n; i++) {
    const right = random() < 0.65,
      x = (right ? 0.9 + 0.1 * random() : 0.09 * random()) * w,
      y = (0.12 + 0.76 * random()) * h
    g.globalAlpha = 0.5 + 0.5 * random()
    g.beginPath()
    g.ellipse(x, y, h * (0.006 + 0.022 * random() ** 3), h * (0.005 + 0.014 * random() ** 3), random() * 3, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

// `show(moment)` puts one in the queue: { size: 'full' or 'half', over, name, under, colour, small, picture }, with the colour as [r, g, b] up to 255. A
// `picture(g, w, h)` paints something else than the stroke, see towns.js. Call
// `step(dt, free, holds)` on every frame, where `free` says that nothing else has the player's attention, and `holds` that whatever waits
// has to wait for as long as it takes. What is `soon` waits for nothing, such as the end of a race.
export function teller(parent = document.body) {
  const shade = make('div', 'shade'),
    paper = make('canvas', ''),
    over = make('small', ''),
    name = make('b', ''),
    under = make('span', ''),
    words = make('div', 'words', over, name, under),
    el = make('div', '', shade, make('div', 'stroke', paper, words)),
    queue = []
  el.id = 'found'
  el.hidden = true
  el.setAttribute('role', 'status')
  parent.append(el)
  let now = null
  function begin(m) {
    const full = m.size !== 'half'
    now = { ...m, t: 0, size: full ? 'full' : 'half', away: false }
    el.className = now.size
    el.classList.toggle('small', !!m.small) // what has been found stays in sight below it
    el.classList.toggle('town', !!m.picture)
    el.hidden = false
    over.textContent = m.over
    name.textContent = m.name
    under.textContent = m.under || ''
    el.style.setProperty('--colour', `rgb(${m.colour.join()})`)
    // A long name gets smaller letters, so that it always lies in the paint.
    name.style.fontSize = `${min(1, 17 / max(1, m.name.length))}em`
    const { clientWidth: w, clientHeight: h } = paper,
      dots = min(2, devicePixelRatio || 1)
    paper.width = w * dots
    paper.height = h * dots
    const g = paper.getContext('2d')
    now.drawn = m.picture ? DRAWN.picture : DRAWN[now.size]
    now.strokes = m.picture?.(g, paper.width, paper.height) || [
      // First a thin one in the colour of what it is, and then the cream one that leaves a little of it to be seen.
      [0, 0.75, brush(g, paper.width, paper.height, { colour: m.colour, mid: 0.555, tall: 0.7, from: 0.01, to: 0.99, thin: 0.3 })],
      [0.2, 1, brush(g, paper.width, paper.height, { colour: CREAM, mid: 0.475, tall: 0.66, from: 0.03, to: 0.975 })],
    ]
    now.drops = m.picture ? null : () => drops(g, paper.width, paper.height, m.colour, full ? 16 : 7)
    if (calm?.matches) paint(1)
    heard(!full)
    el.offsetWidth // so that it fades in
    el.classList.add('on')
  }
  const paint = (part) => {
    for (const [from, to, draw] of now.strokes) if (part > from) draw(min(1, (part - from) / (to - from)))
    words.style.setProperty('--far', `${min(1, part * (now.picture ? 2.2 : 1)) * 130 - 15}%`)
    if (part === 1 && now.drops) now.drops = void now.drops()
  }
  return {
    el,
    // The big ones go before the small ones that still wait.
    show(m) {
      if (m.soon) return void queue.unshift({ ...m, waited: 0 })
      const at = m.size === 'half' ? -1 : queue.findIndex((o) => o.size === 'half')
      queue.splice(at < 0 ? queue.length : at, 0, { ...m, waited: 0 })
    },
    // Forgets what still waits.
    clear: () => void (queue.length = 0),
    // Whether something stands there, or is about to.
    get on() {
      return !!now || queue.length > 0
    },
    step(dt, free, holds) {
      if (!now) {
        if (!queue.length || (holds && !queue[0].soon)) return
        queue[0].waited += dt
        if (free || queue[0].soon || queue[0].waited > PATIENCE) begin(queue.shift())
        return
      }
      const lasts = LASTS[now.size] + (now.picture ? 1.4 : 0) + LETTER * max(0, (now.under?.length || 0) - READ),
        was = now.t
      now.t += min(dt, 0.05)
      const { drawn } = now
      if (was < drawn && !calm?.matches) paint(min(1, now.t / drawn))
      if (!now.away && now.t > lasts - AWAY) {
        now.away = true
        el.classList.add('off')
      }
      if (now.t < lasts) return
      now = null
      el.hidden = true
      el.className = ''
    },
  }
}
