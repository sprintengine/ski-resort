// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'mineshaft', name: 'Mineshaft', colour: 'black', long: 656, drop: 178, floor: 28, gates: [[1034.6, 428.6, 1.44, 7.5], [1327.7, 483.1, 0.82, 8], [1479.5, 686.1, 0.52, 8], [1469.8, 778, -0.29, 8]], sign: [1025.8, 441.9, 1.26], splits: [1, 2] },
  { id: 'pioneers', name: 'Pioneers', colour: 'red', long: 684, drop: 224, floor: 28, gates: [[-115.7, -729.8, -1.24, 8], [-426.1, -594.7, -1.01, 8], [-730.1, -433.8, -1.08, 5]], sign: [-111.5, -742.3, -1.49], splits: [1] },
  { id: 'secret-bowl', name: 'Secret Bowl', colour: 'black', long: 708, drop: 153, floor: 35, gates: [[517.5, -940.8, 1.28, 8], [725.6, -883.4, 1.13, 5], [846.8, -776.8, 0.43, 8], [723.1, -495.8, 0.12, 7.4]], sign: [506.8, -932.9, 1.03], splits: [1, 2] },
  { id: 'showtime', name: 'Showtime', colour: 'red', long: 696, drop: 183, floor: 32, gates: [[-198.8, -91.2, -1.96, 6.6], [-451.4, -202.2, -2.14, 8], [-782.1, -457.9, -2.23, 5]], sign: [-188.5, -95.2, -2.21], splits: [1] },
  { id: 'ridge-rider', name: 'Ridge Rider', colour: 'red', long: 792, drop: 197, floor: 42, gates: [[253.5, 204.4, 1.15, 8], [428, 318.4, 1.18, 8], [709.3, 376, 1.37, 6], [981.2, 477.1, 0.98, 5]], sign: [251.3, 189.8, 1.4], splits: [1, 2] },
  { id: 'goldrush-downhill', name: 'Goldrush Downhill', colour: 'red', long: 704, drop: 191, floor: 32, gates: [[839, 730.2, 0.61, 8], [940.3, 862, 1.25, 8], [1153.5, 807.8, 1.52, 8], [1383.7, 824.6, 1.22, 5], [1428.3, 888.9, 0.26, 8]], sign: [842.4, 717.3, 0.92], splits: [1, 2, 3] },
]
// prettier-ignore
export const traps = [
  { id: 'mineshaft', name: 'Mineshaft', a: [1168.2, 453.3], b: [1198, 456.5], yaw: 1.46, w: 8, board: [1240.4, 479.6, 1.25] },
  { id: 'pioneers', name: 'Pioneers', a: [-376.9, -625.3], b: [-402.4, -609.5], yaw: -1.02, w: 8, board: [-430.8, -579.4, -0.76] },
  { id: 'secret-bowl', name: 'Secret Bowl', a: [821.2, -812.7], b: [838.8, -788.4], yaw: 0.63, w: 8, board: [857.8, -749.7, 0.07] },
  { id: 'showtime', name: 'Showtime', a: [-331.3, -147.5], b: [-358.7, -159.8], yaw: -2, w: 8, board: [-399.4, -166.7, -1.74] },
]
