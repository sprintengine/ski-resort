import assert from 'node:assert/strict'
import { test } from 'node:test'
import { choose } from '../public/areas.js'
choose('wengen') // the size of the ground is settled when the modules load
const { open } = await import('../public/stream.js')
const N = 256,
  S = 2048,
  LONG = 512,
  WEST = -6400,
  NORTH = -6912,
  FAR = 500
const real = (x, z) => 0.01 * x + 0.02 * z,
  near = (a, b) => Math.abs(a - b) < 0.01

// A flat, tilted place of 25 by 27 pieces, with a worker that answers after a few frames, and a graphics card that remembers the
// heights that it is given.
function place({ missing = [], twice = false } = {}) {
  const card = new Float32Array(S * S),
    shaded = { begun: 0, done: 0 },
    blank = new Uint8Array(N * N * 4),
    small = Array(7).fill(blank),
    post = [],
    asked = [],
    worker = {
      postMessage(m) {
        asked.push(m)
        post.length = 0 // a new list takes the place of the last one
        for (const key of m.need) post.push(missing.includes(key) ? { missing: key } : { key })
        if (twice) post.push(...m.need.map((key) => ({ key })))
      },
    },
    answer = (n = 4) => {
      for (const m of post.splice(0, n)) {
        if (m.missing) {
          worker.onmessage({ data: m })
          continue
        }
        const [c, r] = m.key.split('_').map(Number),
          H = new Float32Array(N * N)
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) H[j * N + i] = real(WEST + c * LONG + i * 2, NORTH + r * LONG + j * 2)
        const trees = new Float32Array([WEST + c * LONG + 100, 0, NORTH + r * LONG + 100, 9, 0.5, 0]),
          pictures = { tall: H, lane: new Uint16Array(N * N), ground: small, track: small.slice(0, 4) }
        // A road lies along the west side of every piece.
        const R = Uint8Array.from({ length: N * N }, (_, i) => (i % N < 6 ? 255 : 0))
        worker.onmessage({ data: { piece: { key: m.key, H, M: new Uint8Array(N * N), I: new Uint8Array(N * N), R, trees, houses: [], pictures } } })
      }
    },
    flat = { x: -13000, z: -13000, cell: 1000, w: 27, h: 27, H: new Float32Array(27 * 27).fill(FAR) },
    world = open({ about: { runs: [], first: -9, columns: 25, rows: 27, deep: 24 }, lines: [], far: [flat, flat], worker }),
    planted = new Set()
  world.attach({
    upload(name, level, x, y, w, h, data, from) {
      if (name !== 'height') return
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) card[(y + j) * S + x + i] = data[from + j * w + i]
    },
    plant: (list) => list.forEach((t) => planted.add(t)),
    fell: (list) => list.forEach((t) => planted.delete(t)),
    corners() {},
    shaded: () => shaded,
    expect() {},
  })
  const arrive = async (x, z) => {
    const busy = setInterval(() => answer(9))
    await world.settle(x, z)
    clearInterval(busy)
    shaded.done = ++shaded.begun
    world.arrive()
  }
  return { world, card, shaded, answer, arrive, planted, asked }
}

