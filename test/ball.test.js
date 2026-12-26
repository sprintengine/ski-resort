import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aiming, FAR, fly, hand, HIT, LASTS, lead, PAUSE, pointed, sight, WIDELY } from '../public/ball.js'

let seed = 9
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  STEP = 1 / 120

test('a ball finds nearly everybody, however they turn', () => {
  for (const far of [6, 10, 20, FAR])
    for (const pull of [4, 9]) {
      let hits = 0
      const many = 400
      for (let i = 0; i < many; i++) {
        const speed = 5 + 20 * rnd(),
          off = (rnd() - 0.5) * 1.4,
          phase = rnd() * 6,
          to = { x: Math.sin(off) * far, y: 1, z: Math.cos(off) * far, vx: 0, vy: 0, vz: 0 },
          b = { x: 0.3, y: 1.6, z: 0, vx: Math.sin(off) * 30, vy: 2, vz: Math.cos(off) * 30, age: 0 }
        let way = (rnd() - 0.5) * 6
        for (let t = 0; t < LASTS; t += STEP) {
          way += (Math.sign(Math.sin(t * 2.5 + phase)) * pull * STEP) / speed
          to.vx = Math.sin(way) * speed
          to.vz = Math.cos(way) * speed
          to.x += to.vx * STEP
          to.z += to.vz * STEP
          if (fly(b, to, STEP) < HIT) {
            hits++
            break
          }
        }
      }
      assert.ok(hits > many * 0.99, `${hits} of ${many} from ${far} m`)
    }
})
test('one that is thrown at nobody falls like a stone', () => {
  const b = { x: 0, y: 1.5, z: 0, vx: 0, vy: 4, vz: 20, age: 0 }
  let t = 0
  for (; b.y > 0; t += STEP) assert.equal(fly(b, null, STEP), Infinity)
  assert.ok(t > 1 && t < 1.2 && Math.abs(b.z - 20 * t) < 0.01)
})
// Throws many balls with the dot `beside` metres next to somebody `far` away who goes in the direction `heading`, seen from the thrower, and
// says how many of them hit.
function dotted(far, heading, beside) {
  let hits = 0
  const many = 300
  for (let i = 0; i < many; i++) {
    const speed = 15 * rnd(),
      way = heading + (rnd() - 0.5) * 0.6,
      bend = (rnd() - 0.5) * 0.4, // radians a second that they turn, which the throw knows nothing about
      own = { x: (rnd() - 0.5) * 6, y: 0, z: 15 * rnd() },
      them = { who: 'a', x: 0, y: 1.15, z: far },
      eye = { x: 1.1, y: 3.3, z: -6.5 },
      // Behind them where they cross, because in front of them is where it should be thrown.
      dot = { x: them.x - (Math.sin(way) < -0.5 ? -beside : beside) + (rnd() - 0.5), y: them.y + (rnd() - 0.5), z: far },
      l = Math.hypot(dot.x - eye.x, dot.y - eye.y, dot.z - eye.z),
      along = { x: (dot.x - eye.x) / l, y: (dot.y - eye.y) / l, z: (dot.z - eye.z) / l },
      o = pointed(eye, along, [them], 6.5),
      vx = Math.sin(way) * speed,
      vz = Math.cos(way) * speed,
      from = { x: 0.4, y: 1.8, z: 0 },
      v = lead(from, own, (t) => (o ? { x: o.x + vx * t, y: o.y, z: o.z + vz * t } : dot)),
      b = { ...from, vx: v.x, vy: v.y, vz: v.z, age: 0 }
    for (let t = 0; t < LASTS && b.y > 0; t += STEP) {
      fly(b, null, STEP)
      them.x += Math.sin(way + bend * t) * speed * STEP
      them.z += Math.cos(way + bend * t) * speed * STEP
      if (Math.hypot(them.x - b.x, them.z - b.z) < WIDELY && Math.abs(them.y - b.y) < 1.1) {
        hits++
        break
      }
    }
  }
  return hits / many
}
test('with the dot on somebody a ball hits them without turning, and with the dot beside them it nearly never does', () => {
  for (const far of [8, 14, 20, 30])
    for (const [how, heading] of Object.entries({ right: Math.PI / 2, left: -Math.PI / 2, coming: Math.PI, going: 0 })) {
      const on = dotted(far, heading, 0),
        off = dotted(far, heading, 3)
      assert.ok(on >= 0.85, `${on} of those ${how} at ${far} m`)
      assert.ok(off < 0.15, `${off} with the dot beside those ${how} at ${far} m`)
    }
})
test('the dot is on nobody who is behind you, behind a wall or too far away', () => {
  const eye = { x: 0, y: 1, z: 0 },
    way = { x: 0, y: 0, z: 1 },
    who = (z, from, to) => pointed(eye, way, [{ who: 'a', x: 0.3, y: 1, z }], from, to)?.who
  assert.equal(who(20, 6), 'a')
  assert.equal(who(4, 6), undefined)
  assert.equal(who(20, 6, 15), undefined)
  assert.equal(who(60, 6), undefined)
  assert.equal(pointed(eye, way, [{ who: 'a', x: 1, y: 1, z: 20 }, { who: 'b', x: -0.2, y: 1, z: 25 }]).who, 'b', 'the one it is nearest to')
})
test('a hill hides whoever is behind it', () => {
  const height = (x, z) => (z > 8 && z < 12 ? 6 : 0)
  assert.ok(!sight(height, { x: 0, y: 1.5, z: 0 }, { x: 0, y: 1.2, z: 20 }))
  assert.ok(sight(() => 0, { x: 0, y: 1.5, z: 0 }, { x: 0, y: 1.2, z: 20 }))
})
const me = { x: 0, z: 0 },
  at = (who, x, z) => ({ who, x, y: 1, z }),
  yes = () => true
