import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { downhill } from '../public/along.js'
import { APART, SIDES, chase, comes, drag, FAR, holdStill, KEPT, letsGo, NEAR, newRig, SEATS } from '../public/camera.js'

const hill = (x, z) => -z * 0.35
// Skis along a path at 60 frames a second, and says how the camera moved.
function film(yawAt, seconds, speed = 14, rig = newRig()) {
  const p = new THREE.Vector3()
  let turned = 0,
    stray = 0
  for (let i = 0; i < seconds * 60; i++) {
    const yaw = yawAt(i / 60)
    p.x += (Math.sin(yaw) * speed) / 60
    p.z += (Math.cos(yaw) * speed) / 60
    p.y = hill(p.x, p.z)
    chase(rig, p, downhill({ height: hill }, p.x, p.z), speed, 1 / 60, hill)
    turned = Math.max(turned, Math.abs(rig.yaw))
    stray = Math.max(stray, Math.abs(p.x - rig.mid.x))
  }
  return { rig, p, turned, stray }
}
test('turning the skis does not turn the camera', () => {
  const { turned, stray } = film((t) => 1.2 * Math.sin(t * 2.2), 12)
  assert.ok(turned < 0.001, `the camera turned ${turned}`)
  // It lets them go out of the middle first, or every turn would sway the picture.
  assert.ok(stray > 2 && stray < 4.5, `the skier strayed ${stray}`)
})
test('the camera is uphill even of someone who skis across the slope', () => {
  const { rig, p } = film(() => 1.5, 6)
  assert.ok(rig.eye.z < p.z - 4 && rig.eye.y > p.y + 1)
})
test('a view to the side goes back once you are moving, and the height of the camera stays as it was left', () => {
  const rig = newRig()
  film(() => 0, 1, 0, rig)
  drag(rig, 1, 0.3)
  film(() => 0, 4, 0, rig)
  assert.ok(rig.look.yaw > 0.99)
  film(() => 0, 6, 12, rig)
  assert.ok(Math.abs(rig.look.yaw) < 0.05)
  assert.equal(rig.look.up, 0.3)
})
test('where the view is free it stays the way that it has been dragged to, and the picture does not move', () => {
  const rig = newRig(),
    p = new THREE.Vector3(),
    go = (seconds) => {
      for (let i = 0; i < seconds * 60; i++) {
        p.z += 12 / 60
        p.y = hill(p.x, p.z)
        chase(rig, p, rig.on ? rig.yaw : 0, 12, 1 / 60, hill, { free: true })
        if (i > 5) assert.ok(Math.abs(rig.yaw + rig.look.yaw - to) < 0.02)
      }
    }
  let to = 0
  go(1)
  drag(rig, 1, 0)
  to = 1
  go(3)
  assert.ok(Math.abs(rig.look.yaw) < 0.01 && Math.abs(rig.yaw - 1) < 0.02)
})
test('the far view is twice as far away, and it gets there gently', () => {
  const at = (how, rig = newRig(), seconds = 4) => {
      const p = new THREE.Vector3()
      let jump = 0
      for (let i = 0; i < seconds * 60; i++) {
        const was = rig.eye.clone()
        chase(rig, p, 0, 0, 1 / 60, () => 0, how)
        if (i) jump = Math.max(jump, rig.eye.distanceTo(was))
      }
      return { far: rig.eye.distanceTo(p), rig, jump }
    },
    near = at(NEAR)
  assert.ok(near.far > 6.5 && near.far < 8)
  const far = at(FAR, near.rig)
  assert.ok(far.far > 1.8 * near.far && far.jump < 0.3, `${far.far} ${far.jump}`)
})
test('over the edge of a steep place the skier stays in sight', () => {
  // Flat, and then as steep as anything here.
  const edge = (x, z) => (z < 40 ? 0 : -0.8 * (z - 40))
  for (const how of [NEAR, FAR]) {
    const rig = newRig(),
      p = new THREE.Vector3()
    for (let i = 0; i < 480; i++) {
      p.z += 10 / 60
      p.y = edge(p.x, p.z)
      const { eye } = chase(rig, p, 0, 10, 1 / 60, edge, how)
      let under = 0
      for (let t = 0.05; t < 1; t += 0.05)
        under = Math.max(under, edge(0, p.z + (eye.z - p.z) * t) - (p.y + 1.6 + (eye.y - p.y - 1.6) * t))
      assert.ok(under < 0.6, `${under} m of snow in front at ${p.z}`)
    }
  }
})
test('it is beside whoever is about to sit down on a lift at once, and does not swing round there', () => {
  const rig = newRig(),
    p = new THREE.Vector3(),
    was = new THREE.Vector3(),
    level = () => 0
  let jump = 0
  const wait = (how, seconds) => {
    for (let i = 0; i < seconds * 60; i++) {
      was.copy(rig.eye)
      chase(rig, p, 0, 0, 1 / 60, level, { foot: true, ...how })
      if (i) jump = Math.max(jump, rig.eye.distanceTo(was))
    }
    return rig.eye
  }
  for (const view of [NEAR, FAR]) {
    wait({ ...view, over: 1.9 }, 4)
    // The wheel and the next chair are up to 4.3 m to the side of the rope, and that is 2.9 m from the middle of the seat.
    const eye = wait({ ...view, room: 5, beside: SIDES.chair }, 3)
    assert.ok(Math.abs(eye.x) > 3.5 && eye.z < 0, `${eye.x} ${eye.z}`)
    assert.ok(Math.abs(wait({ ...view }, 4).x) < 0.1)
  }
  assert.ok(jump < 0.8, `it jumps ${jump}`)
})
test('whoever looks up sees the summits on any slope, from over the snow, and skis on with themselves in the picture', () => {
  const pitch = ({ eye, at }) => Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z))
  for (const steep of [-0.8, -0.35, 0, 0.35, 0.8])
    for (const how of [NEAR, FAR]) {
      const slope = (x, z) => z * steep,
        rig = newRig(),
        p = new THREE.Vector3(),
        go = (n, speed = 0) => {
          for (let i = 0; i < n; i++) {
            p.z += speed / 60
            p.y = slope(p.x, p.z)
            const was = pitch(rig)
            chase(rig, p, 0, speed, 1 / 60, slope, how)
            assert.ok(rig.eye.y > slope(rig.eye.x, rig.eye.z) + 0.55, 'it is in the snow')
            if (i) assert.ok(Math.abs(pitch(rig) - was) < 0.05, `it jumps ${pitch(rig) - was}`)
          }
        }
      go(120)
      let last = -9
      for (let i = 0; i < 100; i++) {
        drag(rig, 0, -0.02)
        go(1)
        if (steep > -0.3 && rig.look.up > -0.32) continue // on the flat the camera itself goes down first
        assert.ok(pitch(rig) > last - 1e-3, 'it looks down on the way up')
        last = pitch(rig)
      }
      go(200)
      assert.ok(pitch(rig) > 0.95, `it only looks up ${pitch(rig)} on ${steep}`)
      go(400, 14)
      const { eye } = rig,
        low = Math.atan2(p.y + 1.2 - eye.y, Math.hypot(p.x - eye.x, p.z - eye.z))
      assert.ok(pitch(rig) - low < 0.54, `the skier is ${pitch(rig) - low} under the middle on ${steep}`)
    }
})
test('whoever aims a snowball can point at people up and down the slope, and the view stays until it is thrown', () => {
  for (const steep of [-0.6, -0.35, 0, 0.35, 0.6])
    for (const far of [5, 15, 32]) {
      const slope = (x, z) => z * steep,
        rig = newRig(),
        p = new THREE.Vector3(),
        go = (n, aims) => {
          for (let i = 0; i < n; i++) chase(rig, p, 0, 5, 1 / 60, slope, { aims })
        },
        pitch = () => Math.atan2(rig.at.y - rig.eye.y, Math.hypot(rig.at.x - rig.eye.x, rig.at.z - rig.eye.z)),
        off = () => pitch() - Math.atan2(slope(0, far) + 1.15 - rig.eye.y, Math.hypot(rig.eye.x, far - rig.eye.z))
      go(60, true)
      for (let i = 0; i < 400; i++) {
        drag(rig, 0, Math.max(-0.02, Math.min(0.02, off())))
        go(1, true)
      }
      const metres = Math.abs(off()) * Math.hypot(rig.eye.x, far - rig.eye.z)
      assert.ok(metres < 0.3, `${metres} m beside somebody at ${far} m on ${steep}`)
      drag(rig, 0.5, 0)
      go(200, true)
      assert.ok(rig.look.yaw > 0.49)
      go(400, false)
      assert.ok(Math.abs(rig.look.yaw) < 0.05 && rig.look.up > -0.32 && rig.aims < 0.01)
    }
})
test('whoever is about to get on is seen from about the same side as on the ride', () => {
  for (const [kind, { eye, at }] of Object.entries(SEATS)) {
    const yaw = Math.atan2(eye[0] - at[0], at[1] - eye[1])
    assert.ok(Math.abs(yaw - SIDES[kind]) < 0.1, `${kind}: ${yaw}`)
  }
})

