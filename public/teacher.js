// Draws the first lessons. Beside a control that moves by itself, a pair of skis seen from above makes the same move and leaves its
// tracks in the snow. Both follow one short score for each lesson, so they always keep time. The browser is given the whole loop
// at once and only has to move and fade things that are painted already. lessons.js decides what is shown and when.
import { label, safe, stamp } from './keys.js'
import { begin, finished, follow, lessonFor, LESSONS, words } from './lessons.js'
import { stroke } from './strokes.js'
import { mark, sign, signed } from './buttons.js'
import { BUTTONS, MENU } from './text.js'

const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = Math.max(0, Math.min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))
// Rises from 0 to 1 between a and b, and falls back between c and d.
const swell = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))

/* ---------- the scores ---------- */
// Lengths are in em, angles in radians and times in seconds, and right is positive. Everything comes back to where it began after
// `time`. `press` lists what is held: left, right, up, down, act, flick or dash, with when it goes down and up, and how `far` a stick is
// pushed. `at(t)` tells how the skis lie: which way they point (`yaw`) and go (`way`), how fast, and what else they do.
// `still` is the moment to paint for someone who does not want things to move.
const PACE = 3.6
const sides = (t, half, f) => (t % (2 * half) < half ? -1 : 1) * f(t % half)
const both = (half, list) => [
  ...list.map((p) => ({ ...p, to: 'left' })),
  ...list.map((p) => ({ ...p, to: 'right', from: p.from + half, until: p.until + half })),
]
const flick = (t) => {
  const kick = sides(t, 2, (t) => swell(t, 0.76, 1.02, 1.25, 1.95))
  return { yaw: kick, way: 0.36 * kick, speed: PACE * (1 - 0.2 * Math.abs(kick)) }
}
export const SCORES = {
  carve: {
    time: 3.4,
    still: 0.75,
    press: both(1.7, [{ from: 0.45, until: 0.85, far: 0.5 }]),
    at: (t) => {
      const yaw = -0.62 * Math.sin((Math.PI * (t - 0.8)) / 1.7)
      return { yaw, way: yaw, speed: PACE }
    },
  },
  turn: {
    time: 4.8,
    still: 1.6,
    press: both(2.4, [{ from: 0.35, until: 1.75, far: 1 }]),
    at: (t) => {
      const edge = sides(t, 2.4, (t) => swell(t, 0.4, 1.3, 1.75, 2.35))
      return { yaw: 1.1 * edge, way: 0.95 * edge, speed: PACE }
    },
  },
  skid: {
    time: 4.8,
    still: 1.6,
    press: both(2.4, [{ from: 0.35, until: 1.75, far: 1 }]),
    at: (t) => {
      const edge = sides(t, 2.4, (t) => swell(t, 0.4, 0.9, 1.7, 2.3)),
        slide = sides(t, 2.4, (t) => swell(t, 0.8, 1.35, 1.75, 2.3))
      return { yaw: 0.3 * edge + 0.8 * slide, way: 0.32 * edge, speed: PACE * (1 - 0.3 * Math.abs(slide)) }
    },
  },
  flick: {
    time: 4,
    still: 0.93,
    dabs: true,
    press: both(2, [
      { from: 0.5, until: 0.62, far: 1 },
      { from: 0.76, until: 0.92, far: 1 },
    ]),
    at: flick,
  },
  sharp: {
    time: 5.2,
    still: 1.25,
    dabs: true,
    press: both(2.6, [
      { from: 0.4, until: 0.5, far: 1 },
      { from: 0.62, until: 0.72, far: 1 },
      { from: 0.84, until: 1, far: 1 },
    ]),
    at: (t) => {
      const kick = sides(t, 2.6, (t) => 0.55 * swell(t, 0.62, 0.84, 1.5, 2.5) + 0.65 * swell(t, 0.84, 1.1, 1.5, 2.5)),
        way = sides(t, 2.6, (t) => 1.05 * swell(t, 1, 1.45, 1.6, 2.55))
      return { yaw: kick, way, speed: PACE * (1 - 0.3 * Math.abs(way)) }
    },
  },
  tight: {
    time: 4.8,
    still: 1.4,
    press: [
      { to: 'right', from: 0.4, until: 2.2, far: 1 },
      { to: 'down', from: 1.05, until: 1.55, far: 0.8 },
    ],
    at: (t) => {
      const way = 0.4 * swell(t, 0.5, 1.1, 2.2, 3.2) + 0.75 * swell(t, 1.05, 1.6, 2.2, 3.4)
      return { yaw: way + 0.4 * swell(t, 1, 1.25, 1.5, 1.8), way, speed: PACE * (1 - 0.35 * swell(t, 1.05, 1.6, 2.4, 4)) }
    },
  },
  push: {
    time: 4.2,
    still: 1.9,
    press: [{ to: 'up', from: 0.35, until: 2.7, far: 1 }],
    poles: [0.5, 1.5],
    at: (t) => {
      const shove = (from) => swell(t, from, from + 0.3, from + 0.35, from + 0.6)
      return {
        yaw: 0,
        way: 0,
        speed: 1.7 + 2.4 * swell(t, 0.5, 2.4, 2.7, 4.2) + 1.4 * (shove(0.6) + shove(1.6)),
        kick: [shove(0.75), shove(1.75)],
      }
    },
  },
  sprint: {
    time: 4.2,
    still: 1.9,
    press: [{ to: 'dash', from: 0.35, until: 2.9 }],
    at: (t) => {
      const shove = (from) => swell(t, from, from + 0.25, from + 0.3, from + 0.55)
      return {
        yaw: 0,
        way: 0,
        speed: 1.7 + 3 * swell(t, 0.5, 2.2, 2.9, 4.2) + 0.9 * (shove(0.6) + shove(1.2) + shove(1.8) + shove(2.4)),
        kick: [shove(0.6) + shove(1.8), shove(1.2) + shove(2.4)],
      }
    },
  },
  jump: {
    time: 3.9,
    still: 2,
    press: [{ to: 'act', from: 0.4, until: 1.5 }],
    puff: 2.4,
    at: (t) => {
      const fly = Math.max(0, Math.min(1, (t - 1.55) / 0.85))
      return { yaw: 0, way: 0, speed: PACE, low: swell(t, 0.4, 0.8, 1.48, 1.58), high: 4 * fly * (1 - fly) }
    },
  },
  stop: {
    time: 4.6,
    still: 2.4,
    press: [
      { to: 'down', from: 0.35, until: 2.9, far: 1 },
      { to: 'right', from: 1.5, until: 2.9, far: 0.8 },
    ],
    puff: 1.85,
    at: (t) => {
      const across = swell(t, 1.55, 2, 3.05, 3.6)
      return {
        yaw: 1.38 * across,
        way: 0.2 * across,
        speed: PACE * (t < 3 ? mix(1, 0.62, smooth(0.45, 1.1, t)) * (1 - smooth(1.6, 2.45, t)) : smooth(3.05, 4.3, t)),
        plough: swell(t, 0.4, 0.8, 1.5, 1.8),
      }
    },
  },
  // With a thumb, which only pulls down.
  wedge: {
    time: 4.4,
    still: 1.6,
    press: [{ to: 'down', from: 0.35, until: 2.7, far: 1 }],
    at: (t) => ({
      yaw: 0,
      way: 0,
      speed: PACE * (t < 3 ? 1 - smooth(0.5, 2.5, t) : smooth(2.9, 4.1, t)),
      plough: swell(t, 0.4, 0.8, 2.7, 3.2),
    }),
  },
  // On a board, and on a sledge.
  slip: {
    time: 4.4,
    still: 1.6,
    press: [{ to: 'down', from: 0.35, until: 2.7, far: 1 }],
    puff: 0.75,
    at: (t) => ({
      yaw: 1.45 * swell(t, 0.45, 0.85, 2.85, 3.4),
      way: 0,
      speed: PACE * (t < 3 ? 1 - smooth(0.7, 2.3, t) : smooth(2.9, 4.1, t)),
    }),
  },
  drag: {
    time: 4.4,
    still: 1.6,
    press: [{ to: 'down', from: 0.35, until: 2.7, far: 1 }],
    puff: 0.75,
    at: (t) => ({ yaw: 0, way: 0, speed: PACE * (t < 3 ? 1 - smooth(0.5, 2.5, t) : smooth(2.9, 4.1, t)) }),
  },
}
// One button of a game pad does the whole flick, on the second beat, and once more for a sharp turn, on the third.
const BEATS = { flick: 2, sharp: 3 }
const onPad = (id, press) =>
  BEATS[id] ? press.filter((p, i) => i % BEATS[id]).map((p) => ({ ...p, side: p.to, to: 'flick' })) : press
