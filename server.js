// Serves the game, and passes each skier's position on to the others.
import { createReadStream, promises as fs, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, join, normalize, sep } from 'node:path'
import { pipeline } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { WebSocketServer } from 'ws'
import { AREAS, roomOf } from './public/areas.js'
import './courses.js'
import { Book } from './public/book.js'
import { beganAt, broom, FULL, Group, KEEP, MOST, welcome } from './group.js'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public')
export const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

// What Cloudflare says with every file, such as what the page may load, is said here too. So whatever that would break is seen here first.
// Each rule is a path, which may end in a star, and what is said with the files that it is about.
const RULES = []
for (const line of readFileSync(join(ROOT, '_headers'), 'utf8').split('\n')) {
  const [, path] = /^(\/\S*)/.exec(line) || [],
    [, k, v] = /^\s+([\w-]+):\s*(.*?)\s*$/.exec(line) || []
  if (path) RULES.push({ fits: (p) => (path.endsWith('*') ? p.startsWith(path.slice(0, -1)) : p === path), says: {} })
  else if (k) RULES.at(-1).says[k.toLowerCase()] = v
}
const headersOf = (path) => Object.assign({}, ...RULES.filter((r) => r.fits(path)).map((r) => r.says))

// The books of records of every place, in one file. Without a path they are only kept until the server stops.
async function library(path) {
  let kept = {}
  try {
    if (path) kept = JSON.parse(await fs.readFile(path, 'utf8'))
    if (!kept || typeof kept !== 'object') throw new Error('not a book of records')
  } catch (e) {
    kept = {}
    // Something is wrong with the file. It is put aside, and never written over.
    if (e.code !== 'ENOENT') {
      console.error(`Could not read ${path}:`, e.message)
      await fs.rename(path, `${path}.bad`).catch(() => {})
    }
  }
  const books = Object.fromEntries(AREAS.map(({ id }) => [id, new Book(kept[id])]))
  let late = null,
    busy = Promise.resolve()
  const write = () => {
    clearTimeout(late)
    late = null
    const text = JSON.stringify(Object.fromEntries(Object.entries(books).map(([id, b]) => [id, b.dump()])))
    // One after another, and beside the old file first, because the power may go at any moment.
    busy = busy
      .then(() => fs.writeFile(`${path}.tmp`, text))
      .then(() => fs.rename(`${path}.tmp`, path))
      .catch((e) => console.error('Could not keep the records:', e.message))
    return busy
  }
  const changed = (n) => {
    if (n && path) late ??= setTimeout(write, WAIT)
    return n
  }
  return {
    of: (id) => ({
      offer: (...what) => changed(books[id].offer(...what)),
      board: (...what) => books[id].board(...what),
      forget: (key) => changed(books[id].forget(key)),
      remove: (name) => changed(books[id].remove(name)),
    }),
    close: () => (late ? write() : busy),
  }
}
const WAIT = 2000 // milliseconds after a new record until it is written down, together with any others

// `book` is the path of the file for the records, and `admin` the secret for taking a name out of them.
export async function start({ port = 8080, host = '127.0.0.1', pulse = 10e3, book, admin } = {}) {
  const books = await library(book)
  const groups = new Map() // one for each place that somebody is in
  const http = createServer(async (req, res) => {
    try {
      if (req.method === 'DELETE') {
        const name = broom(req.url, req.headers.authorization, admin),
          room = roomOf(req.url)
        if (!name || !room || !req.url.startsWith('/play')) throw new Error('missing')
        return res.end(`${books.of(room.id).remove(name)} taken out`)
      }
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
      const file = normalize(join(ROOT, path === '/' ? 'index.html' : path))
      const about = file.startsWith(ROOT + sep) && (await fs.stat(file))
      if (!about || !about.isFile()) throw new Error('missing')
      // Whoever has the file already, and asks whether it is still the same, is only told so.
      const etag = `"${about.size.toString(36)}-${Math.round(about.mtimeMs).toString(36)}"`,
        same = req.headers['if-none-match'] === etag
      res.writeHead(same ? 304 : 200, {
        'content-type': TYPES[extname(file)] || 'application/octet-stream',
        ...{ 'cache-control': 'no-cache', etag },
        ...headersOf(path),
      })
      if (same) return res.end()
      // It closes the file when somebody goes away halfway, and one that cannot be opened does not end the server for everybody else.
      pipeline(createReadStream(file), res, () => {})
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
    if (!groups.has(place)) groups.set(place, new Group(beganAt(req.url), { area: place, book: books.of(place) }))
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
        // The answer waits until the records are on the disk.
        close: () => {
          clearInterval(round)
          for (const c of wss.clients) c.terminate()
          wss.close()
          http.close()
          return books.close()
        },
      }),
    )
  })
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Lets everybody on the same network in.
  const lan = process.argv.includes('--lan')
  const { port, close } = await start({
    port: Number(process.env.PORT) || 8080,
    host: process.env.HOST || (lan ? '0.0.0.0' : '127.0.0.1'),
    book: process.env.RECORDS || fileURLToPath(new URL('records.json', import.meta.url)),
    admin: process.env.ADMIN,
  })
  for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => close().finally(() => process.exit()))
  const near = lan
    ? Object.values(networkInterfaces())
        .flat()
        .filter((a) => a.family === 'IPv4' && !a.internal && /^(10|172|192)\./.test(a.address))
    : []
  if (near.length) console.log(`Everybody on this network can ski at\n${near.map((a) => `  http://${a.address}:${port}`).join('\n')}`)
  else console.log(`Fresh Paint is open at http://localhost:${port}\nThe test slope is at http://localhost:${port}/?area=test`)
}
