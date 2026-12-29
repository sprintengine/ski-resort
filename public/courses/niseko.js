// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'expert-run', name: 'Expert Run', colour: 'black', long: 812, drop: 212, floor: 34, gates: [[-2693.5, 1291.8, -0.59, 5], [-2903.3, 1561.6, -0.15, 8], [-2874.7, 1791.4, 0.13, 8], [-2790.9, 2005.2, 0.53, 8]], sign: [-2684.5, 1288.1, -0.34], splits: [1, 2] },
  { id: 'sky-slope', name: 'Sky Slope', colour: 'red', long: 1868, drop: 430, floor: 80, gates: [[-2584.1, 628.2, 0.89, 6.3], [-2362.8, 948.1, 0.49, 5], [-2200.5, 1307.7, -0.09, 8], [-2277.4, 1365.2, -1.44, 8], [-2473.2, 1343.3, -0.68, 5.2], [-2467.2, 1576.7, -0.43, 8], [-2602.7, 1802.6, -0.51, 8], [-2774.2, 2007.2, -0.7, 8]], sign: [-2587.6, 616.2, 1.44], splits: [1, 3, 5] },
  { id: 'green', name: 'Green', colour: 'blue', long: 1420, drop: 312, floor: 78, gates: [[1372.4, -352.1, 0.14, 6.8], [1428.1, -230.4, 1.02, 7], [1635, -226.2, 1.38, 7], [1866.8, -128.5, 0.89, 7], [2012.2, 257.9, 0.67, 7], [2117.9, 366.5, 1.01, 7], [2340.8, 462.7, 0.96, 7]], sign: [1362.5, -359.8, -0.22], splits: [2, 3, 4] },
  { id: 'youtei-sunset', name: 'Youtei Sunset', colour: 'red', long: 1100, drop: 325, floor: 46, gates: [[266.5, -541.6, 0.87, 6.6], [334.2, -510.8, 1.7, 8], [619.1, -600.7, 2.28, 13.9], [832.4, -888.5, 2.55, 14], [1027.6, -1190.9, 2.57, 8]], sign: [254.5, -541.7, 0.47], splits: [2, 3] },
  { id: 'ukairo', name: 'Ukairo', colour: 'red', long: 667, drop: 190, floor: 29, gates: [[-168.5, -142, 0.63, 6.4], [-175.3, -35, 0.69, 5], [-64.1, -10.9, 0.43, 8], [-49, 173.2, 0.65, 8], [166.2, 271.1, 0.96, 8]], sign: [-174, -153.9, 1.7], splits: [1, 3] },
  { id: 'hanazono-park', name: 'Hanazono Park', colour: 'red', long: 704, drop: 171, floor: 32, gates: [[1947.3, -2094.8, 1.53, 5], [2182.3, -2106.6, 1.7, 14], [2417, -2129.2, 1.76, 14], [2635.2, -2198.8, 2, 13.1]], sign: [1939.1, -2089.6, 1.28], splits: [1, 2] },
]
// prettier-ignore
export const traps = [
  { id: 'expert-run', name: 'Expert Run', a: [-2825.1, 1457], b: [-2845.1, 1479.4], yaw: -0.73, w: 8, board: [-2879.6, 1502.3, -0.98] },
  { id: 'sky-slope', name: 'Sky Slope', a: [-2281, 1121.8], b: [-2268.3, 1148.9], yaw: 0.44, w: 8, board: [-2260.8, 1189.6, 0.19] },
  { id: 'green', name: 'Green', a: [1956.2, 148.4], b: [1965.9, 176.8], yaw: 0.33, w: 7, board: [1973.7, 218.5, 0.32] },
  { id: 'youtei-sunset', name: 'Youtei Sunset', a: [710.5, -700.5], b: [726.8, -725.7], yaw: 2.57, w: 14, board: [734.6, -768.3, 2.82] },
]