// A thumb on the glass has no button for it, and pushes the stick to its edge.
const onGlass = (press) => press.map((p) => (p.to === 'dash' ? { ...p, to: 'up', far: 1 } : p))

const FPS = 30
const LONG = 2.9 // how long a ski is
const APART = 0.42 // how far each ski is from the middle
// Where both skis are at every moment of a loop: `x` across, `s` along the way, and `yaw`. A board or a sledge is only `one`.
export function dance({ time, at }, one = false) {
  const n = Math.round(time * FPS),
    dt = time / n,
    all = []
  let x = 0,
    s = 0
  for (let i = 0; i <= n; i++) {
    const now = { low: 0, high: 0, plough: 0, kick: [0, 0], ...at((i % n) * dt) }
    all.push({ ...now, t: i * dt, x, s })
    x += Math.sin(now.way) * now.speed * dt
    s += Math.cos(now.way) * now.speed * dt
  }
  // A loop that ends a little to one side would jump, so all of it leans back by that much. Then it is put in the middle.
  const off = x - Math.sin(all[n].way) * all[n].speed * dt
  for (const p of all) p.x -= (off * p.s) / all[n].s
  const xs = all.map((p) => p.x),
    mid = (Math.min(...xs) + Math.max(...xs)) / 2
  for (const p of all) {
    p.x -= mid
    p.skis = (one ? [0] : [-1, 1]).map((side, k) => {
      const wide = side * (APART + 0.42 * p.plough + 0.28 * p.kick[k]),
        yaw = p.yaw - side * 0.42 * p.plough + side * 0.36 * p.kick[k]
      return { x: p.x + wide * Math.cos(p.yaw), s: p.s - wide * Math.sin(p.yaw) - (one ? 0 : 0.3 * p.kick[k]), yaw }
    })
  }
  return all
}

