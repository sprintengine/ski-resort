// The animals that live away from the runs: deer on the first mountain, and ibex and chamois where there are real cliffs. They graze
// until someone comes close, and then they bound away.
import * as THREE from 'three'
import { rnd } from './world.js'
import { blend, brushed, dye, model, pillow, pipe, place } from './shapes.js'
import { stand } from './skier.js'
import { PHOTO } from './text.js'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const DARK = '3a2a34'
// What each of them looks like. `tall` is where the middle of one is, for whoever takes a photo, and `shy` how near you may come.
const SPECIES = {
  deer: { coat: 'cb8049', back: 'a5653a', pale: 'ecd3b2', rump: 'fff3e4', horn: '8b6040', leg: 'cb8049', shy: 34, tall: 1.5 },
  ibex: { coat: '96745a', back: '6b4c3c', pale: 'cfb394', rump: 'd9c3a4', horn: '6d5a4c', leg: '5a4038', shy: 34, tall: 1.4 },
  chamois: { coat: '6f4a35', back: '4a3029', pale: 'f1dcbb', rump: 'f6e6cc', horn: '352830', leg: '3f2b2c', shy: 45, tall: 1.2 },
}
// The coat is darker along the back and pale underneath.
const fur = (g, { coat, back, pale }, low, high) =>
  dye(g, (_, y, __, n) =>
    n < -0.25
      ? blend(coat, pale, Math.min(1, (-n - 0.25) * 2))
      : blend(coat, back, Math.max(0, Math.min(1, (y - low) / (high - low)))),
  )
