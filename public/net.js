// Playing together. Each player skis on their own computer and tells the others where they are.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // none that are easily taken for another
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => LETTERS[n % LETTERS.length]).join('')
export const tidy = (code) =>
  code
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24)

// `only` joins a group that exists already, and never starts one. `on.refused` hears why the first try failed.
// After that first try, a lost connection is made again.
export function connect(code, me, on, only = false) {
  let ws,
    beat,
    met = false,
    closed = false,
    wait = 1000
  const open = () => {
    ws = new WebSocket(
      `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play?room=${code}&at=${on.at()}${only && !met ? '&only=1' : ''}`,
    )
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
      }
      for (const k in m) on[k]?.(m[k])
    }
    ws.onclose = (e) => {
      clearInterval(beat)
      clearTimeout(late)
      if (closed) return
      if (!met) return on.refused(e.code)
      on.lost()
      if (e.code === 1013) {
        on.full()
        wait = 15000 // a place may come free
      }
      setTimeout(open, wait)
      wait = Math.min(15000, wait * 2)
    }
  }
  open()
  return {
    send: (s) => {
      if (ws.readyState === 1 && ws.bufferedAmount < 4000) ws.send(JSON.stringify({ s }))
    },
    close: () => {
      closed = true
      ws.close()
    },
  }
}
// Where a friend was a moment ago, blended between the two reports on either side of it.
export function between(reports, now) {
  const t = now - 160
  while (reports.length > 2 && reports[1].t <= t) reports.shift()
  const [a, b] = reports
  if (!b) return a.s
  const f = Math.max(0, Math.min(1.5, (t - a.t) / Math.max(1, b.t - a.t))),
    turn = Math.atan2(Math.sin(b.s[3] - a.s[3]), Math.cos(b.s[3] - a.s[3]))
  if (Math.hypot(b.s[0] - a.s[0], b.s[2] - a.s[2]) > 40) return b.s
  return b.s.map((v, i) => (i === 9 ? v : i === 3 ? a.s[3] + turn * f : a.s[i] + (v - a.s[i]) * f))
}
