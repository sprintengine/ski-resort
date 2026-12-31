import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { forget, input, offers, TABLE } from '../public/input.js'
import { BUTTONS } from '../public/text.js'
import { settings } from '../public/settings.js'
import { sign } from '../public/buttons.js'
import { labels } from '../public/pads.js'

const STATES = ['snow', 'foot', 'rope', 'air', 'queue', 'ride', 'fly', 'fallen', 'falling', 'dead', 'countdown', 'photo'],
  slots = Object.keys(TABLE).filter((n) => !TABLE[n].own),
  codes = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && v.text]))
afterEach(() => {
  forget()
  input.how = 'keys'
})
test('no key, no thumb button and no button of a pad does two things in one state', () => {
  for (const mode of STATES) {
    const here = Object.entries(TABLE).filter(([, a]) => a.pad[mode])
    const buttons = here.flatMap(([, a]) => a.pad[mode].split(' '))
    assert.equal(new Set(buttons).size, buttons.length, `${mode}: ${buttons}`)
    const keys = here.map(([, a]) => a.code).filter((c) => c && c !== 'Escape')
    assert.equal(new Set(keys).size, keys.length, `${mode}: ${keys}`)
  }
})
test('everything can be done with a thumb and with the keys, and nearly everything with a pad', () => {
  for (const [name, a] of Object.entries(TABLE)) {
    if (name === 'flick') continue
    assert.ok(a.code && a.touch, name)
    if (a.touch !== 'menu') assert.ok(Object.keys(a.pad).length, name)
    if (a.touch === 'top') assert.ok(input.icon(name).startsWith('<svg'), name)
  }
})
test('what nobody has added has no button anywhere', () => {
  for (const mode of STATES) for (const o of Object.values(offers({ mode, rise: true }))) assert.ok(!o || TABLE[o.name].own)
  for (const [button, mode] of [['x', 'snow'], ['rb', 'snow'], ['lb', 'snow'], ['y', 'air'], ['b', 'queue']]) assert.equal(input.button(button, mode), '')
  assert.deepEqual(input.top('snow').map((o) => o.name), ['menu'])
})
test('the thumbs offer what makes sense in each state', () => {
  for (const name of slots) input.add(name, { does() {} })
  let found = false
  input.add('rocket', { when: () => found })
  const at = (mode, more) => codes(offers({ mode, ...more }))
  assert.deepEqual(at('snow'), { big: BUTTONS.crouch, second: BUTTONS.ball, third: BUTTONS.use })
  found = true
  assert.deepEqual(at('snow'), { big: BUTTONS.crouch, second: BUTTONS.rocket, third: BUTTONS.use }, 'the rockets take the place of the snowball')
  assert.deepEqual(at('air'), { big: BUTTONS.trick, second: BUTTONS.grab, third: null })
  assert.deepEqual(at('air', { kept: true }), { big: BUTTONS.crouch, second: BUTTONS.grab, third: null })
  assert.deepEqual(at('queue'), { big: BUTTONS.leave, second: null, third: null })
  assert.deepEqual(at('ride'), { big: BUTTONS.skip, second: null, third: null })
  assert.deepEqual(at('countdown'), { big: BUTTONS.skip, second: null, third: null })
  assert.deepEqual(at('fallen'), { big: null, second: null, third: BUTTONS.retry })
  assert.deepEqual(at('fallen', { rise: true }), { big: BUTTONS.up, second: null, third: BUTTONS.retry })
  assert.deepEqual(at('falling'), { big: BUTTONS.skipFall, second: null, third: BUTTONS.retry })
  assert.deepEqual([input.button('x', 'falling'), input.button('a', 'falling')], ['skipFall', ''], 'whoever is still pressing jump must not skip it')
  assert.deepEqual(at('dead'), { big: null, second: null, third: null })
  assert.deepEqual(at('photo'), { big: BUTTONS.take, second: null, third: BUTTONS.close })
})
test('the way back to the marker gives way to whatever is near', () => {
  let near = true
  input.add('use', { does() {}, when: () => near, text: 'Talk' })
  input.add('retry', { does() {} })
  assert.equal(offers({ mode: 'snow' }).third.name, 'use')
  near = false
  assert.equal(offers({ mode: 'snow' }).third.name, 'retry')
  assert.equal(input.button('x', 'fallen'), 'retry')
  assert.ok(input.run('KeyG', 'snow') && input.run('KeyG', 'air') && input.run('KeyG', 'fallen'))
})
test('something new needs one call, and gets a key, a button and a place on the pad', () => {
  let near = null,
    done = 0
  input.add('use', { does: () => done++, when: () => !!near, text: () => near })
  assert.equal(offers({ mode: 'snow' }).third, null)
  assert.equal(input.button('x', 'snow'), '')
  assert.equal(input.run('KeyE', 'snow'), false)
  near = 'Talk'
  assert.deepEqual(offers({ mode: 'snow' }).third, { name: 'use', code: 'KeyE', text: 'Talk' })
  assert.equal(input.button('x', 'snow'), 'use')
  assert.ok(input.run('KeyE', 'snow'))
  assert.equal(done, 1)
  assert.equal(input.run('KeyE', 'ride'), false, 'and only where it belongs')
  input.add('view', { does() {} })
  assert.equal(settings.get('controls.view'), 'KeyC')
  assert.doesNotThrow(() => input.add('view', { does() {} }), 'a part of the game that is made twice adds it twice')
  assert.throws(() => input.add('dance', {}), /no place/)
})
test('beside rock a thumb can walk, and on foot the big button ends it', () => {
  for (const name of slots) input.add(name, { does() {} })
  assert.equal(offers({ mode: 'snow', rock: true }).third.name, 'walk')
  const { big, second, third } = offers({ mode: 'foot' })
  assert.deepEqual([big.name, second, third.name], ['walk', null, 'use'])
  assert.deepEqual([input.button('a', 'foot'), input.button('lt', 'snow'), input.button('x', 'foot')], ['walk', '', 'use'])
  assert.ok(input.run('KeyX', 'snow') && input.run('KeyX', 'foot') && !input.run('KeyX', 'air'))
})
test('a button of the pad means another thing in the air', () => {
  for (const name of slots) input.add(name, { does() {} })
  assert.deepEqual([input.button('rb', 'snow'), input.button('rb', 'air')], ['ball', 'grab'])
  assert.deepEqual([input.button('lb', 'snow'), input.button('lb', 'air')], ['rocket', 'grab'])
  input.add('rocket', { when: () => false })
  assert.equal(input.button('lb', 'snow'), '', 'without the rocket skis a bumper that is pressed too early does no harm')
  assert.deepEqual([input.button('b', 'snow'), input.button('b', 'air'), input.button('b', 'queue')], ['flick', 'shape', 'leave'])
  assert.deepEqual([input.button('x', 'snow'), input.button('x', 'air'), input.button('x', 'ride')], ['use', 'crouch', 'skip'])
})
test('the cross has what you do between runs', () => {
  for (const name of slots) input.add(name, { does() {} })
  const cross = (mode) => ['up', 'down', 'left', 'right'].map((b) => input.button(b, mode))
  assert.deepEqual(cross('snow'), ['photo', 'mark', 'retry', 'walk'])
  assert.deepEqual(cross('foot'), ['photo', 'mark', 'retry', 'walk'])
  assert.deepEqual(cross('queue'), ['', '', '', ''], 'where it chooses a station')
  input.names = labels('Xbox Wireless Controller')
  assert.equal(input.words('Press <b>G</b> or <b>X</b>', 'pad', 'snow'), `Press ${sign('left', input.names)} or ${sign('right', input.names)}`)
})
test('whoever takes all of the controls gets everything that is pressed', () => {
  const got = []
  let on = false
  input.add('view', { does: () => got.push('view') })
  input.during('photo', { when: () => on, press: (c) => got.push(c) })
  input.run('KeyC', 'snow')
  assert.ok(!input.waits)
  on = true
  assert.ok(input.waits && input.taken.mode === 'photo')
  input.run('KeyC', 'photo')
  assert.deepEqual(got, ['view', 'KeyC'])
})
test('a hint names what the player has in their hands', () => {
  input.names = labels('DualSense')
  input.add('use', { does() {}, text: 'Talk' })
  const hint = 'Press <b>E</b> to talk, or <b>space</b>'
  assert.equal(input.words(hint, 'keys', 'snow'), 'Press <b>E</b> to talk, or <b>space</b>')
  assert.equal(input.words(hint, 'pad', 'snow'), `Press ${sign('x', input.names)} to talk, or ${sign('a', input.names)}`)
  assert.equal(input.words(hint, 'pad', 'ride'), `Press ${sign('a', input.names)} to talk, or ${sign('a', input.names)}`, 'where it skips the ride')
  assert.equal(input.words(hint, 'touch', 'snow'), `Press <b>Talk</b> to talk, or <b>${BUTTONS.crouch}</b>`)
  assert.equal(input.words('Push the stick <b>up</b>', 'pad', 'snow'), 'Push the stick <b>up</b>')
})
test('the last thing that was used counts', () => {
  const seen = []
  input.heard((how, was) => seen.push([was, how]))
  input.set('pad')
  input.set('pad')
  input.set('touch')
  assert.deepEqual(seen, [
    ['keys', 'pad'],
    ['pad', 'touch'],
  ])
})