/* ---------- the pictures ---------- */
const f = (v) => +v.toFixed(3)
const TALL = 7, // the patch of snow
  WIDE = 9,
  FEET = 2.95 // how far down the skis are on it
const svg = (w, h, inside, more = '') =>
  `<svg viewBox="0 0 ${f(w)} ${f(h)}" style="width:${f(w)}em;height:${f(h)}em${more}" aria-hidden="true">${inside}</svg>`
// The marks that both skis leave in two loops: everything that a ski has passed over, and a line under the
// middle of it. In a clean carve that is one thin line, and in a skid it is a broad smear. Skis in the air leave none.
function tracks(all, kind) {
  const whole = all.at(-1).s
  let smear = '',
    lines = ''
  for (const [k, off] of { ski: [[0, 0], [1, 0]], board: [[0, 0]], sledge: [[0, -0.42], [0, 0.42]] }[kind]) {
    let pen = 'M'
    for (const back of [whole, 0])
      for (const p of all) {
        if (p.high) {
          pen = 'M'
          continue
        }
        const q = p.skis[k],
          x = WIDE / 2 + q.x + off * Math.cos(q.yaw),
          y = whole - (q.s - back),
          half = Math.abs(0.45 * LONG * Math.sin(q.yaw - p.way)) + (kind === 'board' ? 0.22 : 0)
        smear += `M${f(x - half)} ${f(y)}H${f(x + half)}`
        lines += `${pen}${f(x)} ${f(y)}`
        pen = 'L'
      }
  }
  return `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${smear}" stroke="#d3c5f1" stroke-width=".3"/>
    <path d="${lines}" stroke="#a593dd" stroke-width=".17"/></g>`
}
// Loose strokes in the snow, which go past so that you can see how fast the skis are.
function snow(whole) {
  let out = ''
  const n = Math.round(whole * 2.2)
  for (let i = 0; i < n; i++) {
    const r = (k) => ((Math.sin((i + 1) * k) * 43758.5) % 1) ** 2,
      y = (i / n) * whole,
      x = r(12.9) * WIDE - 0.6,
      w = 0.8 + 1.7 * r(7.3),
      tint = ['#e3d6f3', '#fffaf0', '#f6dccb'][i % 3]
    for (let up = y; up < whole + TALL; up += whole)
      out += `<path d="M${f(x)} ${f(up)}q${f(w / 2)} ${f(-0.16 - 0.2 * r(3.1))} ${f(w)} ${f(-0.1)}" stroke="${tint}"/>`
  }
  return `<g fill="none" stroke-width=".2" stroke-linecap="round">${out}</g>`
}
const ski = svg(
  0.8,
  3.1,
  `<path d="M.4.04C.6.12.68.4.67.8L.64 2.85Q.4 3.06.16 2.85L.13.8C.12.4.2.12.4.04Z" fill="#2fb5a8"/>
  <path d="M.34.2C.24.36.2.6.21.86L.25 2.8Q.33 2.88.4 2.86L.42.3Z" fill="#8ff0dc"/>
  <path d="M.13.72Q.4.82.67.7L.66 1.02Q.4 1.1.13 1.02Z" fill="#ff5a2e"/>
  <path d="M.12 1.42Q.14 1.18.4 1.17.66 1.18.68 1.42L.66 2.02Q.62 2.2.4 2.2.18 2.2.14 2.02Z" fill="#3a2a78"/>
  <path d="M.2 1.42Q.24 1.26.42 1.26L.38 2.08Q.24 2.08.22 1.98Z" fill="#6a58b8"/>`,
)
const board = svg(
  1.3,
  3.4,
  `<path d="M.65.05C1.05.05 1.2.3 1.17.8 1.1 1.4 1.1 2 1.17 2.6 1.2 3.1 1.05 3.35.65 3.35.25 3.35.1 3.1.13 2.6.2 2 .2 1.4.13.8.1.3.25.05.65.05Z" fill="#2fb5a8"/>
  <path d="M.6.2C.3.22.24.5.26.85.34 1.5.34 1.9.28 2.5L.44 2.55.5.6Z" fill="#8ff0dc"/>
  <path d="M.2.75Q.65.92 1.1.75L1.12 1Q.65 1.15.2 1Z" fill="#ff5a2e"/>
  <rect x=".1" y="1.08" width="1.1" height=".42" rx=".18" fill="#3a2a78" transform="rotate(-8 .65 1.3)"/><rect x=".1" y="1.98" width="1.1" height=".42" rx=".18" fill="#3a2a78" transform="rotate(4 .65 2.2)"/>`,
)
const sledge = svg(
  1.3,
  3.1,
  `<path d="M.2 2.95V.7Q.2.1.65.1T1.1.7V2.95" fill="none" stroke="#3a2a78" stroke-width=".16" stroke-linecap="round"/>
  <g stroke="#2fb5a8" stroke-width=".17" stroke-linecap="round"><path d="M.37 1V2.9M.56 1V2.9M.75 1V2.9M.94 1V2.9"/></g><path d="M.37 1V2.9" stroke="#8ff0dc" stroke-width=".06"/>
  <path d="M.25 1.25H1.05M.25 2.6H1.05" stroke="#ff5a2e" stroke-width=".12"/>`,
)
const PICTURE = { ski, board, sledge }
const shade = svg(0.8, 3.1, '<rect x=".13" y=".05" width=".54" height="3" rx=".27" fill="#6d58b4"/>')
const pole = svg(
  0.6,
  1.9,
  '<path d="M.3.12V1.8" stroke="#3a2a78" stroke-width=".13" stroke-linecap="round"/><circle cx=".3" cy=".28" r=".2" fill="#ff5a2e"/>',
)
const puff = svg(
  4.4,
  2.2,
  `<g fill="#c3b2ee"><circle cx=".7" cy="1.35" r=".42"/><circle cx="1.5" cy=".8" r=".5"/><circle cx="2.7" cy=".62" r=".45"/><circle cx="3.65" cy="1.2" r=".4"/></g>
  <g fill="#fff"><circle cx=".62" cy="1.25" r=".3"/><circle cx="1.42" cy=".68" r=".38"/><circle cx="2.65" cy=".5" r=".33"/><circle cx="3.7" cy="1.08" r=".28"/><circle cx="2.05" cy=".25" r=".16"/></g>`,
)
const tick = `<svg viewBox="0 0 42 42" aria-hidden="true"><path d="M3 20C6 18 9 19 11 23L14 29C19 17 27 8 39 2 40 2 41 3 40 4 31 13 22 26 17 38 16 41 12 41 11 38 9 32 6 26 2 22 2 21 2 20 3 20Z"/></svg>`
const CARD_PAINT = ['#ff5a2e', '#1f9e94', '#e5487f', '#e08a12', '#3f74e0', '#8a55d6', '#c23b2e', '#2d8f5a', '#b8479b']

