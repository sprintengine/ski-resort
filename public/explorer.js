// Explorer mode in the game: it follows the skier with their map, says what they have found, keeps the map, and has what the paper map
// and the menu show of it. The counting is in explore.js, and the paint of the moment in found.js. Whoever can go
// anywhere has a map as well, which paints itself without a word.
import * as E from './explore.js'
import { AREAS } from './areas.js'
import { newBlack, totals } from './black.js'
import { deed } from './deeds.js'
import { easels } from './easel.js'
import { teller } from './found.js'
import { END, ended, endPicture } from './ends.js'
import { COUNTS, foundOn } from './finds.js'
import { HIDDEN } from './hidden.js'
import { explored, free as anywhere, keep, kept, percent, total } from './mode.js'
import { sheet } from './sheet.js'
import { hostsOf } from './hosts.js'
import { FOUND, PLACES, reached, UP } from './tiny.js'
import { towns, townPicture, visits } from './towns.js'
import { BLACK, DISCOVERY, EXPLORE, fill, MENU, TINY } from './text.js'

const EVERY = 20, // seconds between two times that the map is kept, besides when something has been found
  CALM = 0.8, // seconds that a moment waits after a lift has let go of you
  { hypot, round } = Math
const COLOURS = { place: [255, 90, 46], rail: [176, 58, 110], spot: [255, 190, 56], foot: [111, 151, 214], share: [70, 142, 122], black: [23, 18, 31], find: [181, 72, 42], town: [255, 150, 74] }
const km = (m) => (m < 950 ? `${round(m / 50) * 50} m` : `${(m / 1000).toFixed(1)} km`)
const the = (name) => (/^The /.test(name) ? name.replace(/^The /, 'the ') : name)
// A run that only has a number.
const called = ({ name }) => (/^\d+\w?$/.test(name) ? fill(BLACK.numbered, { n: name }) : name)
const SORTS = EXPLORE.kinds // what somebody who has not learned any names yet calls a lift
const make = (tag, props = {}, ...inside) => {
  const o = Object.assign(document.createElement(tag), props)
  o.append(...inside.filter(Boolean))
  return o
}

