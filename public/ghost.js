// The best run that somebody has had, as a pale skier who does it again beside them. Five times a second it writes down where they were.
// x and z are from the first gate and in quarters of a metre, y in tenths, and the turn in thousandths, so a long run takes 8 kB or so.
const EVERY = 0.2,
  NEAR = 4, // steps in a metre
  KEY = 'ghosts'
const browser = {
  getItem: (k) => globalThis.localStorage.getItem(k),
  setItem: (k, v) => globalThis.localStorage.setItem(k, v),
}

export function recorder([x, z]) {
  const out = []
  let next = 0
  return {
    // `t` is the time of the run, and `yaw` the way that the skis point.
    add(t, p, yaw) {
      for (; next <= t; next += EVERY)
        out.push(
          Math.round((p.x - x) * NEAR),
          Math.round((p.z - z) * NEAR),
          Math.round(p.y * 10),
          Math.round(Math.atan2(Math.sin(yaw), Math.cos(yaw)) * 1000),
        )
    },
    done: () => Int16Array.from(out),
  }
}
// Where it was at a time: { x, y, z, yaw, lean }, or null once the run is over.
export function player([x, z], data) {
  const n = data.length / 4,
    at = (i, k) => data[Math.max(0, Math.min(n - 1, i)) * 4 + k],
    turn = (i) => {
      const d = (at(i + 1, 3) - at(i, 3)) / 1000
      return Math.atan2(Math.sin(d), Math.cos(d))
    }
  return (t) => {
    const s = t / EVERY,
      i = Math.floor(s),
      f = s - i
    if (!(t >= 0) || i >= n - 1) return null
    const mix = (k) => at(i, k) + (at(i + 1, k) - at(i, k)) * f,
      bend = (turn(i - 1) + 2 * turn(i) + turn(i + 1)) / 4 / EVERY,
      speed = Math.hypot(at(i + 1, 0) - at(i, 0), at(i + 1, 1) - at(i, 1)) / NEAR / EVERY
    return {
      x: x + mix(0) / NEAR,
      y: mix(2) / 10,
      z: z + mix(1) / NEAR,
      yaw: at(i, 3) / 1000 + turn(i) * f,
      lean: Math.max(-1, Math.min(1, (bend * speed) / 12)),
    }
  }
}

/* ---------- where they are kept ---------- */
const pack = (a) => btoa(Array.from(new Uint8Array(a.buffer), (b) => String.fromCharCode(b)).join(''))
const unpack = (s) => new Int16Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer)
const read = (store) => {
  try {
    const all = JSON.parse(store.getItem(KEY))
    return Array.isArray(all) ? all : []
  } catch {
    return []
  }
}
// Every one has a name, the version of the course and its time, and the oldest come first. They stay on this computer: they are far
// bigger than the times, and a time never has to give way to one.
export function keep(name, version, t, data, store = browser) {
  const all = read(store).filter((g) => g.name !== name)
  all.push({ name, version, t, data: pack(data) })
  while (all.length) {
    try {
      store.setItem(KEY, JSON.stringify(all))
      return true
    } catch {
      all.shift() // there is no more room, so the oldest goes
    }
  }
  return false
}
// `t` is the best time, and a ghost of any other run is not shown.
export function find(name, version, t, store = browser) {
  const g = read(store).find((g) => g.name === name)
  try {
    return g && g.version === version && Math.abs(g.t - t) < 0.001 ? unpack(g.data) : null
  } catch {
    return null
  }
}
