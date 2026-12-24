// Playing together. Each player skis on their own computer and tells the others where they are.
export function connect(room, me, on) {
  let ws,
    closed = false,
    wait = 1000
  const open = () => {
    ws = new WebSocket(
      `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play?room=${encodeURIComponent(room)}`,
    )
    ws.onopen = () => {
      wait = 1000
      ws.send(JSON.stringify({ hi: me }))
    }
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data)
      for (const k in m) on[k]?.(m[k])
    }
    ws.onclose = (e) => {
      on.lost()
      if (e.code === 1013) {
        on.full()
        wait = 15000 // a place may come free
      }
      if (!closed) {
        setTimeout(open, wait)
        wait = Math.min(15000, wait * 2)
      }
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
