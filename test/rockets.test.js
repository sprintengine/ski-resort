// The rocket skis: how they go, see `blastOff` in ski.js, and that no mountain is without them. hideout.test.js looks at each place.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { BLAST, blastOff, equip, newSkier, step } from '../public/ski.js'

const slope = (fall, piste = 1) => {
  const l = Math.hypot(1, fall)
  return { height: (x, z) => -z * fall, normal: () => [0, 1 / l, fall / l], piste: () => piste, wall: () => null }
}
const still = { turn: 0, forward: false, back: false, tuck: false }
// `yaw` 0 points down the hill, and PI straight up it.
function ski(world, input, seconds, { yaw = 0, speed = 0, rocket = true, heard = [], each } = {}) {
  const me = Object.assign(equip(newSkier(0, 0, world), 'ski'), { rocket, yaw })
  me.v.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed)
  for (let i = 0; i < seconds * 120; i++) {
    step(me, { ...still, ...input }, world, 1 / 120, (...e) => heard.push(e))
    each?.(me)
  }
  return me
}
test('down a hill they go about twice as fast as skis do by themselves', () => {
  for (const fall of [0.18, 0.25, 0.3]) {
    const [plain, fast] = [false, true].map((rocket) => ski(slope(fall), { rocket, forward: true }, 40, { rocket }).v.length())
    assert.ok(fast > 1.75 * plain && fast < 2.3 * plain, `${fall}: ${fast.toFixed(1)} against ${plain.toFixed(1)}`)
  }
  assert.ok(ski(slope(0.8), { rocket: true }, 30).v.length() < 60, 'the server takes nobody for a skier who is faster')
})
test('they go straight up a hill from a standstill, in deep snow too', () => {
  for (const [fall, piste] of [[0.2, 1], [0.5, 1], [0.5, 0], [0.9, 0]]) {
    const me = ski(slope(fall, piste), { rocket: true }, 8, { yaw: Math.PI })
    assert.ok(me.p.z < -70, `${fall} ${piste}: ${me.p.z.toFixed(0)}`)
    assert.ok(Math.abs(me.p.x) < 2)
  }
  const plain = ski(slope(0.9), { rocket: true, forward: true }, 8, { yaw: Math.PI, rocket: false })
  assert.ok(plain.p.z > -5, 'nobody does that without them')
})
test('nothing goes up a wall', () => {
  assert.equal(blastOff(0.98), 0)
  assert.ok(blastOff(0) === BLAST.flat && blastOff(-0.6) === BLAST.most)
})
test('the brake wins against them, and they do nothing without the skis', () => {
  assert.ok(ski(slope(0.1), { rocket: true, back: true }, 5, { speed: 20 }).v.length() < 2)
  assert.equal(ski(slope(0), { rocket: true }, 3, { rocket: false }).blast, 0)
})
test('they get round a bend at full speed, and stay on their feet', () => {
  const heard = [],
    me = ski(slope(0.2), { rocket: true, turn: 0.4 }, 2.5, { speed: 36, heard })
  assert.ok(Math.atan2(me.v.x, me.v.z) > 0.6, `${Math.atan2(me.v.x, me.v.z)}`)
  assert.ok(!heard.some(([what]) => what === 'crash'))
  assert.equal(heard.filter(([what]) => what === 'blast').length, 1)
})
test('over bumps they come back to the snow, and land on their feet', () => {
  const height = (x, z) => -z * 0.25 + 0.7 * Math.sin(z / 7),
    world = {
      height,
      normal: (x, z) => {
        const s = -(height(x, z + 0.5) - height(x, z - 0.5)),
          l = Math.hypot(1, s)
        return [0, 1 / l, s / l]
      },
      piste: () => 1,
      wall: () => null,
    },
    heard = []
  let air = 0
  ski(world, { rocket: true }, 12, { heard, each: (me) => (air += me.air / 120) })
  assert.ok(!heard.some(([what]) => what === 'crash'), JSON.stringify(heard.filter(([w]) => w === 'crash')))
  assert.ok(air < 10, `${air}`)
})

test('every mountain has one pair, in a small file of its own', async () => {
  const TOP = new URL('../public/rockets/', import.meta.url),
    { AREAS } = await import('../public/areas.js')
  assert.deepEqual(readdirSync(TOP).sort(), AREAS.map((a) => `${a.id}.json`).sort())
  for (const f of readdirSync(TOP)) {
    const at = JSON.parse(readFileSync(new URL(f, TOP), 'utf8'))
    assert.ok(at.length === 3 && at.every(Number.isFinite), f)
  }
})