test('the ground is there when you arrive, and the coarse map lies beyond it', async () => {
  const { world, arrive } = place()
  await arrive(-1400, -2000)
  assert.ok(world.sure(-1400, -2000))
  for (const [x, z] of [
    [-1400, -2000],
    [-1290.7, -2303.2],
    [-1536.5, -2048.5], // where four pieces meet
  ])
    assert.ok(near(world.height(x, z), real(x, z)))
  assert.equal(world.height(5000, 5000), FAR)
  const west = WEST + Math.floor((-1400 - WEST) / LONG) * LONG
  assert.deepEqual(
    [4, 40].map((x) => world.road(west + x, -2000)),
    [1, 0],
  )
  assert.equal(world.road(west + 4, 5000), 0)
})
// Stays there for a while, until everything in the square has come.
async function stay({ world, shaded, answer }, x, z, frames = 1500) {
  for (let f = 0; f < frames; f++) {
    answer(1)
    if (f % 60 === 0) shaded.done = shaded.begun++
    world.follow(x, z, 0, 0, 1 / 60, 50)
  }
}
test('the ground near by is not shown a second time far away, and gives way to the coarse map without a step', async () => {
  const it = place(),
    { world, arrive } = it
  await arrive(-1400, -2000)
  await stay(it, -1400, -2000)
  for (const [a, b] of [
    [4096, 0],
    [0, 4096],
    [-4096, 0],
    [0, -4096],
    [4096, 4096],
  ]) {
    assert.equal(world.height(-1400 + a, -2000 + b), FAR)
    assert.ok(!world.sure(-1400 + a, -2000 + b))
  }
  assert.ok(world.sure(0, -2000)) // so the square is full
  // Across the whole of the edge, also while the square moves.
  const smooth = () => {
    for (let x = -4400; x < 1600; x += 4)
      assert.ok(Math.abs(world.height(x + 4, -2000) - world.height(x, -2000)) < 9, `a step at ${x}`)
  }
  smooth()
  for (let f = 0; f < 400; f++) {
    it.answer(1)
    if (f % 60 === 0) it.shaded.done = it.shaded.begun++
    world.follow(-1400 + f * 2, -2000, 0, 0, 1 / 60, 50)
    if (f % 10 === 0) smooth()
  }
})
test('somebody who comes to the end of the ground is slowed down, stops, and can go back', async () => {
  const { world, arrive } = place({ missing: ['11_9'] }),
    p = { x: -1400, y: 0, z: -2000 },
    v = { x: 20, z: 0 }
  await arrive(-1400, -2000)
  const go = (n) => {
    let waited = false
    for (let i = 0; i < n; i++) {
      const from = { ...p }
      p.x += v.x / 120
      waited = world.hold({ p, v }, from, 1 / 120) || waited
      assert.ok(world.sure(p.x, p.z))
    }
    return waited
  }
  assert.ok(go(4000))
  assert.ok(p.x > -1390 && Math.abs(v.x) < 0.5)
  const edge = p.x
  v.x = -10
  assert.ok(!go(240))
  assert.ok(p.x < edge - 19)
})
test('the ground is always there under somebody who skis fast for miles, and is right wherever it shows', async () => {
  const { world, card, shaded, answer, arrive, planted } = place()
  await arrive(-1400, -2000)
  let [x, z] = [-1400, -2000]
  for (let f = 0; f < 60 * 100; f++) {
    // 40 m a second to the south-east, and then back past the start
    const s = f < 3000 ? 1 : -1.2
    x += (s * 25) / 60
    z += (s * 31) / 60
    if (f % 3 === 0) answer(1)
    if (f % 90 === 0) shaded.done = shaded.begun++ // the shadows go round every second and a half
    world.follow(x, z, s * 25, s * 31, 1 / 60, 50)
    assert.ok(world.sure(x, z), `no ground at ${x}, ${z}`)
    assert.ok(near(world.height(x, z), real(x, z)))
    if (f % 200) continue
    for (let a = -1900; a < 1900; a += 170)
      for (let b = -1900; b < 1900; b += 170) {
        const u = Math.round((x + a) / 2) * 2,
          v = Math.round((z + b) / 2) * 2
        if (!world.sure(u, v)) continue
        assert.ok(near(card[(((v - NORTH) / 2) & 2047) * S + (((u - WEST) / 2) & 2047)], real(u, v)))
      }
  }
  assert.ok(planted.size <= 64)
})
test('nobody can ski onto ground that never comes, and nothing waits for it', async () => {
  const { world, arrive, asked } = place({ missing: ['9_9'] })
  await arrive(-1400, -2000) // in the piece 9_9
  assert.ok(!world.sure(-1400, -2000))
  assert.equal(world.height(-1400, -2000), FAR)
  assert.ok(asked.length < 60)
})
test('a piece that comes twice is only used once', async () => {
  const { world, arrive, planted } = place({ twice: true })
  await arrive(-1400, -2000)
  assert.ok(world.sure(-1400, -2000))
  const at = [...planted].map((t) => `${t[0]} ${t[2]}`)
  assert.equal(new Set(at).size, at.length)
})
test('you can go to another place while the picture still shows the first one', async () => {
  const { world, arrive } = place()
  await arrive(-1400, -2000)
  const frames = setInterval(() => world.follow(-1400, -2000, 0, 0, 1 / 60))
  await arrive(3400, 2600)
  clearInterval(frames)
  assert.ok(world.sure(3400, 2600))
  assert.ok(near(world.height(3400, 2600), real(3400, 2600)))
})
test('the ground goes on to the edge of play, and you can arrive there', async () => {
  const { world, arrive, answer, asked } = place()
  const [west, east, north, south] = world.edge
  for (const [x, z] of [
    [west, north],
    [east, south],
    [east, 0],
  ]) {
    await arrive(x, z)
    assert.ok(world.sure(x, z), `no ground at ${x}, ${z}`)
    assert.ok(near(world.height(x, z), real(x, z)))
    for (let f = 0; f < 120; f++) {
      answer(1)
      world.follow(x, z, 0, 0, 1 / 60, 50)
    }
    assert.ok(world.sure(x, z))
  }
  for (const key of asked.flatMap((m) => [...m.need, ...m.soon])) {
    const [c, r] = key.split('_').map(Number)
    assert.ok(c >= -10 && r >= -1 && c <= 25 && r <= 27, `${key} is too far outside the map`)
  }
})
test('the corner that the map does not have keeps you out, and you can go back', async () => {
  const { world, arrive } = place(),
    south = NORTH + 24 * LONG, // where the pieces before column 0 end
    x = WEST - 900,
    p = { x, y: 0, z: south - 100 },
    v = { x: 0, z: 20 }
  await arrive(p.x, p.z)
  for (let i = 0; i < 4000; i++) {
    const from = { ...p }
    p.z += v.z / 120
    world.hold({ p, v }, from, 1 / 120)
    assert.ok(world.sure(p.x, p.z))
  }
  assert.ok(p.z > south - 60 && p.z < south, `stopped at ${p.z - south}`)
  const edge = p.z
  v.z = -10
  for (let i = 0; i < 240; i++) {
    const from = { ...p }
    p.z += v.z / 120
    world.hold({ p, v }, from, 1 / 120)
  }
  assert.ok(p.z < edge - 19)
})
test('a journey to ground that does not come ends, and the way back works', async () => {
  const { world, shaded, arrive, answer } = place()
  await arrive(-1400, -2000)
  assert.equal(await world.settle(3400, 2600, 700, 0.1), false)
  // The square follows the skier again.
  for (let f = 0; f < 600 && !world.sure(-1400, -2000); f++) {
    answer(4)
    if (f % 30 === 0) shaded.done = shaded.begun++
    world.follow(-1400, -2000, 0, 0, 1 / 60, 50)
  }
  assert.ok(world.sure(-1400, -2000))
  assert.ok(near(world.height(-1400, -2000), real(-1400, -2000)))
})