const small = (g) => brushed(g, 0.03, 0.014, 3, true)
// A leg hangs from the hip, and narrows down to the hoof.
const leg = (points, thick, c) => [
  pipe(points, thick, c, { flat: 0.75, sides: 7 }),
  small(pillow(0.055, 0.075, 0.085, DARK, 0.7, [0, 1, 0], 8).translate(0, -0.82, points.at(-1)[2] + 0.015)),
]
// The pieces of a deer, in the colours of `k`.
function deer(k) {
  const { coat: COAT, back: BACK, pale: PALE, rump: WHITE, horn: HORN } = k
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
      k,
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
      k,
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
  return {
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
        k,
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
      k.leg,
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
      k.leg,
    ),
    doe,
    stag: [...doe, ...horns],
  }
}
// A goat of the cliffs: a deep chest on shorter, thicker legs. The old ibex has the long horns, with a ridge for every year, and a chamois
// has two small hooks and a dark stripe through a pale face.
function goat(k, slight) {
  const { coat, back, pale, rump, horn } = k,
    d = deer(k),
    ear = (s) =>
      pipe(
        [
          [s * 0.055, 0.42, 0.2],
          [s * 0.13, 0.45, 0.16],
          [s * 0.19, 0.46, 0.13],
        ],
        [0.022, 0.042, 0.008],
        back,
        { sides: 6 },
      ),
    head = [
      fur(
        pipe(
          [
            [0, -0.05, -0.06],
            [0, 0.08, 0.02],
            [0, 0.22, 0.12],
            [0, 0.36, 0.2],
          ],
          slight ? [0.15, 0.14, 0.105, 0.08] : [0.19, 0.18, 0.14, 0.095],
          coat,
          { sides: 9, flat: 0.8 },
        ),
        k,
        0.2,
        0.9,
      ),
      dye(
        pipe(
          [
            [0, 0.37, 0.14],
            [0, 0.4, 0.24],
            [0, 0.35, 0.37],
            [0, 0.29, 0.48],
            [0, 0.27, 0.53],
          ],
          [0.06, 0.094, 0.078, 0.056, 0.04],
          coat,
          { sides: 9, flat: 0.86 },
        ),
        (_, y, z) => (slight ? blend(pale, back, Math.max(0, Math.min(1, (y - 0.4) * 14))) : blend(coat, pale, Math.max(0, Math.min(0.6, (z - 0.36) * 5)))),
      ),
      small(pillow(0.052, 0.045, 0.04, DARK, 0.8, [1, 0, 0], 8).translate(0, 0.285, 0.545)),
      ...[-1, 1].flatMap((s) => [
        small(pillow(0.024, 0.04, 0.05, DARK, 1, [0, 0, 1], 8).translate(s * 0.078, 0.415, 0.3)),
        ear(s),
        ...(slight
          ? [
              // The stripe, from the ear over the eye to the mouth.
              small(
                pipe(
                  [
                    [s * 0.066, 0.43, 0.2],
                    [s * 0.083, 0.405, 0.29],
                    [s * 0.068, 0.335, 0.4],
                    [s * 0.05, 0.285, 0.47],
                  ],
                  [0.02, 0.026, 0.02, 0.012],
                  DARK,
                  { sides: 5, flat: 0.6 },
                ),
              ),
            ]
          : []),
      ]),
      ...(slight ? [] : [pipe([[0, 0.24, 0.44], [0, 0.15, 0.43], [0, 0.09, 0.4]], [0.03, 0.028, 0.006], back, { sides: 5 })]),
    ],
    curve = (points, r) => [-1, 1].map((s) => pipe(points.map(([x, y, z]) => [s * x, y, z]), r, horn, { sides: 7 })),
    HOOK = [
      [0.035, 0.44, 0.2],
      [0.045, 0.58, 0.215],
      [0.058, 0.67, 0.19],
      [0.064, 0.675, 0.14],
      [0.066, 0.63, 0.115],
    ],
    SHORT = [
      [0.045, 0.44, 0.19],
      [0.06, 0.58, 0.15],
      [0.075, 0.67, 0.05],
    ],
    LONG = [
      [0.05, 0.43, 0.2],
      [0.085, 0.67, 0.2],
      [0.13, 0.87, 0.08],
      [0.18, 0.96, -0.13],
      [0.23, 0.92, -0.35],
      [0.26, 0.8, -0.5],
    ],
    path = new THREE.CatmullRomCurve3(LONG.map((p) => V(...p))),
    ridges = [-1, 1].flatMap((s) =>
      Array.from({ length: 9 }, (_, i) => {
        const at = path.getPoint(0.06 + i * 0.09),
          t = path.getTangent(0.06 + i * 0.09)
        // They stand out on the front of the horn.
        return small(pillow(0.075 - i * 0.004, 0.026, 0.05, blend(horn, pale, 0.35), 0.9, [1, 0, 0], 7).rotateX(Math.atan2(t.z, t.y)).translate(s * at.x, at.y - t.z * 0.035, at.z + t.y * 0.035))
      }),
    )
  return {
    ...d,
    body: [
      fur(
        pipe(
          [
            [0, 0.95, -0.56],
            [0, 1.0, -0.44],
            [0, 0.98, -0.16],
            [0, 0.95, 0.12],
            [0, 0.98, 0.36],
            [0, 1.02, 0.54],
          ],
          slight ? [0.11, 0.2, 0.18, 0.195, 0.21, 0.14] : [0.13, 0.225, 0.215, 0.235, 0.25, 0.17],
          coat,
          { sides: 11, flat: 0.8, steps: 14 },
        ),
        k,
        0.95,
        1.22,
      ),
      pillow(0.17, 0.22, 0.1, rump, 0.95, [0, 1, 0], 9).translate(0, 0.96, -0.59),
      pipe([[0, 1.1, -0.58], [0, 1.05, -0.65], [0, 0.98, -0.67]], [0.03, 0.035, 0.01], back),
    ],
    doe: [...head, ...(slight ? curve(HOOK, [0.021, 0.019, 0.015, 0.012, 0.005]) : curve(SHORT, [0.028, 0.022, 0.008]))],
    stag: [...head, ...(slight ? curve(HOOK, [0.024, 0.021, 0.017, 0.013, 0.005]) : [...curve(LONG, [0.05, 0.052, 0.045, 0.036, 0.025, 0.01]), ...ridges])],
  }
}
const SHAPES = { deer, ibex: (k) => goat(k, false), chamois: (k) => goat(k, true) }
const LEGS = [
  [-0.11, 0.86, 0.36],
  [0.11, 0.86, 0.36],
  [-0.11, 0.86, -0.4],
  [0.11, 0.86, -0.4],
]
// One of them, made of six pieces that move. The first of a herd has the antlers or the long horns.
function animal(models, first, neckAt) {
  const make = (k, at) => {
      const o = place(models[k], 9)
      o.position.set(...at)
      return o
    },
    o = new THREE.Group(),
    legs = LEGS.map((at, k) => make(k < 2 ? 'fore' : 'hind', at)),
    neck = make(first ? 'stag' : 'doe', neckAt)
  o.add(make('body', [0, 0, 0]), neck, ...legs)
  o.visible = false
  return { o, legs, neck }
}
const FAR = 260, // metres. Nobody sees them from further away
  ROAM = 60 // and so far one goes from its place on a real mountain, where it would soon come to a run or a village
// A number from 0 to 1 that is always the same for the same place.
const luck = (x, z, i) => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + i * 37.719) * 43758.5453
  return v - Math.floor(v)
}

