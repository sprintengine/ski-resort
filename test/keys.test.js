import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { action, code, free, give, keyOf, label, press, release, words } from '../public/keys.js'
import { settings } from '../public/settings.js'
import { SETTINGS } from '../public/text.js'

afterEach(() => settings.reset())
test('every key does what it says until it is moved, and no two actions start on the same one', () => {
  for (const c of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'ShiftLeft', 'KeyQ', 'KeyE', 'KeyM', 'KeyN', 'ArrowUp', 'Escape', 'KeyZ'])
    assert.equal(code(c), c)
  const all = settings.list('Controls').map((s) => s.default)
  assert.equal(new Set(all).size, all.length)
  assert.throws(() => action('another', 'KeyM', 'Another'), /same key/)
  assert.throws(() => settings.get('controls.another'), 'and nothing is left behind')
})
test('the keys point where to go on the screen, until the player chooses otherwise', () => {
  assert.equal(settings.get('controls.steering'), 'camera')
  assert.ok(settings.set('controls.steering', 'skier'))
  assert.equal(settings.get('controls.steering'), 'skier')
})
test('a key that was free takes the action with it, and the old one does nothing', () => {
  assert.equal(give('forward', 'KeyZ'), '')
  assert.equal(code('KeyZ'), 'KeyW')
  assert.equal(code('KeyW'), '')
  assert.equal(label('forward'), 'Z')
})
test('a key that is taken changes places', () => {
  assert.equal(give('forward', 'KeyM'), SETTINGS.items['controls.map'].label)
  assert.deepEqual([code('KeyM'), code('KeyW')], ['KeyW', 'KeyM'])
  give('forward', 'KeyW')
  assert.deepEqual([code('KeyM'), code('KeyW')], ['KeyM', 'KeyW'])
})
test('the keys of the menus and of the browser cannot be given away', () => {
  for (const c of ['Escape', 'Enter', 'Tab', 'F11', 'ArrowLeft', 'ControlLeft', '', '<b>']) {
    assert.ok(!free(c))
    assert.equal(give('map', c), false)
  }
  assert.ok(free('ShiftRight') && free('Digit1'))
  assert.equal(keyOf('map'), 'KeyM')
})
test('a key lets go of what it did when it went down', () => {
  assert.equal(press('KeyW'), 'KeyW')
  give('forward', 'KeyM')
  assert.equal(release('KeyW'), 'KeyW')
  assert.equal(release('KeyW'), 'KeyM', 'and the next time it is the new one')
})
test('a new action that starts on a key which the player has chosen for something else has none, until it is given one', () => {
  give('map', 'KeyF')
  action('throw', 'KeyF', 'Throw')
  assert.equal(code('KeyF'), 'KeyM')
  assert.equal(keyOf('throw'), '')
  assert.equal(label('throw'), 'no key')
  give('throw', 'KeyF')
  assert.deepEqual([code('KeyF'), code('KeyM')], ['KeyF', 'KeyM'])
})
test('the hints show the keys of the player, and other words stay as they are', () => {
  const hint = 'Hold <b>W</b>, press <b>space</b> or push <b>up</b> with the W'
  assert.equal(words(hint), hint)
  give('forward', 'IntlBackslash')
  give('crouch', 'KeyW')
  assert.equal(words(hint), 'Hold <b>&#60;</b>, press <b>W</b> or push <b>up</b> with the W')
  give('grab', 'KeyR')
  assert.equal(words('<b>Shift</b>, <b>Q</b>'), '<b>R</b>, <b>Q</b>')
})
