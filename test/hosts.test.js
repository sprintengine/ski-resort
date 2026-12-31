import assert from 'node:assert/strict'
import { test } from 'node:test'
import { distance, hostsOf, says, towards } from '../public/hosts.js'
import { SORTS } from '../public/finds.js'
import { HOSTS } from '../public/text.js'

test('they know the way', () => {
  assert.equal(towards(0, -5), 'north')
  assert.equal(towards(5, 0), 'east')
  assert.equal(towards(0, 5), 'south')
  assert.equal(towards(-5, 0), 'west')
  assert.equal(towards(-5, -5), 'north-west')
  assert.equal(distance(230), 'about 200 m')
  assert.equal(distance(2600), 'about 2.5 km')
})
test('they welcome somebody first, then tell of what is hidden, the nearest first', () => {
  const at = { x: 0, z: 0, town: 'Bern' },
    hidden = [
      { sort: 'Legend', x: 0, z: 3000 },
      { sort: 'History', x: 400, z: 0 },
    ]
  assert.match(says(at, 0, hidden), /Bern/)
  assert.match(says(at, 1, hidden), /400 m east/)
  assert.match(says(at, 2, hidden), /3 km south/)
  assert.match(says(at, 3, hidden), /Bern/)
  assert.equal(says(at, 1, []), HOSTS.none)
  assert.equal(says(at, 2, [], true), HOSTS.end)
})
test('every line fits on the card, and every sort of discovery has one', () => {
  for (const s of SORTS) if (s !== 'Village') assert.ok(HOSTS.rumours[s], s)
  for (const l of [HOSTS.hello, HOSTS.none, HOSTS.end, HOSTS.rumour, ...Object.values(HOSTS.rumours)]) assert.ok(l.length < 110, l)
  for (const l of HOSTS.splat) assert.ok(l.length < 60, l)
})
test('one of them stands in each village with a host', () => {
  const [who, keeper, ...more] = hostsOf(
    'wengen',
    [
      { id: 'town-a', name: 'A', town: 'A', road: true, x: 0, z: 0, host: { name: 'Resi', x: 3, z: 0, yaw: 0 } },
      { id: 'b', name: 'B', sort: 'Legend', x: 9, z: 900 },
    ],
    () => false,
  )
  assert.equal(more.length, 0)
  assert.equal(keeper.id, 'host-tiny')
  assert.equal(who.name, 'Resi')
  assert.ok(who.look.colours.length === 8 && who.look.colours.every((c) => c >= 0 && c < 32))
  assert.match(who.says(), /A!/)
})
