// Serves the game, and passes each skier's position on to the others.
import { createReadStream, promises as fs } from 'node:fs'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocketServer } from 'ws'
import { roomOf } from './public/areas.js'
import { beganAt, FULL, Group, KEEP, MOST, welcome } from './group.js'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public')
export const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

export function start({ port = 8080, host = '127.0.0.1', pulse = 10e3 } = {}) {
  const groups = new Map() // one for each place that somebody is in
  const http = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
      const file = normalize(join(ROOT, path === '/' ? 'index.html' : path))
      if (!file.startsWith(ROOT + sep) || !(await fs.stat(file)).isFile()) throw new Error('missing')
      res.writeHead(200, {
        'content-type': TYPES[extname(file)] || 'application/octet-stream',
        'cache-control': 'no-cache',
        'x-content-type-options': 'nosniff',
      })
      createReadStream(file).pipe(res)
    } catch {
      res.writeHead(404).end('Not found')
    }
  })
  const wss = new WebSocketServer({
    server: http,
    path: '/play',
    maxPayload: 1024,
    // Any page that somebody on this network has open could knock here, so they are kept out as in worker.js.
    verifyClient: ({ req, origin }, answer) => {
      if (!welcome(origin, req.headers.host)) return answer(false, 403, 'Not from here')
      roomOf(req.url) ? answer(true) : answer(false, 404, 'There is no such place')
    },
  })
  // Drops anyone who has silently gone, keeps quiet connections open, and forgets the time once nobody has been there for a while.
  const round = setInterval(() => {
    for (const c of wss.clients) {
      if (c.quiet) c.terminate()
      else {
        c.quiet = true
        c.ping()
      }
    }
    for (const [id, g] of groups) if (!g.players.size && Date.now() - g.emptied > KEEP) groups.delete(id)
  }, pulse)
  wss.on('connection', (ws, req) => {
    ws.on('error', () => {})
    ws.on('pong', () => {
      ws.quiet = false
    })
    const { id: place } = roomOf(req.url)
    if (!groups.has(place)) groups.set(place, new Group(beganAt(req.url)))
    const group = groups.get(place)
    if (group.players.size >= MOST) return ws.close(FULL, 'full')
    const id = group.add((s) => ws.readyState === 1 && ws.send(s))
    ws.on('message', (data) => (String(data) === 'ping' ? ws.send('pong') : group.hear(id, data)))
    ws.on('close', () => {
      group.drop(id)
      if (!group.players.size) group.emptied = Date.now()
    })
  })
  return new Promise((resolve, reject) => {
    // Most likely another program has the port. The sockets hear of it from `http`.
    wss.once('error', (e) => {
      clearInterval(round)
      reject(e)
    })
    http.listen(port, host, () =>
      resolve({
        port: http.address().port,
        close: () => {
          clearInterval(round)
          for (const c of wss.clients) c.terminate()
          wss.close()
          http.close()
        },
      }),
    )
  })
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Lets everybody on the same network in.
  const lan = process.argv.includes('--lan')
  const { port } = await start({ port: Number(process.env.PORT) || 8080, host: process.env.HOST || (lan ? '0.0.0.0' : '127.0.0.1') })
  const near = lan
    ? Object.values(networkInterfaces())
        .flat()
        .filter((a) => a.family === 'IPv4' && !a.internal && /^(10|172|192)\./.test(a.address))
    : []
  if (near.length) console.log(`Everybody on this network can ski at\n${near.map((a) => `  http://${a.address}:${port}`).join('\n')}`)
  else console.log(`Fresh Paint is open at http://localhost:${port}`)
}
