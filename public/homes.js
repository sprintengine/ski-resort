// The shapes of the houses in a real valley: a few painted chalets, barns, hotels and a church, each at several levels of detail.
// Every shape is stretched a little to fit the footprints that are nearest to it in size.
import * as THREE from 'three'
import { beam, blend, box, brushed, dice, dye, mix, model, pillow, sheet, spin } from './shapes.js'
import { tint } from './paint.js'
import { NAVE, roof, TOWER } from './houses.js'
import { placed, shell } from './solids.js'
const { PI, abs, floor, max, min, round, sign, sin, sqrt } = Math
const STONE = ['b9aeb4', 'a097aa', 'cbbdba', '9088a0', 'bcb1b0'],
  PLANK = ['b5764f', 'c18458', 'a96b47', 'c98e62', 'b27350'],
  BEAM = 'c68558',
  DEEP = '3b2247',
  SNOW = 'fdf4e8',
  BLUE = 'a9b1ee',
  LIME = ['f3e9dc', 'e9dcd2', 'f7eee2', 'e4d8d6']
// What a piece is made of. Each house has a tone of its own for its wood, its shutters and the walls of its ground floor, and says
// which of its windows are lit.
export const MADE = { plain: 0, wood: 1, base: 2, shutter: 3, glass: 4, snow: 5, board: 6 }
export const FOOT = 2 // metres of base under every shape, which are stretched until they reach the ground
const pick = (l, r) => l[floor(r() * l.length)]
const tile = (u0, u1, y0, y1, out, c, along = [1, 0, 0]) =>
  tint(new THREE.PlaneGeometry(u1 - u0, y1 - y0).rotateY(PI).translate((u0 + u1) / 2, (y0 + y1) / 2, -out - 0.025), c, 0, along)
// Marks what a piece is made of. `over` paints it over the wall behind it, and `id` tells one window from the next.
export const of = (kind, g, over = 0, id = 0) => {
  const a = g.attributes.col
  for (let i = 0; i < a.count; i++) a.setW(i, MADE[kind] + 8 * over + 16 * (id % 16))
  return g
}