// `area` is one of areas.js, and `lift` is the only lift of the first mountain, as its two ends. `heard()` is called when something new is
// on the map.
export function explorer({ area, scene, world, runs, places, about, planned, lift, heard }) {
  const facts = E.survey(area, { runs, places, planned, hidden: HIDDEN[area.id], lift })
  let map = E.load(kept(area.id), facts)
  const black = newBlack(area.id, facts, map.done)
  const start = places.find((p) => p.from === area.summit),
    mine = facts.spots.filter((s) => s.find), // the discoveries, which have something of their own to be seen instead of an easel
    stand = easels(scene, world, facts.spots.filter((s) => !s.find), (id) => map.spots.has(id)),
    villages = towns(about),
    come = visits(villages, world.height, (id) => map.towns.has(id)),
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
      if (l.counts && l.place && !E.knows(map, l.place) && world.height(f.x, f.z) < world.height(start.x, start.z) - 20 && (!best || d < best.d)) best = { d, l }
    }
    return best
  }
  const lifted = (l) => (/lift|bahn|express|gondola/i.test(l.name) ? the(l.name) : fill(EXPLORE.lift, { name: l.name }))
  // What is said of each thing that somebody can find.
  // The hidden spots without the discoveries, which are counted by themselves.
  const hidden = () => {
    const list = facts.spots.filter((s) => !s.find)
    return { have: list.filter((s) => map.spots.has(s.id)).length, of: list.length }
  }
  function say(e) {
    if (e.kind === 'place') {
      const { place, lift: l } = e,
        by = l && l.name !== place.name ? `${fill(EXPLORE.topOf, { lift: lifted(l) })} ` : ''
      return {
        ...{ size: 'full', over: area.wild ? EXPLORE.summit[0] : EXPLORE.place[0], name: place.name, colour: place.kind === 'rail' ? COLOURS.rail : COLOURS.place },
        under: area.wild ? EXPLORE.summit[1] : by + EXPLORE.place[1],
      }
    }
    if (e.kind === 'spot') {
      if (e.spot.find) return { size: 'full', small: true, over: fill(DISCOVERY.made, api.found), name: e.spot.name, under: e.spot.fact, colour: COLOURS.find }
      const { name, fact } = e.spot,
        spots = hidden(),
        many = { n: spots.have, of: spots.of }
      return { size: 'full', over: fact ? fill(EXPLORE.landmark, many) : EXPLORE.spot[0], name, under: fact || fill(EXPLORE.spot[1], many), colour: COLOURS.spot }
    }
    if (e.kind === 'foot') return { size: 'half', over: EXPLORE.foot[0], name: e.lift.name, under: EXPLORE.foot[1], colour: COLOURS.foot }
    if (e.kind === 'lift') return { size: 'half', over: EXPLORE.ride[0], name: e.lift.name, under: EXPLORE.ride[1], colour: COLOURS.place }
    if (e.kind === 'run')
      return {
        ...{ size: 'half', over: (area.wild ? EXPLORE.wayDown : EXPLORE.run)[0], name: e.run.name, under: fill((area.wild ? EXPLORE.wayDown : EXPLORE.run)[1], { far: km(e.run.long) }) },
        colour: (e.run.colour || [0.16, 0.36, 0.8]).map((v) => round(v * 255)),
      }
    return e.percent === 100
      ? { size: 'full', over: area.name, name: EXPLORE.all, under: area.wild ? EXPLORE.allNoteWild : EXPLORE.allNote, colour: COLOURS.spot }
      : { size: 'full', over: EXPLORE.part, name: fill(EXPLORE.explored, { percent: e.percent }), under: '', colour: COLOURS.share }
  }
  // The black runs are cheered in every kind of game, and the last one of a mountain most of all.
  function cheer({ kind, run }) {
    const n = black.count(),
      part = kind === 'clean' ? BLACK.clean : BLACK.skied,
      all = n[kind] === n.of && n.of > 1
    tell.show({ size: 'half', over: part.over, name: called(run), under: fill(part.under, { n: n[kind], of: n.of }), colour: COLOURS.black })
    if (all) tell.show({ size: 'full', over: area.name, name: part.all, under: part.allNote, colour: COLOURS.black })
    // A first run without a fall may be the last one that was still to be skied as well.
    deed('black-run')
    if (kind === 'clean') deed('black-run-clean')
    if (n.skied === n.of && n.of > 1) deed('all-black-runs')
    if (n.clean === n.of && n.of > 1) deed('all-black-runs-clean')
  }
  function news(events) {
    if (!events.length) return
    for (const e of events) {
      if (e.kind === 'run' && black.is(e.run)) {
        black.whole(e.run)
        continue
      }
      // A landmark has something to tell to everybody.
      if (!anywhere() || e.spot?.fact) tell.show(say(e))
      if (e.kind === 'spot') stand.again(e.spot.id)
    }
    write()
    if (events.some((e) => e.spot?.find)) made()
    if (!anywhere()) heard?.()
  }
  // What there is to be proud of when a discovery has been made. The map has been kept, so all mountains can be counted.
  function made() {
    const { n, of } = api.found
    deed('first-discovery')
    if (n === of) deed('all-discoveries')
    if (AREAS.reduce((sum, a) => sum + (a.id === area.id ? n : COUNTS[a.id] ? foundOn(kept(a.id)) : 0), 0) >= 50) deed('fifty-discoveries')
  }
  // Somebody has skied into a village, and it is told in its own picture.
  function met(t) {
    map.towns.add(t.id)
    const n = villages.filter((v) => map.towns.has(v.id)).length,
      words = area.wild ? DISCOVERY.camp : DISCOVERY.town
    if (n >= 10) deed('ten-villages')
    tell.show({
      ...{ size: 'full', over: words[0], name: t.name, colour: COLOURS.town, picture: (g, w, h) => townPicture(g, w, h, t) },
      under: [fill(words[villages.length > 1 ? 1 : 2], { n, of: villages.length }), mine.some((s) => s.town === t.name) && DISCOVERY.board].filter(Boolean).join('. '),
    })
    write()
    heard?.()
  }
  // Nobody gets any further than this.
  function finished() {
    map.towns.add(END)
    tell.show({ size: 'full', over: DISCOVERY.end[0], name: DISCOVERY.end[1], under: fill(DISCOVERY.end[2], { name: area.name }), colour: COLOURS.place, picture: endPicture })
    deed('map-end')
    write()
    heard?.()
  }
  function smallest() {
    map.towns.add(FOUND)
    tell.show({ size: 'full', small: true, over: TINY.found[0], name: TINY.found[1], under: fill(TINY.found[2], { n: UP }), colour: COLOURS.spot })
    deed('smallest-area')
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
    // Whoever lives in the villages.
    hosts: hostsOf(area.id, mine, (id) => map.spots.has(id), () => map.towns.has(FOUND)),
    // The discoveries of this mountain, and how many have been made.
    finds: mine,
    get found() {
      return { n: mine.filter((s) => map.spots.has(s.id)).length, of: mine.length }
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
    step(dt, { x, z, riding, snow, fell, ready, away, talks, races }, eye) {
      free = ready ? free + dt : 0
      if ((glance -= dt) < 0) {
        glance = 0.4
        stand.show(eye)
      }
      if (!away) {
        news(E.step(map, { x, z, riding, snow }, dt))
        const town = come({ x, z, riding, snow })
        if (town) met(town)
        if (!riding && snow && !map.towns.has(END) && ended(area.id, world.play, { x, z })) finished()
        if (!riding && snow && !map.towns.has(FOUND) && reached(area.id, { x, z })) smallest()
        black.step(dt, { x, z, snow, fell, riding }).forEach(cheer)
      }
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
      const begin = first(start)?.l // only here, for whoever opens the map to look for a way
      for (const l of facts.lifts) {
        if ((l !== begin && !map.met.has(l.key)) || map.rode.has(l.key)) continue
        all.push({ id: `foot ${l.key}`, ...l.feet[0], kind: 'foot', name: l === begin ? fill(EXPLORE.startWith, { lift: SORTS[l.kind] || lifted(l) }) : l.name })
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
        name: blind ? (high(all[k]) > high(all[i]) ? EXPLORE.up : EXPLORE.down) : all[k].name,
      }))
    },
    // What to say to somebody with a blank map. It does not tell them where to go: the lift to begin with is only on the paper map.
    welcome: () => (safe ? '' : `${EXPLORE.notKept} `) + (first(start) ? EXPLORE.welcome : ''),
    // The line at the top of the map.
    title() {
      const s = E.share(map)
      return make(
        'div',
        { className: 'explored' },
        make('b', { textContent: fill(EXPLORE.explored, { percent: E.percent(s.all) }) }),
        make('span', { textContent: [
          s.lifts.of && fill(EXPLORE.lifts, s.lifts),
          fill(area.wild ? EXPLORE.waysDown : EXPLORE.runs, s.runs),
          hidden().of && fill(EXPLORE.spots, hidden()),
          mine.length && fill(DISCOVERY.some, api.found),
        ].filter(Boolean).join(', ') }),
        !area.wild && make('small', { textContent: EXPLORE.unlock }),
      )
    },
    // Whether there is a black run here.
    black: black.runs.length > 0,
    // The page of the menu with the black runs of this mountain, and how far somebody has come on the others.
    blackPage: () => () => {
      const n = black.count(),
        row = (title, note, mark, className) =>
          make('div', { className: `row move ${className}`, tabIndex: 0 }, make('div', { className: 'what' }, make('span', { textContent: title }), note && make('small', { textContent: note })), make('span', { className: 'mark', textContent: mark })),
        bar = (title, have) => {
          const full = make('i')
          full.style.width = `${(have / n.of) * 100}%`
          return make('div', { className: 'row part move', tabIndex: 0 }, make('div', { className: 'what' }, make('span', { textContent: title }), make('small', { textContent: fill(EXPLORE.count, { have, of: n.of }) })), make('div', { className: 'bar' }, full))
        },
        by = new Intl.Collator('en', { numeric: true }),
        // Whoever explores only sees the names of those that they have found.
        seen = black.runs.filter((g) => anywhere() || black.skied.has(g.name)).sort((a, b) => by.compare(a.name, b.name)),
        hidden = black.runs.length - seen.length,
        others = totals().filter(([id]) => id !== area.id && AREAS.some((a) => a.id === id))
      return [
        make('h3', { className: 'total', textContent: area.name }),
        make('p', { className: 'names', textContent: BLACK.how }),
        bar(BLACK.barSkied, n.skied),
        bar(BLACK.barClean, n.clean),
        make('h3', { textContent: BLACK.list }),
        ...seen.map((g) => {
          const [clean, skied] = [black.clean.has(g.name), black.skied.has(g.name)]
          return row(called(g), km(g.long), clean ? `★ ${BLACK.markClean}` : skied ? `✓ ${BLACK.markSkied}` : '', clean ? 'gold' : '')
        }),
        hidden && make('p', { className: 'names', textContent: fill(BLACK.hidden, { n: hidden }) }),
        others.length && make('h3', { textContent: BLACK.others }),
        ...others.map(([id, o]) => row(AREAS.find((a) => a.id === id).name, '', fill(BLACK.other, o), o.clean === o.of ? 'gold' : '')),
      ].filter(Boolean)
    },
    // The page of the menu with the discoveries: the stories of those that have been made, which `read` opens, and what sort of thing the others are.
    findsPage: (read) => () => {
      const { n, of } = api.found,
        bar = (title, have, all) => {
          const full = make('i')
          full.style.width = `${(have / all) * 100}%`
          return make('div', { className: 'row part move', tabIndex: 0 }, make('div', { className: 'what' }, make('span', { textContent: title }), make('small', { textContent: fill(EXPLORE.count, { have, of: all }) })), make('div', { className: 'bar' }, full))
        },
        names = facts.places.filter((p) => anywhere() || E.knows(map, p)),
        near = (s) => names.reduce((best, p) => (hypot(p.x - s.x, p.z - s.z) < (best ? hypot(best.x - s.x, best.z - s.z) : 1500) ? p : best), null),
        others = AREAS.filter((a) => a.id !== area.id && COUNTS[a.id]).map((a) => ({ a, n: Math.min(COUNTS[a.id], foundOn(kept(a.id))) })),
        all = AREAS.filter((a) => COUNTS[a.id] && !a.hidden).reduce((sum, a) => sum + COUNTS[a.id], 0)
      return [
        make('h3', { className: 'total', textContent: area.name }),
        make('p', { className: 'names', textContent: DISCOVERY.how }),
        bar(DISCOVERY.here, n, of),
        ...mine.map((s) => {
          const has = map.spots.has(s.id),
            by = near(s),
            note = has ? [s.sort, s.when].filter(Boolean).join(', ') : by ? fill(DISCOVERY.near, { sort: s.sort, place: by.name }) : s.sort,
            what = make('div', { className: 'what' }, make('span', { textContent: has ? s.name : DISCOVERY.unknown }), make('small', { textContent: note }))
          return has
            ? make('button', { type: 'button', className: 'row move find', onclick: () => read(s) }, what, make('span', { className: 'mark', textContent: DISCOVERY.label }))
            : make('div', { className: 'row move find unknown', tabIndex: 0 }, what)
        }),
        ...(villages.length
          ? [
              make('h3', { textContent: area.wild ? DISCOVERY.camps : DISCOVERY.towns }),
              bar(DISCOVERY.visited, villages.filter((v) => map.towns.has(v.id)).length, villages.length),
              make('p', { className: 'names', textContent: villages.filter((v) => map.towns.has(v.id)).map((v) => v.name).join(', ') || DISCOVERY.noTown }),
            ]
          : []),
        PLACES[area.id] &&
          make('div', { className: 'row part move', tabIndex: 0 }, make('div', { className: 'what' }, make('span', { textContent: TINY.found[1] }), make('small', { textContent: map.towns.has(FOUND) ? TINY.done : TINY.open }))),
        make('div', { className: 'row part move', tabIndex: 0 }, make('div', { className: 'what' }, make('span', { textContent: DISCOVERY.end[1] }), make('small', { textContent: map.towns.has(END) ? DISCOVERY.endDone : DISCOVERY.endOpen }))),
        make('h3', { textContent: EXPLORE.whole }),
        bar(DISCOVERY.all, n + others.reduce((sum, o) => sum + o.n, 0), all),
        ...others.filter((o) => o.n).map((o) => bar(o.a.name, o.n, COUNTS[o.a.id])),
      ].filter(Boolean)
    },
    // A page of the menu, see `page` in menu.js. `again` is called when somebody begins with a blank map again.
    page: (again) => (redraw) => {
      const s = E.share(map),
        bar = (title, { have, of }, words = fill(EXPLORE.count, { have, of })) => {
          const full = make('i')
          full.style.width = `${of ? (have / of) * 100 : 100}%`
          return make('div', { className: 'row part move', tabIndex: 0 }, make('div', { className: 'what' }, make('span', { textContent: title }), make('small', { textContent: words })), make('div', { className: 'bar' }, full))
        },
        list = (title, names, none) => [make('h3', { textContent: title }), make('p', { className: 'names', textContent: names.length ? names.join(', ') : none })],
        reset = make('button', { type: 'button', className: 'press', textContent: EXPLORE.erase })
      // What the other mountains come to is what was kept of them, and this one is kept now.
      write()
      const game = total(),
        others = AREAS.filter((a) => a.id !== area.id && a.id in game.each)
      let sure = false
      reset.onclick = () => {
        if (!sure) {
          sure = true
          reset.textContent = EXPLORE.eraseSure
          setTimeout(() => {
            sure = false
            reset.textContent = EXPLORE.erase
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
        make('h3', { className: 'total', textContent: fill(EXPLORE.explored, { percent: E.percent(s.all) }) }),
        bar(area.wild ? EXPLORE.barWaysDown : EXPLORE.barRuns, { have: s.metres.have, of: s.metres.of }, fill(EXPLORE.finished, { ...s.runs, km: km(s.metres.have), allKm: km(s.metres.of) })),
        s.lifts.of && bar(EXPLORE.barLifts, s.lifts),
        bar(area.wild ? EXPLORE.barSummits : EXPLORE.barPlaces, s.places),
        hidden().of && bar(EXPLORE.barSpots, hidden()),
        mine.length && bar(MENU.finds, { have: api.found.n, of: api.found.of }),
        bar(EXPLORE.barLand, s.land, fill(EXPLORE.percent, { n: Math.floor((100 * s.land.have) / s.land.of) })),
        ...list(EXPLORE.listPlaces, facts.places.filter((p) => E.knows(map, p)).map((p) => p.name), ''),
        ...list(EXPLORE.listRuns, facts.groups.filter((g) => map.done.has(g.name)).map((g) => g.name), EXPLORE.noRuns),
        ...(hidden().of ? list(EXPLORE.listSpots, facts.spots.filter((o) => !o.find && map.spots.has(o.id)).map((o) => o.name), EXPLORE.noSpots) : []),
        reset,
        make('h3', { textContent: EXPLORE.whole }),
        bar(fill(EXPLORE.game, { percent: percent(game.all) }), { have: game.all, of: 1 }, fill(game.done ? EXPLORE.beenDone : EXPLORE.been, game)),
        make('p', { className: 'names', textContent: EXPLORE.wholeHow }),
        others.length && make('h3', { textContent: EXPLORE.others }),
        ...others.map((a) => bar(a.name, { have: game.each[a.id], of: 1 }, explored(game.each[a.id]))),
      ].filter(Boolean)
    },
  }
  return api
}