/* ---------- the controls ---------- */
const DOES = { left: 'left', down: 'back', up: 'forward', right: 'right', act: 'crouch', dash: 'grab' } // as they lie on the keys
const key = (to, text, kind = '') =>
  `<i class="key ${kind}" data-to="${to}"><u></u><u class="lit"></u><s><u class="lit"></u><em>${text}</em></s></i>`
function control(by, press, names) {
  const used = new Set(press.map((p) => p.to))
  if (by === 'keys')
    return Object.keys(DOES)
      .filter((to) => used.has(to))
      .map((to) => {
        const text = label(DOES[to])
        return key(to, safe(text), text.length > 2 ? 'bar' : '')
      })
      .join('')
  if (used.has('act')) return key('act', by === 'pad' ? mark('a', names) : BUTTONS.crouch, 'round')
  if (used.has('flick')) return key('flick', mark('b', names), 'round')
  if (used.has('dash')) return key('dash', sign('l3', names), 'round')
  return `<i class="stick"><s>${by === 'pad' ? 'L' : ''}</s></i>`
}
// How far something is held at a moment. A stick takes longer to get there than a key does.
const down = (p, t, soon) => swell(t, p.from, p.from + soon, p.until, p.until + soon)

/* ---------- a card ---------- */
// Everything on a card that moves goes through `move`, which takes the picture at each moment and gives it to the browser as one
// loop. For someone who does not want things to move, it takes a single one.
export function card(lesson, by, names, still, kind = 'ski') {
  const score = SCORES[lesson.score || lesson.id],
    nth = LESSONS.findIndex((l) => l.id === lesson.id),
    press = by === 'pad' ? onPad(lesson.id, score.press) : by === 'touch' ? onGlass(score.press) : score.press,
    all = dance(score, kind !== 'ski'),
    whole = all.at(-1).s,
    o = document.createElement('div'),
    each = (q) => [...o.querySelectorAll(q)],
    loops = []
  o.className = `card ${by}`
  o.innerHTML = `<div class="panel" style="clip-path:${stroke(nth + 1, 0.022, 0.035)}"></div>
    <div class="all"><div class="hand">${control(by, press, names)}</div>
    <div class="snow" style="clip-path:${stroke(nth + 4, 0.05, 0.035)}">
      ${svg(WIDE, whole + TALL, snow(whole), ';top:0').replace('<svg', '<svg class="past"')}
      <div class="behind">${svg(WIDE, whole * 2, tracks(all, kind)).replace('<svg', '<svg class="track"')}</div>
      ${score.puff ? `<i class="puff">${puff}</i>` : ''}
      ${all.some((p) => p.high) ? `<i class="shade ${kind}">${shade}</i>`.repeat(all[0].skis.length) : ''}
      ${`<i class="ski ${kind}">${PICTURE[kind]}</i>`.repeat(all[0].skis.length)}
      ${score.poles && kind === 'ski' ? `<i class="pole">${pole}</i><i class="pole">${pole}</i>` : ''}
    </div>
    <p role="status">${by === 'pad' ? signed(words(lesson, by), names) : words(lesson, by)}</p></div>`
  const move = (e, look) => {
    if (!e) return
    const frame = (p) => {
      const { x = 0, y = 0, turn = 0, size = 1, clear } = look(p, p.t)
      return {
        transform: `translate3d(${f(x)}em,${f(y)}em,0)${turn ? ` rotate(${f(turn)}rad)` : ''}${size === 1 ? '' : ` scale(${f(size)})`}`,
        ...(clear === undefined ? {} : { opacity: f(clear) }),
      }
    }
    if (still) Object.assign(e.style, frame(all[Math.round(score.still * FPS)]))
    else loops.push(e.animate(all.map(frame), { duration: score.time * 1000, iterations: Infinity }))
  }
  move(o.querySelector('.past'), (p) => ({ y: p.s - whole }))
  move(o.querySelector('.track'), (p) => ({ y: p.s - whole }))
  each('.ski:not(.shade)').forEach((e, k) =>
    move(e, (p) => {
      const q = p.skis[k]
      return { x: q.x, y: p.s - q.s - 0.25 * p.high, turn: q.yaw, size: 1 - 0.16 * p.low + 0.36 * p.high }
    }),
  )
  each('.shade').forEach((e, k) =>
    move(e, (p) => ({ x: p.skis[k].x + 1.5 * p.high, y: 1 * p.high, clear: 0.55 * Math.min(1, p.high * 4) })),
  )
  // A pole stands still in the snow while the skis go past it, and then swings forward again.
  each('.pole').forEach((e, k) =>
    move(e, (p, t) => {
      const from = score.poles.findLast((from) => t >= from),
        since = (at) => all[Math.min(all.length - 1, Math.round(at * FPS))].s,
        gone = from === undefined ? 1 : smooth(0.55, 0.95, t - from),
        y = from === undefined ? 0 : since(Math.min(t, from + 0.55)) - since(from)
      return {
        x: (k ? 1 : -1) * 1.25,
        y: mix(y, 0, gone) - 0.5,
        turn: (k ? 1 : -1) * mix(-0.12, 0.2, gone),
        size: 1 + 0.12 * swell(gone, 0, 0.5, 0.5, 1),
      }
    }),
  )
  move(o.querySelector('.puff'), (p, t) => {
    const age = (t - score.puff) / 0.7
    return {
      x: p.x,
      y: p.high ? 0 : -1.15 - 0.5 * smooth(0, 1, age),
      size: mix(0.6, 1.15, smooth(0, 0.8, age)),
      clear: swell(age, 0, 0.15, 0.35, 1),
    }
  })
  for (const e of each('.key')) {
    const mine = press.filter((p) => p.to === e.dataset.to),
      on = (t, soon = 0.05) => Math.max(...mine.map((p) => down(p, t, soon)))
    move(e.querySelector('s'), (p, t) => ({ y: 0.34 * on(t) }))
    for (const lit of e.querySelectorAll('.lit')) move(lit, (p, t) => ({ clear: on(t, 0.07) }))
    // Dabs of paint beat out the rhythm of the taps.
    if (score.dabs && by === 'keys') beat(e, mine)
  }
  const knob = o.querySelector('.stick s')
  move(knob, (p, t) => {
    let x = 0,
      y = 0
    for (const q of press) {
      const far = q.far * down(q, t, 0.1)
      if (q.to === 'left') x -= far
      if (q.to === 'right') x += far
      if (q.to === 'up') y -= far
      if (q.to === 'down') y += far
    }
    const l = Math.max(1, Math.hypot(x, y))
    return { x: (x / l) * 1.45, y: (y / l) * 1.45 }
  })
  if (score.dabs && knob)
    for (const to of ['left', 'right'])
      beat(
        knob.parentNode,
        press.filter((p) => p.to === to),
        to,
      )
  function beat(e, mine, to = '') {
    mine.forEach((q, i) => {
      const dab = document.createElement('b')
      dab.className = `dab ${to} ${['', 'second', 'third'][i]}`
      e.append(dab)
      move(dab, (p, t) => {
        const age = t - q.from
        return {
          size: 0.4 + 0.6 * smooth(0, 0.09, age) + 0.35 * swell(age, 0, 0.09, 0.09, 0.26),
          clear: swell(t, q.from, q.from + 0.05, mine.at(-1).until + 0.45, mine.at(-1).until + 0.7),
        }
      })
    })
  }
  return { o, loops }
}

