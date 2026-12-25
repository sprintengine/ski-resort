// The painted skier: a set of joints, the parts drawn between them, and what happens in a fall.
import * as THREE from 'three'
import { coatGeo, join, thing, tint } from './paint.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const UP = V(0, 1, 0)
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const SIDES = [-1, 1]

export const OUTFITS = [
  ['ff5a2e', '2f2a6b', 'fff0d8', 'ffd257'],
  ['2fa7a0', '3b2a5c', 'ffd257', 'f5efe2'],
  ['f2c13d', '30477f', 'e4572e', '9fe0dc'],
  ['d94f8c', '2b2350', 'fff0d8', 'ff8a4c'],
  ['4f7fe0', '4a2f55', 'ff6a35', 'fff0d8'],
  ['8d5bd0', '243a63', '9fe0dc', 'ffd257'],
  ['e9e2d6', 'a83a4a', '2f9c95', 'd94f8c'],
  ['7cb342', '3a2f63', 'fff0d8', 'e4572e'],
]
const kits = new Map()
function kit(i) {
  if (kits.has(i)) return kits.get(i)
  const [jacket, legs, hat, ski] = OUTFITS[i % OUTFITS.length]
  const part = (g, size = [0.13, 0.036]) => ({ g, coat: coatGeo(g, ...size, 3) })
  const limb = (r, l, c) => part(tint(new THREE.CapsuleGeometry(r, l, 4, 9), c))
  const k = {
    torso: part(
      join([
        tint(new THREE.CapsuleGeometry(0.155, 0.34, 5, 12).scale(1.18, 1, 0.9), jacket),
        tint(box(0.26, 0.34, 0.13, 0, 0.02, -0.17), '2f9c95'),
      ]),
    ),
    head: part(join([tint(new THREE.SphereGeometry(0.135, 12, 9), hat), tint(box(0.2, 0.075, 0.06, 0, 0, 0.11), '2b2350')])),
    ski: part(
      join([
        tint(box(0.1, 0.03, 1.5, 0, 0, 0.05), ski, 0, [0, 0, 1]),
        tint(box(0.09, 0.03, 0.24).rotateX(-0.45).translate(0, 0.05, 0.9), ski, 0, [0, 0, 1]),
        tint(box(0.12, 0.17, 0.29, 0, 0.1, 0), '3a2f63'),
      ]),
      [0.16, 0.03],
    ),
    thigh: limb(0.085, 0.36, legs),
    shin: limb(0.07, 0.34, legs),
    upper: limb(0.06, 0.24, jacket),
    fore: limb(0.052, 0.22, jacket),
    pole: part(tint(new THREE.CylinderGeometry(0.013, 0.011, 1.1, 5), 'efe3d2'), [0.2, 0.025]),
  }
  kits.set(i, k)
  return k
}

