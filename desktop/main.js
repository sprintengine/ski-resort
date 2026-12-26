// The game as a program of its own. It opens one window, hands it the game's files, and does the few things that a page may not:
// saving photos, keeping what the player has done in a file, and letting others on the same network in.
import { existsSync, promises as fs, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { app, BrowserWindow, dialog, ipcMain, powerSaveBlocker, protocol, screen, session, shell, utilityProcess } from 'electron'
import { HOME, locate, OFFICIAL, ours, outside, policy, typeOf } from './files.js'
import { address, mine, relay } from './lan.js'
import { keep } from './photos.js'
import { open } from './save.js'
import { steam } from './steam.js'

const HERE = dirname(fileURLToPath(import.meta.url)),
  GAME = app.isPackaged ? join(HERE, 'game') : join(HERE, '..'),
  PUBLIC = join(GAME, 'public'),
  about = JSON.parse(readFileSync(join(HERE, 'package.json'), 'utf8')),
  data = app.getPath('userData'),
  saved = open(join(data, 'save', 'player.json')), // goes to Steam's cloud
  local = open(join(data, 'desktop.json')) // belongs to this computer
const recall = (k) => {
  try {
    return JSON.parse(local.get(k)) ?? {}
  } catch {
    return {}
  }
}
const flags = { uncapped: false, overlay: false, anyCard: false, ...recall('flags') },
  overlay = flags.overlay || process.argv.includes('--overlay')
const setFlags = (o) => {
  for (const k in flags) if (typeof o?.[k] === 'boolean') flags[k] = o[k]
  local.set('flags', JSON.stringify(flags))
}

/* ---------- before the browser starts ---------- */
const turnOn = (name, value) => app.commandLine.appendSwitch(name, value)
turnOn('force_high_performance_gpu') // for laptops with two graphics cards
turnOn('autoplay-policy', 'no-user-gesture-required')
// The browser does not trust some old drivers. They are only used after a start without a graphics card.
if (flags.anyCard) turnOn('ignore-gpu-blocklist')
if (flags.uncapped) {
  turnOn('disable-frame-rate-limit')
  turnOn('disable-gpu-vsync')
}
// Steam draws its overlay in the process that it started, so the picture has to be made there too. A fault of the graphics driver then
// ends the whole game, which is why this has to be asked for.
if (overlay) {
  turnOn('in-process-gpu')
  turnOn('disable-direct-composition')
}
protocol.registerSchemesAsPrivileged([
  { scheme: 'freshpaint', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } },
])

const first = app.requestSingleInstanceLock(),
  valve = steam({
    app: about.steamApp,
    sdk: join(app.isPackaged ? process.resourcesPath : HERE, 'steamworks_sdk'),
    log: (...a) => console.log(...a),
  })
let win = null
if (!first || (app.isPackaged && (await valve.elsewhere()))) app.exit(0)
// Waiting for this up here would never end, because the browser waits for this file first.
else app.whenReady().then(begin)

async function begin() {
  await valve.start()
  serve()
  answers()
  openWindow()
}
app.on('second-instance', () => {
  if (!win) return
  if (win.isMinimized()) win.restore()
  win.focus()
})
app.on('window-all-closed', () => app.quit())
app.on('will-quit', () => {
  saved.flush()
  local.flush()
  hosting?.child.kill()
  passing?.close()
  valve.stop()
})

