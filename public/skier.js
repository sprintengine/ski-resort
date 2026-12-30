// You and your friends on the mountain: a body that can be posed, how it stands on the snow, and what happens in a fall. Its shape is
// in body.js, its poses are in riders.js and its colours in loadout.js.
import * as THREE from 'three'
import { shape } from './body.js'
import { dyes, KINDS, PRESETS } from './loadout.js'
import { figure } from './paint.js'
import { joints, newBones, place } from './riders.js'
import { pitch, ROCK } from './ski.js'
import { SKIS } from './skis.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const UP = V(0, 1, 0)
const SIDES = [-1, 1]

// A rider that can be posed. `look` is one from loadout.js, or the number of a preset. `wear` changes everything about it except the kind,
// which has another shape, and answers false for a look of another kind.
// Whoever is on `foot` has nothing under their boots, and shows their face under a hat.
export function skier(look = 0, foot = false) {
  const lookOf = (v) => (typeof v === 'number' ? PRESETS[v % PRESETS.length] : v)
  look = lookOf(look)
  const kind = foot ? 'foot' : KINDS[look.kind],
    head = ({ hat, skis = 0 }) => ({ hat: !!hat, bare: !!hat && foot, under: skis ? SKIS[skis].width : 0 }),
    bones = newBones(),
    root = figure(shape(kind, 0, head(look)), shape(kind, 1, head(look)), bones, dyes(look)),
    paint = root.wear,
    kept = {}
  root.kind = kind
  root.bones = bones // for whatever is tied to them
  root.wear = (v) => {
    const next = lookOf(v)
    if (!foot && KINDS[next.kind] !== kind) return false
    if (!!next.hat !== !!look.hat || (next.skis || 0) !== (look.skis || 0)) root.children.slice(0, 2).forEach((o, i) => (o.geometry = shape(kind, i, head(next))))
    look = next
    paint(dyes(look), look.bag)
    return true
  }
  root.wear(look)
  // Close by they have the fine shape, and further away the one that otherwise only throws the shadow.
  root.fine = (near) => (root.children[0].geometry = shape(kind, near ? 0 : 1, head(look)))
  Object.defineProperty(root, 'goofy', { get: () => look.goofy })
  root.show = (J) => place(J, bones)
  root.pose = (o) => root.show((root.J = joints({ goofy: look.goofy, ...o }, kind, kept)))
  return root
}
const MIDDLE = { ski: 0.75, board: 0.75, sledge: 0.5 } // how high above the skis the middle of the body is before it has a pose, which a flip goes round
// The line that somebody spins round is never quite upright: it leans over to the side that they turn to, and stays there while they go round it.
// `v` is how they fly and `whirl` how fast they spin, from -1 to 1. Changes the way up and the place, so that the middle of the body stays where it is.
export function leansOver(p, n, v, whirl) {
  const l = Math.hypot(v.x, v.z)
  if (l < 1 || Math.abs(whirl) < 0.01) return
  const much = 0.2 * whirl,
    [x, z] = [(v.z / l) * much, (-v.x / l) * much]
  n.set(n.x + x, n.y, n.z + z).normalize()
  p.x -= x * 0.85
  p.z -= z * 0.85
}
// Stands a skier on the snow, facing `yaw` and tipped over by `roll`. In the air, `flip` is how many radians they are into a back
// flip, and `spin` how far round to the left if `yaw` does not say so already. A flip of someone who is tipped over goes round on a
// slant, which is what makes a cork.
export function stand(o, p, n, yaw, roll = 0, { flip = 0, spin = 0 } = {}) {
  yaw += spin
  const f = V(Math.sin(yaw), 0, Math.cos(yaw))
  f.addScaledVector(n, -f.dot(n)).normalize()
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(n, f), n, f))
  o.rotateZ(roll)
  o.position.copy(p)
  if (!flip) return
  const middle = o.J?.hip ? 0.55 * o.J.hip.y + 0.45 * o.J.chest.y : (MIDDLE[o.kind] ?? MIDDLE.ski)
  o.position.add(V(0, middle, 0).applyQuaternion(o.quaternion))
  o.rotateX(-flip)
  o.position.add(V(0, -middle, 0).applyQuaternion(o.quaternion))
}

const RUBS = { body: 0.32, slow: 0.25, ski: 0.2 }, // how much the snow holds back what slides on it, and how much more a body that is nearly still, or it would creep on for minutes
  BOUNCE = 0.3,
  AIR = 9.81 / 45 ** 2 // so that nobody falls faster than 45 metres a second
