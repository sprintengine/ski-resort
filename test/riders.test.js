// The bodies of riders: that they are whole in every pose, and that they do not cost more than they may.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { bone, BONES, BOOT, FORE, HAND, HEAD, RUNNER, shape, SHIN, THIGH, TORSO, UPPER } from '../public/body.js'
import { DYES, KINDS } from '../public/loadout.js'
import { HEADED, joints, newBones, place, RIDERS, tumbled } from '../public/riders.js'
import { gathers, SHAPES, SHAPES_OF, whipped } from '../public/tricks.js'

const TAU = Math.PI * 2
const some = { crouch: [0, 0.3, 1], lean: [-1, -0.4, 0, 1], roll: [-0.5, 0, 0.5], skid: [0, 1.2], air: [0, 1] },
  poses = Object.entries(some).reduce((all, [k, vs]) => all.flatMap((o) => vs.map((v) => ({ ...o, [k]: v }))), [{}]),
  odd = [
    { sit: 1 },
    { pole: 1, stride: 0.5 },
    { pole: 1, stride: 0.25, kick: 1 },
    ...[0, 0.2, 0.45, 0.6, 0.9].flatMap((stride) => [0, 0.5, 1].map((climb) => ({ pole: 1, kick: 1, stride, climb, fan: 0.4, rise: climb * 0.4 }))),
    { pole: 1, stride: 0.4, astern: 1 },
    { land: 1, crouch: 0.6 },
    { idle: 1, time: 3 },
    { pace: 1, stride: 0.3 },
    { spread: 1 },
    { brake: 1, skid: 1.2, lean: -0.5 },
    { sprint: 1, pole: 1, stride: 0.4 },
    { sit: 0.5 },
    { walk: 1, pole: 1, stride: 0.7 },
    ...[0.2, 0.5, 0.8, 1].flatMap((carry) => [{ carry }, { carry, pole: 1, stride: 0.3 }, { carry, pole: 0.5, stride: 0.8 }]),
    { rest: 1 },
    ...[-1, 1].flatMap((way) => [0.05, 0.12, 0.3, 0.6, 0.85, 0.97].flatMap((u) => [0, 6, -6].map((rate) => ({ air: 1, turning: gathers({ gone: u * TAU, left: (1 - u) * TAU, way, rate }) })))),
    ...SHAPES.slice(1).map((_, i) => i + 1).map((grip) => ({ air: 1, crouch: 0.95, grab: 1, grip })),
  ],
  numbers = (J) => Object.values(J).flatMap((v) => (v?.isVector3 ? v.toArray() : Array.isArray(v) ? v.flatMap((q) => q.toArray()) : []))
