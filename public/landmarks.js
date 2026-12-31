// What people come to see on each mountain, besides the skiing: the wall over the Mournes, towers, chapels, statues and crosses. Each one
// stands where it does in the real world, as tools/landmarks.py finds it, and monuments.js draws it. A new mountain gets its own list here or
// in its extra.json, and nothing else has to know. Nothing in this file draws.
// `yaw` turns a thing about the upright as three.js does it. At 0 its front looks north, towards negative z.
const { PI, abs, atan2, cos, hypot, max, min, sin } = Math

export const LANDMARKS = {
  // This mountain is made up, and so are these. Somebody has left their things behind.
  home: [
    { id: 'brush', kind: 'brush', x: 415, z: 395, yaw: 0.5 },
    { id: 'frame', kind: 'frame', x: 43, z: 336, yaw: 0 },
    { id: 'tube', kind: 'tube', x: -155, z: 880, yaw: 0.9 },
  ],
  donard: [
    // The wall joins the three towers. The one on Slieve Donard lost its roof in the 1950s, when the map makers put their pillar on it.
    { id: 'donard-tower', kind: 'tower', x: 1385, z: -714, yaw: 0.3, pillar: true },
    { id: 'commedagh-tower', kind: 'tower', x: 63, z: -1550, yaw: 0.1 },
    { id: 'meelmore-tower', kind: 'tower', x: -3790, z: -1868, yaw: 0.25 },
    { id: 'great-cairn', kind: 'cairn', x: 1366, z: -733, r: 6.5, h: 1.3 },
    { id: 'lesser-cairn', kind: 'cairn', x: 1533, z: -862, r: 8, h: 4.2 },
    { id: 'ice-house', kind: 'icehouse', x: 2151, z: -2512, yaw: -PI / 4 },
  ],
  wengen: [
    // Piz Gloria stands with the lifts, see rides.js, because a cable car ends in it.
    { id: 'gloria-view', kind: 'deck', x: -10198, z: 1658, r: 5 },
    { id: 'sphinx', kind: 'sphinx', x: 1409, z: 2732, yaw: 0.25 },
    { id: 'crown', kind: 'crown', x: -1913, z: -4315 },
    { id: 'lunn', kind: 'memorial', x: -5353, z: 990, yaw: 2.8 },
    { id: 'staubbach', kind: 'falls', x: -4745, z: -1915, top: -87, foot: -372, out: 30 },
  ],
  stanton: [
    { id: 'valluga', kind: 'dome', x: 565, z: -1973, r: 2.6, h: 9 },
    { id: 'schneider', kind: 'skier', x: -3536, z: 216, yaw: 2.4 },
    { id: 'sattelkopf', kind: 'cross', x: 3219, z: 3222 },
    { id: 'west-cross', kind: 'cross', x: -3787, z: -1831 },
    { id: 'roggspitze', kind: 'cross', x: 245, z: -2834 },
  ],
  whistler: [
    { id: 'inukshuk', kind: 'inukshuk', x: -1942, z: 2291, yaw: 2.6 },
    { id: 'roundhouse-inukshuk', kind: 'inukshuk', x: -1081, z: 1038, yaw: -0.6 },
    { id: 'skybridge', kind: 'bridge', x: -1887.1, z: 2268.1, to: [-1997, 2191] },
    { id: 'pine-cone', kind: 'pinecone', x: -4175, z: -2627 },
    { id: 'chairs', kind: 'chairs', x: -4038, z: -2876, yaw: 2 },
  ],
  valleys: [
    { id: 'flame', kind: 'flame', x: -4169, z: 61 },
    { id: 'jump-high', kind: 'jump', x: 2293, z: -10241, to: [2378, -10296], up: 9 },
    { id: 'jump-low', kind: 'jump', x: 2351, z: -10232, to: [2420, -10287], up: 7 },
    { id: 'windsock', kind: 'windsock', x: 3832, z: -6394, yaw: 0.8 },
    { id: 'thorens-cross', kind: 'cross', x: 1410, z: 8132 },
  ],
  mayrhofen: [
    { id: 'garnet', kind: 'garnet', x: 860, z: 120, yaw: 0.2 },
    { id: 'wanglspitze-cross', kind: 'cross', x: -1444, z: -1262 },
    { id: 'rastkogel', kind: 'cross', x: -3336, z: -3430 },
    { id: 'filzenkogel', kind: 'cross', x: 6924, z: 4220 },
  ],
  davos: [
    { id: 'st-johann', kind: 'spire', x: -1410, z: 3446, yaw: -2.36 },
    { id: 'radar', kind: 'dome', x: -3578, z: -1165, r: 3.6, h: 13 },
    { id: 'small-radar', kind: 'dome', x: -3593, z: -1187, r: 2.2, h: 5 },
  ],
  everest: [
    // The very top has room for a sign, a post and a few people. `to` is where an arm of a post points, and its words are in text.js.
    { id: 'summit', kind: 'summit', x: 4188.5, z: -464, yaw: PI },
    { id: 'summit-flags', kind: 'flags', x: 4191, z: -466.5, n: 4, h: 1.5 },
    {
      ...{ id: 'summit-post', kind: 'guide', x: 4182.5, z: -461.5 },
      arms: [
        { says: 'south', tone: 'trek', to: [4153, -382] },
        { says: 'north', tone: 'plank', to: [4223, -486] },
        { says: 'lhotse', to: [5135, 2570] },
        { says: 'makalu', to: [19000, 9500] },
        { says: 'kangchenjunga', to: [124000, 32000] },
        { says: 'cho-oyu', to: [-23000, -11700] },
      ],
    },
    // The way down as the climbers go: from one of these you see where to look for the next.
    { id: 'step-post', kind: 'guide', x: 4128, z: -357, arms: [{ says: 'step', tone: 'trek', to: [4139, -330] }] },
    { id: 'south-summit-post', kind: 'guide', x: 4143, z: -198, arms: [{ says: 'balcony', tone: 'trek', to: [4155, -90] }, { says: 'summit', tone: 'plank', to: [4153, -270] }] },
    { id: 'ridge-post', kind: 'guide', x: 4274, z: 66, arms: [{ says: 'balcony', tone: 'trek', to: [4351, 144] }, { says: 'south-summit', tone: 'plank', to: [4231, 8] }] },
    { id: 'balcony-post', kind: 'guide', x: 4608, z: 225, arms: [{ says: 'col', tone: 'trek', to: [4584, 330] }, { says: 'south-summit', tone: 'plank', to: [4543, 168] }] },
    { id: 'col-post', kind: 'guide', x: 4670, z: 940, arms: [{ says: 'camp-4', tone: 'trek', to: [4703, 1058] }, { says: 'face', tone: 'trek', to: [4669, 1140] }, { says: 'summit', tone: 'plank', to: [4622, 763] }] },
    { id: 'spur-post', kind: 'guide', x: 4407, z: 1064, arms: [{ says: 'face', tone: 'trek', to: [4300, 1078] }, { says: 'col', tone: 'plank', to: [4576, 1118] }] },
    { id: 'face-post', kind: 'guide', x: 4007, z: 1237, arms: [{ says: 'camp-2', tone: 'trek', to: [3971, 1344] }, { says: 'col', tone: 'plank', to: [4054, 1145] }] },
    { id: 'cwm-post', kind: 'guide', x: 3008, z: 1334, arms: [{ says: 'camp-2', tone: 'trek', to: [2827, 1173] }, { says: 'face', tone: 'plank', to: [3127, 1457] }] },
    { id: 'camp-2-post', kind: 'guide', x: 1798, z: 609, arms: [{ says: 'camp-1', tone: 'trek', to: [1574, 513] }, { says: 'summit', tone: 'plank', to: [2130, 711] }] },
    { id: 'valley-post', kind: 'guide', x: 624, z: 257, arms: [{ says: 'camp-1', tone: 'trek', to: [510, 215] }, { says: 'camp-2', tone: 'plank', to: [744, 290] }] },
    { id: 'camp-1-post', kind: 'guide', x: -590, z: -271, arms: [{ says: 'icefall', tone: 'trek', to: [-690, -370] }, { says: 'camp-2', tone: 'plank', to: [-291, -107] }] },
    { id: 'seracs-post', kind: 'guide', x: -821, z: -661, arms: [{ says: 'base', tone: 'trek', to: [-968, -923] }, { says: 'camp-1', tone: 'plank', to: [-746, -483] }] },
    { id: 'icefall-post', kind: 'guide', x: -1372, z: -1602, arms: [{ says: 'base', tone: 'trek', to: [-1453, -1776] }, { says: 'camp-1', tone: 'plank', to: [-1301, -1449] }] },
    { id: 'base-post', kind: 'guide', x: -2467, z: -2209, arms: [{ says: 'base', tone: 'trek', to: [-2502, -2190] }, { says: 'summit', tone: 'plank', to: [-2316, -2200] }] },
    // Shrines for everyone who died on the mountain, where many people were lost. None of them marks a grave, and none has a name on it.
    { id: 'shrine-balcony', kind: 'shrine', x: 4618, z: 236, yaw: 1.56 },
    { id: 'shrine-balcony-flags', kind: 'flags', x: 4619.6, z: 230.0, n: 4, h: 2.4 },
    { id: 'shrine-col', kind: 'shrine', x: 4720, z: 988, yaw: 1.83 },
    { id: 'shrine-col-flags', kind: 'flags', x: 4719.9, z: 981.8, n: 4, h: 2.4 },
    { id: 'shrine-icefall', kind: 'shrine', x: -702, z: -358, yaw: -1.11 },
    { id: 'shrine-icefall-flags', kind: 'flags', x: -700.7, z: -352.0, n: 4, h: 2.4 },
    { id: 'shrine-ridge', kind: 'shrine', x: 4506, z: -816, yaw: -2.1 },
    { id: 'shrine-ridge-flags', kind: 'flags', x: 4501.7, z: -811.6, n: 4, h: 2.4 },
    // Beside the ridge lies what climbers left there in 1953, and whoever goes looking in the quiet north-west finds something else.
    { id: 'old-bottles', kind: 'bottles', x: 4441, z: 116, yaw: 0.7 },
    { id: 'footprints', kind: 'prints', x: -4260, z: -5480, yaw: 0.6 },
    { id: 'shrine-base', kind: 'shrine', x: -2448, z: -2243, yaw: 3.13 },
    { id: 'shrine-base-flags', kind: 'flags', x: -2454.0, z: -2244.6, n: 4, h: 2.4 },
    // Bishop Rock is 39 m below the summit. The highest weather station in the world has stood there since 2022.
    { id: 'bishop-rock', kind: 'station', x: 4126, z: -338, yaw: 0.4 },
    { id: 'col-station', kind: 'station', x: 4824, z: 1139, yaw: 1.2 },
    { id: 'col-tents', kind: 'tents', x: 4829, z: 1163, n: 5 },
    { id: 'camp-1', kind: 'tents', x: -620, z: -302, n: 6 },
    { id: 'camp-2', kind: 'tents', x: 1782, z: 530, n: 8, mess: 1 },
    { id: 'advanced-camp', kind: 'tents', x: 5606, z: -4160, n: 9, mess: 1 },
    { id: 'base-rock', kind: 'boulder', x: -2527, z: -2216, yaw: 0.7 },
    { id: 'base-flags', kind: 'flags', x: -2521, z: -2208, n: 6, h: 3.4 },
    { id: 'base-camp', kind: 'tents', x: -2502, z: -2176, n: 16, mess: 3 },
    { id: 'kala-flags', kind: 'flags', x: -5377, z: -1252, n: 6, h: 2.6 },
  ],
  k2: [
    // No map has the memorial. It is on the spur north-west of the base camp, above the place where two glaciers meet.
    { id: 'gilkey', kind: 'plates', x: -1990, z: 940, yaw: 2.6 },
    { id: 'base-camp', kind: 'tents', x: -1350, z: 2152, n: 12, mess: 2 },
    { id: 'broad-camp', kind: 'tents', x: -458, z: 3696, n: 7, mess: 1 },
    { id: 'advanced-camp', kind: 'tents', x: 543, z: -545, n: 5 },
    { id: 'shoulder-camp', kind: 'tents', x: -697, z: -2673, n: 3 },
    // The camp of 1902 stood on the glacier below the north-east ridge, and nobody knows the place to the metre.
    { id: 'old-camp', kind: 'canvas', x: 2060, z: -3720, yaw: 2.2 },
    { id: 'summit-flags', kind: 'flags', x: -1722, z: -3282, n: 4, h: 1.5 },
    { id: 'summit', kind: 'summit', says: 'k2-top', x: -1726, z: -3284, yaw: -0.96 },
    {
      ...{ id: 'summit-post', kind: 'guide', x: -1722, z: -3297 },
      arms: [
        { says: 'k2-down', tone: 'way', to: [-1655, -3329] },
        { says: 'k2-north', tone: 'far', to: [-1680, -3409] },
        { says: 'broad-peak', to: [3142, 4170] },
        { says: 'gasherbrum', to: [14800, 14200] },
        { says: 'masherbrum', to: [-20500, 23400] },
        { says: 'nanga-parbat', to: [-175000, 68000] },
      ],
    },
    // The way down as the climbers go, wherever another one leaves it.
    { id: 'shoulder-post', kind: 'guide', x: -742, z: -2636, arms: [{ says: 'k2-abruzzi', tone: 'way', to: [-649, -2618] }, { says: 'k2-cesen', tone: 'far', to: [-740, -2560] }, { says: 'k2-summit', tone: 'far', to: [-818, -2671] }] },
    { id: 'advanced-post', kind: 'guide', x: 515, z: -525, arms: [{ says: 'k2-base', tone: 'way', to: [448, -367] }, { says: 'k2-spur', tone: 'far', to: [394, -545] }] },
    { id: 'base-post', kind: 'guide', x: -1335, z: 2075, arms: [{ says: 'k2-base', tone: 'way', to: [-1350, 2152] }, { says: 'k2-spur', tone: 'far', to: [-1194, 1904] }] },
    { id: 'camp-1', kind: 'tents', x: -48, z: -1392, n: 3 },
    { id: 'camp-2', kind: 'tents', x: -160, z: -2127, n: 3 },
    { id: 'camp-3', kind: 'tents', x: -293, z: -2624, n: 4 },
  ],
}
// The small things of finds.js, each with the width, the depth and the height of what is solid of it. keepsakes.js draws them.
export const SMALL = {
  ...{ animal: [1.3, 1.3, 1.6], anvil: [1.3, 0.9, 1.3], apple: [1.4, 1.4, 1.5], atom: [1.2, 1.2, 2.6], barrel: [1.1, 1.1, 1.3], bat: [1, 1, 2] },
  ...{ beard: [1.5, 1.3, 2.7], bell: [1.8, 1, 2.3], belltower: [1.7, 1.7, 3.6], bike: [0.6, 2, 1.1], bird: [1.3, 1.3, 2.6], bolt: [0.9, 0.9, 2.6] },
  ...{ book: [1.8, 1.5, 0.9], boot: [0.8, 1.5, 1.3], bulb: [0.8, 0.8, 2.2], cabin: [2.6, 2.2, 2.2], camera: [1.3, 1.3, 1.9], candle: [1, 1, 1.5] },
  ...{ cannon: [1.5, 2.4, 1.1], cart: [1.4, 2, 1.3], chain: [1.6, 1.4, 1.4], chairlift: [1.8, 1, 2.6], chest: [1.5, 1, 1], compass: [1.5, 1.5, 1.2] },
  ...{ cradle: [0.9, 1.5, 0.9], door: [5.6, 3.6, 6], doll: [0.9, 0.9, 1.9], fence: [3.4, 0.4, 1.2], flag: [0.5, 0.5, 2.8], fossil: [1.8, 1, 1.9], gem: [1.3, 1.3, 1.3] },
  ...{ giant: [1.4, 1.4, 2.3], circlet: [1.1, 1.1, 1.9], hand: [1.6, 1, 2.5], heart: [1.4, 0.9, 1.7], helmet: [0.9, 0.9, 1.3], horn: [0.6, 3.2, 1.1] },
  ...{ hourglass: [1, 1, 2], lamppost: [0.4, 0.4, 3.4], lantern: [0.9, 0.9, 1.6], mask: [1.2, 0.8, 1.9], mic: [0.7, 0.7, 1.9], mine: [2.6, 1.6, 2.3] },
  ...{ moth: [0.9, 0.9, 1.5], mural: [3, 0.9, 2.9], painting: [1.4, 0.9, 1.9], parachute: [2.2, 2.2, 1.2], pinetree: [0.8, 0.8, 3.2], pot: [1.2, 1.2, 1.3], propeller: [2.4, 1, 1.7] },
  ...{ radio: [1.2, 0.9, 1.2], ring: [0.5, 1.5, 1.7], roses: [1.5, 1.2, 1.2], sack: [1, 0.9, 1.1], scope: [1.3, 1.3, 1.9], serpent: [2.6, 2.8, 1.5] },
  ...{ shoes: [0.9, 1, 0.7], skis: [1, 0.6, 2.3], sledge: [0.9, 2, 0.8], snowflake: [0.6, 0.6, 2.4], snowman: [1.3, 1.3, 2.2], statue: [1, 1, 2.3] },
  ...{ steam: [2, 2, 0.8], stone: [1.2, 0.6, 1.4], stones: [1.4, 1.4, 1.8], sunglasses: [1.9, 0.7, 1.1], sword: [0.7, 0.4, 1.6], tent: [2.2, 2.6, 1.6] },
  ...{ thermometer: [0.7, 0.4, 2.7], toilet: [1.4, 1.4, 2.4], torch: [0.7, 0.7, 2.2], ufo: [4, 4, 2.6], wave: [2.6, 1.3, 1.6], winch: [1.8, 1.2, 1.4] },
}
// What the file of a mountain says about its own, see local.js.
export const enter = (id, { landmarks }) => landmarks && (LANDMARKS[id] = landmarks)

