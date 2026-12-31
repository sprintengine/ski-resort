// The ways down from where no run begins: that there is a sign and flags, and that somebody who goes by the flags gets down.
import './here.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { flags, signs } from '../public/marked.js'
import { REAL } from './tested.js'

const { hypot, min, round } = Math
for (const { id, data, wild } of REAL) {
  const { marked = [], runs } = JSON.parse(readFileSync(new URL(`../public/${data}area.json`, import.meta.url)))
  if (!marked.length) continue
  test(`the flags of ${id} show a way from the top, and each way has a sign`, () => {
    assert.ok(!wild)
    assert.equal(signs(marked, 'Down').length, marked.length)
    for (const m of marked) {
      const list = flags(m)
      assert.ok(list.length >= 2 && list[0].s < 60, m.of)
      for (let i = 1; i < list.length; i++) assert.ok(list[i].s - list[i - 1].s < 70, `${m.of}: ${list[i].s - list[i - 1].s} m without a flag`)
      for (const f of list) if (!m.on) for (const r of runs) for (const [x, z, w] of r.points.slice(0, -1)) if (f.s < m.long - 80) assert.ok(hypot(x - f.x, z - f.z) > min(w, 4) - 3, `${m.of}: a flag on ${r.name}`)
      assert.ok(hypot(m.sign.x - m.points[0][0], m.sign.z - m.points[0][1]) < 80)
    }
  })
  // Everything in here is about one place at a time, see ground.js.
  if (process.env.AREAS === id)
    test(`somebody who goes by the flags of ${id} gets down without a fall`, async () => {
      const { guided } = await import('./guided.js')
      for (const { of = 'the top', points } of marked) {
        const { why, x, z, at, secs } = await guided(points)
        assert.ok(!why, `${of}: ${why} at ${round(x)}, ${round(z)}, point ${at} of ${points.length}`)
        if (process.env.SAY) console.log(id, of, round(secs), 'slow')
      }
    })
}
