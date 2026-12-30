// How much snow the skis throw, how far, and where a skier goes who has somebody behind them. splash.js paints where it lands. It is only for
// the test slope, see README.md, and nothing here needs a browser.
const G = 9.81,
  { abs, cos, exp, max, min, PI, sin, sqrt } = Math,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x))

export const HIGHEST = 2.2 // metres that nothing gets above, however fast
// How much of what is pushed flies: deep snow is loose, a groomed run is packed, slush is heavy and ice gives next to nothing.
export const loose = ({ deep = 0, ice = 0, slush = 0 }) => (deep + (1 - deep) * 0.24) * (1 - 0.92 * ice) * (1 - 0.45 * slush)
// How high the snow goes, in metres. A turn pushes on the snow with the speed times how fast it comes round, and the snow leaves the faster the
// faster the skis are, so twice the speed round the same bend gives eight times as much. A skid goes by the square of how fast the skis slide
// sideways, as the energy of anything that moves does. Straight on, the skis only part deep snow, which is the `bow`.
export function energy({ speed, bend, slide, snow }) {
  const turn = 0.0046 * abs(bend) * speed * speed,
    skid = 0.024 * slide * slide,
    much = loose(snow) * (turn + skid)
  return { out: HIGHEST * (1 - exp(-much / HIGHEST)), bow: 0.13 * (snow.deep || 0) * clamp(speed / 14, 0, 1.6) ** 2 }
}
// What is thrown up that high is down again after this many seconds.
export const lasts = (high) => 2 * sqrt((2 * max(high, 0.02)) / G)
// And the furthest of it lies this many metres to the side of the skis.
export const reach = (high) => min(4, 0.25 + 2.7 * sqrt(max(0, high)))

// Somebody who skis in front of you, in even turns. `gap` is how many metres they are ahead, and they go so fast that it stays about the same.
export const AHEAD = 10
const LONG = 50 // metres for a pair of turns
export const leader = (x, z) => ({ mid: x, z, x, at: 0, wide: 0, speed: 0, yaw: 0, bend: 0 })
export function lead(o, dt, mine, gap) {
  const wants = clamp(mine + (AHEAD - gap) * 0.7, 0, 34)
  o.speed += (wants - o.speed) * (1 - exp(-dt * 2.5))
  const k = (2 * PI) / LONG,
    // Nobody can pull harder than this into a turn, so the turns get narrower with the speed.
    wide = min(5, 13 / max(0.1, (k * o.speed) ** 2))
  o.wide += (wide - o.wide) * (1 - exp(-dt * 1.2))
  const slope = o.wide * k * cos(o.at * k),
    down = (o.speed * dt) / sqrt(1 + slope * slope),
    x = o.x
  o.at += down
  o.z += down
  o.x = o.mid + o.wide * sin(o.at * k)
  const yaw = Math.atan2(o.x - x, max(1e-6, down))
  if (dt > 0 && down > 1e-4) {
    o.bend = clamp((yaw - o.yaw) / dt, -4, 4)
    o.yaw = yaw
  }
  return o
}