// Skis for some seconds where the run goes along `yaw`, and gives how far the view turned.
const bend = (rig, yaw, seconds, p = new THREE.Vector3()) => {
  const from = rig.yaw
  for (let i = 0; i < seconds * 60; i++) chase(rig, p, comes(rig, yaw, 1 / 60), 12, 1 / 60, () => 0, { free: true })
  return Math.abs(rig.yaw - from)
}
test('the view stays as it is in a bend, and comes round when the run goes a very different way', () => {
  const rig = newRig()
  bend(rig, 0, 2)
  assert.equal(bend(rig, 0.2, 5), 0)
  assert.equal(bend(rig, APART - 0.02, 5), 0)
  assert.equal(bend(rig, APART + 0.1, 0.3), 0) // only for a moment
  bend(rig, 0, 1)
  const turned = bend(rig, APART + 0.1, 12)
  assert.ok(turned > APART - 0.2 && turned < APART + 0.1, `it turned ${turned}`)
  assert.ok(Math.abs(rig.turn) < 0.01)
})
test('a view that the player has turned a little stays there, and does not come back to the run', () => {
  const rig = newRig()
  bend(rig, 0, 2)
  drag(rig, 0.8, 0)
  bend(rig, 0, 8)
  assert.ok(Math.abs(rig.yaw + rig.look.yaw - 0.8) < 0.01)
  drag(rig, 1, 0)
  bend(rig, 0, 12)
  assert.ok(Math.abs(rig.yaw) < 0.3)
})
test('whoever wants no movement of the camera gets none, unless they turn it', () => {
  const way = ({ eye, at }) => at.clone().sub(eye).normalize(),
    rough = (x, z) => -z * 0.4 + 0.5 * Math.sin(z * 0.6) - (z > 90 ? 0.5 * (z - 90) : 0)
  for (const how of Object.values(KEPT)) {
    const rig = newRig(),
      p = new THREE.Vector3(0, rough(0, 0), 0),
      go = (seconds, tie) => {
        for (let i = 0; i < seconds * 60; i++) {
          p.x += (12 * Math.sin(i / 20)) / 60
          p.z += 14 / 60
          p.y = rough(p.x, p.z) + (i % 200 > 140 ? 2 : 0) // and it goes up and down with a jolt
          holdStill(rig, p, 1.5, 1 / 60, rough, how, tie)
          assert.ok(way(rig).angleTo(first) < 1e-6, `it turned ${way(rig).angleTo(first)}`)
          assert.ok(rig.eye.y > rough(rig.eye.x, rig.eye.z) + 0.55, 'it is in the snow')
        }
      }
    holdStill(rig, p, 0.4, 1 / 60, rough, how)
    let first = way(rig)
    assert.ok(Math.abs(Math.atan2(first.x, first.z) - 0.4) < 1e-6)
    go(8)
    go(3, 'lift')
    go(3)
    drag(rig, 0.7, 0.2)
    holdStill(rig, p, 0, 0, rough, how)
    first = way(rig)
    assert.ok(Math.abs(Math.atan2(first.x, first.z) - 1.1) < 1e-6)
    go(8)
    // Taken somewhere else, it chooses once.
    p.x += 500
    p.y = rough(p.x, p.z)
    holdStill(rig, p, -1, 1 / 60, rough, how)
    first = way(rig)
    assert.ok(Math.abs(Math.atan2(first.x, first.z) + 1) < 1e-6)
    go(2)
    letsGo(rig)
    assert.ok(!rig.on && !rig.still)
  }
})
