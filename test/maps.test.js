import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DataUtils } from 'three'
import { half } from '../public/maps.js'

test('numbers are squeezed into 16 bits just as three.js does it', () => {
  for (const v of [0, 1, -1, 0.1, 23.7, -18.33, 65504, 1e-3, -4e-5, 6e-5, 3e-6, 6e-8, 1e-9])
    assert.equal(half(v), DataUtils.toHalfFloat(v), `${v}`)
  for (let v = -30; v < 30; v += 0.0137) assert.equal(half(v), DataUtils.toHalfFloat(v), `${v}`)
})
