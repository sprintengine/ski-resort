// Serves the game, and passes each skier's position on to the others in the same group.
import { createReadStream, promises as fs } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocketServer } from 'ws'
import { asked, GONE, Group, KEEP, MOST } from './group.js'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public')
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mp3': 'audio/mpeg',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

export function start({ port = 8080, host = '127.0.0.1', pulse = 10e3 } = {}) {
  const rooms = new Map()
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
  const wss = new WebSocketServer({ server: http, path: '/play', maxPayload: 1024 })
  // Drops anyone who has silently gone, keeps quiet connections open, and forgets groups that have been empty for a while.
  const round = setInterval(() => {
    for (const c of wss.clients) {
      if (c.quiet) c.terminate()
      else {
        c.quiet = true
        c.ping()
      }
    }
    for (const [k, r] of rooms) if (!r.players.size && Date.now() - r.emptied > KEEP) rooms.delete(k)
  }, pulse)
  wss.on('connection', (ws, req) => {
    ws.on('error', () => {})
    ws.on('pong', () => {
      ws.quiet = false
    })
    const { code, only, began } = asked(req.url)
    if (!code) return ws.close(1008, 'That is not a group')
    if (only && !rooms.has(code)) return ws.close(GONE.missing, 'missing')
    if (!rooms.has(code) && rooms.size >= 2000) {
      // Makes space by forgetting the group that was made longest ago and has nobody in it.
      const old = [...rooms].find(([, r]) => !r.players.size)
      if (!old) return ws.close(GONE.full, 'full')
      rooms.delete(old[0])
    }
    if (!rooms.has(code)) rooms.set(code, new Group(began))
    const room = rooms.get(code)
    if (room.players.size >= MOST) return ws.close(GONE.full, 'full')
    const id = room.add((s) => ws.readyState === 1 && ws.send(s))
    ws.on('message', (data) => (String(data) === 'ping' ? ws.send('pong') : room.hear(id, data)))
    ws.on('close', () => {
      room.drop(id)
      if (!room.players.size) room.emptied = Date.now()
    })
  })
  return new Promise((resolve) =>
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
    ),
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { port } = await start({ port: Number(process.env.PORT) || 8080, host: process.env.HOST || '127.0.0.1' })
  console.log(`Fresh Paint is open at http://localhost:${port}`)
}
