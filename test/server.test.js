import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, readlinkSync } from 'node:fs'
import { request } from 'node:http'
import { afterEach, beforeEach, test } from 'node:test'
import WebSocket from 'ws'
import { Group, welcome } from '../group.js'
import { start } from '../server.js'
let server
beforeEach(async () => {
  server = await start({ port: 0, pulse: 60 })
})
afterEach(() => server.close())
function join(name, at = 0, where = '') {
  const ws = new WebSocket(`ws://127.0.0.1:${server.port}/play?at=${at}${where}`),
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
test('everyone on the mountain sees everyone else', async () => {
  const a = join('Ada')
  await a.until((m) => m.all)
  const b = join('Ben')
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
  a.ws.close()
})
test('only the game itself is served', async () => {
  assert.equal(await get('/'), 200)
  assert.equal(await get('/%2e%2e/package.json'), 404)
  assert.equal(await get('/..%2fserver.js'), 404)
  assert.equal(await get('/sounds'), 404)
})
// The browser would refuse the import map, and with it the whole game, if public/_headers had the hash of an older one.
test('the page may load its own scripts and no others', async () => {
  const page = await fetch(`http://127.0.0.1:${server.port}/`),
    rules = page.headers.get('content-security-policy').split('; '),
    [inline, ...more] = [...(await page.text()).matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)]
  assert.equal(more.length, 0)
  assert.ok(rules.includes(`script-src 'self' 'sha256-${createHash('sha256').update(inline[1]).digest('base64')}'`))
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff')
  assert.ok(readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').split('\n').every((l) => l.length < 2000), 'Cloudflare reads no longer lines')
})

test('whoever goes away in the middle of a file leaves nothing open', { skip: !existsSync('/proc/self/fd') }, async () => {
  const song = '/music/last-run-of-the-day.mp3',
    open = () =>
      readdirSync('/proc/self/fd').filter((n) => {
        try {
          return readlinkSync(`/proc/self/fd/${n}`).endsWith(song)
        } catch {
          return false // it was the list itself
        }
      }).length
  for (let i = 0; i < 5; i++)
    await new Promise((done) => {
      const r = request({ port: server.port, path: song }, (a) => a.once('data', () => (r.destroy(), done())))
      r.on('error', () => {}).end()
    })
  for (let i = 0; i < 40 && open(); i++) await new Promise((r) => setTimeout(r, 50))
  assert.equal(open(), 0)
})
test('a port that another program has is not taken', async () => {
  await assert.rejects(start({ port: server.port }), /EADDRINUSE/)
})
test('a malformed greeting does no harm', async () => {
  const ws = new WebSocket(`ws://127.0.0.1:${server.port}/play`)
  await new Promise((r) => ws.on('open', r))
  const answer = new Promise((r) => ws.on('message', r))
  ws.send('{"hi":{"name":{"toString":null},"outfit":{"valueOf":null}}}')
  assert.deepEqual(JSON.parse(await answer).all, [])
  ws.close()
  assert.equal(await get('/'), 200)
})
test('someone who silently goes is taken off the mountain', async () => {
  const a = join('Ada')
  await a.until((m) => m.all)
  const b = join('Ben')
  await b.until((m) => m.all)
  b.ws.pong = () => {} // stops answering, as a closed laptop would
  b.ws._receiver.removeAllListeners('ping')
  await a.until((m) => m.leave)
  a.ws.close()
})
test('the day carries on when the last player drops out for a moment', async () => {
  const a = join('Ada')
  await a.until((m) => m.all)
  await new Promise((r) => setTimeout(r, 150))
  a.ws.terminate()
  await new Promise((r) => setTimeout(r, 50))
  const b = join('Ada')
  assert.ok((await b.until((m) => m.all)).clock > 0.15)
  b.ws.close()
})

test('the first to arrive brings the time of day', async () => {
  const a = join('Ada', 300)
  assert.ok(Math.abs((await a.until((m) => m.all)).clock - 300) < 1)
  const b = join('Ben', 5)
  assert.ok((await b.until((m) => m.all)).clock >= 300)
  a.ws.close()
  b.ws.close()
})
test('a full mountain turns people away', async () => {
  const all = Array.from({ length: 16 }, (_, i) => join(`P${i}`))
  await Promise.all(all.map((p) => p.until((m) => m.all)))
  assert.equal(await new Promise((r) => join('Late').ws.on('close', r)), 1013)
  all.forEach((p) => p.ws.close())
})

test('only a player who really moves counts as moving', () => {
  const g = new Group(0),
    id = g.add(() => {}, 1, { id: 1 }, 5),
    report = (x) => g.hear(id, JSON.stringify({ s: [x, 0, 0, 0, 0, 0, 0, 0, 0, 0] }))
  report(100)
  report(108)
  assert.equal(g.players.get(id).moved, 5)
  report(111)
  assert.ok(Date.now() - g.players.get(id).moved < 1000)
})

test('people meet only those who chose the same place, and a page that names no place is at home', async () => {
  const old = join('Ada', 100)
  assert.ok(Math.abs((await old.until((m) => m.all)).clock - 100) < 1)
  const far = join('Ben', 300, '&area=wengen')
  const first = await far.until((m) => m.all)
  assert.deepEqual(first.all, [])
  assert.ok(Math.abs(first.clock - 300) < 1, 'each place has a time of its own')
  const near = join('Cleo', 0, '&area=home')
  assert.deepEqual(
    (await near.until((m) => m.all)).all.map((p) => p.name),
    ['Ada'],
  )
  assert.equal(far.got.filter((m) => m.join).length, 0)
  for (const p of [old, far, near]) p.ws.close()
})
test('a place that does not exist is refused', async () => {
  for (const id of ['atlantis', '', '__proto__', 'constructor'])
    await assert.rejects(
      new Promise((yes, no) => {
        const { ws } = join('Ada', 0, `&area=${id}`)
        ws.on('open', yes)
        ws.on('error', no)
      }),
      /404/,
    )
})
test('other people’s pages cannot join a mountain on this computer', async () => {
  const join = (origin) =>
    new Promise((yes, no) => {
      const ws = new WebSocket(`ws://127.0.0.1:${server.port}/play?area=home`, { origin })
      ws.on('open', () => yes(ws.close())).on('error', no)
    })
  await assert.rejects(join('https://example.com'), /403/)
  await assert.rejects(join('null'), /403/)
  await join(`http://127.0.0.1:${server.port}`)
  await join('freshpaint://game')
})
test('the page itself, the desktop game and other programs may join, and other pages may not', () => {
  const host = 'freshpaint.gamedog.dev'
  assert.ok(welcome(`https://${host}`, host))
  assert.ok(welcome('freshpaint://game', host))
  assert.ok(welcome(null, host))
  for (const other of ['https://example.com', `https://${host}.example.com`, 'null', 'freshpaint://other', 'https://game'])
    assert.equal(welcome(other, host), false, other)
})
