// The screen where you choose who you are on the mountain: what you ride and the colour of everything that you wear, with yourself in
// front of a mirror beside it. It works before a place has been chosen, so it must not know paint.js.
import { KIND_NAMES, KINDS, PALETTE, PRESETS, save, SLOTS, surprise, TONES } from './loadout.js'
import { mirror } from './mirror.js'
import { pad } from './pads.js'
import { SKIS } from './skis.js'
import { CHARACTER, fill } from './text.js'

const make = (tag, props = {}, ...inside) => {
  const o = document.createElement(tag)
  for (const [k, v] of Object.entries(props))
    if (k in o) o[k] = v
    else o.setAttribute(k, v)
  o.append(...inside)
  return o
}
const colour = (i) => `#${PALETTE[i][0]}`
const colourName = (i) => CHARACTER.colours[PALETTE[i][1]]
// What each thing is called for somebody who rides `kind`.
export const nameOf = (slot, kind) => (slot === 'gear' ? CHARACTER.gear[kind] : CHARACTER.parts[slot])
// What the mirror looks at while something is being chosen, by the names of its views.
const LOOKS_AT = { helmet: 'head', goggles: 'head', coat: 'coat', trousers: 'legs', boots: 'feet', gear: 'gear', gloves: 'hands', bag: 'back' }

// What a pair of skis is like, as [name, how it is written, how much of it there is from 0 to 1]. The numbers are the ones that it is skied with.
export const traits = ({ width, float, ride: { arc = 13, ice = 1 } }) => [
  [CHARACTER.width, `${width} mm`, (width - 50) / 70],
  [CHARACTER.radius, `${arc} m`, arc / 22],
  [CHARACTER.ice, '', ice / 1.8],
  [CHARACTER.float, '', (float - 0.5) / 0.9],
]

/* ---------- small pictures ---------- */
// Each thing in the colour that it has now. A light rim keeps the dark colours apart from the button behind them.
const svg = (inside, box = '0 0 32 32') =>
  `<svg viewBox="${box}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`
const GEARS = [
  '<path d="M9 28 22 6q2-3 3-1M14 29 27 9q2-3 3-1"/>',
  '<path class="wide" d="M6 26 26 6"/>',
  '<path d="M3 24h20q7 0 7-7M4 14h20M8 14v10M20 14v10M4 11h20"/>',
]
const PICTURES = {
  coat: '<path d="M11 5h10l7 5-2 9-4-1v10H10V18l-4 1-2-9zM16 6v21"/>',
  trousers: '<path d="M10 4h12l3 24h-7l-2-14-2 14H7z"/>',
  helmet: '<path d="M4 20C4 1 28 1 28 20v3h-6l-2-4H12l-2 4H4z"/>',
  goggles: '<path d="M4 11h24v7q0 4-5 4-4 0-7-4-3 4-7 4-5 0-5-4z"/>',
  bag: '<path d="M8 12q0-7 8-7t8 7v16H8zM12 5q0-3 4-3t4 3M11 18h10v6H11z"/>',
  boots: '<path d="M10 4h10v13l8 4v6H9zM10 10h10M9 23h19"/>',
  gloves: '<path d="M10 28V18L5 13q1-4 5-1V6q6-6 12 0v13l-2 9zM10 23h11"/>',
}
const picture = (slot, look) => {
  const c = colour(look.colours[SLOTS.indexOf(slot)])
  return slot === 'gear'
    ? svg(`<g class="rim">${GEARS[look.kind]}</g><g stroke="${c}" class="line">${GEARS[look.kind]}</g>`)
    : svg(`<g fill="${c}" class="solid">${PICTURES[slot]}</g>`)
}
// Somebody who wears all of it, for the looks to begin with.
const whole = ({ colours: [coat, trousers, helmet, goggles, bag, gear] }) =>
  svg(
    `<path d="M12 57h24" stroke="${colour(gear)}" stroke-width="4"/>
<path d="M19 38 17 53M29 38l2 15" stroke="${colour(trousers)}" stroke-width="8"/>
<path d="M12 22h7v15h-7z" fill="${colour(bag)}" stroke="${colour(bag)}" stroke-width="3"/>
<path d="M20 23h9l3 15H17z" fill="${colour(coat)}" stroke="${colour(coat)}" stroke-width="6"/>
<path d="M29 25 37 34" stroke="${colour(coat)}" stroke-width="6"/>
<circle cx="25" cy="11" r="8" fill="${colour(helmet)}"/><path d="M27 12h5" stroke="${colour(goggles)}" stroke-width="5"/>`,
    '4 0 40 62',
  )

