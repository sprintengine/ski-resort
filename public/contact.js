// What happens when two people on skis meet: how hard it was, what it does to both of them, and who may be knocked over at all. Nothing
// here knows the page or draws, so it can be tested by itself.
export const REACH = 0.95, // metres between the middles of two people who touch
  TALL = 1.8, // and how far one has to be above the other to be over them
  STAGGER = 2.5, // metres a second that they come together with. Less than this only brushes past
  FALL = 5 // and from here on both of them fall, which is 18 km/h
const BOUNCE = 0.25, // how much of it throws them apart again
  RUB = 0.2 // and how much of the difference sideways goes from one to the other

// `a` and `b` are { x, z, vx, vz } at the beginning of `dt` seconds, and both weigh the same. Nothing comes back when they do not touch on
// the way. Otherwise `close` is how fast they came together, `a` and `b` are how much their speeds change, `n` is the way from a to b
// at the moment that they first touch, and `deep` is how far they are inside each other at the end of it.
export function meet(a, b, dt, reach = REACH) {
  const px = b.x - a.x,
    pz = b.z - a.z,
    ux = b.vx - a.vx,
    uz = b.vz - a.vz,
    uu = ux * ux + uz * uz,
    pu = px * ux + pz * uz,
    out = px * px + pz * pz - reach * reach,
    // Where they are closest at the end of the frame could be past each other, so the way is what counts and not the end of it.
    t = uu ? Math.max(0, Math.min(dt, -pu / uu)) : 0
  // Asked this way round, a place that is not a number touches nobody, or it would spread to whoever is close by.
  if (!(Math.hypot(px + ux * t, pz + uz * t) <= reach)) return null
  const root = pu * pu - uu * out,
    first = out > 0 && uu && root > 0 ? Math.max(0, (-pu - Math.sqrt(root)) / uu) : 0
  let nx = px + ux * first,
    nz = pz + uz * first
  const l = Math.hypot(nx, nz)
  if (l > 1e-6) [nx, nz] = [nx / l, nz / l]
  else {
    // One stands exactly where the other does, so they come apart along the way that they came.
    const u = Math.sqrt(uu) || 1
    ;[nx, nz] = uu ? [-ux / u, -uz / u] : [1, 0]
  }
  const close = Math.max(0, -(ux * nx + uz * nz)),
    deep = Math.max(0, reach - Math.hypot(px + ux * dt, pz + uz * dt))
  if (!close) return { close, deep, n: [nx, nz], a: [0, 0], b: [0, 0] }
  const j = ((1 + BOUNCE) * close) / 2,
    sx = (ux + nx * close) * RUB,
    sz = (uz + nz * close) * RUB
  return { close, deep, n: [nx, nz], a: [sx - nx * j, sz - nz * j], b: [nx * j - sx, nz * j - sz] }
}
// What somebody else says that they did to you is only believed up to a point, or they could throw you off the mountain.
export const HARDEST = 16 // metres a second
export function atMost(dx, dz, most = HARDEST) {
  const l = Math.hypot(dx, dz),
    k = l > most ? most / l : 1
  return [dx * k, dz * k]
}
// Every game may tell the others of one of the crowd a second, and not of more. So whoever knocks over several at once tells of
// them one after another, as long as the others would still believe it.
const EACH = 1.1,
  STALE = 2.5
export function queued(send) {
  const all = []
  let last = -1e9
  return {
    add: (t, m) => void all.push({ t, m }),
    step(t) {
      while (all.length && t - all[0].t > STALE) all.shift()
      if (!all.length || t - last < EACH) return
      last = t
      send(all.shift().m)
    },
  }
}
// In a race people ski shoulder to shoulder. They lean on each other there and slide apart, without a bounce, and it takes a real crash to knock
// anybody over.
export const RACE = {
  reach: 0.72, // metres between their middles when they touch
  fall: 7.5, // metres a second that they come together with
  press: 0.6, // how much of that they take out of each other
  apart: [0.2, 0.03], // how much of what they are inside each other goes in a step, and how many metres of it at most
}
export const judge = (close) => (close > FALL ? 'fall' : close > STAGGER ? 'stagger' : 'brush')

// When somebody may be knocked over by others. Nobody is hit again as soon as they are up, over and over by the same person, or many
// times in a minute, and nor is somebody who has only just come or who stands there. Times are in seconds of one clock.
const COMES = 6, // seconds of peace after being put somewhere
  RISES = 4, // and after getting up
  SAME = 30, // before the same person can do it again
  MANY = 3, // this often
  WITHIN = 60, // in so many seconds is enough
  REST = 60, // and then there is peace for so long
  IDLE = 3, // seconds of standing still
  SLOW = 1.5 // metres a second that count as that
export const SOON = 1 // second in which two games that saw the same crash each say so
export function peace() {
  const by = new Map() // who has done it last, and when
  let until = -1e9,
    falls = [],
    slow = 0
  return {
    came: (t) => void ((until = Math.max(until, t + COMES)), (slow = 0)),
    rose: (t) => void (until = Math.max(until, t + RISES)),
    // `who` knocked you over, or you ran into them. It is the same for both.
    met: (t, who) => void by.set(who, t),
    fell(t) {
      falls = falls.filter((at) => t - at < WITHIN)
      falls.push(t)
      if (falls.length < MANY) return
      until = Math.max(until, t + REST)
      falls = []
    },
    knows: (t, who, within = SAME) => t - (by.get(who) ?? -1e9) < within,
    // The number of whoever leaves goes to somebody else.
    forget: (who) => void by.delete(who),
    step: (dt, speed) => void (slow = speed < SLOW ? slow + dt : 0),
    get still() {
      return slow > IDLE
    },
    over: (t) => t >= until,
  }
}
