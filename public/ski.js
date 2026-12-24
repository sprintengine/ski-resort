// How a skier moves. Nothing here draws or makes a sound, so it can be tested on its own.
import * as THREE from 'three'
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const G = 9.81

export const newSkier = (x, z, world) => ({
  p: V(x, world.height(x, z), z),
  v: V(0, 0, 2),
  yaw: 0,
  n: V(0, 1, 0),
  edge: 0, // how far the skis are tipped over, from -1 to 1
  slip: 0, // 0 is a clean carve, 1 is fully sideways
  side: 0, // sideways speed over the snow
  mode: 'glide',
  air: false,
  airTime: 0,
  top: 0,
  tuck: false,
  charge: 0,
  plough: 0,
  poling: 0,
  stride: 0,
  time: 0,
  released: -9,
  landed: -9,
  landHit: 0,
  piste: 1,
})

// `input` holds turn (from -1 to 1, left is positive), forward, back and tuck.
// `emit(name, strength, cause)` hears about landings, boosts, hops, pole plants and crashes.
export function step(me, input, world, dt, emit = () => {}) {
  me.time += dt
  const { turn, forward, back, tuck } = input
  const { p, v } = me
  let speed = v.length()
  const letGo = me.tuck && !tuck
  if (letGo) me.released = me.time
  if (tuck) me.charge = Math.min(1, me.charge + dt * 2.6)
  me.tuck = tuck
  me.piste = world.piste(p.x, p.z)
  me.poling = Math.max(0, me.poling - dt * 4)
  me.mode = back ? (turn ? 'stop' : 'plough') : !turn ? 'glide' : forward && speed > 4.5 ? 'carve' : 'slide'
  me.plough += ((me.mode === 'plough' ? 1 : 0) - me.plough) * ease(8, dt)

  me.top = me.air ? Math.max(me.top, p.y) : p.y // how high this jump has been
  if (me.air) {
    me.airTime += dt
    me.yaw += turn * 1.6 * dt
    me.edge += (turn * 0.3 - me.edge) * ease(4, dt)
    v.y -= G * dt
    v.multiplyScalar(1 - (tuck ? 0.0012 : 0.0032) * speed * dt)
  } else onSnow()

  p.addScaledVector(v, dt)
  p.x = clamp(p.x, -1000, 1000)
  p.z = clamp(p.z, -850, 990)

  const wall = world.wall(p, 0.4)
  if (wall) {
    const into = -v.dot(wall)
    if (into > 5) return emit('crash', into, 'wall')
    if (into > 0) v.addScaledVector(wall, into)
  }

  const y = world.height(p.x, p.z)
  // The snow lets go of you when it drops away faster than you can fall. Bent knees soak up part of the bump.
  const clearBy = (t) => p.y + v.y * t - (G * t * t) / 2 - world.height(p.x + v.x * t, p.z + v.z * t)
  if (me.air) {
    // Tucked knees lift the skis, so they meet the snow later and further down the hill.
    const m = V(...world.normal(p.x, p.z))
    const hit = -v.dot(m)
    if (p.y + (tuck ? 0.5 : 0) <= y && hit < 0) p.y = Math.max(p.y, y)
    else if (p.y + (tuck ? 0.5 : 0) <= y) {
      p.y = y
      me.air = false
      if (hit > 12.5) return emit('crash', hit, 'fall')
      v.addScaledVector(m, hit)
      v.multiplyScalar(1 - clamp(hit * 0.018, 0, 0.25))
      me.landed = me.time
      me.landHit = hit
      if (me.airTime > 0.25) emit('land', hit)
    }
  } else if (p.y > y + (tuck ? 0.16 : 0.05) || (speed > 4 && clearBy(0.15) > (tuck ? 0.4 : 0.07) && clearBy(0.05) > 0)) {
    me.air = true
    me.airTime = 0
  } else p.y = y
  me.n.lerp(me.air ? V(0, 1, 0.12).normalize() : V(...world.normal(p.x, p.z)), ease(me.air ? 1.5 : 14, dt)).normalize()

  function onSnow() {
    const n = V(...world.normal(p.x, p.z))
    const heading = Math.atan2(v.x, v.z)
    const grip = mix(8.5, 14, me.piste) * (tuck ? 1.12 : 1)
    const quick = smooth(4, 22, speed)
    let wantSlip = 0
    if (me.mode === 'carve') {
      // The edge tips further over the longer you hold the turn, and the arc tightens with it.
      me.edge += (turn - me.edge) * ease(1.7, dt)
      const radius = 15 / Math.max(0.05, Math.abs(me.edge)) ** 1.2
      // Asking for more than the snow can hold makes the edge let go.
      wantSlip = smooth(grip, grip * 1.45, (speed * speed) / radius)
      me.yaw += Math.sign(me.edge) * Math.min(speed / radius, 2.2) * dt * (1 + me.slip * 0.25)
    } else if (me.mode === 'stop') {
      me.edge += (turn - me.edge) * ease(9, dt)
      wantSlip = 1
      if (speed > 1) me.yaw += clamp(wrap(heading + Math.sign(turn) * 1.4 - me.yaw), -5.5 * dt, 5.5 * dt)
      else me.yaw += turn * 1.8 * dt
    } else {
      me.edge += (turn * 0.5 - me.edge) * ease(6, dt)
      if (speed < 3) me.yaw += turn * 2.5 * dt
      else if (turn) {
        // A drift: the tails swing round until the skis are well across the way you are going, and further at speed.
        wantSlip = mix(0.75, 1, quick)
        me.yaw += clamp(wrap(heading + turn * mix(0.85, 1.25, quick) - me.yaw) * 12, -3.6, 3.6) * dt
      }
      // Letting go brings the tails back in behind you, while the edges take hold again.
      else me.yaw += wrap(heading - me.yaw) * ease(2.5 * me.slip, dt)
    }
    me.slip += (wantSlip - me.slip) * ease(wantSlip > me.slip ? 5 : 3.5, dt)

    const f = V(Math.sin(me.yaw), 0, Math.cos(me.yaw))
    f.addScaledVector(n, -f.dot(n)).normalize()
    v.addScaledVector(n, -v.dot(n))
    v.addScaledVector(V(0, -G, 0).addScaledVector(n, G * n.y), dt)

    // The edges turn sideways speed into forward speed. A clean carve keeps nearly all of it.
    const along = v.dot(f)
    const lat = v.clone().addScaledVector(f, -along)
    me.side = lat.length()
    if (me.mode !== 'stop' || speed < 1) {
      // They take a moment to do it, so the tails of the skis swing out wide of the turn.
      const bite = ease(speed < 1.4 ? 18 : mix(mix(13, mix(2.8, 2.2, quick), Math.abs(me.edge)), 0.85, me.slip), dt)
      v.addScaledVector(lat, -bite)
      const kept = Math.hypot(along, me.side) - Math.hypot(along, me.side * (1 - bite))
      v.addScaledVector(f, Math.sign(along || 1) * kept * mix(0.97, 0.88, me.slip))
    }
    if (along < 0) v.addScaledVector(f, -along * ease(5, dt))

    speed = v.length()
    let drag = mix(0.085, 0.035, me.piste) * G + (tuck ? 0.0028 : 0.005) * speed * speed
    drag += me.plough * 6.5 + (me.mode === 'stop' ? 11 : 0)
    if (speed > 0.001) v.multiplyScalar(Math.max(0, 1 - (drag * dt) / speed))

    // Pushing with the poles: quick enough on the flat, and slow work uphill.
    const uphill = Math.max(0, f.y)
    const cruise = Math.max(1, 4.2 - 10 * uphill)
    if (forward && v.dot(f) < cruise) {
      const before = Math.floor(me.stride)
      me.stride += dt / 1.05
      if (Math.floor(me.stride) !== before) emit('pole', 1)
      me.poling = Math.min(1, me.poling + dt * 9)
      v.addScaledVector(f, (G * uphill + 0.4 + 5 * Math.max(0, Math.sin((me.stride % 1) * Math.PI * 2))) * dt)
    }

    // Standing up out of a crouch. Down the back of a bump it drives you on, and anywhere else it is a hop.
    const fresh = me.time - me.released < 0.22 && me.time - me.landed < 0.25 && me.landHit > 0
    if (letGo || fresh) {
      const d = V(v.x, 0, v.z).normalize()
      const fall = (r) => (world.height(p.x - d.x * r, p.z - d.z * r) - world.height(p.x + d.x * r, p.z + d.z * r)) / (2 * r)
      const good = clamp((fall(1.5) - fall(14) + 0.03) / 0.22, 0, 1)
      const power = Math.max(me.charge, 0.35)
      if (good > 0.15 && speed > 3) {
        const push = (1.5 + 2.8 * power) * good + me.landHit * 0.5
        v.addScaledVector(v.clone().normalize(), push)
        emit('boost', push)
      } else if (letGo) {
        v.addScaledVector(n, 1.2 + 3.6 * power)
        p.y += 0.06
        me.air = true
        me.airTime = 0
        emit('hop', power)
      }
      me.charge = 0
      me.landHit = 0
    }
    if (me.time - me.landed > 0.25) me.landHit = 0
  }
}

// Follows a run, for the scene behind the title.
export function autopilot(me, run) {
  const { p, v } = me,
    q = run.pts,
    speed = v.length()
  let best = 1e9,
    at = 0
  for (let i = 0; i < q.length; i++) {
    const d = (q[i][0] - p.x) ** 2 + (q[i][1] - p.z) ** 2
    if (d < best) {
      best = d
      at = i
    }
  }
  const a = q[Math.min(q.length - 1, at + Math.round(8 + speed * 0.6))]
  const off = wrap(Math.atan2(a[0] - p.x, a[1] - p.z) + Math.sin(me.time * 0.8) * 0.3 - me.yaw)
  const limit = clamp((150 / Math.max(25, speed * speed)) ** 0.83, 0, 1)
  return {
    turn: clamp(off * 2.5, -limit, limit),
    forward: speed < 19,
    back: speed > 21,
    tuck: me.air && v.y > -4,
    done: at > q.length - 60,
  }
}
