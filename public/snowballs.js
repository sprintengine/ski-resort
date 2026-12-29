// Snowballs in the game: the one in your hand, the ring round whoever it would go to or the dot to aim with, and all of those
// in the air. ball.js knows how they fly and riders.js how an arm throws one.
import * as THREE from 'three'
import { aiming, fly, hand, HIT, LASTS, lead, LEAVES, pointed, sight, SWING, WIDELY } from './ball.js'
import { at as whereabouts } from './crowd.js'
import { BALL, ELSEWHERE, FALLEN, HIT as HURT, OPENBALL } from './flags.js'
import { input } from './input.js'
import { copies, tint } from './paint.js'
import { load, save } from './progress.js'
import { click, thud, tread, whoosh } from './sound.js'
import { fill, SNOWBALLS } from './text.js'

const STEP = 1 / 120,
  MOST = 24, // that can be seen at once
  BIG = 0.135, // metres from the middle of one to its outside, which is more than fits in a glove, but has to be seen from far away
  CHEST = 1.15, // metres over the snow
  LOW = 0.35, // and where that of somebody is who lies in it
  STRAIGHT = 24, // and that it leaves the hand with where nobody is aimed at
  TELLS = 3, // times that the ring says which key throws
  WAITS = 1.1 // seconds until somebody who was hit must have been seen to fall
export const PUSH = 6 // metres a second that one gives to whoever it hits
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const { hits: STANDS, falls: FALLS } = SNOWBALLS // what is shouted for somebody who stays on their feet, and for somebody who does not as well

// Three loose strokes of a brush. They turn while the aim is not sure yet, and close up when it is.
const stroke = (from, to, wide) => {
  const at = (a, r) => `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`,
    n = 9,
    out = [],
    back = []
  for (let i = 0; i <= n; i++) {
    const f = i / n,
      a = from + (to - from) * f,
      w = wide * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, f * 1.25 + 0.12))) * (1 + 0.16 * Math.sin(f * 17 + from))
    out.push(at(a, 40 + w / 2))
    back.unshift(at(a, 40 - w / 2))
  }
  return `<path d="M${[...out, ...back].join('L')}Z"/>`
}
const RING = `<svg viewBox="0 0 100 100"><g>${[0.1, 2.2, 4.3].map((a) => stroke(a, a + 1.75, 9)).join('')}</g></svg>`

