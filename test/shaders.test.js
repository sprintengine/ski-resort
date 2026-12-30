// A graphics card may let a shader look at no more than sixteen pictures, and does not run one that wants more: the snow was black once.
// The browser that the tests have allows more, so this counts them for every shader of a real valley, of Everest, whose rock is a picture more, of Zermatt, which has the finer map of the Matterhorn, of the home mountain and of the test slope.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import WebSocket from 'ws'
import { TITLE } from '../public/text.js'

const MOST = 16,
  chrome = [process.env.CHROME, '/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(
    (p) => p && existsSync(p),
  ),
  wait = (ms) => new Promise((done) => setTimeout(done, ms))

// This runs in the page. It gives the most pictures that any shader looks at, and which ones they are.
async function count(anywhere) {
  const find = (s) => document.querySelector(s),
    wait = (ms) => new Promise((done) => setTimeout(done, ms))
  while (!find('#start form button:not(:disabled)')) await wait(100)
  find('#start form button:not(:disabled)').click()
  await wait(300)
  ;[...document.querySelectorAll('#start .how button')].find((b) => b.textContent.includes(anywhere))?.click()
  while (!window.G || find('#start')) await wait(100)
  const { gl } = G,
    c = gl.getContext(),
    kinds = [c.SAMPLER_2D, c.SAMPLER_3D, c.SAMPLER_2D_SHADOW, c.SAMPLER_2D_ARRAY, c.SAMPLER_CUBE],
    render = gl.render
  gl.setAnimationLoop(null)
  // What cannot be seen from where you stand has shaders as well.
  gl.render = function (scene, cam) {
    gl.compile(scene, cam)
    return render.call(this, scene, cam)
  }
  G.run(1)
  gl.setAnimationLoop(null)
  const part = (kind, source) => {
      const s = c.createShader(kind)
      c.shaderSource(s, source)
      c.compileShader(s)
      if (!c.getShaderParameter(s, c.COMPILE_STATUS)) throw new Error('A shader cannot be counted: ' + c.getShaderInfoLog(s))
      return s
    },
    looks = (vertex, fragment) => {
      const p = c.createProgram()
      c.attachShader(p, part(c.VERTEX_SHADER, vertex))
      c.attachShader(p, part(c.FRAGMENT_SHADER, fragment))
      c.linkProgram(p)
      if (!c.getProgramParameter(p, c.LINK_STATUS)) throw new Error('A shader cannot be counted: ' + c.getProgramInfoLog(p))
      const all = Array.from({ length: c.getProgramParameter(p, c.ACTIVE_UNIFORMS) }, (_, i) => c.getActiveUniform(p, i))
      return all.filter((u) => kinds.includes(u.type)).map((u) => u.name)
    },
    // Each half is linked with an empty one. What the other half would hand over is only a number then.
    all = gl.info.programs.flatMap((p) => [
      looks(c.getShaderSource(p.vertexShader), '#version 300 es\nvoid main(){}'),
      looks('#version 300 es\nvoid main(){gl_Position=vec4(0.);}', c.getShaderSource(p.fragmentShader).replace('#define varying in', '#define varying\n#define flat')),
    ])
  // Both halves have to agree on what they share, or the whole of it is not drawn.
  const broken = gl.info.programs.filter((p) => !c.getProgramParameter(p.program, c.LINK_STATUS)).map((p) => c.getProgramInfoLog(p.program))
  return { broken, shaders: all.length, worst: all.sort((a, b) => b.length - a.length)[0] }
}

test('no shader looks at more pictures than every graphics card allows', { skip: !chrome && 'there is no Chrome here', timeout: 900000 }, async (t) => {
  const port = 20000 + Math.floor(Math.random() * 20000),
    home = mkdtempSync(join(tmpdir(), 'shaders-')),
    server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: port }, stdio: 'ignore' }),
    browser = spawn(
      chrome,
      [
        ...['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
        ...[`--remote-debugging-port=${port + 1}`, `--user-data-dir=${home}`, '--window-size=400,240', 'about:blank'],
      ],
      { stdio: 'ignore' },
    )
  t.after(async () => {
    server.kill()
    const gone = new Promise((done) => browser.once('exit', done))
    browser.kill()
    await gone
    // The helpers of Chrome go a little later than Chrome itself, and may still write there. What is left over is no reason to fail.
    try {
      rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
    } catch (e) {
      t.diagnostic(`${home} is still there: ${e.message}`)
    }
  })
  let page
  for (let i = 0; !page && i < 300; i++) {
    await wait(100)
    page = await fetch(`http://127.0.0.1:${port + 1}/json`)
      .then((r) => r.json())
      .then((l) => l.find((p) => p.type === 'page'))
      .catch(() => null)
  }
  assert.ok(page, 'Chrome has started')
  const socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((done, fail) => socket.once('open', done).once('error', fail))
  const answers = new Map()
  let id = 0
  socket.on('message', (m) => {
    const { id, result } = JSON.parse(m)
    answers.get(id)?.(result)
  })
  const ask = (method, params) =>
    new Promise((done) => {
      answers.set(++id, done)
      socket.send(JSON.stringify({ id, method, params }))
    })
  // The test slope is one of them, because nobody would notice for a while that it no longer opens.
  for (const area of ['stanton', 'everest', 'zermatt', 'home', 'test']) {
    await ask('Page.navigate', { url: `http://localhost:${port}/?area=${area}&quality=ultra` })
    await wait(1000)
    const { result, exceptionDetails } = await ask('Runtime.evaluate', { expression: `(${count})(${JSON.stringify(TITLE.anywhere)})`, awaitPromise: true, returnByValue: true })
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description)
    const { broken, shaders, worst } = result.value
    t.diagnostic(`${area}: ${shaders} shaders, and the most pictures are ${worst.length}`)
    assert.deepEqual(broken, [], `${area}: every shader fits together`)
    assert.ok(shaders > 50, `${area} has been drawn`)
    assert.ok(worst.length <= MOST, `${area}: one shader looks at ${worst.length} pictures: ${worst}`)
  }
  socket.close()
})
