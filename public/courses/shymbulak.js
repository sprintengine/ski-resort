// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'long-run', name: 'Long Run', colour: 'red', long: 1256, drop: 378, floor: 49, gates: [[1153.1, 1993.8, -2.18, 14], [905.4, 1896.2, -2.38, 14], [779.7, 1665.3, -2.56, 13.5], [612.1, 1463.7, -2.19, 14], [410.6, 1366.8, -1.96, 14], [193.7, 1297, -1.85, 5]], sign: [1169.2, 1985.1, -2.45], splits: [1, 2, 4] },
  { id: 'pipe', name: 'Pipe', colour: 'red', long: 780, drop: 201, floor: 34, gates: [[803.7, 1650.9, 2.67, 9.8], [809, 1508.3, -2.71, 14], [633.2, 1252.8, -2.28, 14], [323.3, 1244.1, -1.37, 12.6]], sign: [792.3, 1654.1, 2.92], splits: [1, 2] },
  { id: 'uncle-bear', name: 'Uncle Bear', colour: 'red', long: 864, drop: 154, floor: 53, gates: [[2226.4, 2806.3, 1.47, 6.5], [2359.6, 2759.6, 2.31, 8], [2562.6, 2549, 2.2, 8], [2786.5, 2350.1, 2.43, 8], [2834.3, 2236.6, 2.73, 8]], sign: [2217.2, 2815, 1.19], splits: [1, 2, 3] },
]
// prettier-ignore
export const traps = [
  { id: 'long-run', name: 'Long Run', a: [529.8, 1418.7], b: [502.4, 1406.4], yaw: -1.99, w: 14, board: [459.1, 1405.2, -1.74] },
  { id: 'pipe', name: 'Pipe', a: [698.1, 1338.9], b: [680.9, 1314.3], yaw: -2.53, w: 14, board: [644.1, 1292, -2.25] },
  { id: 'uncle-bear', name: 'Uncle Bear', a: [2689.2, 2442.2], b: [2710.5, 2421], yaw: 2.36, w: 8, board: [2747, 2402, 2.04] },
]