// `game` is what main.js lets this do. Besides what clash.js needs:
//   cam, page      the camera, and how big the picture is
//   body()         your own body
//   can()          whether you have a hand free and snow under you, and `ice()` whether that is only ice
//   has()          whether nothing has knocked the ball out of your hand
//   look()         which way you look, in radians
//   points()       whether the player aims with the mouse, and gets a dot instead of the ring
//   clash          what clash.js has made
//   bit(p, v, size, life, soft, tone)   one bit of snow
//   always(x, z)   those whom nothing knocks over, and `says(who)` is for what one of them has to say about it
//   beside         everybody else who is close by and has no number: on the way to a lift or from it, and in a queue
//   guests(x, z)   and those in front of a pub
//   floor(o, v, close)   knocks over somebody who only stands there
//   splash(p, v)   a ball that bursts on somebody
export function snowballs(scene, world, game) {
  const { me, friends, nearby, beside, cam, page, clash } = game,
    mine = hand(),
    aim = aiming(),
    flying = [],
    list = [],
    drawn = copies(scene, lump(), MOST),
    ring = document.querySelector('#lock'),
    dot = document.querySelector('#dot'),
    [, label, cry] = [...((ring.innerHTML = `${RING}<b></b><i></i>`), ring.children)],
    old = load('snowballs')
  let lock = null,
    marked = null, // whom the dot was on when the arm began to throw
    was = null,
    snapped = false,
    told = old.told || 0,
    labelled = '', // what is written under the ring
    hits = 0,
    shows = 0, // seconds that the words about a hit stay for
    spot = V(), // where they are
    about = null, // and somebody whom they stay with
    waiting = null // a friend who has been hit, until they are seen to fall

  const count = () => {
    hits++
    const kept = load('snowballs')
    save('snowballs', { ...kept, hits: (kept.hits || 0) + 1, told })
  }
  function shout(text, at, good = true, who = null) {
    cry.innerHTML = ''
    cry.append(text)
    if (good) cry.append(Object.assign(document.createElement('small'), { textContent: hits === 1 ? SNOWBALLS.first : fill(SNOWBALLS.count, { n: hits }) }))
    spot.copy(at)
    about = who
    shows = 1.5
    ring.classList.remove('cry')
    ring.offsetWidth // so that it begins again
    ring.classList.add('cry')
  }
  // Everybody who could be hit: all who are in the picture, and the friends whose games know about it. Whoever has just got up is not knocked
  // over again so soon, but the ball bursts on them like on anybody. One who still lies there is only hit by a ball that comes their way.
  const chest = (o) => ({ x: o.x, y: o.y + (o.p?.down ? LOW : CHEST), z: o.z })
  function targets(sec) {
    list.length = 0
    for (const o of nearby) if (o.there > 0.5) list.push({ who: o, numbered: true, lies: !!o.p.down, ...chest(o) })
    for (const o of beside) if ((o.there ?? 1) > 0.5) list.push({ who: o, lies: !!o.p?.down, ...chest(o) })
    for (const o of game.guests(me.p.x, me.p.z)) list.push({ who: o, lies: !!o.p?.down, ...chest(o) })
    for (const o of game.always(me.p.x, me.p.z)) list.push({ who: o, lies: !!o.p.down, ...chest(o) })
    if (clash.shared())
      for (const f of friends.values())
        if (f.p && f.flags & OPENBALL && !(f.flags & (FALLEN | ELSEWHERE))) list.push({ who: f, friend: true, ...chest(f.p) })
    return list
  }
  const sees = (o) => {
    const eye = { x: me.p.x, y: me.p.y + 1.5, z: me.p.z }
    if (!sight(world.height, eye, o)) return false
    const at = V(),
      n = Math.ceil(Math.hypot(o.x - eye.x, o.z - eye.z) / 1.5) // close enough together for a hut or the corner of a house
    for (let i = 1; i < n; i++)
      if (world.wall(at.set(eye.x + ((o.x - eye.x) * i) / n, eye.y + ((o.y - eye.y) * i) / n, eye.z + ((o.z - eye.z) * i) / n), 0.1)) return false
    return true
  }
  // Where a target is now and how fast it goes. A friend is drawn a little late, so they are carried on.
  function live(who, friend) {
    if (friend) {
      const v = who.v || V()
      return { x: who.p.x + v.x * 0.2, y: who.p.y + CHEST, z: who.p.z + v.z * 0.2, vx: v.x, vy: v.y, vz: v.z }
    }
    if (!who.p) return { ...chest(who), vx: 0, vy: 0, vz: 0 } // they stand in a queue or at a table
    const way = who.p.yaw - who.p.skid,
      speed = who.p.speed
    return { ...chest(who), vx: Math.sin(way) * speed, vy: 0, vz: Math.cos(way) * speed }
  }
  const mySelf = () => ({ x: me.p.x, y: me.p.y + CHEST, z: me.p.z, vx: me.v.x, vy: me.v.y, vz: me.v.z })
  // Where the ball in somebody's hand is, in the world.
  const inHand = (body) => body.J?.ball && body.J.ball.clone().applyQuaternion(body.quaternion).add(body.position)

  // What the dot is on: somebody, or else a place.
  function under() {
    const way = cam.getWorldDirection(V()),
      eye = cam.position,
      from = Math.max(0, V(me.p.x, me.p.y + CHEST, me.p.z).sub(eye).dot(way)),
      at = V()
    let to = from + 1
    // Here the way ends in the snow, in a wall or in the air.
    for (; to < from + 60; to += 0.5) {
      at.copy(eye).addScaledVector(way, to)
      if (at.y < world.height(at.x, at.z) || world.wall(at.clone(), 0.05)) break
    }
    return { o: pointed(eye, way, list, from, to), at }
  }
  // Where somebody will be in `t` seconds. The crowd follows its courses, so their next turn is known. Anybody else just goes on.
  function soon({ who, friend, numbered }, sec) {
    const { x, y, z, vx, vz } = live(who, friend),
      up = y - world.height(x, z),
      now = {},
      then = {}
    if (numbered) whereabouts(who, sec, now)
    return (t) => {
      let dx = vx * t,
        dz = vz * t
      if (now.speed !== undefined) {
        whereabouts(who, sec + t, then)
        if (then.lap === now.lap) [dx, dz] = [then.x - now.x, then.z - now.z]
      }
      return { x: x + dx, y: world.height(x + dx, z + dz) + up, z: z + dz }
    }
  }
  function aimedAt(from, sec) {
    const still = marked && list.find((o) => o.who === marked.who),
      { o, at } = still ? { o: still } : under()
    return o ? { to: { who: o.who, o }, v: lead(from, me.v, soon(o, sec)) } : { v: lead(from, me.v, () => at) }
  }
  function throws(dotted, sec) {
    const from = inHand(game.body()) || V(me.p.x, me.p.y + 1.6, me.p.z),
      shot = dotted && aimedAt(from, sec),
      to = shot ? shot.to : lock,
      aimed = to && live(to.who, to.o.friend),
      kind = !to ? 0 : to.o.friend ? 1 : to.o.numbered ? 2 : 0, // what the others are told, who only know those with a number
      yaw = aimed ? Math.atan2(aimed.x - from.x, aimed.z - from.z) : game.look(),
      up = aimed ? 0.1 : 0.16 - 0.5 * Math.max(0, -slope(yaw)),
      fast = aimed ? 30 : STRAIGHT,
      v = V(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)).multiplyScalar(fast).addScaledVector(me.v, aimed ? 0.5 : 1)
    if (shot) v.copy(shot.v)
    v.clampLength(0, 78)
    flying.push({ x: from.x, y: from.y, z: from.z, vx: v.x, vy: v.y, vz: v.z, age: 0, at: 0, mine: true, ...(shot ? { mark: to?.who } : { who: to?.who, friend: to?.o.friend }) })
    whoosh()
    if (told < TELLS && lock) save('snowballs', { ...load('snowballs'), told: ++told })
    const r = (n) => Math.round(n * 100) / 100
    clash
      .shared()
      ?.tell({ e: ['throw', kind, [0, to?.who.id, to?.who.i][kind], ...[from.x, from.y, from.z, v.x, v.y, v.z].map(r)] })
  }
  const slope = (yaw) => (world.height(me.p.x + 12 * Math.sin(yaw), me.p.z + 12 * Math.cos(yaw)) - me.p.y) / 12
  // Who a ball that goes nowhere in particular flies into.
  const struck = (b) =>
    list.find((o) => {
      const { x, y, z } = o.friend && o.who === b.mark ? live(o.who, true) : o
      return Math.hypot(x - b.x, z - b.z) < (o.who === b.mark ? WIDELY : 0.8) && Math.abs(y - b.y) < 1.1
    })

  function hit(b, who, friend, sec) {
    const v = V(b.vx, 0, b.vz).setLength(PUSH),
      at = V(b.x, b.y, b.z),
      to = live(who, friend)
    game.splash(at, v.clone().add(V(to.vx * 3, 0, to.vz * 3))) // it flies on with them
    if (!b.mine) return
    if (friend) {
      const r = (n) => Math.round(n * 100) / 100
      clash.shared()?.tell({ e: ['ball', who.id, r(v.x), r(v.z)] })
      waiting = { who, left: WAITS, at }
      return
    }
    if (who.p?.down) return shout(SNOWBALLS.down, at, false, who)
    if (who.rock) {
      // Somebody with a name, who has something to say about it.
      if (!game.floor(who.as || who, v, 7)) who.rock(0.7)
      shout(SNOWBALLS.person, at, false, who)
      return game.says(who)
    }
    const numbered = game.crowd[who.i] === who || !!who.knock,
      falls = numbered ? clash.fells(who, sec, v.x, v.z, 7) : clash.trips(who, v.x, v.z, 7)
    if (!falls) who.shaken = 1
    if (!falls && who.hit) return shout(SNOWBALLS.again, at, false, who) // so soon after the last one
    count()
    const cries = falls ? [...STANDS, ...FALLS] : STANDS
    shout(cries[Math.floor(Math.random() * cries.length)], at, true, who)
  }
  function advance(dt, sec) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const b = flying[i]
      let over = false
      b.at += dt
      const to = b.you ? mySelf() : b.who && (b.friend ? friends.has(b.who.id) && b.who.p : b.who.out !== false) ? live(b.who, b.friend) : null
      for (; b.at >= STEP && !over; b.at -= STEP) {
        const d = fly(b, to, STEP)
        if (to) {
          // It goes on beside them until the frame is over, or it would meet them where they were.
          to.x += to.vx * STEP
          to.y += to.vy * STEP
          to.z += to.vz * STEP
        }
        if (d < HIT) {
          over = true
          if (b.you) game.splash(V(b.x, b.y, b.z), V(b.vx, 0, b.vz).setLength(3))
          else hit(b, b.who, b.friend, sec)
        } else if (!to && b.mine) {
          const o = struck(b)
          if (o) {
            over = true
            hit(b, o.who, o.friend, sec)
          }
        }
        if (!over && (b.age > LASTS * (to ? 1 : 2) || b.y < world.height(b.x, b.z) + 0.05 || world.wall(V(b.x, b.y, b.z), 0.08))) {
          over = true
          puff(b, 16)
        }
      }
      // A thin line of snow behind it, or nobody would see something this small.
      if ((b.trail = (b.trail || 0) + dt) > 0.02) {
        b.trail = 0
        game.bit(V(b.x, b.y, b.z), V(b.vx, b.vy, b.vz).multiplyScalar(0.05), 0.28, 0.5, true, 0.12)
        game.bit(V(b.x, b.y, b.z), V((Math.random() - 0.5) * 1.5, 0.5, (Math.random() - 0.5) * 1.5), 0.05, 0.35, false)
      }
      if (over) flying.splice(i, 1)
    }
  }
  function puff(b, n) {
    for (let i = 0; i < n; i++)
      game.bit(
        V(b.x, b.y + 0.05, b.z),
        V(b.vx * 0.12 + (Math.random() - 0.5) * 3, 0.6 + Math.random() * 2.4, b.vz * 0.12 + (Math.random() - 0.5) * 3),
        i % 4 ? 0.05 + 0.08 * Math.random() : 0.3,
        0.4 + 0.3 * Math.random(),
        i % 4 === 0,
      )
    tread(0.3)
  }

  // The ring lies over the picture, as the names of friends do.
  function mark(dt, reduced) {
    const who = lock && (lock.o.friend ? lock.who.p : lock.who), // where they are drawn, and not where they were when they were looked for
      at = who ? V(who.x, who.y + CHEST - 0.15, who.z) : null
    shows = Math.max(0, shows - dt)
    if (shows && about && Number.isFinite(about.x)) spot.set(about.x, about.y + CHEST, about.z)
    // What is said about the last one comes before the ring for the next.
    const over = shows ? spot : at
    if (!over) return void (ring.hidden ||= true)
    const q = over.clone().project(cam),
      d = over.distanceTo(cam.position)
    ring.hidden = q.z > 1
    if (ring.hidden) return
    const wide = clamp((page.high * 1.15) / Math.max(4, d), 38, 104)
    ring.style.transform = `translate(${(q.x * 0.5 + 0.5) * page.wide}px,${(0.5 - q.y * 0.5) * page.high}px)`
    ring.style.setProperty('--wide', `${wide}px`)
    const sure = lock ? lock.sure : 0,
      ringed = !!at && !shows
    ring.classList.toggle('on', ringed)
    ring.classList.toggle('sure', ringed && sure === 1)
    ring.style.setProperty('--open', reduced ? 1 : 1.5 - 0.5 * sure)
    const text = ringed && sure === 1 ? (lock.o.friend ? lock.who.name : told < TELLS && input.how !== 'touch' ? input.name('ball') : '') : ''
    const drawing = !!text && !lock.o.friend && input.how === 'pad'
    if (labelled !== text + drawing) {
      labelled = text + drawing
      if (drawing) label.innerHTML = input.sign('ball')
      else label.textContent = text
    }
    label.className = lock?.o.friend ? '' : drawing ? 'button' : 'key'
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)')

  let dragging = 0
  return {
    mine,
    flying,
    get hits() {
      return hits
    },
    get lock() {
      return lock
    },
    // Whether the dot is there, so that the view must stay where the player points it.
    get dotted() {
      return mine.full && game.points()
    },
    arm: () => mine.arm(),
    // For the button and the key.
    ready: () => game.can() && (!!mine.how || !game.ice()),
    text: () => (mine.how === 'hold' || mine.how === 'scoop' ? SNOWBALLS.throw : SNOWBALLS.button),
    go: () => mine.go(),
    drop: () => {
      mine.empty()
      aim.drop()
      lock = null
    },
    step(dt, sec) {
      const before = mine.how,
        said = mine.step(dt, { can: game.can(), has: game.has() })
      if (before && !mine.how && !game.has() && before !== 'throw') puff({ x: me.p.x, y: me.p.y + 0.8, z: me.p.z, vx: me.v.x, vy: 0, vz: me.v.z }, 8)
      const all = mine.how || flying.length ? targets(sec) : []
      // Down there the hand leaves a little furrow in the air.
      if (mine.how === 'scoop' && mine.t > 0.1 && mine.t < 0.42) {
        me.v.multiplyScalar(1 - 0.05 * dt)
        const from = inHand(game.body())
        if (from) {
          from.y = Math.max(from.y - 0.1, world.height(from.x, from.z) + 0.03)
          for (dragging += dt * 130; dragging > 1; dragging--)
            game.bit(from, me.v.clone().multiplyScalar(0.5).add(V(Math.random() * 2 - 1, 0.8 + Math.random() * 1.8, Math.random() * 2 - 1)), Math.random() < 0.3 ? 0.24 : 0.05 + 0.07 * Math.random(), 0.4, Math.random() < 0.3)
        }
      }
      if (before !== 'scoop' && mine.how === 'scoop') tread(0.35)
      if (said === 'got') tread(0.2)
      const dotted = game.points()
      if (mine.how === 'throw' && before !== 'throw') marked = dotted ? under().o : null
      // A bump under the skis does not spoil the aim, or a ball that leaves the hand just then would go nowhere.
      lock = !dotted && (mine.full || said === 'throw') && game.free() ? aim.step(dt, me.p, game.look(), all.filter((o) => !o.lies), sees) : aim.drop()
      if (lock?.sure === 1 && (!snapped || was !== lock.who)) click()
      snapped = lock?.sure === 1
      was = lock?.who
      if (said === 'throw') throws(dotted, sec)
      advance(dt, sec)
      if (waiting) {
        const { who } = waiting
        waiting.left -= dt
        if (friends.has(who.id) && who.flags & (FALLEN | HURT)) {
          count()
          shout(fill(SNOWBALLS.got, { name: who.name }), waiting.at, true, who.p)
          waiting = null
        } else if (waiting.left < 0) {
          shout(fill(SNOWBALLS.stood, { name: who.name }), waiting.at, false, who.p)
          waiting = null
        }
      }
      for (const f of friends.values())
        if (f.throwing !== undefined && (f.throwing += dt / SWING) > 1) f.throwing = undefined
    },
    // The arm of a friend.
    armOf: (f) =>
      f.throwing !== undefined ? { how: 'throw', t: f.throwing } : f.flags & BALL ? { how: 'hold', t: 1 } : undefined,
    // After everybody has been put where they are, and the camera as well.
    show(dt) {
      drawn.begin()
      const one = (p, age) => drawn.put(p.x, p.y, p.z, age * 9, age * 14)
      if (mine.full || (mine.how === 'scoop' && mine.t > 0.3)) {
        const p = game.has() && inHand(game.body())
        if (p && game.body().visible) one(p, 0)
      }
      for (const f of friends.values())
        if (f.o.visible && f.flags & BALL && !(f.flags & FALLEN) && f.throwing === undefined) {
          const p = inHand(f.o)
          if (p) one(p, 0)
        }
      for (const b of flying) one(b, b.age)
      drawn.end()
      dot.hidden = !(mine.full && game.points())
      mark(dt, calm.matches)
    },
    // Somebody else has thrown one. The one who threw it says whether it hit.
    thrown([from, , kind, who, x, y, z, vx, vy, vz]) {
      const f = friends.get(from)
      if (!f || flying.length > MOST) return
      f.throwing = LEAVES / SWING
      const you = kind === 1 && !friends.has(who)
      flying.push({ x, y, z, vx, vy, vz, age: 0, at: 0, from, you, friend: kind === 1, who: kind === 1 ? friends.get(who) : kind === 2 ? game.crowd[who] : undefined })
      if (f.p && f.p.distanceTo(me.p) < 60) whoosh()
    },
    // It has hit somebody. The answer is who threw it, when that somebody is you.
    landed([from, , who, dx, dz]) {
      const i = flying.findIndex((b) => b.from === from),
        them = friends.get(who),
        at = them ? them.p : me.p
      const there = i >= 0
      if (there) flying.splice(i, 1)
      if (!at) return null
      if (there) game.splash(V(at.x, at.y + CHEST, at.z), V(dx, 0, dz))
      if (at.distanceTo(me.p) < 60) thud(0.35)
      return them ? null : friends.get(from) || null
    },
  }
}
// A ball that somebody has pressed in a glove, which is not quite round.
function lump() {
  const g = new THREE.IcosahedronGeometry(BIG, 2),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      k = 1 + 0.09 * Math.sin(x * 47 + 1) * Math.sin(y * 39 + 2) + 0.07 * Math.sin(z * 53)
    p.setXYZ(i, x * k, Math.abs(y * k) < 1e-9 ? 0 : y * k, z * k)
  }
  // Round all over, or it would have corners that catch the light.
  p.array.forEach((v, i) => (g.attributes.normal.array[i] = v / BIG))
  return tint(g, 'fffaf2', 0.12)
}