/* ---------- the teacher ---------- */
// `end` is called once, when the last lesson is over or the player has put them away.
export function teacher(end) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    l = begin(),
    box = document.createElement('div')
  let now = null, // the card that can be seen
    drawn = '',
    over = false
  box.id = 'lesson'
  document.querySelector('#thumbs').after(box)
  const leave = (c, ms = 350) => {
    if (!c) return
    c.o.classList.add('gone')
    setTimeout(() => {
      for (const a of c.loops) a.cancel()
      c.o.remove()
    }, ms)
  }
  function show(by, names, kind) {
    const change = now
    now = card(lessonFor(l.i, kind, by), by, names, still, kind)
    if (change) {
      // Someone who picks up another control sees it at once.
      for (const a of change.loops) a.cancel()
      change.o.remove()
    } else now.o.classList.add('new')
    const off = document.createElement('button')
    off.className = 'off'
    off.ariaLabel = MENU.skipTutorial
    off.innerHTML = `${by === 'pad' ? sign('menu', names) : ''}<svg viewBox="0 0 16 16"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>`
    // Picking up the mouse after a game pad draws the card again, so a click would come too late. The keyboard still clicks.
    off.onpointerdown = off.onclick = close
    now.o.append(off)
    box.append(now.o)
  }
  function cheer() {
    const o = document.createElement('div')
    o.className = 'cheer'
    o.style.color = CARD_PAINT[l.i]
    o.innerHTML = `<div class="sweep"><div style="clip-path:${stroke(l.i + 8, 0.05, 0.05)}"></div></div>${tick}${'<i></i>'.repeat(8)}`
    now.o.append(o)
    now.o.classList.add('done')
  }
  function close() {
    if (over) return
    over = true
    leave(now)
    now = null
    finished()
    setTimeout(() => box.remove(), 600)
    end()
  }
  return {
    get showing() {
      return !!now
    },
    // For the menu and a game pad, whose button does something else while no lesson can be seen. The answer says whether one was.
    dismiss() {
      const any = !!now
      if (any) close()
      return any
    },
    close,
    // Called on every frame. `by` is what the player is using: 'keys', 'touch' or 'pad'.
    step(me, dt, away, by, names) {
      if (over) return
      follow(l, me, dt, away, by)
      const { phase, i } = l
      if (phase === 'over') return close()
      const want =
        phase === 'show'
          ? `${i} ${me.kind} ${by} ${by === 'pad' ? names.kind : by === 'keys' ? stamp() : ''}`
          : phase === 'cheer'
            ? `${i} cheer`
            : ''
      if (want === drawn) return
      if (phase === 'show') show(by, names, me.kind)
      else if (phase === 'cheer') cheer()
      else {
        leave(now)
        now = null
      }
      drawn = want
    },
  }
}
