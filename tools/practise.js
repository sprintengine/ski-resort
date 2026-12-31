// Trains the racers of the races from the top to the bottom. They ski a race thousands of times with the physics of the game, each time a little
// differently, and keep whatever made them faster. That is an evolution strategy: nobody tells them where to brake or how to cut a corner. What they
// have learned goes into public/lines/<area>.js, and public/field.js skis by it.
//   node tools/practise.js elbrus            one mountain, which takes a minute or two
//   node tools/practise.js --all             all of them, as many at once as there are processors
//   node tools/practise.js elbrus --ledges   only look again for the ledges where they fall. This goes with --all too
//   node tools/practise.js elbrus --rounds 6 for longer. --jobs 2 leaves the other processors alone
// Run it for a mountain after tools/courses.js has changed its race, and for all of them after the way that people ski has changed in ski.js.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
// The ground is that of the area in AREAS, which has to be there before anything else is loaded.
if (process.argv[1] === fileURLToPath(import.meta.url) && !process.argv[2]?.startsWith('--')) process.env.AREAS = process.argv[2]
await import('../test/here.js')
await import('../courses.js')
const { EVENTS } = await import('../public/courses.js')

const DT = 1 / 60,
  THINKS = 3
const file = (id) => fileURLToPath(new URL(`../public/lines/${id}.js`, import.meta.url))

// The ground of a mountain and the way down its race, for whoever wants to ski it without the game.
export async function open(id) {
  const { along, lay, spot } = await import('../public/field.js'),
    [event] = EVENTS[id]
  if (id === 'home') {
    const world = (await import('../public/world.js')).build()
    return { event, world, lane: lay(event, { height: world.height, clear: world.clear }) }
  }
  if (process.env.AREAS !== id) throw new Error(`Begin this with AREAS=${id}`)
  const { world, bring, far, holds } = await import('../test/ground.js')
  const rough = lay(event, { height: far })
  // No tree stands on a run, see chunks.js.
  holds(400, (x, z) => {
    const { s, w, off } = along(rough, x, z)
    return off > 20 || Math.abs(w) > spot(rough, s, 0).room + 1.8
  })
  for (let s = 0; s < rough.long; s += 120) {
    const p = spot(rough, s, 0)
    await bring(p.x, p.z)
  }
  return { event, world, lane: lay(event, { height: far, clear: world.clear }) }
}

// Skis from one place to another, with nobody else there. The answer is how many seconds that took, with those that the falls cost.
//   from      { s, w, v }, or what `keeps` has kept of somebody on the way
//   likes     how far beside the line they are, and `nerve` how much of the speed they dare
export async function skier(id) {
  const { drill, newInput, put, steer, HANDS } = await import('../public/field.js'),
    { calm, newSkier, step, TURNS } = await import('../public/ski.js'),
    { along } = await import('../public/field.js'),
    { event, world, lane } = await open(id),
    ground = Object.create(world, { parks: { value: undefined } })
  const copy = (a) => ({ ...a, me: { ...a.me, p: a.me.p.clone(), v: a.me.v.clone(), n: a.me.n.clone(), left: a.me.left.clone(), since: { ...a.me.since }, kept: a.me.kept && { ...a.me.kept } }, input: { ...a.input } })
  const fresh = (s = lane.start - 4, w = 0, v = 0, kind = 'ski') => {
    const a = { me: Object.assign(newSkier(0, 0, world, kind), kind === 'ski' && { feel: TURNS }), input: newInput(), s, w }
    put(lane, world, a, s, w, v)
    return a
  }
  function run({ w: line, v: fast }, from, to, { likes = 0, nerve = 1, hands = HANDS[from.me.kind || 'ski'], keeps = null, every = 0, pushes = 0, report = null } = {}) {
    const a = copy(from),
      { me } = a
    let t = 0,
      falls = 0,
      off = 0,
      next = a.s,
      crash = null,
      stuck = 0
    for (let k = 0; a.s < to; k++) {
      if (t > 1500) return { t: 1e4, falls, off }
      if (keeps && a.s >= next) {
        keeps.push({ t, a: copy(a) })
        next += every
      }
      if (k % THINKS === 0) {
        const i = Math.max(0, Math.min(lane.n - 1, (a.s / 2) | 0)),
          v = me.v.length(),
          ahead = Math.min(lane.n - 1, i + (((4 + v * 0.6) / 2) | 0)),
          room = lane.room[i]
        steer(lane, a, Math.max(-room, Math.min(room, line[ahead] + likes * room + (pushes ? pushes * Math.sin(a.s / 17) : 0))), Math.min(fast[i], fast[ahead] + 2) * nerve, a.input, hands)
      }
      crash = null
      step(me, a.input, ground, DT, (what, how, cause) => what === 'crash' && (crash = cause))
      t += DT
      const at = along(lane, me.p.x, me.p.z, a.s),
        room = lane.room[Math.min(lane.n - 1, (at.s / 2) | 0)]
      report?.(a, at, t, crash)
      if (crash || at.off > room + 14) {
        falls++
        t += 7
        put(lane, world, a, Math.max(at.s, a.s) + 1, 0)
        Object.assign(me, calm(me))
      } else {
        a.s = at.s
        a.w = at.w
      }
      // The gates are wide, but whoever leaves the groomed snow has left the race.
      const over = Math.abs(a.w) - room
      if (over > 0) t += (off += over * DT) && over * DT * 0.6
      stuck = me.v.length() < 0.8 && t > 4 ? stuck + DT : 0
      if (stuck > 4) {
        falls++
        put(lane, world, a, a.s + 2, 0, 3)
        stuck = 0
      }
    }
    return { t, falls, off }
  }
  return { event, world, lane, run, fresh, copy, drill }
}

