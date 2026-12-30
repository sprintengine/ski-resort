// The test slope: a hill of its own for trying how skiing feels, at an address with `?area=test`. Nothing in the game leads there, and it only works on your own computer: .assetsignore keeps it off the public site. The panel sets how
// steep the hill is, its shape, its bumps and its snow, and shows what the skis are doing meanwhile. Whatever is chosen is written into the address,
// so that a link brings somebody else to the same hill. slope.js makes the ground and slopemaker.js is its worker. main.js calls this.
import { until } from './clock.js'
import { SNOW } from './conditions.js'
import { FEELS, LIVE, stronger } from './feels.js'
import { leads } from './ski.js'
import { apart, BEGIN, BUMPS, degrees, levels, LIMITS, RUNS, SHAPES, START as TOP, SURFACES, surfaceAt, tidy } from './slope.js'
import { fill } from './text.js'
import { open } from './world.js'
const { abs, max, min, round } = Math

// What it says is here and not in text.js, because none of it goes on the public site.
export const TEST = {
  title: 'Test slope',
  hint: 'Press <b>T</b> to change the slope and the snow, and R to start again from the top. The keys 1 to {n}, or L1 on a controller, change how the skis turn. Hold L1 to start again.',
  change: 'Change',
  close: 'Close',
  again: 'Restart',
  menu: 'Change the test slope',
  // What stands in the panel while you ski.
  now: { turned: 'Last turn, 45°', surface: 'Snow', slope: 'Slope here', speed: 'Speed', top: 'Top speed', time: 'Time', edge: 'On edge', skid: 'Sliding sideways', sink: 'Depth in snow' },
  onIce: 'On ice',
  inSlush: 'In slush',
  beside: 'Beside the slope',
  air: 'In the air',

  feel: 'Controls',
  style: 'Style',
  turning: 'Sharpness of turns',
  live: 'This is how the live game skis.',
  before: 'This is how the game was before, so it cannot be made sharper here.',
  imitation: 'Our imitation, from what people write about it. Nobody has measured the real game.',

  hill: 'Slope',
  slope: 'Steepness',
  grades: ['(green)', '(blue)', '(red)', '(black)'],
  shape: 'Shape',
  shapes: { even: 'Even', steeper: 'Gets steeper', steps: 'Four steps', waves: 'Steep and flat' },
  bumps: 'Bumps',
  bumpsOf: { none: 'None', moguls: 'Moguls', rollers: 'Rollers', jumps: 'Jumps', pipe: 'Half-pipe' },
  size: 'Bump height',
  tilt: 'Sideways tilt',
  left: '{n}° to the left',
  right: '{n}° to the right',
  none: 'None',

  snow: 'Snow',
  surface: 'Surface',
  surfaces: { groomed: 'Groomed', deep: 'Deep snow', slush: 'Slush', ice: 'Ice', all: 'All side by side' },
  rock: 'Some of this is too steep for deep snow, so bare rock shows through, as it does on the mountains.',
  day: 'Conditions',
  days: { good: 'Good', groomed: 'Freshly groomed', skied: 'Skied out', fresh: 'Fresh snow', soft: 'Slush', icy: 'Icy', own: 'Custom' },
  kinds: { fresh: 'New snow', hard: 'Frozen', soft: 'Melted', skied: 'Skied by others' },

  run: 'Run',
  speed: 'Starting speed',
  hour: 'Time of day',
  smooth: 'Clear all tracks',
  copy: 'Copy link to this setup',
  copied: 'Link copied',
  notCopied: 'Copy the address of this page instead',
  building: 'Building the slope…',
  failed: 'The slope could not be built. Reload the page.',
}