test('every pose of every kind is a body that could be a person', () => {
  for (const kind of KINDS)
    for (const o of [...poses, ...odd]) {
      const J = joints(o, kind),
        what = `${kind} ${JSON.stringify(o)}`
      assert.ok(numbers(J).every(Number.isFinite), what)
      assert.ok(J.head.y > J.hip.y, what)
      for (const i of [0, 1]) {
        const long = (a, b) => J[a][i].distanceTo(J[b][i])
        assert.ok(long('hipSide', 'knee') < 0.47 && long('knee', 'foot') < 0.55, `${what}: a leg of ${long('hipSide', 'knee')} and ${long('knee', 'foot')}`)
        assert.ok(long('shoulder', 'elbow') < 0.31 && long('elbow', 'hand') < 0.4, `${what}: an arm of ${long('elbow', 'hand')}`)
      }
    }
})
test('whoever walks with their skis on their shoulder has the elbow of the other arm behind them, and walks past a pole that stays where it is', () => {
  let last = null,
    stood = 0
  for (let t = 0; t < 1; t += 0.02) {
    const J = joints({ carry: 1, pole: 1, stride: t, ground: { ahead: 0, left: 0, long: 1 } }, 'ski'),
      [shoulder, elbow, hand, tip] = [J.shoulder[1], J.elbow[1], J.hand[1], J.tip[1]]
    assert.ok(elbow.x - Math.max(shoulder.x, hand.x) < 0.09, `the elbow stands out by ${elbow.x - shoulder.x} at ${t.toFixed(2)}`)
    assert.ok(elbow.z < shoulder.z + 0.02, 'and points back')
    if (tip.y < 0.02 && last?.tip.y < 0.02) {
      stood++
      assert.ok(Math.abs(tip.z - last.tip.z - (J.foot[0].z - last.foot[0].z)) < 0.02, 'the pole goes back as fast as the foot that stands beside it')
    }
    last = { tip: tip.clone(), foot: J.foot.map((f) => f.clone()) }
  }
  assert.ok(stood > 15)
})
test('in a flip they fold up into a ball and open out again, and in a spin the shoulders go first', () => {
  const tall = (kind, u, way) => {
      const J = joints({ air: 1, crouch: 0.2, turning: gathers({ gone: u * TAU, left: (1 - u) * TAU, way }) }, kind)
      return J.head.distanceTo(J.foot[0])
    },
    round = (kind, rate) => joints({ air: 1, crouch: 0.2, turning: gathers({ gone: 0, left: 0, way: 0, rate }) }, kind).twist
  for (const kind of ['ski', 'board'])
    for (const way of [-1, 1]) {
      assert.ok(tall(kind, 0.5, way) < 0.8 * Math.min(tall(kind, 0.09, way), tall(kind, 0.92, way)), `${kind} ${way}`)
      assert.ok((round(kind, way * 6) - round(kind, 0)) * way > 0.3)
    }
  for (const at of [0, 0.5, 1, 1.5, 2]) assert.ok(Math.abs(whipped({ at: at * TAU }) - at * TAU) < 1e-9, 'a flip is where it is at every half turn')
  for (let at = -2; at < 2; at += 0.01) assert.ok(whipped({ at: (at + 0.01) * TAU }) > whipped({ at: at * TAU }), 'and never goes back')
})
test('whoever pushes with their poles pulls with their elbows beside them, until their arms are straight behind them', () => {
  const at = (stride, more) => joints({ pole: 1, stride, ...more })
  for (const more of [{}, { kick: 1 }, { crouch: 0.5 }])
    for (let t = 0; t <= 1; t += 0.05) {
      const J = at(t, more)
      for (const i of [0, 1]) {
        const out = Math.abs(J.elbow[i].x - J.chest.x),
          what = `${JSON.stringify(more)} ${t.toFixed(2)}`
        assert.ok(out < 0.36, `${what}: an elbow is ${out} out to the side`)
        assert.ok(J.elbow[i].z < Math.max(J.hand[i].z, J.shoulder[i].z), `${what}: an elbow points forward`)
        if (t > 0.1 && t < 0.45) assert.ok(Math.abs(J.tip[i].y) < 0.12, `${what}: a pole pushes ${J.tip[i].y} over the snow`)
        if (t > 0.6 && t < 0.9) assert.ok(J.tip[i].y > 0.05, `${what}: a pole drags`)
      }
    }
  const [plant, end] = [at(0), at(0.5)]
  assert.ok(plant.hand[0].z > plant.chest.z + 0.3 && end.hand[0].z < end.chest.z - 0.3)
  assert.ok(plant.hand[0].distanceTo(plant.shoulder[0]) < 0.48 && end.hand[0].distanceTo(end.shoulder[0]) > 0.5)
})
test('up a hill the chest leans into it and the weight goes from one ski to the other', () => {
  const hill = { pole: 1, kick: 1, climb: 0.5, fan: 0.4 },
    lean = (o) => Math.atan2(o.chest.z - o.hip.z, o.chest.y - o.hip.y)
  assert.ok(lean(joints({ ...hill, stride: 0.3, rise: 0.3 })) > lean(joints({ ...hill, stride: 0.3 })) + 0.15)
  const [left, right] = [0.25, 0.75].map((stride) => joints({ ...hill, stride }))
  assert.ok(left.hip.x > 0.08 && right.hip.x < -0.08 && Math.abs(left.hip.x - left.foot[1].x) < 0.12, 'over the ski that glides')
  // Where it is steep each pole goes with the ski on the other side.
  const steps = joints({ ...hill, climb: 1, stride: 0 })
  assert.ok(steps.foot[1].z > steps.foot[0].z + 0.3 && steps.hand[0].z > steps.hand[1].z + 0.3)
})
test('whoever pushes themselves backwards has their poles in the snow in front of them', () => {
  for (const stride of [0.1, 0.3, 0.45]) {
    const J = joints({ pole: 1, stride, astern: 1 })
    for (const i of [0, 1]) assert.ok(J.tip[i].z > J.hand[i].z + 0.2 && Math.abs(J.tip[i].y) < 0.15, `${stride}: ${J.tip[i].y}`)
  }
})
test('a pose that uses its points again is the same pose, and one that does not can be kept', () => {
  const kept = {}
  joints({ crouch: 1, lean: 1 }, 'ski', kept)
  for (const kind of KINDS) {
    const o = { crouch: 0.4, lean: 0.5, roll: 0.2 },
      mine = joints(o, kind)
    const before = numbers(mine)
    assert.deepEqual(numbers(joints(o, kind, kept)), before)
    joints({ sit: 1 }, kind)
    assert.deepEqual(numbers(mine), before)
  }
})
test('whoever has their right foot in front does everything as in a looking glass', () => {
  for (const o of [{ crouch: 0.4, lean: 0.6, roll: 0.3, skid: 0.4 }, { pole: 1, stride: 0.3 }, { carry: 0 }, { rest: 1 }]) {
    const a = joints({ ...o, goofy: true }, 'board'),
      b = joints({ ...o, lean: -(o.lean || 0), roll: -(o.roll || 0), skid: -(o.skid || 0) }, 'board')
    for (const [k, l] of [['knee', 'knee'], ['foot', 'foot'], ['hand', 'hand']])
      for (const i of [0, 1]) {
        const p = b[l][1 - i]
        assert.ok(a[k][i].distanceTo(new THREE.Vector3(-p.x, p.y, p.z)) < 1e-6, `${k} ${JSON.stringify(o)}`)
      }
  }
})
test('in every grab of a board and a sledge the hands are where an arm can hold on', () => {
  for (const kind of ['board', 'sledge'])
    SHAPES_OF[kind].forEach((s, grip) => {
      if (!s) return
      for (const grab of [0.4, 1]) {
        const J = joints({ crouch: 0.5, air: 1, grab, grip }, kind)
        for (const i of [0, 1]) assert.ok(J.hand[i].distanceTo(J.shoulder[i]) < 0.63, `${kind} ${s.name} ${J.hand[i].distanceTo(J.shoulder[i])}`)
      }
    })
})
test('the parts of a body only turn and move, and each begins where its joint is', () => {
  const bones = newBones(),
    v = new THREE.Vector3()
  assert.equal(bones.length, BONES)
  for (const kind of KINDS)
    for (const o of [...poses, ...odd]) {
      const J = joints(o, kind)
      place(J, bones)
      for (const [b, m] of bones.entries()) {
        assert.ok(m.elements.every(Number.isFinite))
        assert.ok(Math.abs(m.determinant() - (b === HEAD ? HEADED ** 3 : 1)) < 1e-6, `${kind} ${JSON.stringify(o)}`)
      }
      for (const [part, joint] of [
        [THIGH, 'hipSide'],
        [SHIN, 'knee'],
        [BOOT, 'foot'],
        [UPPER, 'shoulder'],
        [FORE, 'elbow'],
        [HAND, 'hand'],
        [RUNNER, 'skiAt'],
      ])
        for (const i of [0, 1]) assert.ok(v.setFromMatrixPosition(bones[bone(part, i)]).distanceTo(J[joint][i]) < 1e-6)
      assert.ok(v.setFromMatrixPosition(bones[HEAD]).distanceTo(J.head) < 1e-6)
      // Cloth that goes over two parts turns with both, so they must never be the opposite of one another.
      const y = (b) => new THREE.Vector3().setFromMatrixColumn(bones[b], 1),
        x = (b) => new THREE.Vector3().setFromMatrixColumn(bones[b], 0)
      for (const i of [0, 1]) {
        assert.ok(y(bone(FORE, i)).dot(y(bone(UPPER, i))) > -0.97 && y(bone(SHIN, i)).dot(y(bone(THIGH, i))) > -0.97)
        assert.ok(x(bone(SHIN, i)).dot(x(bone(THIGH, i))) > 0.8, 'a knee only bends')
      }
      assert.ok(y(TORSO).y > -0.2)
    }
})
test('the shapes are within what they may cost, at each distance', () => {
  const most = [
    [18000, 30000],
    [3500, 5200],
    [1100, 1450],
    [900, 1100],
  ]
  const all = [...KINDS.flatMap((kind) => [[kind], [kind, { hat: true }]]), ['foot', { bare: true }], ['foot', { hat: true, bare: true }]]
  for (const [kind, head] of all)
    for (const level of [0, 1, 2, 3]) {
      const g = shape(kind, level, head),
        { position, normal, col } = g.attributes,
        size = [position.count, g.index.count / 3]
      size.forEach((n, i) => assert.ok(n <= most[level][i], `${kind} ${level} has ${size}`))
      assert.equal(shape(kind, level, head), g, 'and is made once')
      for (let i = 0; i < position.count; i++) {
        const [x, y, z] = position.array.subarray(i * 3, i * 3 + 3)
        assert.ok(Math.hypot(x, y, z) < 1.3)
        assert.ok(Math.abs(Math.hypot(...normal.array.subarray(i * 3, i * 3 + 3)) - 1) < 0.01 || level > 1)
        const [dye, light, share, part] = col.array.subarray(i * 4, i * 4 + 4)
        assert.ok(DYES[dye] && part >= 0 && part < BONES && Number.isInteger(part))
        assert.ok(light >= 0 && light <= 1 && share >= 0 && share <= 1)
      }
      assert.ok(Math.max(...g.index.array) < position.count)
    }
  assert.ok(Object.keys(RIDERS).filter((k) => k !== 'foot').join() === KINDS.join())
})
test('somebody who falls lies on the snow, and is on their feet before and after', () => {
  const bones = newBones()
  for (const kind of KINDS)
    for (const side of [-1, 1])
      for (let d = 0; d <= 2; d += 0.05) {
        const J = tumbled(d, side, kind),
          what = `${kind} ${side} ${d.toFixed(2)}`
        for (const [b, m] of place(J, bones).entries()) assert.ok(Math.abs(m.determinant() - (b === HEAD ? HEADED ** 3 : 1)) < 1e-6, what)
        for (const i of [0, 1])
          assert.ok(J.hipSide[i].distanceTo(J.knee[i]) < 0.47 && J.knee[i].distanceTo(J.foot[i]) < 0.6, `${what}: ${J.knee[i].distanceTo(J.foot[i])}`)
        if (Math.abs(d - 1) < 0.01) assert.ok(J.head.y < 0.45 && J.hip.x * side > 0.2, what)
        if (d < 0.01 || d > 1.99) assert.ok(J.head.y > 1.1, what)
      }
})

