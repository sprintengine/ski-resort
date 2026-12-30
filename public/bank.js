// How much snow the skis throw, and how far. thrown.js paints where it lands. Nothing here needs a browser.
const G = 9.81,
  { abs, exp, max, min, sqrt } = Math,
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
