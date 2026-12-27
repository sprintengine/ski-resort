// A bench for trying what the light and the paint can do, on whatever machine it is opened. An address with `?area=home&sandbox` has it. Every
// part can be switched on and off while you ski, the hour can be set, and the machine can be asked how long each part takes it.
import { LIGHTS, QUALITY } from './quality.js'

const el = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}
// Where each part shows best: a place, the way to look, and the hour.
const VIEWS = {
  home: [
    ['Sun through the firs', 0, 0, -0.75, 16.6],
    ['Down the run at noon', 0, 0, 1.2, 14.2],
    ['Evening from the top', 60, -120, -0.72, 16.7],
    ['First light', -28, 700, 2.6, 8.6],
  ],
  wengen: [
    ['Mürren, afternoon', -5820, 1611, 2.2, 15.6],
    ['Wengen, morning', -3400, -3692, -2.62, 9.6],
    ['Behind the Lauberhorn', -1419, -2036, -0.8, 16.2],
    ['Männlichen, evening', -1894, -4507, 2.4, 16.7],
  ],
}
const PARTS = [
  ['relief', 'Thick paint', 'Every stroke has ridges that catch the sun, and a shadow on the paint below it.'],
  ['rays', 'Beams of light', 'Haze between the mountains, which the sun shines through.'],
  ['cast', 'Sharp shadows', 'Trees and houses throw shadows that have their shape.'],
]
const STYLE = `
#bench{position:fixed;left:var(--l);top:var(--t);width:300px;max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);overflow-y:auto;padding:16px 18px;border-radius:16px;background:#33265aee;color:#fff;font-size:15px;line-height:1.35;z-index:30;box-sizing:border-box}
#bench.shut>:not(header){display:none}#bench.shut{width:auto}
#bench header{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:18px;font-weight:700}
#bench button,#bench select{font:inherit;font-weight:600;color:#fff;background:#5a4691;border:0;border-radius:10px;padding:9px 12px;min-height:40px;cursor:pointer}
#bench button:disabled{opacity:.5}#bench .wide{width:100%;margin-top:10px}#bench .hold{background:#f0734a;touch-action:none;user-select:none;-webkit-user-select:none}
#bench label{display:block;margin-top:12px}#bench .part{display:grid;grid-template-columns:22px 1fr;gap:2px 10px;align-items:center}#bench .part b{font-weight:700}
#bench .part small{grid-column:2;opacity:.8;font-size:13px}#bench input[type=checkbox]{width:20px;height:20px;margin:0;accent-color:#f0734a}#bench input[type=range]{width:100%;accent-color:#f0734a;margin:4px 0 0}
#bench .part input[type=range]{grid-column:2}#bench .views{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}#bench .views button{font-size:13px;padding:6px 8px}
#bench table{width:100%;margin-top:10px;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}#bench td{padding:4px 0;border-top:1px solid #ffffff2e}#bench td+td{text-align:right}#bench p{margin:10px 0 0;font-size:13px;opacity:.85}`

