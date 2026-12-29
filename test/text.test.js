import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as all from '../public/text.js'
import '../public/options.js'
import '../public/conditions.js'
import '../public/records.js'
import '../public/clash.js'
import '../public/views.js'
import { input, TABLE } from '../public/input.js'
import { settings } from '../public/settings.js'
import { CHALLENGES } from '../public/challenges.js'
import { HIDDEN } from '../public/hidden.js'
import { JOBS } from '../public/jobs.js'
import { PEOPLE } from '../public/people.js'
import { PUBS } from '../public/pubs.js'
import { SKIS } from '../public/skis.js'
import { SHAPES_OF } from '../public/tricks.js'

const { fill, SETTINGS, BUTTONS } = all
// Every text in the file, with the way to it.
const texts = (o, at = '') =>
  typeof o === 'string' ? [[at, o]] : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => texts(v, at ? `${at}.${k}` : k)) : []

test('every setting has its words, and no words are left over', () => {
  for (const name of Object.keys(TABLE)) if (!TABLE[name].own) input.add(name)
  const list = settings.list()
  assert.ok(list.length > 50)
  for (const { id, tab, group, label, type, options } of list) {
    assert.ok(label, id)
    assert.ok(SETTINGS.items[id], `${id} is in text.js`)
    assert.ok(SETTINGS.tabs[tab], tab)
    if (group) assert.ok(SETTINGS.groups[group], group)
    if (type === 'choice')
      for (const [value, text] of options)
        assert.ok(text && (typeof value === 'number' || text !== value), `${id}: ${value}`)
  }
  assert.deepEqual(Object.keys(SETTINGS.items).filter((id) => !list.some((s) => s.id === id)), [])
})
test('every button has its word', () => {
  for (const [name, { touch }] of Object.entries(TABLE)) if (touch && touch !== 'rim') assert.ok(BUTTONS[name], name)
})
test('the texts are clean', () => {
  const list = texts(all)
  assert.ok(list.length > 200)
  for (const [at, text] of list) {
    assert.ok(text.trim() && text === text.trim(), `${at} is empty, or has a space at an end`)
    assert.equal((text.match(/<b>/g) || []).length, (text.match(/<\/b>/g) || []).length, at)
    assert.ok(!/[{}]/.test(text.replace(/\{\w+\}/g, '')), `${at} has half a bracket`)
  }
})
test('values are put into a text', () => {
  assert.equal(fill('{a} and {b}, {a}', { a: 1, b: 'x' }), '1 and x, 1')
  assert.equal(fill('{gone}', {}), '{gone}')
})
// What the game asks for by a name of its own. A text that somebody has taken away by accident is noticed here, and not by a player.
test('every person, job, photo, spot, pub and pair of skis has its words, and no words are left over', () => {
  const same = (a, b, what) => assert.deepEqual([...a].sort(), [...b].sort(), what),
    ids = (list) => list.map((o) => o.id)
  same(ids(Object.values(PEOPLE).flat()), Object.keys(all.PEOPLE).filter((id) => id !== 'tim'), 'people')
  for (const list of Object.values(PEOPLE)) for (const p of list) assert.ok(p.name && p.at && p.hello.length > 1 && p.splat && (!p.hour || p.hour[2]), p.id)
  for (const [area, list] of Object.entries(JOBS)) {
    same(ids(list), Object.keys(all.JOBS[area]), area)
    for (const j of list) {
      assert.ok(j.name && j.ask && j.on && j.thanks, j.id)
      if (j.kind === 'find') assert.ok(j.found && j.what, j.id)
      if (j.kind === 'guide') assert.ok(j.met, j.id)
      if (j.kind === 'guide' || j.kind === 'tell') assert.ok(j.lost, j.id)
      if (!j.to.person) assert.ok(j.to.name, j.id)
    }
  }
  const { everywhere, ...own } = all.PHOTOS,
    asked = Object.values(CHALLENGES).flat()
  for (const c of asked) assert.ok(c.text, c.id)
  for (const area in own) for (const id in own[area]) assert.ok(CHALLENGES[area].some((c) => c.id === id), `${area} ${id}`)
  for (const id in everywhere) assert.ok(asked.some((c) => c.id === id), id)
  for (const [area, { spots }] of Object.entries(HIDDEN)) same(ids(spots), Object.keys(all.SPOTS[area]), area)
  for (const [area, facts] of Object.entries(all.FACTS)) for (const id in facts) assert.ok(all.SPOTS[area][id] && facts[id].length < 85, `${area} ${id}`)
  for (const [area, list] of Object.entries(PUBS)) assert.equal(list.length, all.PUBS[area].length, area)
  same(ids(SKIS), Object.keys(all.SKIS), 'skis')
})
test('every trick has a name for each thing that people ride', () => {
  for (const kind in SHAPES_OF) {
    assert.equal(all.TRICKS[kind].length, SHAPES_OF[kind].length - 1, kind)
    for (const s of SHAPES_OF[kind].slice(1)) assert.ok(s.name && s.what, kind)
  }
})
test('every text that index.html asks for is there', () => {
  const asked = [...readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').matchAll(/data-text="(\w+)\.(\w+)"/g)]
  assert.ok(asked.length > 5)
  for (const [, part, name] of asked) assert.equal(typeof all[part]?.[name], 'string', `${part}.${name}`)
})
// A name that is written wrongly would only be seen on the screen, as "undefined".
test('every text that the code asks for is there', () => {
  const dir = new URL('../public/', import.meta.url)
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'text.js')) {
    const code = readFileSync(new URL(file, dir), 'utf8'),
      from = code.match(/^import \{([^}]*)\} from '\.\/text\.js'/m)
    for (const [name, as = name] of (from?.[1] || '').split(',').map((s) => s.trim().split(' as '))) {
      if (!name) continue
      assert.ok(all[name], `${file}: ${name}`)
      for (const [, key] of code.replace(/^\s*\/\/.*$/gm, '').matchAll(new RegExp(`(?<![\\w.$'])${as}\\.([a-zA-Z]\\w*)`, 'g')))
        assert.ok(Object.hasOwn(all[name], key) || key in Array.prototype, `${file}: ${name}.${key}`)
    }
  }
})
