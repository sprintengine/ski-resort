// The deer that live away from the runs. They graze until someone comes close, and then they bound away.
import * as THREE from 'three'
import { rnd } from './world.js'
import { coatGeo, join, thing, tint } from './paint.js'
import { stand } from './skier.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const COAT = '9a6a48',
  PALE = 'd9b691',
  DARK = '4a3340'
const rod = (r, l, c, from, to) => {
  const a = V(...from),
    b = V(...to),
    g = tint(new THREE.CapsuleGeometry(r, Math.max(0.01, a.distanceTo(b) * l), 3, 7), c)
  return g
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()))
    .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
}
export function wildlife(scene, world) {
  const horns = [-1, 1].flatMap((s) => [
    rod(0.018, 1, PALE, [s * 0.05, 0.14, 0], [s * 0.2, 0.46, -0.1]),
    rod(0.014, 1, PALE, [s * 0.12, 0.3, -0.05], [s * 0.16, 0.45, 0.1]),
  ])
  const parts = {
    body: join([
      rod(0.2, 0.8, COAT, [0, 0.95, -0.42], [0, 1, 0.38]),
      rod(0.07, 0.6, 'fff0dd', [0, 1.02, -0.62], [0, 0.94, -0.68]),
    ]),
    leg: join([rod(0.055, 1, COAT, [0, 0, 0], [0, -0.42, 0]), rod(0.032, 1, DARK, [0, -0.42, 0.02], [0, -0.84, 0])]),
    doe: join([
      rod(0.085, 1, COAT, [0, 0, 0], [0, 0.42, 0.2]),
      rod(0.075, 0.8, COAT, [0, 0.46, 0.2], [0, 0.4, 0.46]),
      rod(0.03, 1, PALE, [-0.06, 0.52, 0.17], [-0.17, 0.6, 0.12]),
      rod(0.03, 1, PALE, [0.06, 0.52, 0.17], [0.17, 0.6, 0.12]),
    ]),
  }
  parts.stag = join([parts.doe, ...horns.map((g) => g.clone().translate(0, 0.42, 0.2))])
  const coats = Object.fromEntries(Object.entries(parts).map(([k, g]) => [k, coatGeo(g, 0.14, 0.035, 2.6)]))
  const make = (k, at) => {
    const o = thing(parts[k], coats[k])
    o.position.set(...at)
    return o
  }
  const herd = []
  for (let tries = 0; herd.length < 15 && tries < 4000; tries++) {
    const x = (rnd() * 2 - 1) * 640,
      z = -350 + rnd() * 1050
    let clear = true
    for (let a = 0; a < 8; a++) if (world.piste(x + Math.cos(a) * 28, z + Math.sin(a) * 28) > 0) clear = false
    if (
      !clear ||
      world.normal(x, z)[1] < 0.88 ||
      !world.trees.some((t) => Math.hypot(t[0] - x, t[2] - z) < 22) ||
      herd.some((d) => Math.hypot(d.p.x - x, d.p.z - z) < 90)
    )
      continue
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Group(),
        legs = [
          [-0.11, 0.86, 0.36],
          [0.11, 0.86, 0.36],
          [-0.11, 0.86, -0.4],
          [0.11, 0.86, -0.4],
        ].map((at) => make('leg', at)),
        neck = make(i ? 'doe' : 'stag', [0, 1.05, 0.46])
      o.add(make('body', [0, 0, 0]), neck, ...legs)
      o.scale.setScalar(i ? 0.95 + rnd() * 0.12 : 1.22)
      o.visible = false
      scene.add(o)
      herd.push({
        o,
        legs,
        neck,
        p: V(x + (rnd() - 0.5) * 11, 0, z + (rnd() - 0.5) * 11),
        yaw: rnd() * 6.3,
        v: 0,
        scared: 0,
        beat: rnd() * 6,
      })
    }
  }
  return (you, t, dt) => {
    for (const d of herd) {
      const dx = d.p.x - you.x,
        dz = d.p.z - you.z,
        far = Math.hypot(dx, dz)
      d.o.visible = far < 260
      if (!d.o.visible) continue
      if (far < 34) d.scared = 5
      d.scared = Math.max(0, d.scared - dt)
      d.v += ((d.scared ? 10.5 : 0) - d.v) * (1 - Math.exp(-2.5 * dt))
      if (d.scared) {
        const away = Math.atan2(dx, dz) + Math.sin(d.beat) * 0.5
        d.yaw += Math.atan2(Math.sin(away - d.yaw), Math.cos(away - d.yaw)) * (1 - Math.exp(-4 * dt))
      }
      d.p.x += Math.sin(d.yaw) * d.v * dt
      d.p.z += Math.cos(d.yaw) * d.v * dt
      world.wall(d.p, 0.4)
      d.p.y = world.height(d.p.x, d.p.z)
      const run = Math.min(1, d.v / 6),
        beat = t * 11 + d.beat,
        bound = Math.max(0, Math.sin(beat)) * 0.55 * run
      stand(
        d.o,
        d.p.clone().add(V(0, bound - 0.05, 0)),
        V(...world.normal(d.p.x, d.p.z))
          .lerp(V(0, 1, 0), 0.6)
          .normalize(),
        d.yaw,
      )
      d.o.rotateX(-Math.cos(beat) * 0.16 * run)
      d.legs.forEach((l, i) => {
        l.rotation.x = (i < 2 ? -1 : 1) * Math.cos(beat) * 0.85 * run
      })
      // Heads go down to the snow while it is quiet, and come up now and then for a look round.
      const graze = (1 - run) * Math.min(1, Math.max(0, Math.sin(t * 0.35 + d.beat) * 3 + 1)) * (far < 60 ? 0 : 1)
      d.neck.rotation.x += (graze * 1.75 - d.neck.rotation.x) * (1 - Math.exp(-3 * dt))
    }
  }
}
