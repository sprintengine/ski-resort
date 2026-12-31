// The race from the top of a mountain to the bottom, as the player meets it: the people who wait behind the start, the card there, the count,
// the place on the way down, and who has won. Where the racers are comes from field.js, who they are from rivals.js, and what stands beside
// the way from banners.js. To the rest of the game it looks like a timed run, see race.js.
//
// With friends everybody works out the same racers from the number of the race and the moment it begins on the clock that they share. So each
// player only says that they are in it, when it begins, and how it went, as
//   ['race', number, start, state, value]     states: 0 in it, 2 down after `value` milliseconds, 3 no longer in it
// It is said again every few seconds, for whoever has only just come. The racers ski by themselves in every game, and no two computers add up quite the
// same. So the game of whoever stands furthest in front at the start leads, and says once a second where all of them are:
//   ['pack', number, when, places]            see `says` in field.js
import { banners } from './banners.js'
import { clockOf, KM, through } from './course.js'
import { along, field, grid, lay, learned, spot } from './field.js'
import { load, save } from './progress.js'
import { nth } from './race.js'
import { lineup, RIVALS } from './rivals.js'
import { ticked } from './sound.js'
import { talk } from './talk.js'
import { fill, HINTS, RACE, RACERS, STAMPEDE } from './text.js'
import { use } from './use.js'
import { stepsBack, watchers } from './watchers.js'

export const FIRST = 4000 // the racers have numbers from here on, where the crowd has none
const ABLE = 3, // the version of the server that passes on races, see ABLE in group.js,
  LEADS = 4, // and the one that also passes on where the racers are
  QUIET = 4, // seconds without a word from the game that leads, after which another one does
  COUNT = 3,
  LOBBY = 45, // seconds that somebody waits for others
  SOON = 4, // seconds until it begins when there is nobody to wait for
  LATE = 20, // seconds after the start in which somebody who is still on the way there may set off
  SAYS = 4, // seconds between two reports of how it goes
  WIDER = 12, // metres beside a gate that still count. In a crowd nobody can choose their line
  AFTER = 14, // seconds for which the card with the result stays
  LABELS = 2, // of those who shout at once
  NEAR = 45, // metres from which a name can be read
  CELL = 8,
  SEEN = 420, // metres from which those who watch are there
  BESIDE = 12 // metres beside the way that are closed as well
const $ = (q) => document.querySelector(q)
const write = (el, text) => el.textContent !== text && (el.textContent = text)
const [IN, , DOWN, OUT] = [0, 1, 2, 3]