test('an arm with a snowball goes down to the snow, up again and over the shoulder, and stays an arm', () => {
  for (const kind of ['ski', 'board', 'sledge'])
    for (const goofy of [false, true])
      for (const how of ['scoop', 'hold', 'throw']) {
        let low = 9,
          high = 0,
          was = null
        for (let t = 0; t <= 1; t += 0.02) {
          const J = joints({ crouch: 0.3, goofy, arm: { how, t } }, kind),
            i = kind === 'board' && goofy ? 1 : 0
          assert.ok(Math.abs(J.shoulder[i].distanceTo(J.elbow[i]) - 0.3) < 0.02, `${kind} ${how} ${t}`)
          assert.ok(Math.abs(J.elbow[i].distanceTo(J.hand[i]) - 0.3) < 0.02, `${kind} ${how} ${t}`)
          assert.ok(J.hand.concat(J.head, J.ball).every((p) => p.toArray().every(Number.isFinite) && p.y > -0.14), `${kind} ${how} ${t}`)
          if (was) assert.ok(was.distanceTo(J.hand[i]) < 0.32, `${kind} ${how} jumps at ${t}`)
          was = J.hand[i].clone()
          low = Math.min(low, was.y)
          high = Math.max(high, was.y - J.head.y)
        }
        if (how === 'scoop') assert.ok(low < 0.22, `${kind}: ${low}`)
        if (how === 'throw') assert.ok(high > -0.1, `${kind}: ${high}`)
      }
})

