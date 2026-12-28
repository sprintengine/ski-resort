// How the three kinds of rider handle, and what of them is told to friends.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group } from '../group.js'
import { shape } from '../public/body.js'
import { BALL, BOARD, kindBits, kindOf, pageOf, PLOUGH, shapeOf, SLEDGE, withPage } from '../public/flags.js'
import { DYES, pack, PRESETS, unpack } from '../public/loadout.js'
import { equip, newSkier, RIDE, rideOf, step } from '../public/ski.js'
import { SKIS } from '../public/skis.js'

const slope = (steep) => ({
    height: (x, z) => -z * steep,
    normal: () => [0, 1 / Math.hypot(1, steep), steep / Math.hypot(1, steep)],
    piste: () => 1,
    wall: () => null,
  }),
  // Goes down for so many seconds with whatever is held, and gives the rider back.
  go = (kind, { speed = 0, steep = 0.25, seconds = 1, held = {}, me, watch } = {}) => {
    const world = slope(steep)
    me ||= newSkier(0, 0, world, kind)
    if (speed) me.v.set(0, -speed * steep, speed).setLength(speed)
    for (let i = 0; i < seconds * 120; i++) {
      step(me, { turn: 0, ...held }, world, 1 / 120, () => {})
      watch?.(me)
    }
    return me
  }
test('a board goes across the hill to stop, and a sledge stays straight', () => {
  const modes = new Set(),
    board = go('board', { speed: 14, seconds: 4, held: { back: true }, watch: (me) => modes.add(me.mode) })
  assert.ok(board.v.length() < 0.5, `${board.v.length()} m/s`)
  assert.ok(Math.abs(Math.sin(board.yaw)) > 0.9, 'it lies across')
  assert.ok(!modes.has('plough'), 'there is no snowplough on a board')
  const sledge = go('sledge', { speed: 14, seconds: 4, held: { back: true }, watch: (me) => assert.ok(Math.abs(me.yaw) < 0.1 && me.slide <= 0.36) })
  assert.ok(sledge.v.length() < 5, `${sledge.v.length()} m/s`)
})
test('nobody is much faster than the others', () => {
  const fast = ['ski', 'board', 'sledge'].map((kind) => go(kind, { steep: 0.35, seconds: 40, held: { tuck: true } }).v.length())
  for (const v of fast) assert.ok(Math.abs(v / fast[0] - 1) < 0.15, `${fast}`)
})
test('who sprints gets faster on the flat, and on skis the most', () => {
  const [ski, board, sledge] = ['ski', 'board', 'sledge'].map((kind) => go(kind, { steep: 0, seconds: 12, held: { forward: true, sprint: true } }).v.length()),
    slow = go('sledge', { steep: 0, seconds: 12, held: { forward: true } }).v.length()
  assert.ok(ski > board && board > sledge && sledge > slow + 1, `${ski} ${board} ${sledge} ${slow}`)
})
test('whoever is put somewhere else still has what they rode', () => {
  const me = newSkier(0, 0, slope(0.2), 'sledge')
  assert.equal(Object.assign(me, newSkier(5, 5, slope(0.2))).kind, 'sledge')
})
test('a report has room for the kind and for a page of the look, and old games read the rest as before', () => {
  for (const kind of [0, 1, 2]) assert.equal(kindOf(kindBits(kind) | PLOUGH), kind)
  assert.equal(BOARD | SLEDGE, 12288)
  const low = BALL | PLOUGH | kindBits(1) | 512
  for (const n of [1, 2, 3])
    for (const page of [0, 1, 65535])
      for (const [skin, hat] of [[0, false], [3, false], [0, true], [3, true]]) { // prettier-ignore
        const flags = withPage(low, page, n, skin, hat)
        assert.ok(Number.isSafeInteger(flags))
        assert.deepEqual(pageOf(JSON.parse(JSON.stringify(flags))), { n, page, skin, hat })
        assert.equal(flags | 0, low, 'the low bits are as they were')
        assert.equal(shapeOf(flags), shapeOf(low))
      }
  assert.equal(pageOf(low), null)
  for (const bad of [NaN, 1.5, 2 ** 60, -1]) assert.equal(pageOf(bad), null)
})
test('three reports tell a friend everything that somebody wears, through the server as it is', () => {
  const heard = [],
    group = new Group(Date.now()),
    a = group.add(() => {}),
    b = group.add((m) => heard.push(JSON.parse(m)))
  for (const id of [a, b]) group.hear(id, JSON.stringify({ hi: { name: 'A', outfit: 3 } }))
  const look = { ...PRESETS[4], kind: 2, bag: false },
    pages = []
  pack(look).forEach((page, i) => group.hear(a, JSON.stringify({ s: [0, 0, 0, 0, 0, 0, 0, 0, 0, withPage(kindBits(2), page, i + 1, 2)] })))
  let skin
  for (const { move } of heard)
    if (move) {
      const part = pageOf(move[1][9])
      pages[part.n - 1] = part.page
      skin = part.skin
    }
  assert.deepEqual(unpack(pages, skin), { ...look, skin: 2 })
})

