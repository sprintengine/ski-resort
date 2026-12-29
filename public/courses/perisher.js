// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'double-trouble', name: 'Double Trouble', colour: 'black', long: 1168, drop: 170, floor: 77, gates: [[-1280.4, -118.2, -1.81, 8], [-1415, -154.6, -2.38, 8], [-1557.6, -507.2, -2.91, 8], [-1529.4, -589.8, 2.34, 8], [-1417.6, -645.2, 2.76, 8], [-1352.7, -987, -3, 5], [-1399.1, -1035.4, -2.31, 8]], sign: [-1275.1, -106, -1.56], splits: [1, 3, 4] },
  { id: 'pleasant-view-trail', name: 'Pleasant View Trail', colour: 'blue', long: 1715, drop: 213, floor: 111, gates: [[-780.7, -101.4, 3.12, 7], [-771.3, -195.7, -2.77, 7], [-974.3, -542.3, -2.46, 7], [-1115.5, -636.1, -2.58, 7], [-1124.9, -772.9, -2.73, 7], [-1288.8, -968.7, -2.63, 7], [-1298.2, -1073.3, -2.41, 7], [-1496, -1011.4, -1.62, 7], [-1710, -1023.6, -1.88, 7], [-1769, -1090.3, -2.5, 7]], sign: [-791.9, -93.7, 3.37], splits: [2, 4, 6] },
  { id: 'snowy-trails', name: 'Snowy Trails', colour: 'blue', long: 799, drop: 139, floor: 43, gates: [[-603.6, 568.1, 1, 7], [-493.7, 749.6, 0.87, 7], [-311.7, 807.2, 0.56, 7], [-203.7, 1132, 0.75, 7]], sign: [-605.5, 555.9, 1.28], splits: [1, 2] },
]
// prettier-ignore
export const traps = [
  { id: 'double-trouble', name: 'Double Trouble', a: [-1414.4, -656.7], b: [-1406.7, -685.7], yaw: 2.88, w: 8, board: [-1388.8, -724.6, 2.86] },
  { id: 'pleasant-view-trail', name: 'Pleasant View Trail', a: [-1383.5, -1053.7], b: [-1411.2, -1042.4], yaw: -1.18, w: 7, board: [-1441.4, -1013.2, -0.88] },
  { id: 'snowy-trails', name: 'Snowy Trails', a: [-276.4, 995.9], b: [-267, 1024.4], yaw: 0.32, w: 7, board: [-244.1, 1057.7, 0.69] },
]
