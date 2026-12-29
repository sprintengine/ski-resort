// What is fetched ahead of time has to be what is needed, or it only gets in the way.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { GAME, GLOBE, round } from '../public/ahead.js'
import { AREAS } from '../public/areas.js'

const read = (name) => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8'),
  // Every file of ours that a file needs before it can start.
  needs = (name, all = new Set()) => {
    if (all.has(name)) return all
    all.add(name)
    const text = read(name)
    for (const [, from] of text.matchAll(/^(?:import|export)\b[^'"`;]*?(?:from\s*)?'\.\/([\w-]+\.js)'/gm)) needs(from, all)
    return all
  },
  start = needs('start.js', needs('words.js')),
  globe = [...needs('globe.js')].filter((n) => !start.has(n)),
  game = new Set(['main.js', 'hamlet.js', 'monuments.js', 'ropes.js'].flatMap((n) => [...needs(n)]).filter((n) => !start.has(n) && !globe.includes(n))),
  sorted = (l) => [...l].sort()

test('the page names all the files that the title needs', () => {
  const named = [...read('index.html').matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1])
  assert.deepEqual(sorted(named), sorted(start))
})
test('the files of the globe and of the game are fetched ahead, and no others', () => {
  assert.deepEqual(sorted(GLOBE), sorted([...globe, 'vendor/three.core.min.js', 'vendor/three.module.min.js']))
  assert.deepEqual(sorted(GAME), sorted(game))
})
test('the ground that is fetched ahead lies round the place to start', () => {
  for (const a of AREAS.filter((a) => a.data)) {
    const there = a.starts.map((s) => {
      const keys = round(a, s),
        [c, r] = keys[0].split('_').map(Number)
      assert.ok(Math.abs(a.west + (c + 0.5) * 512 - s.x) <= 256 && Math.abs(a.north + (r + 0.5) * 512 - s.z) <= 256, `${s.name} stands on the first piece`)
      assert.ok(keys.length >= 9 && keys.length <= 16, `${s.name}: ${keys.length} pieces`)
      return existsSync(new URL(`../public/${a.data}${keys[0]}.bin`, import.meta.url))
    })
    assert.ok(there.every(Boolean), `${a.name} has the ground of all of its starts`)
  }
})
