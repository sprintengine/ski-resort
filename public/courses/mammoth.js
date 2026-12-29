// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'dragons-tail', name: 'Dragons Tail', colour: 'black', long: 1004, drop: 378, floor: 37, gates: [[-71.7, 1597, 1.64, 7.7], [159.7, 1580.5, 1.64, 8], [391.2, 1535.5, 1.78, 8], [653.3, 1479.4, 1.79, 8], [904, 1389.6, 2.15, 8]], sign: [-80.5, 1587.2, 1.9], splits: [1, 2, 3] },
  { id: 'haven-t-the-foggiest', name: "Haven't the Foggiest", colour: 'red', long: 996, drop: 320, floor: 38, gates: [[127.2, 448.1, 0.36, 8], [277.6, 675.6, 1.12, 8], [543.6, 762.1, 1.3, 8], [802.3, 866, 1.28, 8], [953, 860.3, 1.63, 8]], sign: [134.2, 436.9, 0.61], splits: [1, 2, 3] },
  { id: 'ski-back-trail', name: 'Ski Back Trail', colour: 'blue', long: 2340, drop: 170, floor: 231, gates: [[1133, -980.1, 1.76, 7], [1224, -1006.7, 2.3, 7], [1369.6, -1179.5, 1.73, 7], [1709, -1146.9, 1.27, 7], [2047.1, -1107.6, 1.89, 7], [2157.1, -1349.8, 2.31, 7], [2521, -1525.3, 1.82, 7], [2813.2, -1533.7, 1.34, 7], [3020.5, -1476.1, 1.05, 7], [3087.9, -1380.8, 0.13, 7]], sign: [1123.3, -987.9, 2.01], splits: [3, 5, 6] },
  { id: 'ricochet', name: 'Ricochet', colour: 'black', long: 716, drop: 285, floor: 31, gates: [[-576.6, 1147.3, 0.95, 8], [-374.5, 1235.7, 1.32, 8], [-152, 1285.2, 1.46, 8], [109.6, 1251.3, 1.71, 5]], sign: [-572.1, 1127.1, 1.2], splits: [1, 2] },
  { id: 'broadway', name: 'Broadway', colour: 'red', long: 968, drop: 269, floor: 39, gates: [[-1275.1, -303.1, 2.27, 8], [-1160.7, -604, -2.93, 8], [-1297.1, -887.8, -2.65, 8], [-1447.9, -1165.5, -2.65, 8]], sign: [-1274.4, -289.9, 2.02], splits: [1, 2] },
  { id: 'sleepy-hollow', name: 'Sleepy Hollow', colour: 'blue', long: 1172, drop: 161, floor: 71, gates: [[995.6, 825.5, 1.59, 7], [1365.3, 850, 1.93, 7], [1670.5, 575.5, 2.2, 7], [2006.3, 392.6, 1.88, 7]], sign: [987.4, 835, 1.3], splits: [1, 2] },
  { id: 'face-of-five', name: 'Face of Five', colour: 'black', long: 704, drop: 263, floor: 26, gates: [[-529.4, 568, 2.61, 8], [-377.4, 335.7, 2.83, 8], [-334.8, 128, 2.94, 8], [-306.9, -82.1, 3.02, 8]], sign: [-524.4, 580.2, 2.36], splits: [1, 2] },
  { id: 'south-park', name: 'South Park', colour: 'red', long: 1104, drop: 225, floor: 53, gates: [[-60.4, -124.9, 2.84, 8], [27, -320.5, 2.57, 8], [172.3, -479.1, 2.32, 8], [440.6, -679.5, 2.13, 8], [719.7, -866.3, 2.13, 8]], sign: [-72.8, -120.5, 3.09], splits: [1, 2, 3] },
]
// prettier-ignore
export const traps = [
  { id: 'dragons-tail', name: 'Dragons Tail', a: [103.8, 1584.5], b: [133.8, 1582.4], yaw: 1.64, w: 8, board: [183.9, 1594.9, 1.46] },
  { id: 'haven-t-the-foggiest', name: "Haven't the Foggiest", a: [309.4, 687.6], b: [337.6, 697.6], yaw: 1.23, w: 8, board: [378.5, 699.6, 1.56] },
  { id: 'ski-back-trail', name: 'Ski Back Trail', a: [2460.7, -1494.1], b: [2486.9, -1508.9], yaw: 2.09, w: 7, board: [2521, -1535, 2.03] },
  { id: 'ricochet', name: 'Ricochet', a: [-366.7, 1237.7], b: [-337.7, 1245.3], yaw: 1.31, w: 8, board: [-295.1, 1237.4, 1.61] },
]
