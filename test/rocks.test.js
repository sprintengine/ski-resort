// Bare rock, slopes that are too steep to climb, and the long way down from a cliff.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { blocks, firm, MOST, PLOT, shape, SHAPES } from '../public/blocks.js'
import { calm, DEADLY, fallen, newSkier, pitch, ROCK, rocky, step, topple, tumbled } from '../public/ski.js'
import { ragdoll } from '../public/skier.js'
import { drifts } from '../public/maps.js'
import { stone } from '../public/stone.js'
import { unpack } from '../public/unpack.js'
import { build } from '../public/world.js'
import * as THREE from 'three'

const still = { turn: 0, forward: false, back: false, tuck: false }
// Ground that only changes along z, which is the way that the skier faces.
const ground = (height, piste = 0) => ({
  height: (x, z) => height(z),
  normal(x, z) {
    const s = (height(z - 0.5) - height(z + 0.5)) / 1,
      l = Math.hypot(1, s)
    return [0, 1 / l, s / l]
  },
  piste: () => piste,
  wall: () => null,
})
function ski(world, input, seconds, speed) {
  const me = newSkier(0, 0, world),
    heard = []
  me.yaw = 0
  me.v.set(0, 0, speed)
  for (let i = 0; i < seconds * 120 && !heard.length; i++)
    step(me, { ...still, ...input }, world, 1 / 120, (what, _, why) => what === 'crash' && heard.push(why))
  return { me, why: heard[0] }
}
const tan = (degrees) => Math.tan(degrees / 57.2958)

