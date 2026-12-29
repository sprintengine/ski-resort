// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'mizunashi-b', name: 'Mizunashi B', colour: 'black', long: 924, drop: 195, floor: 49, gates: [[139.5, -77.3, -1.81, 8], [-231.1, -203, -2.12, 8], [-458, -475.2, -2.23, 5], [-604.1, -514.3, -1.9, 5]], sign: [150.1, -87.1, -2.06], splits: [1, 2] },
  { id: 'yamabiko-e', name: 'Yamabiko E', colour: 'red', long: 804, drop: 178, floor: 39, gates: [[1458.6, 1882.5, -2.36, 6.9], [1259.9, 1731.3, -2.11, 8], [1088.7, 1542.3, -2.56, 8], [1019.2, 1258.5, -3.07, 8]], sign: [1454.8, 1896.8, -2.15], splits: [1, 2] },
  { id: 'uenotaira', name: 'Uenotaira', colour: 'blue', long: 1744, drop: 180, floor: 121, gates: [[1157.8, 1092.9, -2.51, 6.5], [1108.1, 1013.1, -3.06, 7], [1137.8, 858.4, -3.04, 7], [1081.7, 494.9, -2.88, 7], [1004.3, 132.2, -3.04, 7], [1016.6, -87, -2.92, 7], [845.9, -258.2, -2.68, 7], [795.5, -527.4, -3.07, 7]], sign: [1175.1, 1090.7, -2.79], splits: [2, 4, 5] },
]
// prettier-ignore
export const traps = [
  { id: 'mizunashi-b', name: 'Mizunashi B', a: [-291.7, -268.1], b: [-306.4, -294.3], yaw: -2.63, w: 8, board: [-315.1, -337.5, -3.06] },
  { id: 'yamabiko-e', name: 'Yamabiko E', a: [1183.1, 1653.6], b: [1164.5, 1630.1], yaw: -2.47, w: 8, board: [1147, 1592.4, -2.68] },
  { id: 'uenotaira', name: 'Uenotaira', a: [958.5, -168.6], b: [935.4, -187.8], yaw: -2.26, w: 7, board: [898.2, -202.4, -1.82] },
]
