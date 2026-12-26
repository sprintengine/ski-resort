// Skiing together on one network, without the internet.
import { connect, createServer } from 'node:net'
import { networkInterfaces } from 'node:os'

const PORT = 8080
// Homes mostly have the first, and virtual machines like the last.
const INSIDE = [/^192\.168\./, /^10\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^172\.(1[6-9]|2\d|3[01])\./]
const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?!$)|$)){4}$/
export const inside = (ip) => IPV4.test(ip) && INSIDE.some((r) => r.test(ip))

// Reads what somebody typed: 192.168.1.5, with or without http:// and a port. Only addresses inside a private network pass, so
// that the game cannot be used to reach anything else.
export function address(text) {
  const m = /^(?:(?:http|ws):\/\/)?([\d.]+)(?::(\d{1,5}))?\/?$/.exec(String(text).trim())
  if (!m || !inside(m[1])) return null
  const port = m[2] ? Number(m[2]) : PORT
  return port > 0 && port < 65536 ? { host: m[1], port } : null
}

// This computer's own addresses, the likeliest first.
export const mine = (all = networkInterfaces()) =>
  Object.values(all)
    .flat()
    .filter((a) => a.family === 'IPv4' && !a.internal && inside(a.address))
    .map((a) => a.address)
    .sort((a, b) => INSIDE.findIndex((r) => r.test(a)) - INSIDE.findIndex((r) => r.test(b)))

// A secure page may open a plain connection to its own computer and to no other. So the page talks to this, and this passes
// everything on to the computer that has the mountain. Fails when nobody answers there.
export async function relay({ host, port }, limit = 5000) {
  const reach = () => {
    const s = connect({ host, port })
    s.setNoDelay(true)
    return s
  }
  await new Promise((yes, no) => {
    const s = reach()
    s.setTimeout(limit, () => s.destroy(new Error('Nobody answered')))
    s.once('error', no)
    s.once('connect', () => {
      s.destroy()
      yes()
    })
  })
  const open = new Set()
  const server = createServer((near) => {
    near.setNoDelay(true)
    const far = reach(),
      end = () => {
        near.destroy()
        far.destroy()
        open.delete(end)
      }
    open.add(end)
    for (const s of [near, far]) s.on('error', end).on('close', end)
    near.pipe(far).pipe(near)
  })
  await new Promise((yes, no) => server.once('error', no).listen(0, '127.0.0.1', yes))
  return {
    port: server.address().port,
    close: () => {
      server.close()
      for (const end of open) end()
    },
  }
}
