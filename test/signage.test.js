import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { AREAS } from '../public/areas.js'
import { GRADES, gradeOf, lookOf, OURS, paints, WORN } from '../public/signage.js'

const ids = (Array.isArray(AREAS) ? AREAS : Object.values(AREAS)).map((a) => a.id)
const light = (c) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

test('every look belongs to a mountain, and says nothing that the signs do not know', () => {
  for (const [id, look] of Object.entries(WORN)) {
    assert.ok(ids.includes(id), id)
    for (const k of Object.keys(look)) assert.ok(k in OURS, `${id}: ${k}`)
    assert.ok(GRADES[look.grades || OURS.grades], id)
    assert.ok(['disc', 'shape', 'box'].includes(lookOf(id).mark), id)
    assert.ok(['plain', 'box', 'disc'].includes(lookOf(id).arrow), id)
  }
})
test('a mountain without a look of its own has ours', () => assert.deepEqual(lookOf('donard'), OURS))
test('the words on every board can be read', () => {
  for (const id of ids)
    for (const colour of ['blue', 'red', 'black', 'lift', 'marked']) {
      const [under, ink] = paints(lookOf(id), { colour })
      assert.ok(contrast(under, ink) > 3.9, `${id} ${colour}: ${contrast(under, ink).toFixed(1)}`)
    }
})
test('a run in North America has the colour and the shape that it has there', () => {
  for (const id of ['vail', 'whistler', 'killington', 'mammoth']) {
    const look = lookOf(id)
    assert.deepEqual(['blue', 'red', 'black'].map((c) => gradeOf(look, c)[1]), ['circle', 'square', 'diamond'])
    assert.notEqual(look.mark, 'disc')
  }
})
test('how hard a run is can be seen on every board: by its colour or by a mark', () => {
  for (const id of ids) {
    const look = lookOf(id)
    if (look.grades !== 'alps') assert.notEqual(look.mark, 'disc', id)
  }
})
