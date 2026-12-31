// Running into people: into the others on the runs, and into friends when the server can tell them. contact.js works out how hard it was.
// Whoever saw it first says so, and the other one falls as well, unless they are at peace or do not want any of this.
import { AGAIN, fell, knock, stands, VERSION } from './crowd.js'
import { FALLEN, OPEN, pageOf, QUEUE, RIDING, ELSEWHERE } from './flags.js'
import { atMost, FALL, judge, meet, peace, queued, RACE, SOON, TALL } from './contact.js'
import { settings } from './settings.js'
import { CLASH, fill } from './text.js'

const ALIKE = 2, // the version of the server that passes such things on, see ABLE in group.js
  LATE = 0.2, // seconds. A friend is drawn a little behind where they really are, so they are carried on by this much
  CALM = 40, // metres round a lift, a station and a start in which nobody is knocked over
  ROUND = (v) => Math.round(v * 100) / 100
settings
  .add({
    id: 'game.crash',
    tab: 'Game',
    type: 'choice',
    options: ['all', 'folk', 'off'],
    default: 'all',
  })
  .add({ id: 'game.snowballs', tab: 'Game', type: 'switch', default: true })

// `game` is what main.js lets this do:
//   me, friends, nearby     you, the players by their number, and those of the crowd who are close
//   always(x, z)            those who are always there and close to a place. Nothing knocks them over
//   crowd                   all of the crowd, by number
//   net()                   the connection, or nothing
//   free()                  whether you are on your own skis, and nothing else has you
//   away()                  whether nobody is at the controls, or a timed run has you
//   calm(x, z, r)           whether a place is within `r` metres of a lift or a start, or in a village
//   ok(x, z)                whether somebody can lie there
//   fall(how, cause, words) you go down, with whatever speed you have
//   tumble(o, v, close)     one of the crowd does, and it can be seen
//   floor(o, v, close)      so does anybody else, who only stands there. The answer is whether they were on their feet
//   burst(p, v, close)      the snow that flies up
//   nudge(much)             you stay up, but only just
//   gust(p)                 somebody went through you
export function clashes(game) {
  const { me, friends, nearby } = game,
    mine = peace(),
    seen = new Map(), // when the sound of touching somebody was last made
    mineOf = new Map() // those of the crowd whom you knocked over yourself, and what had been before
  let t = 0
  const news = queued((m) => shared()?.tell(m))
  const shared = () => (game.net()?.can >= ALIKE ? game.net() : null),
    may = () => game.free() && !game.away() && mine.over(t) && !game.calm(me.p.x, me.p.z, CALM),
    mayFall = () => settings.get('game.crash') === 'all' && !mine.still && !me.rope && may(),
    mayBall = () => settings.get('game.snowballs') && may(),
    tellBrush = (who, much) => {
      if (t - (seen.get(who) ?? -9) < 0.6) return
      seen.set(who, t)
      game.nudge(much)
    }
  // They push apart, and what of their speed went into each other is gone. `k` is how much of that you feel.
  const push = ({ n, deep, a }, k = 1) => {
    me.v.x += a[0] * k
    me.v.z += a[1] * k
    me.p.x -= n[0] * Math.min(deep, 0.08)
    me.p.z -= n[1] * Math.min(deep, 0.08)
  }
  const over = (hit, x, z, y, cause, words) => {
    const { n, close, a, b } = hit,
      v = { x: me.v.x + (a[0] + b[0]) * 0.5, z: me.v.z + (a[1] + b[1]) * 0.5 }
    me.v.x += a[0]
    me.v.z += a[1]
    game.burst({ x: x - n[0] * 0.45, y: y + 0.5, z: z - n[1] * 0.45 }, v, close, n)
    game.fall(close, cause, words)
  }

  // One of the crowd goes down. The others are told, so that they see it too.
  function fells(o, sec, dx, dz, close) {
    const at = ROUND(sec)
    ;[dx, dz] = [ROUND(dx), ROUND(dz)]
    const had = o.hit
    // Those in the race from the top to the bottom have a timetable of their own, see field.js.
    if (!(o.knock ? o.knock(dx, dz) : knock(o, at, dx, dz, game.ok))) return false
    if (!o.knock) mineOf.set(o, had)
    game.tumble(o, { x: dx, z: dz }, close)
    if (shared()) news.add(t, { e: ['down', o.i, ROUND(at - game.began), dx, dz, VERSION] })
    return true
  }
  // So does somebody who is on their way to a lift or from one. Only this game knows, because the others have no number for them, and they
  // have caught up with where everybody else sees them a while later.
  function trips(o, dx, dz, close) {
    if (!o.open) return game.floor(o, { x: dx, z: dz }, close)
    if (!stands(o, o.now, o.p)) return false
    fell(o, o.p, o.now, dx, dz, game.ok)
    game.tumble(o, { x: dx, z: dz }, close)
    return true
  }
  // Those in the race from the top to the bottom. They ski by the same rules as you, so both of you feel it.
  function withRacers(dt, sec, a) {
    for (const o of nearby) {
      if (!o.leans || o.p.down || Math.abs(o.x - a.x) > 4 || Math.abs(o.z - a.z) > 4 || Math.abs(o.y - me.p.y) > TALL) continue
      const hit = meet(a, { x: o.x, z: o.z, vx: o.p.vx, vz: o.p.vz }, dt, RACE.reach)
      if (!hit) continue
      const { n, close, deep } = hit
      if (close > RACE.fall && settings.get('game.crash') !== 'off') {
        fells(o, sec, hit.b[0], hit.b[1], close)
        return over(hit, o.x, o.z, o.y, 'body')
      }
      const press = (close * RACE.press) / 2,
        apart = Math.min(deep * RACE.apart[0], RACE.apart[1]) / 2
      me.v.x -= n[0] * press
      me.v.z -= n[1] * press
      me.p.x -= n[0] * apart
      me.p.z -= n[1] * apart
      o.leans(n[0] * press, n[1] * press, n[0] * apart, n[1] * apart)
      if (close > 1) tellBrush(o, 0)
    }
  }
  function withCrowd(dt, sec, a) {
    const wish = settings.get('game.crash')
    for (const o of nearby) {
      if (o.leans) continue
      const dx = o.x - a.x,
        dz = o.z - a.z
      if (dx > 4 || dx < -4 || dz > 4 || dz < -4 || Math.abs(o.y - me.p.y) > TALL || !(o.there > 0.5)) continue
      const { p } = o,
        way = p.yaw - p.skid,
        hit = meet(a, { x: o.x, z: o.z, vx: Math.sin(way) * p.speed, vz: Math.cos(way) * p.speed }, dt)
      if (!hit) continue
      const calm = wish === 'off' || !mine.over(t) || game.calm(o.x, o.z, CALM),
        how = calm ? 'brush' : judge(hit.close)
      if (how === 'fall') {
        const down = stands(o, sec, p) && fells(o, sec, hit.b[0], hit.b[1], hit.close)
        if (!down && !p.down) o.shaken = 1
        // Whoever only stood there wobbles, and it is the other one who lies in the snow.
        if (mine.still) {
          game.burst({ x: o.x, y: o.y + 0.5, z: o.z }, { x: 0, z: 0 }, hit.close, hit.n)
          tellBrush(o, 1)
          continue
        }
        return over(hit, o.x, o.z, o.y, 'body')
      }
      if (!p.down) o.shaken = Math.max(o.shaken || 0, how === 'stagger' ? 1 : 0.5)
      push(hit)
      tellBrush(o, how === 'stagger' ? 1 : 0.5)
    }
  }
  // Whoever is always there rocks a little when somebody brushes past them. When it was too fast, both lie in the snow.
  function withFolk(dt, a) {
    const wish = settings.get('game.crash')
    for (const o of game.always(me.p.x, me.p.z)) {
      if (o.p.down || Math.abs(o.x - a.x) > 4 || Math.abs(o.z - a.z) > 4 || Math.abs(o.y - me.p.y) > TALL) continue
      const hit = meet(a, { x: o.x, z: o.z, vx: Math.sin(o.p.yaw) * o.p.speed, vz: Math.cos(o.p.yaw) * o.p.speed }, dt)
      if (!hit) continue
      const calm = wish === 'off' || !mine.over(t) || mine.still || game.calm(o.x, o.z, CALM),
        how = calm ? 'brush' : judge(hit.close)
      if (how === 'brush' && hit.close < 0.5) {
        push(hit)
        continue // somebody who stands beside them to talk
      }
      if (how !== 'fall' || !game.floor(o.as || o, { x: hit.b[0], z: hit.b[1] }, hit.close)) o.rock(how === 'brush' ? 0.4 : 1)
      if (how === 'fall') return over(hit, o.x, o.z, o.y, 'body')
      push(hit)
      tellBrush(o, how === 'stagger' ? 1 : 0.5)
    }
  }
  function withFriends(dt, a) {
    if (!shared() || settings.get('game.crash') !== 'all') return
    for (const f of friends.values()) {
      // Whoever has never said that they can be knocked over has an older game, or does not want it, and is not there to be run into.
      if (!f.meets || !f.p || f.flags & (RIDING | QUEUE | ELSEWHERE) || Math.abs(f.p.y - me.p.y) > TALL) continue
      const lies = f.flags & FALLEN,
        v = lies || !f.v ? { x: 0, z: 0 } : f.v,
        b = { x: f.p.x + v.x * LATE, z: f.p.z + v.z * LATE, vx: v.x, vz: v.z }
      if (Math.abs(b.x - a.x) > 4 || Math.abs(b.z - a.z) > 4) continue
      const hit = meet(a, b, dt)
      if (!hit) continue
      if (game.racing()) {
        if (t - (seen.get(f.id) ?? -9) > 1) game.gust(f.p)
        seen.set(f.id, t)
        continue
      }
      const again = mine.knows(t, f.id),
        how = !mine.over(t) || again || game.calm(b.x, b.z, CALM) ? 'brush' : judge(hit.close)
      if (how === 'fall' && !mine.still) {
        mine.met(t, f.id)
        mine.fell(t)
        if (f.flags & OPEN) shared().tell({ e: ['hit', f.id, ROUND(hit.b[0]), ROUND(hit.b[1]), ROUND(Math.min(60, hit.close))] })
        return over(hit, b.x, b.z, f.p.y, 'body', fill(lies ? CLASH.over : CLASH.into, { name: f.name }))
      }
      // Two who have just fallen over each other can pass. And nobody is shoved away by a hit that they may not be knocked over by.
      if (!again) push(hit, mine.still || hit.close > FALL ? 0 : 1)
      tellBrush(f.id, how === 'brush' ? 0.5 : 1)
    }
  }
  return {
    peace: mine,
    mayFall,
    mayBall,
    fells,
    trips,
    shared,
    get t() {
      return t
    },
    // After the skier has moved, and before anybody else does: `sec` is the time of the clock that all of them share.
    step(dt, sec) {
      t += dt
      const { p, v } = me
      mine.step(dt, Math.hypot(v.x, v.z))
      news.step(t)
      if (!dt || !game.free()) return
      const a = { x: p.x - v.x * dt, z: p.z - v.z * dt, vx: v.x, vz: v.z }
      withRacers(dt, sec, a)
      if (game.free()) withCrowd(dt, sec, a)
      if (game.free()) withFolk(dt, a)
      if (game.free()) withFriends(dt, a)
    },
    // Every report of a friend comes by here.
    flags(f, flags) {
      f.flags = flags
      if (flags & OPEN && pageOf(flags)) f.meets = true
    },
    // What the others say about it, which the server has looked at already.
    hit([from, , who, dx, dz, close]) {
      const f = friends.get(from),
        them = friends.get(who)
      if (!f) return
      if (them) {
        if (them.p) game.burst({ x: them.p.x, y: them.p.y + 0.5, z: them.p.z }, { x: dx, z: dz }, close, [0, 1])
        return
      }
      // Whoever is not one of the friends is you. Both of you may have seen it, and nobody falls twice for it.
      if (mine.knows(t, from, SOON) || !mayFall()) return
      ;[dx, dz] = atMost(dx, dz)
      mine.met(t, from)
      mine.fell(t)
      me.v.x += dx
      me.v.z += dz
      game.burst({ x: me.p.x, y: me.p.y + 0.5, z: me.p.z }, { x: dx, z: dz }, close, [0, 1])
      game.fall(close, 'body', fill(CLASH.hit, { name: f.name }))
    },
    down([, , bot, at, dx, dz, version]) {
      const o = game.crowd[bot] ?? game.racer?.(bot)
      if (!o || version !== VERSION) return
      if (o.knock) return void (o.knock(dx, dz, at, true) && !o.doll && nearby.includes(o) && game.tumble(o, { x: dx, z: dz }, 8))
      // The server only passes on the first of two knocks. If you had one of your own, it was the later one, and nobody else has seen it.
      if (mineOf.has(o) && at + game.began < o.hit.since + AGAIN) o.hit = mineOf.get(o)
      mineOf.delete(o)
      if (!knock(o, at + game.began, dx, dz, game.ok)) return
      if (!o.doll) game.tumble(o, { x: dx, z: dz }, 8)
      if (o.out && nearby.includes(o)) game.burst({ x: o.x, y: o.y + 0.5, z: o.z }, { x: dx, z: dz }, 8, [0, 1])
    },
    // The clock has jumped, so what was knocked over by the old one is long past or yet to come.
    anew() {
      for (const o of game.crowd) o.hit = null
      mineOf.clear()
    },
    forget: (id) => {
      mine.forget(id)
      seen.delete(id)
    },
  }
}
