// How rich the picture is, from the plainest to the richest. Nothing here loads anything, so a menu can show the lists.
// `sharp` is the most dots for each point of the page, and `least` is how far that may fall when frames come late. `close` turns on the coat of fine snow and the stone round you.
// `wood` is the part of the trees that is drawn far away, where a wood hides most of them anyway. It is all of them unless it says so.
// `trees` is up to how many metres a tree has all of its strokes. Beyond that they get fewer and wider little by little, and the last ones
// go at `strokes` metres. Beyond `far` metres a tree is only a mark, because its boughs would be smaller than a dot there. `fine` paints the snow and the sky from pictures that are twice as fine,
// see fresco.js. `steady` mixes each picture with the ones before it, see steady.js.
// `over` is how many more dots than the screen has may be drawn, which are then blended into one. A card gets
// them a few at a time, for as long as it keeps up. `many` is how many times as many
// strokes as usual a tree has close by, and up to `finest` metres its boughs stay round. `live` is how many of the other skiers hold themselves in
// a way of their own, `tracks` is how many pieces of track all of them leave behind, and you as well, `worn` is how many dots wide the pictures of the
// older tracks are, see wear.js, `near` stretches how far away
// their bodies are finely made, and `folds` is whether clothes have any. `houses` is how many metres away the finest shape of a house
// ends, or 0 where it is never drawn.
// `wilds` is how many grids of simple trees stand on the far slopes: one ends 2.4 km away, two at 4.8 km, and three at almost 10 km.
// `phone` is for a device that is held in the hands, and for a computer that cannot do more. `dots` is the most of them in a picture, and
// `spare` thins out the houses.
// Nobody gets it by the graphics card. headroom.js does that, and climbs to `hand` where there is room.
const FULL = { relief: 2, rays: 1, cast: 2048, span: 150 }
// What film.js does to the finished picture. `vignette` is its dark corners, and costs next to nothing. `ao` is the shade where things meet, and `bloom` the light that
// spills over from what is bright. Some more are only for whoever chooses them, because not everybody likes them: `dof` is sharp at one distance only,
// `motion` smears what goes past, `fringe` bends the colours apart, `film` has a grain, `crisp` makes every edge clearer, `flare` is the sun in the glass of the
// lens, and `grade` is one of GRADES there. `deep` lets light seep through the snow, see paint.js, and `aniso` is how many looks the card takes at a stroke that lies flat.
// `ice` gives ice a hard shine and fine scratches, see ice.js.
const LOOKS = { vignette: true, ao: true, bloom: true, deep: true, ice: true }
// `relief` is how much depth the paint has: 1 lights its ridges, and 2 lets it throw shadows as well. `rays` is whether the sun
// throws beams through the haze, and `cast` is how many dots wide the picture is that gives the shadows of trees and houses a shape.
// `span` is how many metres of the ground that picture covers, with you in the middle, and `thick` is how high the ridges of the paint are.
// `flow` lets every shadow creep along with the sun, where it otherwise takes a step now and then.
// All three are in daylight.js, and cost nothing where they are not named.
// `peak` is how many cells of the finer map of a famous mountain lie side by side, see fresco.js. Phones and tablets do without it.
export const QUALITY = {
  phone: { sharp: 1, least: 0.5, close: false, trees: 11, wood: 0.7, strokes: 100, live: 3, tracks: 400, worn: 512, near: 0.25, houses: 0, folds: false, far: 150, spare: true, dots: 1.4e6 },
  hand: { sharp: 0.9, least: 0.5, close: false, trees: 15, wood: 0.7, strokes: 130, live: 5, tracks: 700, worn: 512, near: 0.4, houses: 0, folds: false, far: 190, dots: 1.8e6 },
  low: { sharp: 1, least: 0.55, close: false, trees: 24, wood: 0.75, strokes: 180, live: 10, tracks: 1200, worn: 1024, near: 0.5, houses: 0, folds: false, far: 240, peak: 96 },
  medium: { sharp: 1.25, least: 0.7, close: true, trees: 34, wood: 0.9, strokes: 215, live: 20, tracks: 2200, worn: 1024, near: 0.75, houses: 55, folds: true, far: 500, peak: 160, vignette: true, ice: true },
  high: { sharp: 1.5, least: 0.8, close: true, trees: 42, strokes: 255, live: 34, tracks: 3600, worn: 1024, near: 1, houses: 80, folds: true, wilds: 1, far: 550, peak: 224, steady: true, flow: true, vignette: true, ice: true },
  very: { sharp: 2, least: 0.9, close: true, trees: 44, strokes: 260, live: 48, tracks: 5000, worn: 2048, near: 1.5, houses: 120, folds: true, wilds: 2, far: 650, peak: 288, fine: true, steady: true, flow: true, aniso: 4, ...LOOKS, ...FULL },
  ultra: { sharp: 2.5, over: 2, least: 1, close: true, trees: 90, strokes: 700, many: 2, finest: 300, live: 64, tracks: 5000, worn: 2048, near: 2.2, houses: 200, folds: true, wilds: 3, far: 1000, peak: 384, fine: true, steady: true, flow: true, aniso: 8, ...LOOKS, ...FULL, cast: 4096, span: 320, thick: 1.5 },
}
// What Ultra goes back to on a card that cannot draw it, even with the fewest dots.
const { trees, strokes, near, houses, far, wilds, peak } = QUALITY.very
export const EASED = { trees, strokes, near, houses, far, wilds, peak, many: 1, finest: 0, over: undefined, cast: FULL.cast, span: FULL.span }
// What the player wants of the light and the paint, on top of that. Whoever leaves it alone gets what comes with the quality.
export const LIGHTS = {
  auto: {},
  plain: { relief: 0, rays: 0, cast: 0 },
  paint: { relief: 2, rays: 0, cast: 0 },
  full: FULL,
}
// How big the player likes the strokes, on top of that. They are far enough apart to be told from each other at a glance.
export const STROKES = { normal: 1, coarse: 1.5 }
// How big the brush strokes are before that. It is the same for every choice, because the whole game is meant to look painted, and
// small ones show that the snow is made of the same few strokes over and over.
export const GRAIN = 1.4
// The one to begin with, from the name of the graphics card, which some browsers keep to themselves.
export const guess = (card = '', touch = false) =>
  touch || /swiftshader|llvmpipe/i.test(card)
    ? 'low'
    : /RTX [2-9]0[7-9]0|RTX [3-9]060 Ti|RX (6[89]|7[7-9]|90)\d\d/i.test(card)
      ? 'ultra'
      : /GTX|RTX|Radeon (RX|Pro)|Apple M\d+ (Pro|Max|Ultra)|\bArc\b/i.test(card)
        ? 'high'
        : 'medium'