// `w` is how wide the gable is and `d` how long the ridge. `front` is the side with the balconies: 0 is a gable and 1 is under
// the eaves. `level` is how much of it there is: 0 is close by, and 3 is far away.
export function home({ w, d, h, floors, front = 0, style = 'chalet', rows = [2, 2] }, level, r = roof(w)) {
  const roll = dice(((w * 131 + d * 17 + h * 7) | 0) * 7919 + 13),
    out = [],
    add = (kind, g, over, id) => out.push(of(kind, g, over, id)),
    tall = h / floors,
    barn = style === 'barn',
    hotel = style === 'hotel',
    base = barn ? 0.35 : floors > 1 ? tall : h * 0.36,
    fine = level === 0
  let id = 0
  const plain = (kind, c, y0, y1) => add(kind, brushed(tint(box(w, y1 - y0, d, 0, (y0 + y1) / 2, 0), c), 1, 1, 0))
  plain('base', LIME[0], -FOOT, base)
  plain(hotel ? 'base' : 'wood', hotel ? LIME[1] : level > 1 ? 'a5684a' : '6b3a34', base, h)
  // The gables.
  for (const z of [-1, 1])
    add(
      hotel ? 'base' : 'wood',
      brushed(
        sheet(
          2,
          1,
          (u, v) => [(u * 2 - 1) * (w / 2) * z, v * (1 - abs(u * 2 - 1)) * r + h, (-z * d) / 2],
          level > 1 ? '9a5f45' : '6b3a34',
        ),
        1,
        1,
        0,
      ),
    )
  for (let k = 0; k < 4; k++) {
    const W = k % 2 ? d : w,
      D = (k % 2 ? w : d) / 2,
      gable = k % 2 === 0,
      ahead = k === front,
      on = (kind, g, over, i) => {
        const { brush } = g
        add(kind, Object.assign(spin(g.translate(0, 0, -D), (k * PI) / 2), { brush }), over, i)
      }
    if (level < 2) {
      // The ground floor is rendered or built of stone, and the wood above it is laid in planks.
      const course = fine ? 0.6 : 1.3
      for (let y = -FOOT; y < base - 0.05; y += course) {
        const top = min(base, y + course)
        for (let u = -W / 2; u < W / 2 - 0.05;) {
          const long = fine ? 1.2 + roll() * 2 : 3 + roll() * 3,
            end = W / 2 - u - long < 1 ? W / 2 : u + long
          on('base', brushed(tile(u, end, y, top, 0.03, pick(LIME, roll)), fine ? 0.9 : 1.6, fine ? 0.22 : 0.4, 1.5))
          u = end
        }
      }
      const plank = fine ? 0.42 : 0.95
      for (let y = base; y < (gable ? h + r - 0.7 : h) - 0.1; y += plank) {
        const half = y < h ? W / 2 : (W / 2) * (1 - (y + plank * 0.7 - h) / r)
        if (half < 0.4) break
        const under = gable ? min(1, max(0, (y - h * 0.85) / (r * 1.2))) * 0.4 : 0.45 * max(0, (y - h + 1.5) / 1.5)
        for (let u = -half; u < half - 0.05;) {
          const long = 2.5 + roll() * 4,
            end = half - u - long < 1.2 ? half : u + long
          const g = barn
            ? tile(u, end, y, min(y + plank, gable ? 99 : h), 0.03, blend(pick(PLANK, roll), DEEP, under), [0, 1, 0])
            : tile(
                u,
                end,
                y + 0.01,
                y + plank - 0.02,
                0.03,
                blend(pick(hotel ? LIME : PLANK, roll), hotel ? 'b9b2dc' : DEEP, under),
              )
          on(hotel ? 'base' : 'wood', brushed(g, fine ? 1.4 : 2.2, fine ? 0.15 : 0.34, 1.4))
          u = end
        }
      }
      on('wood', beam([-W / 2 - 0.2, base, -0.08], [W / 2 + 0.2, base, -0.08], 0.28, 0.3, BEAM))
      for (const s of [-1, 1])
        on('wood', beam([s * (W / 2 - 0.12), base, -0.06], [s * (W / 2 - 0.12), h, -0.06], 0.32, 0.32, hotel ? 'c9b0a0' : BEAM))
    }
    if (barn) {
      if (ahead && level < 3) {
        for (const s of [-1, 1])
          on(
            'wood',
            brushed(
              tile(s < 0 ? -1.15 : 0.03, s < 0 ? -0.03 : 1.15, 0.1, min(2.5, h - 0.3), 0.1, '8a5238', [0, 1, 0]),
              1,
              0.16,
              1.6,
            ),
            1,
          )
        if (level < 2) on('wood', beam([-1.35, min(2.6, h - 0.2), -0.14], [1.35, min(2.6, h - 0.2), -0.14], 0.24, 0.24, BEAM), 1)
      }
      continue
    }
    // The windows, with their frames and shutters.
    const n = rows[k % 2],
      gap = W / (n + 0.35),
      door = k === (front ? 0 : 1) ? floor((n - 1) / 2) : -1,
      ww = min(1.25, gap * 0.42),
      wh = min(1.35, tall * 0.5)
    const window = (u, y, W, H) => {
      const a = u - W / 2,
        b = u + W / 2,
        lo = y - H / 2,
        hi = y + H / 2,
        i = id++ * 5
      if (level > 1) {
        const big = level === 3 ? 0.12 : 0
        on('glass', brushed(tile(a - big, b + big, lo - big, hi + big, 0.06, 'ffc65a'), 1, 1, 0), 1, i)
      } else
        for (const p of [0, 1])
          for (const q of [0, 1]) {
            const c = blend(blend('ffa92e', 'ffd76a', roll()), 'fff0b0', q ? 0 : 0.35)
            on(
              'glass',
              brushed(
                tile(mix(a, b, p / 2), mix(a, b, (p + 1) / 2), mix(lo, hi, q / 2), mix(lo, hi, (q + 1) / 2), 0.1, c),
                0.5,
                0.2,
                2.6,
              ),
              1,
              i,
            )
          }
      if (level === 3) return
      if (level < 2) {
        const bar = (p, q, wide, deep) =>
          on('plain', brushed(beam([...p, -deep], [...q, -deep], wide, wide, 'f2e3d0'), 0.7, 0.09, 1.4), 1)
        if (fine) {
          bar([u, lo], [u, hi], 0.07, 0.15)
          bar([a, y], [b, y], 0.07, 0.15)
        }
        for (const x of [a, b]) bar([x, lo], [x, hi], 0.12, 0.14)
        bar([a - 0.06, hi], [b + 0.06, hi], 0.14, 0.15)
        bar([a - 0.1, lo], [b + 0.1, lo], 0.14, 0.18)
        on(
          'snow',
          brushed(pillow(W + 0.3, 0.14, 0.26, SNOW, 0.5, [1, 0, 0], fine ? 10 : 6).translate(u, lo + 0.12, -0.2), 1, 1, 0),
          1,
        )
      }
      const wide = min(0.55, (gap - W) / 2 - 0.1)
      for (const [x0, x1] of [
        [a - 0.06 - wide, a - 0.06],
        [b + 0.06, b + 0.06 + wide],
      ])
        on(
          'shutter',
          brushed(tile(x0, x1, lo - 0.04, hi + 0.06, 0.1, pick(['ffffff', 'e8e4ee', 'f4eee6'], roll), [0, 1, 0]), 0.6, 0.13, 1.8),
          1,
        )
    }
    for (let f = 0; f < floors; f++) {
      const y = floors > 1 ? (f + 0.52) * tall : h * 0.62
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * gap
        if (f === 0 && i === door) {
          const top = min(2.35, h - 0.5)
          if (level < 3) on('shutter', brushed(tile(u - 0.6, u + 0.6, 0.1, top, 0.1, 'd8c8c0', [0, 1, 0]), 0.9, 0.12, 1.8), 1)
          if (level < 2) {
            for (const s of [-0.68, 0.68]) on('wood', beam([u + s, 0, -0.14], [u + s, top + 0.1, -0.14], 0.18, 0.18, BEAM), 1)
            on('wood', beam([u - 0.85, top + 0.1, -0.16], [u + 0.85, top + 0.1, -0.16], 0.22, 0.22, BEAM), 1)
          }
          if (floors > 1) continue
        } else window(u, y, ww, wh)
      }
    }
    if (gable && r > 2.6 && floors > 1)
      for (const s of w > 11 ? [-1, 1] : [0]) window(s * 1.5, h + r * 0.24, min(1, r * 0.3), min(1.1, r * 0.3))
    // The balconies look over the valley.
    if (ahead && level < 4)
      for (let f = 1; f < floors; f++) {
        const y = f * tall + 0.06,
          half = W * (hotel ? 0.47 : 0.45),
          deep = 1.25,
          rail = y + 0.95
        if (level > 1) {
          on('wood', brushed(box3(-half, half, y - 0.1, rail, deep, 'c4845a'), 1, 1, 0))
          if (level === 2) on('snow', beam([-half, rail + 0.06, -deep], [half, rail + 0.06, -deep], 0.24, 0.16, SNOW))
          continue
        }
        on('wood', beam([-half, y, -deep / 2], [half, y, -deep / 2], deep, 0.14, '9c5f42'))
        const run = (a, b) => {
          const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
            n = max(1, round(long / (fine ? 0.34 : 1.1))),
            at = (p, up) => [p[0], up, p[1]]
          on('wood', beam(at(a, rail), at(b, rail), 0.18, 0.13, BEAM))
          on('wood', beam(at(a, y), at(b, y), 0.14, 0.28, BEAM))
          on('snow', brushed(beam(at(a, rail + 0.11), at(b, rail + 0.11), 0.24, 0.12, SNOW), 0.7, 0.14, 1.6))
          for (let i = 0; i <= n; i++) {
            const p = [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)],
              g = beam(at(p, y), at(p, rail), fine ? 0.22 : 0.8, 0.07, pick(PLANK, roll))
            // The boards of a railing are flat, and stand along it.
            on('wood', brushed(a[0] === b[0] ? turn(g, p) : g, 0.8, 0.14, 1.2))
          }
        }
        run([-half, -deep], [half, -deep])
        run([-half, 0], [-half, -deep])
        run([half, 0], [half, -deep])
        if (fine)
          for (let i = 0; i < 4; i++) {
            const x = mix(-half + 0.3, half - 0.3, i / 3)
            on('wood', beam([x, y - 0.9, 0], [x, y - 0.12, -deep], 0.16, 0.18, BEAM))
          }
      }
  }
  cover(out, { w, d, h, r, level, barn, roll })
  return out
}
// A box in front of a wall, from the wall outwards.
const box3 = (x0, x1, y0, y1, deep, c) =>
  tint(box(x1 - x0, y1 - y0, deep, (x0 + x1) / 2, (y0 + y1) / 2, -deep / 2), c, 0, [1, 0, 0])
