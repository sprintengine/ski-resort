import assert from 'node:assert/strict'
import { request } from 'node:http'
import { after, before, test } from 'node:test'
import WebSocket from 'ws'
import { start } from '../server.js'
let server
before(async () => {
  server = await start({ port: 0, pulse: 60 })
})
after(() => server.close())
function join(room, name, extra = '') {
  const ws = new WebSocket(`ws://127.0.0.1:${server.port}/play?room=${room}${extra}`),
    got = [],
    waiting = []
  ws.on('message', (d) => {
    const m = JSON.parse(d)
    got.push(m)
    waiting.splice(0).forEach((f) => f())
  })
  ws.on('open', () => ws.send(JSON.stringify({ hi: { name, outfit: 2 } })))
  const until = async (test) => {
    for (;;) {
      const m = got.find(test)
      if (m) return m
      await new Promise((r, no) => {
        waiting.push(r)
        setTimeout(() => no(new Error('nothing came')), 2000).unref()
      })
    }
  }
  return { ws, got, until }
}
const get = (path) =>
  new Promise((done) =>
    request({ port: server.port, path }, (r) => {
      r.resume()
      done(r.statusCode)
    }).end(),
  )
test('friends in one group see each other, and nobody else does', async () => {
  const a = join('alps', 'Ada')
  await a.until((m) => m.all)
  const other = join('andes', 'Olu')
  await other.until((m) => m.all)
  const b = join('alps', 'Ben')
  assert.equal((await b.until((m) => m.all)).all[0].name, 'Ada')
  assert.equal((await a.until((m) => m.join)).join.name, 'Ben')
  b.ws.send(JSON.stringify({ s: [1, 2, 'x'] }))
  b.ws.send('nonsense')
  b.ws.send('null')
  b.ws.send(JSON.stringify({ s: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] }))
  assert.deepEqual((await a.until((m) => m.move)).move[1], [1, 2, 3, 4, 5, 6, 7, 8, 9, 0])
  assert.equal(a.got.filter((m) => m.move).length, 1)
  b.ws.close()
  await a.until((m) => m.leave)
  assert.ok(!other.got.some((m) => m.join || m.move))
  a.ws.close()
  other.ws.close()
})
test('only the game itself is served', async () => {
  assert.equal(await get('/'), 200)
  assert.equal(await get('/%2e%2e/package.json'), 404)
  assert.equal(await get('/..%2fserver.js'), 404)
  assert.equal(await get('/sounds'), 404)
})

test('a malformed greeting does no harm', async () => {
  const ws = new WebSocket(`ws://127.0.0.1:${server.port}/play?room=odd`)
  await new Promise((r) => ws.on('open', r))
  const answer = new Promise((r) => ws.on('message', r))
  ws.send('{"hi":{"name":{"toString":null},"outfit":{"valueOf":null}}}')
  assert.deepEqual(JSON.parse(await answer).all, [])
  ws.close()
  assert.equal(await get('/'), 200)
})
test('someone who silently goes is taken off the mountain', async () => {
  const a = join('quiet', 'Ada')
  await a.until((m) => m.all)
  const b = join('quiet', 'Ben')
  await b.until((m) => m.all)
  b.ws.pong = () => {} // stops answering, as a closed laptop would
  b.ws._receiver.removeAllListeners('ping')
  await a.until((m) => m.leave)
  a.ws.close()
})
test('the day carries on when the last player drops out for a moment', async () => {
  const a = join('alone', 'Ada')
  await a.until((m) => m.all)
  await new Promise((r) => setTimeout(r, 150))
  a.ws.terminate()
  await new Promise((r) => setTimeout(r, 50))
  const b = join('alone', 'Ada')
  assert.ok((await b.until((m) => m.all)).clock > 0.15)
  b.ws.close()
})

test('a code that is typed in has to belong to a group', async () => {
  const lost = join('NOBODY', 'Ada', '&only=1')
  assert.equal(await new Promise((r) => lost.ws.on('close', r)), 4004)
  const a = join('SNOWED', 'Ada')
  await a.until((m) => m.all)
  const b = join('snowed', 'Ben', '&only=1')
  assert.equal((await b.until((m) => m.all)).all[0].name, 'Ada')
  a.ws.close()
  b.ws.close()
})
test('a new group takes the time of day from whoever starts it', async () => {
  const a = join('LATE', 'Ada', '&at=300')
  assert.ok(Math.abs((await a.until((m) => m.all)).clock - 300) < 1)
  const b = join('LATE', 'Ben', '&at=5')
  assert.ok((await b.until((m) => m.all)).clock >= 300)
  a.ws.close()
  b.ws.close()
})
test('a full group turns people away', async () => {
  const all = Array.from({ length: 16 }, (_, i) => join('BUSY', `P${i}`))
  await Promise.all(all.map((p) => p.until((m) => m.all)))
  assert.equal(await new Promise((r) => join('BUSY', 'Late').ws.on('close', r)), 1013)
  all.forEach((p) => p.ws.close())
})
