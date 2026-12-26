// How a rider holds themselves: where every joint is for a way of standing, for each of the things that people ride, and where that puts
// the parts of the body in body.js. It draws nothing and does not know the mountain, so a test or another screen can use it.
import * as THREE from 'three'
import { bone, BONES, BOOT, FORE, HAND, HEAD, HIPS, RUNNER, SHIN, THIGH, TORSO, UPPER } from './body.js'
import { KINDS } from './loadout.js'
import { PACE } from './ski.js'
import { SHAPES } from './tricks.js'
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const SIDES = [-1, 1]
// A pose is worked out for dozens of people in every frame, so its points can be taken from a heap that is used again each time.
let heap = null,
  used = 0
const V = (x = 0, y = 0, z = 0) => (heap ? (heap[used++] ??= new THREE.Vector3()).set(x, y, z) : new THREE.Vector3(x, y, z))
const copy = (v) => V().copy(v)
const UP = new THREE.Vector3(0, 1, 0)
// The joint between two bones of a length that lie from `a` to `b` and bend towards `way`.
function bend(a, b, l1, l2, way) {
  const d = copy(b).sub(a),
    l = clamp(d.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.005),
    x = (l1 * l1 - l2 * l2 + l * l) / (2 * l),
    h = Math.sqrt(Math.max(0, l1 * l1 - x * x))
  d.normalize()
  return copy(a)
    .addScaledVector(d, x)
    .addScaledVector(copy(way).addScaledVector(d, -way.dot(d)).normalize(), h)
}
const THIGHS = 0.46, // how long the two parts of a leg are
  ARMS = 0.3, // and those of an arm
  BACK = 0.52, // from the hips to the chest
  WIDE = 0.195 // from the middle of the chest to a shoulder

