import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { finer, nameFor, newLens, onPhoto, point, power, save, settle, steady, turn, zoom } from '../public/photo.js'
import { PHOTO } from '../public/text.js'

test('the lens goes from wide to long and no further, and turns slowly when it is long', () => {
  const l = newLens(1)
  assert.equal(power(l.fov), 1)
  for (let i = 0; i < 50; i++) zoom(l, 0.8)
  assert.equal(l.to, 12)
  for (let i = 0; i < 100; i++) settle(l, 1 / 60)
  assert.ok(power(l.fov) > 4.5 && finer(l.fov) < 0.23 && steady(l) < 0.25)
  for (let i = 0; i < 50; i++) zoom(l, 1.2)
  assert.equal(l.to, 75)
  assert.equal(finer(75), 1)
  turn(l, 0, 9)
  assert.ok(l.up < Math.PI / 2, 'nobody looks past straight up')
})
test('it looks the way that it is turned', () => {
  const l = newLens(Math.PI / 2),
    at = point(l, new THREE.Vector3(1, 2, 3), new THREE.Vector3())
  assert.ok(Math.abs(at.x - 2) < 1e-9 && Math.abs(at.y - 2) < 1e-9 && Math.abs(at.z - 3) < 1e-9)
  turn(l, 0, 0.5)
  assert.ok(point(l, new THREE.Vector3(), at).y > 0.4)
})
test('a photo has the place and the hour in its name', () => {
  assert.equal(nameFor('wengen', 9.39, 3), 'fresh-paint-wengen-0923-3.jpg')
  assert.equal(nameFor('home', 17, 4), 'fresh-paint-home-1700-4.jpg')
})
test('everybody who listens hears of a photo, also when one of them fails', () => {
  const seen = [],
    { error } = console
  console.error = () => {}
  const stops = [
    onPhoto(() => {
      throw new Error('no')
    }),
    onPhoto((p) => seen.push(p.hour)),
  ]
  onPhoto.tell({ hour: 9 })
  stops.forEach((f) => f())
  onPhoto.tell({ hour: 10 })
  console.error = error
  assert.deepEqual(seen, [9])
})
const blob = new Blob(['x'], { type: 'image/png' })
// A page that writes down what is downloaded.
const page = (share) => {
  const loads = []
  return {
    loads,
    navigator: { canShare: () => !!share, share },
    document: { createElement: () => ({ click() { loads.push(this.download) } }) }, // prettier-ignore
  }
}
test('on the desktop it goes to the pictures, and in a browser to the downloads', async () => {
  let bytes = 0
  const desktop = { savePhoto: async (b) => (bytes = b.byteLength) }
  assert.match(await save(blob, 'a.png', false, { ...page(), desktop }), /pictures/)
  assert.equal(bytes, 1)
  const p = page()
  assert.match(await save(blob, 'a.png', false, p), /downloads/)
  assert.deepEqual(p.loads, ['a.png'])
})
test('a phone shares it. Changing your mind is not a failure, and where sharing is refused it is downloaded', async () => {
  const no = (name) => async () => {
    throw Object.assign(new Error(name), { name })
  }
  let shared = ''
  const good = page(async ({ files }) => (shared = files[0].name))
  assert.equal(await save(blob, 'a.png', true, good), PHOTO.shared)
  assert.deepEqual([shared, good.loads], ['a.png', []])
  const off = page(no('AbortError'))
  assert.equal(await save(blob, 'a.png', true, off), '')
  assert.deepEqual(off.loads, [])
  const refused = page(no('NotAllowedError'))
  assert.match(await save(blob, 'b.png', true, refused), /downloads/)
  assert.deepEqual(refused.loads, ['b.png'])
})
