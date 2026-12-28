// Explorer mode in the game: it follows the skier with their map, says what they have found, keeps the map, and has what the paper map
// and the menu show of it. The counting is in explore.js, and the paint of the moment in found.js. Whoever can go
// anywhere has a map as well, which paints itself without a word.
import * as E from './explore.js'
import { easels } from './easel.js'
import { teller } from './found.js'
import { HIDDEN } from './hidden.js'
import { free as anywhere, keep, kept } from './mode.js'
import { sheet } from './sheet.js'

const EVERY = 20, // seconds between two times that the map is kept, besides when something has been found
  CALM = 0.8, // seconds that a moment waits after a lift has let go of you
  { abs, atan2, hypot, round, sin, cos } = Math
const COLOURS = { place: [255, 90, 46], rail: [176, 58, 110], spot: [255, 190, 56], foot: [111, 151, 214], share: [70, 142, 122] }
const km = (m) => (m < 950 ? `${round(m / 50) * 50} m` : `${(m / 1000).toFixed(1)} km`)
const the = (name) => (/^The /.test(name) ? name.replace(/^The /, 'the ') : name)
// What somebody who has not learned any names yet calls a lift.
const SORTS = { cable: 'the cable car', gondola: 'the gondola', chair: 'the chairlift', drag: 'the drag lift' }
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside.filter(Boolean))
  return o
}

