// The shapes of the houses in a real valley: a few painted chalets, barns, hotels and a church, each at several levels of detail.
// Every shape is stretched a little to fit the footprints that are nearest to it in size.
import * as THREE from 'three'
import { beam, blend, box, brushed, dice, dye, mix, model, pillow, sheet, spin } from './shapes.js'
import { tint } from './paint.js'
import { mark } from './facade.js'
import { gable, icicles, LAMP, pile, PILE, stack, threshold, timber } from './trim.js'
import { KIND, NAVE, roof, TOWER } from './houses.js'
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
  if (level > 1) {
    const plain = (kind, c, y0, y1) => add(kind, brushed(tint(box(w, y1 - y0, d, 0, (y0 + y1) / 2, 0), c), 1, 1, 0))
    plain('base', LIME[0], -FOOT, base)
    plain(hotel ? 'base' : 'wood', hotel ? LIME[1] : 'a5684a', base, h)
    for (const z of [-1, 1])
      add(
        hotel ? 'base' : 'wood',
        brushed(
          sheet(2, 1, (u, v) => [(u * 2 - 1) * (w / 2) * z, v * (1 - abs(u * 2 - 1)) * r + h, (-z * d) / 2], '9a5f45'),
          1,
          1,
          0,
        ),
      )
  }
  for (let k = 0; k < 4; k++) {
    const W = k % 2 ? d : w,
      D = (k % 2 ? w : d) / 2,
      end = k % 2 === 0, // a side with a gable
      ahead = k === front,
      on = (kind, g, over, i) => {
        const { brush } = g
        add(kind, Object.assign(spin(g.translate(0, 0, -D), (k * PI) / 2), { brush }), over, i)
      }
    if (level < 2) {
      // Every wall is a few flat pieces, one above the other. What it is made of is painted on it as it is drawn. They get darker where a
      // roof or a balcony hangs over them.
      const shades = (y) => {
          const under =
            ahead && !barn && floors > 1
              ? max(0, 1 - abs(((y / tall) % 1) - 0.93) * 5) * (y < h - 0.5 && y > tall * 0.5 ? 0.3 : 0)
              : 0
          return max(under, end ? 0 : 0.5 * max(0, (y - h + 1.3) / 1.3))
        },
        upper = hotel ? ['base', 'render', LIME[1], 'b9b2dc'] : ['wood', 'planks', barn ? 'a9684a' : 'b5714c', DEEP],
        band = ([kind, detail, c, dark], y0, y1) => {
          const g = tile(-W / 2 - 0.025, W / 2 + 0.025, y0, y1, 0, c)
          on(
            kind,
            mark(
              dye(g, (_, y) => blend(c, dark, shades(y))),
              detail,
            ),
          )
        },
        rows = (what, y0, y1) => {
          const at = [y0, y1]
          if (!end) at.push(h - 1.3)
          if (ahead && !barn) for (let f = 1; f < floors; f++) at.push(...[-0.75, -0.25, 0, 0.12].map((v) => f * tall + v))
          at.sort((a, b) => a - b)
            .filter((y) => y >= y0 && y <= y1)
            .forEach((y, i, all) => i && y > all[i - 1] + 0.01 && band(what, all[i - 1], y))
        }
      rows(['base', barn ? 'stone' : 'render', LIME[0], 'b9b2dc'], -FOOT, base)
      rows(upper, base, h)
      if (end) {
        const [kind, detail, c, dark] = upper
        for (const g of gable(W, h, r, 0, c, dark)) on(kind, mark(g, detail))
      }
      on('wood', timber([-W / 2 - 0.2, base, -0.08], [W / 2 + 0.2, base, -0.08], 0.28, 0.3, BEAM))
      for (const s of [-1, 1])
        on('wood', timber([s * (W / 2 - 0.12), base, -0.06], [s * (W / 2 - 0.12), h, -0.06], 0.32, 0.32, hotel ? 'c9b0a0' : BEAM))
    }
    if (barn) {
      if (ahead && level < 3) {
        const top = min(2.5, h - 0.3)
        if (level > 1)
          for (const s of [-1, 1])
            on(
              'wood',
              brushed(tile(s < 0 ? -1.15 : 0.03, s < 0 ? -0.03 : 1.15, 0.1, top, 0.1, '8a5238', [0, 1, 0]), 1, 0.16, 1.6),
              1,
            )
        else {
          for (const s of [-1, 1])
            on('wood', mark(tile(s < 0 ? -1.15 : 0.03, s < 0 ? -0.03 : 1.15, 0.1, top, 0.1, '94593c', [0, 1, 0]), 'planks'), 1)
          for (const y of [0.5, top - 0.4]) on('wood', timber([-1.1, y, -0.15], [1.1, y, -0.15], 0.07, 0.16, 'a8683f'), 1)
          on('wood', timber([-1.35, min(2.6, h - 0.2), -0.14], [1.35, min(2.6, h - 0.2), -0.14], 0.24, 0.24, BEAM), 1)
        }
      }
      if (level < 2 && k === (front ? 2 : 3)) stack(on, W, fine)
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
        if (level === 3) return
      } else {
        // The panes and the bars between them are painted on one flat piece, with the room behind it.
        on('glass', mark(tile(a, b, lo, hi, 0.03, 'ffc65a'), 'window', [W, H], i), 1, i)
        const bar = (p, q, wide, deep) => on('plain', timber([...p, -deep / 2], [...q, -deep / 2], deep, wide, 'f2e3d0'), 1)
        if (fine)
          for (const x of [a - 0.03, b + 0.03]) on('plain', timber([x, lo, -0.06], [x, hi, -0.06], 0.1, 0.12, 'f2e3d0'), 1)
        bar([a - 0.08, hi + 0.03], [b + 0.08, hi + 0.03], 0.12, 0.13)
        bar([a - 0.1, lo - 0.03], [b + 0.1, lo - 0.03], 0.1, 0.2)
        if (fine) {
          // Under the windows that look over the valley hang boxes, which are full of snow at this time of the year.
          if (ahead) on('wood', timber([a - 0.02, lo - 0.12, -0.2], [b + 0.02, lo - 0.12, -0.2], 0.26, 0.2, '9a5a3e'), 1)
          on(
            'snow',
            brushed(pillow(W + 0.24, 0.16, ahead ? 0.32 : 0.24, SNOW, 0.5, [1, 0, 0], 7).translate(u, lo + 0.05, -0.17), 1, 1, 0),
            1,
          )
        }
      }
      const wide = min(0.55, (gap - W) / 2 - 0.1)
      for (const [x0, x1] of [
        [a - 0.08 - wide, a - 0.08],
        [b + 0.08, b + 0.08 + wide],
      ]) {
        const c = pick(['ffffff', 'e8e4ee', 'f4eee6'], roll),
          g = level > 1 ? tile(x0, x1, lo - 0.04, hi + 0.06, 0.1, c, [0, 1, 0]) : tile(x0, x1, lo - 0.04, hi + 0.06, 0.045, c)
        on('shutter', level > 1 ? brushed(g, 0.6, 0.13, 1.8) : mark(g, 'shutter', [wide, H + 0.1], i), 1)
      }
    }
    for (let f = 0; f < floors; f++) {
      const y = floors > 1 ? (f + 0.52) * tall : h * 0.62
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * gap
        if (f === 0 && i === door) {
          const top = min(2.35, h - 0.5)
          if (level === 2) on('shutter', brushed(tile(u - 0.6, u + 0.6, 0.1, top, 0.1, 'd8c8c0', [0, 1, 0]), 0.9, 0.12, 1.8), 1)
          if (level < 2) {
            on('shutter', mark(tile(u - 0.6, u + 0.6, 0.1, top, 0.04, 'd8c8c0'), 'door', [1.2, top - 0.1]), 1)
            for (const s of [-0.68, 0.68]) on('wood', timber([u + s, 0, -0.1], [u + s, top + 0.1, -0.1], 0.18, 0.2, BEAM), 1)
            on('wood', timber([u - 0.85, top + 0.1, -0.12], [u + 0.85, top + 0.1, -0.12], 0.22, 0.22, BEAM), 1)
          }
          if (level < 2) threshold(on, u, fine && roll)
          if (floors > 1) continue
        } else window(u, y, ww, wh)
      }
    }
    if (level < 2 && k === (front ? 2 : 3)) stack(on, W, fine)
    if (end && r > 2.6 && floors > 1)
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
        on('wood', timber([-half, y, -deep / 2], [half, y, -deep / 2], deep, 0.14, '9c5f42', 'planks'))
        // The front is one flat piece with a pattern sawn out of it. Each half is as long as it can be measured on its corners.
        const side = (u0, u1, make) => {
          const long = u1 - u0,
            lap = (o) =>
              on('wood', make(mark(tile(u0, u1, y + 0.1, rail - 0.05, o, 'bd7d54'), 'rail', [long, rail - y - 0.15], f)))
          lap(-0.025)
          if (fine) lap(0.015)
        }
        side(-half, half, (g) => g.translate(0, 0, -deep))
        for (const s of [-1, 1]) side(0, deep, (g) => spin(g, PI / 2).translate(s * half, 0, 0))
        const bar = (a, b, up, wide, high, c = BEAM) => timber([a[0], up, a[1]], [b[0], up, b[1]], wide, high, c)
        for (const [a, b] of [
          [
            [-half, -deep],
            [half, -deep],
          ],
          [
            [-half, 0],
            [-half, -deep],
          ],
          [
            [half, 0],
            [half, -deep],
          ],
        ]) {
          on('wood', bar(a, b, rail, 0.18, 0.13))
          on('wood', bar(a, b, y, 0.14, 0.28))
          on('snow', mark(brushed(bar(a, b, rail + 0.11, 0.22, 0.13, SNOW), 0.7, 0.14, fine ? 0.6 : 0), 'snow'))
        }
        // Posts carry the rail, and struts the floor.
        const posts = max(2, round((half * 2) / (fine ? 2.2 : 5)))
        for (let i = 0; i <= posts; i++) {
          const x = mix(-half + 0.08, half - 0.08, i / posts)
          on(
            'wood',
            timber(
              [x, y, -deep - 0.02],
              [x, f < floors - 1 || (end && fine && i % posts === 0) ? y + tall : rail, -deep - 0.02],
              0.15,
              0.15,
              BEAM,
            ),
          )
          if (fine) on('wood', timber([x, y - 0.9, 0], [x, y - 0.12, -deep], 0.16, 0.18, BEAM))
        }
      }
  }
  cover(out, { w, d, h, r, level, barn, roll })
  return out
}
// Where that lantern is on the house, as the shape was made. A barn and a church have none.
export function lantern({ w, d, front = 0, style, rows = [2, 2] }) {
  if (['barn', 'church', 'block'].includes(style)) return undefined
  const k = front ? 0 : 1,
    n = rows[k],
    W = k ? d : w,
    u = (floor((n - 1) / 2) - (n - 1) / 2) * (W / (n + 0.35)) + LAMP[0],
    out = (k ? w : d) / 2 + LAMP[2]
  return k ? [-out, LAMP[1], -u] : [u, LAMP[1], -out]
}
// A box in front of a wall, from the wall outwards.
const box3 = (x0, x1, y0, y1, deep, c) =>
  tint(box(x1 - x0, y1 - y0, deep, (x0 + x1) / 2, (y0 + y1) / 2, -deep / 2), c, 0, [1, 0, 0])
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
    // The boards under the snow lie along the ridge.
    add(
      'wood',
      mark(
        brushed(dressed(beam([0, line(0) + 0.1, 0], [s * ex, line(ex) + 0.1, 0], over * 2, 0.16, '8d5038')), 1, 1, 0),
        'planks',
      ),
    )
    for (const z of [-over, over]) add('wood', timber([0, line(0) - 0.02, z], [s * ex, line(ex) - 0.02, z], 0.16, 0.38, 'dc9a66'))
    if (fine) {
      for (let z = -d / 2 + 0.5; z < d / 2; z += 1.6)
        add('wood', timber([s * (w / 2 - 0.1), line(w / 2) - 0.1, z], [s * (ex - 0.05), line(ex) - 0.08, z], 0.16, 0.2, '9a5a3e'))
      add('plain', icicles(s * (ex + 0.1), line(ex) + 0.1, -over + 0.2, over - 0.2, roll))
    }
  }
  for (const x of fine ? [0, -w * 0.27, w * 0.27, -w / 2, w / 2] : [0, -w / 2, w / 2])
    add('wood', timber([x, line(x) - 0.2, -over - 0.08], [x, line(x) - 0.2, over + 0.08], 0.28, 0.3, BEAM))
  const ease = (t) => sin(((t * 2 - 1) * PI) / 2),
    lump = roll() * 9
  add(
    'snow',
    mark(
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
                lip = 0.06 + 0.08 * sin(b * 11 + lump + x) - 0.2 * b ** 6 * (1 - a ** 8), // at the gables it stays above the boards
                tall = h + r - soft * pitch + 0.12 + full * deep - (1 - full) * lip,
                l = Math.hypot(1, pitch)
              return [x, tall, b * (over + 0.18 + wave * abs(b) ** 6), [sign(x || 1) / l, -pitch / l, 0]]
            },
            SNOW,
          ),
          (_, __, ___, n) => blend(SNOW, BLUE, max(0, 0.62 - n) * 1.1),
        ),
        fine ? 0.75 : 0.7,
        fine ? 0.24 : 0.28,
        fine ? 0.55 : 0.45,
      ),
      'snow',
    ),
  )
  // `dye` leaves alone what a piece is made of.
  if (barn) return
  const [cx, cy, cz] = chimney({ w, d, h })
  add('base', brushed(mark(tint(box(0.95, 2.8, 0.95, cx, cy - 1.45, cz), pick(STONE, roll), 0, [1, 0, 0]), 'stone'), 1, 1, 0))
  add('base', brushed(tint(box(1.2, 0.2, 1.2, cx, cy - 0.12, cz), '8f88a0', 0, [1, 0, 0]), 1, 1, 0))
  add(
    'snow',
    mark(brushed(pillow(1.3, 0.5, 1.3, SNOW, 0.6, [1, 0, 0], fine ? 10 : 7).translate(cx, cy + 0.14, cz), 1, 1, 0), 'snow'),
  )
}
// Lets the wood of a piece run along the ridge.
const dressed = (g) => {
  const a = g.attributes.along
  for (let i = 0; i < a.count; i++) a.setXYZ(i, 0, 0, 1)
  return g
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
// A block of flats, as they stand in the towns: plain walls in a pale colour, a flat roof with snow on it, and a balcony along each
// storey of the side that looks over the valley. facade.js puts the windows in the walls, so there are as many as the real wall
// has room for, however far a block is stretched. The colour of the walls is the tone of the house.
const FACE = 'ffffff'
export function block({ w, d, h, floors }, level) {
  const out = [],
    add = (kind, g, over, id) => out.push(of(kind, g, over, id)),
    plain = (g) => brushed(g, 1, 1, 0),
    tall = h / floors,
    near = level < 2
  for (let k = 0; k < 4; k++) {
    const W = k % 2 ? d : w,
      D = (k % 2 ? w : d) / 2,
      on = (kind, g, over, i) => {
        const { brush } = g
        add(kind, Object.assign(spin(g.translate(0, 0, -D), (k * PI) / 2), { brush }), over, i)
      },
      open = k === 0 && floors > 1
    on('board', plain(tile(-W / 2, W / 2, -FOOT, 0, 0, FACE)))
    for (let f = 0; f < floors; f++) {
      const y = f * tall
      if (near) {
        // Under a balcony it is darker.
        const g = tile(-W / 2, W / 2, y, y + tall, 0, FACE)
        if (open) dye(g, (_, at) => blend(FACE, 'a49fc4', f < floors - 1 && at > y + 0.1 ? 0.75 : 0))
        on('board', mark(g, open && f ? 'doors' : floors > 2 && !f && k === 0 ? 'shops' : 'flats', [W, tall], 0), 0, f * 4 + k)
      } else {
        const n = max(1, round(W / (level === 2 ? 3.6 : 5))),
          gap = W / n,
          wide = gap * (open && f ? 0.6 : 0.42),
          [lo, hi] = open && f ? [0.15, 2.2] : [0.9, 2.2]
        for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * gap
          on('glass', plain(tile(u - wide / 2, u + wide / 2, y + lo, y + hi, 0.06, 'ffc65a')), 1, (f * 7 + i * 3 + k) % 16)
        }
      }
      if (!open || !f || level > 2) continue
      const half = W * 0.47,
        deep = 1.4,
        rail = y + 1
      if (!near) {
        on('board', plain(box3(-half, half, y - 0.1, rail, deep, 'dcd6e2')))
        continue
      }
      on('plain', mark(plain(tint(box(half * 2, 0.18, deep, 0, y - 0.02, -deep / 2), 'cfc8d2', 0, [1, 0, 0])), 'snow'))
      on('wood', mark(tile(-half, half, y + 0.07, rail, deep, 'b98158'), 'planks'))
      on('wood', mark(tint(new THREE.PlaneGeometry(half * 2, rail - y - 0.07).translate(0, (y + 0.07 + rail) / 2, -deep + 0.04), '7d5a48', 0, [1, 0, 0]), 'planks'))
      for (const s of [-1, 1]) on('board', plain(tint(box(0.14, tall - 0.2, deep, s * half, y + tall / 2, -deep / 2), 'e6e0ea', 0, [0, 1, 0])))
      on('snow', mark(brushed(beam([-half, rail + 0.05, -deep], [half, rail + 0.05, -deep], 0.22, 0.14, SNOW), 0.7, 0.14, level ? 0 : 0.5), 'snow'))
    }
    if (!near) on('board', plain(tile(-W / 2, W / 2, 0, h, 0, FACE)))
    // The edge of the roof goes up a little higher than the roof itself.
    on('board', plain(tint(box(W + 0.3, 0.55, 0.3, 0, h + 0.16, 0), 'e2dde6', 0, [1, 0, 0])))
  }
  // The snow on the roof, and the little house on it where the lift ends.
  const cap = (W, D, y, deep, x = 0, z = 0) => {
    const g = tint(box(W, deep, D, x, y + deep / 2, z), SNOW, 0, [1, 0, 0])
    if (!near) return add('snow', plain(g))
    const n = level ? 8 : 14,
      soft = sheet(
        n,
        n,
        (u, v) => {
          const ease = (t) => sin(((t * 2 - 1) * PI) / 2),
            [a, b] = [ease(u), ease(v)],
            full = sqrt(max(0, 1 - abs(a) ** 12)) * sqrt(max(0, 1 - abs(b) ** 12))
          return [x + (a * W) / 2, y + deep * full * (0.86 + 0.14 * sin(a * 7 + b * 3) * sin(b * 8 + 1)), z + (b * D) / 2, [0, -1, 0]]
        },
        SNOW,
      )
    add('snow', mark(brushed(soft, 0.75, 0.26, level ? 0.35 : 0.45), 'snow'))
  }
  cap(w + 0.5, d + 0.5, h + 0.3, 0.6)
  if (floors < 3) return out
  const [x, z] = [w * 0.18, d * 0.12]
  add('board', plain(tint(box(3.4, 2.3, 3.2, x, h + 1.3, z), 'd6d0dc', 0, [1, 0, 0])))
  cap(3.7, 3.5, h + 2.4, 0.4, x, z)
  return out
}

