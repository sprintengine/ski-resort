// The rules of a place that everyone there shares. The Node server and the Cloudflare one both keep to these.
import { Book, categories } from './public/book.js'
import { OPEN, OPENBALL } from './public/flags.js'
import { clean } from './names.js'
import { nameOf } from './public/tricks.js'
import { tidy, Witness } from './witness.js'
export const MOST = 16 // players at once
export const KEEP = 10 * 60e3 // how long the time of day is remembered when nobody is there
export const FULL = 1013 // what a player is told when there is no room
export const IDLE = 20 * 60e3 // how long a player may stand still before they are let go
const STIR = 10 // metres. A skier left alone on a slope can creep a little, and that is not skiing.
export const LEFT = 4000 // what a player is told when that happens
const FIELDS = 10 // numbers in one report of where a skier is
const RATE = 40 // messages that one player may send in a second
const RARE = 6 // and how many of those may be more than a report
const ASKS = 3 // seconds from one look at the book of records to the next
const CLAIMS = 1 // seconds from one record to the next of the same kind, because each one is written down, and may be told to everybody
// What this server can do besides passing on reports. A game that does not find the number in the first answer is on an older server
// and keeps its records to itself.
export const ABLE = 4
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

// Whoever looks after a server can take a name out of the book, with a secret that only they know. Without a secret nobody can.
// The answer is the name, or nothing.
export function broom(url, header, secret) {
  if (!secret || header !== `Bearer ${secret}`) return ''
  return new URL(url, 'http://x').searchParams.get('name') || ''
}

// Everyone who chose the same place skis together there. The first to arrive brings the time on their own clock, in seconds, with them.
export function beganAt(url) {
  const at = Number(new URL(url, 'http://x').searchParams.get('at'))
  return Date.now() - (at > 0 && at < 1e6 ? at * 1000 : 0)
}

// What one player may tell the others about, besides where they are. Each of these says whether it can be true, and `t` is the time in
// seconds. What passes goes to everybody as { e: [who says so, what, ..] }, and anything else is dropped without a word.
//   hit, who, dx, dz, close        I ran into somebody, which gave them that much speed. `close` is how fast we came together
//   throw, kind, who, x, y, z, vx, vy, vz    a snowball, at nobody (0), at a player (1) or at one of the other skiers (2)
//   ball, who, dx, dz              my snowball hit somebody
//   down, number, at, dx, dz, version       I knocked over one of the other skiers, at a time on the clock that we share
//   race, number, start, state, value       I am in the race from the top to the bottom that begins then (0), I came down after so many
//                                  milliseconds (2), or I am no longer in it (3)
//   pack, number, when, places     where the racers of that race are in my game, which leads, so many seconds after it began
const SOON = 1.5, // seconds. Whoever has not been heard from for longer is not really there
  whole = (v, most) => Number.isInteger(v) && v >= 0 && v <= most,
  small = (most, ...all) => all.every((v) => Number.isFinite(v) && Math.abs(v) < most),
  apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  // Whether something last happened long enough ago, and if so, that it has happened again.
  again = (map, key, t, wait) => {
    if (t - (map.get(key) ?? -1e9) < wait) return false
    if (map.size > 64) for (const [k, at] of map) if (t - at > 30) map.delete(k)
    map.set(key, t)
    return true
  }
const EVENTS = {
  hit(me, [who, dx, dz, close], group, t) {
    const them = group.near(who, t)
    if (!them || them === me || !small(40, dx, dz) || !small(60.01, close) || close < 5) return false
    if (!(them.last.flags & OPEN) || apart(me.last, them.last) > 15) return false
    // Nobody is knocked over again and again, least of all by the same person.
    if (t - (them.struck.get(me.id) ?? -1e9) < 30 || !again(them.struck, 'any', t, 4)) return false
    return again(them.struck, me.id, t, 30)
  },
  throw(me, [kind, who, x, y, z, ...v], group, t) {
    if (!whole(kind, 2) || !whole(who, 1e6) || !small(1e5, x, y, z) || v.length !== 3 || !small(80, ...v)) return false
    if (Math.hypot(...v) > 80 || Math.hypot(x - me.last.x, z - me.last.z) > 6 || (kind === 1 && !group.near(who, t))) return false
    if (!again(me.did, 'throw', t, 2.4)) return false
    me.threw = [...me.threw.slice(-1), { t, who: kind === 1 ? who : 0 }]
    return true
  },
  ball(me, [who, dx, dz], group, t) {
    const them = group.near(who, t),
      ball = me.threw.find((b) => b.who === who && t - b.t > 0.1 && t - b.t < 3.5)
    if (!them || !ball || !small(40, dx, dz) || !(them.last.flags & OPENBALL) || apart(me.last, them.last) > 60) return false
    ball.who = 0 // it only hits once
    return true
  },
  down(me, [bot, at, dx, dz, version], group, t) {
    if (!whole(bot, 4095) || !whole(version, 1e6) || !small(40, dx, dz)) return false
    if (!Number.isFinite(at) || Math.abs(at - (t - group.began / 1000)) > 3 || t - (group.fell.get(bot) ?? -1e9) < 5) return false
    return again(me.did, 'down', t, 1) && again(group.fell, bot, t, 5)
  },
  // Its number is the second in which it was opened, and it begins a moment later. A race takes a few minutes at most.
  race(me, [number, start, state, value], group, t) {
    const now = t - group.began / 1000
    if (!whole(number, 1e9) || !Number.isFinite(start) || start < number - 5 || start > number + 90 || Math.abs(now - number) > 1800) return false
    if (![0, 2, 3].includes(state) || !whole(value, 1.8e6)) return false
    return again(me.did, `race ${state}`, t, 0.4)
  },
  pack(me, [number, when, places], group, t) {
    if (!whole(number, 1e9) || !small(1800, when) || typeof places !== 'string' || !/^[\w-]{3,240}$/.test(places)) return false
    return again(me.did, 'pack', t, 0.7)
  },
}
const LENGTHS = { race: 5, pack: 4, hit: 5, throw: 9, ball: 4, down: 6 } // with the name in front