// A fall: loose points joined by sticks. The skis come off and slide away by themselves, and so does a sledge, but a board stays on the feet.
// `blast`, from 0 to 1, is how hard they ran into somebody: then the skis fly up and out, each its own way, and the body turns over more.
export function ragdoll(o, vel, world, falling = false, tumble = 0, blast = 0) {
  o.updateMatrix()
  const J = o.J || joints({}),
    at = (v) => v.clone().applyMatrix4(o.matrix)
  const pts = [],
    add = (v, r = 0.09) => {
      const p = at(v)
      p.y = Math.max(p.y, world.height(p.x, p.z) + r) // or the snow would shoot out whatever is under it
      pts.push({ p, o: p.clone(), was: p.clone(), at: p.clone(), r })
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
  // Both ends of what they ride on, and how far along it lies the place that everything about it is measured from.
  const first = pts.length,
    { kind = 'ski' } = o,
    end = (z, r) => add(J.skiAt[0].clone().addScaledVector(J.skiDir[0], z), r),
    skis =
      kind === 'board'
        ? [[end(-0.74, 0.05), end(0.74, 0.05)]]
        : kind === 'sledge'
          ? [[end(-0.5, 0.01), end(0.6, 0.01)]]
          : SIDES.map((s, i) => [
              add(V(J.foot[i].x, 0.06, J.foot[i].z - 0.7), 0.03),
              add(V(J.foot[i].x, 0.06, J.foot[i].z + 1), 0.03),
            ]),
    part = { ski: 0.41, board: 0.5, sledge: 5 / 11 }[kind]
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
  if (kind === 'board')
    for (const l of limb)
      for (const at of skis[0]) {
        stick(l.foot, at)
        sticks.push([l.knee, at, 0.45, true])
      }
  // Whatever stopped the skis did not stop the head, so the top is thrown forward.
  const base = o.position.y,
    spin = V(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).multiplyScalar(3 + 9 * blast)
  spin.addScaledVector(V(1, 0, 0).applyQuaternion(o.quaternion), -tumble * 0.6)
  const flung = skis.map(() => V(Math.random() - 0.5, 0.5 + 0.5 * Math.random(), Math.random() - 0.5).multiplyScalar(8 * blast))
  pts.forEach((q, i) => {
    const ski = i >= first && kind !== 'board',
      u = vel.clone().multiplyScalar(ski ? (kind === 'sledge' ? 0.9 : 0.75) : 0.55 + 0.4 * Math.max(0, q.p.y - base))
    if (falling) u.copy(vel)
    else u.y += ski ? (kind === 'sledge' ? 0.4 : 1.5 + Math.random()) : 2
    if (ski && blast) u.add(flung[(i - first) >> 1]).add(V(0, (i % 2 ? 2.5 : -1) * blast, 0)) // one end goes up faster, so they turn over
    if (!ski) u.add(V().crossVectors(spin, q.p.clone().sub(o.position)))
    q.o.addScaledVector(u, -1 / 120)
  })
  const d = V(),
    left = pts[hip].p.clone() // where `stays` is counted from
  // A slope throws whoever hits it off down the hill, and only holds them back by how hard they press on it. So they tumble on for as long as it is
  // steeper than `RUBS` says, and come to rest where it is not. `q` is in the ground, which is at `ground` there.
  function glance(q, ground, dt) {
    const n = V(...world.normal(q.p.x, q.p.z))
    d.subVectors(q.p, q.o)
    const into = Math.max(0, -d.dot(n)),
      hit = into / dt
    if (q.r > 0.1) doll.knock = Math.max(doll.knock, hit)
    d.addScaledVector(n, into)
    const along = d.length(),
      rubs = q.r < 0.04 ? RUBS.ski : RUBS.body + RUBS.slow * clamp(1 - along / dt / 5, 0, 1)
    d.multiplyScalar(Math.max(0, 1 - (rubs * into) / (along || 1)))
    if (hit > 2) d.addScaledVector(n, into * BOUNCE)
    // Straight out of the slope, and not straight up, or it would push them back up the hill.
    q.p.addScaledVector(n, (ground - q.p.y) * n.y)
    q.p.y = Math.max(q.p.y, world.height(q.p.x, q.p.z) + q.r)
    q.o.copy(q.p).sub(d)
  }
  const doll = {
    hip: pts[hip].p,
    seen: pts[hip].at, // where it was drawn last
    age: 0,
    speed: 9,
    flail: falling, // whether the arms and legs beat the air, until the ground comes
    since: 0, // seconds since the first knock
    still: 0, // seconds that they have been lying still
    goes: false, // whether they go on down whatever is steep, until it lets them lie, as after a cliff
    stays: 0, // seconds since they last got any further
    knock: 0, // how hard the hardest knock since `draw` was, in metres a second
    step(dt) {
      doll.age += dt
      if (doll.flail) {
        // The hands go round and the feet run, each in its own time, and what they push against is the body.
        const t = doll.age * 13,
          up = d.subVectors(pts[chest].p, pts[hip].p).normalize().clone(),
          side = pts[limb[1].sh].p.clone().sub(pts[limb[0].sh].p).normalize(),
          front = V().crossVectors(side, up),
          push = V()
        limb.forEach((l, i) => {
          for (const [k, turn, much] of [
            [l.hand, t + i * 2.4, 150],
            [l.foot, t * 0.8 + i * Math.PI, 110],
          ]) {
            push.copy(front).multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn))
            if (k === l.hand) push.addScaledVector(side, i ? 0.5 : -0.5).addScaledVector(up, 0.4)
            push.multiplyScalar(much * dt * dt)
            pts[k].p.add(push)
            pts[chest].p.addScaledVector(push, -0.5)
            pts[hip].p.addScaledVector(push, -0.5)
          }
        })
      } else doll.since += dt
      const steep = pitch(world.height, pts[hip].p.x, pts[hip].p.z) > ROCK * 0.85
      for (const q of pts) {
        const vx = q.p.x - q.o.x,
          vy = q.p.y - q.o.y,
          vz = q.p.z - q.o.z
        q.o.copy(q.p)
        q.was.copy(q.p)
        // The air holds back whoever falls for long, up to about 160 km/h.
        const air = doll.goes ? Math.max(0.97, 1 - AIR * Math.hypot(vx, vy, vz)) : 0.9992
        q.p.x += vx * air
        q.p.y += vy * air - 9.81 * dt * dt
        q.p.z += vz * air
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
        // Whoever falls on a roof lies on it, and not in the house.
        const over = world.roof?.(q.p.x, q.p.z),
          y = Math.max(world.height(q.p.x, q.p.z), over && q.was.y > over[0] - 0.35 ? over[0] : -Infinity) + q.r
        const out = q.p.y > y || !over ? world.wall(q.p, 0.12, 0.2) : null
        if (out?.v) q.o.set(q.p.x - out.v.x * dt, q.p.y - out.v.y * dt, q.p.z - out.v.z * dt) // a train takes it along
        if (q.p.y < y) {
          doll.flail = false
          if (doll.goes) {
            glance(q, y, dt)
            continue
          }
          q.p.y = y
          const grip = q.r < 0.04 || steep ? 0.994 : 0.972 // there is nothing to hold on to on rock
          q.o.x = q.p.x - (q.p.x - q.o.x) * grip
          q.o.z = q.p.z - (q.p.z - q.o.z) * grip
          q.o.y = q.p.y - (q.p.y - q.o.y) * 0.4
        }
      }
      doll.speed = pts[hip].p.distanceTo(pts[hip].o) / dt
      doll.still = doll.speed < 0.6 ? doll.still + dt : 0
      doll.stays += dt
      if (left.distanceTo(pts[hip].p) > 3) {
        left.copy(pts[hip].p)
        doll.stays = 0
      }
    },
    // How fast they are going now, and which way.
    going: (to) => to.subVectors(pts[hip].p, pts[hip].o).multiplyScalar(120),
    // Takes all of it a little to the side, whatever it is doing.
    shift(x, z) {
      for (const q of pts)
        for (const p of [q.p, q.o, q.was]) {
          p.x += x
          p.z += z
        }
    },
    // It falls in fixed steps, and is drawn as far between the last two of them as `gone` says, or a fast screen would show the steps.
    draw(gone = 1) {
      for (const q of pts) q.at.lerpVectors(q.was, q.p, gone)
      o.position.set(0, 0, 0)
      o.quaternion.identity()
      const P = (i) => pts[i].at,
        across = P(limb[1].sh).clone().sub(P(limb[0].sh)),
        spine = P(chest).clone().sub(P(hip))
      const face = across.cross(spine).normalize(),
        skiAt = skis.map(([a, b]) => P(a).clone().lerp(P(b), part)),
        skiDir = skis.map(([a, b]) => P(b).clone().sub(P(a)).normalize()),
        skiUp = SIDES.map(() => UP)
      if (kind === 'board') {
        // It lies under the feet, whichever way those are.
        skiUp.fill(P(limb[0].foot).clone().add(P(limb[1].foot)).multiplyScalar(0.5).sub(skiAt[0]).normalize())
        skiAt.push(skiAt[0])
        skiDir.push(skiDir[0])
      } else if (kind === 'sledge') {
        skiAt.push(skiAt[0].clone().addScaledVector(skiDir[0], 0.6).add(V(0, 0.3, 0)))
        skiDir.push(skiDir[0].clone().multiplyScalar(0.6).add(V(0.5, -0.45, 0)).normalize()) // the rope trails beside it
      }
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
        ...{ skiAt, skiDir, skiUp },
        // The boots of somebody on a board are still in its bindings, with the toes over one side of it.
        toe: kind === 'board' ? SIDES.map(() => V().crossVectors(skiDir[0], skiUp[0])) : undefined,
      })
    },
  }
  return doll
}
// How far the body is turned from the skis so that it keeps facing along `hill`, for skis that point along `yaw`.
export function facing(yaw, hill) {
  const a = Math.atan2(Math.sin(yaw - hill), Math.cos(yaw - hill)),
    uphill = clamp((Math.abs(a) - 1.9) / 0.6, 0, 1) // someone who is climbing looks where they are going
  return clamp(a * 0.8, -1.2, 1.2) * (1 - uphill)
}
// The same for somebody who faces the way that the player looks, along `view`. They turn no further than a back can, and stay like that while
// the player looks further round. Nearer to straight behind them they come back to the front, or they would swing from one side to the other there.
const WRUNG = 1.1
export function towardsView(yaw, view) {
  const a = Math.atan2(Math.sin(yaw - view), Math.cos(yaw - view)),
    behind = clamp((Math.abs(a) - 2.3) / 0.7, 0, 1)
  return clamp(a, -WRUNG, WRUNG) * (1 - behind * behind * (3 - 2 * behind))
}