// Where they live on a real mountain: beside a run, but not on the way to anything, on ground that is steep enough for them.
export const HERDS = {
  wengen: [
    { kind: 'ibex', x: -1567, z: -3738 },
    { kind: 'ibex', x: 291, z: -541 },
    { kind: 'ibex', x: -7410, z: 277 },
    { kind: 'ibex', x: -8760, z: 645 },
    { kind: 'chamois', x: -6611, z: 2346 },
    { kind: 'chamois', x: 84, z: -2908 },
    { kind: 'chamois', x: -1203, z: -493 },
    { kind: 'chamois', x: -2677, z: -2527 },
  ],
  stanton: [
    { kind: 'ibex', x: 1152, z: -1530 },
    { kind: 'ibex', x: -1448, z: -2437 },
    { kind: 'ibex', x: -5500, z: -2980 },
    { kind: 'ibex', x: 5641, z: 4610 },
    { kind: 'chamois', x: 3528, z: -628 },
    { kind: 'chamois', x: -2479, z: 1856 },
    { kind: 'chamois', x: 4088, z: 2540 },
    { kind: 'chamois', x: -4275, z: -1824 },
  ],
  // There are no ibex or chamois in Canada, so all of them are deer.
  whistler: [
    { kind: 'deer', x: -3340, z: -810 },
    { kind: 'deer', x: -1990, z: -290 },
    { kind: 'deer', x: -860, z: -370 },
    { kind: 'deer', x: -1520, z: -2770 },
    { kind: 'deer', x: -70, z: -2914 },
    { kind: 'deer', x: 1082, z: -3142 },
    { kind: 'deer', x: 2226, z: -3586 },
    { kind: 'deer', x: 2466, z: -410 },
  ],
  valleys: [
    { kind: 'ibex', x: 552, z: 570 },
    { kind: 'ibex', x: 1956, z: -4064 },
    { kind: 'ibex', x: 1616, z: 4612 },
    { kind: 'ibex', x: -3006, z: 7360 },
    { kind: 'chamois', x: 3912, z: -3824 },
    { kind: 'chamois', x: -6274, z: 3504 },
    { kind: 'chamois', x: -1658, z: -2574 },
    { kind: 'chamois', x: 1056, z: -7954 },
  ],
  mayrhofen: [
    { kind: 'ibex', x: -2687, z: -2279 },
    { kind: 'ibex', x: -1958, z: -1743 },
    { kind: 'ibex', x: -3825, z: -1368 },
    { kind: 'chamois', x: 265, z: -1685 },
    { kind: 'chamois', x: -1159, z: -761 },
    { kind: 'chamois', x: -6575, z: 1014 },
    { kind: 'deer', x: 4779, z: 2663 },
    { kind: 'deer', x: 1541, z: -1240 },
  ],
  davos: [
    { kind: 'ibex', x: -3080, z: -260 },
    { kind: 'ibex', x: -3440, z: 1510 },
    { kind: 'ibex', x: 610, z: 5180 },
    { kind: 'ibex', x: 2055, z: -10335 },
    { kind: 'chamois', x: 320, z: -3105 },
    { kind: 'chamois', x: -2325, z: -4455 },
    { kind: 'chamois', x: -2655, z: 9375 },
    { kind: 'chamois', x: 3685, z: -9625 },
  ],
  donard: [
    { kind: 'deer', x: 1420, z: -2440 },
    { kind: 'deer', x: 3220, z: 420 },
    { kind: 'deer', x: -2280, z: -2960 },
    { kind: 'deer', x: 860, z: 1660 },
  ],
  // Nothing lives as high as this on Everest. Ibex come up beside the glaciers below K2.
  everest: [],
  k2: [
    { kind: 'ibex', x: -1540, z: 1740 },
    { kind: 'ibex', x: 220, z: 3780 },
    { kind: 'ibex', x: -4840, z: 2300 },
    { kind: 'ibex', x: 480, z: 260 },
  ],
}
// What the file of a mountain says about its own, see local.js.
export const enter = (id, { herds }) => herds && (HERDS[id] = herds)
// `herds` is a list of { kind, x, z }, each of them a place where `many` live. Without it they are deer, and find places for themselves:
// that has to use up as many numbers of the mountain's own sequence as it always has, or friends would no longer see the same trees.
export function wildlife(scene, world, herds, many = 3) {
  const herd = [],
    models = {},
    shapes = (kind) =>
      (models[kind] ??= Object.fromEntries(Object.entries(SHAPES[kind](SPECIES[kind])).map(([k, l]) => [k, model(l, 0.11, 0.022, 2)])))
  if (!herds) {
    const kit = shapes('deer')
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
        const one = animal(kit, !i, [0, 1.05, 0.46]),
          size = i ? 0.95 + rnd() * 0.12 : 1.22
        one.o.scale.setScalar(size)
        scene.add(one.o)
        herd.push({
          ...one,
          ...{ kind: 'deer', first: !i, size },
          p: V(x + (rnd() - 0.5) * 11, 0, z + (rnd() - 0.5) * 11),
          yaw: rnd() * 6.3,
          v: 0,
          scared: 0,
          beat: rnd() * 6,
        })
      }
    }
  } else
    for (const { kind, x, z } of herds)
      for (let i = 0; i < many; i++) {
        const one = animal(shapes(kind), !i, [0, 1.06, 0.44]),
          r = (k) => luck(x, z, i * 7 + k),
          size = (kind === 'ibex' ? 1.05 : 0.88) * (i ? 0.88 + r(1) * 0.12 : 1.1),
          a = (i / many) * 6.28 + r(2)
        one.o.scale.set(size, size * 0.93, size)
        scene.add(one.o)
        const at = [x + Math.sin(a) * 3.5, z + Math.cos(a) * 3.5]
        herd.push({ ...one, kind, first: !i, size, home: at, p: V(at[0], 0, at[1]), yaw: r(3) * 6.3, v: 0, scared: 0, beat: r(4) * 6 })
      }
  // Goes on by `far` metres, unless that is a run, a cliff or too far from home, where it turns.
  const goes = (d, far) => {
    const [x, z] = [d.p.x + Math.sin(d.yaw) * far, d.p.z + Math.cos(d.yaw) * far]
    if (d.home) {
      const ahead = [d.p.x + Math.sin(d.yaw) * 2.5, d.p.z + Math.cos(d.yaw) * 2.5],
        out = Math.hypot(ahead[0] - d.home[0], ahead[1] - d.home[1]),
        groomed = (...at) => world.piste(...at) > 0 || world.road?.(...at) > 0
      if (
        // Whoever has come onto a run by its corner goes on, or they would turn round and round on it.
        ((groomed(...ahead) || groomed(x, z)) && !groomed(d.p.x, d.p.z)) ||
        Math.abs(world.height(...ahead) - d.p.y) > 2.6 ||
        (out > ROAM && out > Math.hypot(d.p.x - d.home[0], d.p.z - d.home[1]))
      )
        return (d.yaw += 0.35 * (d.beat > 3 ? 1 : -1))
    }
    d.p.x = x
    d.p.z = z
  }
  function step(you, t, dt) {
    for (const d of herd) {
      const { shy } = SPECIES[d.kind],
        dx = d.p.x - you.x,
        dz = d.p.z - you.z,
        far = Math.hypot(dx, dz)
      d.o.visible = far < FAR && (!d.home || world.sure(d.p.x, d.p.z))
      if (!d.o.visible) {
        // It walks home while nobody is looking.
        if (d.home && far > FAR && d.v) {
          d.p.x = d.home[0]
          d.p.z = d.home[1]
          d.v = d.scared = 0
        }
        continue
      }
      if (far < shy) d.scared = 5
      d.scared = Math.max(0, d.scared - dt)
      d.v += ((d.scared ? 10.5 : 0) - d.v) * (1 - Math.exp(-2.5 * dt))
      if (d.scared) {
        const away = Math.atan2(dx, dz) + Math.sin(d.beat) * 0.5
        d.yaw += Math.atan2(Math.sin(away - d.yaw), Math.cos(away - d.yaw)) * (1 - Math.exp(-4 * dt))
      }
      if (d.v > 0.05) goes(d, d.v * dt)
      world.wall(d.p, 0.4)
      d.p.y = world.height(d.p.x, d.p.z)
      const run = Math.min(1, d.v / 6),
        beat = t * 11 + d.beat,
        bound = Math.max(0, Math.sin(beat)) * 0.55 * run
      stand(
        d.o,
        d.p.clone().add(V(0, bound - 0.05, 0)),
        V(...world.normal(d.p.x, d.p.z))
          .lerp(V(0, 1, 0), d.home ? 0.3 : 0.6) // on a steep slope they would stand in the air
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
  return {
    step,
    // Those that are out now, for whoever takes a photo of them.
    list: () =>
      herd
        .filter((d) => d.o.visible)
        .map((d) => {
          const { tall } = SPECIES[d.kind],
            id = d.kind === 'deer' && d.first ? 'stag' : d.kind
          return { kind: 'animal', id, name: PHOTO.things[id], many: PHOTO.plural[d.kind], p: [d.p.x, d.p.y + (tall * d.size) / 2, d.p.z], tall: tall * d.size }
        }),
  }
}
