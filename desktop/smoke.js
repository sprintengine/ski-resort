// Starts the real program, asks its page the questions that matter, and writes a few pictures. `node smoke.js` tries the one in this
// folder, and `node smoke.js dist/linux-unpacked/fresh-paint` a finished one. It needs a screen, or xvfb-run. Nothing here is packed.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DESKTOP, MENU, TITLE, TOGETHER } from '../public/text.js'

const HERE = dirname(fileURLToPath(import.meta.url)),
  built = process.argv[2] && resolve(process.argv[2]),
  home = mkdtempSync(join(tmpdir(), 'fresh-paint-')), // the program believes that this is where the player lives
  shots = join(home, 'shots'),
  wait = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(shots)
let failed = 0
const check = (what, ok, more = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'ok    ' : 'FAILED'} ${what}`, more)
}

// The program, and a line to its page through the browser's own debugging port. It uses no graphics card, so that it runs anywhere.
let port = 9300 + Math.floor(Math.random() * 500)
async function launch() {
  port++
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`]
  if (process.getuid?.() === 0) args.push('--no-sandbox') // the browser refuses to run as root with it
  const log = openSync(join(home, 'log.txt'), 'a'),
    child = spawn(built || createRequire(import.meta.url)('electron'), built ? args : [HERE, ...args], {
      env: { ...process.env, HOME: home, USERPROFILE: home, APPDATA: home, XDG_CONFIG_HOME: join(home, '.config') },
      stdio: ['ignore', log, log],
    }),
    ended = new Promise((r) => child.on('exit', (code) => r(code)))
  let page
  for (let i = 0; !page && i < 120; i++) {
    await wait(250)
    const all = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json(), () => [])
    page = all.find((p) => p.type === 'page' && p.url.startsWith('freshpaint://game/'))
  }
  if (!page) throw new Error(`The program did not open its page. See ${home}/log.txt`)
  const ws = new WebSocket(page.webSocketDebuggerUrl),
    asked = new Map(),
    said = []
  await new Promise((r) => (ws.onopen = r))
  let n = 0
  ws.onclose = () => asked.forEach((r) => r({ error: { message: 'The program has ended' } }))
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) asked.get(m.id)?.(m)
    else if (m.method === 'Runtime.exceptionThrown') said.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') said.push(`${m.params.entry.text} ${m.params.entry.url || ''}`)
  }
  const send = (method, params = {}) =>
      new Promise((r) => {
        asked.set(++n, r)
        ws.send(JSON.stringify({ id: n, method, params }))
      }),
    run = async (expression) => {
      const { result, error } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
      if (error || result.exceptionDetails) return { threw: error?.message || result.exceptionDetails.exception?.description }
      return result.result.value
    }
  await send('Runtime.enable')
  await send('Log.enable')
  await send('Page.enable')
  const until = async (test, seconds = 120) => {
    for (let i = 0; i < seconds * 2; i++, await wait(500)) if ((await run(test)) === true) return true
    return false
  }
  return {
    ...{ run, until, said, ended, child },
    go: async (address) => {
      await send('Page.navigate', { url: address })
      await wait(1000)
    },
    shot: async (name) => {
      const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
      writeFileSync(join(shots, `${name}.jpg`), Buffer.from(result.data, 'base64'))
    },
  }
}
const under = (folder) => (existsSync(folder) ? readdirSync(folder, { recursive: true }).map(String) : [])

