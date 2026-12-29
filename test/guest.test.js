import assert from 'node:assert/strict'
import test from 'node:test'
import * as G from '../public/guest.js'

const DT = 1 / 60,
  hill = (steep) => (x, z) => -steep * z
// Skis down in wide turns at `speed`, and Tim behind. `each` sees every picture.
function run({ speed = 8, seconds = 60, height = hill(0.25), wide = 14, each = () => {}, stop = Infinity }) {
  const g = G.newGuest(3, -4),
    me = { x: 0, z: 0, on: true, ride: false },
    said = []
  G.join(g, me.x, me.z)
  let along = 0
  for (let t = 0; t < seconds; t += DT) {
    if (t < stop) {
      along += speed * DT
      const was = { ...me }
      me.x = wide * Math.sin(along / 22)
      me.z += Math.sqrt(Math.max(0, (speed * DT) ** 2 - (me.x - was.x) ** 2))
    }
    const what = G.step(g, me, DT, height)
    if (what) said.push(what)
    each(g, me, t)
  }
  return { g, me, said, gap: Math.hypot(me.x - g.x, me.z - g.z) }
}
test('they stay behind you on your own way, without a jump and without a spin', () => {
  let last = null,
    far = 0,
    jump = 0,
    spin = 0,
    most = 0
  const way = []
  const { said, gap } = run({
    each(g, me, t) {
      way.push([me.x, me.z])
      far = Math.max(far, Math.hypot(me.x - g.x, me.z - g.z))
      most = Math.max(most, g.way.length)
      if (last && t > 2) {
        jump = Math.max(jump, Math.hypot(g.x - last.x, g.z - last.z))
        spin = Math.max(spin, Math.abs(g.yaw - last.yaw) / DT)
        const off = way.reduce((best, p) => Math.min(best, Math.hypot(p[0] - g.x, p[1] - g.z)), Infinity)
        if (t > 5) assert.ok(off < 1, `${off} m beside the way at ${t}`)
      }
      last = { ...g }
    },
  })
  assert.deepEqual(said, [])
  assert.ok(far < 45, `${far}`)
  assert.ok(gap > 4)
  assert.ok(jump < 0.2, `${jump}`)
  assert.ok(spin < 2.5, `${spin}`)
  assert.ok(most < 200)
})
test('when you stop, they stop behind you', () => {
  const { g, gap } = run({ stop: 20, seconds: 40 })
  assert.ok(gap > 4.5 && gap < 9.5, `${gap}`)
  assert.ok(g.v < 0.1)
})
test('they call when you are too quick for them, and not all the time', () => {
  let most = 0
  const { said } = run({ speed: 14, seconds: 45, each: (g) => (most = Math.max(most, g.way.length)) })
  assert.ok(said.length >= 1 && said.length <= 3 && said.every((s) => s === 'call'), said.join())
  assert.ok(most <= 1001)
})
test('they do not go over a cliff, and look for another way', () => {
  const height = (x, z) => (z < 100 ? -0.2 * z : z < 130 ? -20 - 1.6 * (z - 100) : -68 - 0.2 * (z - 130)),
    { g, said, me } = run({ height, seconds: 45 })
  assert.equal(said.filter((s) => s === 'steep').length, 1)
  assert.ok(g.z < 106, `${g.z}`)
  assert.ok(said.includes('round'))
  G.arrive(g)
  assert.equal(g.state, 'follows')
  const gap = Math.hypot(me.x - g.x, me.z - g.z)
  assert.ok(gap > 10 && gap < 45, `${gap}`)
})
test('left behind for long enough, they go with somebody else', () => {
  const g = G.newGuest(0, 0),
    me = { x: 0, z: 5, on: true, ride: false }
  assert.equal(G.step(g, { x: 900, z: 0, on: true }, 60, hill(0)), '', 'whoever has not met you yet waits')
  G.join(g, 0, 5)
  const wait = (more, seconds) => {
    const said = []
    for (let t = 0; t < seconds; t += 0.1) said.push(G.step(g, { ...me, ...more }, 0.1, hill(0)))
    return said.filter((s) => s === 'lost').length
  }
  assert.equal(wait({ on: false, ride: true }, 20), 0)
  assert.equal(wait({}, 2), 0)
  assert.equal(wait({ on: false, ride: true }, 25), 0, 'coming back is enough')
  assert.equal(wait({ x: 900, on: false }, 40), 1)
  assert.equal(g.state, 'lost')
})
test('a picture in which no time goes by, as behind the menu, leaves everything about them a number', () => {
  const { g, me } = run({ seconds: 10 })
  for (const dt of [0, DT]) {
    G.step(g, me, dt, hill(0.25))
    for (const k of ['x', 'z', 'yaw', 'v', 'lean', 'turn', 's']) assert.ok(Number.isFinite(g[k]), `${k} after ${dt}`)
  }
})