export function sandbox(G, paint) {
  const { U } = paint,
    area = new URLSearchParams(location.search).get('area') || 'home',
    has = Object.fromEntries(PARTS.map(([k]) => [k, true])),
    tier = { quality: 'ultra' },
    rest = () => new Promise((r) => setTimeout(r))
  // A part that is off is left out of the shaders.
  const what = (on) => ({
    relief: on.relief ? LIGHTS.full.relief : 0,
    rays: on.rays ? LIGHTS.full.rays : 0,
    cast: on.cast ? LIGHTS.full.cast : 0,
  })
  // Shaders that have been made once are kept, so that going back and forth takes no time.
  const keep = () => G.gl.info.programs.forEach((p) => p.kept || ((p.kept = true), p.usedTimes++))
  const show = (on, haze = on.rays ? +mist.value : 0) => {
    U.misty.value = haze
    U.impasto.value = +thick.value
    keep()
    G.tryOut(what(on), tier.quality)
  }
  const slider = (min, max, step, value) => el('input', { type: 'range', min, max, step, value }),
    thick = slider(0.3, 2.5, 0.1, 1),
    mist = slider(0.3, 3, 0.1, 1),
    hour = slider(8, 20.9, 0.1, 16.6),
    clock = el('span')
  thick.oninput = () => (U.impasto.value = +thick.value)
  mist.oninput = () => has.rays && (U.misty.value = +mist.value)
  const bench = el('div', { id: 'bench', className: 'scrolls' }),
    fold = el('button', { type: 'button', textContent: 'Hide' })
  fold.onclick = () => (fold.textContent = bench.classList.toggle('shut') ? 'Sandbox' : 'Hide')
  bench.append(el('header', {}, el('span', { textContent: 'Light and paint' }), fold))
  // What is pressed or typed here is not for the skier.
  for (const k of ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'keydown', 'click']) bench.addEventListener(k, (e) => e.stopPropagation(), { passive: true })

  const hold = el('button', { type: 'button', className: 'wide hold', textContent: 'Hold to see it without' }),
    none = { relief: false, rays: false, cast: false },
    back = () => show(has)
  hold.onpointerdown = () => show(none)
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) hold.addEventListener(k, (e) => (k === 'pointerleave' && !e.buttons) || back())
  bench.append(hold)

  for (const [k, name, words] of PARTS) {
    const box = el('input', { type: 'checkbox', checked: true })
    box.onchange = () => {
      has[k] = box.checked
      show(has)
      box.blur()
    }
    bench.append(el('label', { className: 'part' }, box, el('b', { textContent: name }), el('small', { textContent: words })))
    const more = { relief: thick, rays: mist }[k]
    if (more) {
      more.ariaLabel = k === 'relief' ? 'How thick' : 'How much haze'
      bench.lastChild.after(more)
    }
  }
  const pick = el('select', { ariaLabel: 'Quality' }, ...Object.keys(QUALITY).map((k) => el('option', { value: k, textContent: { phone: 'Lightest', hand: 'Phone', very: 'Very high' }[k] || k[0].toUpperCase() + k.slice(1) })))
  pick.value = tier.quality
  pick.onchange = () => {
    tier.quality = pick.value
    show(has)
    pick.blur()
  }
  bench.append(el('label', {}, 'Quality ', pick))

  // The shadows and the sky are painted afresh for another hour, which takes a moment.
  let busy = false
  const at = async (h) => {
    if (h < 17) G.setClock(((h - 8) / 9) * 2700)
    else G.setClock(2700 + ((h - 17) / 4) * 360)
    paint.light(h)
    clock.textContent = `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`
    await paint.develop(G.gl, rest)
  }
  hour.onchange = async () => {
    if (busy) return
    busy = true
    let h
    do await at((h = +hour.value))
    while (h !== +hour.value)
    busy = false
  }
  bench.append(el('label', {}, 'Hour ', clock, hour))
  const go = async ([, x, z, yaw, h], speed = 0) => {
    if (busy) return
    busy = true
    try {
      hour.value = h
      await at(h)
      if (G.world.settle) await G.travel(x, z)
      G.put(x, z, yaw, speed)
    } finally {
      busy = false
    }
  }
  const views = VIEWS[area] || []
  bench.append(
    el(
      'div',
      { className: 'views' },
      ...views.map((v) => {
        const b = el('button', { type: 'button', textContent: v[0] })
        b.onclick = () => (b.blur(), go(v))
        return b
      }),
    ),
  )

  // How long the machine takes for a picture, with one part more each time. Each way is measured twice, in turns, and the shorter one counts,
  // because whatever else the machine does can only make it longer.
  const ask = el('button', { type: 'button', className: 'wide', textContent: 'Measure this machine' }),
    table = el('table'),
    note = el('p')
  const WAYS = [
    ['Without', none],
    ['Thick paint', { ...none, relief: true }],
    ['Beams of light', { ...none, rays: true }],
    ['Sharp shadows', { ...none, cast: true }],
    ['All three', { relief: true, rays: true, cast: true }],
  ]
  ask.onclick = async () => {
    if (busy) return
    ask.disabled = true
    const best = WAYS.map(() => Infinity)
    try {
      for (let round = 0; round < 2; round++)
        for (const [i, [name, on]] of WAYS.entries()) {
          ask.textContent = `Measuring: ${name}`
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
          show(on, on.rays ? 1 : 0)
          G.cost(4) // the first pictures are slow, because the shaders are made for them
          best[i] = Math.min(best[i], G.cost(30).all)
        }
      const { width, height } = G.gl.domElement
      table.replaceChildren(
        ...WAYS.map(([name], i) => el('tr', {}, el('td', { textContent: name }), el('td', { textContent: `${best[i].toFixed(1)} ms${i ? ` (${best[i] < best[0] ? '' : '+'}${(best[i] - best[0]).toFixed(1)})` : ''}` }))),
      )
      note.textContent = `For one picture of ${width} by ${height} dots, in ${pick.selectedOptions[0].textContent}. 60 pictures a second leave 16.7 ms for each. The less of that is used, the more there is to spare.`
    } finally {
      show(has)
      ask.disabled = false
      ask.textContent = 'Measure again'
    }
  }
  bench.append(ask, table, note)
  document.body.append(el('style', { textContent: STYLE }), bench)
  show(has)
  if (views[0]) go(views[0])
  if (innerHeight < 520) fold.click()
  return bench
}
