// The rules of a place that everyone there shares. The Node server and the Cloudflare one both keep to these.
export const MOST = 16 // players at once
export const KEEP = 10 * 60e3 // how long the time of day is remembered when nobody is there
export const FULL = 1013 // what a player is told when there is no room
export const IDLE = 20 * 60e3 // how long a player may stand still before they are let go
const STIR = 10 // metres. A skier left alone on a slope can creep a little, and that is not skiing.
export const LEFT = 4000 // what a player is told when that happens
const FIELDS = 10 // numbers in one report of where a skier is
const RATE = 40 // messages that one player may send in a second
export const OURS = ['freshpaint://game'] // the desktop game, whose pages do not come from this server

// Other people's pages may not use this server's allowance. A program that is not a browser names no origin, and no web page can
// say that it is one of OURS.
export function welcome(origin, host) {
  if (!origin || OURS.includes(origin)) return true
  try {
    return new URL(origin).host === host
  } catch {
    return false // a page without a place of its own calls itself "null"
  }
}

// Everyone who chose the same place skis together there. The first to arrive brings the time on their own clock, in seconds, with them.
export function beganAt(url) {
  const at = Number(new URL(url, 'http://x').searchParams.get('at'))
  return Date.now() - (at > 0 && at < 1e6 ? at * 1000 : 0)
}
export class Group {
  players = new Map()
  constructor(began) {
    this.began = began
  }
  // `hi` and `moved` are given when a player who was already here is being remembered.
  add(send, id = Math.max(0, ...this.players.keys()) + 1, hi = null, moved = Date.now()) {
    this.players.set(id, { id, send, hi, second: 0, sent: 0, at: null, moved })
    return id
  }
  tell(me, m) {
    const s = JSON.stringify(m)
    for (const p of this.players.values()) if (p !== me && p.hi) p.send(s)
  }
  // Returns the player's name and outfit when they have just said hello.
  hear(id, text) {
    const me = this.players.get(id),
      second = Math.floor(Date.now() / 1000)
    if (!me) return
    if (me.second !== second) Object.assign(me, { second, sent: 0 })
    if (++me.sent > RATE) return
    let m
    try {
      m = JSON.parse(text)
    } catch {
      return
    }
    if (!m || typeof m !== 'object') return
    if (m.hi && !me.hi) {
      me.hi = {
        id,
        name: typeof m.hi.name === 'string' && m.hi.name.trim() ? m.hi.name.slice(0, 16) : 'Skier',
        outfit: Number.isInteger(m.hi.outfit) ? Math.abs(m.hi.outfit) % 8 : 0,
      }
      const all = [...this.players.values()].filter((p) => p.hi && p !== me).map((p) => p.hi)
      me.send(JSON.stringify({ clock: (Date.now() - this.began) / 1000, all }))
      this.tell(me, { join: me.hi })
      return me.hi
    }
    if (me.hi && Array.isArray(m.s) && m.s.length === FIELDS && m.s.every(Number.isFinite)) {
      const [x, , z] = m.s
      if (!me.at)
        me.at = [x, z] // where they are when they are first heard is not a move
      else if (Math.hypot(x - me.at[0], z - me.at[1]) > STIR) Object.assign(me, { at: [x, z], moved: Date.now() })
      this.tell(me, { move: [id, m.s] })
    }
  }
  drop(id) {
    const me = this.players.get(id)
    if (this.players.delete(id) && me.hi) this.tell(me, { leave: id })
  }
}
