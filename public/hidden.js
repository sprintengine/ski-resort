// What no map shows: the spots on each mountain that somebody has to find, where an easel stands with a small picture on it. `without` is
// what cannot be got to with lifts, trains and skis, by its name in explore.js, so that nobody is asked for it. test/explore.test.js looks
// for the way to all of that again, and says what has changed when this is no longer true.
import { SPOTS } from './text.js'

const LIST = {
  home: {
    spots: [
      { id: 'hut', x: 62, z: -852 },
      { id: 'shelf', x: 63, z: 324 },
      { id: 'knoll', x: 420, z: 420 },
      { id: 'wood', x: -50, z: -250 },
      { id: 'last-house', x: -140, z: 880 },
    ],
    without: [],
  },
  wengen: {
    spots: [
      { id: 'lookout', x: -10126, z: 1696 },
      { id: 'lodge', x: -8450, z: 1201 },
      { id: 'schilthoren', x: -9713, z: 1844 },
      { id: 'seewlifura', x: -9059, z: 1253 },
      { id: 'chrinna', x: -7508, z: 1635 },
      { id: 'allmihubel', x: -6068, z: 936 },
      { id: 'church', x: -5476, z: 1242 },
      { id: 'chapel', x: -5537, z: 1319 },
      { id: 'mittelberg', x: -5287, z: -138 },
      { id: 'wyssi-flue', x: -1337, z: 95 },
      { id: 'lauberhorn', x: -1468, z: -2248 },
      { id: 'brandegg', x: 3808, z: -4068 },
      { id: 'fallbodenhubel', x: -53, z: -838 },
    ],
    without: [
      'lift:-5540:-5330',
      'lift:5450:-6110',
      'lift:-6080:-5660',
      'lift:5540:-6330',
      '20 Bort-Chapf@5784,-6872',
      'Bodmi@5548,-6330',
      '-@1716,2652',
      '-@1721,2660',
      '-@-10721,-6623',
    ],
  },
  stanton: {
    spots: [
      { id: 'schindlergrat', x: 1239, z: -1144 },
      { id: 'kapallkopf', x: 3203, z: -1041 },
      { id: 'galzig', x: 1465, z: 636 },
      { id: 'ulmer', x: 150, z: -720 },
      { id: 'church', x: 4857, z: 873 },
      { id: 'st-christoph', x: 695, z: 1303 },
      { id: 'maiensee', x: 1080, z: 1650 },
      { id: 'stuben', x: -3475, z: 137 },
      { id: 'flexen', x: -3100, z: -1950 },
      { id: 'zurs', x: -3175, z: -3152 },
      { id: 'seekopf', x: -4900, z: -3894 },
      { id: 'madloch', x: -6430, z: -4006 },
    ],
    without: [],
  },
  whistler: {
    spots: [
      { id: 'summit', x: -1815, z: 2281 },
      { id: 'little', x: -1132, z: 2521 },
      { id: 'saddle', x: -1335, z: 2614 },
      { id: 'piccolo', x: -660, z: 3670 },
      { id: 'flute', x: 433, z: 4417 },
      { id: 'horstman', x: 3807, z: -1093 },
      { id: 'glacier', x: 4488, z: -1791 },
      { id: 'lakeside', x: 3639, z: -126 },
      { id: 'pond', x: 2679, z: -1131 },
      { id: 'frozen-lake', x: -1511, z: 1186 },
      { id: 'wood', x: -300, z: -3300 },
      { id: 'knoll', x: -676, z: -3748 },
      { id: 'between', x: -1292, z: -3642 },
    ],
    without: [],
  },
  valleys: {
    spots: [
      { id: 'saint-martin', x: -6446, z: -4865 },
      { id: 'cherferie', x: -3178, z: -4931 },
      { id: 'roc-de-fer', x: -3924, z: -6170 },
      { id: 'tougnete', x: -2331, z: -3050 },
      { id: 'village-chapel', x: -1608, z: -8804 },
      { id: 'loze', x: 1250, z: -7450 },
      { id: 'assumption', x: 3972, z: -8437 },
      { id: 'bel-air', x: 5624, z: -6296 },
      { id: 'chanrossa', x: 4546, z: -3603 },
      { id: 'pas-du-lac', x: 1821, z: -4485 },
      { id: 'chambre', x: -658, z: 2596 },
      { id: 'snows', x: -510, z: 4391 },
      { id: 'rosael', x: -1238, z: 7924 },
    ],
    // These three begin above every other run and lift, so nobody can ski the whole of them.
    without: ['97 Lac Noir@-6615,3098', 'Creux Noirs@1953,-3871', 'Ibex@-832,-439'],
  },
  mayrhofen: {
    spots: [
      { id: 'chapel', x: 872, z: 112 },
      { id: 'penken', x: 505, z: 387 },
      { id: 'knorren', x: 1164, z: -57 },
      { id: 'wanglspitze', x: -1444, z: -1221 },
      { id: 'schafskopf', x: -590, z: -2545 },
      { id: 'gerennte', x: 1268, z: -2359 },
      { id: 'rotkopf', x: -3045, z: -686 },
      { id: 'gschossberg', x: 2041, z: -522 },
      { id: 'plumb-line', x: 860, z: -700 },
      { id: 'rosary', x: -4655, z: 1100 },
      { id: 'lanersbach', x: -5085, z: 2085 },
      { id: 'vorderlanersbach', x: -3716, z: 1228 },
      { id: 'ahorn', x: 6490, z: 4137 },
    ],
    // These two begin in hamlets on the far side of the Penken, where no run and no train goes.
    without: ['lift:2270:2130', 'lift:1810:-3790'],
  },
  davos: {
    spots: [
      { id: 'weissfluh', x: -3548, z: -1134 },
      { id: 'strela', x: -3418, z: 1277 },
      { id: 'gruenturm', x: -2204, z: 530 },
      { id: 'seetaeli', x: -1500, z: -3150 },
      { id: 'bobbahn', x: -1180, z: 2320 },
      { id: 'st-theodul', x: -78, z: 1669 },
      { id: 'bramabuel', x: 673, z: 4853 },
      { id: 'clavadel', x: -1269, z: 5972 },
      { id: 'rinerhorn', x: -1962, z: 9421 },
      { id: 'spina', x: -4229, z: 9161 },
      { id: 'klosters', x: 3080, z: -5153 },
      { id: 'schlappin', x: 4366, z: -9676 },
    ],
    // Five runs begin above every lift, one on the way over from the next valley and four on the ridge beside the Strelapass. The others are
    // in the woods round Serneus and Conters, from where nothing goes back up.
    without: ['8@2302,-11223', '-@-3806,1464', '-@-3995,1531', '56 Schifer - Küblis@-3465,-8278', '-@-171,-6909', '-@-174,-6902'],
  },
  // Everything is off-piste here, so these are the corners of the Mournes that nobody passes on the way down by chance.
  donard: {
    spots: [
      { id: 'tor', x: -2643, z: 2090 },
      { id: 'coachroad', x: -359, z: -751 },
      { id: 'gap', x: -2032, z: -1969 },
      { id: 'pot', x: 621, z: -2054 },
      { id: 'shan', x: 521, z: -2395 },
      { id: 'thomas', x: 2314, z: -1755 },
      { id: 'millstone', x: 2937, z: -1426 },
      { id: 'crossone', x: 2348, z: -355 },
      { id: 'bridge', x: 4395, z: -216 },
      { id: 'shore', x: 4440, z: -700 },
    ],
    without: [],
  },
  everest: {
    spots: [
      { id: 'balcony', x: 4609, z: 220 },
      { id: 'step', x: 4521, z: -807 },
      { id: 'geneva', x: 4275, z: 1206 },
      { id: 'rongbuk', x: 2187, z: -3287 },
      { id: 'lake', x: -5221, z: 231 },
      { id: 'changri', x: -6402, z: -2650 },
      { id: 'nup', x: 1147, z: 4414 },
      { id: 'lhotse', x: 3115, z: 5190 },
      { id: 'kongma', x: -3843, z: 5796 },
      { id: 'lingtren', x: -3783, z: -3979 },
    ],
    without: [],
  },
  k2: {
    spots: [
      { id: 'west', x: -4367, z: -2594 },
      { id: 'filippi', x: -3529, z: -938 },
      { id: 'head', x: 4988, z: -6172 },
      { id: 'north', x: -3722, z: -6316 },
      { id: 'cirque', x: 4090, z: 1058 },
      { id: 'falchan', x: 5313, z: 5676 },
      { id: 'col', x: 3221, z: 3696 },
      { id: 'angel', x: -3440, z: 1290 },
      { id: 'savoia', x: -5349, z: 2902 },
      { id: 'spur', x: 363, z: -1052 },
    ],
    without: [],
  },
}
// With their names, which are in text.js.
export const HIDDEN = Object.fromEntries(
  Object.entries(LIST).map(([area, { spots, without }]) => [area, { spots: spots.map((s) => ({ ...s, name: SPOTS[area][s.id] })), without }]),
)
// What the file of a mountain says about its own, see local.js.
export const enter = (id, { hidden }) => hidden && (HIDDEN[id] = { spots: hidden.spots, without: hidden.without || [] })
