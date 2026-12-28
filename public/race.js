// Timed runs as the player meets them: the sign, three, two, one, the clock, the gates, the finish and the ghost. course.js knows the
// rules and gates.js has what stands on the snow. The clock counts the time in which the skier moves, so a pause costs nothing.
import { clockOf, gap, newRun, track } from './course.js'
import { VERSION } from './courses.js'
import * as ghosts from './ghost.js'
import { settings } from './settings.js'
import { ticked } from './sound.js'
import { ACTIONS, fill, RACE } from './text.js'
import { use } from './use.js'

const BACK = 3, // metres before the first gate, where you wait
  GLIDE = 0.8, // seconds to get there
  COUNT = 3,
  AGAIN = 9, // seconds for which you can start over
  AWAY = 60 // metres from the start, after which nobody is starting any more
// Why a run ended before the finish, by the words of course.js.
const WHY = ['gate', 'lost', 'still', 'slow', 'gone']
const $ = (q) => document.querySelector(q)
const smooth = (t) => t * t * (3 - 2 * t)
// The page only has to lay itself out again when a word has changed.
const write = (el, text) => el.textContent !== text && (el.textContent = text)

// `game` is what this needs of the rest:
//   me          the skier            records   see records.js
//   go(x, z, yaw)  brings the skier to a place, in the dark if it is far. A promise, which is false when it did not work
//   busy()      whether something else has the skier, such as a lift
//   puff()      snow in the air      told(text)  a line at the bottom of the screen
export function racing(area, courses, stage, game) {
  const { me, records } = game,
    bar = $('#race'),
    [title, time, note] = bar.children,
    grand = $('#grand'),
    card = $('#result'),
    id = (course) => `run:${course.id}`,
    ghostName = (course) => `${area}/${course.id}`
  let run = null, // from the countdown until the finish
    wait = 0, // seconds that are left of the glide and the countdown
    glide = null,
    before = null, // the best run up to now, with its splits
    tape = null,
    shade = null, // where the ghost is at a time
    rode = 'ski', // and what it rides
    said = 0, // until when a split is shown, on the clock of the run
    written = -1,
    last = null, // the course that can be started over
    until = 0,
    going = false

  for (const course of courses) {
    const offer = {
      label: ACTIONS.raceButton,
      words: fill(course.name.includes(' to ') ? ACTIONS.raceFrom : ACTIONS.race, { run: course.name }),
      when: () => !run && !going && !(last && until > performance.now()),
      act: () => ready(course),
    }
    const [[x, z]] = course.gates
    use.offer(`course ${course.id}`, { ...offer, x: course.sign[0], z: course.sign[1], r: 13 })
    // Whoever stands right at the start need not go over to the sign.
    use.offer(`start ${course.id}`, { ...offer, x, z, r: 9, fast: 2 })
  }
  use.offer('course again', {
    ...{ r: Infinity, fast: Infinity, rank: 5, label: ACTIONS.againButton, words: ACTIONS.again },
    when: () => !run && !going && !!last && until > performance.now(),
    act: () => last && ready(last),
  })

  const hush = () => {
    card.hidden = true
    grand.className = ''
  }
  // Brings the skier to the start and begins to count.
  async function ready(course) {
    const [x, z, yaw] = course.gates[0],
      [X, Z] = [x - Math.sin(yaw) * BACK, z - Math.cos(yaw) * BACK]
    hush()
    last = null
    if (Math.hypot(me.p.x - X, me.p.z - Z) > 40 || game.busy()) {
      going = true
      const there = await game.go(X, Z, yaw).catch(() => false)
      going = false
      if (!there) return
      glide = null
    } else {
      const turn = Math.atan2(Math.sin(yaw - me.yaw), Math.cos(yaw - me.yaw))
      glide = { x: me.p.x, z: me.p.z, yaw: me.yaw, turn, X, Z }
    }
    run = newRun(course)
    wait = COUNT + (glide ? GLIDE : 0)
    before = records.best(id(course))
    tape = ghosts.recorder(course.gates[0])
    const data = before && ghosts.find(ghostName(course), VERSION, before.v)
    shade = data && ghosts.player(course.gates[0], data)
    rode = before?.m?.kind || 'ski'
    said = 0
    written = -1
    me.v.set(0, 0, 0)
    stage.flags(course, 0)
    write(title, course.name)
    bar.className = course.colour
    write(time, '0.0')
    note.className = ''
    write(note, before ? fill(RACE.best, { time: clockOf(before.v) }) : RACE.noBest)
    bar.hidden = false
    count()
  }
  let counted = 0
  function count() {
    const n = Math.ceil(Math.min(COUNT, wait)),
      [name, number] = grand.children
    if (n === counted) return
    counted = n
    write(name, run.course.name)
    write(number, n ? String(n) : RACE.go)
    grand.className = n ? `on n${n}` : 'on go'
    ticked(n)
    if (!n) setTimeout(() => !counted && (grand.className = 'go'), 900) // the name stays away while this fades
  }
  // Moves the skier while they are held. True as long as they are.
  function hold(dt) {
    if (!run || !(wait > 0)) return false
    const t = Math.max(0, wait - COUNT) / GLIDE
    if (glide) {
      const f = smooth(1 - t)
      me.p.x = glide.x + (glide.X - glide.x) * f
      me.p.z = glide.z + (glide.Z - glide.z) * f
      me.yaw = glide.yaw + glide.turn * f
    }
    me.p.y = game.height(me.p.x, me.p.z)
    me.v.set(0, 0, 0)
    // The sign stands in deep snow, and the start is on the run.
    const packed = Math.exp(-5 * dt)
    me.deep *= packed
    me.sink *= packed
    me.rise = 0
    wait -= dt
    if (wait > 0) return count(), true
    wait = 0
    count()
    return false
  }
  function over(why) {
    if (!why) last = null // they were taken somewhere else, and that is where they want to be
    if (!run) return
    const { course, next } = run
    run = null
    wait = counted = 0
    grand.className = ''
    bar.hidden = true
    stage.flags(null)
    if (!WHY.includes(why) || !next) return
    last = course
    until = performance.now() + AGAIN * 1000
    game.told(RACE[why])
  }
  function split(i, t) {
    const old = before?.m?.splits?.[i]
    said = run.t + 3
    if (old === undefined) {
      note.className = 'split'
      return write(note, clockOf(t))
    }
    note.className = t < old ? 'split ahead' : 'split behind'
    write(note, `${t < old ? '▼' : '▲'} ${gap(t - old)}`)
  }
  function finish(t) {
    const { course, splits } = run,
      { best, was } = records.done(id(course), t, { more: { splits, kind: me.kind } })
    if (best && !ghosts.keep(ghostName(course), VERSION, t, tape.done())) console.warn('There is no room for a ghost')
    run = null
    counted = 0
    bar.hidden = true
    last = course
    until = performance.now() + AGAIN * 1000
    stage.flags(null)
    stage.sign(course)
    game.puff()
    game.finished(best)
    const [name, big, line, list, place] = card.children
    write(name, course.name)
    write(big, clockOf(t))
    line.className = best ? 'ahead' : 'behind'
    write(line, was === undefined ? RACE.first : fill(best ? RACE.newBest : RACE.behind, { time: clockOf(Math.abs(was - t)) }))
    list.replaceChildren(
      ...splits.map((s, i) => {
        const li = document.createElement('li'),
          old = before?.m?.splits?.[i]
        li.append(clockOf(s))
        if (old !== undefined) {
          const d = Object.assign(document.createElement('span'), { textContent: gap(s - old), className: s < old ? 'ahead' : 'behind' })
          li.append(' ', d)
        }
        return li
      }),
    )
    write(place, '')
    card.hidden = false
    const mine = performance.now()
    card.shown = mine
    setTimeout(() => card.shown === mine && (card.hidden = true), AGAIN * 1000)
  }
  return {
    // Whether a run is being skied, or about to be.
    get on() {
      return !!run || going
    },
    get holds() {
      return going || (!!run && wait > 0)
    },
    // Whether the card with the time is on the screen.
    get told() {
      return !card.hidden
    },
    get course() {
      return run?.course
    },
    hold,
    // After every step of the skier, or of whoever has fallen: `from` and `to` are [x, z].
    step(dt, from, to) {
      if (!run || wait > 0) return
      const { course, next } = run
      if (!next) {
        const [x, z] = course.gates[0]
        if (Math.hypot(to[0] - x, to[1] - z) > AWAY) return over('start')
      }
      const e = track(run, dt, from, to)
      if (run.next) tape.add(run.t, me.p, me.yaw)
      if (!e) return
      if (e.over) return over(e.over)
      if (e.finish) return finish(e.finish)
      stage.flags(course, run.next)
      if (Number.isInteger(e.split)) split(e.split, run.splits[e.split])
    },
    // The game has stood still for so many milliseconds.
    later: (gone) => void (until += gone),
    // Ends the run, for one of the reasons at the top. Without one, something else has the skier now, and there is nothing to say.
    end: over,
    // The key that does everything goes past the countdown.
    press() {
      if (!run || !(wait > 0)) return false
      if (wait < COUNT) wait = 0.001
      return true
    },
    // Called for every frame.
    show() {
      if (!run?.next) return
      const n = Math.floor(run.t * 10)
      if (n === written) return
      written = n
      write(time, clockOf(run.t, 1))
      if (run.t < said) return
      note.className = ''
      write(note, `Gate ${run.next} of ${run.course.gates.length - 1}`)
    },
    // Where the ghost is now, for whoever draws the people.
    ghost() {
      const at = run?.next && shade && settings.get('game.ghost') ? shade(run.t) : null
      return at && { ...at, kind: rode }
    },
    // The shared board has answered: `r` has the places, or says that the time was not taken.
    place(r) {
      if (card.hidden || !last || r.c !== id(last)) return
      const text = r.no
        ? r.no === 'time'
          ? 'By the clock of the mountain it took longer, so this time is only kept here'
          : 'The mountain did not see all of it, so this time is only kept here'
        : r.all
          ? `${nth(r.all)} on the leaderboard`
          : r.day
            ? `${nth(r.day)} today on the leaderboard`
            : ''
      write(card.lastElementChild, text)
    },
  }
}
export const nth = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}`
