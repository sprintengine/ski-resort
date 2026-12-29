// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'steep-lane', name: 'Steep Lane', colour: 'red', long: 1048, drop: 269, floor: 50, gates: [[-1174.2, 675.2, 1.42, 8], [-1020, 749.1, 1.41, 8], [-778.4, 730.4, 1.23, 8], [-510.4, 885, 1.15, 8], [-217.7, 1001.7, 1.33, 5]], sign: [-1181.1, 663.9, 1.72], splits: [1, 2, 3] },
  { id: 'giant', name: 'Giant', colour: 'red', long: 680, drop: 224, floor: 27, gates: [[-198.7, -958.7, 1.86, 8], [134.8, -1011.7, 1.62, 8], [472, -1022.9, 1.01, 8]], sign: [-203.3, -945.9, 1.61], splits: [1] },
]
// prettier-ignore
export const traps = [
  { id: 'steep-lane', name: 'Steep Lane', a: [-161.6, 1017.9], b: [-132.9, 1026.6], yaw: 1.28, w: 7, board: [-92.4, 1027.9, 1.62] },
  { id: 'giant', name: 'Giant', a: [21, -1005.8], b: [50.9, -1007.4], yaw: 1.62, w: 8, board: [91.4, -998.9, 1.37] },
]