// What is solid of each kind, in the size and the turn of the thing itself: `u` and `v` are where the middle of a part is across it and along
// it, and `low` and `top` are metres above the snow in its middle.
const part = (u, v, w, d, top, more) => ({ u, v, w, d, low: -20, top, ...more })
export const JUMP = 7, // metres that the way in of a ski jump is wide
  SPIRE = { w: 13, d: 30, h: 13, r: 12, tower: 8.6, high: 36, tip: 71 },
  SPHINX = { w: 30, d: 11, h: 12 }
// The sign at the top of a mountain, and a post with an arm for each place that it points to. The first arm is the highest.
export const SUMMIT = { w: 2.3, h: 1.05, y: 1.15 },
  NAME = { w: 2.9, h: 1.16, y: 1.5 },
  ARM = { long: 2.2, high: 0.36, apart: 0.42, low: 1.75 }
export const armAt = (arms, i) => ARM.low + (arms.length - 1 - i) * ARM.apart
// The ground under one end of something long, against the other.
const sloping = (m, ground) => {
  const long = hypot(m.to[0] - m.x, m.to[1] - m.z),
    drop = ground(...m.to) - ground(m.x, m.z)
  return { long, drop }
}
// Where the tents of a camp stand round its middle, how large each is and how it is turned. The first ones are those that people eat in.
export const camp = ({ n, mess = 0 }) =>
  Array.from({ length: n }, (_, i) => {
    const r = 4 * Math.sqrt(i + 0.4),
      big = i < mess
    return { u: r * cos(i * 2.4), v: r * sin(i * 2.4), a: 0.5 * sin(i * 3.1), r: big ? 1.9 : 1.25 + 0.15 * sin(i * 5), h: big ? 2.3 : 1.25 }
  })
