// Draws the piste machines of groomers.js: the machines, their lamps, which can be seen from across the valley, and the snow that they
// have combed. It also keeps players from going through one.
import * as THREE from 'three'
import { DAY, hourAt, NIGHT } from './clock.js'
import { at, BODY, groomers, inWay, night, shove, shut, strips, TAIL, wait, WIDE, works } from './groomers.js'
import { combed, lamps, RICH, tint } from './paint.js'
import { beam, box, brushed, model, pillow, pipe, place, sheet } from './shapes.js'
const { abs, cos, hypot, max, min, sin } = Math
const AMBER = 'f2a23a',
  DEEP = 'c8662c',
  CREAM = 'f6e7c8',
  STEEL = '6f70a8',
  DARK = '3d3a72',
  NIGHTLY = '2c2756',
  SNOW = 'fdf4e8',
  LAMP = 'fff3cf'
const FAR = 2600, // metres from which their lamps are seen,
  SEEN = 650, // and the machines themselves,
  COMBED = 850, // and the snow behind them
  HEARD = 130
const UPRIGHT = [0, 1, 0]
const smooth = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v))

// One machine, which looks towards positive z and stands on the ground in the middle of its tracks.
function machine() {
  const parts = [],
    last = (g, len = 0.25) => brushed(g, len, 0.06, 2.5, true)
  for (const s of [-1, 1]) {
    const x = s * 1.42
    parts.push(brushed(pillow(1.25, 1, 5.5, NIGHTLY, 0.38, [0, 0, 1], 16).translate(x, 0.5, 0), 0.6, 0.12, 2))
    // The bars across the tracks, which bite into the snow.
    for (let i = -6; i <= 6; i++) {
      const z = i * 0.4,
        y = 0.99 - 0.24 * max(0, abs(i) - 5)
      parts.push(last(beam([x - 0.6, y, z], [x + 0.6, y, z], 0.11, 0.09, STEEL)))
    }
    for (const [y, z] of [[0.72, 2.62], [0.4, 2.72], [0.72, -2.62], [0.4, -2.72]]) parts.push(last(beam([x - 0.6, y, z], [x + 0.6, y, z], 0.1, 0.1, STEEL)))
    for (const z of [-1.9, -0.95, 0, 0.95, 1.9]) parts.push(last(pipe([[s * 2.02, 0.45, z], [s * 2.1, 0.45, z]], [0.33, 0.3], STEEL, { sides: 10 })))
    // A guard over each track.
    parts.push(beam([x, 1.1, -2.2], [x, 1.1, 1.4], 1.3, 0.09, DEEP))
  }
  parts.push(
    tint(box(1.7, 0.8, 4.8, 0, 0.85, 0), DARK, 0, [0, 0, 1]),
    // The engine is behind the cabin, with snow on top of it.
    tint(box(2.5, 0.85, 2.3, 0, 1.55, -1.15), AMBER, 0, [0, 0, 1]),
    tint(box(2.56, 0.16, 2.36, 0, 1.3, -1.15), CREAM, 0, [0, 0, 1]),
    pillow(2.3, 0.26, 1.9, SNOW, 0.5).translate(0, 2.02, -1.3),
    pipe([[0.95, 1.9, -0.35], [0.95, 2.75, -0.35], [0.95, 2.95, -0.5]], 0.09, DARK, { sides: 7 }),
    // The cabin, with a light on in it.
    tint(box(2.5, 0.72, 1.9, 0, 1.5, 1.1), AMBER, 0, [1, 0, 0]),
    tint(box(2.56, 0.13, 1.96, 0, 1.24, 1.1), CREAM, 0, [1, 0, 0]),
    brushed(tint(box(2.2, 0.92, 1.66, 0, 2.28, 1.05), 'ffcf7a', 0.75, [0, 1, 0]), 0.5, 0.12, 2),
    tint(box(2.5, 0.16, 2.05, 0, 2.8, 1.05), DEEP, 0, [1, 0, 0]),
    pillow(2.2, 0.17, 1.5, SNOW, 0.5).translate(0, 2.9, 0.85),
    // Whoever drives it.
    pillow(0.5, 0.6, 0.35, '4a2c5c', 0.7).translate(0, 2.08, 1.93 - 0.25),
  )
  for (const x of [-1.13, 1.13])
    for (const z of [0.22, 1.9]) parts.push(last(beam([x, 1.84, z], [x * 0.97, 2.76, z - (z > 1 ? 0.06 : 0)], 0.13, 0.13, DEEP)))
  parts.push(last(beam([0.38, 1.86, 1.9], [0.38, 2.74, 1.88], 0.05, 0.05, DARK)))
  // The lamps on the roof look forwards and back, and there are two more over the blade.
  for (const x of [-0.95, -0.45, 0.45, 0.95]) parts.push(last(tint(box(0.32, 0.2, 0.16, x, 2.98, 2.02), LAMP, 1, [1, 0, 0])))
  for (const x of [-0.8, 0.8]) {
    parts.push(last(tint(box(0.36, 0.2, 0.12, x, 1.5, 2.08), LAMP, 1, [1, 0, 0])))
    parts.push(last(tint(box(0.3, 0.18, 0.14, x, 2.92, 0.02), LAMP, 1, [1, 0, 0])))
  }
  parts.push(last(pipe([[-0.7, 2.86, 0.5], [-0.7, 3.14, 0.5]], [0.13, 0.11], 'ff8a2c', { sides: 8 })))
  for (const g of parts.slice(-1)) for (let i = 0; i < g.attributes.col.count; i++) g.attributes.col.setW(i, 1)
  // The blade is hollow, so that the snow rolls over in front of it.
  const blade = (x0, x1, z0, z1) =>
    sheet(1, 6, (u, v) => {
      const a = v * 1.9 - 0.75
      return [x0 + (x1 - x0) * u, 0.08 + v * 1.08, z0 + (z1 - z0) * u + 0.42 * (1 - cos(a)) - 0.1, [1, 0, 0]]
    }, AMBER)
  parts.push(blade(-1.5, 1.5, 3.55, 3.55), blade(-2.15, -1.5, 3.95, 3.55), blade(1.5, 2.15, 3.55, 3.95))
  parts.push(last(beam([-1.5, 0.12, 3.6], [1.5, 0.12, 3.6], 0.1, 0.16, STEEL)), last(beam([-1.5, 1.2, 3.74], [1.5, 1.2, 3.74], 0.12, 0.1, CREAM)))
  parts.push(brushed(pillow(3.9, 0.42, 0.7, SNOW, 0.6).translate(0, 0.12, 4.1), 0.4, 0.1, 2.5))
  for (const x of [-0.6, 0.6]) {
    parts.push(beam([x, 0.75, 2.2], [x, 0.6, 3.36], 0.2, 0.2, STEEL), beam([x, 0.95, -2.2], [x, 0.7, -3.5], 0.18, 0.18, STEEL))
  }
  // The roller that combs the snow, under its cover, and the rubber that smooths it.
  parts.push(
    pipe([[-2.2, 0.32, -3.6], [2.2, 0.32, -3.6]], 0.27, DARK, { sides: 10 }),
    tint(box(4.5, 0.12, 0.95, 0, 0.66, -3.6), AMBER, 0, [1, 0, 0]),
    beam([-2.25, 0.38, -4.02], [2.25, 0.38, -4.02], 0.08, 0.55, DEEP),
    beam([-2.25, 0.22, -4.08], [2.25, 0.22, -4.08], 0.05, 0.3, NIGHTLY),
    pillow(4, 0.14, 0.6, SNOW, 0.5).translate(0, 0.75, -3.55),
  )
  return model(parts, 0.5, 0.09, 2)
}

