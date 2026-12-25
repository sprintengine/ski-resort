// The deer that live away from the runs. They graze until someone comes close, and then they bound away.
import * as THREE from 'three'
import { rnd } from './world.js'
import { blend, brushed, dye, model, pillow, pipe, place } from './shapes.js'
import { stand } from './skier.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const COAT = 'cb8049',
  BACK = 'a5653a',
  PALE = 'ecd3b2',
  WHITE = 'fff3e4',
  HORN = '8b6040',
  DARK = '3a2a34'
// The coat is darker along the back and pale underneath.
const fur = (g, low, high) =>
  dye(g, (_, y, __, n) =>
    n < -0.25
      ? blend(COAT, PALE, Math.min(1, (-n - 0.25) * 2))
      : blend(COAT, BACK, Math.max(0, Math.min(1, (y - low) / (high - low)))),
  )
const small = (g) => brushed(g, 0.03, 0.014, 3, true)
// A leg hangs from the hip, and narrows down to the hoof.
const leg = (points, thick) => [
  pipe(points, thick, COAT, { flat: 0.75, sides: 7 }),
  small(pillow(0.055, 0.075, 0.085, DARK, 0.7, [0, 1, 0], 8).translate(0, -0.82, points.at(-1)[2] + 0.015)),
]
export function wildlife(scene, world) {
  const horns = [-1, 1].flatMap((s) => [
    pipe(
      [
        [s * 0.045, 0.56, 0.17],
        [s * 0.11, 0.7, 0.08],
        [s * 0.2, 0.86, 0.06],
        [s * 0.19, 1.04, 0.14],
      ],
      [0.022, 0.02, 0.016, 0.006],
      HORN,
    ),
    pipe(
      [
        [s * 0.09, 0.66, 0.1],
        [s * 0.1, 0.76, 0.2],
        [s * 0.09, 0.84, 0.24],
      ],
      [0.015, 0.012, 0.005],
      HORN,
    ),
    pipe(
      [
        [s * 0.19, 0.83, 0.06],
        [s * 0.27, 0.93, 0.02],
        [s * 0.29, 1.03, 0.03],
      ],
      [0.014, 0.011, 0.005],
      HORN,
    ),
  ])
  const doe = [
    fur(
      pipe(
        [
          [0, -0.03, -0.05],
          [0, 0.08, 0],
          [0, 0.28, 0.1],
          [0, 0.46, 0.17],
        ],
        [0.13, 0.125, 0.09, 0.075],
        COAT,
        { sides: 9, flat: 0.8 },
      ),
      0.3,
      1.2,
    ),
    fur(
      pipe(
        [
          [0, 0.47, 0.1],
          [0, 0.5, 0.2],
          [0, 0.465, 0.33],
          [0, 0.42, 0.45],
          [0, 0.405, 0.5],
        ],
        [0.06, 0.092, 0.075, 0.05, 0.036],
        COAT,
        { sides: 9, flat: 0.85 },
      ),
      0.45,
      0.65,
    ),
    small(pillow(0.05, 0.045, 0.04, DARK, 0.8, [1, 0, 0], 8).translate(0, 0.42, 0.515)),
    pillow(0.075, 0.05, 0.12, PALE, 0.9, [0, 0, 1], 8).translate(0, 0.378, 0.44),
    ...[-1, 1].flatMap((s) => [
      small(pillow(0.024, 0.04, 0.05, DARK, 1, [0, 0, 1], 8).translate(s * 0.074, 0.52, 0.27)),
      pipe(
        [
          [s * 0.055, 0.55, 0.13],
          [s * 0.13, 0.63, 0.1],
          [s * 0.2, 0.7, 0.08],
        ],
        [0.025, 0.05, 0.008],
        BACK,
        { sides: 6 },
      ),
      pipe(
        [
          [s * 0.08, 0.565, 0.15],
          [s * 0.135, 0.625, 0.135],
          [s * 0.18, 0.67, 0.11],
        ],
        [0.012, 0.028, 0.005],
        PALE,
        { sides: 5 },
      ),
    ]),
  ]
  const parts = {
    body: [
      fur(
        pipe(
          [
            [0, 0.96, -0.58],
            [0, 1.0, -0.46],
            [0, 0.99, -0.2],
            [0, 0.96, 0.12],
            [0, 0.98, 0.36],
            [0, 1.02, 0.56],
          ],
          [0.1, 0.195, 0.175, 0.185, 0.2, 0.13],
          COAT,
          { sides: 11, flat: 0.8, steps: 14 },
        ),
        0.95,
        1.2,
      ),
      pillow(0.21, 0.28, 0.12, WHITE, 0.95, [0, 1, 0], 9).translate(0, 0.97, -0.6),
      pipe(
        [
          [0, 1.1, -0.6],
          [0, 1.06, -0.68],
          [0, 0.96, -0.71],
        ],
        [0.03, 0.04, 0.012],
        WHITE,
      ),
    ],
    fore: leg(
      [
        [0, 0.1, 0],
        [0, -0.12, 0],
        [0, -0.4, 0.02],
        [0, -0.68, 0],
        [0, -0.8, 0.02],
      ],
      [0.06, 0.068, 0.034, 0.022, 0.027],
    ),
    hind: leg(
      [
        [0, 0.12, 0.02],
        [0, -0.1, 0.07],
        [0, -0.36, -0.09],
        [0, -0.66, -0.03],
        [0, -0.8, 0],
      ],
      [0.08, 0.115, 0.04, 0.024, 0.028],
    ),
    doe,
    stag: [...doe, ...horns],
  }
  const models = Object.fromEntries(Object.entries(parts).map(([k, l]) => [k, model(l, 0.11, 0.022, 2)]))
  const make = (k, at) => {
    const o = place(models[k], 9)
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
        ].map((at, k) => make(k < 2 ? 'fore' : 'hind', at)),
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
