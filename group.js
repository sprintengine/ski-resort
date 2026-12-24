// The rules of a group of friends. The Node server and the Cloudflare one both keep to these.
export const MOST = 16 // players in one group
export const KEEP = 10 * 60e3 // how long an empty group is remembered
export const GONE = { full: 1013, missing: 4004 } // why a player was turned away
const FIELDS = 10 // numbers in one report of where a skier is
const RATE = 40 // messages that one player may send in a second

// What a player asks for: a group's code, whether it has to exist already, and the time on their own clock, in
// seconds, which a new group takes over.
export function asked(url) {
  const q = new URL(url, 'http://x').searchParams,
    code = (q.get('room') || '').slice(0, 24).toUpperCase(),
    at = Number(q.get('at'))
  return {
    code: /^[A-Z0-9-]+$/.test(code) ? code : '',
    only: q.get('only') === '1',
    began: Date.now() - (at > 0 && at < 1e6 ? at * 1000 : 0),
  }
}
export class Group {
  players = new Map()
  constructor(began) {
    this.began = began
  }
  // `hi` is given when a player who was already here is being remembered.
  add(send, id = Math.max(0, ...this.players.keys()) + 1, hi = null) {
    this.players.set(id, { id, send, hi, second: 0, sent: 0 })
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
    if (me.hi && Array.isArray(m.s) && m.s.length === FIELDS && m.s.every(Number.isFinite)) this.tell(me, { move: [id, m.s] })
  }
  drop(id) {
    const me = this.players.get(id)
    if (this.players.delete(id) && me.hi) this.tell(me, { leave: id })
  }
}
