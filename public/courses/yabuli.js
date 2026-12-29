// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'mountain-over', name: 'Mountain Over', colour: 'black', long: 856, drop: 353, floor: 31, gates: [[-1260.9, -1337.5, 1.69, 8], [-914.3, -1350.2, 1.79, 8], [-680.9, -1443.2, 2.02, 8], [-448.1, -1549.4, 1.93, 5]], sign: [-1270, -1347, 1.94], splits: [1, 2] },
  { id: 'champion', name: 'Champion', colour: 'red', long: 1496, drop: 391, floor: 60, gates: [[-228, 1246.9, 1.95, 5], [-125.1, 1203.4, 2.34, 8], [37.5, 946.6, 2.38, 8], [188.2, 857.3, 2.5, 8], [295.7, 660.8, 2.64, 8], [398.4, 457.4, 2.71, 8], [491.3, 253.6, 2.71, 8], [552, 36, 3, 8]], sign: [-233.4, 1255, 1.7], splits: [2, 4, 5] },
  { id: 'snow-ballet', name: 'Snow Ballet', colour: 'black', long: 800, drop: 329, floor: 29, gates: [[-1103.9, -1114.7, 1.44, 8], [-781.8, -1189.5, 2.07, 8], [-607.6, -1341.6, 2.34, 8], [-444.4, -1506.3, 2.44, 5]], sign: [-1110.1, -1128.2, 1.69], splits: [1, 2] },
  { id: 'challenger', name: 'Challenger', colour: 'black', long: 776, drop: 287, floor: 30, gates: [[-971.2, -888.6, 1.76, 8], [-732.7, -986.2, 2.33, 8], [-543.8, -1167.7, 2.44, 8], [-428.3, -1381.8, 2.83, 5.6]], sign: [-981, -897.5, 2.01], splits: [1, 2] },
  { id: 'south-pole', name: 'South Pole', colour: 'black', long: 696, drop: 228, floor: 30, gates: [[-839.1, 1617.2, 2.26, 8], [-544.7, 1436.4, 2.01, 8], [-246.7, 1257.6, 2.17, 5.7]], sign: [-838.7, 1630.3, 2], splits: [1] },
]
// prettier-ignore
export const traps = [
  { id: 'mountain-over', name: 'Mountain Over', a: [-872, -1362.5], b: [-843.2, -1371], yaw: 1.86, w: 8, board: [-809.9, -1393.3, 2.26] },
  { id: 'champion', name: 'Champion', a: [-90.6, 1149.5], b: [-74.6, 1124.1], yaw: 2.58, w: 8, board: [-44.5, 1095.8, 2.33] },
  { id: 'snow-ballet', name: 'Snow Ballet', a: [-893.4, -1145.7], b: [-865.4, -1156.5], yaw: 1.94, w: 8, board: [-831.8, -1180.6, 2.19] },
  { id: 'challenger', name: 'Challenger', a: [-714.9, -1012.6], b: [-699.4, -1038.3], yaw: 2.6, w: 8, board: [-687.6, -1077.9, 2.84] },
]
