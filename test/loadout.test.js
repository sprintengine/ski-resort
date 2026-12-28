// The colours that a rider wears: how they are kept, sent, and seen by older versions of the game.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { dyes, DYES, load, nearest, pack, PALETTE, PRESETS, save, SLOTS, stranger, STRANGERS, surprise, unpack } from '../public/loadout.js'
import { SKIS, WIDE, wide } from '../public/skis.js'

const any = (n) => Math.floor(Math.random() * n),
  // The foot is only told of a board, and of the skis only whether they are wide ones.
  random = (kind = any(3)) => ({ kind, goofy: !!kind && !any(2), bag: !any(2), colours: SLOTS.map(() => any(32)), skin: any(4), hat: !any(2), skis: kind ? 0 : any(2) * WIDE })
test('a look comes back whole from three small numbers', () => {
  for (let i = 0; i < 1000; i++) {
    const look = random(),
      pages = pack(look)
    assert.ok(pages.every((p) => Number.isInteger(p) && p >= 0 && p < 65536))
    assert.deepEqual(unpack(pages, look.skin, look.hat), look)
  }
})
test('friends see wide skis on whoever has a wide pair, and ordinary ones on the others', () => {
  SKIS.forEach((_, skis) => assert.equal(wide(unpack(pack({ ...random(0), skis })).skis), wide(skis)))
})
test('a look that was changed on the way is refused', () => {
  for (let i = 0; i < 300; i++) {
    const pages = pack(random()),
      bit = any(48)
    pages[bit >> 4] ^= 1 << (bit & 15)
    assert.equal(unpack(pages), null)
  }
  for (const bad of [null, [], [1, 2], [1, 2, NaN], [-1, 0, 0], [0.5, 1, 2], [70000, 0, 0]]) assert.equal(unpack(bad), null)
})
test('older versions see the preset that is most like a look', () => {
  PRESETS.forEach((p, i) => assert.equal(nearest(p), i))
  assert.equal(nearest({ ...PRESETS[0], colours: [16, ...PRESETS[0].colours.slice(1)] }), 0, 'orange is nearest to ember')
})
test('the shop never moves its colours, because saved looks only hold their numbers', () => {
  assert.equal(PALETTE.length, 32)
  assert.equal(
    PALETTE.slice(0, 28)
      .map(([hex]) => hex)
      .join(' '),
    'ff5520 1fa89f f7bd22 e2458f 3f74ea 8a50d8 efe6d8 74b832 35297c 2c4687 4a2c5c b0354a 233c6b fff0d8 ffd257 8fe0da ff8a3c ' +
      '2b9db0 39539f d98a2b 2a2348 24222e 6b6f86 a9b0c4 2f6b4f 7a4a32 c7e34a f4a9c4',
  )
  assert.equal(new Set(PALETTE.map(([, name]) => name)).size, 32)
})
test('every look gives a colour for everything on a body', () => {
  for (let i = 0; i < 100; i++) {
    const all = dyes(random())
    assert.equal(all.length, DYES.length)
    for (const c of all) assert.match(c, /^[0-9a-f]{6}$/)
  }
  for (let i = 0; i < 64; i++) assert.ok(unpack(pack(stranger(i))))
  assert.deepEqual(stranger(40), stranger(40))
})
test('some of the strangers have a board and a few a sledge, but none of those who are older than that', () => {
  const kinds = Array.from({ length: STRANGERS }, (_, i) => stranger(i).kind),
    many = (kind) => kinds.filter((k) => k === kind).length / STRANGERS
  assert.ok(PRESETS.every((_, i) => kinds[i] === 0))
  assert.ok(many(1) > 0.15 && many(1) < 0.4, `${many(1)} on boards`)
  assert.ok(many(2) > 0 && many(2) < 0.12, `${many(2)} on sledges`)
})
test('a lucky dip is always another coat, and never one that looks like the trousers', () => {
  let look = PRESETS[0].colours
  for (let i = 0; i < 500; i++) {
    const next = surprise(look)
    assert.ok(next.length === SLOTS.length && next.every((c) => PALETTE[c]))
    assert.notEqual(next[0], look[0])
    assert.notEqual(next[0], next[1])
    look = next
  }
})
test('what was chosen is there again the next time, and nonsense in its place is not', () => {
  const kept = new Map()
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
  for (const skis of SKIS.keys()) {
    const look = { ...random(0), skis }
    save(look)
    assert.deepEqual(load(), look)
  }
  kept.set('look', JSON.stringify({ v: 1, kind: 0, colours: PRESETS[0].colours, skis: 99 }))
  assert.equal(load().skis, 0, 'a pair that there is not is the ordinary one')
  for (const bad of ['{', 'null', '{"v":1}', '{"v":1,"kind":7,"colours":[0,0,0,0,0,0,0,0]}', '{"v":1,"kind":0,"colours":[0,0,0,0,0,0,0,99]}']) {
    kept.set('look', bad)
    const instead = load().colours.join()
    assert.ok(PRESETS.some((p) => p.colours.join() === instead))
  }
  delete globalThis.localStorage
  assert.ok(load().colours.length === SLOTS.length, 'and a browser that keeps nothing still has a look')
})
test('the screen where you choose does not load the painter, which would settle on a place too early', () => {
  const seen = new Set(),
    read = (name) => {
      if (seen.has(name)) return
      seen.add(name)
      const text = readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8')
      for (const [, next] of text.matchAll(/from '\.\/([\w.]+)'/g)) read(next)
    }
  ;['loadout.js', 'body.js', 'cloth.js', 'riders.js', 'mirror.js', 'wardrobe.js'].forEach(read)
  for (const bad of ['paint.js', 'world.js', 'areas.js']) assert.ok(!seen.has(bad), `${[...seen]}`)
})
