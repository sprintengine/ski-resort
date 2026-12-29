// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'co-ndor-ii', name: 'Cóndor II', colour: 'black', long: 880, drop: 300, floor: 36, gates: [[241.4, -1190.4, 0.24, 5.4], [410.8, -1164.6, 1.1, 8], [574.9, -1025.4, 1.05, 8], [796.6, -947.8, 1.15, 8], [1004.8, -830.8, 0.96, 8]], sign: [233.5, -1197.7, -0.16], splits: [1, 2, 3] },
  { id: 'garganta', name: 'Garganta', colour: 'red', long: 800, drop: 280, floor: 31, gates: [[-1550.6, 504.6, 2.01, 8], [-1358.9, 414.2, 2.01, 8], [-1171.4, 307.1, 2.18, 8], [-997.7, 122.5, 2.21, 8], [-887.8, 95.9, 1.45, 5]], sign: [-1562.3, 498.5, 2.26], splits: [1, 2, 3] },
  { id: 'centro', name: 'Centro', colour: 'blue', long: 964, drop: 293, floor: 41, gates: [[-1364, -730.4, 0.64, 5], [-1242.5, -579.2, 1.29, 7], [-1026.4, -538.2, 1.37, 7], [-806.5, -495.7, 1.63, 7], [-653.7, -594.3, 1.5, 7], [-532.9, -526.9, 0.85, 5.9]], sign: [-1379.5, -728.6, 0.4], splits: [1, 2, 3] },
  { id: 'cobre', name: 'Cobre', colour: 'red', long: 788, drop: 256, floor: 34, gates: [[-1055.1, -762.8, 1.25, 10.6], [-683.4, -638.4, 1.25, 8], [-322.6, -485.2, 1.17, 5]], sign: [-1067.5, -751.2, 1], splits: [1] },
]
// prettier-ignore
export const traps = [
  { id: 'co-ndor-ii', name: 'Cóndor II', a: [685.1, -979.1], b: [714, -971.4], yaw: 1.31, w: 8, board: [750, -951, 1.06] },
  { id: 'garganta', name: 'Garganta', a: [-1214.4, 332.7], b: [-1188.5, 317.5], yaw: 2.1, w: 8, board: [-1149.1, 302.6, 2.02] },
  { id: 'centro', name: 'Centro', a: [-869.4, -507.4], b: [-840, -501.6], yaw: 1.38, w: 7, board: [-803.7, -486.3, 1.41] },
  { id: 'cobre', name: 'Cobre', a: [-702.4, -644.8], b: [-673.9, -635.2], yaw: 1.25, w: 8, board: [-621.6, -628, 1.5] },
]
