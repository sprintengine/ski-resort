// Explorer mode in the game: it follows the skier with their map, says what they have found, keeps the map, and has what the paper map
// and the menu show of it. The counting is in explore.js, and the paint of the moment in found.js. main.js only makes one of these when
// somebody has chosen to explore.
import * as E from './explore.js'
import { easels } from './easel.js'
import { teller } from './found.js'
import { HIDDEN } from './hidden.js'
import { keep, kept } from './mode.js'
import { sheet } from './sheet.js'

const EVERY = 20, // seconds between two times that the map is kept, besides when something has been found
  CALM = 0.8, // seconds that a moment waits after a lift has let go of you
  { abs, atan2, hypot, round, sin, cos } = Math
const COLOURS = { place: [255, 90, 46], rail: [176, 58, 110], spot: [255, 190, 56], foot: [111, 151, 214], share: [70, 142, 122] }
const km = (m) => (m < 950 ? `${round(m / 50) * 50} m` : `${(m / 1000).toFixed(1)} km`)
const the = (name) => (/^The /.test(name) ? name.replace(/^The /, 'the ') : name)
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside)
  return o
}

// `area` is one of areas.js, and `lift` is the only lift of the first mountain, as its two ends. `heard()` is called when something new is
// on the map.
export function explorer({ area, scene, world, runs, places, planned, lift, heard }) {
  const facts = E.survey(area, { runs, places, planned, hidden: HIDDEN[area.id], lift })
  let map = E.load(kept(area.id), facts)
  const start = places.find((p) => p.from === area.bottom),
    stand = easels(scene, world, facts.spots, (id) => map.spots.has(id)),
    tell = teller(),
    paper = sheet(area.id, facts.grid.cols),
    lines = () => facts.pieces.map((p) => [p.dots.filter((d) => skied(p, d)), map.done.has(p.name)]).filter(([dots]) => dots.length),
    skied = (p, d) => map.done.has(p.name) || E.been(map, p, d.s)
  let fresh = !map.begun,
    since = 0, // seconds since the map was kept
    free = 0, // and for which nothing has held the skier
    glance = 0
  E.beginAt(map, start)
  paper.take(map.land, lines())
  const write = () => {
    since = 0
    keep(area.id, E.save(map))
  }
  const lifted = (l) => (/lift|bahn|express/i.test(l.name) ? the(l.name) : `the ${l.name} lift`)
  // What is said of each thing that somebody can find.
  function say(e) {
    if (e.kind === 'place') {
      const { place, lift: l } = e,
        by = l && l.name !== place.name ? `The top of ${lifted(l)}. ` : ''
      return {
        ...{ size: 'full', over: 'You have discovered', name: place.name, colour: place.kind === 'rail' ? COLOURS.rail : COLOURS.place },
        under: `${by}You can start here from now on`,
      }
    }
    if (e.kind === 'spot') return { size: 'full', over: 'A spot that no map shows', name: e.spot.name, under: `${map.spots.size} of ${facts.spots.length} found`, colour: COLOURS.spot }
    if (e.kind === 'foot') return { size: 'half', over: 'A lift that you do not know', name: e.lift.name, under: 'Ride it to the top, and you can start there from now on', colour: COLOURS.foot }
    if (e.kind === 'lift') return { size: 'half', over: 'Another way up', name: e.lift.name, under: 'It is on your map', colour: COLOURS.place }
    if (e.kind === 'run')
      return {
        ...{ size: 'half', over: 'A whole run', name: e.run.name, under: `${km(e.run.long)}, painted on your map` },
        colour: (e.run.colour || [0.16, 0.36, 0.8]).map((v) => round(v * 255)),
      }
    return e.percent === 100
      ? { size: 'full', over: area.name, name: 'All of it', under: 'Every run, every lift and every spot that no map shows. The map is painted', colour: COLOURS.spot }
      : { size: 'full', over: 'Your map', name: `${e.percent} % explored`, under: '', colour: COLOURS.share }
  }
  function news(events) {
    if (!events.length) return
    for (const e of events) {
      tell.show(say(e))
      if (e.kind === 'spot') stand.again(e.spot.id)
    }
    write()
    heard?.()
  }
  addEventListener('pagehide', write)

  const api = {
    facts,
    tell,
    paper,
    get map() {
      return map
    },
    // Where somebody begins, or goes on.
    get last() {
      return map.last
    },
    set last(p) {
      map.last = p
      write()
    },
    knows: (p) => E.knows(map, p),
    // Something has let the skier out. `n` is the number of the lift, and a train has none.
    arrived: (at) => news(E.arrive(map, at)),
    // On every frame. `ready` says that nothing else has the player's attention.
    step(dt, { x, z, riding, snow, ready }, eye) {
      free = ready ? free + dt : 0
      if ((glance -= dt) < 0) {
        glance = 0.4
        stand.show(eye)
      }
      news(E.step(map, { x, z, riding, snow }, dt))
      tell.step(dt, free > CALM)
      if ((since += dt) > EVERY) write()
    },
    // Puts what is new on the paper. The answer says whether there is anything to be painted while somebody looks.
    unroll: (from) => paper.take(map.land, lines(), from),
    // What is on the paper besides the paint.
    marks() {
      const { cols, cell, x: x0, z: z0 } = facts.grid,
        seen = ({ x, z }) => {
          const k = Math.floor((z - z0) / cell) * cols + Math.floor((x - x0) / cell)
          return (map.land[k >> 3] >> (k & 7)) & 1
        },
        all = []
      for (const l of facts.lifts) {
        if (!map.met.has(l.key) || map.rode.has(l.key)) continue
        all.push({ id: `foot ${l.key}`, ...l.feet[0], kind: 'foot', name: l.name })
        if (l.place && !api.knows(l.place)) all.push({ id: `top ${l.key}`, ...l.line[1], kind: 'guess', name: '?' })
      }
      for (const s of facts.spots)
        if (map.spots.has(s.id)) all.push({ id: `spot ${s.id}`, x: s.x, z: s.z, kind: 'spot', name: s.name })
        else if (seen(s)) all.push({ id: `cross ${s.id}`, x: s.x, z: s.z, kind: 'cross', name: '' })
      return all
    },
    // The stations that the train goes to from the station `i`, as { i, name }.
    stations(i) {
      const all = planned.trains.stations,
        high = (s) => world.height(s.x, s.z),
        known = (s) => api.knows({ of: [`rail:${round(s.x / 10) * 10}:${round(s.z / 10) * 10}`] })
      return E.stops(planned.trains, i, known).map(({ i: k, blind }) => ({
        i: k,
        name: blind ? `Somewhere new, ${high(all[k]) > high(all[i]) ? 'up' : 'down'} the line` : all[k].name,
      }))
    },
    // What to say to somebody whose map is blank: where the nearest lift to a new place is, as they see it.
    welcome({ x, z, yaw }) {
      if (!fresh) return ''
      fresh = false
      let best = null
      for (const l of facts.lifts) {
        const f = l.feet[0],
          d = hypot(f.x - x, f.z - z)
        if (l.counts && l.place && !api.knows(l.place) && (!best || d < best.d)) best = { d, f, l }
      }
      if (!best) return 'Your map is blank. It paints itself wherever you ski'
      const a = atan2(sin(atan2(best.f.x - x, best.f.z - z) - yaw), cos(atan2(best.f.x - x, best.f.z - z) - yaw)),
        side = abs(a) < 0.6 ? 'ahead of you' : abs(a) > 2.5 ? 'behind you' : a > 0 ? 'to your left' : 'to your right',
        name = lifted(best.l)
      return `Your map is blank, and paints itself wherever you go. ${name[0].toUpperCase()}${name.slice(1)} is ${km(best.d)} ${side}`
    },
    // The line at the top of the map.
    title() {
      const s = E.share(map)
      return make(
        'div',
        { className: 'explored' },
        make('b', { textContent: `${E.percent(s.all)} % explored` }),
        make('span', { textContent: `${s.lifts.have} of ${s.lifts.of} lifts, ${s.runs.have} of ${s.runs.of} runs, ${s.spots.have} of ${s.spots.of} hidden spots` }),
      )
    },
    // A page of the menu, see `page` in menu.js. `again` is called when somebody begins with a blank map again.
    page: (again) => (redraw) => {
      const s = E.share(map),
        bar = (title, { have, of }, words = `${have} of ${of}`) => {
          const full = make('i')
          full.style.width = `${of ? (have / of) * 100 : 100}%`
          return make('div', { className: 'row part move', tabIndex: 0 }, make('div', { className: 'what' }, make('span', { textContent: title }), make('small', { textContent: words })), make('div', { className: 'bar' }, full))
        },
        list = (title, names, none) => [make('h3', { textContent: title }), make('p', { className: 'names', textContent: names.length ? names.join(', ') : none })],
        reset = make('button', { type: 'button', className: 'press', textContent: 'Begin with a blank map' })
      let sure = false
      reset.onclick = () => {
        if (!sure) {
          sure = true
          reset.textContent = 'Press again to lose this map'
          setTimeout(() => {
            sure = false
            reset.textContent = 'Begin with a blank map'
          }, 4000)
          return
        }
        map = E.newMap(facts)
        E.beginAt(map, start)
        write()
        paper.take(map.land, lines())
        stand.again()
        fresh = true
        again()
        redraw()
      }
      return [
        make('h3', { className: 'total', textContent: `${E.percent(s.all)} % explored` }),
        bar('Runs', { have: s.metres.have, of: s.metres.of }, `${s.runs.have} of ${s.runs.of} whole, ${km(s.metres.have)} of ${km(s.metres.of)}`),
        bar('Lifts', s.lifts),
        bar('Places to start', s.places),
        bar('Spots that no map shows', s.spots),
        bar('The land round the runs', s.land, `${Math.floor((100 * s.land.have) / s.land.of)} %`),
        ...list('Places that you know', facts.places.filter(api.knows).map((p) => p.name), ''),
        ...list('Whole runs', facts.groups.filter((g) => map.done.has(g.name)).map((g) => g.name), 'Ski a run from its top to its end, and it is painted here and on the map.'),
        ...list('Hidden spots', facts.spots.filter((o) => map.spots.has(o.id)).map((o) => o.name), 'An easel stands at each of them. The map has a pencil cross where you have been near one.'),
        reset,
      ]
    },
  }
  return api
}
