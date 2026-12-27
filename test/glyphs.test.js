import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { glyph, NAMES } from '../public/glyphs.js'
import { TABLE } from '../public/input.js'

const file = (name) => readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8')

test('every picture that a button asks for has been drawn', () => {
  for (const [name, { icon, touch }] of Object.entries(TABLE)) {
    if (icon) assert.ok(NAMES.includes(icon), name)
    if (touch === 'top') assert.ok(icon, `${name} has nothing else on its button`)
  }
  for (const f of readdirSync(new URL('../public', import.meta.url)).filter((f) => f.endsWith('.js')))
    for (const [, name] of file(f).matchAll(/\b(?:icon: |sketch\(|glyph\(|drawn\()'(\w+)'/g)) assert.ok(NAMES.includes(name), `${name} in ${f}`)
  for (const name of NAMES) assert.ok(!/undefined|NaN/.test(glyph(name)))
})
test('the letters of the page come with it', () => {
  const page = file('index.html'),
    all = [...page.matchAll(/url\((fonts\/[^)]+)\)/g)].map((m) => m[1])
  assert.equal(all.length, 2)
  for (const f of all) {
    assert.ok(file(f).startsWith('wOF2'), f)
    assert.ok(page.includes(`href="${f}"`), `${f} is asked for early`)
    assert.match(file(f.replace('woff2', 'txt')), /SIL Open Font License/i)
  }
})
