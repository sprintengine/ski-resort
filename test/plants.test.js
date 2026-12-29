// Pole plants: when a turn gets one, and what the body does with it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newPlants, plant } from '../public/plants.js'
import { joints } from '../public/riders.js'
import { bump } from '../public/slope.js'

const DT = 1 / 60,
  hill = (degrees) => (x, z) => -z * Math.tan((degrees * Math.PI) / 180),
  moguls = (x, z) => bump({ bumps: 'moguls', size: 1 }, x, z - 600) - z * 0.1
// Skis for some seconds. `does(t)` is what is asked for at a time, and the answer has the most that each pole reached and how often it touched.
function ski(height, does, seconds = 1.5) {
  const plants = newPlants(),
    out = { much: [0, 0], touched: [0, 0] }
  for (let t = 0; t < seconds; t += DT) {
    const was = plants.poles.map((p) => p.t)
    plant(plants, { x: 2, z: t * 10, speed: 10, turn: 0, ...does(t) }, height, DT)
    plants.poles.forEach((p, i) => {
      if (was[i] < 1 && p.t >= 1) out.touched[i]++
      out.much[i] = Math.max(out.much[i], p.much)
    })
  }
  return out
}
const left = () => ({ turn: 1 })

test('a turn on a steep run plants the pole on its inside once, and one on a gentle run none', () => {
  const steep = ski(hill(30), left, 3)
  assert.deepEqual(steep.touched, [0, 1])
  assert.ok(steep.much[1] > 0.8)
  assert.deepEqual(ski(hill(30), () => ({ turn: -1 })).touched, [1, 0])
  assert.deepEqual(ski(hill(6), left).touched, [0, 0])
  const [blue, red] = [16, 23].map((d) => ski(hill(d), left).much[1])
  assert.ok(blue < red && red < steep.much[1], `${blue} ${red}`)
})
test('turns one after another plant one pole and then the other', () => {
  assert.deepEqual(ski(hill(30), (t) => ({ turn: Math.floor(t / 0.8) % 2 ? -1 : 1 }), 4.8).touched, [3, 3])
})
test('moguls, a double tap and a triple tap ask for it on gentle ground too, and a long carve asks for less', () => {
  assert.ok(ski(moguls, left).much[1] > 0.4)
  const flick = (sharp) => (t) => ({ turn: t < 0.1 ? 1 : 0, flick: Math.max(0, t < 0.05 ? 0 : 0.38 - t), sharp })
  const [two, three] = [0, 1].map((sharp) => ski(hill(6), flick(sharp)))
  assert.deepEqual([two.touched, three.touched], [[0, 1], [0, 1]])
  assert.ok(three.much[1] > two.much[1] && two.much[1] > 0.4)
  assert.ok(ski(hill(30), () => ({ turn: 1, carves: true })).much[1] < 0.5)
})
test('nobody plants a pole while their hands are busy or they hardly move', () => {
  assert.deepEqual(ski(hill(30), () => ({ turn: 1, free: false })).touched, [0, 0])
  assert.deepEqual(ski(hill(30), () => ({ turn: 1, speed: 1 })).touched, [0, 0])
})
test('the hand reaches forward, the tip stands in the snow, and the weight comes forward', () => {
  for (const crouch of [0.1, 0.3, 0.6])
    for (const roll of [-0.4, 0, 0.4])
      for (const i of [0, 1]) {
        const at = (t, much = 1) => joints({ crouch, roll, lean: roll, plants: [0, 1].map((k) => (k === i ? { t, much } : { t: 3, much: 0 })) }),
          plain = joints({ crouch, roll, lean: roll }),
          what = `${crouch} ${roll} ${i}`,
          touch = at(1),
          over = (J) => J.tip[i].y + J.tip[i].x * Math.tan(roll)
        assert.ok(touch.hand[i].z > plain.hand[i].z + 0.1, `${what}: the hand is at ${touch.hand[i].z}, and was at ${plain.hand[i].z}`)
        assert.ok(touch.hip.z > plain.hip.z + 0.1 && touch.head.z > plain.head.z + 0.15, what)
        assert.ok(touch.tip[i].z > touch.hand[i].z, `${what}: the tip is behind the hand`)
        let was = null
        for (let t = 0; t <= 3; t += 0.05) {
          const J = at(t)
          assert.ok(over(J) > -0.09, `${what} ${t.toFixed(2)}: the tip is ${over(J)} under the snow`)
          if (t >= 1 && t <= 2) assert.ok(over(J) < 0.09, `${what} ${t.toFixed(2)}: the tip is ${over(J)} over the snow`)
          assert.ok(Math.abs(J.tip[i].distanceTo(J.hand[i]) - 1.1) < 1e-6)
          assert.ok(J.shoulder[i].distanceTo(J.elbow[i]) < 0.31 && J.elbow[i].distanceTo(J.hand[i]) < 0.31, what)
          if (was) assert.ok(J.hand[i].distanceTo(was) < 0.2, `${what} ${t.toFixed(2)}: the hand jumps ${J.hand[i].distanceTo(was)}`)
          was = J.hand[i].clone()
        }
        assert.ok(at(3).hand[i].distanceTo(plain.hand[i]) < 1e-6, what)
      }
})