// `game` is what this needs of the rest:
//   me, scene, world, friends, lines    the queues, which the way goes round
//   seconds(), began    the clock that everybody shares, and what it is when that of the group begins
//   net()               the connection, or nothing           name()     what others call you
//   go(x, z, yaw, speed)   brings the skier to a place in the dark. A promise, false when it did not work
//   busy(), dead()      whether something else has the skier, and whether they need to be fetched
//   told(text)          a line at the bottom of the screen
//   finished(best)      they are down        puff()   snow in the air
//   over(el, x, y, z)   puts a name over a place, and hides it when that is out of the picture. The answer is where on the page it is
//   dress(i, rival)     what a racer wears. The answer is the number of their look
//   trail()             tracks that begin
export function stampede(area, event, stage, game) {
  const { me, world } = game,
    lane = lay(event, { height: world.coarse || world.height, clear: world.clear, lines: game.lines }),
    name = fill(STAMPEDE.name, { place: event.place }),
    course = { ...event, name, colour: 'black' },
    signs = banners(game.scene, world, lane, name),
    marks = event.gates.map(([x, z]) => along(lane, x, z).s),
    top = spot(lane, lane.start, 0),
    plan = event.learned ? learned(event.learned) : null,
    // Whoever the racers have to go round. Only you and the friends who are in it are on the run then.
    others = () => {
      const all = me.p ? [Object.assign(self, { p: me.p, vx: me.v.x, vz: me.v.z })] : []
      for (const o of pals()) if (o.f.p && o.done === null) all.push(Object.assign(o, { p: o.f.p, vx: o.f.v?.x || 0, vz: o.f.v?.z || 0 }))
      return all
    },
    self = { s: null },
    bar = $('#race'),
    [title, time, note] = bar.children,
    grand = $('#grand'),
    card = $('#result'),
    // Whoever has something else to wear changes from one race to the next.
    looks = [RIVALS, RIVALS.map((r) => (r.other ? { ...r, colours: r.other } : r))].map((all, n) => all.map((r, i) => (n && !r.other ? 0 : game.dress(r.other && n ? RIVALS.length : i, r)))),
    kept = () => load('stampede')[area],
    // The part of the hill that is closed while they come down, in squares.
    ground = new Set(),
    cell = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)
  for (let s = 0; s < lane.long; s += 4) {
    const { room } = spot(lane, s, 0)
    for (let w = -room - BESIDE; w <= room + BESIDE; w += 4) {
      const { x, z } = spot(lane, s, w)
      ground.add(cell(x, z))
    }
  }
  const labels = Array.from({ length: LABELS }, () => {
    const el = document.createElement('span')
    el.append('', document.createElement('small'))
    el.className = 'racer'
    el.hidden = true
    $('#tags').append(el)
    return el
  })
  let heat = null, // the race that there is now: { id, start, solo, field, racers, people, first }
    idle = null, // those who wait for one
    mine = null, // your part in it: { slot, next, s, best, done, lost, opened }
    going = false, // while you are brought somewhere
    asked = false, // while the card at the start is there
    T = -1e9, // seconds since the start
    dt = 0,
    counted = -1,
    said = 0, // when the others were told last
    until = 0, // when the card goes, by the clock of the page
    flashed = 0,
    drawn = 0,
    dies = 0,
    spoke = 0,
    stands = null

  const online = () => (game.net()?.can >= ABLE ? game.net() : null),
    clock = () => game.seconds() - game.began,
    // Every ten minutes others are in front.
    make = (seed, at) => {
      const who = lineup(Math.floor(at / 600) + 1)
      return {
        field: field(lane, who, seed, 'red', { world, plan, others }),
        racers: who.map((o, i) => ({
          ...{ i: FIRST + i, n: [0, 1, 0], p: {}, trail: game.trail(), there: 1, aside: 0, side: i % 2 ? 1 : -1, level: { plough: false } },
          ...{ kind: o.kind, goofy: o.goofy, outfit: looks[o.other && seed % 2 ? 1 : 0][o.i], who: o, words: RACERS[o.id], was: 0, says: '', saysTo: 0 },
          knock: (dx, dz, at, sure) => T >= 0 && !!heat && heat.racers[i]?.who === o && heat.field.knock(i, T, dx, dz, sure),
          leans: (dx, dz, x, z) => T >= 0 && heat?.racers[i]?.who === o && heat.field.push(i, dx, dz, x, z),
        })),
      }
    },
    set = (id, start, solo = false) => {
      heat = { id, start, solo, people: new Map(), ...make(id + 1, id) }
      if (!solo) T = game.seconds() - start
      return heat
    },
    // Before it begins, and for as long as somebody is on the way down.
    lobby = () => !!heat && T < 0,
    // Another race that has not begun, or nothing.
    theirs = () => (heat && !mine && !heat.solo && T < -2 && heat.people.size ? heat : null),
    size = () => RIVALS.length + (heat ? heat.people.size : 0) + (mine ? 1 : 0),
    pals = () => [...(heat?.people.values() || [])]

  /* ---------- telling the others ---------- */
  const tell = (state, value = 0) => {
    said = performance.now()
    if (heat && !heat.solo) online()?.tell({ e: ['race', heat.id, Math.round((heat.start - game.began) * 100) / 100, state, Math.round(value)] })
  }
  // Where the racers are, for the others, once a second.
  let packed = 0,
    led = 0 // when another game has last said so
  function leads(now) {
    if (heat.solo || !mine || T < 1 || now - packed < 1000 || !(online()?.can >= LEADS)) return
    if (pals().some((o) => (o.slot ?? 99) < mine.slot) && now - led < QUIET * 1000) return
    if (!heat.field.knows(T) || heat.field.home(T).length === RIVALS.length) return
    packed = now
    online().tell({ e: ['pack', heat.id, Math.round(heat.field.now * 100) / 100, heat.field.says()] })
  }
  function pack([from, , id, t, text]) {
    if (heat?.id !== id || heat.solo || T < 0 || (mine && (heat.people.get(from)?.slot ?? 99) > mine.slot && performance.now() - packed < 2000)) return
    led = performance.now()
    heat.field.hears(t, text)
  }
  // What somebody else says about it.
  function heard([from, , id, start, state, value]) {
    const f = game.friends.get(from)
    if (!f) return
    start += game.began
    const now = game.seconds()
    if (heat?.id !== id || heat.solo) {
      // Whoever is in one already has no eyes for another. Two that were opened in the same moment become one.
      const both = mine && !heat.solo && T < -2 && start > now + 2 && id < heat.id
      if (state === OUT || now - start > 600 || (mine && !both) || (heat && !mine && !heat.solo && id < heat.id)) return
      const was = mine
      set(id, start)
      if (was) {
        mine = was
        tell(IN, mine.slot)
      } else if (start - now > 6) game.told(fill(STAMPEDE.invited, { name: f.name, race: name }))
    }
    // It only ever begins earlier.
    if (T < 0 && start < heat.start) heat.start = start
    if (state === OUT) return heat.people.delete(from), invites()
    const had = heat.people.get(from)
    heat.people.set(from, { id: from, f, name: f.name, s: had?.s ?? null, done: state === DOWN ? value / 1000 : null, slot: state === IN ? value : had?.slot })
    invites()
    if (!had && mine && T < 0) {
      flash(fill(STAMPEDE.joined, { name: f.name }))
      tell(IN, mine.slot)
    }
  }

  /* ---------- the card at the start ---------- */
  const many = () => {
    const all = pals()
    return all.length === 1 ? fill(STAMPEDE.waiting.one, { name: all[0].name }) : fill(STAMPEDE.waiting.more, { n: all.length })
  }
  async function choose() {
    if (asked) return
    asked = true
    const best = kept(),
      star = RACERS[lineup(Math.floor(clock() / 600) + 1)[Math.floor(Math.random() * RIVALS.length)].id],
      waits = theirs(),
      text = [
        fill(STAMPEDE.about, { long: KM(event.long), drop: event.drop, n: RIVALS.length }),
        best && fill(STAMPEDE.best, { place: nth(best.place), time: clockOf(best.time, 1) }),
        waits ? many() : fill(STAMPEDE.watch, star),
      ],
      choices = [
        ...(waits ? [['join', STAMPEDE.join]] : []),
        ...(waits ? [] : [['now', STAMPEDE.now]]),
        ...(!waits && online() ? [['wait', STAMPEDE.wait]] : []),
        ['', STAMPEDE.notNow],
      ],
      how = await talk({ name, text: text.filter(Boolean).join(' '), choices })
    asked = false
    if (!how || api.on || going || game.busy()) return
    // Somebody may have opened one while this was read.
    if (theirs()) return enter()
    if (how === 'join') return game.told(STAMPEDE.tooLate)
    open(how === 'wait')
  }
  function open(waits) {
    const net = game.net()
    set(Math.max(0, Math.floor(clock())), game.seconds() + (waits ? LOBBY : SOON + 2), !net)
    enter(waits)
  }
  // Brings you to your place behind the others.
  async function enter(opened = false) {
    const it = heat,
      taken = new Set(pals().map((o) => o.slot))
    let slot = 0
    while (taken.has(slot)) slot++
    mine = { slot, next: 1, s: 0, best: 0, done: null, lost: 0, opened }
    until = 0
    card.hidden = true
    tell(IN, slot)
    const { s, w } = grid(lane, RIVALS.length + slot),
      p = spot(lane, s, w)
    going = true
    const there = await game.go(p.x, p.z, Math.atan2(p.ux, p.uz), 0).catch(() => false)
    going = false
    if (heat?.solo && heat === it) T = -SOON
    if (!there || !mine || !heat) return quit()
    if (T > LATE) {
      game.told(STAMPEDE.tooLate)
      return quit()
    }
    mine.at = p
    mine.s = mine.best = s
    counted = -1
    drawn = 0
    stage.flags(course, 1)
    bar.className = 'black event'
    bar.hidden = false
  }
  function quit() {
    if (!mine) return
    if (mine.done === null) tell(OUT)
    mine = null
    counted = -1
    grand.className = ''
    bar.hidden = true
    stage.flags(null)
  }

  /* ---------- on the way down ---------- */
  function flash(text, good = true) {
    flashed = performance.now() + 2600
    note.className = good ? 'split ahead' : 'split behind'
    write(note, text)
  }
  function count() {
    const n = Math.ceil(Math.max(0, -T))
    if (n === counted || n > COUNT) return
    counted = n
    const [big, number] = grand.children
    write(big, name)
    write(number, n ? String(n) : RACE.go)
    grand.className = n ? `on n${n}` : 'on go'
    ticked(n)
    if (!n) setTimeout(() => !counted && (grand.className = 'go'), 900)
  }
  // Whoever has lost their way goes on from where they had come to, and loses the time that it takes.
  async function back(s, why) {
    if (going) return
    going = true
    const p = spot(lane, Math.max(1, s), 0)
    const there = await game.go(p.x, p.z, Math.atan2(p.ux, p.uz), 5).catch(() => false)
    going = false
    if (!mine) return
    if (!there) return quit()
    mine.s = s
    mine.lost = dies = 0
    game.told(why)
  }
  function finish() {
    const t = (mine.done = Math.max(0, T)),
      place = heat.field.place(T, lane.finish, t, pals()),
      best = kept(),
      better = !best || place < best.place,
      faster = !best || t < best.time
    tell(DOWN, t * 1000)
    save('stampede', { ...load('stampede'), [area]: { place: better ? place : best.place, time: faster ? t : best.time } })
    bar.hidden = true
    stage.flags(null)
    game.puff()
    game.finished(better || place <= 3)
    until = performance.now() + AFTER * 1000
    card.className = 'event'
    const [head, big, line, , goals, foot] = card.children
    write(head, name)
    write(big, place === 1 ? STAMPEDE.won : fill(STAMPEDE.place, { place: nth(place), of: size() }))
    line.className = place <= 3 ? 'ahead' : ''
    write(line, place > 1 && place <= 3 ? `${STAMPEDE.podium} ${fill(STAMPEDE.done, { time: clockOf(t, 1) })}` : fill(STAMPEDE.done, { time: clockOf(t, 1) }))
    goals.replaceChildren()
    write(foot, !best ? fill(STAMPEDE.first, { race: name }) : better ? STAMPEDE.better : faster ? STAMPEDE.faster : fill(STAMPEDE.same, { place: nth(best.place), time: clockOf(best.time, 1) }))
    podium()
    card.hidden = false
    card.shown = until // so that no timed run puts it away
  }
  // The first three, and you. Some of them may still be on their way.
  function podium() {
    const all = heat.field
      .home(T)
      .map(([i, t]) => ({ name: heat.racers[i].words.name, t }))
      .concat(pals().filter((o) => o.done).map((o) => ({ name: o.name, t: o.done })), { name: STAMPEDE.you, t: mine.done, me: true })
      .sort((a, b) => a.t - b.t)
      .map((o, i) => ({ ...o, i }))
      .filter((o) => o.i < 3 || o.me)
    card.children[3].replaceChildren(
      ...all.map((o) => Object.assign(document.createElement('li'), { textContent: `${o.i + 1}. ${o.name} ${clockOf(o.t, 1)}`, className: o.me ? 'ahead' : '' })),
    )
  }
  // The place, and who is just in front.
  function board() {
    const { racers, field } = heat
    let next = null,
      last = null
    const look = (who, s) => {
      const d = s - mine.s
      if (d > 0 && (!next || d < next.d)) next = { who, d }
      if (d <= 0 && (!last || d > last.d)) last = { who, d }
    }
    for (const [i, o] of racers.entries()) {
      const s = field.gone(i, T),
        d = s - mine.s
      if (field.done(i, T) === null) look(o.words.name, s)
      // They have something to say when one of you passes the other.
      if (o.was && Math.sign(d) !== Math.sign(o.was) && Math.abs(d) < 10 && T > 6) speak(o, d > 0 ? 0 : 1)
      o.was = d
    }
    for (const o of pals()) if (!o.done && o.s !== null) look(o.name, o.s)
    const place = field.place(T, mine.s, null, pals().map((o) => ({ s: o.s ?? -1, done: o.done })))
    write(title, fill(STAMPEDE.place, { place: nth(place), of: size() }))
    write(time, clockOf(Math.max(0, T), 1))
    if (performance.now() < flashed) return
    note.className = ''
    const who = next && next.d < 200 ? fill(STAMPEDE.behind, { name: next.who, gap: Math.max(1, Math.round(next.d)) }) : !next && last && place === 1 ? fill(STAMPEDE.leads, { name: last.who, gap: Math.max(1, Math.round(-last.d)) }) : ''
    write(note, [who, fill(STAMPEDE.toGo, { far: KM(Math.max(10, lane.finish - mine.s)) })].filter(Boolean).join(', '))
  }
  function speak(o, what) {
    const now = performance.now()
    if (now < spoke) return
    spoke = now + 1500
    o.says = o.words.says[what]
    o.saysTo = now + 3200
  }
  // Whoever shouts something has their name over it. Nobody else has one, because there is enough to see.
  function names(now) {
    const racing = heat && mine && mine.done === null && !going,
      near = racing ? heat.racers.filter((o) => o.d < NEAR && o.saysTo > now).sort((a, b) => a.d - b.d) : []
    const used = []
    let k = 0
    for (const o of heat?.seen ? near : []) {
      const el = labels[k]
      if (!el) break
      write(el.lastChild, o.says)
      if (el.firstChild.data !== o.words.name) el.firstChild.data = o.words.name
      el.classList.add('says')
      // Two names in the same place could not be read, so the nearer one has it.
      const at = game.over(el, o.x, o.y + (o.p.down ? 1.2 : 2.3), o.z)
      if (!at || used.some((p) => Math.abs(p[0] - at[0]) < 70 && Math.abs(p[1] - at[1]) < 20)) continue
      used.push(at)
      k++
    }
    for (; k < labels.length; k++) labels[k].hidden = true
  }

  const offer = {
    label: STAMPEDE.button,
    words: fill(STAMPEDE.offer, { name }),
    when: () => (!mine || mine.done !== null) && !going && !asked && !talk.on && !game.busy(),
    act: choose,
  }
  use.offer('stampede', { ...offer, x: top.x, z: top.z, r: 22, rank: 1 })
  use.offer('stampede again', { ...offer, r: Infinity, fast: Infinity, rank: 5, words: fill(STAMPEDE.offer, { name }), when: () => offer.when() && until > performance.now() && !theirs(), act: () => open(false) })
  // An invitation holds wherever you are.
  function invites() {
    const all = pals(),
      who = all.length === 1 ? all[0].name : fill(STAMPEDE.several, { n: all.length })
    use.offer('stampede join', {
      ...{ r: Infinity, fast: Infinity, rank: -1, label: STAMPEDE.button, words: fill(STAMPEDE.joins, { who, name }) },
      when: () => offer.when() && !!theirs(),
      act: () => theirs() && enter(),
    })
  }

  const api = {
    lane,
    name,
    top,
    get on() {
      return !!mine && mine.done === null
    },
    get holds() {
      return !!mine && mine.done === null && (going || T < 0)
    },
    get told() {
      return until > performance.now()
    },
    get course() {
      return mine && mine.done === null ? course : undefined
    },
    // What to say while you wait, or nothing when it is about to begin.
    get hint() {
      return heat?.solo ? HINTS.start : mine?.opened && T < -SOON ? HINTS.startNow : ''
    },
    get state() {
      return { T, heat, mine, idle }
    },
    // The clock of the race, once for every picture. `still` is whether the world waits.
    tick(step, still) {
      dt = step
      const now = performance.now()
      if (heat) {
        if (!heat.solo) T = game.seconds() - heat.start
        else if (!still && !going) T += dt
        heat.field.ready(Math.max(0, T), 4)
        leads(now)
        for (const o of pals()) {
          if (!game.friends.has(o.id)) heat.people.delete(o.id)
          else if (o.f.p && T > 0 && o.done === null) o.s = along(lane, o.f.p.x, o.f.p.z, o.s).s
        }
        if (mine && !heat.solo && now - said > SAYS * 1000 && (mine.done === null || T - mine.done < 60)) tell(mine.done === null ? IN : DOWN, mine.done === null ? mine.slot : mine.done * 1000)
        // Once it is all over they walk back to the lift, when nobody looks.
        const far = heat.first ?? 0
        if (T > 0 && !far && heat.field.home(T).length === RIVALS.length) heat.first = T
        if ((far && T > far + 20) || T > 1100) if (!mine || mine.done !== null) (heat = null), (mine = null)
      }
      if (mine && mine.done !== null && until < now) mine = null
      if (!card.hidden && card.className === 'event') {
        if (until < now) card.hidden = true
        else if (mine && now - drawn > 500) (drawn = now), podium()
      }
      if (!mine || mine.done !== null || going) return
      if (T < 0) {
        count()
        if (now - drawn < 100) return
        drawn = now
        write(title, name)
        write(time, clockOf(Math.max(0, -T), 0))
        if (now < flashed) return
        note.className = ''
        const n = heat.people.size + 1
        return write(note, heat.solo || !heat.people.size ? (mine.opened ? fill(STAMPEDE.people.one, { bots: RIVALS.length }) : KM(event.long)) : fill(STAMPEDE.people.more, { n, bots: RIVALS.length }))
      }
      count()
      const at = along(lane, me.p.x, me.p.z, mine.s)
      mine.s = at.s
      if (at.off < 30) mine.best = Math.max(mine.best, at.s)
      mine.lost = at.off > spot(lane, at.s, 0).room + 30 ? mine.lost + dt : 0
      dies = game.dead() ? dies + dt : 0
      if (dies > 1.6) return void back(mine.best - 10, STAMPEDE.lost)
      if (mine.lost > 4) return void back(mine.best, STAMPEDE.lost)
      if (at.off < 40 && at.s > marks[mine.next] + 45 && mine.next < marks.length) return void back(marks[mine.next] - 15, STAMPEDE.missed)
      if (now - drawn > 100) (drawn = now), board()
    },
    // Holds the skier on their place until it begins.
    hold() {
      if (!mine || mine.done !== null || T >= 0) return false
      const { at } = mine
      if (at && !going) {
        me.p.x = at.x
        me.p.z = at.z
        me.yaw = Math.atan2(at.ux, at.uz)
      }
      me.p.y = world.height(me.p.x, me.p.z)
      me.v.set(0, 0, 0)
      me.deep = me.sink = me.rise = 0
      return true
    },
    step(_, from, to) {
      if (!mine || mine.done !== null || going || T < 0) return
      const f = through(event.gates[mine.next], ...from, ...to, WIDER)
      if (typeof f !== 'number') return
      if (++mine.next === event.gates.length) return finish()
      stage.flags(course, mine.next)
    },
    later: (gone) => void (until += until && gone),
    end(why) {
      if (!mine || (going && !why)) return
      if (mine.done !== null) return why || (mine = null)
      quit()
      if (why === 'gone') game.told(RACE.gone)
    },
    // Whoever is alone need not wait for the count, and whoever has opened it for others can begin before the time is up.
    press() {
      if (!mine || mine.done !== null || T >= 0) return false
      if (heat.solo) {
        if (!going) T = -0.001
      } else if (mine.opened && T < -SOON) {
        heat.start = game.seconds() + SOON
        T = -SOON
        tell(IN, mine.slot)
      }
      return true
    },
    // Everybody who skis in it, where they are now, or who waits behind the start. main.js draws them.
    racers() {
      const now = performance.now(),
        { x, z } = game.eye()
      signs.show(heat && (mine || T > -10) && T < 1000 ? (mine && mine.done === null ? mine.s : along(lane, x, z).s) : null, { x, z }, now)
      let it = heat
      if (heat) heat.seen = heat.field.knows(Math.max(0, T))
      if (!heat || (!heat.seen && T > 1)) {
        if (Math.hypot(top.x - x, top.z - z) > 700) return []
        const turn = Math.floor(clock() / 600)
        if (idle?.turn !== turn) idle = { turn, ...make(1, clock()) }
        it = idle
      }
      const t = it === heat ? T : -1
      for (const [i, o] of it.racers.entries()) {
        const was = o.p.down
        it.field.at(i, t, o.p)
        if (o.p.down && !was && mine && T > 3 && o.d < 40) speak(o, 2)
      }
      return it.racers
    },
    show: () => names(performance.now()),
    closed: (x, z) => !!heat && T > -8 && !heat.first && ground.has(cell(x, z)),
    // Those who watch it from the side, as long as they can be seen.
    watchers() {
      if (!heat || (!mine && T < -10) || T > 1000) return []
      const { x, z } = game.eye()
      stands ??= watchers(lane, world, game.looks)
      return stands.filter((o) => {
        if (Math.abs(o.x - x) > SEEN || Math.abs(o.z - z) > SEEN) return false
        stepsBack(o, me.p, dt)
        return true
      })
    },
    racer: (n) => heat?.racers[n - FIRST],
    heard,
    pack,
    again: signs.again,
  }
  return api
}
// A mountain has timed runs and one of these, and the skier can only be in one of them at a time. For the rest of the game they are one thing.
export const either = (runs, event) =>
  !event
    ? Object.assign(Object.create(null, Object.getOwnPropertyDescriptors(runs)), { tick() {}, racers: () => [], watchers: () => [], closed: () => false, racer() {}, heard() {}, pack() {}, again() {}, hint: undefined })
    : {
        event,
        get on() {
          return runs.on || event.on
        },
        get holds() {
          return runs.holds || event.holds
        },
        get told() {
          return runs.told || event.told
        },
        get course() {
          return runs.course || event.course
        },
        get hint() {
          return event.on ? event.hint : undefined
        },
        hold: (dt) => runs.hold(dt) || event.hold(),
        step(...all) {
          runs.step(...all)
          event.step(...all)
        },
        later(gone) {
          runs.later(gone)
          event.later(gone)
        },
        end(why) {
          runs.end(why)
          event.end(why)
        },
        press: () => runs.press() || event.press(),
        show() {
          runs.show()
          event.show()
        },
        ghost: runs.ghost,
        place: runs.place,
        ...{ tick: event.tick, racers: event.racers, watchers: event.watchers, closed: event.closed, racer: event.racer, heard: event.heard, pack: event.pack, again: event.again },
      }