// `lit(run)` says whether a run has floodlights in the evening, so that nobody works on it before they are out. `ends` are places to keep
// away from, besides the lifts in `planned`.
export async function nightshift(scene, world, { planned, ends = [], lit, breathe }) {
  const crews = await groomers({
      ...{ runs: world.runs, height: world.coarse || world.height, clear: world.clear, closed: shut(planned, ends), lit, breathe },
    }),
    shape = machine(),
    glow = lamps(scene, 700),
    bodies = Array.from({ length: 6 }, () => {
      const o = place(shape, 14)
      o.visible = o.matrixAutoUpdate = false
      scene.add(o)
      return o
    }),
    X = new THREE.Vector3(),
    Y = new THREE.Vector3(),
    Z = new THREE.Vector3(),
    out = [], // the machines that are there now
    solid = [] // and those that somebody can run into
  shape.g.userData.onSnow = true
  for (const c of crews) c.all = Array.from({ length: c.machines }, () => ({ c, x: 0, y: 0, z: 0, yaw: 0, speed: 0 }))
  const push = world.push,
    wall = world.wall,
    shoved = (p, r) => solid.reduce((way, m) => shove(m, p, r) || way, null)
  world.push = (p, r, tall) => shoved(p, r) || push(p, r, tall)
  world.wall = (p, r = 0.3, tall) => shoved(p, r) || wall(p, r, tall)
  let since = 1,
    close = [],
    hum = 0
  const lie = (o, m) => {
    // It lies on the snow as a whole, and does not follow every bump.
    const h = world.height,
      [s, k] = [sin(m.yaw), cos(m.yaw)],
      [a, b] = [h(m.x + s * 2.4, m.z + k * 2.4), h(m.x - s * 2.4, m.z - k * 2.4)],
      [l, r] = [h(m.x + k * 1.6, m.z - s * 1.6), h(m.x - k * 1.6, m.z + s * 1.6)]
    Z.set(s * 4.8, a - b, k * 4.8).normalize()
    X.set(k * 3.2, l - r, -s * 3.2).normalize()
    Y.crossVectors(Z, X).normalize()
    X.crossVectors(Y, Z)
    o.matrix.makeBasis(X, Y, Z).setPosition(m.x, max((a + b) / 2, (l + r) / 2) - 0.03, m.z)
    o.matrixWorldNeedsUpdate = true
  }
  return {
    list: crews,
    out,
    get hum() {
      return hum
    },
    // `players` are those for whom a machine stops. `seen`, `anew` and `dt` are what main.js knows about the picture, see crowd.js, and
    // `tracks` are the ones that a machine wipes out as it goes over them.
    step(sec, eye, players, { seen, anew, dt }, tracks) {
      const t = night(sec),
        hour = hourAt(sec),
        dark = t < 0 ? 0.3 : smooth(-40, 120, t) * 0.65 + 0.35,
        wipes = (since += dt) > 0.25
      out.length = solid.length = 0
      hum = 0
      if (wipes || anew) {
        since = 0
        close = crews.filter((c) => (c.away = hypot(c.x - eye.x, c.z - eye.z) - c.long / 2) < FAR)
      }
      glow.begin()
      let made = false
      for (const c of close) {
        const want = works(c, sec)
        if (anew) {
          c.on = want
          c.shine = want ? 1 : 0
          c.behind = 0
          c.pace = 1
        }
        if (!want && !c.on && !c.shine) continue
        // Whoever is still there in the morning because somebody looks at them goes on with their work.
        const now = (t < 0 ? t + DAY + NIGHT : t) - c.from,
          near = c.away < 80
        if (near || c.behind) wait(c, near && c.on && c.all.some((m) => players.some((p) => abs(p.y - m.y) < 4 && inWay(m, p.x, p.z))), dt)
        for (const [k, m] of c.all.entries()) {
          at(c, k, now - (c.behind || 0), m)
          m.y = world.height(m.x, m.z)
          m.far = hypot(m.x - eye.x, m.y - eye.y, m.z - eye.z)
        }
        // They do not come or go while somebody looks. From far away one only sees lamps, which go on or off.
        if (want !== !!c.on && !c.all.some((m) => [-5, 0, 5].some((d) => seen(m.x + sin(m.yaw) * d, m.z + cos(m.yaw) * d) > 0))) c.on = want
        c.shine = max(0, min(1, (c.shine || 0) + (c.on ? dt : -dt) / 1.5))
        for (const m of c.all) {
          if (c.on) out.push(m)
          if (m.far < 60 && c.on) solid.push(m)
          if (c.on) hum = max(hum, 1 - m.far / HEARD)
          if (c.shine) shine(m, eye, sec, dark * c.shine)
        }
      }
      glow.end()
      out.sort((a, b) => a.far - b.far)
      const most = min(bodies.length, RICH.plain ? 3 : 6)
      bodies.forEach((o, i) => {
        const m = i < most && out[i]
        o.visible = !!m && m.far < SEEN * min(1, RICH.near + 0.2)
        if (o.visible) lie(o, m)
      })
      if (wipes) for (const m of out) if (m.far < 300 && m.speed) for (const l of tracks) l.wipe((x, z) => under(m, x, z))
      // The snow that they have combed stays until the first skiers have been over it for a while.
      const fresh = t < 0 ? 1 - smooth(9.5, 11, hour) : 1
      for (const c of crews) {
        const there = fresh > 0 && (t < 0 || t > c.from) && c.away < (RICH.plain ? 350 : COMBED)
        if (there && !c.snow && !made) {
          made = true // one in each picture
          c.snow = combed(scene, c.all.flatMap((_, k) => strips(c, k)), WIDE)
          c.snow.o.frustumCulled = false
        }
        if (!c.snow) continue
        c.snow.o.visible = there
        c.snow.u.fresh.value = fresh
        c.snow.u.gone.value = t < 0 ? 1e6 : (c.on ? t : min(t, c.until)) - c.from - (c.behind || 0)
        if (c.away > COMBED * 2) {
          c.snow.drop()
          c.snow = null
        }
      }
    },
  }
  // The lamps, as somebody sees them from `eye`: white from in front, dimmer from behind, and an orange one on the roof that goes round.
  function shine(m, eye, sec, on) {
    const [s, k] = [sin(m.yaw), cos(m.yaw)],
      front = ((eye.x - m.x) * s + (eye.z - m.z) * k) / max(1, m.far),
      // It leans with the slope, which nobody can tell from far away.
      n = m.far < 400 ? world.normal(m.x, m.z) : UPRIGHT,
      put = (u, v, y, size, r, g, b, much) => {
        const [x, z] = [s * u + k * v, k * u - s * v]
        glow.glint(m.x + x + n[0] * y, m.y + (y - n[0] * x - n[2] * z) * n[1], m.z + z + n[2] * y, size, r, g, b, much * on)
      }
    if (m.far < 1100) glow.pool(m.x, m.z, m.yaw, on * smooth(1100, 800, m.far))
    const ahead = smooth(-0.15, 0.7, front),
      back = smooth(-0.1, -0.8, front)
    if (m.far < 220) for (const v of [-0.7, 0.7]) put(2.2, v, 2.98, 0.9, 1, 0.88, 0.62, ahead * 0.8)
    else put(2.2, 0, 2.9, 2.2, 1, 0.88, 0.62, 0.25 + ahead * 0.95)
    put(-0.1, 0, 2.95, m.far < 220 ? 0.7 : 1.5, 1, 0.85, 0.6, back * 0.6)
    const turn = 0.5 + 0.5 * cos(sec * 7 + m.c.i * 2.4 + m.c.all.indexOf(m) * 2)
    put(0.5, -0.7, 3.1, 0.6 + 1.3 * turn ** 4, 1, 0.42, 0.06, 0.3 + 0.7 * turn ** 4)
  }
}
const under = (m, x, z) => {
  const on = (x - m.x) * sin(m.yaw) + (z - m.z) * cos(m.yaw),
    side = (x - m.x) * cos(m.yaw) - (z - m.z) * sin(m.yaw)
  return on > -TAIL - 1 && on < BODY.front && abs(side) < WIDE / 2
}