const turn = (g, [x, z]) => spin(g.translate(-x, 0, -z), PI / 2).translate(x, 0, z)
export const chimney = ({ w, d, h }) => [w * 0.2, h + roof(w) * 0.62 + 1.75, d * 0.18]

function cover(out, { w, d, h, r, level, barn, roll }) {
  const over = d / 2 + (barn ? 0.6 : 1.1),
    pitch = r / (w / 2),
    ex = w / 2 + (barn ? 0.6 : 1),
    line = (x) => h + r - abs(x) * pitch,
    add = (kind, g) => out.push(of(kind, g))
  const thick = barn ? 0.75 : 0.95
  if (level > 1) {
    // Two slabs of snow on dark boards.
    for (const s of [-1, 1]) {
      if (level === 2)
        add('wood', brushed(beam([0, line(0) + 0.05, 0], [s * ex, line(ex) + 0.05, 0], over * 2, 0.24, 'b06a48'), 1, 1, 0))
      add(
        'snow',
        brushed(
          beam([-s * 0.1, line(0) + thick / 2, 0], [s * (ex + 0.05), line(ex) + thick / 2 + 0.1, 0], over * 2 + 0.1, thick, SNOW),
          2.2,
          0.6,
          level === 2 ? 1 : 0,
        ),
      )
    }
    if (!barn) {
      const [x, y, z] = chimney({ w, d, h })
      add('base', brushed(tint(box(0.9, 2.4, 0.9, x, y - 1.2, z), 'cfc2c4'), 1, 1, 0))
      add('snow', brushed(tint(box(1.05, 0.35, 1.05, x, y + 0.1, z), SNOW), 1, 1, 0))
    }
    return
  }
  const fine = level === 0
  for (const s of [-1, 1]) {
    add('wood', brushed(beam([0, line(0) + 0.1, 0], [s * ex, line(ex) + 0.1, 0], over * 2, 0.16, '8d5038'), 1.4, 0.24, 1))
    for (const z of [-over, over]) add('wood', beam([0, line(0) - 0.02, z], [s * ex, line(ex) - 0.02, z], 0.16, 0.38, 'dc9a66'))
    if (fine)
      for (let z = -d / 2 + 0.5; z < d / 2; z += 1.6)
        add(
          'wood',
          brushed(
            beam([s * (w / 2 - 0.1), line(w / 2) - 0.1, z], [s * (ex - 0.05), line(ex) - 0.08, z], 0.16, 0.2, '9a5a3e'),
            1,
            0.16,
            0.8,
          ),
        )
  }
  for (const x of fine ? [0, -w * 0.27, w * 0.27, -w / 2, w / 2] : [0, -w / 2, w / 2])
    add('wood', brushed(beam([x, line(x) - 0.2, -over - 0.08], [x, line(x) - 0.2, over + 0.08], 0.28, 0.3, BEAM), 1.2, 0.16, 0.7))
  const ease = (t) => sin(((t * 2 - 1) * PI) / 2),
    lump = roll() * 9
  add(
    'snow',
    brushed(
      dye(
        sheet(
          fine ? 22 : 12,
          fine ? 14 : 8,
          (u, v) => {
            const a = ease(u),
              b = ease(v),
              x = a * (ex + 0.14),
              soft = sqrt(x * x + 0.3) - 0.25,
              full = sqrt(max(0, 1 - abs(a) ** 9)) * sqrt(max(0, 1 - abs(b) ** 11)),
              wave = 0.1 * sin(x * 1.7 + lump) + 0.07 * sin(x * 3.9 + lump * 2),
              deep = thick + 0.13 * sin(x * 0.9 + lump) * sin(b * 5 + lump),
              tall = h + r - soft * pitch + 0.12 + full * deep - (1 - full) * (0.06 + 0.08 * sin(b * 11 + lump + x)),
              l = Math.hypot(1, pitch)
            return [x, tall, b * (over + 0.18 + wave * abs(b) ** 6), [sign(x || 1) / l, -pitch / l, 0]]
          },
          SNOW,
        ),
        (_, __, ___, n) => blend(SNOW, BLUE, max(0, 0.62 - n) * 1.1),
      ),
      fine ? 1.15 : 1.9,
      fine ? 0.28 : 0.5,
      1.7,
    ),
  )
  // `dye` leaves alone what a piece is made of.
  if (barn) return
  const [cx, cy, cz] = chimney({ w, d, h })
  add('base', brushed(tint(box(0.95, 2.8, 0.95, cx, cy - 1.45, cz), pick(STONE, roll)), 0.5, 0.18, 1.6))
  add('base', tint(box(1.2, 0.2, 1.2, cx, cy - 0.12, cz), '8f88a0', 0, [1, 0, 0]))
  add('snow', pillow(1.3, 0.5, 1.3, SNOW, 0.6, [1, 0, 0], fine ? 10 : 7).translate(cx, cy + 0.14, cz))
}
// A house a mile away: walls, a white roof and three lights.
export function speck({ w, d, h }) {
  const r = roof(w),
    out = [],
    x = w / 2 + 0.9,
    z = d / 2 + 0.9,
    low = h - (0.9 * r) / (w / 2),
    flat = (kind, c, ...p) => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3))
      g.computeVertexNormals()
      out.push(of(kind, brushed(tint(g, c), 1, 1, 0)))
    },
    quad = (kind, c, a, b, e, f) => flat(kind, c, a, b, e, a, e, f)
  for (const s of [-1, 1]) {
    quad(
      'wood',
      '97604a',
      [-s * (w / 2), -FOOT, (s * d) / 2],
      [s * (w / 2), -FOOT, (s * d) / 2],
      [s * (w / 2), h, (s * d) / 2],
      [-s * (w / 2), h, (s * d) / 2],
    )
    quad(
      'wood',
      '8a5644',
      [(s * w) / 2, -FOOT, s * (d / 2)],
      [(s * w) / 2, -FOOT, -s * (d / 2)],
      [(s * w) / 2, h, -s * (d / 2)],
      [(s * w) / 2, h, s * (d / 2)],
    )
    flat('wood', '7d4c40', [(-s * w) / 2, h, (s * d) / 2], [(s * w) / 2, h, (s * d) / 2], [0, h + r, (s * d) / 2])
    quad('snow', SNOW, [0, h + r + 0.9, s * z], [s * x, low + 0.9, s * z], [s * x, low + 0.9, -s * z], [0, h + r + 0.9, -s * z])
    quad('snow', 'd9daf4', [s * x, low + 0.9, s * z], [s * x, low, s * z], [s * x, low, -s * z], [s * x, low + 0.9, -s * z])
    // The edge of the snow on the gable.
    for (const e of [-1, 1])
      quad(
        'snow',
        'e6e4f4',
        [0, h + r + 0.9, e * z],
        [0, h + r, e * z],
        [s * x, low, e * z],
        [s * x, low + 0.9, e * z].map((v) => v),
      )
  }
  return out
}
export const lamps = ({ w, d, h }) => [
  [-w * 0.22, h * 0.7, -d / 2 - 0.1, 0, -1],
  [w * 0.22, h * 0.35, -d / 2 - 0.1, 0, -1],
  [w / 2 + 0.1, h * 0.5, -d * 0.2, 1, 0],
  [-w / 2 - 0.1, h * 0.5, d * 0.15, -1, 0],
  [w * 0.1, h * 0.6, d / 2 + 0.1, 0, 1],
]
// The church: a white nave, and a tower with a steep pointed roof beside its door.
export function church({ w, d, h }, level) {
  const r = w * 0.55,
    out = [],
    roll = dice(4711),
    fine = level === 0,
    bare = level > 1,
    add = (kind, g, over, id) => out.push(of(kind, g, over, id)),
    walls = (W, D, y0, y1, x, z) => {
      add('base', brushed(tint(box(W, y1 - y0, D, x, (y0 + y1) / 2, z), 'e6dad4'), 1, 1, 0))
      if (bare) return
      for (let k = 0; k < 4; k++)
        for (let y = y0; y < y1 - 0.05; y += fine ? 0.7 : 1.4) {
          const across = k % 2 ? D : W,
            g = brushed(
              tile(-across / 2, across / 2, y, min(y1, y + (fine ? 0.7 : 1.4)), 0.03, pick(LIME, roll)),
              fine ? 1.1 : 1.8,
              fine ? 0.24 : 0.45,
              1.4,
            ),
            { brush } = g
          add('base', Object.assign(spin(g.translate(0, 0, -(k % 2 ? W : D) / 2), (k * PI) / 2).translate(x, 0, z), { brush }))
        }
    }
  walls(w, d, -FOOT, h, 0, 0)
  for (const z of [-1, 1])
    add(
      'base',
      brushed(
        sheet(2, 1, (u, v) => [(u * 2 - 1) * (w / 2) * z, v * (1 - abs(u * 2 - 1)) * r + h, (-z * d) / 2], 'e6dad4'),
        1.4,
        0.3,
        bare ? 0 : 1.2,
      ),
    )
  cover(out, { w, d, h, r, level, barn: true, roll })
  // Tall windows down both sides.
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const g = brushed(tile(-0.5, 0.5, h * 0.3, h * 0.8, 0.1, blend('ffb03a', 'ffd76a', roll())), 0.7, 0.16, bare ? 0 : 2.4),
        { brush } = g
      add('glass', Object.assign(spin(g.translate((i - 1.5) * d * 0.21, 0, -w / 2), (s * PI) / 2), { brush }), 1, i * 3 + s)
    }
  const T = TOWER.wide,
    top = h + TOWER.up,
    tip = top + T * 2.5,
    z = TOWER.z
  walls(T, T, -FOOT, top, 0, z)
  add('shutter', brushed(tint(box(1.5, 2.5, 0.3, 0, 1.25, z - T / 2), 'd0b8a8'), 0.8, 0.14, bare ? 0 : 1.6), 1)
  for (let k = 0; k < 4; k++) {
    const put = (kind, g, i) => {
      const { brush } = g
      add(kind, Object.assign(spin(g.translate(0, 0, -T / 2), (k * PI) / 2).translate(0, 0, z), { brush }), 1, i)
    }
    if (level < 3) {
      put('plain', brushed(tile(-0.55, 0.55, top - 3.9, top - 2.1, 0.08, '4a3a58', [0, 1, 0]), 0.6, 0.14, bare ? 0 : 1.6))
      // The clock.
      put(
        'plain',
        brushed(
          tint(new THREE.CircleGeometry(0.75, 14).rotateY(PI).translate(0, top - 1.05, -0.1), '2f3a6a'),
          0.4,
          0.12,
          bare ? 0 : 1.5,
        ),
      )
      put('plain', beam([0, top - 1.05, -0.16], [0, top - 0.5, -0.16], 0.09, 0.05, 'f0c868'))
      put('plain', beam([0, top - 1.05, -0.16], [0.36, top - 1.2, -0.16], 0.09, 0.05, 'f0c868'))
    }
  }
  // Snow lies on the lower half of the pointed roof, and slides off the steep part of it.
  const spire = (r0, r1, y0, y1, kind, c) =>
    add(
      kind,
      brushed(
        tint(new THREE.CylinderGeometry(r1, r0, y1 - y0, 4, 1).rotateY(PI / 4).translate(0, (y0 + y1) / 2, z), c),
        1.2,
        0.2,
        bare ? 0 : 1.7,
      ),
    )
  const R = (T / 2 + 0.35) * Math.SQRT2
  spire(R, R * 0.12, top, mix(top, tip, 0.88), 'wood', '9a4a3c')
  spire(R * 1.06, R * 0.62, top - 0.05, mix(top, tip, 0.36), 'snow', SNOW)
  spire(R * 0.12, 0.02, mix(top, tip, 0.88), tip, 'plain', 'e0b060')
  add('plain', beam([0, tip - 0.2, z], [0, tip + 1.3, z], 0.1, 0.1, 'e0b060'))
  add('plain', beam([-0.4, tip + 0.8, z], [0.4, tip + 0.8, z], 0.1, 0.1, 'e0b060'))
  return out
}

