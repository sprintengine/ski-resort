import { TRICK } from './flags.js'
import { area } from './areas.js'
const VERSION = 2 // told to the server, so that a later one can say that a game is too old
// The page's own server. The desktop game has none, and says itself where the others are.
export const server = () => globalThis.desktop?.server() ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`
// Playing together. Each player skis on their own computer and tells the others where they are.
// `on.refused` hears why the first try failed. After that first try, a lost connection is made again.
export function connect(me, on) {
  let ws,
    beat,
    met = false,
    closed = false,
    wait = 1000
  const open = () => {
    ws = new WebSocket(`${server()}/play?area=${area().id}&at=${on.at()}&v=${VERSION}`)
    const late = setTimeout(() => ws.close(), 10e3)
    ws.onopen = () => {
      ws.send(JSON.stringify({ hi: me }))
      beat = setInterval(() => ws.readyState === 1 && ws.send('ping'), 20e3)
    }
    ws.onmessage = (e) => {
      if (e.data === 'pong') return
      const m = JSON.parse(e.data)
      if ('clock' in m) {
        clearTimeout(late)
        met = true
        wait = 1000
        line.can = m.v || 1 // an older server does not say
      }
      for (const k in m) on[k]?.(m[k])
    }
    ws.onclose = (e) => {
      line.can = 0
      clearInterval(beat)
      clearTimeout(late)
      if (closed) return
      if (!met) return on.refused(e.code)
      on.lost()
      if (e.code === 4000) return on.idle() // a page that nobody is using must not come back by itself
      if (e.code === 1013) {
        on.full()
        wait = 15000 // a place may come free
      }
      setTimeout(open, wait)
      wait = Math.min(15000, wait * 2)
    }
  }
  const line = {
    can: 0, // what the server can do, which is 2 once it knows of events and records. See ABLE in group.js
    // Anything besides a report. A server that does not know it takes no notice.
    tell: (m) => ws.readyState === 1 && ws.send(JSON.stringify(m)),
    send: (s) => {
      if (ws.readyState === 1 && ws.bufferedAmount < 4000) ws.send(JSON.stringify({ s }))
    },
    close: () => {
      closed = true
      ws.close()
    },
  }
  open()
  return line
}
// Where a friend was a moment ago, blended between the two reports on either side of it. In a trick the eighth number is how far a flip
// has gone, and not how many strides.
export function between(reports, now) {
  const t = now - 160
  while (reports.length > 2 && reports[1].t <= t) reports.shift()
  const [a, b] = reports
  if (!b) return a.s
  const f = Math.max(0, Math.min(1.5, (t - a.t) / Math.max(1, b.t - a.t))),
    turn = Math.atan2(Math.sin(b.s[3] - a.s[3]), Math.cos(b.s[3] - a.s[3]))
  if (Math.hypot(b.s[0] - a.s[0], b.s[2] - a.s[2]) > 40) return b.s
  const other = (a.s[9] ^ b.s[9]) & TRICK
  return b.s.map((v, i) => (i === 9 || (i === 7 && other) ? v : i === 3 ? a.s[3] + turn * f : a.s[i] + (v - a.s[i]) * f))
}