const el = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
const STYLE = `
#bed{position:fixed;left:var(--l);top:var(--t);z-index:2;width:290px;max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;border-radius:16px;background:var(--hud);font-size:14px;line-height:1.3;pointer-events:none}
#bed :is(button,select,input,.set){pointer-events:auto}#bed h2{margin:0;font:400 21px/1.1 var(--show)}
#bed p.feel{margin:5px 0 0;color:var(--gold);font-weight:600;font-size:15px;opacity:1}#bed .now{padding:13px 16px 12px}#bed .now dl{display:grid;grid-template-columns:1fr auto;gap:3px 12px;margin:9px 0 11px;font-variant-numeric:tabular-nums}#bed dt{opacity:.75}#bed dd{margin:0;text-align:right;font-weight:600}
#bed .go{display:flex;gap:8px}#bed button{position:relative;border-radius:10px;padding:8px 11px;min-height:38px;font-size:13.5px}#bed .go button{flex:1}#bed kbd{font:inherit;opacity:.65;margin-left:5px}.coarse #bed kbd{display:none}
#bed .set{overflow-y:auto;overscroll-behavior:contain;padding:2px 16px 15px;border-top:1px solid var(--line);scrollbar-color:#5a56a0 #0000}#bed.shut .set{display:none}#bed:not(.shut){background:#12103af2}
#bed h3{margin:15px 0 0;font-size:14px;color:var(--gold);font-weight:600}#bed label{display:grid;grid-template-columns:1fr auto;gap:3px 10px;align-items:center;margin-top:10px}#bed output{font-weight:600;font-variant-numeric:tabular-nums}
#bed input{grid-column:1/-1;width:100%;margin:0;min-height:22px;accent-color:var(--red)}#bed select{font:inherit;font-weight:600;color:var(--cream);background:#2b2866;border:0;border-radius:9px;padding:8px 9px;max-width:165px;min-height:36px}
#bed .style select{max-width:212px}#bed p{margin:9px 0 0;font-size:13px;opacity:.85}#bed p:empty{display:none}#bed .more{display:grid;gap:8px;margin-top:16px}
.touch #bed.shut{width:206px;font-size:13px}.touch #bed h2{display:none}.touch #bed .now{padding:9px 11px}.touch #bed.shut dl{margin:0 2px 8px;gap:1px 10px}
.touch #bed.shut :is(dt,dd):nth-of-type(n+5),.touch #bed:not(.shut) dl,.touch #speed{display:none}.touch #score{left:calc(var(--l) + 216px)!important;top:var(--t)!important}
body:has(#menu) #bed,body:has(#start:not([hidden])) #bed,.photo #bed{visibility:hidden}`

const KINDS = [...new Set(Object.values(SNOW).flatMap(Object.keys))], // fresh, hard and so on, whatever conditions.js has
  same = (a, b) => KINDS.every((k) => abs((a[k] || 0) - (b[k] || 0)) < 0.005),
  // The good snow of the game leaves it to the hour how much a run has been skied. Here the hour does nothing to the snow, so it is a groomed run.
  DAYS = Object.keys(SNOW).filter((name, i, all) => !all.slice(i + 1).some((other) => same(SNOW[name], SNOW[other]))),
  FASTEST = 100, // km/h to begin with
  HOURS = [8, 20.9],
  STYLES = Object.keys(FEELS),
  SHARPER = [50, 180], // percent
  AGAIN = 0.6 // for how many seconds L1 is held to go back to the top
// What an address asks for, besides what slope.js knows. The snow is in percent there.
function read(asked) {
  const number = (k, a, b, or) => {
    const v = parseFloat(asked.get(k))
    return Number.isFinite(v) ? max(a, min(b, v)) : or
  }
  return {
    set: tidy(Object.fromEntries(asked)),
    snow: Object.fromEntries(KINDS.map((k) => [k, number(k, 0, 100, 0) / 100])),
    speed: number('speed', 0, FASTEST, 0),
    feel: STYLES.includes(asked.get('feel')) ? asked.get('feel') : LIVE,
    sharp: number('sharp', ...SHARPER, 100),
    hour: number('hour', ...HOURS, 9.5),
  }
}
function write({ set, snow, speed, hour, feel, sharp }) {
  const url = new URL(location),
    put = (k, v, plain) => (v === plain ? url.searchParams.delete(k) : url.searchParams.set(k, v))
  for (const k in BEGIN) put(k, set[k], BEGIN[k])
  for (const k of KINDS) put(k, round(snow[k] * 100), 0)
  put('speed', speed, 0)
  put('feel', feel, LIVE)
  put('sharp', sharp, 100)
  put('hour', hour, 9.5)
  history.replaceState(history.state, '', url)
}

