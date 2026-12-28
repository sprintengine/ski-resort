import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as all from '../public/text.js'
import '../public/options.js'
import '../public/conditions.js'
import '../public/records.js'
import '../public/clash.js'
import '../public/views.js'
import { input, TABLE } from '../public/input.js'
import { settings } from '../public/settings.js'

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
