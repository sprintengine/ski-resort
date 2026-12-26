// What the desktop program is made of, without Electron. smoke.js tries the program itself.
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { TYPES as SERVED } from '../../server.js'
import { locate, ours, outside, policy, TYPES, typeOf } from '../files.js'
import { address, greeting, mine, relay } from '../lan.js'
import { keep, kind, named } from '../photos.js'
import { open } from '../save.js'
import { nameOf, steam } from '../steam.js'

const folder = () => mkdtempSync(join(tmpdir(), 'fresh-paint-test-'))
const ROOT = join(folder(), 'public')

test('only files of the game have an address', () => {
  assert.equal(locate(ROOT, 'freshpaint://game/'), join(ROOT, 'index.html'))
  assert.equal(locate(ROOT, 'freshpaint://game/?area=wengen'), join(ROOT, 'index.html'))
  assert.equal(locate(ROOT, 'freshpaint://game/wengen/area.json'), join(ROOT, 'wengen', 'area.json'))
  for (const bad of ['%2e%2e/main.js', '..%2fserver.js', '%2e%2e%2f%2e%2e%2fetc/passwd', 'a%00.js', '%zz'])
    assert.equal(locate(ROOT, `freshpaint://game/${bad}`), bad.startsWith('%2e%2e/') ? join(ROOT, 'main.js') : null, bad)
  for (const other of ['freshpaint://other/', 'https://game/', 'file:///etc/passwd', 'nonsense']) assert.equal(locate(ROOT, other), null)
  assert.ok(ours('freshpaint://game/?area=home'))
  for (const other of ['freshpaint://game.example/', 'freshpaint://gamer/', 'https://example.com/', undefined]) assert.equal(ours(other), false)
})
test('files have the same types as on the web', () => {
  assert.deepEqual(TYPES, SERVED)
  assert.equal(typeOf('a.bin'), 'application/octet-stream')
})
test('the page may run its own scripts and no others', () => {
  const rules = policy(readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8'))
  assert.equal(rules.match(/'sha256-/g).length, 1, 'the import map is the only script that stands in the page')
  assert.doesNotMatch(rules.split('; ').find((r) => r.startsWith('script-src')), /unsafe|\*/)
})
test('line ends of Windows do not lock the page out', () => {
  const page = '<script type="importmap">\n{ "imports": {} }\n</script>'
  assert.equal(policy(page.replaceAll('\n', '\r\n')), policy(page))
})
test('links open only the pages that the game names', () => {
  assert.ok(outside('https://www.openstreetmap.org/copyright'))
  for (const bad of ['http://openstreetmap.org/', 'https://openstreetmap.org.example.com/', 'https://notthreejs.org/', 'file:///c:/x.exe', 'x'])
    assert.equal(outside(bad), false, bad)
})

test('a save survives a new start, and a file that was cut off', () => {
  const path = join(folder(), 'save', 'player.json')
  const a = open(path)
  assert.equal(a.get('name'), null)
  a.set('name', 'Ada')
  a.flush()
  a.set('name', 'Ben')
  a.set('__proto__', 'x')
  a.flush()
  assert.equal(open(path).get('name'), 'Ben')
  assert.equal(open(path).get('toString'), null)
  assert.ok(!existsSync(`${path}.tmp`))
  writeFileSync(path, readFileSync(path, 'utf8').slice(0, 20))
  const b = open(path)
  assert.equal(b.get('name'), 'Ada', 'the one before is used')
  b.set('name', 'Cleo')
  b.flush()
  assert.equal(open(path).get('name'), 'Cleo')
  assert.match(readFileSync(`${path}.bak`, 'utf8'), /Ada/, 'the broken file did not push out the good one')
})
test('a save writes itself a moment later, and cannot grow without end', async () => {
  const path = join(folder(), 'player.json'),
    a = open(path)
  a.set('one', '1')
  assert.equal(a.set('big', 'x'.repeat(3e5)), false)
  assert.equal(a.set('number', 5), false)
  await new Promise((r) => setTimeout(r, 250))
  assert.deepEqual(open(path).all(), { one: '1' })
})
test('a folder that cannot be written does not end the game', () => {
  const path = join(folder(), 'file')
  writeFileSync(path, '')
  const a = open(join(path, 'player.json')),
    { error } = console
  console.error = () => {}
  a.set('one', '1')
  a.flush()
  console.error = error
  assert.equal(a.get('one'), '1')
})

test('photos get a name of their own, and other things are refused', async () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]),
    at = new Date(2026, 11, 6, 4, 3, 7),
    to = folder()
  assert.equal(named(at), 'Fresh Paint 2026-12-06 04.03.07')
  await keep(to, png, at)
  await keep(to, png, at)
  await keep(to, new Uint8Array([0xff, 0xd8, 0xff, 0]), at)
  assert.deepEqual(readdirSync(to).sort(), [`${named(at)} (2).png`, `${named(at)}.jpg`, `${named(at)}.png`])
  await assert.rejects(keep(to, new Uint8Array([0x4d, 0x5a, 0])))
  assert.equal(kind('text'), undefined)
  assert.equal(kind(new Uint8Array(41e6).fill(0xff)), undefined)
})