// The shapes that there are. A house takes the one that has to be stretched the least.
export const SHAPES = [
  { w: 5.5, d: 5.5, h: 2.9, floors: 1, style: 'barn' },
  { w: 5.5, d: 9.5, h: 2.9, floors: 1, front: 1, style: 'barn' },
  { w: 7, d: 7, h: 2.9, floors: 1, rows: [2, 2] },
  { w: 7.5, d: 12, h: 3.2, floors: 1, front: 1, rows: [2, 4] },
  { w: 9.5, d: 9, h: 5.5, floors: 2, rows: [3, 2] },
  { w: 9, d: 14.5, h: 5.5, floors: 2, front: 1, rows: [2, 4] },
  { w: 14, d: 13.5, h: 7.1, floors: 3, rows: [4, 4] },
  { w: 12.5, d: 21, h: 7.1, floors: 3, front: 1, rows: [3, 6] },
  { w: 15, d: 32, h: 10.5, floors: 4, front: 1, style: 'hotel', rows: [4, 9] },
  { w: 26, d: 27, h: 7.1, floors: 3, rows: [8, 8] },
  { w: 15, d: 30, h: 3.4, floors: 1, front: 1, rows: [4, 9] },
  { ...NAVE, style: 'church' },
]
export const CHURCH = SHAPES.length - 1
// Which shape a house gets, how it is stretched, and which way it is turned. The ridge of a shape lies along its z.
export function choose({ w, d, wall, a, kind }) {
  let best = null
  SHAPES.forEach((s, i) => {
    if ((kind === 2) !== (s.style === 'church') || (kind === 4) !== (s.style === 'barn') || (kind === 3 && s.floors < 3)) return
    if (s.style === 'hotel' && kind !== 3 && w * d < 420) return
    const [span, long] = s.front ? [d, w] : [w, d],
      of = [span / s.w, long / s.d, wall / s.h],
      // The ridge of a big house runs the long way, or its gable would be as wide as a street.
      cost = of.reduce((n, v) => n + Math.log(v) ** 2, 0) + (span > 17 && span > long ? 9 : 0)
    if (!best || cost < best.cost)
      best = { cost, shape: i, size: [of[0], of[2], of[1], roof(span) / roof(s.w)], turn: s.front ? a - PI / 2 : a }
  })
  return best
}
// What is solid of a house, as it is drawn: walls, roof and balconies. A church has a tower instead of balconies.
export function parts(h) {
  const { shape, size, turn } = choose(h),
    s = SHAPES[shape],
    [across, up, along, rise] = size,
    church = s.style === 'church',
    barn = church || s.style === 'barn',
    tall = s.h / s.floors,
    half = (s.front ? s.d * along : s.w * across) * (s.style === 'hotel' ? 0.47 : 0.45),
    list = shell({
      ...{ w: s.w * across, d: s.d * along, h: h.wall, r: (church ? s.w * 0.55 : roof(s.w)) * rise, front: s.front },
      ...{ side: (barn ? 0.7 : 1.1) * across, end: church ? 0.75 * along : barn ? 0.75 : 1.25, snow: (barn ? 0.6 : 0.8) * rise },
      rows: barn ? [] : Array.from({ length: s.floors - 1 }, (_, i) => [(i + 1) * tall * up, half]),
    })
  if (church)
    list.push({
      ...{ u: 0, v: TOWER.z * along, w: TOWER.wide * across, d: TOWER.wide * along },
      ...{ low: -Infinity, top: h.wall + TOWER.up * rise },
    })
  return placed(list, { x: h.x, y: h.y, z: h.z, a: turn, low: h.y - h.low })
}
export const pieces = (shape, level) => (shape === CHURCH ? church(SHAPES[shape], level) : home(SHAPES[shape], level))

