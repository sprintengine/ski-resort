// The smallest ski area of a mountain: one hut, one rope and one run, far from all the others, where somebody has built a lift for themselves.
// It is made up, and every mountain with a road through a valley has one. tools/tiny.js has looked for the places, as [x, z, yaw].
import { LANDMARKS } from './landmarks.js'
import { fill, TINY } from './text.js'

const { cos, hypot, sin, PI } = Math
export const UP = 32 // metres from the hut to the top of the rope
const REACH = 26 // metres in which it has been found
export const FOUND = 'the smallest ski area' // what the map of explorer mode keeps, beside the villages
// prettier-ignore
export const PLACES = {
  afriski: [971, 1161, -2.97],
  alpedhuez: [-2527, -2611, 1.57],
  alta: [1296, -2122, 1.82],
  are: [5542, 4180, 2.07],
  aspen: [-3901, -4256, 1.81],
  bansko: [1394, -3454, -0.43],
  bigsky: [5018, 523, 0.25],
  breckenridge: [1896, -2124, -2.19],
  bukovel: [-1562, 1029, 3.04],
  buller: [2013, 161, -2.56],
  cardrona: [2496, 1366, -2.21],
  castor: [-129, 1476, 2.99],
  catedral: [2508, 448, 1.83],
  caviahue: [2059, 500, -1.29],
  chamonix: [-5213, 5541, 0.95],
  chapelco: [-2523, -1013, 0.49],
  chillan: [-966, 2639, 0.53],
  coronet: [-1812, 2100, -3.03],
  corralco: [1495, 448, -2.16],
  cortina: [2644, 95, 1.87],
  davos: [-969, 7473, 1.37],
  dombay: [-2642, 946, 0.16],
  donard: [2344, -4394, -2.31],
  elbrus: [674, 3521, -2.1],
  fallscreek: [-2078, 581, 0.2],
  furano: [2241, 551, -1.21],
  gardena: [2953, 4487, -2.38],
  geilo: [-2224, -48, 3.08],
  grandvalira: [-5223, 1870, 2.63],
  gudauri: [-1611, 2130, -3.13],
  gulmarg: [2602, -2370, 2.21],
  hafjell: [2913, 650, -1.59],
  hakuba: [3515, -2971, -1.96],
  hemsedal: [2057, -2244, 2.24],
  ischgl: [-2918, -5717, 2.78],
  jackson: [247, 2822, -1.31],
  jahorina: [472, -1283, 2.67],
  jasna: [1008, -3765, 0.78],
  killington: [581, -882, -1.34],
  kitz: [-4008, -6243, 0.19],
  kopaonik: [-4019, 3400, 0.77],
  kranjska: [-3059, 715, -3],
  lenas: [-2133, 1613, 0.82],
  louise: [-1702, 2256, 2.74],
  mammoth: [-3523, -1783, 2.53],
  mayrhofen: [5993, -2112, 2.26],
  narvik: [-541, -1454, 2.48],
  nevado: [-1655, 2875, -0.23],
  niseko: [-1695, 3319, -2.77],
  nozawa: [-2932, -421, 0.94],
  okaimeden: [-1365, -1281, 1.59],
  parkcity: [-1510, 397, 0.37],
  perisher: [-1665, 2832, -2.83],
  poiana: [-177, -2042, 1.92],
  portillo: [1652, 993, 1.01],
  pucon: [761, -714, 0.71],
  remarkables: [-239, -766, 1.85],
  rosakhutor: [1323, -1713, 2.77],
  ruapehu: [-581, -4325, 0.35],
  ruka: [-1194, -1522, 2.44],
  rusutsu: [1880, -1266, -1.49],
  sheregesh: [2611, 2419, -1.12],
  shiga: [-4323, -6419, 1.16],
  shymbulak: [-2113, -2045, 0.23],
  sierranevada: [-1783, -3091, 1.52],
  spindl: [3909, 1373, 2.59],
  stanton: [-4842, 583, 2.22],
  stmoritz: [-4074, 6076, 2.3],
  tahoe: [3290, -657, 0.49],
  telluride: [-2894, -3137, -0.71],
  thredbo: [2177, 538, 1.38],
  trysil: [2626, -978, -1.47],
  vail: [-437, -4447, -3.05],
  valdisere: [1647, 487, 2.53],
  valleys: [-5352, -2975, 2.03],
  verbier: [-5030, 2162, 2.29],
  wengen: [3166, -6664, 2.76],
  whistler: [-4421, -2805, -1.79],
  yabuli: [1597, -2193, -2.05],
  yongpyong: [-1943, 496, 1.25],
  zakopane: [-1898, -1461, 0.92],
  zermatt: [1301, -5091, -1.88],
}
// Puts the one of a mountain among its landmarks. It may be called again.
export function enter(id) {
  const at = PLACES[id]
  if (at) LANDMARKS[id] = [...(LANDMARKS[id] || []).filter((m) => m.kind !== 'tiny'), { id: 'tiny', kind: 'tiny', x: at[0], z: at[1], yaw: at[2] }]
}
export const reached = (id, { x, z }) => !!PLACES[id] && hypot(PLACES[id][0] - x, PLACES[id][1] - z) < REACH
// Whoever looks after it, in the words of hosts.js.
export function keeperOf(id) {
  if (!PLACES[id]) return []
  const [x, z, yaw] = PLACES[id],
    [u, v] = [0.4, -3.4]
  let n = 0
  return [
    {
      ...{
        id: 'host-tiny',
        name: TINY.keeper,
        x: x + u * cos(yaw) + v * sin(yaw),
        z: z - u * sin(yaw) + v * cos(yaw),
        yaw: yaw + PI,
        stance: 'leaning',
        prop: 'shovel',
        splat: TINY.splat,
      },
      look: { kind: 0, goofy: false, bag: false, hat: true, colours: [4, 9, 31, 20, 1, 2, 25, 11], skin: 1 },
      says: () => fill(TINY.says[n++ % TINY.says.length], { n: UP }),
    },
  ]
}