// Where every joint is, in the skier's own space. z is forward.
export function joints({
  crouch = 0,
  lean = 0,
  air = 0,
  sit = 0,
  turn = 0,
  roll = 0,
  spread = 0,
  skid = 0,
  pole = 0,
  stride = 0,
  over = 0,
}) {
  const swing = Math.cos(stride * Math.PI * 2) // 1 is arms forward, -1 is pushed right back
  crouch = Math.max(crouch, pole * (0.25 - 0.2 * swing))
  const hip = sit ? V(0, 0.5, -0.42) : V(-lean * 0.14, mix(0.94, 0.52, crouch), mix(-0.08, -0.3, crouch) + over * 0.16)
  const tilt = sit ? 0.05 : mix(0.32, 1.15, crouch)
  // The body can face another way than the skis, and turns over the hips.
  const face = -turn * 0.3 - skid,
    round = (v, by = face) => v.applyAxisAngle(UP, by)
  const dir = round(V(0, Math.cos(tilt), Math.sin(tilt)))
    .add(V(lean * 0.4, 0, 0))
    .normalize()
  const chest = hip.clone().addScaledVector(dir, 0.52)
  const J = {
    hip,
    chest,
    dir,
    twist: face,
    hipSide: SIDES.map((s) => hip.clone().add(round(V(s * 0.1, 0, 0), face * 0.5))),
    shoulder: SIDES.map((s) => chest.clone().add(round(V(s * 0.21, -0.05, 0)))),
    head: chest
      .clone()
      .addScaledVector(dir, 0.17)
      .add(round(V(0, 0.05, 0.03))),
    foot: [],
    knee: [],
    elbow: [],
    hand: [],
    tip: [],
    skiDir: [],
    skiUp: [],
    skiAt: [],
  }
  const bend = (a, b, l1, l2, way) => {
    const d = b.clone().sub(a),
      l = Math.min(d.length(), l1 + l2 - 0.005),
      x = (l1 * l1 - l2 * l2 + l * l) / (2 * l),
      h = Math.sqrt(Math.max(0, l1 * l1 - x * x))
    d.normalize()
    return a
      .clone()
      .addScaledVector(d, x)
      .addScaledVector(way.clone().addScaledVector(d, -way.dot(d)).normalize(), h)
  }
  for (const s of SIDES) {
    const step = pole * Math.sin(stride * Math.PI * 2 + (s > 0 ? Math.PI : 0))
    // Both skis stay on the snow when the body tips over, so the inside knee bends and the outside leg reaches.
    const wide = s * (0.15 + spread * 0.1 + Math.abs(roll) * 0.05),
      tip = clamp(roll + lean * 0.5, -1.1, 1.1),
      up = V(-Math.sin(tip - roll), Math.cos(tip - roll), 0),
      high = 0.04 + 0.05 * Math.abs(Math.sin(tip)) + Math.max(0, step) * 0.07
    const ski = V(
      wide * Math.cos(roll) + high * Math.sin(roll),
      high * Math.cos(roll) - wide * Math.sin(roll),
      sit ? 0.1 : step * 0.13 - s * lean * 0.1,
    )
    const foot = ski.clone().addScaledVector(up, 0.09)
    J.skiAt.push(ski)
    J.foot.push(foot)
    J.knee.push(bend(J.hipSide[(s + 1) / 2], foot, 0.46, 0.46, V(s * 0.15 + lean * 0.4, 0.2, 1)))
    const open = -s * (spread * 0.28) + s * pole * 0.22
    J.skiDir.push(V(Math.sin(open), air * 0.12, Math.cos(open)).normalize())
    J.skiUp.push(up)
    const shoulder = J.shoulder[(s + 1) / 2]
    const rest = V(
      s * mix(0.42 + air * 0.22, 0.17, crouch),
      mix(-0.26 + air * 0.2 + s * lean * 0.12, -0.12, crouch),
      mix(0.32, 0.42, crouch),
    )
    const push = V(s * 0.3, -0.22 - 0.12 * (1 - swing) * 0.5, 0.05 + 0.42 * swing)
    const hand = sit ? V(s * 0.2, 0.72, 0.02) : chest.clone().add(round(rest.lerp(push, pole)))
    J.hand.push(hand)
    J.elbow.push(bend(shoulder, hand, 0.3, 0.3, round(V(s, -0.6, -0.4))))
    const lie = V(s * 0.1, mix(-0.62, 0.02, crouch), mix(-0.85, -1.05, crouch)).lerp(
      V(s * 0.08, -1, -0.25 + 0.2 * swing - 0.4),
      pole,
    )
    J.tip.push(hand.clone().add(sit ? V(0, -0.95, 0.2) : round(lie.setLength(1.1))))
  }
  return J
}

