// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'jupiter', name: 'Jupiter', colour: 'black', long: 1288, drop: 332, floor: 57, gates: [[-2076.1, -407.9, 0.25, 8], [-2031.7, -192, 0.57, 8], [-1792.7, 127.8, 0.54, 8], [-1535.3, 432.6, 0.45, 8], [-1487.7, 679, 0.87, 8]], sign: [-2067.2, -417.8, 0.45], splits: [1, 2, 3] },
  { id: 'minerva-iii', name: 'Minerva III', colour: 'red', long: 860, drop: 214, floor: 38, gates: [[664.6, 201.3, 1.48, 7.5], [1018.3, 189.9, 1.61, 8], [1373.8, 174.2, 1.68, 8], [1508.7, 121.2, 1.76, 8]], sign: [657.5, 190.6, 1.73], splits: [1, 2] },
  { id: 'jupiter-1', name: 'Jupiter 1', colour: 'black', long: 1116, drop: 257, floor: 53, gates: [[-1087.6, -602.4, -0.99, 7.7], [-1444.4, -590.2, -1.29, 8], [-1677.8, -495.9, -1.09, 8], [-1895.8, -363.4, -1.41, 8], [-1970.1, -455.5, -1.93, 8], [-2069.9, -431.2, -0.74, 8]], sign: [-1087.8, -617.7, -1.25], splits: [1, 2, 3] },
  { id: 'vulcanito', name: 'Vulcanito', colour: 'red', long: 716, drop: 209, floor: 33, gates: [[385.7, -673.8, 0.75, 8], [384.4, -507.6, 0.78, 8], [711.7, -264.7, 1.08, 8], [828.5, -258.4, 1.51, 8]], sign: [372.7, -671.7, 0.56], splits: [1, 2] },
  { id: 'minerva-ii', name: 'Minerva II', colour: 'red', long: 736, drop: 188, floor: 37, gates: [[941.2, 363.2, 1.23, 8], [1287.9, 486.6, 1.23, 8], [1634.6, 609.9, 1.23, 8]], sign: [937.2, 350.6, 1.48], splits: [1] },
]
// prettier-ignore
export const traps = [
  { id: 'jupiter', name: 'Jupiter', a: [-1525.7, 521.5], b: [-1526.4, 551.5], yaw: -0.02, w: 8, board: [-1534, 593.1, -0.08] },
  { id: 'minerva-iii', name: 'Minerva III', a: [1148.3, 189.2], b: [1178.3, 187.9], yaw: 1.61, w: 8, board: [1218.8, 196.6, 1.37] },
  { id: 'jupiter-1', name: 'Jupiter 1', a: [-1579.6, -540.9], b: [-1607, -528.7], yaw: -1.15, w: 8, board: [-1639.3, -502.7, -0.9] },
  { id: 'vulcanito', name: 'Vulcanito', a: [640.6, -319.7], b: [663.6, -300.5], yaw: 0.88, w: 8, board: [701.1, -284.3, 1.2] },
]
