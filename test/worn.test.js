// The tracks that the day leaves on the runs and round the lifts, as numbers.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIRST, LAST } from '../public/conditions.js'
import { BATCH, born, ROW, worn } from '../public/worn.js'

const straight = Array.from({ length: 400 }, (_, i) => [Math.sin(i / 60) * 30, i * 2 - 400, 1]),
  run = { name: 'blue', colour: 'blue', w: 18, pts: straight, line: straight },
  // A lift with one lane at z = 420, and people who come down to it and set off from the top.
  lane = { side: 1, pts: [[0, 460], [0, 455], [0, 450], [0, 420]], far: [0, 5, 10, 40] },
  way = (from) => ({ T: Float32Array.from(Array.from({ length: 80 }, (_, i) => [0, from + i * 4, 0, 5]).flat()), count: 80 }),
  comes = { lanes: [lane], ways: [[[way(100), way(100)]]] },
  // How many tracks go through a square, at an hour.
  many = (w, x, z, half = 20) => {
    const { rows, n } = w.within(x, z, half)
    let sum = 0
    for (let i = 0; i < n; i++) {
      const [hour, base, all] = [rows[i * ROW + 12], rows[i * ROW + 15], rows[i * ROW + 16]]
      for (let k = base; k < Math.min(all, base + BATCH); k++) if (born((k + 0.5) / all) < hour) sum++
    }
    return sum
  }

test('there are more tracks the later it is, and none before the lifts open', () => {
  const w = worn({ runs: [run] }),
    at = (hour) => (w.tide({ x: 0, z: 0 }, 0, 1, 0.8, hour, true), many(w, 0, 0))
  assert.equal(at(8), 0)
  const day = [9, 10.5, 12, 14, 16, 17].map(at)
  day.forEach((n, i) => i && assert.ok(n > day[i - 1], `${day}`))
  assert.ok(day[0] > 0 && day[5] > day[0] * 8, `${day}`)
  assert.equal(born(0), FIRST)
  assert.equal(born(1), LAST)
})
test('there are far more round a lift than on a run', () => {
  const w = worn({ runs: [run] })
  w.lifts([comes], [])
  const { length } = w.ways
  assert.ok(length > 8)
  w.lifts([comes], [])
  assert.equal(w.ways.length, length, 'they are only added once')
  w.tide({ x: 0, z: 200 }, 0, 1, 0.8, 16, true)
  assert.ok(many(w, 0, 415) > 2 * many(w, 0, 100), `${many(w, 0, 415)} and ${many(w, 0, 100)}`)
})
test('no track appears near by while somebody looks at the place', () => {
  const w = worn({ runs: [run] }),
    [path] = w.ways,
    half = 0.8,
    eye = { x: 0, z: -390 }
  let changes = 0,
    hour = 9
  w.tide(eye, 0, 1, half, hour, true)
  for (let t = 0; t < 400; t++) {
    // They ski down, look round on the way, and stand still for a while.
    const yaw = Math.sin(t / 9) * 2.5,
      [fx, fz] = [Math.sin(yaw), Math.cos(yaw)],
      before = path.seen.slice()
    if (t % 50 > 20) eye.z += 2.5
    hour += 0.02
    w.tide(eye, fx, fz, half, hour, false)
    for (let i = 0; i < path.n; i++) {
      if (path.seen[i] === before[i]) continue
      changes++
      const [u, v] = [path.pts[i * 5] - eye.x, path.pts[i * 5 + 1] - eye.z],
        d = Math.hypot(u, v)
      // The same for the tracks at the edge of the run, which lie a long way from its middle.
      for (const off of [-17, 0, 17]) {
        const [a, b] = [u + path.pts[i * 5 + 2] * off, v + path.pts[i * 5 + 3] * off],
          aside = Math.acos((a * fx + b * fz) / Math.hypot(a, b))
        if (before[i]) assert.ok(d > 150 || aside > half + 0.3, `${d.toFixed()} m away and ${aside.toFixed(2)} to the side`)
      }
    }
  }
  assert.ok(changes > 1000, 'and behind their back there are new ones')
  // Whoever looks straight down sees all round.
  const before = path.seen.slice()
  w.tide(eye, 0, 0.1, half, hour + 1, false)
  path.seen.forEach((h, i) => Math.hypot(path.pts[i * 5] - eye.x, path.pts[i * 5 + 1] - eye.z) < 150 && assert.equal(h, before[i]))
})
test('the fresh snow of the morning has none of them', () => {
  const w = worn({ runs: [run] })
  w.tide({ x: 0, z: 0 }, 0, 1, 0.8, 16, true)
  w.tide({ x: 0, z: 0 }, 0, 1, 0.8, 7, false)
  assert.equal(many(w, 0, 0), 0)
})
