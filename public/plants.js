// When a skier plants a pole. A turn on a steep run begins with a reach forward and down the hill: the pole on the inside of the turn touches the
// snow, and the weight comes forward over the skis with it. This only watches how somebody skis and changes nothing about it. The pose is in riders.js.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const REACH = 0.17, // seconds until the tip is in the snow
  BACK = 0.36, // and from when it comes out until the hand is where it was
  STANDS = 1.15, // metres that they ski past it while it stands there
  LEAST = 0.12, // a plant that would be smaller than this is none
  AGAIN = 0.7 // seconds until the same pole is planted for another turn to that side

// How much the ground asks for it, from 0 to 1: `steep` for the hill as a whole and `bumpy` for moguls.
export function asks(height, x, z) {
  const [dx, dz] = [(height(x - 12, z) - height(x + 12, z)) / 24, (height(x, z - 12) - height(x, z + 12)) / 24],
    slope = Math.hypot(dx, dz) || 1e-6
  // Half way up a bump the ground is as straight as a plank, so the place a few metres down the hill counts as well.
  let hollow = 0
  for (const far of [0, 3 / slope]) {
    const [u, w] = [x + dx * far, z + dz * far],
      here = height(u, w)
    for (const [a, b] of [[3, 0], [0, 3], [2.1, 2.1], [2.1, -2.1]])
      hollow = Math.max(hollow, Math.abs((height(u + a, w + b) + height(u - a, w - b)) / 2 - here))
  }
  return { steep: smooth(0.16, 0.5, slope), bumpy: smooth(0.12, 0.45, hollow) }
}

// The two poles of one skier, the right one first. `t` goes from 0, where the hand sets off, to 1, where the tip touches the snow, to 2, where it
// comes out, and to 3, where the hand is back. `much` is how far they reach and lean.
export const newPlants = () => ({ poles: [0, 1].map(() => ({ t: 3, much: 0, to: 0, ago: 9 })), side: 0, flick: 0, on: false })
const beginsAt = (pole) => pole.t >= 2 && pole.ago > (pole.t < 3 ? 0.35 : AGAIN)
//   turn     which way they steer, from -1 to 1, and positive to the left
//   flick    seconds that are left of a flick of the tails, and `sharp` more than 0 in a very sharp turn
//   carves   whether it is a long carve, which needs no pole
//   free     whether they have their hands free and ski forwards on the snow
export function plant(plants, { x, z, speed, turn, flick = 0, sharp = 0, carves = false, free = true }, height, dt) {
  const side = Math.abs(turn) > 0.3 ? Math.sign(turn) : 0,
    flicked = flick > plants.flick,
    turns = side && side !== plants.side
  plants.flick = flick
  plants.side = side
  if (free && speed > 2 && (turns || flicked)) {
    // A flick is seen a moment after the key, which may be up again by then.
    const to = side || plants.last,
      { steep, bumpy } = asks(height, x, z),
      ground = Math.max(steep, bumpy),
      hard = sharp ? 1 : flicked ? 0.55 + 0.45 * ground : ground * (carves ? 0.35 : 1),
      much = hard * smooth(2, 4.5, speed),
      pole = to && plants.poles[to > 0 ? 1 : 0]
    if (pole && much > LEAST) {
      if (beginsAt(pole)) Object.assign(pole, { t: 0, ago: 0, to: much })
      else if (pole.t < 2) pole.to = Math.max(pole.to, much) // the second tap of a flick makes more of what the first one began
    }
  }
  if (side) plants.last = side
  plants.on = false
  for (const pole of plants.poles) {
    pole.ago += dt
    if (pole.t >= 3) continue
    if (!free) pole.to = 0
    pole.much += (pole.to - pole.much) * (1 - Math.exp(-18 * dt))
    let left = dt
    while (left > 0 && pole.t < 3) {
      const part = Math.floor(pole.t),
        long = part === 0 ? REACH : part === 1 ? clamp(STANDS / Math.max(speed, 0.1), 0.08, 0.3) : BACK,
        go = Math.min(left, (part + 1 - pole.t) * long)
      pole.t = go < left ? part + 1 : Math.min(part + 1, pole.t + go / long)
      left -= Math.max(go, 1e-6)
    }
    if (pole.t >= 3) pole.much = 0
    else plants.on = true
  }
  return plants.on ? plants.poles : undefined
}
