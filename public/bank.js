// How much snow the skis throw, and how far. thrown.js paints where it lands. Nothing here needs a browser.
const G = 9.81,
  { abs, exp, max, min, sqrt } = Math,
  smooth = (a, b, v) => ((v = min(1, max(0, (v - a) / (b - a)))), v * v * (3 - 2 * v))

export const HIGHEST = 2.2 // metres that nothing gets above, however fast
// How much of what is pushed flies: deep snow is loose, a groomed run is packed, slush is heavy and ice gives next to nothing.
export const loose = ({ deep = 0, ice = 0, slush = 0 }) => (deep + (1 - deep) * 0.24) * (1 - 0.92 * ice) * (1 - 0.45 * slush)
// How big a turn is, from 0 to 1. Skis that are only tipped over cut through the snow and throw nothing, however fast they go: an edge pushes with
// up to about 10 metres a second every second then, and hardly slides. A turn with all of the stick lets the skis slide, and with the brake
// they slide a lot and push two or three times as hard. The people of the crowd never do either, so of theirs the hardest count, by half.
export function big({ speed, bend, slide, snow, crowd = false }) {
  const push = abs(bend) * speed,
    deep = snow.deep || 0, // it holds the whole ski, which slides less there
    skid = smooth(0.2 - 0.1 * deep, 0.45 - 0.15 * deep, slide / max(speed, 3))
  return max(skid, smooth(13 - 2.5 * deep, 24 - 7 * deep, push), crowd ? 0.5 * smooth(5.5, 8.5, push) : 0)
}
// How high the snow goes, in metres. A turn pushes on the snow with the speed times how fast it comes round, and the snow leaves the faster the
// faster the skis are, so twice the speed round the same bend gives eight times as much. A skid goes by the square of how fast the skis slide
// sideways, as the energy of anything that moves does. All of that only counts as far as the turn is a big one.
export function energy(turn) {
  const { speed, bend, slide, snow } = turn,
    much = loose(snow) * (0.0046 * abs(bend) * speed * speed + 0.024 * slide * slide)
  return HIGHEST * (1 - exp(-much / HIGHEST)) * big(turn)
}
// What is thrown up that high is down again after this many seconds.
export const lasts = (high) => 2 * sqrt((2 * max(high, 0.02)) / G)
// And the furthest of it lies this many metres to the side of the skis.
export const reach = (high) => min(4, 0.25 + 2.7 * sqrt(max(0, high)))