// The parts of a quality that a player can choose one by one. Some have the same steps as the qualities, and take what it says there.
// Others are one value `of` a quality, and `from` lists what it can be. The rest are on or off, and `on` is what they add. options.js has the words for them.
export const STEPS = ['low', 'medium', 'high', 'very', 'ultra']
export const PARTS = {
  trees: { keys: ['trees', 'wood', 'strokes', 'many', 'finest'] },
  far: { keys: ['far', 'wilds', 'peak'] },
  houses: { keys: ['houses'] },
  people: { keys: ['near', 'live'] },
  tracks: { keys: ['tracks', 'worn'] },
  shapes: { keys: ['cast', 'span'], steps: ['low', 'very', 'ultra'] },
  snow: { on: { close: true } },
  folds: { on: { folds: true } },
  fine: { on: { fine: true } },
  aniso: { of: 'aniso', from: [2, 4, 8, 16] },
  paint: { on: { relief: 2, thick: 1.5 } },
  deep: { on: { deep: true } },
  ice: { on: { ice: true } },
  ao: { on: { ao: true } },
  rays: { on: { rays: 1 } },
  flow: { on: { flow: true } },
  steady: { on: { steady: true } },
  over: { on: { over: 2, sharp: 2.5 } },
  vignette: { on: { vignette: true } },
  bloom: { on: { bloom: true } },
  grade: { of: 'grade', from: ['none', 'warm', 'cool', 'vivid', 'soft', 'mono'] },
  dof: { on: { dof: true } },
  motion: { on: { motion: true } },
  flare: { on: { flare: true } },
  fringe: { on: { fringe: true } },
  film: { on: { film: true } },
  crisp: { on: { crisp: true } },
}
const PLAIN = { sharp: 2, least: 0.8, close: false, folds: false }
export function custom(picks) {
  const all = { ...PLAIN }
  for (const [part, { keys, on, of, from: list }] of Object.entries(PARTS)) {
    const pick = picks[part]
    if (on) pick && Object.assign(all, on)
    else if (of) list.indexOf(pick) > 0 && (all[of] = pick) // the first one is what there is without it
    else {
      const from = QUALITY[Object.hasOwn(QUALITY, pick) ? pick : 'medium']
      for (const k of keys) if (k in from) all[k] = from[k]
    }
  }
  return all
}
// What each part is in one of the qualities, to begin with that and change it. A weaker one than the first step counts as that.
export function picksOf(quality) {
  const name = quality === 'phone' || quality === 'hand' ? 'low' : Object.hasOwn(QUALITY, quality) ? quality : 'medium',
    tier = QUALITY[name]
  return Object.fromEntries(
    Object.entries(PARTS).map(([part, { on, of, from, steps = STEPS }]) => [
      part,
      of ? (tier[of] ?? from[0]) : on ? !!tier[Object.keys(on)[0]] : steps.findLast((s) => STEPS.indexOf(s) <= STEPS.indexOf(name)),
    ]),
  )
}
// Everything about one choice. Whoever wants all of the light keeps what a quality has more of than that. A name that nobody knows, such as one from a newer version, counts as the middle one.
// `picks` are what somebody has chosen part by part, which counts for `custom`.
export function choice(quality, strokes, light, picks) {
  const own = quality === 'custom' && picks,
    tier = own ? custom(picks) : Object.hasOwn(QUALITY, quality) ? QUALITY[quality] : QUALITY.medium,
    size = Object.hasOwn(STROKES, strokes) ? STROKES[strokes] : 1
  return { ...tier, ...(!own && !(light === 'full' && tier.cast) && Object.hasOwn(LIGHTS, light) && LIGHTS[light]), grain: GRAIN * size }
}