const SECRET = /^[\w-]{16,64}$/
// Turns the secret that a game sends into what stands in the book, so that the book does not have the secret either.
async function keyOf(who) {
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(who))
  return [...new Uint8Array(sum).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export class Group {
  players = new Map()
  fell = new Map() // which of the other skiers were knocked over, and when
  // `book` has the records of the place, and its answers may take a while. `later` keeps the server awake until something is done.
  constructor(began, { area = 'home', book = new Book(), later = () => {} } = {}) {
    Object.assign(this, { began, area, book, later, kinds: new Set(categories(area).map((o) => o.c)) })
  }
  // `hi`, `moved` and `who` are given when a player who was already here is being remembered.
  add(send, id = Math.max(0, ...this.players.keys()) + 1, hi = null, moved = Date.now(), who = null) {
    this.players.set(id, {
      ...{ id, send, hi, who, second: 0, sent: 0, rare: 0, at: null, moved },
      ...{ last: null, threw: [], struck: new Map(), did: new Map(), seen: new Witness(this.area) },
    })
    return id
  }
  // A player who has just been heard from.
  near(id, t) {
    const p = this.players.get(id)
    return p?.hi && p.last && t - p.last.t < SOON ? p : null
  }
  tell(me, m) {
    const s = JSON.stringify(m)
    for (const p of this.players.values()) if (p !== me && p.hi) p.send(s)
  }
  // Returns the player's name and outfit when they have just said hello.
  hear(id, text, now = Date.now()) {
    const me = this.players.get(id),
      second = Math.floor(now / 1000)
    if (!me) return
    if (me.second !== second) Object.assign(me, { second, sent: 0, rare: 0 })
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
        name: clean(m.hi.name),
        outfit: Number.isInteger(m.hi.outfit) ? Math.abs(m.hi.outfit) % 8 : 0,
      }
      // It only tells the same person from another one in the book of records, and nobody else is ever told.
      this.known(me, m.hi.who)
      const all = [...this.players.values()].filter((p) => p.hi && p !== me).map((p) => p.hi)
      me.send(JSON.stringify({ clock: (now - this.began) / 1000, all, v: ABLE }))
      this.tell(me, { join: me.hi })
      return me.hi
    }
    if (!me.hi) return
    if (Array.isArray(m.s) && m.s.length === FIELDS && m.s.every(Number.isFinite)) {
      const [x, , z] = m.s
      if (!me.at)
        me.at = [x, z] // where they are when they are first heard is not a move
      else if (Math.hypot(x - me.at[0], z - me.at[1]) > STIR) Object.assign(me, { at: [x, z], moved: now })
      me.last = { t: now / 1000, x, z, flags: m.s[9] }
      me.seen.hear(now / 1000, m.s)
      return void this.tell(me, { move: [id, m.s] })
    }
    if (!(m.e || m.rec || m.board || m.forget) || ++me.rare > RARE) return
    if (m.e) this.event(me, m.e, now / 1000)
    else this.later(this.records(me, m, now).catch((e) => console.error('The book of records:', e.message)))
  }
  known(me, who) {
    if (!me.who && typeof who === 'string' && SECRET.test(who)) me.who = who
  }
  event(me, e, t) {
    if (!Array.isArray(e) || typeof e[0] !== 'string' || !Object.hasOwn(LENGTHS, e[0]) || e.length !== LENGTHS[e[0]] || !this.near(me.id, t)) return
    if (EVENTS[e[0]](me, e.slice(1), this, t)) this.tell(me, { e: [me.id, ...e] })
  }
  async records(me, { rec, board, forget, who }, now) {
    // Somebody may only want to be on the board, or off it, long after they said hello.
    this.known(me, who)
    const say = (m) => this.players.get(me.id) === me && me.send(JSON.stringify(m)),
      key = me.who && (await (me.key ??= keyOf(me.who)))
    if (rec) {
      const { c, v, ver, more } = rec
      if (typeof c !== 'string' || !this.kinds.has(c) || !again(me.did, c, now / 1000, CLAIMS)) return
      const no = key ? me.seen.doubt(now / 1000, c, v, ver, more) : 'who'
      if (no) return say({ rec: { c, no } })
      const value = Math.round(v * 1000) / 1000,
        { day, all, news } = await this.book.offer(c, key, me.hi.name, value, now, c === 'trick' ? nameOf(tidy(more)) : undefined),
        told = { c, name: me.hi.name, v: value, day, all }
      say({ rec: { ...told, mine: 1 } })
      if (news) this.tell(me, { rec: told })
    } else if (board) {
      if (!again(me.did, 'board', now / 1000, ASKS)) return
      say({ board: await this.book.board(now, key) })
    } else if (key) {
      await this.book.forget(key)
      say({ forget: 1 })
    }
  }
  drop(id) {
    const me = this.players.get(id)
    if (!this.players.delete(id) || !me.hi) return
    this.tell(me, { leave: id })
    // The number goes to somebody else, who has done nothing yet.
    for (const p of this.players.values()) {
      p.struck.delete(id)
      for (const b of p.threw) if (b.who === id) b.who = 0
    }
  }
}