test('you can pole up a gentle hill, but not up a steep one', () => {
  const up = (degrees) =>
    ski(
      ground((z) => z * tan(degrees)),
      { forward: true },
      6,
      0,
    ).me.p.z
  assert.ok(up(8) > 6 && up(20) > 2, `${up(8)} and ${up(20)}`)
  assert.ok(up(41) < 0.3 && up(45) < 0.3, `${up(41)} and ${up(45)}`)
})
test('skis do not hold on bare rock, and a run is never rock', () => {
  assert.equal(
    ski(
      ground((z) => -z * tan(54)),
      {},
      2,
      3,
    ).why,
    'rock',
  )
  assert.equal(
    ski(
      ground((z) => -z * tan(54), 1),
      {},
      1,
      3,
    ).why,
    undefined,
  )
  assert.equal(
    ski(
      ground((z) => -z * tan(44)),
      {},
      2,
      3,
    ).why,
    undefined,
    'steep snow',
  )
})
test('whoever skis into the foot of a wall comes to a stop there, and does not fall', () => {
  const { me, why } = ski(
    ground((z) => (z < 8 ? 0 : (z - 8) * tan(58))),
    {},
    6,
    9,
  )
  assert.equal(why, undefined)
  assert.ok(me.p.z < 12 && me.v.length() < 2, `${me.p.z} at ${me.v.length()}`)
})
test('over a high cliff there is no way back, and a jump that ends well is left alone', () => {
  const edge = (drop, below) => ground((z) => (z < 5 ? 0 : z < 6 ? -drop * (z - 5) : -drop - (z - 6) * tan(below)))
  assert.equal(ski(edge(80, 10), {}, 4, 12).why, 'drop')
  assert.equal(ski(edge(5, 25), {}, 3, 12).why, undefined)
})
// A body falls a little differently every time, and a test should not.
let seed = 11
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
// Goes over an edge at `speed`, down so many metres of wall and out onto a gentle slope below it, getting up again as the game lets them.
function over(high, degrees, speed, input = {}, shoved = '') {
  const long = high / tan(degrees),
    world = ground((z) => (z < 2 ? 0 : z < 2 + long ? -(z - 2) * tan(degrees) : -high - (z - 2 - long) * tan(12)))
  let me = newSkier(0, 0, world),
    doll = null,
    fatal = false
  me.v.set(0, 0, speed)
  for (let i = 0; i < 25 * 120; i++) {
    if (doll) {
      doll.step(1 / 120)
      const { x, z } = doll.hip,
        dead = tumbled(me, world, doll.hip, 1 / 120)
      if (fatal ? !doll.flail : dead) return 'dead'
      if (doll.since > 2.4 && doll.speed < 0.5 && !rocky(world, x, z)) {
        me.p.set(x, world.height(x, z), z)
        me.v.set(0, 0, 1)
        me.ground = null
        me.air = false
        calm(me)
        doll = null
      }
    } else {
      const heard = (what, _, why) => {
        if (what !== 'crash') return
        const o = new THREE.Object3D()
        o.position.copy(me.p)
        o.show = () => {}
        fatal = why === 'drop'
        doll = ragdoll(o, me.v.clone(), world, fatal)
        me.v.set(0, 0, 0)
      }
      // Somebody runs into them a metre before the edge.
      if (shoved && me.p.z > 1) {
        me.v.z += 6
        topple(me, 8, shoved, heard)
        shoved = ''
      } else step(me, { ...still, ...input }, world, 1 / 120, heard)
    }
  }
  return (doll?.hip || me.p).z > 2 + long ? 'alive' : 'never went over'
}
test('a wall is deadly by how high it is, however steep it is and however fast somebody goes over it', () => {
  for (const degrees of [58, 65, 75, 82])
    for (const speed of [3, 6, 12, 20])
      for (const input of [{}, { forward: true }, { tuck: true }]) {
        const at = `${degrees} degrees at ${speed} m/s with ${JSON.stringify(input)}`
        for (const high of [8, 14]) assert.notEqual(over(high, degrees, speed, input), 'dead', `${high} m, ${at}`)
        for (const high of [30, 60]) assert.notEqual(over(high, degrees, speed, input), 'alive', `${high} m, ${at}`)
        if (speed > 5) assert.equal(over(40, degrees, speed, input), 'dead', at)
      }
})
test('whoever is knocked or shoved over a cliff dies of it as anybody does who falls there', () => {
  for (const cause of ['body', 'ball'])
    for (const degrees of [65, 82])
      for (const speed of [6, 12]) {
        const at = `by a ${cause}, ${degrees} degrees at ${speed} m/s`
        assert.equal(over(40, degrees, speed, {}, cause), 'dead', at)
        assert.equal(over(8, degrees, speed, {}, cause), 'alive', at)
      }
})
test('rock counts on through a knock on the way, and only snow under the feet begins it again', () => {
  const wall = ground((z) => -z * 2),
    me = newSkier(0, 0, wall),
    go = (world, from, to, down) => {
      let dead = false
      for (let z = from; z <= to; z += 0.1) dead = fallen(me, world, { x: 0, z }, down(z), 1 / 60) || dead
      return dead
    }
  assert.equal(
    go(wall, 0, DEADLY / 2 - 0.5, () => false),
    false,
  )
  assert.ok(me.below > DEADLY - 2)
  assert.equal(
    go(wall, DEADLY / 2 - 0.4, DEADLY / 2 + 2, () => false),
    false,
    'it is the ground that kills',
  )
  assert.equal(
    go(wall, DEADLY / 2 + 2, DEADLY / 2 + 2.1, () => true),
    true,
  )
  me.ground = null
  go(
    ground(() => 0),
    0,
    5,
    () => true,
  )
  assert.equal(me.below, 0)
  // Somebody who flies across a deep gully comes to the other side of it as high as they were.
  const gully = ground((z) => -Math.max(0, 30 - Math.abs(z - 20) * 2))
  me.ground = null
  assert.equal(
    go(gully, 0, 40, (z) => z > 39.5),
    false,
  )
  assert.ok(me.below < 3, `${me.below}`)
})
test('a long jump down a steep run is not a cliff, and nobody gets up from a fall of forty metres onto flat snow', () => {
  const jump = ground((z) => (z < 5 ? 0 : -(z - 5) * tan(36)), 1),
    { why, me } = ski(jump, {}, 2.6, 22)
  assert.ok(why === undefined || why === 'fall', why)
  assert.equal(me.below, 0)
  assert.equal(
    ski(
      ground((z) => (z < 5 ? 0 : z < 13 ? -(z - 5) * 5 : -40), 1),
      {},
      5,
      25,
    ).why,
    'drop',
  )
})
test('the skis scrape and brake for a moment before they go', () => {
  const heard = [],
    world = ground((z) => -z * tan(54)),
    me = newSkier(0, 0, world)
  me.v.set(0, 0, 3)
  for (let i = 0; i < 120 && !heard.includes('crash'); i++) step(me, still, world, 1 / 120, (what) => heard.push(what))
  assert.ok(heard.indexOf('scrape') >= 0 && heard.indexOf('scrape') < heard.indexOf('crash'), heard.join())
})
test('no run is anywhere near as steep as rock', async () => {
  const world = build()
  // The shelf has a cliff beside it, and is a run all the same.
  for (const r of world.runs.slice(0, 3))
    for (const [x, z] of r.pts) if (Math.max(Math.abs(x), Math.abs(z)) < 1000) assert.ok(pitch(world.height, x, z) < ROCK * 0.85)
  const about = JSON.parse(readFileSync(new URL('../public/wengen/area.json', import.meta.url))),
    pieces = new Map()
  for (const { name, points } of about.runs)
    for (const [x, z] of points) {
      const [c, r] = [Math.floor((x - about.west) / 512), Math.floor((z - about.north) / 512)],
        key = `${c}_${r}`
      if (!pieces.has(key))
        pieces.set(key, await unpack(readFileSync(new URL(`../public/wengen/${key}.bin`, import.meta.url)), c, r, about))
      const s = pitch(pieces.get(key).height, x, z)
      assert.ok(s < ROCK * 0.85, `${name} at ${x} ${z}: ${s}`)
    }
})
test('loose blocks lie on bare rock and nowhere else, and at the same places for everybody', () => {
  const world = build()
  let many = 0
  for (let c = -20; c < 20; c++)
    for (let r = -20; r < 20; r++) {
      const all = blocks(world, c, r)
      assert.deepEqual(all, blocks(world, c, r))
      for (const [x, y, z, size, turn] of all) {
        many++
        // Its middle is sunk into the slope, so look for the place on the snow that it was put at.
        let near = false
        for (let a = -1; a <= 1; a += 0.25) for (let b = -1; b <= 1; b += 0.25) near ||= rocky(world, x + a * size, z + b * size)
        assert.ok(near, `${x} ${z}`)
        assert.ok(size >= 0.3 && size <= 2 && turn >= 0 && world.piste(x, z) < 0.3)
        assert.ok(y < world.height(x, z) + size, 'it does not hang in the air')
        assert.ok(x > (c - 0.1) * PLOT && x < (c + 1.1) * PLOT && z > (r - 0.1) * PLOT && z < (r + 1.1) * PLOT)
      }
    }
  assert.ok(many > 200, `${many}`)
})
test('there is room for all the blocks round you, even where everything is rock', () => {
  // The steepest ground there is: a wall as far as anybody can see.
  const wall = { height: (x) => x * 3, normal: () => [-0.95, 0.32, 0], piste: () => 0 },
    many = Array(SHAPES * 2).fill(0)
  assert.ok(rocky(wall, 5, 5))
  for (let c = -3; c <= 3; c++) for (let r = -3; r <= 3; r++) for (const b of blocks(wall, c, r)) many[shape(b)]++
  assert.ok(Math.min(...many) > 0 && Math.max(...many) <= MOST, `${many}`)
})
test('no blocks are laid out before the ground of the whole plot is there', () => {
  assert.ok(firm({}, 3, 4))
  assert.ok(firm({ sure: () => true }, 3, 4))
  assert.ok(!firm({ sure: (x, z) => x < 4 * PLOT || z < 5 * PLOT }, 3, 4))
})
test('whoever falls beats the air with their arms and legs until the ground comes, and stays in one piece', () => {
  const o = new THREE.Object3D()
  o.position.set(0, 60, 0)
  const doll = ragdoll(o, new THREE.Vector3(0, -5, 8), { height: () => 0, wall: () => null }, true)
  let shown
  o.show = (J) => (shown = J)
  let least = 9,
    most = -9
  for (let i = 0; i < 240; i++) {
    doll.step(1 / 120)
    doll.draw()
    const out = shown.hand[0].clone().sub(shown.chest)
    least = Math.min(least, out.dot(shown.face))
    most = Math.max(most, out.dot(shown.face))
    assert.ok(out.length() < 1.1, `${out.length()}`)
  }
  assert.ok(doll.flail && most - least > 0.4, `${most - least}`)
  for (let i = 0; i < 500; i++) doll.step(1 / 120)
  assert.ok(!doll.flail && doll.since > 0)
})
test('whoever skis onto ground that is painted as rock falls, and on the snow beside it they do not', () => {
  const wind = drifts(),
    painted = (degrees, piste = 0) => {
      const world = ground((z) => -z * tan(degrees), piste)
      return Object.assign(world, { stone: stone(world, wind, true) })
    },
    share = (degrees, piste) => {
      const w = painted(degrees, piste)
      let many = 0
      for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) many += w.stone(i * 7.3, j * 5.1)
      return many / 3600
    }
  assert.equal(share(36), 0)
  assert.ok(share(48) > 0.5 && share(60) > 0.7, `${share(48)} and ${share(60)}`)
  assert.equal(share(60, 1), 0, 'a run is never rock')
  // This is less steep than what skis slipped off before there was any paint to go by.
  assert.ok(!rocky(painted(48), 0, 0))
  assert.equal(ski(painted(48), {}, 4, 4).why, 'rock')
  assert.equal(ski(painted(36), {}, 2, 4).why, undefined)
})