// The picture gets less sharp when frames come late, and sharper again once they have come in time for a while. `at` is how sharp
// it is now, `calm` counts the looks in a row at which all was well, and `wait` is how many of those it takes to try a step up.
// A step that turns out to be too much makes the next try wait four times as long, so that the picture does not swing to and fro where
// the player can see it.
export const LOOK = 2 // seconds between two looks
const STEP = 0.9,
  SOON = 4, // looks after a step up in which late frames are the fault of that step
  LATE = 3, // looks in a row at which frames come a little late, before that counts as too much
  DEEP = 0.6, // the most that is taken away after one look
  [FIRST, LAST] = [5, 640]
// It begins at `at`, and has to earn whatever is above that.
// Every step is seen for a moment, because the whole picture is made anew. So `step` makes them bigger, and fewer, where there is a long way up.
export const sharpness = (most, least, at = most, step = STEP) => ({ at: Math.min(at, most), most, least: Math.min(least, most), step, calm: 0, late: 0, wait: FIRST, tried: false })
// What comes after a look. `gap` is how many seconds there were between two frames, on average, and `limit` is the most frames in a
// second that the player allows, or 0 for as many as the screen shows. Nobody can tell a slow card from a slow screen by the time
// between frames, so it is never made less sharp to go faster than 60.
export function judge(s, gap, limit = 60) {
  const due = 1 / Math.min(limit || 60, 60),
    calm = gap < due * 1.1 ? s.calm + 1 : 0,
    late = calm ? 0 : s.late + 1
  // A step up that makes any frame late was too much, and so was one that costs a fast screen some of the frames that it had until then.
  // Otherwise a little late has to last for a while.
  const worse = s.tried && gap > s.before * 1.12 && gap > 1.05 / (limit || 1e3)
  if (gap > due * 1.3 || (late && s.tried) || late >= LATE || worse) {
    // A card that is far too slow gets there in a few looks, and not in a minute.
    const step = gap > due * 2 ? Math.max(DEEP, Math.sqrt(due / gap)) : s.tried ? s.step : STEP
    return s.at > s.least
      ? { ...s, at: Math.max(s.least, s.at * step), calm: 0, late: 0, tried: false, wait: s.tried ? Math.min(LAST, s.wait * 4) : s.wait }
      : { ...s, calm: 0, late: 0, tried: false }
  }
  if (s.at < s.most && calm >= s.wait) return { ...s, at: Math.min(s.most, s.at / s.step), calm: 0, late: 0, tried: true, before: gap }
  const held = s.tried && calm >= SOON // the last step up was not too much, so the next one need not wait for long
  return { ...s, calm, late, tried: s.tried && !held, wait: held ? FIRST : s.wait }
}
// Whether even the least sharp picture comes far too late.
export const heavy = (s, gap, limit = 60) => s.at <= s.least && gap > 1.5 / Math.min(limit || 60, 60)