test('only addresses inside a private network are read', () => {
  assert.deepEqual(address(' 192.168.1.5 '), { host: '192.168.1.5', port: 8080 })
  assert.deepEqual(address('http://10.0.0.7:9000/'), { host: '10.0.0.7', port: 9000 })
  assert.ok(address('172.31.0.1') && address('100.64.3.2:1'))
  for (const bad of ['8.8.8.8', '172.32.0.1', '127.0.0.1', '192.168.1', '192.168.1.256', '192.168.1.5.', '10.0.0.1:0', '10.0.0.1:70000', 'example.com', '192.168.1.5@example.com', 'http://192.168.1.5/x', '', null])
    assert.equal(address(bad), null, String(bad))
  const at = (ip, internal = false) => ({ family: 'IPv4', address: ip, internal })
  assert.deepEqual(mine({ a: [at('172.20.0.1'), at('127.0.0.1', true)], b: [at('10.0.0.2'), at('81.2.3.4')], c: [at('192.168.1.5')] }), [
    '192.168.1.5',
    '10.0.0.2',
    '172.20.0.1',
  ])
})
const HELLO = 'GET /play?area=home HTTP/1.1\r\nHost: 127.0.0.1\r\nOrigin: freshpaint://game\r\n\r\n'
test('only the game may use the relay, and not a page in a browser', async () => {
  assert.ok(greeting(HELLO))
  for (const bad of [
    HELLO.replace('freshpaint://game', 'https://example.com'),
    HELLO.replace('freshpaint://game', 'freshpaint://game.example'),
    HELLO.replace(/Origin.*\r\n/, ''),
    HELLO.replace('/play', '/admin'),
    HELLO.replace('/play', '/player'),
    HELLO.replace('GET', 'POST'),
  ])
    assert.equal(greeting(bad), false, bad)
  let heard = ''
  const far = createServer((s) => s.on('data', (d) => (heard += d)).on('error', () => {}))
  await new Promise((r) => far.listen(0, '127.0.0.1', r))
  const way = await relay({ host: '127.0.0.1', port: far.address().port })
  for (const bad of [HELLO.replace('freshpaint://game', 'https://example.com'), 'x'.repeat(2e4)]) {
    const s = connect(way.port, '127.0.0.1').on('error', () => {})
    s.write(bad)
    await new Promise((r) => s.once('close', r))
  }
  assert.equal(heard, '')
  way.close()
  await new Promise((r) => far.close(r))
})
test('the relay passes everything on, and says when nobody answers', async () => {
  const far = createServer((s) => s.on('data', (d) => s.write(String(d).toUpperCase())).on('error', () => {}))
  await new Promise((r) => far.listen(0, '127.0.0.1', r))
  const { port } = far.address(),
    way = await relay({ host: '127.0.0.1', port }),
    s = connect(way.port, '127.0.0.1')
  s.write(HELLO.slice(0, 30)) // it may come in pieces
  setTimeout(() => s.write(HELLO.slice(30)), 50)
  let back = ''
  while (back.length < HELLO.length) back += await new Promise((r) => s.once('data', r))
  assert.equal(back, HELLO.toUpperCase())
  s.write('more')
  assert.equal(String(await new Promise((r) => s.once('data', r))), 'MORE')
  const over = new Promise((r) => s.once('close', r))
  s.on('error', () => {})
  way.close()
  await over
  await new Promise((r) => far.close(r))
  await assert.rejects(relay({ host: '127.0.0.1', port }))
})

test('without Steam everything about it does nothing', async () => {
  const s = steam({ app: 1234, sdk: folder(), fetch: () => assert.fail('it was loaded') })
  assert.equal(await s.elsewhere(), false)
  assert.equal(await s.start(), false)
  s.deed('photo')
  s.presence('x')
  s.stop()
})
test('Steam hears of each deed until it has taken it', async () => {
  const sdk = folder(),
    asked = []
  writeFileSync(join(sdk, 'redistributable_bin'), '')
  let takes = false
  const api = {
    setSdkPath() {},
    restartAppIfNecessary: () => true,
    init: () => true,
    runCallbacks() {},
    shutdown() {},
    achievements: { unlockAchievement: async (n) => (asked.push(n), takes) },
  }
  const make = (app) => steam({ app, sdk, fetch: async () => ({ default: { getInstance: () => api } }) })
  const s = make(1234)
  assert.equal(await s.elsewhere(), true)
  assert.equal(await s.start(), true)
  s.deed('speed-100')
  s.deed('Not A Deed')
  takes = true
  s.stop()
  assert.deepEqual(asked, ['SPEED_100'])
  assert.equal(nameOf('../x'), null)
  // Valve's own game must neither be started in place of ours nor get our achievements.
  const trial = make(480)
  assert.equal(await trial.elsewhere(), false)
  await trial.start()
  trial.deed('photo')
  trial.stop()
  assert.deepEqual(asked, ['SPEED_100'])
})