/* ---------- the game's files ---------- */
function serve() {
  const rules = policy(readFileSync(join(PUBLIC, 'index.html'), 'utf8'))
  protocol.handle('freshpaint', async (req) => {
    const file = ['GET', 'HEAD'].includes(req.method) && locate(PUBLIC, req.url)
    try {
      if (!file) throw new Error('missing')
      // Reading a folder fails too.
      const body = req.method === 'HEAD' ? ((await fs.stat(file)).isFile() ? null : await fs.readFile(file)) : await fs.readFile(file)
      return new Response(body, {
        headers: {
          'content-type': typeOf(file),
          'cache-control': 'no-cache',
          'x-content-type-options': 'nosniff',
          'content-security-policy': rules,
        },
      })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
}

/* ---------- the window ---------- */
// The size and place from last time, unless that screen has gone.
function place() {
  const { bounds: b, large = false, full = true } = recall('window'),
    seen =
      b &&
      [b.x, b.y, b.width, b.height].every(Number.isFinite) &&
      screen.getAllDisplays().some(({ workArea: a }) => {
        const wide = Math.min(b.x + b.width, a.x + a.width) - Math.max(b.x, a.x),
          high = Math.min(b.y + b.height, a.y + a.height) - Math.max(b.y, a.y)
        return wide > 200 && high > 200
      })
  return { bounds: seen ? { x: b.x, y: b.y, width: b.width, height: b.height } : { width: 1280, height: 800 }, large, full }
}
function openWindow() {
  const { bounds, large, full } = place()
  session.defaultSession.setSpellCheckerEnabled(false) // or it fetches a dictionary
  win = new BrowserWindow({
    ...bounds,
    ...{ minWidth: 640, minHeight: 400, show: false, backgroundColor: '#1a1230', title: 'Fresh Paint', autoHideMenuBar: true },
    icon: process.platform === 'linux' && existsSync(join(HERE, 'build', 'icon.png')) ? join(HERE, 'build', 'icon.png') : undefined,
    webPreferences: {
      preload: join(HERE, 'preload.cjs'),
      ...{ sandbox: true, contextIsolation: true, nodeIntegration: false, webviewTag: false, spellcheck: false },
      devTools: !app.isPackaged,
    },
  })
  win.removeMenu()
  if (large) win.maximize()
  if (full) win.setFullScreen(true)
  const web = win.webContents,
    remember = () =>
      local.set('window', JSON.stringify({ bounds: win.getNormalBounds(), large: win.isMaximized(), full: win.isFullScreen() })),
    turned = () => web.send('fullscreen', win.isFullScreen())
  win.once('ready-to-show', () => win.show())
  win.on('enter-full-screen', turned)
  win.on('leave-full-screen', turned)
  win.on('close', remember)
  win.on('closed', () => (win = null))
  // A game pad does not count as somebody being there, so the screen would go dark in the middle of a run.
  let awake = null
  win.on('focus', () => (awake ??= powerSaveBlocker.start('prevent-display-sleep')))
  win.on('blur', () => {
    if (awake !== null) powerSaveBlocker.stop(awake)
    awake = null
  })
  web.on('before-input-event', (e, { type, key, alt, isAutoRepeat }) => {
    if (type !== 'keyDown' || !(key === 'F11' || (alt && key === 'Enter'))) return
    e.preventDefault()
    if (!isAutoRepeat) win.setFullScreen(!win.isFullScreen())
  })
  // The window shows the game and nothing else.
  for (const what of ['will-navigate', 'will-redirect', 'will-frame-navigate']) web.on(what, (e) => ours(e.url) || e.preventDefault())
  web.on('will-attach-webview', (e) => e.preventDefault())
  web.setWindowOpenHandler(({ url }) => {
    if (outside(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  const allowed = (what, from) => ours(from) && ['fullscreen', 'pointerLock', 'keyboardLock'].includes(what)
  web.session.setPermissionRequestHandler((_, what, answer, { requestingUrl }) => answer(allowed(what, requestingUrl)))
  web.session.setPermissionCheckHandler((_, what, from) => allowed(what, `${from.replace(/\/$/, '')}/`))
  web.on('render-process-gone', async (_, { reason }) => {
    if (reason === 'clean-exit' || !win) return
    const { response } = await dialog.showMessageBox(win, {
      ...{ type: 'error', message: 'The game has stopped', detail: `What the computer says: ${reason}`, noLink: true },
      buttons: ['Start again', 'Leave'],
    })
    response ? app.quit() : web.reload()
  })
  web.once('did-finish-load', () => setTimeout(checkCard, 3000))
  // Steam's overlay only appears in pictures that are drawn, and a paused game draws none.
  if (overlay) {
    const again = setInterval(() => web.invalidate(), 1000 / 60)
    win.on('closed', () => clearInterval(again))
  }
  win.loadURL(`${HOME}/`)
}
// Without a graphics card the game is far too slow, and hardly anybody would know why.
async function checkCard() {
  if (!win || app.commandLine.hasSwitch('use-angle')) return // somebody has chosen how it is drawn
  if (/^enabled/.test(app.getGPUFeatureStatus().webgl)) return
  const tried = flags.anyCard,
    { response } = await dialog.showMessageBox(win, {
      ...{ type: 'warning', message: 'Your graphics card is not being used, so the game will be slow', noLink: true },
      detail: tried
        ? 'A new driver from the maker of your graphics card most likely helps.'
        : 'Fresh Paint can start again and try your graphics card although its driver is old. A new driver is better.',
      buttons: tried ? ['Carry on'] : ['Start again', 'Carry on'],
    })
  if (tried || response) return
  setFlags({ anyCard: true })
  app.relaunch()
  app.quit()
}

/* ---------- what the page may ask for ---------- */
let server = OFFICIAL,
  hosting = null,
  busy = Promise.resolve(), // whoever presses twice waits for the first to be done
  passing = null, // the way to somebody else's mountain
  photo = null
const inTurn = (f) => (...a) => (busy = busy.then(() => f(...a), () => f(...a)))
function letGo() {
  hosting?.child.kill()
  passing?.close()
  hosting = passing = null
  server = OFFICIAL
}
async function host() {
  if (hosting) return hosting.info
  letGo()
  const child = utilityProcess.fork(join(HERE, 'host.js'), [join(GAME, 'server.js'), join(app.getPath('userData'), 'records.json')], { serviceName: 'Fresh Paint host' }),
    { port, why } = await new Promise((done) => {
      child.once('message', done)
      child.once('exit', () => done({ why: 'The mountain could not be opened' }))
    })
  if (why) {
    child.kill()
    return { server, addresses: [], why }
  }
  server = `ws://127.0.0.1:${port}`
  hosting = { child, info: { server, addresses: mine().map((a) => `http://${a}:${port}`), why: '' } }
  child.once('exit', () => hosting?.child === child && letGo()) // so that it can be opened again
  return hosting.info
}
async function visit(text) {
  if (!text) {
    letGo()
    return { server, why: '' }
  }
  const at = address(text)
  if (!at) return { server, why: 'An address looks like 192.168.1.5:8080' }
  try {
    const way = await relay(at)
    letGo()
    passing = way
    server = `ws://127.0.0.1:${way.port}`
    return { server, why: '' }
  } catch {
    return { server, why: 'Nobody has a mountain open at that address' }
  }
}
function answers() {
  const allowed = (e) => win && e.senderFrame && e.senderFrame === win.webContents.mainFrame && ours(e.senderFrame.url)
  const on = (name, f) =>
    ipcMain.handle(name, (e, ...a) => {
      if (!allowed(e)) throw new Error('Not from here')
      return f(...a)
    })
  ipcMain.on('begin', (e) => {
    e.returnValue = allowed(e) ? { saved: saved.all(), server, version: app.getVersion(), platform: process.platform } : { saved: {} }
  })
  ipcMain.on('save', (e, k, v) => allowed(e) && saved.set(k, v))
  on('photo', async (bytes) => (photo = await keep(join(app.getPath('pictures'), 'Fresh Paint'), bytes)))
  on('show', () => photo && shell.showItemInFolder(photo))
  on('fullscreen', (to) => {
    if (typeof to === 'boolean') win.setFullScreen(to)
    return typeof to === 'boolean' ? to : win.isFullScreen()
  })
  on('flags', (o) => {
    if (o) setFlags({ uncapped: o.uncapped, overlay: o.overlay })
    return { ...flags }
  })
  on('quit', () => app.quit())
  on('host', inTurn(host))
  on('unhost', inTurn(() => {
    letGo()
    return { server }
  }))
  on('join', inTurn(visit))
  on('deed', (id) => valve.deed(String(id)))
  on('presence', (text) => valve.presence(String(text)))
}
