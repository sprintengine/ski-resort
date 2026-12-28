// Whoever is always there, and what you do for them: this joins the lists in people.js and jobs.js with the game. What somebody says is on
// the card of talk.js, folk.js draws them, and guest.js knows where somebody who follows you is. main.js gives it what it needs to know and
// calls `step` for every picture.
import * as THREE from 'three'
import * as clock from './clock.js'
import { folk } from './folk.js'
import * as guests from './guest.js'
import * as jobs from './jobs.js'
import { greeting, nextLight, peopleOf } from './people.js'
import { load, save } from './progress.js'
import { talk } from './talk.js'
import { use } from './use.js'

const HAT =
  '<svg viewBox="0 0 60 56" aria-hidden="true"><path fill="#ff5a2e" d="M10 40C8 18 18 10 30 10S52 18 50 40Z"/><path fill="none" stroke="#fff0da" stroke-width="3" stroke-linejoin="round" d="M12 30l6-7 6 7 6-7 6 7 6-7 6 7"/><path fill="#d8431c" d="M7 37q23-5 46 0 2 5 0 11-23 5-46 0-2-6 0-11z"/><path fill="none" stroke="#ff8a62" stroke-width="2" stroke-linecap="round" d="M14 40v7M21 39v8M28 38v9M35 38v9M42 39v8M48 40v6"/><circle cx="30" cy="8" r="7" fill="#fff0da"/></svg>'
const YES = { carry: 'I will take it', find: 'I will look for it', guide: 'I will find him', tell: 'I will tell him' },
  ROLE = { carry: 'Carry', find: 'Find', guide: 'Show the way', tell: 'Tell' }
const minutes = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
// How far a place is from the line between two others, seen from above.
const aside = ({ x, z }, a, b) => {
  const [dx, dz] = [b.x - a.x, b.z - a.z],
    t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t)
}
const V = () => new THREE.Vector3(),
  mix = (a, b, t) => a + (b - a) * t

