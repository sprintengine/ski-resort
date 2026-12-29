// The sound of a steel edge that scrapes over hard ice. It is no recording. The edge catches and lets go many times a second, and never quite evenly.
// Each time it tears, that is a short dry burst of noise, and the ski rings with it like a thin board, too briefly for a tone. Between the
// bursts it hisses on. Nothing here needs a browser, so that a test can listen to it.
const SECONDS = 7,
  LOUD = 0.09, // on average, which is as much as the recordings have
  // Where the ski rings: hertz, how sharply, and how loudly.
  RINGS = [
    [640, 3, 0.6],
    [1750, 4, 0.8],
    [3100, 5, 1],
    [4700, 6, 0.8],
    [7300, 5, 0.3],
  ]
export function scrape(rate) {
  let seed = 7
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    d = new Float32Array(Math.floor(SECONDS * rate)),
    rings = RINGS.map(([hertz, sharp, loud]) => {
      const w = (2 * Math.PI * hertz) / rate,
        a = Math.sin(w) / (2 * sharp)
      return { b: (a / (1 + a)) * loud * 2, c: (-2 * Math.cos(w)) / (1 + a), e: (1 - a) / (1 + a), x1: 0, x2: 0, y1: 0, y2: 0 }
    })
  let burst = 0,
    next = 0,
    fade = 0,
    press = 0.7, // how hard the edge is pressed on the ice, which wanders
    to = 0.7,
    last = 0,
    dull = 0,
    sum = 0
  for (let i = 0; i < d.length; i++) {
    if (i >= next) {
      burst = press * (0.35 + 0.65 * dice())
      fade = Math.exp(-1 / (rate * (0.0025 + 0.006 * dice())))
      next = i + rate / (55 + 75 * dice())
      if (dice() < 0.12) to = 0.45 + 0.55 * dice()
    }
    press += ((to - press) * 6) / rate
    burst *= fade
    const white = dice() * 2 - 1,
      raw = white * (burst + 0.05 * press)
    let v = 0.12 * (raw - last) // the hiss, without anything low in it
    last = raw
    for (const r of rings) {
      const y = r.b * (raw - r.x2) - r.c * r.y1 - r.e * r.y2
      r.x2 = r.x1
      r.x1 = raw
      r.y2 = r.y1
      r.y1 = y
      v += y
    }
    dull += (v - dull) * (1 - Math.exp((-2 * Math.PI * 6500) / rate)) // above that it would only be static
    d[i] = Math.tanh(dull * 1.6)
    sum += d[i] ** 2
  }
  const level = LOUD / Math.sqrt(sum / d.length)
  for (let i = 0; i < d.length; i++) d[i] *= level
  return d
}