// Makes the first hill. The answer has the `world` as world.js gives it, with the pictures for the painter.
export async function testbed() {
  const now = read(new URLSearchParams(location.search)),
    worker = new Worker(new URL('./slopemaker.js?area=test', import.meta.url), { type: 'module' }),
    waits = new Map()
  let id = 0,
    failed = null
  worker.onmessage = ({ data }) => {
    waits.get(data.id)?.yes(data)
    waits.delete(data.id)
  }
  worker.onerror = (e) => {
    failed = new Error(e.message || 'the worker did not start')
    for (const w of waits.values()) w.no(failed)
  }
  const ask = (all) => // `all` is with the pictures that are the same for every hill
    new Promise((yes, no) => {
      if (failed) return no(failed)
      waits.set(++id, { yes, no })
      worker.postMessage({ set: now.set, id, all })
    })
  const first = await ask(true),
    { H, M, I, NX, NZ } = first,
    world = open({ ...first, runs: RUNS }),
    api = {
      world,
      ...{ pictures: { ...first.pictures, lane: first.lane }, trodden: first.trodden, drawn: first.drawn, start: TOP },
      open: false,
      // The snow of today, and from which number on there is ice in it.
      get snow() {
        return now.snow
      },
      levels: (snow) => levels(now.set, snow),
      // Whether the stick points where to go.
      get points() {
        return !!FEELS[now.feel].points
      },
      hint: fill(TEST.hint, { n: STYLES.length }),
      menu: TEST.menu,
      // The clock stands still at the hour that was chosen.
      get sec() {
        return until(0, now.hour)
      },
      get speed() {
        return now.speed / 3.6
      },
      // Another hill in the place of the old one. The world keeps its lists of numbers, because many hold on to them.
      async remake(all) {
        const next = await ask(all)
        for (const [old, k] of [[H, 'H'], [M, 'M'], [I, 'I'], [NX, 'NX'], [NZ, 'NZ']]) old.set(next[k])
        rock = next.rock
        return next
      },
    }
  let rock = first.rock
  apart(world)

  // `me` is the skier. `rebuild()` paints another hill and brings them to its top, `again()` only brings them there, `smooth()` takes all tracks
  // away, `hour()` says that the clock has been put to another one, and `opened(on)` that the panel wants the pointer or gives it back.
  api.panel = ({ me, rebuild, again, smooth, hour, opened, height }) => {
    let top = 0,
      since = 0,
      shown = 0,
      busy = false,
      stale = false,
      turning = null, // the turn that is going on: which way, where from and for how long
      held = 0, // for how long L1 has been down
      went = false // and whether that has already taken them to the top
    const numbers = Object.fromEntries(Object.keys(TEST.now).map((k) => [k, el('dd')])),
      note = el('p'),
      feeling = el('p', { className: 'feel' }),
      about = el('p'),
      // The way to turn that is on now. It goes with the skier, wherever they are put.
      wear = () => {
        const { name, says, from, ride } = FEELS[now.feel]
        me.feel = stronger(ride, now.sharp / 100)
        feeling.textContent = `${STYLES.indexOf(now.feel) + 1}. ${name}`
        about.textContent = [says, now.feel === LIVE && TEST.live, from && TEST.imitation, !ride && TEST.before].filter(Boolean).join(' ')
        sharp.hidden = !ride
        styles.show(now.feel)
        numbers.turned.textContent = '–'
        turning = null
      },
      choose = (feel) => {
        now.feel = feel
        wear()
        write(now)
      },
      name = (key) => el('kbd', { textContent: key }),
      button = (text, does, key) => {
        const b = el('button', { type: 'button' }, text, ...(key ? [name(key)] : []))
        b.onclick = () => {
          b.blur()
          does(b)
        }
        return b
      },
      body = el('div', { className: 'set scrolls' }),
      box = el('div', { id: 'bed', className: 'shut' })
    const anew = async () => {
      write(now)
      stale = true
      if (busy) return
      busy = true
      try {
        while (stale) {
          stale = false
          note.textContent = TEST.building
          await rebuild()
        }
        note.textContent = rock > 0.02 ? TEST.rock : ''
        begin()
      } catch (e) {
        console.error(e)
        note.textContent = TEST.failed
      } finally {
        busy = false
      }
    }
    const begin = () => (top = since = 0),
      slider = (label, [a, b], step, value, say, does, live) => {
        const said = el('output', { textContent: say(value) }),
          input = el('input', { type: 'range', min: a, max: b, step, value })
        input.oninput = () => {
          said.textContent = say(+input.value)
          live && does(+input.value)
        }
        if (!live) input.onchange = () => does(+input.value)
        const row = el('label', {}, label, said, input)
        row.show = (v) => {
          input.value = v
          said.textContent = say(v)
        }
        return row
      },
      choice = (label, names, list, value, does) => {
        const s = el('select', {}, ...list.map((v) => el('option', { value: v, textContent: names[v] || v })))
        s.value = value
        s.onchange = () => does(s.value)
        const row = el('label', {}, label, s)
        row.show = (v) => (s.value = v)
        return row
      }
    const { set } = now,
      hill = (k) => (v) => {
        set[k] = v
        size.hidden = set.bumps === 'none'
        anew()
      },
      whole = (unit) => (v) => `${round(v)}${unit}`,
      grade = (v) => `${v}° ${TEST.grades[v < 14 ? 0 : v < 22 ? 1 : v < 31 ? 2 : 3]}`,
      size = slider(TEST.size, LIMITS.size, 0.1, set.size, (v) => `${round(v * 100)}%`, hill('size')),
      // Which of the named days this is, or none of them.
      day = () => DAYS.find((d) => same(SNOW[d], now.snow)) || 'own',
      days = choice(TEST.day, TEST.days, [...DAYS, 'own'], day(), (d) => {
        if (d === 'own') return
        for (const k of KINDS) {
          now.snow[k] = SNOW[d][k] || 0
          kinds[k].show(now.snow[k] * 100)
        }
        write(now)
      }),
      kinds = Object.fromEntries(
        KINDS.map((k) => [
          k,
          slider(TEST.kinds[k] || k, [0, 100], 5, now.snow[k] * 100, whole('%'), (v) => {
            now.snow[k] = v / 100
            days.show(day())
            write(now)
          }, true),
        ]),
      ),
      face = (h) => `${Math.floor(h)}:${String(Math.floor(((h % 1) * 60) / 5 + 0.01) * 5).padStart(2, '0')}`
    const styles = choice(TEST.style, Object.fromEntries(STYLES.map((s, i) => [s, `${i + 1}. ${FEELS[s].name}`])), STYLES, now.feel, choose),
      sharp = slider(TEST.turning, SHARPER, 10, now.sharp, whole('%'), (v) => {
        now.sharp = v
        wear()
        write(now)
      }, true)
    styles.className = 'style'
    wear()
    size.hidden = set.bumps === 'none'
    note.textContent = rock > 0.02 ? TEST.rock : ''
    const toggle = (on = !api.open) => {
        if (api.open === on) return
        api.open = on
        if (!on) document.activeElement?.blur()
        box.classList.toggle('shut', !on)
        change.firstChild.textContent = on ? TEST.close : TEST.change
        opened(on)
      },
      restart = () => {
        toggle(false)
        again()
        begin()
      },
      change = button(TEST.change, () => toggle(), 'T')
    body.append(
      el('h3', { textContent: TEST.feel }),
      styles,
      about,
      sharp,
      el('h3', { textContent: TEST.hill }),
      slider(TEST.slope, LIMITS.slope, 1, set.slope, grade, hill('slope')),
      choice(TEST.shape, TEST.shapes, SHAPES, set.shape, hill('shape')),
      choice(TEST.bumps, TEST.bumpsOf, BUMPS, set.bumps, hill('bumps')),
      size,
      slider(TEST.tilt, LIMITS.tilt, 1, set.tilt, (v) => (v ? fill(v > 0 ? TEST.right : TEST.left, { n: abs(v) }) : TEST.none), hill('tilt')),
      el('h3', { textContent: TEST.snow }),
      choice(TEST.surface, TEST.surfaces, [...SURFACES, 'all'], set.surface, hill('surface')),
      note,
      days,
      ...Object.values(kinds),
      el('h3', { textContent: TEST.run }),
      slider(TEST.speed, [0, FASTEST], 5, now.speed, whole(' km/h'), (v) => {
        now.speed = v
        write(now)
      }, true),
      slider(TEST.hour, HOURS, 0.1, now.hour, face, (v) => {
        now.hour = v
        write(now)
        hour()
      }),
      el(
        'div',
        { className: 'more' },
        button(TEST.smooth, smooth),
        button(TEST.copy, async (b) => {
          write(now)
          const done = await navigator.clipboard?.writeText(location.href).then(() => true, () => false)
          b.textContent = done ? TEST.copied : TEST.notCopied
          setTimeout(() => (b.textContent = TEST.copy), 2500)
        }),
      ),
    )
    box.append(
      el(
        'div',
        { className: 'now' },
        el('h2', { textContent: TEST.title }),
        feeling,
        el('dl', {}, ...Object.entries(numbers).flatMap(([k, dd]) => [el('dt', { textContent: TEST.now[k] }), dd])),
        el('div', { className: 'go' }, change, button(TEST.again, restart, 'R')),
      ),
      body,
    )
    // What is pressed on it is not for the skier. The keys go on to `key`.
    for (const k of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'click']) box.addEventListener(k, (e) => e.stopPropagation(), { passive: true })
    document.head.append(el('style', { textContent: STYLE }))
    document.body.append(box)
    api.toggle = toggle
    api.begin = begin
    // main.js leaves the keys to whatever slider has just been moved, but these three do nothing to one.
    box.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' && ['KeyT', 'KeyR', 'Escape'].includes(e.code)) api.key(e.code, e.repeat)
    })
    // The answer is whether the key was for here. While the panel is open all of them are, because the skier waits.
    api.key = (code, repeat) => {
      if (code === 'KeyT' || (api.open && code === 'Escape')) repeat || toggle()
      else if (code === 'KeyR') repeat || restart()
      else if (/^Digit[1-9]$/.test(code) && STYLES[code.at(-1) - 1]) repeat || choose(STYLES[code.at(-1) - 1])
      else return api.open
      return true
    }
    // L1 does nothing else on the snow. A touch of it is the next style, and holding it goes back to the top.
    const bumper = (dt) => {
      const on = document.hasFocus() && [...(navigator.getGamepads?.() || [])].some((p) => p?.mapping === 'standard' && p.buttons[4]?.pressed)
      if (!on) {
        if (held && !went) choose(STYLES[(STYLES.indexOf(now.feel) + 1) % STYLES.length])
        held = 0
        went = false
      } else if (held || !me.air) {
        held += dt
        if (held > AGAIN && !went) {
          went = true
          restart()
        }
      }
    }
    // How long it takes from when a side is asked for until they go 45 degrees further to that side.
    const timed = (dt) => {
      const side = me.since.side ? me.last : 0,
        speed = Math.hypot(me.v.x, me.v.z),
        goes = speed > 1 ? Math.atan2(me.v.x, me.v.z) : leads(me)
      if (side !== (turning?.side || 0)) turning = side ? { side, last: goes, round: 0, time: 0 } : null
      if (!turning || turning.done) return
      turning.round += Math.atan2(Math.sin(goes - turning.last), Math.cos(goes - turning.last)) * side
      turning.last = goes
      turning.time += dt
      if (turning.round < Math.PI / 4) return
      turning.done = true
      numbers.turned.textContent = `${turning.time.toFixed(1)} s`
    }
    // For every picture. The numbers change a few times a second, or nobody could read them.
    api.step = (dt, down) => {
      if (!api.open) bumper(dt)
      if (!down && !me.air) timed(dt)
      const v = me.v.length() * 3.6
      if (!api.open && !down) {
        if (v > 2) since += dt
        top = max(top, v)
      }
      if ((shown -= dt) > 0) return
      shown = 0.12
      const surface = surfaceAt(set, me.p.x),
        text = {
          surface: me.ice > 0.5 ? TEST.onIce : me.slush > 0.5 ? TEST.inSlush : TEST.surfaces[surface] || TEST.beside,
          slope: `${round(degrees(height, me.p.x, me.p.z))}°`,
          speed: `${round(v)} km/h`,
          top: `${round(top)} km/h`,
          time: `${since.toFixed(1)} s`,
          edge: me.air ? TEST.air : `${round(abs(me.edge) * 100)}%`,
          skid: me.air ? TEST.air : `${round(me.side * 3.6)} km/h`,
          sink: me.air ? TEST.air : `${round(max(0, me.sink) * 100)} cm`,
        }
      for (const k in text) if (numbers[k].textContent !== text[k]) numbers[k].textContent = text[k]
    }
  }
  return api
}