// `me` is the skier, `hero()` their body and `worn()` their look. `seconds()` is the clock, `alone()` whether it is yours, and `wait(sec)`
// lets that much of it pass in the dark. `racing()` is whether a run is being timed, `riding()` whether a lift has you, and `off()` is
// 'air' or 'down' for somebody who is in the air or lies in the snow. `tell` puts words on the screen, `cheer` is the sound for something
// that is done, `lying(words)` says something while you lie in the snow, `give(hat)` puts something on the skier, and `seen(x, z)` says whether somebody there would be noticed. `signs` are the
// signposts, as { x, z }.
export async function errands({ area, scene, world, breathe, me, hero, worn, seconds, alone, wait, racing, riding, off, tell, lying, cheer, give, seen, signs = [] }) {
  const people = peopleOf(area),
    list = jobs.jobsOf(area),
    benches = list.filter((j) => j.to.note !== undefined || j.note).map((j) => j.to),
    there = await folk(scene, world, people, { benches, breathe }),
    height = (x, z) => world.height(x, z)
  let book = load('jobs'),
    now = jobs.resume(list, book.now, seconds()),
    guest = null,
    talks = null, // who is talking
    hellos = 0,
    down = false, // whether they lay in the snow in the last picture
    kept = 0, // seconds since it was written down
    close = false // whether they have come to where they must look for themselves
  const jobOf = (s) => s && list.find((j) => j.id === s.id),
    note = () => save('jobs', (book = { ...book, now: jobs.kept(now, seconds()) || undefined })),
    lay = () => {
      const job = jobOf(now)
      if (now?.stage === 'go' && job.kind === 'find') there.lay(job.item, ...job.spots[now.spot])
      else there.lay(null)
    }
  lay()
  const ways = { x: 0, z: 0, y: 0, on: true, ride: false }

  function begin(job) {
    now = jobs.start(job, seconds(), Math.floor(Math.random() * 97))
    guest = job.guest ? guests.newGuest(job.guest.x, job.guest.z, job.guest.yaw) : null
    close = false
    lay()
    note()
    tell(job.on, 9000)
  }
  // Whoever has followed you stays where they are, until nobody is there to see them go.
  function drop() {
    now = null
    if (guest?.state === 'lost') guest = null
    if (guest) Object.assign(guest, { state: 'waits', v: 0, lean: 0 })
    lay()
    note()
  }
  // It is done. The answer is what there is to say, and whether something was given.
  function done(job) {
    const had = new Set(stamps().filter((s) => s.has).map((s) => s.id)),
      hat = book.hat,
      out = jobs.outcome(job, now, seconds())
    book = jobs.finish(book, job, out)
    drop()
    cheer(out.star)
    const stamp = stamps().find((s) => s.has && !had.has(s.id)),
      gift = !hat && book.hat
    if (gift) give(true)
    return {
      ...{ text: out.text, gift },
      more: gift
        ? 'You have a woolly hat. You can change it under Character in the menu'
        : stamp
          ? `A new stamp in the sketchbook: ${stamp.name}`
          : out.star
            ? `${job.name}, in ${minutes(out.took)}. That was quick`
            : '',
    }
  }
  const stamps = () => jobs.stamps(list, book)

  async function say(name, id, text, choices, icon) {
    talks = id
    api.with = null
    const answer = await talk({ name, text, choices, icon })
    talks = null
    return answer
  }
  // Somebody has stopped beside a person, and either of them begins.
  async function meet(who) {
    if (talk.on) return
    const job = jobOf(now),
      hour = clock.hourAt(seconds()),
      shut = !clock.liftOpen(seconds()),
      goal = job && jobs.goal(job, now, people)
    if (job && now.stage === 'back' && goal.name === who.name) {
      const { text, more, gift } = done(job)
      await say(who.name, who.id, text, [['', gift ? 'Thank you' : 'You are welcome']], gift ? HAT : '')
      if (more) tell(more, 6000)
      return
    }
    if (job?.from === who.id) {
      if ((await say(who.name, who.id, job.on, [['', 'On my way'], ['drop', 'I cannot do it today']])) === 'drop') drop()
      return
    }
    const wish = !job && jobs.wants(list, book, who.id, hour, shut),
      stove = who.stove && !job && alone() && nextLight(seconds(), clock.hourAt),
      ask = () => say(who.name, who.id, wish.job.ask, [['take', YES[wish.job.kind]], ...(stove && !wish.again ? [['stove', stove.text]] : []), ['', 'Not today']])
    let answer
    if (wish && !wish.again) answer = await ask()
    else {
      const all = who.stove && !job && !alone() && hellos % 3 === 2 ? 'The day belongs to everybody today.' : greeting(who, hour, hellos)
      hellos++
      answer = await say(who.name, who.id, all, [...(wish ? [['ask', 'Is there anything to do?']] : []), ...(stove ? [['stove', stove.text]] : []), ['', 'See you later']])
      if (answer === 'ask') answer = await ask()
    }
    if (answer === 'take') begin(wish.job)
    else if (answer === 'stove') {
      const { wait: long } = nextLight(seconds(), clock.hourAt)
      if (await wait(long)) tell(`It is ${clock.face(clock.hourAt(seconds()))}. ${who.name} has kept your cup warm`)
    }
  }
  for (const who of people)
    use.offer(`talk ${who.id}`, {
      ...{ x: who.x, z: who.z, r: 5, fast: 4, label: 'Talk', words: `talk to ${who.name}` },
      when: () => !racing() && !talk.on,
      act: () => meet(who),
    })

  // What has happened to the job in this picture.
  async function happens(what) {
    const job = jobOf(now)
    if (what === 'found') {
      lay()
      note()
      cheer(false)
      const { name } = jobs.goal(job, now, people)
      tell(`${job.found}. Take it to ${name}`, 8000)
    } else if (what === 'lost') {
      drop()
      tell(job.lost, 8000)
    } else if (what === 'met') {
      await say(job.guest.name, 'guest', job.met, [['', 'Come with me']])
      if (now?.id !== job.id) return
      now.at = seconds()
      guests.join(guest, me.p.x, me.p.z)
      note()
      tell(`${job.guest.name} is not fast. Look round now and then`, 7000)
    } else if (what === 'there') {
      const who = job.to.person && people.find((p) => p.id === job.to.person)
      if (who) return meet(who)
      const { text, more, gift } = done(job)
      if (gift || job.guest) await say(job.guest.name, 'guest', text.replace(/([^.])$/, '$1.'), [['', gift ? 'Thank you' : 'Goodbye, Tim']], gift ? HAT : '')
      else tell(`${job.note}: “${text}.”`, 9000)
      if (more) setTimeout(() => tell(more, 6000), gift || job.guest ? 0 : 6500)
    }
  }
  const SAYS = { call: 'Wait for me!', steep: 'Not down there, please. I will find another way.' }
  // How Tim stands on the snow, in the words of the crowd.
  const shape = { ...{ x: 0, y: 0, z: 0, yaw: 0, n: [0, 1, 0], kind: 0, goofy: false, side: 1 }, p: { pull: 0, crouch: 0.3, plough: 0, slip: 0, brake: 0, still: 0, down: 0, speed: 0 } }
  // All of them as the snowballs and whoever runs into them see them, in the words of the crowd.
  const solid = there.all.map(
      (o) =>
        (o.as = {
          ...{ ...o.who, y: 0, out: true, p: { yaw: o.who.yaw, skid: 0, speed: 0, pull: 0, crouch: 0.07, still: 0, down: 0 } },
          rock: (much) => (o.shaken = Math.max(o.shaken, much)),
        }),
    ),
    tim = {
      as: shape, // whom the crowd draws
      ...{ id: 'guest', out: true, x: 0, y: 0, z: 0, p: { yaw: 0, skid: 0, speed: 0, down: 0 } },
      splat: 'Is that how one says hello up here?',
      rock: (much) => (shape.shaken = Math.max(shape.shaken || 0, much)),
    },
    around = []
  let slid = null // how far Tim has slid in a fall
  const api = {
    get on() {
      return talk.on
    },
    // Those of them who are close to a place, `tim` among them while he is there.
    near(x, z) {
      around.length = 0
      for (const o of solid)
        if (Math.hypot(o.x - x, o.z - z) < 60) {
          if (!o.fall) o.y = world.height(o.x, o.z)
          around.push(o)
        }
      if (guest && guest.state !== 'lost' && Math.hypot(guest.x - x, guest.z - z) < 60) {
        Object.assign(tim, { x: guest.x, y: world.height(guest.x, guest.z), z: guest.z, name: 'Tim' })
        tim.p.yaw = guest.yaw
        tim.p.speed = guest.v
        tim.p.down = shape.p.down
        around.push(tim)
      }
      return around
    },
    // `body` is where you are, also in a fall, and `eye` where the picture is seen from.
    step(body, eye, dt, falls) {
      const job = jobOf(now),
        fallen = off() === 'down'
      there.step(body, eye, dt, talks, falls)
      there.carry(job?.kind === 'carry' ? job.item : null, hero(), worn().bag)
      if (fallen && !down) {
        if (now) now.falls++
        const who = api.near(body.x, body.z).find((p) => Math.hypot(p.x - body.x, p.z - body.z) < 2.6)
        if (who) {
          who.rock(1)
          lying(who === tim ? 'Tim: I thought that you knew the way.' : `${who.name}: That is one way to arrive.`)
        }
      }
      down = fallen
      // Tim goes on from where he gets up.
      if (shape.fall) slid = [shape.fall.x, shape.fall.z]
      else if (slid) {
        if (guest) Object.assign(guest, { x: guest.x + slid[0], z: guest.z + slid[1] })
        slid = null
      }
      if (guest && now?.stage === 'back' && !shape.fall) {
        Object.assign(ways, { x: body.x, y: body.y, z: body.z, on: !off() && !riding(), ride: riding() })
        const said = guests.step(guest, ways, dt, height)
        if (SAYS[said]) tell(`${job.guest.name}: ${SAYS[said]}`, 4500)
        if (said === 'round') {
          const to = guests.behind(guest)
          if (!seen(guest.x, guest.z) && !seen(to[0], to[1])) guests.arrive(guest)
        }
      }
      if (!now && guest && !talk.on && Math.hypot(guest.x - body.x, guest.z - body.z) > 50 && !seen(guest.x, guest.z)) guest = null
      if (!job || talk.on || racing()) return
      const s = seconds()
      if ((kept += dt) > 20) {
        kept = 0
        note()
      }
      const at = { x: body.x, z: body.z, sec: s, speed: me.v.length(), busy: riding() || !!off(), riding: riding(), shut: !clock.liftOpen(s), gap: guest && now.stage === 'back' ? guests.gapOf(guest, body) : '' },
        what = jobs.step(job, now, at, people)
      if (what) return void happens(what)
      const goal = jobs.goal(job, now, people)
      if (goal.about && !close && Math.hypot(goal.x - body.x, goal.z - body.z) < goal.r) {
        close = true
        tell('It must be somewhere here', 5000)
      }
    },
    // Where there is something to go to, as names that hang in the picture.
    marks() {
      const job = jobOf(now)
      if (!job) return []
      const goal = jobs.goal(job, now, people),
        out = [],
        near = Math.hypot(goal.x - me.p.x, goal.z - me.p.z)
      if (!goal.about || near > goal.r) out.push({ id: 'goal', name: goal.name, x: goal.x, z: goal.z, up: 3.1 })
      if (guest && now.stage === 'back' && guest.state !== 'lost' && Math.hypot(guest.x - me.p.x, guest.z - me.p.z) > 40) out.push({ id: 'guest', name: job.guest.name, x: guest.x, z: guest.z, up: 2.4 })
      return out
    },
    // Whoever follows you, for the crowd to draw, or nobody.
    guest() {
      if (!guest || guest.state === 'lost') return null
      const { yaw, lean } = guest,
        { p, fall } = shape,
        [x, z, v] = [guest.x + (fall?.x || 0), guest.z + (fall?.z || 0), fall ? 0 : guest.v],
        moves = Math.min(1, v / 2)
      p.pull = lean * 1.6
      p.plough = 0.75 * moves
      p.crouch = 0.1 + 0.22 * moves
      p.speed = v
      return Object.assign(shape, { x, z, yaw, y: world.height(x, z), n: world.normal(x, z) })
    },
    // A break has let `sec` go by, which nobody holds against you.
    rested(sec) {
      if (now) now.at += sec
    },
    // The map has taken you somewhere.
    went() {
      if (now) now.went = true
    },
    // From where two people who talk are looked at: from the side, so that both are in the picture. False when nobody talks.
    view(eye, at, dt) {
      const who = talks && (talks === 'guest' ? guest : people.find((p) => p.id === talks))
      api.close += ((who ? 1 : 0) - api.close) * (1 - Math.exp(-(who ? 5 : 7) * dt))
      if (who && api.with !== who) {
        api.with = who
        const x = (who.x + me.p.x) / 2,
          z = (who.z + me.p.z) / 2,
          y = Math.max(world.height(who.x, who.z), me.p.y),
          line = Math.atan2(who.x - me.p.x, who.z - me.p.z),
          low = Math.max(0, Math.min(1, (720 - innerHeight) / 330)), // on a phone the card takes half of the picture
          far = 3.3 + 0.8 * low + 0.55 * Math.hypot(who.x - me.p.x, who.z - me.p.z)
        // On whichever side nothing is in the way, over your shoulder.
        const from = [2.35, -2.35, 1.6, -1.6, 0.9, -0.9].map((a) => V().set(x + Math.sin(line + a) * far, 0, z + Math.cos(line + a) * far))
        for (const p of from) p.y = Math.max(y + 1.75, world.height(p.x, p.z) + 1)
        const to = V().set(mix(x, who.x, 0.35), y + 0.62 - 0.87 * low, mix(z, who.z, 0.35))
        // A signpost is only drawn, so the houses know nothing about it.
        const clear = (p) => !signs.some((s) => aside(s, to, p) < 1.8),
          free = from.find((p) => world.sight(to, p) >= 0.99 && clear(p)) || from[0]
        Object.assign(api, { from: free, to })
      }
      if (!who && api.close < 0.01) return void ((api.with = null), (api.close = 0))
      if (!api.with) return
      const k = api.close * api.close * (3 - 2 * api.close)
      eye.lerp(api.from, k)
      at.lerp(api.to, k)
    },
    close: 0,
    with: null,
    list: () => {
      const out = there.list()
      if (guest && guest.state !== 'lost') out.push({ kind: 'person', id: 'guest', name: 'Tim', p: [guest.x, world.height(guest.x, guest.z) + 0.95, guest.z], tall: 1.75 })
      return out
    },
    stamps,
    get hat() {
      return !!book.hat
    },
    // A page for the menu: what you are doing, what you have done, and who might have something to ask.
    page() {
      const job = jobOf(now),
        row = (name, what, points = '', act) => ({ name, what, points, keys: [], touch: [], pad: [], act }),
        of = (id) => people.find((p) => p.id === id),
        isDone = list.filter((j) => jobs.isDone(book, j.id)),
        rest = people.filter((p) => list.some((j) => j.from === p.id && !jobs.isDone(book, j.id) && j !== job))
      if (!people.length) return [{ title: 'Nobody has anything to do here', note: 'There are no huts and no lifts on this mountain. The people with jobs are on the others.', moves: [] }]
      return [
        job && { title: 'Now', note: '', moves: [row(job.name, now.stage === 'go' || job.kind !== 'find' ? job.on : `${job.found}. Take it to ${jobs.goal(job, now, people).name}.`, '', { text: 'Leave it for today', does: drop })] },
        rest.length && { title: job ? 'Afterwards' : 'Somebody to talk to', note: 'Stop beside them. They stand by a pole with an orange pennant.', moves: rest.map((p) => row(p.name, `${p.at[0].toUpperCase()}${p.at.slice(1)}`)) },
        isDone.length && {
          title: 'Done',
          note: 'They will ask you again, if you like.',
          moves: isDone.map((j) => {
            const { n, best, star } = book.done[j.id]
            return row(j.name, `${ROLE[j.kind]}, for ${of(j.from).name}${n > 1 ? `, ${n} times` : ''}`, j.par ? `${star ? '★ ' : ''}${minutes(best)}` : '')
          }),
        },
      ].filter(Boolean)
    },
    // Handles for the tests and for the browser's console.
    now: () => now,
    guestIs: () => guest,
    begin: (id) => begin(list.find((j) => j.id === id)),
    meet: (id) => meet(people.find((p) => p.id === id)),
    folk: there,
  }
  return api
}