const SOLID = {
  tower: (m) => [part(0, 0, 3.8, 3.8, m.pillar ? 4 : 4.6)],
  cairn: ({ r, h }) => [part(0, 0, r * 1.5, r * 1.5, h * 0.35), part(0, 0, r, r, h * 0.65), part(0, 0, r * 0.5, r * 0.5, h * 0.95)],
  icehouse: () => [part(0, 0, 5.4, 5.4, 1.9), part(0, 0, 3.6, 3.6, 2.8), part(0, -3.4, 2.5, 2.8, 2.6, { pitch: 0.7 })],
  deck: ({ r }) => [part(0, 0, r * 1.7, r * 1.7, 0.7)],
  sphinx: () => [part(0, 0, SPHINX.w, SPHINX.d, SPHINX.h)],
  crown: () => [part(0, 0, 4.4, 4.4, 1.5)],
  memorial: () => [part(0, 0, 1.9, 1.1, 2)],
  dome: ({ r, h }) => [part(0, 0, r * 1.7, r * 1.7, h + r)],
  skier: () => [part(0, 0, 1.7, 1.7, 2.9)],
  cross: () => [part(0, 0, 0.5, 0.5, 5.2)],
  inukshuk: () => [part(0, 0, 2.5, 0.9, 2.4)],
  bridge: (m, ground) => {
    const { long, drop } = sloping(m, ground)
    return [0, 1].flatMap((e) => [-1, 1].map((s) => part(s * 1.1, e * long, 0.5, 0.5, e * drop + 5)))
  },
  pinecone: () => [part(0, 0, 1.9, 1.9, 3.6)],
  chairs: () => [-1, 1].map((s) => part(s * 1.7, 0, 2.2, 2.2, 1.5)),
  flame: () => [part(0, 0, 1.3, 1.3, 9)],
  jump: (m, ground) => {
    const { long, drop } = sloping(m, ground)
    return Array.from({ length: 10 }, (_, i) => {
      const v = ((i + 0.5) / 10) * long,
        y = (t) => runIn(m, drop, t)
      return part(0, v, JUMP, long / 10, y((i + 0.5) / 10), { rise: ((y((i + 1) / 10) - y(i / 10)) * 10) / long })
    })
  },
  windsock: () => [part(0, 0, 0.4, 0.4, 6)],
  garnet: () => [part(0, 0, 5, 5, 14), part(0, 0, 12, 12, 11, { low: 3.4 })],
  spire: () => {
    const { w, d, h, r, tower, high } = SPIRE
    return [part(0, 0, w, d, h + r, { pitch: r / (w / 2) }), part(0, -d / 2 - tower / 2 + 0.5, tower, tower, high)]
  },
  brush: () => [part(0, 0, 1.5, 1.5, 3), part(0, 0.8, 0.8, 1.6, 9)],
  frame: () => [-1, 1].map((s) => part(s * 4.6, 0, 1.1, 0.8, 7.4)),
  tube: () => [part(0, 0, 2.3, 5, 1.5)],
  flags: ({ h = 2 }) => [part(0, 0, 0.6, 0.6, h)],
  station: () => [part(0, 0, 1.2, 1.2, 2.3)],
  summit: () => [part(0, 0, SUMMIT.w, 0.35, SUMMIT.y + SUMMIT.h)],
  name: () => [part(0, 0, NAME.w, 0.35, NAME.y + NAME.h)],
  shrine: () => [part(0, 0, 2.3, 2.3, 1.3), part(0, 0, 1.2, 1.2, 2.6)],
  guide: ({ arms }) => [part(0, 0, 0.4, 0.4, armAt(arms, 0) + 0.3)],
  tents: (m, ground) => camp(m).map(({ u, v, r, h }) => part(u, v, r * 1.6, r * 1.6, ground(m.x + u, m.z + v) - ground(m.x, m.z) + h * 0.8)),
  boulder: () => [part(0, 0, 4.4, 2.4, 2.3)],
  plates: () => [part(0, 0, 2.6, 2.6, 1.2), part(0, 0, 1.4, 1.4, 2.4)],
  iron: () => [part(0, 0, 0.6, 0.6, 3.2)],
  rope: () => [part(0, 0, 1.7, 0.6, 2.1)],
  prints: () => [part(0, 0, 0.3, 0.3, 1.4)],
  bottles: () => [part(0, 0, 0.9, 0.7, 0.5)],
  canvas: () => [part(-1.7, 0, 2.2, 2.8, 1.5), part(1.8, 0.5, 2.2, 2.8, 1.5)],
  hotel: ({ wings }) => wings.map(([x, z, u, v, wide, high]) => part((x + u) / 2, (z + v) / 2, wide, wide, high)),
  falls: () => [],
  stile: () => [],
  tiny: (m, ground) => [part(-2.8, 0, 3.2, 2.8, 3.2), part(3, 0.5, 0.5, 0.5, 1.4), part(3, 32, 0.5, 0.5, ground(m.x + 3 * cos(m.yaw) + 32 * sin(m.yaw), m.z - 3 * sin(m.yaw) + 32 * cos(m.yaw)) - ground(m.x, m.z) + 1.5)],
  finish: ({ wide }) => [-1, 1].map((s) => part((s * wide) / 2, 0, 0.3, 0.3, 5)),
  ...Object.fromEntries(Object.entries(SMALL).map(([kind, [w, d, top]]) => [kind, () => [part(0, 0, w, d, top)]])),
}
// How high the way in of a ski jump is above the snow at its top, at `t` from 0 to 1. It is steep, and bends flat before the edge.
export const runIn = ({ up }, drop, t) => up + (drop + 3 - up) * (1 - (1 - min(1, t)) ** 1.35)
// Which way a thing is turned that goes from one place `to` another one.
export const turned = (m) => (m.to ? atan2(m.to[0] - m.x, m.to[1] - m.z) : m.yaw || 0)
export function partsOf(m, ground) {
  const a = turned(m),
    y = ground(m.x, m.z)
  return SOLID[m.kind](m, ground).map(({ u, v, low, top, ...p }) => ({
    ...p,
    ...{ x: m.x + u * cos(a) + v * sin(a), z: m.z - u * sin(a) + v * cos(a), a, low: y + low, top: y + top },
  }))
}
// How far round its place everybody keeps clear of a thing, as circles. That can be asked before the ground is there.
export function keeps(m) {
  const flat = () => 0
  return partsOf(m, flat).map(({ x, z, w, d }) => ({ x, z, reach: hypot(w, d) / 2 + 0.5, parts: [] }))
}