try {
  let g = await launch()
  check('the page is loaded', await g.until(`document.readyState === 'complete'`))
  await wait(1500)
  await g.shot('title')
  const about = await g.run(`({ version: desktop.version, platform: desktop.platform, server: desktop.server(), origin: location.origin,
    leaks: [typeof require, typeof process, typeof Buffer, typeof ipcRenderer].join(), secure: isSecureContext })`)
  check('the page has the game’s own address', about.origin === 'freshpaint://game' && about.secure, JSON.stringify(about))
  check('the page cannot reach the computer', about.leaks === 'undefined,undefined,undefined,undefined')
  check('it skis with everybody else', about.server === 'wss://freshpaint.gamedog.dev')
  const got = await g.run(`Promise.all(['main.js', 'nothing.js', '%2e%2e/package.json', '..%2fserver.js', 'sounds', '%2e%2e%5cserver.js'].map((p) =>
    fetch('/' + p).then((r) => r.status))).then((a) => a.join())`)
  check('only the game’s files are served', got === '200,404,404,404,404,404', got)
  check('HEAD is answered', (await g.run(`fetch('wengen/area.json', { method: 'HEAD' }).then((r) => r.status)`)) === 200)
  check('no other script runs', (await g.run(`new Promise((r) => { window.bad = 0; const s = document.createElement('script'); s.textContent = 'bad = 1'; document.head.append(s); setTimeout(() => r(bad), 100) })`)) === 0)
  await g.run(`location.assign('https://example.com/')`)
  await wait(800)
  check('the window stays with the game', (await g.run('location.origin')) === 'freshpaint://game')
  check('no other window opens', (await g.run(`window.open('https://example.com/') === null`)) === true)
  check('the microphone is refused', (await g.run(`navigator.mediaDevices.getUserMedia({ audio: true }).then(() => 'open', (e) => e.name)`)) !== 'open')

  const photo = await g.run(`new Promise((r) => { const c = document.createElement('canvas'); c.width = c.height = 64
    c.toBlob(async (b) => r(await desktop.savePhoto(await b.arrayBuffer()))) })`)
  check('a photo is saved', typeof photo === 'string' && existsSync(photo) && readFileSync(photo).subarray(1, 4).toString() === 'PNG', photo)
  check('something else is not saved', !!(await g.run(`desktop.savePhoto(new Uint8Array([1, 2, 3]))`)).threw)
  await g.run(`desktop.store.setItem('smoke', 'kept'), localStorage.setItem('smoke', 'kept too')`)
  const turned = await g.run(`(async () => { const heard = []; desktop.onFullscreen((on) => heard.push(on)); const was = await desktop.fullscreen()
    await desktop.fullscreen(!was); await new Promise((r) => setTimeout(r, 1500)); return { was, now: await desktop.fullscreen(), heard: heard.join() } })()`)
  check('full screen can be turned off and on', turned.was !== turned.now, JSON.stringify(turned))
  check('flags are remembered', (await g.run(`desktop.flags({ uncapped: false, anyCard: true, other: true }).then((f) => JSON.stringify(f))`)) === '{"uncapped":false,"overlay":false,"anyCard":false}')
  check('a deed does no harm without Steam', (await g.run(`desktop.deed('photo').then(() => 'fine')`)) === 'fine')

  // Somebody else on the network, who has only a browser, joins the mountain that this program has opened.
  const open = await g.run('desktop.host.start()')
  check('a mountain opens for the network', !open.why && /^ws:\/\/127/.test(open.server), JSON.stringify(open))
  const twice = await g.run('Promise.all([desktop.host.start(), desktop.host.start()])')
  check('opening it twice opens it once', twice.every?.((t) => t.server === open.server), JSON.stringify(twice))
  const meet = (name) => `new Promise((r) => { const s = new WebSocket(desktop.server() + '/play?area=home&at=60'); (window.held ??= []).push(s)
    s.onopen = () => s.send(JSON.stringify({ hi: { name: '${name}', outfit: 1 } })); s.onmessage = (e) => r(e.data); s.onerror = () => r('error') })`
  check('the host can ski there', String(await g.run(meet('Ada'))).includes('"clock"'))
  const there = open.addresses?.[0]
  if (there) {
    check('a browser finds the game there', (await fetch(there).then((r) => r.text())).includes('Fresh Paint'))
    const wrong = await g.run(`desktop.join('8.8.8.8')`)
    check('an address outside is refused', !!wrong && (await g.run('desktop.server()')) === open.server, wrong)
  }
  await g.run('desktop.host.stop()')
  check('and closes again', (await g.run('desktop.server()')) === 'wss://freshpaint.gamedog.dev')
  // The same with the buttons that a player has.
  const press = (text) => `[...document.querySelectorAll('button')].find((b) => b.textContent === '${text}')?.click()`
  await g.run(press(TITLE.friends))
  await g.until(`!!document.querySelector('#menu .row')`, 10)
  await g.run(press(TOGETHER.start))
  check(
    'the page for the network opens it too, or says that there is none',
    await g.until(there ? `/^[0-9.]+:/.test(document.querySelector('#menu .address')?.textContent)` : `document.querySelector('#menu .told')?.textContent.includes(${JSON.stringify(TOGETHER.noNetwork)})`, 10),
  )
  await g.shot('network')
  if (there) await g.run(press(TOGETHER.stop))
  check('and closes it', await g.until(`desktop.server() === 'wss://freshpaint.gamedog.dev'`, 10))
  await g.run(press(MENU.done))
  // The game's server, run by this script, stands for another computer.
  if (there) {
    const { start } = await import('../server.js'),
      other = await start({ port: 0, host: '0.0.0.0' }),
      why = await g.run(`desktop.join('${new URL(there).hostname}:${other.port}')`),
      answer = await g.run(meet('Ben'))
    check('somebody else’s mountain can be joined', why === '' && String(answer).includes('"clock"'), `${why} ${answer}`)
    await g.run(`desktop.join('')`)
    other.close()
    check('an address where nobody is says so', (await g.run(`desktop.join('${new URL(there).hostname}:9')`)) === DESKTOP.noGame)
  } else console.log('       (this computer is on no private network, so joining was not tried)')

  for (const [area, from] of [['home', 'top'], ['wengen', 'lauberhorn'], ['stanton', 'galzig']]) {
    const began = Date.now()
    await g.go(`freshpaint://game/?area=${area}&from=${from}`)
    await g.until(`document.readyState === 'complete'`)
    await g.run(`document.querySelector('#start form').requestSubmit(document.querySelector('#start button[value=alone]'))`)
    check(`${area} is ready`, await g.until(`!!window.G && !document.querySelector('#start')`, 200), `${Math.round((Date.now() - began) / 1000)} s`)
    // Drawing is slow here, so only the last frame is drawn. It must be the last thing that the page does before the picture is taken.
    const colours = await g.run(`(async () => { const { render } = G.gl; G.key.KeyW = true; G.gl.render = () => {}; G.run(150); G.gl.render = render
      G.run(1); G.gl.setAnimationLoop(null)
      const c = Object.assign(document.createElement('canvas'), { width: 32, height: 20 }).getContext('2d'); c.drawImage(G.gl.domElement, 0, 0, 32, 20)
      return new Set(new Uint32Array(c.getImageData(0, 0, 32, 20).data.buffer)).size })()`)
    await g.shot(area)
    check(`${area} is drawn`, colours > 100, `${colours} colours`)
    const at = await g.run(`({ speed: Math.round(G.me.v.length() * 3.6), area: new URLSearchParams(location.search).get('area') })`)
    check(`${area} can be skied`, at.speed > 1, JSON.stringify(at))
  }
  check('nothing went wrong on the page', !g.said.filter((s) => !/404|Refused|violates|ERR_/.test(s)).length, g.said.join('\n         '))
  await g.run('desktop.quit()')
  check('it ends when asked', (await Promise.race([g.ended, wait(10e3).then(() => 'still there')])) === 0)

  g = await launch()
  await g.until(`document.readyState === 'complete'`)
  check('the save is still there', (await g.run(`desktop.store.getItem('smoke') + ', ' + localStorage.getItem('smoke')`)) === 'kept, kept too')
  const second = spawn(built || createRequire(import.meta.url)('electron'), [...(built ? [] : [HERE]), ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])], {
    env: { ...process.env, HOME: home, USERPROFILE: home, APPDATA: home, XDG_CONFIG_HOME: join(home, '.config') },
    stdio: 'ignore',
  })
  check('a second start gives way to the first', (await Promise.race([new Promise((r) => second.on('exit', () => r('gone'))), wait(15e3)])) === 'gone')
  second.kill()
  await g.run('desktop.quit()')
  await Promise.race([g.ended, wait(5e3)])
  g.child.kill()
} catch (e) {
  failed++
  console.error(e)
}
console.log(`${failed ? `${failed} FAILED` : 'All is well'}. Pictures and the log are in ${home}`)
console.log(under(home).filter((f) => /player\.json|desktop\.json|Fresh Paint .*png|shots.*jpg/.test(f)).join('\n'))
process.exit(failed ? 1 : 0)
