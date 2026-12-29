import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FEW, goesOn } from '../public/goeson.js'

const oops = () => {
  throw new Error('oops')
}
test('a picture that goes wrong is reported once, and the next ones still come', () => {
  const said = [],
    seen = []
  let broken = false
  const tick = goesOn((now) => (broken ? oops() : seen.push(now)) > 0, assert.fail, (e) => said.push(e.message))
  tick(1)
  broken = true
  for (let i = 0; i < FEW - 1; i++) tick(2)
  broken = false
  tick(3)
  assert.deepEqual([seen, said], [[1, 3], ['oops']])
})
test('when every picture goes wrong it tries to get out of it, also if that goes wrong too', () => {
  let stuck = true,
    heals = 0
  const tick = goesOn(
    () => (stuck ? oops() : true),
    () => {
      if (++heals === 1) oops()
      stuck = false
    },
    () => {},
  )
  for (let i = 0; i < FEW * 2; i++) tick(i)
  assert.equal(heals, 2)
  assert.equal(stuck, false)
})
test('a moment in which no picture was due does not count as one that went well', () => {
  let i = 0,
    heals = 0
  const tick = goesOn(
    () => (i++ % 2 ? undefined : oops()),
    () => heals++,
    () => {},
  )
  for (let k = 0; k < FEW * 2; k++) tick(k)
  assert.equal(heals, 1)
})
