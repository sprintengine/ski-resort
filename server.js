// Serves the game, and passes each skier's position on to the others in the same group.
import { createReadStream, promises as fs } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocketServer } from 'ws'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public')
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mp3': 'audio/mpeg',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}
const MOST = 16 // players in one group
const FIELDS = 10 // numbers in one report of where a skier is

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
  let next = 1
  // Drops anyone who has silently gone, keeps quiet connections open, and forgets groups that have been empty for a while.
  const round = setInterval(() => {
    for (const c of wss.clients) {
      if (c.quiet) c.terminate()
      else {
        c.quiet = true
        c.ping()
      }
    }
    for (const [k, r] of rooms) if (!r.players.size && Date.now() - r.emptied > 10 * 60e3) rooms.delete(k)
  }, pulse)
  wss.on('connection', (ws, req) => {
    ws.on('error', () => {})
    ws.on('pong', () => {
      ws.quiet = false
    })
    const name = (new URL(req.url, 'http://x').searchParams.get('room') || '').slice(0, 24)
    if (!/^[a-z0-9-]+$/i.test(name)) return ws.close(1008, 'That is not a group')
    if (!rooms.has(name) && rooms.size >= 2000) {
      // Makes space by forgetting the group that was made longest ago and has nobody in it.
      const old = [...rooms].find(([, r]) => !r.players.size)
      if (!old) return ws.close(1013, 'Too many groups')
      rooms.delete(old[0])
    }
    if (!rooms.has(name)) rooms.set(name, { began: Date.now(), players: new Map() })
    const room = rooms.get(name)
    if (room.players.size >= MOST) return ws.close(1013, 'This group is full')
    const me = { id: next++, ws, hi: null, budget: 40 }
    room.players.set(me.id, me)
    const tell = (m) => {
      const s = JSON.stringify(m)
      for (const p of room.players.values()) if (p !== me && p.hi && p.ws.readyState === 1) p.ws.send(s)
    }
    const refill = setInterval(() => {
      me.budget = 40
    }, 1000)
    ws.on('message', (data) => {
      if (me.budget-- <= 0) return
      let m
      try {
        m = JSON.parse(data)
      } catch {
        return
      }
      if (!m || typeof m !== 'object') return
      if (m.hi && !me.hi) {
        me.hi = {
          id: me.id,
          name: typeof m.hi.name === 'string' && m.hi.name.trim() ? m.hi.name.slice(0, 16) : 'Skier',
          outfit: Number.isInteger(m.hi.outfit) ? Math.abs(m.hi.outfit) % 8 : 0,
        }
        ws.send(
          JSON.stringify({
            clock: (Date.now() - room.began) / 1000,
            all: [...room.players.values()].filter((p) => p.hi && p !== me).map((p) => p.hi),
          }),
        )
        tell({ join: me.hi })
      } else if (me.hi && Array.isArray(m.s) && m.s.length === FIELDS && m.s.every(Number.isFinite)) tell({ move: [me.id, m.s] })
    })
    ws.on('close', () => {
      clearInterval(refill)
      room.players.delete(me.id)
      tell({ leave: me.id })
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