// `area` is one of areas.js, and `lift` is the only lift of the first mountain, as its two ends. `heard()` is called when something new is
// on the map.
export function explorer({ area, scene, world, runs, places, planned, lift, heard }) {
  const facts = E.survey(area, { runs, places, planned, hidden: HIDDEN[area.id], lift })
  let map = E.load(kept(area.id), facts)
  const start = places.find((p) => p.from === area.summit),
    stand = easels(scene, world, facts.spots, (id) => map.spots.has(id)),
    tell = teller(),
    paper = sheet(area.id, facts.grid.cols),
    lines = () => facts.pieces.map((p) => [p.dots.filter((d) => skied(p, d)), map.done.has(p.name)]).filter(([dots]) => dots.length),
    skied = (p, d) => map.done.has(p.name) || E.been(map, p, d.s)
  let safe = true, // whether the map can be kept at all
    since = 0, // seconds since the map was kept
    free = 0, // and for which nothing has held the skier
    glance = 0
  // Whoever has been nowhere yet begins at the top too, also with a map from when the first day began in the valley. Somebody who has only
  // taken trains has ridden no lift, but knows more than one place.
  const nowhere = !map.rode.size && map.places.size < 2
  E.beginAt(map, start)
  if (nowhere) map.last = E.placed(start)
  map.born ||= Date.now()
  paper.take(map.land, lines())
  // Another window may have written to the same map since then, or may have begun a new one.
  const write = () => {
    since = 0
    const other = E.load(kept(area.id), facts)
    if (other.born === map.born) E.join(map, other)
    else if (other.born > map.born) {
      map = other
      paper.take(map.land, lines())
      stand.again()
    }
    safe = keep(area.id, E.save(map))
  }
  write()
  // Until somebody has been anywhere, there is one lift to begin with: the nearest that goes somewhere new.
  function first({ x, z }) {
    if (map.rode.size || map.places.size > 1) return null
    let best = null
    for (const l of facts.lifts) {
      const [f] = l.feet,
        d = hypot(f.x - x, f.z - z)
      if (l.counts && l.place && !E.knows(map, l.place) && world.height(f.x, f.z) < world.height(start.x, start.z) - 20 && (!best || d < best.d)) best = { d, x: f.x, z: f.z, l, name: SORTS[l.kind] || lifted(l) }
    }
    return best
  }
  const lifted = (l) => (/lift|bahn|express|gondola/i.test(l.name) ? the(l.name) : `the ${l.name} lift`)
  // What is said of each thing that somebody can find.
  function say(e) {
    if (e.kind === 'place') {
      const { place, lift: l } = e,
        by = l && l.name !== place.name ? `The top of ${lifted(l)}. ` : ''
      return {
        ...{ size: 'full', over: 'You have discovered', name: place.name, colour: place.kind === 'rail' ? COLOURS.rail : COLOURS.place },
        under: area.wild ? 'One more of the tops' : `${by}You can start here from now on`,
      }
    }
    if (e.kind === 'spot') return { size: 'full', over: 'A spot that no map shows', name: e.spot.name, under: `${map.spots.size} of ${facts.spots.length} found`, colour: COLOURS.spot }
    if (e.kind === 'foot') return { size: 'half', over: 'A lift that you do not know', name: e.lift.name, under: 'Ride it to the top, and you can start there from now on', colour: COLOURS.foot }
    if (e.kind === 'lift') return { size: 'half', over: 'Another way up', name: e.lift.name, under: 'It is on your map', colour: COLOURS.place }
    if (e.kind === 'run')
      return {
        ...{ size: 'half', over: area.wild ? 'A whole way down' : 'A whole run', name: e.run.name, under: `${km(e.run.long)}, painted on your map` },
        colour: (e.run.colour || [0.16, 0.36, 0.8]).map((v) => round(v * 255)),
      }
    return e.percent === 100
      ? { size: 'full', over: area.name, name: 'All of it', under: `Every ${area.wild ? 'way down' : 'run, every lift'} and every spot that no map shows. The map is painted`, colour: COLOURS.spot }
      : { size: 'full', over: 'Your map', name: `${e.percent} % explored`, under: '', colour: COLOURS.share }
  }
  function news(events) {
    if (!events.length) return
    for (const e of events) {
      if (!anywhere()) tell.show(say(e))
      if (e.kind === 'spot') stand.again(e.spot.id)
    }
    write()
    if (!anywhere()) heard?.()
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
    // Where the helicopter lands nobody has to have been before.
    knows: (p) => anywhere() || p.kind === 'heli' || E.knows(map, p),
    // Something has let the skier out. `n` is the number of the lift, and a train has none.
    arrived: (at) => news(E.arrive(map, at)),
    // On every frame, except while somebody is on their way to somewhere else in the dark. `ready` says that nothing else has the player's attention,
    // and `races` that they are in a timed run or read its result, where nothing may lie over the gates.
    step(dt, { x, z, riding, snow, ready, away, talks, races }, eye) {
      free = ready ? free + dt : 0
      if ((glance -= dt) < 0) {
        glance = 0.4
        stand.show(eye)
      }
      if (!away) news(E.step(map, { x, z, riding, snow }, dt))
      tell.step(talks ? 0 : dt, free > CALM, races) // it stands still under the card of somebody who talks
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
      const begin = first(start)?.l
      for (const l of facts.lifts) {
        if ((l !== begin && !map.met.has(l.key)) || map.rode.has(l.key)) continue
        all.push({ id: `foot ${l.key}`, ...l.feet[0], kind: 'foot', name: l === begin ? `Begin with ${SORTS[l.kind] || lifted(l)}` : l.name })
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
    // The lift that somebody with a blank map begins with, as { x, z, name }, or null once they have been anywhere.
    first,
    // What to say to them: where that lift is, as they see it.
    welcome({ x, z, yaw }) {
      const lost = safe ? '' : 'This map cannot be kept, so it is gone when you leave. ',
        best = first({ x, z })
      if (!best) return lost
      const to = atan2(best.x - x, best.z - z) - yaw,
        a = atan2(sin(to), cos(to)),
        side = abs(a) < 0.6 ? 'ahead of you' : abs(a) > 2.5 ? 'behind you' : a > 0 ? 'to your left' : 'to your right'
      return `${lost}Your map is blank, and paints itself wherever you go. Ski down and look for ${best.name}, ${km(best.d)} ${side}`
    },
    // The line at the top of the map.
    title() {
      const s = E.share(map)
      return make(
        'div',
        { className: 'explored' },
        make('b', { textContent: `${E.percent(s.all)} % explored` }),
        make('span', { textContent: [
          s.lifts.of && `${s.lifts.have} of ${s.lifts.of} lifts`,
          `${s.runs.have} of ${s.runs.of} ${area.wild ? 'ways down' : 'runs'}`,
          s.spots.of && `${s.spots.have} of ${s.spots.of} hidden spots`,
        ].filter(Boolean).join(', ') }),
        !area.wild && make('small', { textContent: 'To start anywhere, turn on “Unlock the whole map” in Settings, under Game' }),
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
        reset = make('button', { type: 'button', className: 'press', textContent: 'Erase my map and start again' })
      let sure = false
      reset.onclick = () => {
        if (!sure) {
          sure = true
          reset.textContent = 'Press again to erase it'
          setTimeout(() => {
            sure = false
            reset.textContent = 'Erase my map and start again'
          }, 4000)
          return
        }
        map = E.newMap(facts)
        tell.clear()
        E.beginAt(map, start)
        map.born = Date.now()
        write()
        paper.take(map.land, lines())
        stand.again()
        again()
        redraw()
      }
      return [
        make('h3', { className: 'total', textContent: `${E.percent(s.all)} % explored` }),
        bar(area.wild ? 'Ways down' : 'Runs', { have: s.metres.have, of: s.metres.of }, `${s.runs.have} of ${s.runs.of} finished, ${km(s.metres.have)} of ${km(s.metres.of)}`),
        s.lifts.of && bar('Lifts', s.lifts),
        bar(area.wild ? 'Tops' : 'Places to start', s.places),
        s.spots.of && bar('Hidden spots', s.spots),
        bar('Land explored', s.land, `${Math.floor((100 * s.land.have) / s.land.of)} %`),
        ...list('Places you have found', facts.places.filter((p) => E.knows(map, p)).map((p) => p.name), ''),
        ...list('Finished runs', facts.groups.filter((g) => map.done.has(g.name)).map((g) => g.name), 'Ski a run from top to bottom to finish it.'),
        ...(s.spots.of ? list('Hidden spots', facts.spots.filter((o) => map.spots.has(o.id)).map((o) => o.name), 'Look for a painter’s easel. A pencil cross on your map means that you have been near one.') : []),
        reset,
      ].filter(Boolean)
    },
  }
  return api
}
