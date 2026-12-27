// How rich the picture is, from the plainest to the richest. Nothing here loads anything, so a menu can show the lists.
// `sharp` is the most dots for each point of the page, and `least` is how far that may fall when frames come late. `grain` is how
// big the brush strokes are: half as big means four times as many. `close` turns on the coat of fine snow and the stone round you.
// `trees` is up to how many metres a tree has all of its strokes. Beyond that they get fewer and wider little by little, and the last ones
// go at `strokes` metres. Beyond `far` metres a tree is only a mark, because its boughs would be smaller than a dot there. `fine` paints the snow and the sky from pictures that are twice as fine,
// see fresco.js. `steady` mixes each picture with the ones before it, see steady.js.
// `over` is how many more dots than the screen has may be drawn, which are then blended into one. `many` is how many times as many
// strokes as usual a tree has close by, and up to `finest` metres its boughs stay round. `live` is how many of the other skiers hold themselves in
// a way of their own, `tracks` is how many pieces of track all of them leave behind, and you as well, `worn` is how many dots wide the pictures of the
// older tracks are, see wear.js, `near` stretches how far away
// their bodies are finely made, and `folds` is whether clothes have any. `houses` is how many metres away the finest shape of a house
// ends, or 0 where it is never drawn.
// `phone` is for a device that is held in the hands, and for a computer that cannot do more. `dots` is the most of them in a picture, and
// `spare` thins out the houses.
// Nobody gets it by the graphics card. headroom.js does that, and climbs to `hand` where there is room.
const FULL = { relief: 2, rays: 1, cast: 2048 }
// `relief` is how much depth the paint has: 1 lights its ridges, and 2 lets it throw shadows as well. `rays` is whether the sun
// throws beams through the haze, and `cast` is how many dots wide the picture is that gives the shadows of trees and houses a shape.
// All three are in daylight.js, and cost nothing where they are not named.
export const QUALITY = {
  phone: { sharp: 1, least: 0.5, grain: 1.4, close: false, trees: 11, strokes: 100, live: 3, tracks: 400, worn: 512, near: 0.25, houses: 0, folds: false, far: 150, spare: true, dots: 1.4e6 },
  hand: { sharp: 0.9, least: 0.5, grain: 1.3, close: false, trees: 15, strokes: 130, live: 5, tracks: 700, worn: 512, near: 0.4, houses: 0, folds: false, far: 190, dots: 1.8e6 },
  low: { sharp: 1, least: 0.55, grain: 1.25, close: false, trees: 20, strokes: 170, live: 10, tracks: 1200, worn: 1024, near: 0.5, houses: 0, folds: false, far: 240 },
  medium: { sharp: 1.25, least: 0.7, grain: 1.05, close: true, trees: 28, strokes: 200, live: 20, tracks: 2200, worn: 1024, near: 0.75, houses: 55, folds: true, far: 500 },
  high: { sharp: 1.5, least: 0.8, grain: 0.88, close: true, trees: 34, strokes: 220, live: 34, tracks: 3600, worn: 1024, near: 1, houses: 80, folds: true, far: 550 },
  very: { sharp: 2, least: 0.9, grain: 0.72, close: true, trees: 44, strokes: 260, live: 48, tracks: 5000, worn: 2048, near: 1.5, houses: 120, folds: true, far: 650, fine: true, steady: true, ...FULL },
  ultra: { sharp: 2.5, over: 2, least: 1, grain: 0.66, close: true, trees: 90, strokes: 700, many: 2, finest: 300, live: 64, tracks: 5000, worn: 2048, near: 2.2, houses: 200, folds: true, far: 1000, fine: true, steady: true, ...FULL },
}
// What the player wants of the light and the paint, on top of that. Whoever leaves it alone gets what comes with the quality.
export const LIGHTS = {
  auto: {},
  plain: { relief: 0, rays: 0, cast: 0 },
  paint: { relief: 2, rays: 0, cast: 0 },
  full: FULL,
}
// How big the player likes the strokes, on top of that. They are far enough apart to be told from each other at a glance. The fine ones
// cost three quarters as much again.
export const STROKES = { fine: 0.75, normal: 1, coarse: 2.1 }
// The one to begin with, from the name of the graphics card, which some browsers keep to themselves.
export const guess = (card = '', touch = false) =>
  touch || /swiftshader|llvmpipe/i.test(card)
    ? 'low'
    : /RTX [2-9]0[7-9]0|RTX [3-9]060 Ti|RX (6[89]|7[7-9]|90)\d\d/i.test(card)
      ? 'ultra'
      : /GTX|RTX|Radeon (RX|Pro)|Apple M\d+ (Pro|Max|Ultra)|\bArc\b/i.test(card)
        ? 'high'
        : 'medium'
// Everything about one choice. A name that nobody knows, such as one from a newer version, counts as the middle one.
export function choice(quality, strokes, light) {
  const tier = Object.hasOwn(QUALITY, quality) ? QUALITY[quality] : QUALITY.medium,
    size = Object.hasOwn(STROKES, strokes) ? STROKES[strokes] : 1
  return { ...tier, ...(Object.hasOwn(LIGHTS, light) && LIGHTS[light]), grain: tier.grain * size }
}

// The picture gets less sharp when frames come late, and sharper again once they have come in time for a while. `at` is how sharp
// it is now, `calm` counts the looks in a row at which all was well, and `wait` is how many of those it takes to try a step up.
// A step that turns out to be too much makes the next try wait four times as long, so that the picture does not swing to and fro where
// the player can see it.
export const LOOK = 2 // seconds between two looks
const STEP = 0.9,
  SOON = 4, // looks after a step up in which late frames are the fault of that step
  [FIRST, LAST] = [5, 640]
export const sharpness = (most, least) => ({ at: most, most, least: Math.min(least, most), calm: 0, wait: FIRST, tried: false })
// What comes after a look. `gap` is how many seconds there were between two frames, on average, and `limit` is the most frames in a
// second that the player allows, or 0 for as many as the screen shows. Nobody can tell a slow card from a slow screen by the time
// between frames, so it is never made less sharp to go faster than 60.
export function judge(s, gap, limit = 60) {
  const due = 1 / Math.min(limit || 60, 60),
    calm = gap < due * 1.1 ? s.calm + 1 : 0
  if (gap > due * 1.3)
    return s.at > s.least
      ? { ...s, at: Math.max(s.least, s.at * STEP), calm: 0, tried: false, wait: s.tried ? Math.min(LAST, s.wait * 4) : s.wait }
      : { ...s, calm: 0, tried: false }
  if (s.at < s.most && calm >= s.wait) return { ...s, at: Math.min(s.most, s.at / STEP), calm: 0, tried: true }
  const held = s.tried && calm >= SOON // the last step up was not too much, so the next one need not wait for long
  return { ...s, calm, tried: s.tried && !held, wait: held ? FIRST : s.wait }
}
