// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'alpen-course-i', name: 'Alpen Course I', colour: 'black', long: 916, drop: 290, floor: 38, gates: [[-1490.2, 1799.2, 2.54, 5], [-1298.7, 1495.7, 2.28, 8], [-1041.2, 1399.9, 2.11, 8], [-806.5, 1248.1, 1.94, 8]], sign: [-1490.2, 1808.9, 2.28], splits: [1, 2] },
  { id: 'riesen-slalom', name: 'Riesen Slalom', colour: 'red', long: 2276, drop: 705, floor: 83, gates: [[-2958.9, 2167.4, 1.34, 5], [-2672.2, 2221.8, 1.43, 8], [-2391.4, 2295.9, 1.46, 8], [-2083.9, 2299.6, 1.73, 8], [-1700.6, 2206.7, 1.56, 8], [-1343.3, 2302, 1.56, 8], [-1078.5, 2271.8, 1.9, 8], [-779.8, 2114, 1.7, 5]], sign: [-2963.7, 2153, 1.59], splits: [2, 4, 5] },
  { id: 'white-ribbon', name: 'White Ribbon', colour: 'black', long: 896, drop: 263, floor: 38, gates: [[669.1, -532.3, 1.56, 5], [935.9, -673.1, 1.86, 8], [1225.3, -797.1, 1.68, 8], [1282.2, -776, 0.52, 8], [1325.9, -584.8, 1.07, 8]], sign: [660.7, -524.4, 1.26], splits: [1, 3] },
  { id: 'han-no-ki-slope', name: 'Han-no-ki Slope', colour: 'red', long: 1256, drop: 320, floor: 57, gates: [[-662.3, -4632.8, 2.2, 8], [-441.6, -4601.1, 1.09, 5], [-244.2, -4464.6, 0.93, 8], [-50.2, -4324.1, 1.25, 8], [305.6, -4340.1, 1.45, 8], [461.6, -4260, 0.75, 8]], sign: [-677.2, -4637.8, 2.54], splits: [1, 3, 4] },
  { id: 'riesen-grat', name: 'Riesen Grat', colour: 'black', long: 676, drop: 169, floor: 37, gates: [[-3556.2, 2297.3, 2.04, 7.9], [-3227, 2241.5, 1.67, 8], [-2897.9, 2192.5, 2.08, 5]], sign: [-3568.2, 2291.8, 2.31], splits: [1] },
  { id: 'panorama-course', name: 'Panorama Course', colour: 'red', long: 700, drop: 226, floor: 32, gates: [[-2075.6, 2201.3, 1.3, 8], [-1864.1, 2049.2, 2.41, 8], [-1665.2, 1864.4, 2.15, 8], [-1512.8, 1816.4, 1.86, 5]], sign: [-2086.4, 2208.8, 1.01], splits: [1, 2] },
  { id: 'public-course', name: 'Public Course', colour: 'red', long: 764, drop: 200, floor: 35, gates: [[-759.4, 2121.3, 0.75, 5], [-605.9, 2283, 1.5, 8], [-360.4, 2194.9, 2.06, 8], [-109, 2123.4, 2.12, 8]], sign: [-769, 2119.3, 0.5], splits: [1, 2] },
  { id: 'satomi-ridge-course', name: 'Satomi Ridge Course', colour: 'red', long: 1051, drop: 198, floor: 55, gates: [[2917.8, -6162.8, -0.19, 6.2], [2804, -6144.1, -0.72, 8], [2808.8, -6049.1, 0.51, 8], [2956.2, -5894.6, 1.05, 8], [3135.7, -5775.6, 1.19, 8], [3476.1, -5937.5, 1.65, 8]], sign: [2910.4, -6170.2, -0.17], splits: [2, 3, 4] },
]
// prettier-ignore
export const traps = [
  { id: 'alpen-course-i', name: 'Alpen Course I', a: [-931.1, 1327.3], b: [-906.7, 1309.8], yaw: 2.19, w: 8, board: [-868.3, 1295.2, 1.92] },
  { id: 'riesen-slalom', name: 'Riesen Slalom', a: [-1786.3, 2213.6], b: [-1756.4, 2210.7], yaw: 1.67, w: 3.8, board: [-1716, 2217.4, 1.38] },
  { id: 'white-ribbon', name: 'White Ribbon', a: [1156.4, -766.3], b: [1182.5, -781.1], yaw: 2.09, w: 8, board: [1222, -779.1, 1.48] },
  { id: 'han-no-ki-slope', name: 'Han-no-ki Slope', a: [-179.5, -4414.3], b: [-154.3, -4398], yaw: 0.99, w: 8, board: [-115.8, -4382.7, 1.18] },
]
