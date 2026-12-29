import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { AREAS } from '../public/areas.js'
import { courses, resorts } from '../tools/resorts.js'
import { jobs, key, plan, share } from './run.js'

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'),
  IDS = AREAS.map((a) => a.id)

test('the list of the game says what the small files of the resorts say', () => {
  assert.equal(read('public/resorts.js'), resorts(), 'run node tools/resorts.js')
  assert.equal(read('courses.js'), courses(IDS), 'run node tools/resorts.js')
  assert.equal(new Set(IDS).size, IDS.length)
})
test('every mountain has its own files, and there are none for a mountain that is not there', () => {
  for (const kind of ['courses', 'drops']) {
    assert.deepEqual(readdirSync(new URL(`../public/${kind}/`, import.meta.url)).sort(), IDS.map((id) => `${id}.js`).sort(), 'run node tools/resorts.js')
  }
  for (const { id, data, extra } of AREAS) {
    if (!data) continue
    assert.equal(data, `${id}/`)
    for (const f of ['area.json', 'far.bin', 'water.bin', 'ways.json', 'cliffs.json']) assert.ok(existsSync(new URL(`../public/${id}/${f}`, import.meta.url)), `${id}/${f}`)
    assert.equal(!!extra, existsSync(new URL(`../public/${id}/extra.json`, import.meta.url)), `run node tools/resorts.js for ${id}`)
  }
})
test('nothing is left out when the tests are shared out over several machines', () => {
  const all = plan(),
    files = ['test', 'desktop/test'].flatMap((dir) => readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((f) => f.endsWith('.test.js')).map((f) => `${dir}/${f}`)),
    each = (name) => all.filter((t) => t.name === name).map((t) => t.area).sort()
  assert.deepEqual(files.filter((f) => !all.some((t) => t.file === f)), readdirSync(new URL('../tools/areas/', import.meta.url)).some((f) => f.endsWith('.json')) ? [] : ['test/resort.test.js'])
  assert.deepEqual(each('courses'), [...IDS].sort())
  assert.deepEqual([...new Set(each('rides'))], AREAS.filter((a) => a.data && !a.wild).map((a) => a.id).sort())
  // What goes in parts has the tests with some names in the first ones, and all but those in the last.
  for (const area of new Set(each('rides'))) {
    const parts = all.filter((t) => t.name === 'rides' && t.area === area).sort((a, b) => a.part - b.part).map((t) => t.only)
    assert.deepEqual(parts.at(-1), parts.slice(0, -1).flat().map((o) => o.replace('--test-name-', '--test-skip-')))
  }
  for (const n of [1, jobs(all), 13]) assert.deepEqual(share(all, n).flatMap((j) => j.tasks.map(key)).sort(), all.map(key).sort())
})
