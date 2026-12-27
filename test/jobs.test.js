import assert from 'node:assert/strict'
import test from 'node:test'
import * as jobs from '../public/jobs.js'
import { PEOPLE } from '../public/people.js'

const list = jobs.JOBS.wengen,
  people = PEOPLE.wengen,
  of = (id) => list.find((j) => j.id === id),
  at = (id) => people.find((p) => p.id === id),
  now = (more) => ({ x: 0, z: 0, sec: 0, speed: 0, busy: false, shut: false, riding: false, gap: '', ...more })

test('something is carried to whoever waits for it, and they have to stop there', () => {
  const job = of('bread'),
    s = jobs.start(job, 100),
    { x, z } = at('ueli')
  assert.equal(jobs.goal(job, s, people).name, 'Ueli')
  assert.equal(jobs.step(job, s, now(), people), '')
  assert.equal(jobs.step(job, s, now({ x: x + 2, z, speed: 12 }), people), '', 'not on the way past')
  assert.equal(jobs.step(job, s, now({ x: x + 2, z, busy: true }), people), '', 'not from a lift')
  assert.equal(jobs.step(job, s, now({ x: x + 2, z }), people), 'there')
  assert.deepEqual(jobs.outcome(job, s, 300), { took: 200, star: true, text: job.thanks })
  assert.equal(jobs.outcome(job, s, 100 + job.par + 1).text, job.late)
  assert.equal(jobs.outcome(job, { ...s, went: true }, 200).star, false, 'the map is quick, but it earns nothing')
  assert.deepEqual(jobs.outcome(job, { ...s, falls: 2 }, 200), { took: 100, star: false, text: job.fell })
})
test('something lost is found first, and the circle does not give it away', () => {
  for (const job of list.filter((j) => j.kind === 'find'))
    job.spots.forEach(([x, z], i) => {
      const s = jobs.start(job, 0, i + 3 * job.spots.length)
      assert.equal(s.spot, i)
      const to = jobs.goal(job, s, people),
        off = Math.hypot(to.x - x, to.z - z)
      assert.ok(to.about && off > 5 && off < to.r, `${off}`)
      assert.equal(jobs.step(job, s, now({ x: to.x, z: to.z }), people), '')
      assert.equal(jobs.step(job, s, now({ x: x + 1, z, speed: 5 }), people), 'found')
      assert.equal(jobs.goal(job, s, people).name, at(job.to.person).name)
    })
})
test('news is worth nothing once the lifts have stopped, except to whoever was in the last chair', () => {
  const job = of('radio'),
    s = jobs.start(job, 0),
    { x, z } = at('beat')
  assert.equal(jobs.step(job, s, now({ shut: true, riding: true, busy: true }), people), '')
  assert.equal(jobs.step(job, s, now({ shut: true, x: x + 90, z }), people), '')
  assert.equal(jobs.step(job, s, now({ shut: true, x: x + 1, z }), people), 'there')
  assert.equal(jobs.step(job, s, now({ shut: true, x: x + 900, z }), people), 'lost')
})
test('somebody who is shown the way has to arrive as well', () => {
  const job = of('map'),
    s = jobs.start(job, 0),
    { x, z } = job.guest
  assert.equal(jobs.goal(job, s, people).name, 'Tim')
  assert.equal(jobs.step(job, s, now({ x, z, speed: 1 }), people), 'met')
  const there = { x: job.to.x, z: job.to.z }
  assert.equal(jobs.step(job, s, now({ ...there, gap: 'far' }), people), '')
  assert.equal(jobs.step(job, s, now({ ...there, gap: 'near' }), people), 'there')
  assert.equal(jobs.step(job, s, now({ gap: 'lost' }), people), 'lost')
})
test('what was kept goes on later, but nobody waits with news or a guest', () => {
  const find = { ...jobs.start(of('glove'), 50, 2), stage: 'back', falls: 3 },
    was = JSON.parse(JSON.stringify(jobs.kept(find, 90)))
  assert.deepEqual(jobs.resume(list, was, 1000), { id: 'glove', stage: 'back', at: 960, falls: 1, went: false, spot: 2 })
  for (const id of ['radio', 'map']) assert.equal(jobs.resume(list, jobs.kept(jobs.start(of(id), 0), 9), 0), null)
  for (const bad of [null, undefined, 7, 'bread', {}, { id: 'gone', stage: 'go' }, { id: 'bread', stage: 'up' }]) assert.equal(jobs.resume(list, bad, 0), null)
  const odd = jobs.resume(list, { id: 'glove', stage: 'go', spot: -4, took: 'x' }, 10)
  assert.equal(odd.spot, 0)
  assert.equal(odd.at, 10)
})
test('people ask for what is new and what cannot wait first', () => {
  assert.equal(jobs.wants(list, {}, 'lotti', 12).job.id, 'bread')
  assert.equal(jobs.wants(list, {}, 'lotti', 15.8).job.id, 'radio')
  assert.equal(jobs.wants(list, {}, 'lotti', 15.8, true).job.id, 'bread', 'not when the lifts stand')
  assert.deepEqual(jobs.wants(list, { done: { bread: { n: 1 } } }, 'lotti', 12), { job: of('bread'), again: true })
  assert.equal(jobs.wants(list, {}, 'ueli', 12), null)
})
test('the best time stays, and the stamps come one after the other', () => {
  let book = {}
  book = jobs.finish(book, of('bread'), { took: 220.4, star: true })
  book = jobs.finish(book, of('bread'), { took: 400, star: false })
  assert.deepEqual(book.done.bread, { n: 2, best: 220, star: true })
  const has = () => jobs.stamps(list, book).filter((s) => s.has).map((s) => s.id) // prettier-ignore
  book = jobs.finish(book, of('wet'), { took: 1, star: false })
  assert.deepEqual(has(), [], 'not before everything is carried')
  book = jobs.finish(book, of('postcards'), { took: 1, star: false })
  assert.deepEqual(has(), ['carry'])
  book = jobs.finish(book, of('radio'), { took: 1, star: false })
  assert.deepEqual(has(), ['carry', 'hat'])
  for (const j of list) book = jobs.finish(book, j, { took: 1, star: false })
  assert.deepEqual(has(), ['carry', 'hat', 'heart'])
})
