// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'west-face-alternates', name: 'West Face Alternates', colour: 'black', long: 700, drop: 368, floor: 24, gates: [[790.7, -1191.5, -3.07, 5], [747.9, -1430.7, 3.05, 5], [824.3, -1566.2, -3.06, 7], [746.8, -1851.5, -3.08, 6.8]], sign: [780.1, -1183.4, -2.88], splits: [1, 2] },
  { id: 'mountain-view', name: 'Mountain View', colour: 'red', long: 764, drop: 233, floor: 30, gates: [[2539.6, 1812.3, -0.84, 8], [2247.9, 2040, -0.63, 8], [2122.7, 2408.3, -0.01, 8]], sign: [2552.4, 1815, -0.61], splits: [1] },
  { id: 'land-bridge', name: 'Land Bridge', colour: 'black', long: 1364, drop: 322, floor: 69, gates: [[-497.3, -2003.3, 2.85, 8], [-489.4, -2233.6, 3.05, 8], [-493.1, -2469.3, -2.93, 8], [-616.3, -2724.6, -2.69, 8], [-700.6, -2996.6, -3.1, 8], [-681.7, -3158.4, 2.64, 8], [-551.5, -3244.8, 2.39, 8]], sign: [-509.7, -1998.6, 3.1], splits: [1, 3, 4] },
  { id: 'newport', name: 'Newport', colour: 'red', long: 1160, drop: 238, floor: 57, gates: [[-1269.5, -843.7, -1.03, 6.9], [-1405.5, -795.7, -2.23, 8], [-1483.6, -965.1, -2.95, 8], [-1447.2, -1064.7, 2.36, 8], [-1213.3, -1163.7, 2.12, 8], [-1002.4, -1306.3, 1.92, 8], [-812.4, -1321.6, 1.83, 8]], sign: [-1257.4, -840.1, -0.72], splits: [2, 3, 5] },
  { id: 'trail-90', name: 'Trail 90', colour: 'black', long: 996, drop: 284, floor: 52, gates: [[-1317, -2434.1, 2.61, 5.6], [-1216.3, -2506.8, 2.56, 8], [-1221.8, -2780.1, 2.9, 8], [-1101.5, -2911.8, 2.29, 8], [-709.4, -2915.8, 1.96, 8]], sign: [-1327.5, -2431, 2.86], splits: [1, 2, 3] },
  { id: 'first-face', name: 'First Face', colour: 'red', long: 704, drop: 199, floor: 29, gates: [[-1757.4, -2031, -2.91, 5.3], [-1815.7, -2276.1, -2.91, 8], [-1882.2, -2522.8, -3.03, 5], [-1840.4, -2713.6, 2.88, 8]], sign: [-1739.6, -2027, -3.16], splits: [1, 2] },
  { id: 'cornice-bowl', name: 'Cornice Bowl', colour: 'black', long: 808, drop: 256, floor: 33, gates: [[-520.2, -800.5, -2.88, 8], [-561.2, -969.9, 2.44, 8], [-298.1, -1134.3, 1.89, 8], [-35.7, -1299.7, 2.39, 5]], sign: [-508.5, -793.7, -3.29], splits: [1, 2] },
  { id: 'terry-s-return', name: "Terry's Return", colour: 'red', long: 732, drop: 175, floor: 35, gates: [[555.6, 2625.2, 1.77, 5], [782.3, 2606.8, 1.62, 5], [996.8, 2542.1, 2.24, 8], [1014, 2279.9, -3.05, 8]], sign: [549.6, 2635.6, 1.52], splits: [1, 2] },
]
// prettier-ignore
export const traps = [
  { id: 'west-face-alternates', name: 'West Face Alternates', a: [802.6, -1645.1], b: [793.9, -1673.8], yaw: -2.85, w: 8, board: [764.7, -1727.7, -2.6] },
  { id: 'mountain-view', name: 'Mountain View', a: [2339.9, 1980.9], b: [2313.7, 1995.6], yaw: -1.06, w: 5.2, board: [2282.3, 2021.1, -0.79] },
  { id: 'land-bridge', name: 'Land Bridge', a: [-490.9, -2217.7], b: [-488.2, -2247.6], yaw: 3.05, w: 8, board: [-496.2, -2287.3, -2.87] },
  { id: 'newport', name: 'Newport', a: [-1146.7, -1214.7], b: [-1123.6, -1233.8], yaw: 2.26, w: 4.9, board: [-1086.5, -1250.3, 1.93] },
]