// Which of the places `all`, each as [x, y], lies nearest to one side of `from`, or -1. `dx` and `dy` point to that side. To the left and the
// right it stays in its row as long as there is something in it.
export function beside(from, all, dx, dy) {
  let best = -1,
    near = Infinity
  all.forEach(([x, y], i) => {
    const on = (x - from[0]) * dx + (y - from[1]) * dy,
      off = Math.abs((x - from[0]) * dy) + Math.abs((y - from[1]) * dx),
      far = on + off * 0.4 + (dx && off > 24 ? 1e4 : 0)
    if (on > 6 && far < near) [best, near] = [i, far]
  })
  return best
}

/* ---------- the screen ---------- */
// Lies over everything until `done(look)` is called with what was chosen. `look` is what is worn now.
// `gifts` are the things that somebody has been given, of which there is only a `hat` so far.
export function wardrobe(look, done, gifts = {}) {
  look = { ...look, colours: [...look.colours] }
  let tab = 'look', // or one of the slots
    open = true,
    spin = 0, // how fast somebody turns the picture with a stick
    dip = 0, // they bend their knees when they have put on something else
    touched = -1e9
  const from = document.activeElement,
    canvas = make('canvas', { 'aria-hidden': 'true' }),
    room = make('div', { className: 'mirror' }, canvas),
    button = (className, press, props = {}) => make('button', { type: 'button', className, onclick: press, ...props }),
    kinds = KINDS.map((_, kind) => button('kind', () => put({ kind }), { textContent: KIND_NAMES[kind] })),
    finish = button('done', close, { textContent: CHARACTER.done }),
    tabs = ['look', ...SLOTS].map((slot) => button('tab', () => show(slot))),
    title = make('b'),
    detail = make('span'),
    caption = make('p', {}, title, detail),
    bag = button('option', () => put({ bag: !look.bag })),
    foot = button('option', () => put({ goofy: !look.goofy })),
    hat = button('option', () => put({ hat: !look.hat })),
    pairs = SKIS.map(({ name }, skis) => button('pair', () => put({ skis }), { textContent: name })),
    like = make('dl', { className: 'traits' }),
    says = make('p'),
    rackful = make('div', { className: 'skis' }, make('div', { className: 'pairs', role: 'group', 'aria-label': CHARACTER.skis }, ...pairs), says, like),
    skins = TONES.map((hex, skin) => {
      const b = button('dab', () => put({ skin }), { 'aria-label': fill(CHARACTER.skinN, { n: skin + 1 }) })
      b.style.setProperty('--dab', `#${hex}`)
      b.dataset.dark = skin > 1
      return b
    }),
    skin = make('div', { className: 'skins', role: 'group', 'aria-label': CHARACTER.skin }, ...skins),
    dabs = PALETTE.map(([hex], i) => {
      const b = button('dab', () => paint(i))
      b.style.setProperty('--dab', `#${hex}`)
      b.dataset.dark = parseInt(hex.slice(0, 2), 16) + parseInt(hex.slice(2, 4), 16) * 2 < 330
      b.onpointerenter = b.onfocus = () => say(colourName(i))
      b.onpointerleave = b.onblur = () => say()
      return b
    }),
    presets = PRESETS.map((p, i) => {
      const b = button('preset', () => put({ colours: [...p.colours] }), { 'aria-label': fill(CHARACTER.lookN, { n: i + 1 }) })
      b.innerHTML = whole(p)
      return b
    }),
    palette = make('div', { className: 'palette', role: 'group' }, ...dabs),
    looks = make('div', { className: 'looks', role: 'group', 'aria-label': CHARACTER.looks }, ...presets),
    chance = button('chance', () => put({ colours: surprise(look.colours) }), { textContent: CHARACTER.random }),
    el = make(
      'div',
      { id: 'wardrobe', role: 'dialog', 'aria-modal': 'true', 'aria-label': CHARACTER.title },
      make('div', { className: 'stage' }, room, chance),
      make(
        'div',
        { className: 'rack' },
        make('header', {}, make('div', { className: 'kinds', role: 'group', 'aria-label': CHARACTER.which }, ...kinds), finish),
        make('div', { className: 'tabs', role: 'group', 'aria-label': CHARACTER.wear }, ...tabs),
        make('div', { className: 'about' }, caption, bag, foot, hat, skin),
        rackful,
        palette,
        looks,
      ),
    ),
    behind = [...document.body.children].filter((o) => !o.inert && !/^(SCRIPT|CANVAS)$/.test(o.tagName))
  for (const o of behind) o.inert = true
  document.body.append(el)
  const glass = mirror(canvas)

  // The name of a colour that is being pointed at, or of the one that is worn.
  function say(name) {
    detail.textContent = tab === 'look' ? CHARACTER.looksNote : name || colourName(look.colours[SLOTS.indexOf(tab)])
  }
  function draw() {
    const { kind } = look
    kinds.forEach((b, i) => b.setAttribute('aria-pressed', i === kind))
    tabs.forEach((b, i) => {
      const slot = i ? SLOTS[i - 1] : 'look'
      b.innerHTML = i ? picture(slot, look) : whole(look)
      b.append(make('span', { textContent: i ? nameOf(slot, kind) : CHARACTER.look }))
      b.setAttribute('aria-pressed', slot === tab)
      if (i) b.setAttribute('aria-label', `${nameOf(slot, kind)}, ${colourName(look.colours[i - 1])}`)
    })
    palette.hidden = tab === 'look'
    looks.hidden = skin.hidden = tab !== 'look'
    skins.forEach((b, i) => b.setAttribute('aria-pressed', i === look.skin))
    title.textContent = tab === 'look' ? CHARACTER.looks : nameOf(tab, kind)
    say()
    if (tab !== 'look') {
      const worn = look.colours[SLOTS.indexOf(tab)]
      palette.setAttribute('aria-label', nameOf(tab, kind))
      dabs.forEach((b, i) => {
        b.setAttribute('aria-pressed', i === worn)
        b.setAttribute('aria-label', `${nameOf(tab, kind)}, ${colourName(i)}`)
      })
    } else presets.forEach((b, i) => b.setAttribute('aria-pressed', String(PRESETS[i].colours) === String(look.colours)))
    bag.hidden = tab !== 'bag'
    bag.textContent = look.bag ? CHARACTER.bagOff : CHARACTER.bagOn
    foot.hidden = tab !== 'gear' || kind !== 1
    foot.textContent = look.goofy ? CHARACTER.right : CHARACTER.left
    rackful.hidden = tab !== 'gear' || kind !== 0
    pairs.forEach((b, i) => b.setAttribute('aria-pressed', i === look.skis))
    says.textContent = SKIS[look.skis].says
    like.replaceChildren(
      ...traits(SKIS[look.skis]).map(([name, value, much]) => {
        const bar = make('i')
        bar.style.setProperty('--much', much)
        return make('div', {}, make('dt', { textContent: name }), make('dd', value ? {} : { 'aria-label': fill(CHARACTER.outOf, { n: Math.round(much * 10) }) }, value, bar))
      }),
    )
    hat.hidden = tab !== 'helmet' || !gifts.hat
    hat.textContent = look.hat ? CHARACTER.helmet : CHARACTER.hat
    glass.wear(look)
  }
  function put(change) {
    look = { ...look, ...change }
    dip = 1
    draw()
  }
  function paint(i) {
    const colours = [...look.colours]
    colours[SLOTS.indexOf(tab)] = i
    put({ colours, ...(tab === 'bag' && { bag: true }) })
  }
  function show(slot) {
    tab = slot
    glass.see(LOOKS_AT[slot] || 'all')
    touched = -1e9
    draw()
  }

  /* ---------- the mirror ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    size = () => {
      const { width, height } = room.getBoundingClientRect()
      glass.size(Math.max(1, width), Math.max(1, height), Math.min(2, devicePixelRatio))
    }
  let last = performance.now(),
    clock = 0
  function frame(now) {
    if (!open) return
    requestAnimationFrame(frame)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (!calm) clock += dt
    if (spin) turn(spin * 3 * dt)
    // Nobody has to turn them to see how they look from behind.
    else if (!calm && tab === 'look' && now - touched > 2500) glass.turn(0.35 * dt)
    dip *= Math.exp(-7 * dt)
    glass.draw(clock, calm ? 1 : 1 - Math.exp(-9 * dt), calm ? 0 : Math.sin(dip * Math.PI) * 0.35)
  }
  const turn = (by) => {
    touched = performance.now()
    glass.turn(by)
  }
  let drag = null
  room.onpointerdown = (e) => {
    drag = { id: e.pointerId, x: e.clientX }
    room.setPointerCapture(e.pointerId)
  }
  room.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return
    turn((e.clientX - drag.x) * 0.011)
    drag.x = e.clientX
  }
  room.onpointerup = room.onpointercancel = () => (drag = null)

  /* ---------- keys and pads ---------- */
  const stops = () => [...el.querySelectorAll('button')].filter((b) => b.offsetParent),
    middle = (b) => {
      const { x, y, width, height } = b.getBoundingClientRect()
      return [x + width / 2, y + height / 2]
    },
    next = (dx, dy) => {
      const all = stops(),
        at = all.find((b) => b === document.activeElement)
      return at ? all[beside(middle(at), all.map(middle), dx, dy)] : tabs[0]
    },
    go = (b) => {
      b?.focus({ preventScroll: true, focusVisible: true })
      b?.scrollIntoView({ block: 'nearest' })
    }
  for (const b of el.querySelectorAll('button')) b.adjust = (by) => go(next(by, 0))
  // A pad goes up and down a list, and this one is only as long as it has to be: what is above, where you are, and what is below.
  const nowhere = { focus() {} }
  const sheet = {
    stops: () => (el.contains(document.activeElement) ? [next(0, -1) || nowhere, document.activeElement, next(0, 1) || nowhere] : [tabs[0]]),
    back: close,
    close,
    turn: (by) => turn(by * 0.8),
    look: (x) => (spin = x),
  }
  const under = pad.sheet,
    shut = pad.screen ? pad.screen(sheet) : ((pad.sheet = sheet), () => (pad.sheet = under))
  function onKey(e) {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code !== 'Escape' && !way) return
    e.preventDefault()
    e.stopPropagation()
    if (way) go(next(...way))
    else if (!e.repeat) close()
  }
  // A finger does not move the ring that keys and pads leave round a button, so it would stay where they, or nobody, had put it.
  el.addEventListener('pointerup', (e) => e.target.closest('button')?.focus({ preventScroll: true, focusVisible: false }))
  addEventListener('keydown', onKey, true)
  addEventListener('resize', size)

  function close() {
    if (!open) return
    open = false
    removeEventListener('keydown', onKey, true)
    removeEventListener('resize', size)
    shut()
    for (const o of behind) o.inert = false
    el.inert = true
    el.style.opacity = 0
    setTimeout(() => {
      el.remove()
      glass.free()
    }, 200)
    if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true })
    save(look)
    done?.(look)
  }
  draw()
  size()
  requestAnimationFrame(frame)
  el.offsetWidth // so that it fades in
  el.style.opacity = 1
  tabs[0].focus({ preventScroll: true })
  return { close, el }
}