test('it looks for somebody by itself, and is sure after a moment', () => {
  const a = aiming()
  assert.equal(a.step(0.1, me, 0, [at('a', 0, FAR + 1), at('b', 2, -8)], yes), null, 'too far, and behind')
  const all = [at('a', 1, 20), at('b', 9, 20)]
  let got = a.step(0.1, me, 0, all, yes)
  assert.ok(got.who === 'a' && got.sure === 0)
  for (let i = 0; i < 4; i++) got = a.step(0.1, me, 0, all, yes)
  assert.equal(got.sure, 1)
  assert.equal(a.step(0.1, me, 0, [], yes), null, 'they have gone')
})
test('it does not swing between two who are as good as each other, and changes for somebody who is much better', () => {
  const a = aiming(),
    seen = new Set()
  for (let i = 0; i < 60; i++) seen.add(a.step(0.05, me, 0, [at('a', 1.5 + Math.sin(i), 18), at('b', -1.5 + Math.sin(i), 18)], yes).who)
  assert.equal(seen.size, 1)
  assert.equal(a.step(0.05, me, 0, [at('a', 9, 18), at('b', -9, 18), at('c', 0, 6)], yes).who, 'c')
})
test('whoever goes behind a tree for a moment is not let go, and for longer is', () => {
  const a = aiming(),
    all = [at('a', 0, 12)]
  for (let i = 0; i < 8; i++) a.step(0.1, me, 0, all, yes)
  assert.equal(a.step(0.3, me, 0, all, () => false).who, 'a')
  assert.equal(a.step(0.3, me, 0, all, () => false), null)
})
test('one key picks it up and throws it, and pressing early is not lost', () => {
  const h = hand(),
    run = (s, how) => {
      const said = []
      for (let t = 0; t < s; t += 0.02) said.push(h.step(0.02, how))
      return said.filter(Boolean)
    }
  assert.equal(h.arm(), null)
  h.go()
  assert.equal(h.arm().how, 'scoop')
  assert.deepEqual(run(1), ['got'])
  assert.ok(h.full)
  h.go()
  assert.deepEqual(run(1), ['throw'])
  assert.equal(h.how, '')
  // Two presses: it is thrown as soon as it can be, and not sooner than the server would believe.
  h.go()
  h.go()
  assert.deepEqual(run(PAUSE - 1.2), ['got'])
  assert.deepEqual(run(1), ['throw'])
  // A jump stops the picking up, and a fall knocks out what is in the hand.
  h.go()
  run(0.2, { can: false })
  assert.equal(h.how, '')
  h.go()
  run(1)
  run(1, { can: false })
  assert.ok(h.full, 'it is kept in the air')
  run(0.1, { has: false })
  assert.equal(h.how, '')
})