// A small random number round 0, always the same for the same seed.
export function dice(seed) {
  let h = seed >>> 0
  const one = () => {
    h = (h + 0x6d2b79f5) >>> 0
    let t = Math.imul(h ^ (h >>> 15), h | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Object.assign(() => Math.sqrt(-2 * Math.log(1 - one())) * Math.cos(2 * Math.PI * one()), { one })
}

export async function practise(id, { rounds = 3, tries = 44, plan = null, say = () => {} } = {}) {
  const { KNOT, unlearned, packed, learned } = await import('../public/field.js'),
    it = await skier(id),
    { lane, run, fresh, drill } = it,
    roll = dice(id.split('').reduce((n, c) => n * 31 + c.charCodeAt(0), 7)),
    WINDOW = 7, // knots that they work on at once, and
    AFTER = 200, // metres after those that also count, because speed is worth something
    // Alone, a little off the line as in a crowd, and bold.
    DAYS = [{}, { likes: 0.18, pushes: 0.5 }, { likes: -0.18, pushes: -0.5, nerve: 0.97 }]
  let best = plan || unlearned(lane)
  const whole = (p) => DAYS.map((day) => run(drill(lane, p), fresh(), lane.finish, day))
  const first = whole(best)
  say(`${id}: ${lane.long} m. Before: ${first.map((r) => `${r.t.toFixed(1)} s, ${r.falls} falls`).join('; ')}`)
  for (let round = 0; round < rounds; round++) {
    const wide = 1 / (1 + round * 0.7)
    // The way that they come into each window is kept, so that they need not begin at the top for every try.
    const from = DAYS.map((day) => {
      const keeps = []
      run(drill(lane, best), fresh(), lane.finish, { ...day, keeps, every: KNOT })
      return keeps
    })
    for (let k0 = (round % 2) * 3 - 3; k0 < best.length - 1; k0 += WINDOW - 2) {
      const a = Math.max(0, k0),
        b = Math.min(best.length - 1, k0 + WINDOW),
        s0 = Math.max(lane.start - 4, a * KNOT - 60),
        s1 = Math.min(lane.finish, b * KNOT + AFTER)
      if (s0 >= s1 - 20) continue
      const start = DAYS.map((day, d) => {
          const near = from[d].findLast((o) => o.a.s <= s0) || from[d][0]
          return near.a
        }),
        cost = (p) => {
          const how = drill(lane, p)
          return DAYS.reduce((sum, day, d) => sum + run(how, start[d], s1, day).t * (d ? 0.75 : 1.5), 0) / 3
        }
      let mean = best.map((o) => o.slice()),
        least = cost(mean),
        size = 0.35 * wide
      for (let n = 0; n < tries; n++) {
        const bump = a + roll.one() * (b - a), // most changes are to one place and what is round it
          broad = 0.6 + 2.4 * roll.one(),
          [dw, dk] = [roll() * size * 1.3, roll() * size],
          next = mean.map((o, k) => {
            if (k < a || k > b) return o
            const near = Math.exp(-(((k - bump) / broad) ** 2))
            return [Math.max(-1, Math.min(1, o[0] + dw * near)), Math.max(0.3, Math.min(2.2, o[1] + dk * near))]
          }),
          c = cost(next)
        if (c < least - 1e-4) [mean, least, size] = [next, c, Math.min(0.6, size * 1.25)]
        else size = Math.max(0.05, size * 0.955)
      }
      best = mean
    }
    best = learned(packed(best))
    say(`${id}: round ${round + 1}, ${whole(best).map((r) => `${r.t.toFixed(1)} s, ${r.falls} falls`).join('; ')}`)
  }
  return { plan: best, text: packed(best), times: whole(best), first }
}

// Where the whole field comes down one after the other, somebody who goes fast flies off a ledge and lands on the flat. Nobody who skis alone finds a
// way out of that by trying a little of everything, so here they all race, and every such place gets the speed at which the fewest of them fall.
const MANY = 9 // of the 39
export async function ledges(id, plan, say = () => {}) {
  const { KNOT, field } = await import('../public/field.js'),
    { lineup } = await import('../public/rivals.js'),
    { lane, world } = await open(id)
  // How a race on Hard goes: where they fell from the air, and when the first one was home.
  const race = () => {
    const it = field(lane, lineup(1), 1, 'black', { world, plan }),
      was = [],
      fell = []
    let t = 0
    for (; t < 700 && it.home(t).length < 39; t += 0.05) {
      it.ready(t)
      for (const a of it.all) {
        if (a.down && !was[a.i] && a.why === 'fall') fell.push(a.s)
        was[a.i] = a.down
      }
    }
    return { fell, first: it.home(t)[0]?.[1] ?? 1e3 }
  }
  const near = (fell, s) => fell.filter((o) => Math.abs(o - s) < 40).length
  plan.ledges = []
  let now = race()
  for (let n = 0; n < 4; n++) {
    const [s, many] = now.fell.map((o) => [o, near(now.fell, o)]).sort((a, b) => b[1] - a[1])[0] || [0, 0]
    if (many < MANY) break
    const had = plan.ledges
    let best = null
    for (const back of [2, 1])
      for (const most of [12, 9, 7]) {
        plan.ledges = [...had, [Math.max(0, Math.round(s / KNOT) - back), most]]
        const how = race(),
          cost = near(how.fell, s) + how.first / 10
        if (!best || cost < best.cost) best = { cost, how, ledges: plan.ledges }
      }
    say(`${id}: ${many} fell at ${s.toFixed(0)} m, now ${near(best.how.fell, s)}`)
    if (near(best.how.fell, s) > many / 2) {
      plan.ledges = had
      break
    }
    ;[plan.ledges, now] = [best.ledges, best.how]
  }
  return plan
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    value = (name, not) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : not),
    rounds = value('--rounds', 3)
  if (args.includes('--all')) {
    const left = Object.keys(EVENTS)
        .filter((id) => EVENTS[id]?.length)
        .sort((a, b) => EVENTS[b][0].long - EVENTS[a][0].long),
      bad = []
    await Promise.all(
      Array.from({ length: value('--jobs', availableParallelism()) }, async () => {
        for (let id; (id = left.shift()); )
          await new Promise((done) => spawn(process.execPath, [fileURLToPath(import.meta.url), id, '--rounds', rounds, ...args.filter((o) => o === '--ledges')], { stdio: 'inherit', env: { ...process.env, AREAS: id } }).on('exit', (code) => (code && bad.push(id), done())))
      }),
    )
    if (bad.length) throw new Error(`These went wrong: ${bad}`)
  } else {
    const [id] = args,
      { learned, packed } = await import('../public/field.js'),
      write = async (plan, words) => fs.writeFileSync(file(id), `${words}\nexport const line = '${packed(await ledges(id, plan, console.log))}'\n`)
    if (args.includes('--ledges')) await write(learned((await import(file(id))).line), fs.readFileSync(file(id), 'utf8').split('\n')[0])
    else {
      const { plan, times, first } = await practise(id, { rounds, say: console.log })
      fs.mkdirSync(fileURLToPath(new URL('../public/lines/', import.meta.url)), { recursive: true })
      await write(plan, `// What the racers have learned about this race, by tools/practise.js: ${first[0].t.toFixed(0)} seconds before and ${times[0].t.toFixed(0)} after.`)
    }
  }
}
