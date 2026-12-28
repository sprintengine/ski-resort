import assert from 'node:assert/strict'
import { test } from 'node:test'
import { choices } from '../public/break.js'
import { DAY, EVENING, face, hourAt, NIGHT, START, until } from '../public/clock.js'
import { backWords } from '../public/night.js'
import { BREAK, LIFTS } from '../public/text.js'
const ROUND = DAY + NIGHT
test('a break ends at the hour that was chosen, and within a day', () => {
  for (let sec = 0; sec < 2 * ROUND; sec += 97)
    for (let hour = 0; hour < 24; hour += 0.5) {
      const wait = until(sec, hour)
      assert.ok(wait >= 0 && wait < ROUND, `${sec}, ${hour}: ${wait}`)
      const off = Math.abs(hourAt(sec + wait + 0.01) - hour)
      assert.ok(Math.min(off, 24 - off) < 0.01, `${sec}, ${hour}: ${hourAt(sec + wait)}`)
    }
  assert.equal(face(hourAt(START + until(START, 17) + 1)), '17:00')
})
test('the hours come in their order, under the part of the day that they are in', () => {
  const titles = (sec) => choices(sec).map((p) => p.title)
  assert.deepEqual(titles(START), [BREAK.today, BREAK.evening, BREAK.tonight, BREAK.tomorrow])
  assert.deepEqual(choices(START).at(-1).hours, [8, 9])
  assert.deepEqual(titles(DAY + EVENING / 2), [BREAK.evening, BREAK.tonight, BREAK.tomorrow])
  assert.deepEqual(titles(ROUND + DAY + EVENING + 60), [BREAK.tonight, BREAK.tomorrow])
  for (let sec = 0; sec < 2 * ROUND; sec += 61) {
    const waits = choices(sec).flatMap((p) => p.hours).map((h) => until(sec, h))
    assert.ok(waits.length > 14 && waits.every((w, i) => w >= 20 && (!i || w > waits[i - 1])), `${sec}`)
  }
})
test('whoever comes back after the last lift hears where the skiing goes on', () => {
  assert.equal(backWords(until(0, 14)), '')
  assert.ok(backWords(until(0, 19)).startsWith(LIFTS.liftOpenLate))
  assert.ok(backWords(until(0, 22)).startsWith(LIFTS.allClosed))
})