/* ---------- walls ---------- */
// The snow lies deep against a wall that is 1.5 m high, so somebody who jumps gets over what is left of it. Where people ski across, and
// where they set off, it is under a drift.
const LEAST = 0.3 // metres. What is lower stops nobody.
const PIECE = 8 // points of the line in one piece
export const WALL = { wide: 0.8 }
const near = (list, x, z) => {
  let d = 1e9
  for (const [a, b] of list) d = min(d, hypot(a - x, b - z))
  return d
}
const pairs = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i], l[2 * i + 1]])
// The walls in pieces that are drawn one at a time. A point is [x, z, how much of the wall stands out of the snow]. Whoever sets off
// from one of the `starts` right beside a wall goes over it.
export function pieces({ open, walls, drifts }, starts = []) {
  const gaps = [...pairs(drifts), ...starts.map(({ x, z }) => [x, z])],
    all = []
  for (const { points } of walls) {
    const line = pairs(points).map(([x, z]) => {
      const rough = 0.74 + 0.12 * sin(x / 17 + z / 29) + 0.08 * sin(x / 7.3 - z / 11),
        t = max(0, min(1, (near(gaps, x, z) - open * 0.6) / open))
      return [x, z, rough * t * t * (3 - 2 * t)]
    })
    for (let i = 0; i < line.length - 1; i += PIECE) {
      const pts = line.slice(i, i + PIECE + 1),
        [x, z] = pts[pts.length >> 1]
      all.push({ x, z, pts })
    }
  }
  return all
}
const sides = ({ pts }) => pts.slice(1).map((b, i) => [pts[i], b])
export const wallParts = (piece, ground) =>
  sides(piece).flatMap(([a, b]) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]),
      [h, k] = [a, b].map((p) => ground(p[0], p[1]) + p[2])
    if (min(a[2], b[2]) < LEAST || long < 0.1) return []
    const [x, z, top] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (h + k) / 2]
    return [{ x, z, w: WALL.wide, d: long, a: atan2(b[0] - a[0], b[1] - a[1]), low: top - 4 - abs(k - h), top, rise: (k - h) / long }]
  })
export const wallKeeps = (piece) =>
  sides(piece)
    .filter(([a, b]) => max(a[2], b[2]) >= LEAST)
    .map(([a, b]) => ({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, reach: hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.5, parts: [] }))
// The ladders over a wall, each across the piece of it that is next to it.
export const stiles = ({ stiles: all }, list) =>
  pairs(all).flatMap(([x, z], i) => {
    let best = null
    for (const p of list)
      for (const [a, b] of sides(p)) {
        const d = hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z)
        if (!best || d < best.d) best = { d, a, b }
      }
    const { d, a, b } = best
    if (d > 12 || min(a[2], b[2]) < LEAST) return []
    return [{ id: `stile-${i}`, kind: 'stile', x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: atan2(b[0] - a[0], b[1] - a[1]) + PI / 2 }]
  })
