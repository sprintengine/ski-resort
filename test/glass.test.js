import assert from 'node:assert/strict'
import { test } from 'node:test'
import { afresh, mustTurn, placeIn } from '../public/glass.js'

test('the new address leads back to the same place on the same mountain', () => {
  const url = afresh('https://x.y/?area=home&quality=low&from=lift', { area: 'wengen', x: -3400.123, z: -3692, yaw: -2.6189 }, 7),
    q = new URL(url).searchParams
  assert.equal(q.get('area'), 'wengen')
  assert.equal(q.get('quality'), 'low')
  assert.equal(q.get('again'), '7')
  assert.deepEqual(placeIn(new URL(url).search), { id: 'again', x: -3400.12, z: -3692, yaw: -2.62 })
})
test('before a mountain is chosen there is no place to go back to', () => {
  const url = new URL(afresh('https://x.y/', null, 7))
  assert.equal(placeIn(url.search), null)
})
test('an address that somebody has written names no place unless all of it is there', () => {
  assert.equal(placeIn('?area=home&x=1&z=2&yaw=3'), null)
  assert.equal(placeIn('?again=1&x=1&z=two&yaw=3'), null)
  assert.equal(placeIn('?again=1&x=&z=2&yaw=3'), null)
})
test('only what is held in the hands has to be turned', () => {
  assert.ok(mustTurn(true, true, 390) && mustTurn(true, true, 1024))
  assert.ok(!mustTurn(false, true, 390))
  assert.ok(!mustTurn(true, false, 390), 'a tall window on a computer')
  assert.ok(!mustTurn(true, true, 1200), 'a big screen that can be touched')
})
