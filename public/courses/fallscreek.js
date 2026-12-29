// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'wishing-well', name: 'Wishing Well', colour: 'red', long: 1152, drop: 227, floor: 65, gates: [[-702.8, -456.7, 2.99, 8], [-615.9, -830.7, 2.4, 8], [-487.9, -955.7, 2.09, 8], [-278.9, -1022, 2.16, 8], [-106.9, -1215.3, 2.13, 8], [-34.3, -1189.1, 0.77, 8]], sign: [-714.4, -450.4, 3.24], splits: [1, 2, 3] },
  { id: 'last-hoot', name: 'Last Hoot', colour: 'red', long: 996, drop: 182, floor: 56, gates: [[471.7, 272.3, 1.67, 8], [688.8, 34.5, 2.72, 8], [913.6, -202.9, 2.65, 8], [933.4, -371.5, -2.84, 8], [843.5, -471.2, -1.44, 8]], sign: [462.7, 262.7, 1.92], splits: [1, 2] },
  { id: 'south-face', name: 'South Face', colour: 'red', long: 992, drop: 144, floor: 66, gates: [[-916.4, 735.2, -0.98, 8], [-1057.9, 848.3, -0.12, 8], [-909, 1112.9, 0.89, 8], [-635.9, 1193.5, 1.59, 8], [-457.3, 1115.4, 2.24, 8]], sign: [-915.5, 722.1, -1.23], splits: [1, 2, 3] },
]
// prettier-ignore
export const traps = [
  { id: 'wishing-well', name: 'Wishing Well', a: [-235.8, -1071.8], b: [-216.7, -1094.9], yaw: 2.45, w: 3.6, board: [-207.9, -1133.4, 3.04] },
  { id: 'last-hoot', name: 'Last Hoot', a: [668.4, 86.5], b: [678.2, 58.2], yaw: 2.81, w: 8, board: [705.8, 22.4, 2.46] },
  { id: 'south-face', name: 'South Face', a: [-1021.1, 970], b: [-1006.7, 996.3], yaw: 0.5, w: 8, board: [-996.6, 1036.5, 0.25] },
]
