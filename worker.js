// The game on Cloudflare. The files are served by themselves, and one small server, which
// sleeps when nobody needs it, joins up the people who ski together.
import { DurableObject } from 'cloudflare:workers'
import { roomOf } from './public/areas.js'
import { beganAt, FULL, Group, IDLE, KEEP, LEFT, MOST } from './group.js'

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/play') return env.ASSETS.fetch(req)
    if (req.headers.get('upgrade') !== 'websocket') return new Response('This is for the game', { status: 426 })
    // Other people's pages may not use this one's allowance.
    const from = req.headers.get('origin')
    if (from && new URL(from).host !== new URL(req.url).host) return new Response('Not from here', { status: 403 })
    const room = roomOf(req.url)
    if (!room) return new Response('There is no such place', { status: 404 })
    return env.ROOMS.get(env.ROOMS.idFromName(ROOM(room.id))).fetch(req)
  },
}
// The first place keeps the name that its room had when it was the only one, so that nobody there is cut off.
const ROOM = (id) => (id === 'home' ? 'MOUNTAIN' : id)
const CHECK = 60e3 // how often to look for players who have silently gone
const SILENT = 150e3 // a page in the background may only speak once a minute

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    // The browser says "ping" now and then. Cloudflare answers for us, without waking the group.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
    ctx.blockConcurrencyWhile(async () => {
      const began = await ctx.storage.get('began')
      if (began === undefined) return
      // The group may have been put to sleep with its players still connected.
      this.group = new Group(began)
      for (const ws of ctx.getWebSockets()) {
        const a = ws.deserializeAttachment()
        if (a && !a.gone) this.group.add(this.sender(ws), a.id, a.hi, a.moved ?? a.since)
      }
    })
  }
  sender(ws) {
    return (s) => {
      try {
        ws.send(s)
      } catch {} // it is closing
    }
  }
  async fetch(req) {
    const [theirs, ours] = Object.values(new WebSocketPair()),
      answer = new Response(null, { status: 101, webSocket: theirs })
    if (this.group?.players.size >= MOST) {
      ours.accept()
      ours.close(FULL, 'full')
      return answer
    }
    if (!this.group) {
      this.group = new Group(beganAt(req.url))
      await this.ctx.storage.put('began', this.group.began)
    }
    this.ctx.acceptWebSocket(ours)
    const id = this.group.add(this.sender(ours))
    ours.serializeAttachment({ id, hi: null, since: Date.now() })
    if (this.group.players.size === 1) await this.ctx.storage.setAlarm(Date.now() + CHECK)
    return answer
  }
  webSocketMessage(ws, data) {
    const a = ws.deserializeAttachment()
    if (typeof data !== 'string' || data.length > 1024 || a.gone) return
    const hi = this.group?.hear(a.id, data)
    if (hi) ws.serializeAttachment({ ...a, hi })
  }
  async webSocketClose(ws) {
    await this.gone(ws)
  }
  async webSocketError(ws) {
    await this.gone(ws)
  }
  async gone(ws, why = 1000) {
    const a = ws.deserializeAttachment()
    // A computer that was asleep finishes closing long after it was dropped, when its number may be someone else's.
    if (!a || a.gone) return
    ws.serializeAttachment({ ...a, gone: true })
    try {
      ws.close(why)
    } catch {} // it has closed already
    if (!this.group) return
    this.group.drop(a.id)
    if (!this.group.players.size) await this.ctx.storage.setAlarm(Date.now() + KEEP)
  }
  async alarm() {
    if (!this.group) return
    if (!this.group.players.size) {
      this.group = undefined
      return this.ctx.storage.deleteAll()
    }
    await this.ctx.storage.setAlarm(Date.now() + CHECK)
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment(),
        heard = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? a?.since ?? 0,
        moved = this.group.players.get(a?.id)?.moved
      if (Date.now() - heard > SILENT) await this.gone(ws)
      else if (!a.gone && Date.now() - moved > IDLE) await this.gone(ws, LEFT)
      // The group forgets this when it goes to sleep, so the connection remembers it.
      else if (!a.gone && moved !== a.moved) ws.serializeAttachment({ ...a, moved })
    }
  }
}