export function skier(outfit) {
  const k = kit(outfit),
    root = new THREE.Group()
  const make = (p) => {
    const o = thing(p.g, p.coat)
    o.part = p
    root.add(o)
    return o
  }
  const torso = make(k.torso),
    head = make(k.head)
  const sides = SIDES.map(() => ({
    ski: make(k.ski),
    thigh: make(k.thigh),
    shin: make(k.shin),
    upper: make(k.upper),
    fore: make(k.fore),
    pole: make(k.pole),
  }))
  const between = (o, a, b) => {
    o.position.copy(a).add(b).multiplyScalar(0.5)
    o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize())
  }
  const basis = (o, forward, up) => {
    const r = V().crossVectors(up, forward).normalize()
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, V().crossVectors(forward, r), forward))
  }
  root.show = (J) => {
    between(torso, J.hip, J.chest)
    if (J.twist) torso.rotateY(J.twist)
    if (J.face) basis(torso, J.face, J.chest.clone().sub(J.hip).normalize())
    head.position.copy(J.head)
    J.face ? head.quaternion.copy(torso.quaternion) : head.rotation.set(0.1, J.twist || 0, 0)
    sides.forEach((s, i) => {
      const hip = J.hipSide[i],
        shoulder = J.shoulder[i]
      between(s.thigh, hip, J.knee[i])
      between(s.shin, J.knee[i], J.foot[i])
      between(s.upper, shoulder, J.elbow[i])
      between(s.fore, J.elbow[i], J.hand[i])
      between(s.pole, J.hand[i], J.tip[i])
      s.ski.position.copy(J.skiAt[i])
      basis(s.ski, J.skiDir[i], J.skiUp[i])
    })
  }
  root.pose = (o) => root.show((root.J = joints(o)))
  return root
}
// One solid copy of a skier in a fixed pose, for the ones too far away to see moving.
export function statue(outfit, pose) {
  const o = skier(outfit),
    list = []
  o.pose(pose)
  for (const c of o.children) {
    c.updateMatrix()
    const g = c.part.g.clone().applyMatrix4(c.matrix)
    g.attributes.along.transformDirection(c.matrix)
    list.push(g)
  }
  const g = join(list)
  return { g, coat: coatGeo(g, 0.2, 0.06, 2) }
}
// Stands a skier on the snow, facing `yaw`, tipped over by `roll`.
export function stand(o, p, n, yaw, roll = 0) {
  const f = V(Math.sin(yaw), 0, Math.cos(yaw))
  f.addScaledVector(n, -f.dot(n)).normalize()
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(n, f), n, f))
  o.rotateZ(roll)
  o.position.copy(p)
}