/* ---------- the skis ---------- */
const pairOf = (name) => SKIS.findIndex((s) => s.name === name),
  [ALL, SLALOM, RACING, FREERIDE, POWDERY] = ['All-mountain', 'Slalom', 'Racing', 'Freeride', 'Powder'].map(pairOf),
  on = (skis, o) => go('ski', { ...o, me: equip(newSkier(0, 0, slope(o.steep ?? 0.25)), 'ski', skis) }),
  // How wide a carve is, in metres, held for a second and a half on the edge.
  arcOf = (skis, speed) => {
    let turned = 0,
      gone = 0,
      last = 0
    on(skis, {
      ...{ speed, steep: 0.1, seconds: 1.5, held: { turn: 0.45, forward: true } },
      watch: (me) => {
        if (me.time < 0.75) return void (last = me.yaw)
        turned += me.yaw - last
        last = me.yaw
        gone += me.v.length() / 120
      },
    })
    return gone / Math.abs(turned)
  }
test('the ordinary skis go as skis always did, and every pair has all of the numbers', () => {
  assert.deepEqual(rideOf({}), RIDE.ski)
  assert.deepEqual(rideOf({ kind: 'ski', skis: ALL }), RIDE.ski)
  assert.equal(rideOf({ kind: 'board', skis: POWDERY }), RIDE.board, 'skis change nothing on a board')
  for (const { ride } of SKIS) for (const k in ride) assert.ok(k in RIDE.ski, k)
})
test('slalom skis turn the tightest, and racing skis the widest, unless they are too fast to hold it', () => {
  const slow = [SLALOM, ALL, FREERIDE, POWDERY, RACING].map((s) => arcOf(s, 9))
  slow.reduce((a, b) => (assert.ok(b > a * 1.02, `${slow}`), b))
  const [racing, all, powder] = [RACING, ALL, POWDERY].map((s) => arcOf(s, 22))
  assert.ok(racing < all && all < powder, `${racing} ${all} ${powder}`)
})
test('racing skis are the fastest on a run and powder skis the slowest, but not by much', () => {
  const fast = SKIS.map((_, skis) => on(skis, { steep: 0.3, seconds: 40, held: { tuck: true } }).v.length())
  assert.equal(Math.max(...fast), fast[RACING])
  assert.equal(Math.min(...fast), fast[POWDERY])
  for (const v of fast) assert.ok(Math.abs(v / fast[ALL] - 1) < 0.15, `${fast}`)
})
test('the wider the skis, the more they float and the less they hold on ice, and nobody loses them on the way', () => {
  const wider = SKIS.map((s, i) => [s.width, rideOf({ skis: i }).ice, s.float]).filter(([w]) => w > 80).sort((a, b) => a[0] - b[0]) // prettier-ignore
  wider.reduce((a, b) => (assert.ok(b[1] < a[1] && b[2] > a[2]), b))
  const me = equip(newSkier(0, 0, slope(0.2)), 'ski', POWDERY)
  assert.equal(me.float, SKIS[POWDERY].float)
  Object.assign(me, newSkier(5, 5, slope(0.2)))
  assert.deepEqual([me.skis, me.float], [POWDERY, SKIS[POWDERY].float])
  assert.equal(equip(me, 'sledge').float, 1)
})
test('wide skis look wide, and nothing else about the body changes', () => {
  const across = (under, level) => {
      const { position, col } = shape('ski', level, { under }).attributes
      let far = 0
      for (let i = 0; i < position.count; i++) if (col.getX(i) === DYES.indexOf('SKI')) far = Math.max(far, Math.abs(position.getX(i)))
      return [far, position.count]
    }
  for (const level of [0, 1]) {
    const [usual, count] = across(0, level),
      [wider, same] = across(116, level)
    assert.ok(Math.abs(wider / usual - 116 / 82) < 0.01, `${usual} ${wider}`)
    assert.equal(count, same)
  }
})
