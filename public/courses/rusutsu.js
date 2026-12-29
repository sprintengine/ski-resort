// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'heavenly-ridge-a', name: 'Heavenly Ridge A', colour: 'black', long: 1200, drop: 294, floor: 68, gates: [[1377.5, 2895, 1.81, 8], [1587.8, 2743.3, 2.38, 8], [1798.4, 2587, 2.33, 8], [1969.5, 2293.3, 2.3, 8], [2251, 2138.1, 2.21, 5.2]], sign: [1367.6, 2886.1, 2.01], splits: [1, 2, 3] },
  { id: 'eva', name: 'Eva', colour: 'red', long: 688, drop: 150, floor: 36, gates: [[-1859.8, -2228.4, 1.64, 8], [-1657.7, -2241.5, 1.41, 8], [-1309.4, -2144.5, 1.51, 8], [-1202.4, -2185.1, 2.24, 8]], sign: [-1867, -2217.3, 1.4], splits: [1, 2] },
  { id: 'giant', name: 'Giant', colour: 'black', long: 1104, drop: 263, floor: 52, gates: [[-2224.4, -2251.8, 0.86, 5.1], [-2119.1, -2138, 1.15, 8], [-1834.3, -2127.5, 1.31, 8], [-1616, -2015.4, 1.49, 8], [-1411.3, -2011.5, 1.86, 8], [-1257, -2135.1, 2.69, 8]], sign: [-2221.3, -2267.9, 1.12], splits: [1, 2, 4] },
]
// prettier-ignore
export const traps = [
  { id: 'heavenly-ridge-a', name: 'Heavenly Ridge A', a: [1850.2, 2465.8], b: [1858.3, 2436.9], yaw: 2.87, w: 8, board: [1865.7, 2394.7, 2.8] },
  { id: 'eva', name: 'Eva', a: [-1579.4, -2217.5], b: [-1551.2, -2207.3], yaw: 1.22, w: 8, board: [-1510, -2203.6, 1.47] },
  { id: 'giant', name: 'Giant', a: [-1669.5, -2031.6], b: [-1641, -2022.2], yaw: 1.25, w: 8, board: [-1599.3, -2027.2, 1.94] },
]
