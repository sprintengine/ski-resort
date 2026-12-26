import assert from 'node:assert/strict'
import { test } from 'node:test'
import { make } from '../public/settings.js'

const box = (text) => {
  const all = new Map(text === undefined ? [] : [['settings', text]])
  return {
    getItem: (k) => all.get(k) ?? null,
    setItem: (k, v) => all.set(k, v),
    kept: () => JSON.parse(all.get('settings')).values,
  }
}
const quality = {
    id: 'graphics.quality',
    tab: 'Graphics',
    label: 'Quality',
    type: 'choice',
    options: [
      ['low', 'Low'],
      ['high', 'High'],
    ],
    default: ({ touch }) => (touch ? 'low' : 'high'),
    here: true,
  },
  loud = { id: 'sound.all', tab: 'Sound', label: 'All', type: 'range', min: 0, max: 100, step: 5, default: 100 },
  invert = { id: 'camera.invert', tab: 'Camera', label: 'Invert', type: 'switch', default: false }
const filled = (...stores) =>
  make(...stores)
    .add(quality)
    .add(loud)
    .add(invert)

test('an option has its default until another value is chosen, and only what differs is kept', () => {
  const store = box(),
    s = filled(store)
  assert.equal(s.get('sound.all'), 100)
  assert.equal(s.set('sound.all', 40), true)
  s.save()
  assert.deepEqual(store.kept(), { 'sound.all': 40 })
  assert.equal(filled(store).get('sound.all'), 40, 'and it is there the next time')
  s.set('sound.all', 100)
  s.save()
  assert.deepEqual(store.kept(), {})
  assert.equal(make(box(), undefined, { touch: true }).add(quality).get('graphics.quality'), 'low')
})
test('a value that does not fit is not taken, and one that was kept is dropped', () => {
  const s = filled(box())
  for (const [id, v] of [
    ['sound.all', 101],
    ['sound.all', '40'],
    ['sound.all', NaN],
    ['graphics.quality', 'huge'],
    ['camera.invert', 1],
  ])
    assert.equal(s.set(id, v), false)
  assert.equal(s.get('sound.all'), 100)
  assert.equal(filled(box('{"v":1,"values":{"sound.all":"loud"}}')).get('sound.all'), 100)
})
test('a wrong id, tab or type is an error at once', () => {
  const s = filled(box())
  assert.throws(() => s.get('sound.al'))
  assert.throws(() => s.set('sound.al', 1))
  assert.throws(() => s.on('sound.al', () => {}))
  assert.throws(() => s.add(loud), /already/)
  assert.throws(() => s.add({ ...loud, id: 'a.b', tab: 'Sounds' }))
  assert.throws(() => s.add({ ...loud, id: 'a.b', type: 'slider' }))
  assert.throws(() => s.add({ ...loud, id: 'a.b', default: 200 }))
})
test('what nobody has added yet is kept as it was', () => {
  const store = box('{"v":1,"values":{"voice.push":"KeyV"}}'),
    s = filled(store)
  s.set('sound.all', 5)
  s.save()
  assert.deepEqual(store.kept(), { 'voice.push': 'KeyV', 'sound.all': 5 })
})
test('a store that is broken or shut does no harm', () => {
  for (const text of ['{', 'null', '[]', '{"values":[1]}', '{"values":3}']) assert.equal(filled(box(text)).get('sound.all'), 100)
  const no = () => {
      throw new Error('no')
    },
    s = filled({ getItem: no, setItem: no })
  assert.equal(s.set('sound.all', 20), true)
  s.save()
  assert.equal(s.get('sound.all'), 20)
})
test('a listener hears the value at once and at each change, until it stops, and one that fails stops nobody else', (t) => {
  t.mock.method(console, 'error', () => {})
  const s = filled(box()),
    got = []
  const stop = s.on(['sound.all', 'camera.invert'], (v, id) => got.push([id, v]))
  assert.deepEqual(got.splice(0), [
    ['sound.all', 100],
    ['camera.invert', false],
  ])
  s.on(
    'sound.all',
    () => {
      throw new Error('no')
    },
    false,
  )
  s.on('sound.all', (v) => got.push(v), false)
  s.set('sound.all', 50)
  s.set('sound.all', 50)
  assert.deepEqual(got.splice(0), [['sound.all', 50], 50])
  stop()
  s.set('sound.all', 60)
  assert.deepEqual(got, [60])
})
test('one tab goes back to its defaults without the others', () => {
  const s = filled(box()),
    got = []
  s.set('sound.all', 50)
  s.set('camera.invert', true)
  s.on(['sound.all', 'camera.invert'], (v, id) => got.push(id), false)
  s.reset('Sound')
  assert.deepEqual([s.get('sound.all'), s.get('camera.invert')], [100, true])
  s.reset()
  assert.equal(s.get('camera.invert'), false)
  assert.deepEqual(got, ['sound.all', 'camera.invert'])
})
test('what belongs to this computer is kept apart from what follows the player', () => {
  const store = box(),
    here = box(),
    s = filled(store, here)
  s.set('graphics.quality', 'low')
  s.set('sound.all', 10)
  s.save()
  assert.deepEqual([store.kept(), here.kept()], [{ 'sound.all': 10 }, { 'graphics.quality': 'low' }])
  assert.equal(filled(store, here).get('graphics.quality'), 'low')
})
test('a change in another tab of the browser is heard', () => {
  const store = box(),
    [a, b] = [filled(store), filled(store)],
    got = []
  b.on('sound.all', (v) => got.push(v), false)
  a.set('sound.all', 30)
  a.save()
  b.again()
  assert.deepEqual(got, [30])
})
test('the menu is told only of tabs that have something to show, and a button tells that it was pressed', () => {
  const s = filled(box()),
    got = []
  assert.deepEqual(s.tabs(), ['Graphics', 'Sound', 'Camera'])
  s.add({ id: 'game.again', tab: 'Game', label: 'Again', type: 'button', when: () => false, press: () => got.push('pressed') })
  assert.deepEqual(s.tabs(), ['Graphics', 'Sound', 'Camera'])
  s.on('game.again', () => got.push('heard'), false)
  s.press('game.again')
  assert.deepEqual(got, ['pressed', 'heard'])
  assert.equal(s.set('game.again', 1), false)
})
test('the options of the game itself are in order, and work without a page', async () => {
  await import('../public/options.js')
  const { settings } = await import('../public/settings.js')
  assert.deepEqual(settings.tabs(), ['Graphics', 'Sound', 'Camera', 'Controls', 'Game'])
  assert.equal(settings.get('graphics.fps'), 144)
  assert.equal(settings.get('graphics.strokes'), 'normal')
})
test('what is only true of this page is neither written down nor changed by another tab', () => {
  const kept = {},
    store = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) },
    s = make(store),
    heard = []
  s.add({ id: 'graphics.full', tab: 'Graphics', label: '', type: 'switch', default: false, passing: true })
  s.on('graphics.full', (v) => heard.push(v), false)
  s.set('graphics.full', true)
  s.save()
  assert.equal(kept.settings, undefined)
  kept.settings = JSON.stringify({ v: 1, values: { 'graphics.full': false } })
  s.again()
  assert.equal(s.get('graphics.full'), true)
  s.reset()
  assert.deepEqual(heard, [true, false])
})
