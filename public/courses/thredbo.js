// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'section-44', name: 'Section 44', colour: 'black', long: 736, drop: 139, floor: 39, gates: [[-42.1, 1080, 0.76, 5], [154.8, 1212.8, 1.06, 8], [365.4, 1335.5, 1.32, 8], [572.8, 1240.2, 1.1, 8]], sign: [-51.6, 1078, 0.51], splits: [1, 2] },
  { id: 'crackenback-race', name: 'Crackenback Race', colour: 'red', long: 1056, drop: 331, floor: 41, gates: [[-220.9, 318.6, 0.96, 8], [-96, 344.8, 1.13, 8], [-48.2, 467.2, 0.78, 6.8], [261.1, 630.8, 0.65, 5], [313, 801.3, 0.08, 8], [299.6, 1026.4, 0.94, 8]], sign: [-221.9, 305.4, 1.25], splits: [2, 3, 4] },
  { id: 'squatters-run', name: 'Squatters Run', colour: 'blue', long: 1092, drop: 210, floor: 62, gates: [[982.9, -1061.6, -0.48, 5.7], [910.3, -841.8, -0.18, 7], [924, -695.8, 0.32, 6.3], [1119.5, -403.7, 0.58, 7], [1321.2, -111.2, 0.81, 7]], sign: [978, -1073.1, -0.72], splits: [1, 2, 3] },
  { id: 'east-high-noon', name: 'East High Noon', colour: 'red', long: 1064, drop: 311, floor: 44, gates: [[546.8, -292.6, -0.06, 5], [558.3, -186.3, 0.49, 5.6], [727.9, 24, 0.61, 8], [864.4, 253.3, 0.51, 8], [973, 650.7, 0.26, 8]], sign: [553.2, -300.2, 0.18], splits: [2, 3] },
  { id: 'ballroom', name: 'Ballroom', colour: 'red', long: 660, drop: 143, floor: 32, gates: [[950, -630.9, 0.11, 5], [994.6, -473.6, 0.55, 8], [1150.7, -282.4, 0.44, 8], [1319.1, -107.6, 1.08, 8]], sign: [955.7, -639.6, 0.36], splits: [1, 2] },
]
// prettier-ignore
export const traps = [
  { id: 'section-44', name: 'Section 44', a: [211.2, 1247.1], b: [236.7, 1262.9], yaw: 1.02, w: 8, board: [276.2, 1274.5, 1.3] },
  { id: 'crackenback-race', name: 'Crackenback Race', a: [305, 743.9], b: [309.5, 773.6], yaw: 0.15, w: 3.7, board: [303.1, 813.7, -0.22] },
  { id: 'squatters-run', name: 'Squatters Run', a: [1191.1, -295.2], b: [1207.6, -270.1], yaw: 0.58, w: 7, board: [1237.6, -241.9, 0.83] },
  { id: 'east-high-noon', name: 'East High Noon', a: [934.7, 509.8], b: [942.6, 538.8], yaw: 0.26, w: 8, board: [964.2, 578.5, 0.51] },
]