/* ---------- poses ---------- */
// Everything is in the rider's own space, where z is forward. What an option means is the same for every kind, and a kind leaves out
// what it has no use for:
//   crouch, lean, roll, air, over, turn, skid   how the body is held
//   pole, stride, kick, pace                    pushing off, and stepping round on the spot
//   spread                                      a snowplough
//   sit                                         on a chair
//   grab, grip                                  how far the body has got into what is held in the air, and its number in tricks.js
// The answer has a point for each joint: hip, chest, head, and one for each side of hipSide, shoulder, knee, foot, elbow, hand, tip,
// skiAt, skiDir and skiUp. `twist` is how far the body is turned. `look` is where the head points and `toe` where the boots do, if that
// is not straight on.
function skis({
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
  pace = 0,
  kick = 0,
  grab = 0,
  grip = 0,
}) {
  const held = grab ? SHAPES[grip] : null
  if (held) crouch = mix(crouch, held.crouch, grab)
  const swing = Math.cos(stride * Math.PI * 2) // 1 is arms forward, -1 is pushed right back
  crouch = Math.max(crouch, pole * (0.25 - 0.2 * swing))
  const hip = sit ? V(0, 0.5, -0.17) : V(-lean * 0.14, mix(0.94, 0.52, crouch), mix(-0.08, -0.3, crouch) + over * 0.16)
  // Stepping round on the spot, the ski on the inside opens first, and the other one closes up to it.
  const at = (stride - Math.floor(stride)) * 2,
    much = Math.abs(pace),
    part = at % 1,
    open = (at < 1 ? 1 : -1) * part * part * (3 - 2 * part) + (at < 1 ? 0 : 1),
    vee = (much * PACE * open) / 2,
    raised = much * Math.sin(part * Math.PI),
    mover = Math.sign(pace) * (at < 1 ? 1 : -1)
  hip.x -= mover * raised * 0.05
  // In a kick the weight rides on one ski while the other leg pushes off to the side.
  const shove = kick * pole * Math.sin(stride * Math.PI * 2)
  hip.x += shove * 0.12
  const tilt = sit ? 0.05 : mix(0.32, 1.15, crouch)
  // The body can face another way than the skis, and turns over the hips.
  const face = -turn * 0.3 - skid,
    round = (v, by = face) => v.applyAxisAngle(UP, by)
  const dir = round(V(0, Math.cos(tilt), Math.sin(tilt)))
    .add(V(lean * 0.4, 0, 0))
    .normalize()
  const chest = copy(hip).addScaledVector(dir, BACK)
  const J = {
    hip,
    chest,
    dir,
    twist: face,
    hipSide: SIDES.map((s) => copy(hip).add(round(V(s * 0.1, 0, 0), face * 0.5))),
    shoulder: SIDES.map((s) => copy(chest).add(round(V(s * WIDE, -0.05, 0)))),
    head: copy(chest)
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
  for (const s of SIDES) {
    const step = pole * Math.sin(stride * Math.PI * 2 + (s > 0 ? Math.PI : 0))
    // Both skis stay on the snow when the body tips over, so the inside knee bends and the outside leg reaches.
    const lift = s === mover ? raised : 0
    const off = Math.max(0, -s * shove)
    const wide = s * (0.15 + spread * 0.1 + Math.abs(roll) * 0.05 + vee * 0.6 + off * 0.26),
      tip = clamp(roll + lean * 0.5, -1.1, 1.1),
      up = V(-Math.sin(tip - roll), Math.cos(tip - roll), 0),
      high = 0.04 + 0.05 * Math.abs(Math.sin(tip)) + Math.max(0, step) * 0.07 + lift * 0.09 + (sit ? 0.09 : 0)
    const ski = V(
      wide * Math.cos(roll) + high * Math.sin(roll),
      high * Math.cos(roll) - wide * Math.sin(roll),
      sit ? 0.28 : step * 0.13 - s * lean * 0.1 - off * 0.2,
    )
    const foot = copy(ski).addScaledVector(up, 0.09)
    J.skiAt.push(ski)
    J.foot.push(foot)
    J.knee.push(bend(J.hipSide[(s + 1) / 2], foot, THIGHS, THIGHS, V(s * 0.15 + lean * 0.4, 0.2, 1)))
    const out = -s * (spread * 0.28) + s * pole * 0.22 + s * off * 0.2 + s * vee
    // On the lift the tips hang a little high, which keeps them out of the snow where the chair sets off.
    J.skiDir.push(V(Math.sin(out), sit ? 0.2 : air * 0.12, Math.cos(out)).normalize())
    J.skiUp.push(up)
    const shoulder = J.shoulder[(s + 1) / 2]
    const rest = V(
      s * mix(0.49 + air * 0.16, 0.17, crouch),
      mix(-0.29 + air * 0.23 + s * lean * 0.12, -0.12, crouch),
      mix(0.32, 0.42, crouch),
    )
    // On the spot, the poles take turns: one plants while the other pushes.
    const arm = mix(swing, s * Math.sign(pace) * swing, much),
      arms = Math.max(pole, much * 0.55)
    const push = V(s * 0.3, -0.22 - 0.12 * (1 - arm) * 0.5, 0.05 + 0.42 * arm)
    const hand = sit ? V(s * 0.27, 0.96, 0.12) : copy(chest).add(round(rest.lerp(push, arms)))
    J.hand.push(hand)
    J.elbow.push(bend(shoulder, hand, ARMS, ARMS, round(V(s * 0.8, -0.9, -0.3))))
    const lie = V(s * 0.1, mix(-0.62, 0.02, crouch), mix(-0.85, -1.05, crouch)).lerp(
      V(s * 0.08, -1, -0.25 + 0.2 * arm - 0.4),
      arms,
    )
    J.tip.push(copy(hand).add(sit ? V(0, -0.95, 0.2) : round(lie.setLength(1.1))))
  }
  if (held) {
    held.skis.forEach(([x, y, z, out, up], i) => {
      J.skiAt[i].lerp(V(x, y, z), grab)
      J.skiDir[i].lerp(V(Math.sin(out) * Math.cos(up), Math.sin(up), Math.cos(out) * Math.cos(up)), grab).normalize()
      J.skiUp[i].addScaledVector(J.skiDir[i], -J.skiUp[i].dot(J.skiDir[i])).normalize()
      J.foot[i].copy(J.skiAt[i]).addScaledVector(J.skiUp[i], 0.09)
      J.knee[i].copy(bend(J.hipSide[i], J.foot[i], THIGHS, THIGHS, V(SIDES[i] * 0.15, 0.2, 1)))
    })
    // A hand that holds a ski goes wherever the ski is.
    held.hands.forEach((h, i) => {
      const free = h.along === undefined,
        to = free ? copy(chest).add(V(...h)) : copy(J.skiAt[h.ski]).addScaledVector(J.skiDir[h.ski], h.along),
        was = copy(J.hand[i])
      if (!free) to.add(V().crossVectors(J.skiUp[h.ski], J.skiDir[h.ski]).multiplyScalar(h.across))
      J.hand[i].lerp(to, grab)
      J.elbow[i].copy(bend(J.shoulder[i], J.hand[i], ARMS, ARMS, V(SIDES[i] * 0.8, free ? -0.5 : -0.1, -0.5)))
      J.tip[i].add(J.hand[i]).sub(was)
    })
  }
  return J
}
// Fills in the knees, the elbows and what hangs from the hips and the shoulders, for a body that faces `turn` away from its runner.
function limbs(hip, chest, dir, turn, foot, hand, look, more) {
  const F = V(Math.sin(turn), 0, Math.cos(turn)),
    side = (w) => V(w * Math.cos(turn), 0, -w * Math.sin(turn)),
    hipSide = SIDES.map((s) => copy(hip).add(side(s * 0.1))),
    shoulder = SIDES.map((s) => copy(chest).add(side(s * WIDE)).addScaledVector(dir, -0.05))
  hand = hand.map((h, i) => h.sub(shoulder[i]).clampLength(0, ARMS * 1.95).add(shoulder[i])) // nobody's arms are longer than that
  return {
    ...{ hip, chest, dir, hipSide, shoulder, look, foot, hand, twist: turn },
    head: copy(chest).addScaledVector(dir, 0.17).add(V(0, 0.05, 0)).addScaledVector(F, 0.03),
    knee: SIDES.map((s, i) => bend(hipSide[i], foot[i], THIGHS, THIGHS, side(s * 0.45).add(F).add(V(0, 0.2, 0)))),
    elbow: SIDES.map((s, i) => bend(shoulder[i], hand[i], ARMS, ARMS, side(s * 0.4).addScaledVector(F, -0.5).add(V(0, -0.9, 0)))),
    tip: hand.map((h) => copy(h).add(V(0, -1, 0.1))),
    ...more,
  }
}
// On a board both feet stand across it, the left one in front, and the head looks along it. A lean to the right is over the heels.
function boarder({ crouch = 0, lean = 0, goofy = false }) {
  const m = goofy ? -1 : 1, // the other way round
    turn = -1.2 * m,
    F = V(Math.sin(turn), 0, Math.cos(turn)),
    heel = Math.max(0, lean * m),
    toe = Math.max(0, -lean * m),
    tilt = mix(0.22, 0.95, crouch) + heel * 0.35 - toe * 0.15,
    e = clamp(lean * 0.55, -0.9, 0.9),
    up = V(-Math.sin(e), Math.cos(e), 0),
    hip = V(lean * 0.2, mix(0.95, 0.5, crouch), 0).addScaledVector(F, mix(-0.06, -0.26, crouch)),
    dir = V(0, Math.cos(tilt), 0).addScaledVector(F, Math.sin(tilt)).normalize(),
    chest = copy(hip).addScaledVector(dir, BACK),
    at = V(0, 0.03, 0),
    // The left foot is the first of each pair, and stands in front unless they are goofy.
    foot = SIDES.map((s) => V(0, 0.03, -s * m * 0.26).addScaledVector(up, 0.11)),
    hand = SIDES.map((s) => copy(chest).add(s * m < 0 ? V(-0.26 * m, -0.2, 0.44) : V(-0.24 * m, -0.24, -0.46)))
  return limbs(hip, chest, dir, turn, foot, hand, V(-0.25 * m, -0.1, 1).normalize(), {
    ...{ skiAt: [at, at], skiDir: [V(0, 0, 1), V(0, 0, 1)], skiUp: [up, up] },
    toe: SIDES.map((s) => V(-m, 0, s * m < 0 ? 0.3 : -0.1)),
  })
}
// On a sledge they sit with their feet by the runners and their hands on the rails.
function sledger({ crouch = 0, lean = 0 }) {
  const hip = V(lean * 0.05, 0.42, -0.24),
    dir = V(lean * 0.45, 1, -0.25 + 0.5 * crouch).normalize(),
    at = V(0, 0.02, 0)
  return limbs(
    ...[hip, copy(hip).addScaledVector(dir, BACK), dir, 0],
    SIDES.map((s) => V(s * 0.25, 0.24, 0.62)),
    SIDES.map((s) => V(s * 0.24, 0.42, 0.3)),
    V(lean * 0.2, 0.02, 1).normalize(),
    {
      ...{ skiAt: [at, at], skiDir: [V(0, 0, 1), V(0, 0, 1)], skiUp: [UP, UP] },
      toe: SIDES.map((s) => V(s * 0.15, 0.75, 0.5)),
    },
  )
}
// For each kind: its pose, whether there are poles, and the tracks that it leaves, as [from the middle, half its width].
export const RIDERS = {
  ski: {
    joints: skis,
    poles: true,
    tracks: [
      [-0.17, 0.05],
      [0.17, 0.05],
    ],
  },
  board: { joints: boarder, poles: false, tracks: [[0, 0.125]] },
  sledge: {
    joints: sledger,
    poles: false,
    tracks: [
      [-0.19, 0.02],
      [0.19, 0.02],
    ],
  },
}
// Where every joint is. With `into`, which is any object that is kept, the points are the same ones as the last time, so the answer
// only lasts until the next call.
export function joints(o, kind = 'ski', into = null) {
  heap = into && (into.heap ??= [])
  used = 0
  try {
    return RIDERS[kind].joints(o)
  } finally {
    heap = null
  }
}
export { KINDS }
// Somebody who falls over onto the snow and gets up again: `d` goes from 0, on their feet, to 1, where they lie on their side, and on to
// 2, where they stand once more. `side` is 1 for a fall to the left and -1 for the right.
export function tumbled(d, side = 1, kind = 'ski') {
  const up = d > 1 ? d - 1 : 0,
    s = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
    // The hip goes down first and the shoulders after it. On the way up they gather their legs under them before they stand.
    [low, flat] = up ? [1 - s(0.15, 0.75, up), 1 - s(0, 0.55, up)] : [s(0, 0.7, d), s(0.2, 1, d)],
    J = joints({ crouch: up ? mix(0.95, 0.1, s(0.5, 1, up)) : mix(0.3, 0.8, s(0, 0.4, d)) }, kind),
    own = J.twist,
    hip = copy(J.hip).lerp(V(side * 0.4, 0.17, -0.16), low),
    chest = copy(J.chest).lerp(V(side * 0.86, 0.22, -0.34), flat),
    dir = copy(chest).sub(hip).normalize(),
    one = J.skiAt[0].distanceTo(J.skiAt[1]) < 0.01,
    tilt = V(side * 0.75, 0.66, 0),
    // Where the skis come to lie: a board or a sledge in one place, and two skis beside each other with the upper one higher.
    lie = (i) => (one ? V(-side * 0.2, 0.08, 0) : V(-side * 0.24 + SIDES[i] * 0.11, SIDES[i] === side ? 0.08 : 0.15, SIDES[i] * 0.12)),
    skiAt = J.skiAt.map((v, i) => copy(v).lerp(lie(i), low)),
    skiUp = J.skiUp.map((v) => copy(v).lerp(tilt, low * 0.9).normalize()),
    skiDir = J.skiDir.map((v, i) => {
      const w = copy(v).add(V(one ? 0 : SIDES[i] * 0.16 * low, 0, 0))
      return w.addScaledVector(skiUp[i], -w.dot(skiUp[i])).normalize()
    }),
    foot = J.foot.map((f, i) => {
      const q = new THREE.Quaternion().setFromUnitVectors(J.skiUp[i], skiUp[i])
      return copy(f).sub(J.skiAt[i]).applyQuaternion(q).add(skiAt[i])
    }),
    // The arm on that side reaches out for the snow, and the other one lies across.
    hand = J.hand.map((h, i) => copy(h).lerp(SIDES[i] === side ? V(side * 1.24, 0.07, 0.02) : V(side * 0.92, 0.1, 0.12), flat))
  chest.copy(hip).addScaledVector(dir, BACK)
  const body = limbs(hip, chest, dir, own, foot, hand, J.look, { skiAt, skiDir, skiUp, toe: J.toe })
  body.tip = body.hand.map((h, i) => copy(J.tip[i]).sub(J.hand[i]).normalize().lerp(V(-side * 0.25, -0.03, -1), flat).setLength(1.1).add(h))
  body.head.y = Math.max(body.head.y, 0.17)
  return body
}

/* ---------- the parts of the body ---------- */
export const newBones = () => Array.from({ length: BONES }, () => new THREE.Matrix4())
const [X, Y, Z, A, B, FRONT, SPINE] = Array.from({ length: 7 }, () => new THREE.Vector3()),
  Q = new THREE.Quaternion()
// Puts the matrix of each part into `bones`, for a set of joints.
export function place(J, bones) {
  const set = (part, side, at, y, z) => {
    Y.copy(y).normalize()
    X.crossVectors(Y, z)
    if (X.lengthSq() < 1e-6) X.crossVectors(Y, A.set(0.1, 1, 0.3))
    X.normalize()
    bones[bone(part, side)].makeBasis(X, Y, Z.crossVectors(X, Y)).setPosition(at)
  }
  // Turns a part no further than it has to from the way that another one lies, so that a sleeve is bent and never wrung.
  const follow = (part, side, at, to, from, sign) => {
    from.extractBasis(X, Y, Z)
    if (sign < 0) {
      X.negate()
      Y.negate()
    }
    Q.setFromUnitVectors(Y, A.copy(to).sub(at).normalize())
    bones[bone(part, side)].makeBasis(X.applyQuaternion(Q), Y.applyQuaternion(Q), Z.applyQuaternion(Q)).setPosition(at)
  }
  const twist = J.twist || 0
  if (J.face) FRONT.copy(J.face)
  else FRONT.set(Math.sin(twist), 0, Math.cos(twist))
  SPINE.copy(J.chest).sub(J.hip).normalize()
  set(TORSO, 0, J.hip, SPINE, FRONT)
  if (J.look) set(HEAD, 0, J.head, B.copy(J.look).multiplyScalar(-0.05).add(UP), J.look)
  else if (J.face) set(HEAD, 0, J.head, SPINE, FRONT)
  else set(HEAD, 0, J.head, B.copy(FRONT).multiplyScalar(0.1).add(UP), FRONT)
  B.copy(J.knee[0]).add(J.knee[1]).multiplyScalar(-0.5).add(J.hip).normalize()
  set(HIPS, 0, J.hip, B.add(SPINE), FRONT)
  for (const i of [0, 1]) {
    const [hip, knee, foot, shoulder, elbow, hand] = [J.hipSide[i], J.knee[i], J.foot[i], J.shoulder[i], J.elbow[i], J.hand[i]]
    // A knee points the way that it bends.
    const ahead = B.copy(knee).multiplyScalar(2).sub(hip).sub(foot).addScaledVector(FRONT, 0.1)
    set(THIGH, i, hip, SPINE.copy(knee).sub(hip), ahead)
    set(SHIN, i, knee, SPINE.copy(foot).sub(knee), ahead)
    // The boots stay on the feet when the skis come off.
    if (J.face) set(BOOT, i, foot, SPINE.negate(), ahead)
    follow(UPPER, i, shoulder, elbow, bones[TORSO], -1)
    follow(FORE, i, elbow, hand, bones[bone(UPPER, i)], 1)
    set(HAND, i, hand, SPINE.copy(J.tip[i]).sub(hand), B.copy(hand).sub(elbow))
    set(RUNNER, i, J.skiAt[i], SPINE.crossVectors(J.skiDir[i], B.crossVectors(J.skiUp[i], J.skiDir[i])), J.skiDir[i])
    if (J.toe) set(BOOT, i, foot, J.skiUp[i], J.toe[i])
    else if (!J.face) bones[bone(BOOT, i)].copy(bones[bone(RUNNER, i)]).setPosition(foot)
  }
  return bones
}