// All the corners of a shape and of the strokes on it, in one list that many copies can share.
// `broad` makes every stroke so many times as big, for a shape that is seen from further away. `lamps` are lights that are too far
// away to be windows.
export function bake(list, broad = 1, lamps = []) {
  for (const g of list) {
    const [len, wid, cover, last] = g.brush || [0.95, 0.15, 1.3]
    g.brush = [len * broad, wid * broad, cover, last]
  }
  const { g, coat } = model(list, 0.95, 0.15, 1.3),
    p = g.attributes.position,
    n = coat.instanceCount,
    corners = p.count + (n + lamps.length) * 4,
    at = new Float32Array(corners * 3),
    nor = new Int8Array(corners * 4),
    dir = new Int8Array(corners * 4),
    col = new Uint8Array(corners * 4),
    cor = new Int8Array(corners * 4),
    siz = new Uint16Array(corners * 2),
    ix = []
  const c = g.attributes.col,
    m = g.attributes.normal
  at.set(p.array)
  for (let i = 0; i < p.count; i++) {
    for (let k = 0; k < 3; k++) {
      nor[i * 4 + k] = m.array[i * 3 + k] * 127
      col[i * 4 + k] = c.array[i * 4 + k] * 255
    }
    col[i * 4 + 3] = round(c.array[i * 4 + 3])
    ix.push(i)
  }
  const { iPos, iNor, iTan, iCol, iSize } = coat.attributes
  for (let i = 0; i < n; i++) {
    const b = p.count + i * 4
    for (let k = 0; k < 4; k++) {
      const j = b + k
      for (let e = 0; e < 3; e++) {
        at[j * 3 + e] = iPos.array[i * 4 + e]
        nor[j * 4 + e] = iNor.array[i * 3 + e] * 127
        dir[j * 4 + e] = iTan.array[i * 3 + e] * 127
        col[j * 4 + e] = iCol.array[i * 4 + e] * 255
      }
      col[j * 4 + 3] = round(iCol.array[i * 4 + 3])
      cor.set([k === 1 || k === 2 ? 1 : 0, k < 2 ? -1 : 1, 1, (iPos.array[i * 4 + 3] % 1) * 127], j * 4)
      siz.set([min(65535, iSize.array[i * 2] * 8192), min(65535, iSize.array[i * 2 + 1] * 8192)], j * 2)
    }
    ix.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  lamps.forEach(([x, y, z, u, v], i) => {
    const b = p.count + (n + i) * 4
    for (let k = 0; k < 4; k++) {
      at.set([x, y, z], (b + k) * 3)
      nor.set([u * 127, 0, v * 127], (b + k) * 4)
      dir.set([v * 127, 0, -u * 127], (b + k) * 4)
      col.set([255, 198, 90, MADE.glass + 16 * i], (b + k) * 4)
      cor.set([k === 1 || k === 2 ? 1 : 0, k < 2 ? -1 : 1, 1, 64], (b + k) * 4)
      siz.set([12000, 9000], (b + k) * 2)
    }
    ix.push(b, b + 1, b + 2, b, b + 2, b + 3)
  })
  return { at, nor, dir, col, cor, siz, ix, solid: p.count / 3, strokes: n }
}