// A fall: loose points joined by sticks. The skis come off and slide away by themselves.
export function ragdoll(o, vel, world) {
  o.updateMatrix()
  const J = o.J || joints({}),
    at = (v) => v.clone().applyMatrix4(o.matrix)
  const pts = [],
    add = (v, r = 0.09) => {
      const p = at(v)
      pts.push({ p, o: p.clone(), r })
      return pts.length - 1
    }
  const hip = add(J.hip, 0.16),
    chest = add(J.chest, 0.16),
    head = add(J.head, 0.13)
  const limb = SIDES.map((s, i) => ({
    sh: add(J.shoulder[i]),
    hs: add(J.hipSide[i]),
    knee: add(J.knee[i]),
    foot: add(J.foot[i]),
    elbow: add(J.elbow[i], 0.06),
    hand: add(J.hand[i], 0.06),
    tip: add(J.tip[i], 0.02),
  }))
  const skis = SIDES.map((s, i) => [
    add(V(J.foot[i].x, 0.06, J.foot[i].z - 0.7), 0.03),
    add(V(J.foot[i].x, 0.06, J.foot[i].z + 1), 0.03),
  ])
  const sticks = [],
    stick = (a, b, min) => sticks.push([a, b, pts[a].p.distanceTo(pts[b].p), min])
  stick(hip, chest)
  stick(chest, head)
  stick(hip, head)
  for (const l of limb) {
    stick(l.sh, chest)
    stick(l.sh, hip)
    stick(l.sh, head)
    stick(l.hs, hip)
    stick(l.hs, chest)
    stick(l.hs, l.knee)
    stick(l.knee, l.foot)
    stick(l.sh, l.elbow)
    stick(l.elbow, l.hand)
    stick(l.hand, l.tip)
    sticks.push([l.hs, l.foot, 0.42, true], [chest, l.knee, 0.35, true], [l.sh, l.hand, 0.2, true])
  }
  stick(limb[0].sh, limb[1].sh)
  stick(limb[0].hs, limb[1].hs)
  stick(limb[0].sh, limb[1].hs)
  stick(limb[1].sh, limb[0].hs)
  sticks.push([limb[0].knee, limb[1].knee, 0.17, true], [limb[0].foot, limb[1].foot, 0.17, true])
  for (const [a, b] of skis) stick(a, b)
  // Whatever stopped the skis did not stop the head, so the top is thrown forward.
  const base = o.position.y,
    spin = V(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).multiplyScalar(3)
  pts.forEach((q, i) => {
    const ski = i >= pts.length - 4,
      u = vel.clone().multiplyScalar(ski ? 0.75 : 0.55 + 0.4 * Math.max(0, q.p.y - base))
    u.y += ski ? 1.5 + Math.random() : 2
    if (!ski) u.add(V().crossVectors(spin, q.p.clone().sub(o.position)))
    q.o.addScaledVector(u, -1 / 120)
  })
  const d = V()
  const doll = {
    hip: pts[hip].p,
    age: 0,
    speed: 9,
    step(dt) {
      doll.age += dt
      for (const q of pts) {
        const vx = q.p.x - q.o.x,
          vy = q.p.y - q.o.y,
          vz = q.p.z - q.o.z
        q.o.copy(q.p)
        q.p.x += vx * 0.9992
        q.p.y += vy * 0.9992 - 9.81 * dt * dt
        q.p.z += vz * 0.9992
      }
      for (let k = 0; k < 6; k++)
        for (const [a, b, l, min] of sticks) {
          const A = pts[a].p,
            B = pts[b].p
          d.subVectors(B, A)
          const m = d.length() || 1e-4
          if (min && m > l) continue
          d.multiplyScalar((0.5 * (m - l)) / m)
          A.add(d)
          B.sub(d)
        }
      for (const q of pts) {
        world.wall(q.p, 0.12)
        const y = world.height(q.p.x, q.p.z) + q.r
        if (q.p.y < y) {
          q.p.y = y
          const grip = q.r < 0.04 ? 0.994 : 0.972
          q.o.x = q.p.x - (q.p.x - q.o.x) * grip
          q.o.z = q.p.z - (q.p.z - q.o.z) * grip
          q.o.y = q.p.y - (q.p.y - q.o.y) * 0.4
        }
      }
      doll.speed = pts[hip].p.distanceTo(pts[hip].o) / dt
    },
    draw() {
      o.position.set(0, 0, 0)
      o.quaternion.identity()
      const P = (i) => pts[i].p,
        across = P(limb[1].sh).clone().sub(P(limb[0].sh)),
        spine = P(chest).clone().sub(P(hip))
      const face = across.cross(spine).normalize()
      o.show({
        hip: P(hip),
        chest: P(chest),
        head: P(head),
        face,
        knee: limb.map((l) => P(l.knee)),
        foot: limb.map((l) => P(l.foot)),
        elbow: limb.map((l) => P(l.elbow)),
        hand: limb.map((l) => P(l.hand)),
        tip: limb.map((l) => P(l.tip)),
        shoulder: limb.map((l) => P(l.sh)),
        hipSide: limb.map((l) => P(l.hs)),
        skiAt: skis.map(([a, b]) => P(a).clone().lerp(P(b), 0.41)),
        skiDir: skis.map(([a, b]) => P(b).clone().sub(P(a)).normalize()),
        skiUp: SIDES.map(() => UP),
      })
    },
  }
  return doll
}
// How far the body is turned from the skis so that it keeps facing down the hill, for skis that point along `yaw`.
export function facing(yaw, hill) {
  const a = Math.atan2(Math.sin(yaw - hill), Math.cos(yaw - hill)),
    uphill = clamp((Math.abs(a) - 1.9) / 0.6, 0, 1) // someone who is climbing looks where they are going
  return clamp(a * 0.8, -1.2, 1.2) * (1 - uphill)
}