// The church: a white nave, and a tower with a steep pointed roof beside its door.
export function church({ w, d, h }, level) {
  const r = w * 0.55,
    out = [],
    roll = dice(4711),
    fine = level === 0,
    bare = level > 1,
    add = (kind, g, over, id) => out.push(of(kind, g, over, id)),
    walls = (W, D, y0, y1, x, z) => {
      const g = tint(box(W, y1 - y0, D, x, (y0 + y1) / 2, z), bare ? 'e6dad4' : 'f1e8dd', 0, [1, 0, 0])
      add('base', brushed(bare ? g : mark(g, 'render'), 1, 1, 0))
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
      const pane = tile(-0.5, 0.5, h * 0.3, h * 0.8, 0.1, blend('ffb03a', 'ffd76a', roll())),
        g = brushed(bare ? pane : mark(pane, 'window', [1, h * 0.5], i * 3 + s + 1), 1, 1, 0),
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

const STOREY = 2.85 // metres, as in tools/buildings.py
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
  // The blocks of flats, by how many storeys they have. No side may be 32 m long, or `bake` cannot write down how long it is.
  { w: 14, d: 11, h: 2.85, floors: 1, style: 'block' },
  ...[2, 3, 4, 6, 8].flatMap((floors) => [
    { w: 16, d: 12, h: floors * STOREY, floors, style: 'block' },
    { w: 30, d: 14, h: floors * STOREY, floors, style: 'block' },
  ]),
  { ...NAVE, style: 'church' },
]
export const CHURCH = SHAPES.length - 1
// Which shape a house gets, how it is stretched, and which way it is turned. The ridge of a shape lies along its z.
export function choose({ w, d, wall, a, kind }) {
  let best = null
  SHAPES.forEach((s, i) => {
    if ((kind === KIND.block) !== (s.style === 'block')) return
    if ((kind === 2) !== (s.style === 'church') || (kind === 4) !== (s.style === 'barn') || (kind === 3 && s.floors < 3)) return
    if (s.style === 'hotel' && kind !== 3 && w * d < 420) return
    const [span, long] = s.front ? [d, w] : [w, d],
      of = [span / s.w, long / s.d, wall / s.h],
      // The ridge of a big house runs the long way, or its gable would be as wide as a street.
      // How long a block is shows less than how many storeys it has.
      cost = of.reduce((n, v, i) => n + Math.log(v) ** 2 * (kind === KIND.block && i === 2 ? 20 : 1), 0) + (span > 17 && span > long && kind !== KIND.block ? 9 : 0)
    if (!best || cost < best.cost)
      best = { cost, shape: i, size: [of[0], of[2], of[1], kind === KIND.block ? 1 : roof(span) / roof(s.w)], turn: s.front ? a - PI / 2 : a }
  })
  return best
}
// What is solid of a house, as it is drawn: walls, roof and balconies. A church has a tower instead of balconies.
export function parts(h) {
  const { shape, size, turn } = choose(h),
    s = SHAPES[shape],
    [across, up, along, rise] = size
  if (s.style === 'block') {
    const list = [{ u: 0, v: 0, w: h.w + 0.5, d: h.d + 0.5, low: -Infinity, top: h.wall + 0.8 }]
    for (let f = 1; f < s.floors; f++)
      list.push({ u: 0, v: -h.d / 2 - 0.7, w: h.w * 0.94, d: 1.4, low: (f * h.wall) / s.floors - 0.15, top: (f * h.wall) / s.floors + 1.1 })
    return placed(list, { x: h.x, y: h.y, z: h.z, a: turn, low: h.y - h.low })
  }
  const church = s.style === 'church',
    barn = church || s.style === 'barn',
    tall = s.h / s.floors,
    half = (s.front ? s.d * along : s.w * across) * (s.style === 'hotel' ? 0.47 : 0.45),
    list = shell({
      ...{ w: s.w * across, d: s.d * along, h: h.wall, r: (church ? s.w * 0.55 : roof(s.w)) * rise, front: s.front },
      ...{ side: (barn ? 0.7 : 1.1) * across, end: church ? 0.75 * along : barn ? 0.75 : 1.25, snow: (barn ? 0.6 : 0.8) * rise },
      rows: barn ? [] : Array.from({ length: s.floors - 1 }, (_, i) => [(i + 1) * tall * up, half]),
    })
  if (!church) {
    const { u, long } = pile(s.front ? s.w : s.d),
      out = PILE.deep / 2,
      flat = s.front
        ? { u: -u * across, v: (s.d / 2) * along + out, w: long * across, d: PILE.deep }
        : { u: (s.w / 2) * across + out, v: u * along, w: PILE.deep, d: long * along }
    list.push({ ...flat, low: -Infinity, top: (PILE.high + 0.2) * up })
  }
  if (church)
    list.push({
      ...{ u: 0, v: TOWER.z * along, w: TOWER.wide * across, d: TOWER.wide * along },
      ...{ low: -Infinity, top: h.wall + TOWER.up * rise },
    })
  return placed(list, { x: h.x, y: h.y, z: h.z, a: turn, low: h.y - h.low })
}
export const pieces = (shape, level) => ({ church, block })[SHAPES[shape].style]?.(SHAPES[shape], level) ?? home(SHAPES[shape], level)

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
  const { col: c, normal: m, along, mark: made, span } = g.attributes
  at.set(p.array)
  for (let i = 0; i < p.count; i++) {
    for (let k = 0; k < 3; k++) {
      nor[i * 4 + k] = m.array[i * 3 + k] * 127
      col[i * 4 + k] = c.array[i * 4 + k] * 255
    }
    col[i * 4 + 3] = round(c.array[i * 4 + 3])
    ix.push(i)
    if (!made?.array[i * 4]) continue
    // What it is made of, for facade.js. Where a stroke has its corner, a piece has how far it is across itself and up itself.
    for (let k = 0; k < 3; k++) dir[i * 4 + k] = along.array[i * 3 + k] * 127
    cor.set([made.array[i * 4], made.array[i * 4 + 1] * 127, 0, made.array[i * 4 + 2] * 127], i * 4)
    siz.set([span.array[i * 2] * 2048, span.array[i * 2 + 1] * 2048], i * 2)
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
