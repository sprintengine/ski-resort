// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'alpine-course', name: 'Alpine Course', colour: 'black', long: 756, drop: 260, floor: 31, gates: [[2238.1, -2767.6, 0.78, 5], [2501.6, -2499.4, 0.78, 8], [2767.9, -2228.3, 0.78, 8]], sign: [2226.5, -2767.3, 0.53], splits: [1] },
  { id: 'higashitateyama-long-course', name: 'Higashitateyama Long Course', colour: 'red', long: 896, drop: 275, floor: 37, gates: [[2537.3, 486.3, -1.53, 8], [2336.7, 507.6, -1.05, 5.5], [2156, 754.8, -0.89, 8], [1936.1, 791.4, -1.18, 5], [1829.3, 900, -1.05, 7.5]], sign: [2544.9, 475.4, -1.78], splits: [1, 2, 3] },
  { id: 'yakebi-coast', name: 'Yakebi Coast', colour: 'black', long: 1068, drop: 222, floor: 51, gates: [[1522.7, -2234.5, -1.22, 8], [1466.5, -2017.4, -0.16, 8], [1428.1, -1784.5, -0.17, 8], [1390.7, -1555.6, -0.16, 8], [1351.6, -1322.8, -0.02, 5], [1465.6, -1280.8, 1.47, 8]], sign: [1526.8, -2247.5, -1.49], splits: [1, 2, 3] },
  { id: 'panorama-course', name: 'Panorama Course', colour: 'red', long: 1252, drop: 261, floor: 58, gates: [[2885.4, -156.1, 2.62, 8], [2933.6, -331.3, -2.84, 8], [2787, -494.1, -2.61, 8], [2760.8, -606.1, -1.91, 8], [2421.7, -497.9, -1.31, 8], [2073.8, -410.6, -1.31, 8]], sign: [2872.3, -154.4, 2.87], splits: [2, 3, 4] },
  { id: 'upper-race-course', name: 'Upper Race Course', colour: 'red', long: 732, drop: 224, floor: 33, gates: [[1073.5, 209.7, -0.42, 7.1], [897.6, 305.3, -0.43, 7.4], [951.7, 503.6, -0.2, 8], [797.5, 748.6, -1.06, 5]], sign: [1064.7, 197, -0.67], splits: [1, 2] },
  { id: 'downhill-course', name: 'Downhill Course', colour: 'red', long: 816, drop: 190, floor: 41, gates: [[2116.8, -3656.9, 2.02, 6.2], [2320.8, -3623.2, 1.57, 8], [2610.5, -3663.6, 1.34, 8], [2853.9, -3484.4, 1.34, 5]], sign: [2104.1, -3657, 2.82], splits: [1, 2] },
  { id: 'philosophy-course', name: 'Philosophy Course', colour: 'red', long: 720, drop: 140, floor: 38, gates: [[3446.8, 857.8, -2.95, 8], [3482.1, 550.3, -2.66, 8], [3165.2, 311.4, -2.07, 8]], sign: [3437.1, 867.9, -2.69], splits: [1] },
]
// prettier-ignore
export const traps = [
  { id: 'alpine-course', name: 'Alpine Course', a: [2515.6, -2485.1], b: [2536.7, -2463.8], yaw: 0.78, w: 8, board: [2572.2, -2442.5, 1.02] },
  { id: 'higashitateyama-long-course', name: 'Higashitateyama Long Course', a: [2229.9, 654], b: [2215.8, 680.5], yaw: -0.49, w: 8, board: [2186.6, 707.1, -0.98] },
  { id: 'yakebi-coast', name: 'Yakebi Coast', a: [1471.4, -2047], b: [1466.5, -2017.4], yaw: -0.16, w: 8, board: [1449.7, -1979.6, -0.41] },
  { id: 'panorama-course', name: 'Panorama Course', a: [2857.1, -412], b: [2837.3, -434.6], yaw: -2.42, w: 8, board: [2803, -457.7, -2.17] },
]
