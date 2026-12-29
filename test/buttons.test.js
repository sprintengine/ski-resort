import assert from 'node:assert/strict'
import { test } from 'node:test'
import { known, mark, sign, signed } from '../public/buttons.js'
import { TABLE } from '../public/input.js'
import { labels } from '../public/pads.js'
import * as all from '../public/text.js'

const PADS = ['DualSense', 'Pro Controller', 'Xbox Wireless Controller', ''].map(labels),
  BUTTONS = 'a b x y lb rb lt rt l3 r3 view menu up down left right'.split(' '),
  STICKS = Object.keys(all.SIGNS)

test('every button of every pad has a picture, and says its name to whoever cannot see it', () => {
  for (const names of PADS) {
    const drawn = [...BUTTONS, ...STICKS].map((b) => sign(b, names))
    for (const s of drawn) {
      assert.ok(!/undefined|NaN|null/.test(s), s)
      assert.match(s, /role="img" aria-label="[^"]+"/)
    }
    assert.equal(new Set(drawn).size, drawn.length, 'no two of them look the same')
    for (const b of BUTTONS) assert.ok(sign(b, names).includes(`aria-label="${names[b]}"`), b)
  }
  assert.ok(BUTTONS.every(known) && STICKS.every(known) && !known('what') && !known('lsNowhere'))
})
test('a PlayStation has its shapes, and the others have letters', () => {
  const [ps, nintendo, xbox] = PADS
  assert.ok(!/<text/.test(sign('a', ps)) && /<path/.test(mark('a', ps)))
  assert.ok(sign('a', xbox).includes('>A<') && sign('a', nintendo).includes('>B<'))
  assert.equal(mark('b', xbox), 'B')
})
test('every button in the table of what a player can do can be drawn', () => {
  for (const [name, { pad }] of Object.entries(TABLE)) for (const list of Object.values(pad)) assert.ok(list.split(' ').every(known), name)
})
test('the texts for a pad show its buttons and never name them', () => {
  const texts = (o, at = '') => (typeof o === 'string' ? [[at, o]] : Object.entries(o || {}).flatMap(([k, v]) => texts(v, `${at}.${k}`))),
    mine = texts(all).filter(([at]) => /(\.pad|Pad)$/.test(at))
  assert.ok(mine.length > 12)
  for (const [at, text] of mine) {
    assert.ok(!/\b(stick|D-pad|trigger|bumper)\b/i.test(text), `${at}: ${text}`)
    const made = signed(text, PADS[0], { look: '', photo: '' })
    assert.ok(!/\{\w+\}/.test(made), `${at}: ${made}`)
  }
})
