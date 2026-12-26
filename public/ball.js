// Snowballs: who one would be thrown at, and how it flies. Nothing here knows the page or draws, so it can be tested by itself.
export const FAR = 32, // metres in which somebody can be thrown at
  HIT = 0.75, // metres from the middle of a chest that count as a hit
  LASTS = 2.5 // seconds that one flies at most
const WIDE = 0.75, // radians to each side of the view in which they are looked for
  NEAR = 10, // metres. Whoever is this close may be further to the side
  WIDER = 1.2,
  BETTER = 6, // how much better somebody else has to be before they are aimed at instead
  LOST = 0.5, // seconds that somebody may be out of sight without being let go
  SURE = 0.35, // seconds in sight until the aim is sure
  LOOKS = 5 // of those who would do, at most so many are looked at in one picture, because a hill may hide them
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// Finds somebody by itself. Call the answer in every picture while a ball is in the hand: `at` is where the thrower stands, `yaw` which way they
// look, and `all` lists { who, x, y, z }. `sees(o)` says whether nothing is in the way. It answers { who, o, sure }, where `sure` goes from
// 0 to 1 and `o` is their entry in the list, or null.
export function aiming() {
  let who = null,
    since = 0,
    gone = 0
  const drop = () => {
    who = null
    since = gone = 0
    return null
  }
  const score = (at, yaw, o) => {
    const dx = o.x - at.x,
      dz = o.z - at.z,
      d = Math.hypot(dx, dz)
    if (d > FAR || d < 1) return Infinity
    const off = Math.abs(wrap(Math.atan2(dx, dz) - yaw))
    return off > (d < NEAR ? WIDER : WIDE) ? Infinity : d + 28 * off
  }
  return {
    drop,
    step(dt, at, yaw, all, sees) {
      const list = []
      let mine = null
      for (const o of all) {
        const s = score(at, yaw, o)
        if (o.who === who) mine = { o, s }
        else if (s < Infinity) list.push({ o, s })
      }
      const held = mine && mine.s < Infinity && sees(mine.o)
      if (who !== null && !mine) drop() // they have left, or fallen
      gone = held ? 0 : gone + dt
      list.sort((a, b) => a.s - b.s)
      const most = who === null || gone > LOST ? Infinity : (held ? mine.s : Infinity) - BETTER
      const next = (held || gone > LOST || who === null) && list.slice(0, LOOKS).find((l) => l.s < most && sees(l.o))
      if (next) {
        who = next.o.who
        since = gone = 0
        return { who, o: next.o, sure: 0 }
      }
      if (who === null || gone > LOST) return drop()
      since += dt
      return { who, o: mine.o, sure: Math.min(1, since / SURE) }
    },
  }
}

// One step of a ball { x, y, z, vx, vy, vz, age }. Towards a `target` of the same shape it turns by itself, the more the longer it has flown,
// so it nearly always finds them. Without one it only falls. The answer is how far it is from them, as near as it came in this step.
export function fly(ball, target, dt) {
  let d = Infinity
  if (target) {
    const px = target.x - ball.x,
      py = target.y - ball.y,
      pz = target.z - ball.z
    d = Math.hypot(px, py, pz)
    const speed = 30 + Math.max(0, Math.hypot(target.vx, target.vz) - 10),
      t = d / speed, // until it is there
      up = ball.age < 0.4 ? Math.min(1.2, d * 0.04) : 0, // it begins with a little arc
      wx = px + target.vx * t,
      wy = py + (target.vy || 0) * t + up,
      wz = pz + target.vz * t,
      l = Math.hypot(wx, wy, wz) || 1,
      k = 1 - Math.exp(-(5 + 10 * ball.age) * dt)
    ball.vx += ((wx / l) * speed - ball.vx) * k
    ball.vy += ((wy / l) * speed - ball.vy) * k
    ball.vz += ((wz / l) * speed - ball.vz) * k
  } else ball.vy -= 9.81 * dt
  ball.x += ball.vx * dt
  ball.y += ball.vy * dt
  ball.z += ball.vz * dt
  ball.age += dt
  return target ? Math.min(d, Math.hypot(target.x - ball.x, target.y - ball.y, target.z - ball.z)) : d
}
// Whether the snow does not hide `b` from `a`, both of them { x, y, z } and at the height of a head.
export function sight(height, a, b) {
  for (let i = 1; i < 7; i++) {
    const t = i / 7
    if (height(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > a.y + (b.y - a.y) * t) return false
  }
  return true
}

// What the hand does. `go()` is the one key for everything: it picks snow up, and throws it. Pressed too early it is kept in mind. `step` is
// told whether somebody is on the snow with a hand free (`can`), and whether they still hold what they have (`has`), and it answers
// 'got' when the ball is in the hand and 'throw' at the moment that it leaves it.
export const SCOOP = 0.6, // seconds to pick it up
  LEAVES = 0.2, // from the key until it flies
  SWING = 0.55, // and until the arm is back
  PAUSE = 2.8 // from one throw to the next. The server wants 2.4, and what is on its way may bunch up a little
export function hand() {
  let how = '',
    t = 0,
    thrown = 1e9,
    wants = false
  const to = (next) => {
    how = next
    t = 0
  }
  return {
    get how() {
      return how
    },
    get t() {
      return t
    },
    get full() {
      return how === 'hold' || (how === 'throw' && t < LEAVES)
    },
    go() {
      if (!how) to('scoop')
      else wants = true
    },
    // What the arm of the body has to do, for riders.js.
    arm: () => (how ? { how, t: how === 'scoop' ? t / SCOOP : how === 'throw' ? t / SWING : Math.min(1, t / 0.25) } : null),
    empty() {
      wants = false
      to('')
    },
    step(dt, { can = true, has = true } = {}) {
      t += dt
      thrown += dt
      if (!has || (how === 'scoop' && !can)) {
        wants = false
        if (how) to('')
        return ''
      }
      if (how === 'scoop' && t >= SCOOP) {
        to('hold')
        return 'got'
      }
      if (how === 'hold' && wants && can && thrown > PAUSE) {
        wants = false
        thrown = 0
        to('throw')
      } else if (how === 'throw') {
        if (t >= LEAVES && t - dt < LEAVES) return 'throw'
        if (t >= SWING) {
          to('')
          if (wants) to('scoop')
          wants = false
        }
      }
      return ''
    },
  }
}