test('whoever is on foot has their boots on the ground and what they ride off it, and takes it off without a jump', () => {
  for (const kind of KINDS)
    for (const pole of [0, 1]) {
      const J = joints({ carry: 1, pole, stride: 0.2 }, kind)
      assert.ok((J.sole || J.skiUp[0]).y > 0.99 && Math.min(J.foot[0].y, J.foot[1].y) < 0.12, `${kind}: stands on their soles`)
      if (kind !== 'sledge') assert.ok(J.skiAt.every((p) => p.y > 0.6) && J.hand[0].distanceTo(J.skiAt[0]) < 0.75, `${kind}: has it in their hand`)
      let was = null
      for (let carry = 0; carry <= 1.0001; carry += 0.02) {
        const now = joints({ carry: Math.min(1, carry), pole }, kind)
        if (was) for (const k of ['hand', 'foot', 'skiAt']) for (const i of [0, 1]) assert.ok(now[k][i].distanceTo(was[k][i]) < 0.2, `${kind}: ${k} jumps at ${carry.toFixed(2)}`)
        was = now
      }
    }
})
test('on a steep slope they are upright and not square to the snow, while they stand on what they ride, take it off and carry it', () => {
  const up = new THREE.Vector3(0, 1, 0)
  for (const kind of KINDS)
    for (const goofy of [false, true])
      for (const [ahead, left] of [[0, 1], [0, -1], [-1, 0], [1, 0], [-1, 0.5]]) {
        const ground = { ahead, left, long: 1 },
          snow = new THREE.Vector3(-left, 1, -ahead).normalize(),
          how = (carry) => `${kind} at ${ahead}, ${left}, ${carry}`
        let was = null
        for (let carry = 0.01; carry <= 1.0001; carry += 0.01) {
          const J = joints({ crouch: 0.1, carry: Math.min(1, carry), plumb: 1, ground, goofy }, kind),
            // Across the slope nothing makes them lean. Up or down it they bend over what they pick up.
            [lowest, highest] = [Math.min(...J.foot.map((f) => f.dot(snow))), Math.max(...J.foot.map((f) => f.dot(snow)))],
            flat = joints({ crouch: 0.1, carry: Math.min(1, carry), goofy }, kind)
          assert.ok(numbers(J).every(Number.isFinite), how(carry))
          const leans = (B) => B.chest.clone().sub(B.hip).angleTo(up)
          assert.ok(leans(J) < leans(flat) + 0.25, `${how(carry)}: leans ${leans(J).toFixed(2)}, and ${leans(flat).toFixed(2)} on level snow`)
          assert.ok(lowest > -0.02 && highest < 0.62, `${how(carry)}: boots at ${lowest.toFixed(2)} and ${highest.toFixed(2)}`)
          for (const i of [0, 1]) assert.ok(J.hipSide[i].distanceTo(J.foot[i]) < 0.935, `${how(carry)}: a leg is too long`)
          if (was) for (const k of ['hip', 'hand', 'foot', 'skiAt']) for (const v of [].concat(J[k]).map((p, i) => p.distanceTo([].concat(was[k])[i]))) assert.ok(v < 0.12, `${how(carry)}: ${k} jumps ${v.toFixed(2)}`)
          was = J
        }
      }
})
test('whoever only stands on their skis on a steep slope is upright, and their skis lie on the snow', () => {
  for (const kind of KINDS) {
    const ground = { ahead: 0, left: 1 },
      // Their space is square to the snow, so up is to the side.
      up = new THREE.Vector3(1, 1, 0).normalize(),
      [J, was] = [1, 0].map((plumb) => joints({ crouch: 0.16, idle: 1, plumb, ground }, kind))
    const leans = ({ hip, chest }) => Math.abs(chest.clone().sub(hip).dot(new THREE.Vector3(1, -1, 0).normalize()))
    assert.ok(leans(J) < 0.12 && leans(was) > 0.25, `${kind}: ${leans(J)}, ${leans(was)}`)
    assert.ok(J.chest.dot(up) > J.hip.dot(up) + 0.3)
    assert.ok(J.skiUp[0].distanceTo(was.skiUp[0]) < 1e-6 && J.skiAt[0].distanceTo(was.skiAt[0]) < 1e-6)
  }
})
test('whoever skis backwards turns their head to look back, and stays upright', () => {
  for (const kind of ['ski', 'board', 'sledge'])
    for (const glance of [1, -1]) {
      const o = { crouch: 0.4, skid: 0.22 * glance },
        J = joints({ ...o, glance }, kind),
        plain = joints(o, kind)
      assert.ok(J.look.z < 0, `${kind} sees where they are going`)
      assert.ok(J.chest.distanceTo(plain.chest) < 1e-9 && J.hand[0].distanceTo(plain.hand[0]) < 1e-9, 'and only the head moves')
      const lean = Math.atan2(Math.abs(J.chest.x - J.hip.x), J.chest.y - J.hip.y)
      // On a board the chest is to the side anyway.
      if (kind !== 'board') assert.ok(lean < 0.25, `${kind} leans over by ${lean}`)
    }
})
