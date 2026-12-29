// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'yankee-slalom', name: 'Yankee Slalom', colour: 'black', long: 1127, drop: 236, floor: 60, gates: [[1118, -1840.5, -2.61, 6.6], [1052.3, -1950.1, -2.32, 8], [907.2, -2037.9, -3.03, 8], [937.1, -2204.3, -3, 8], [875.8, -2345.8, -3.05, 8], [860.8, -2641.9, 3.07, 8], [951.3, -2797.9, 2.98, 5]], sign: [1128.3, -1837.2, -2.86], splits: [2, 4, 5] },
  { id: 'main-trunk', name: 'Main Trunk', colour: 'red', long: 1463, drop: 391, floor: 58, gates: [[387.1, 2427.2, -1.37, 5.6], [103, 2547.8, -1.42, 8], [-56, 2508.5, -1.02, 8], [-163.2, 2771.7, -0.63, 8], [-395.7, 2959, -0.78, 8], [-610, 3167.5, -0.7, 8], [-612.9, 3245.6, 0.38, 8]], sign: [397, 2435.5, -1.12], splits: [1, 3, 4] },
  { id: 'why-not', name: 'Why Not', colour: 'blue', long: 908, drop: 217, floor: 42, gates: [[-72.4, 2994.6, -2.18, 7], [-142.4, 2976.4, -1.03, 7], [-316.1, 3140.9, -1.01, 7], [-594.9, 3251.5, -1.06, 7], [-790.4, 3434.8, 0.09, 5]], sign: [-71.5, 3007.3, -1.93], splits: [2, 3] },
  { id: 'amphitheatre', name: 'Amphitheatre', colour: 'black', long: 704, drop: 191, floor: 30, gates: [[897.6, -2176.9, -2.08, 6.7], [635.3, -2407.6, -2.53, 8], [556.5, -2744, 3.09, 8]], sign: [900.9, -2166.3, -1.83], splits: [1] },
  { id: 'turn-pipe', name: 'Turn-Pipe', colour: 'red', long: 892, drop: 271, floor: 36, gates: [[781.3, -1008.1, 2.35, 5], [830, -1142.1, -3.08, 8], [744.6, -1394.7, -2.67, 8], [599.6, -1580.5, -2.51, 8], [423.4, -1738.5, -2.31, 5]], sign: [781.6, -996.5, 2.1], splits: [1, 2, 3] },
  { id: 'broken-leg-gully', name: 'Broken Leg Gully', colour: 'black', long: 804, drop: 153, floor: 39, gates: [[1450.6, -2356.7, 2.54, 6.4], [1393.1, -2553.4, -2.61, 8], [1340.7, -2765.5, -2.58, 7.8], [1074.5, -2991, -2.37, 5]], sign: [1451.7, -2344.9, 2.15], splits: [1, 2] },
  { id: 'shirt-front', name: 'Shirt Front', colour: 'red', long: 744, drop: 219, floor: 32, gates: [[1350.8, -1328.6, -2.86, 6.2], [1306.7, -1584.5, -2.95, 8], [1233.3, -1837.7, -3.03, 7.8], [1266.4, -2052.6, -3.08, 5]], sign: [1346, -1318.9, -2.61], splits: [1, 2] },
  { id: 'milk-run', name: 'Milk Run', colour: 'red', long: 680, drop: 176, floor: 30, gates: [[366.4, -1793.4, 2.49, 5], [212.9, -2072.5, -2.87, 7.1], [187.3, -2410.3, 3.06, 8]], sign: [367.3, -1781.5, 2.13], splits: [1] },
]
// prettier-ignore
export const traps = [
  { id: 'yankee-slalom', name: 'Yankee Slalom', a: [909.4, -2252.2], b: [896.6, -2279.3], yaw: -2.7, w: 8, board: [872, -2314, -2.66] },
  { id: 'main-trunk', name: 'Main Trunk', a: [-403.9, 2967.7], b: [-424.5, 2989.5], yaw: -0.76, w: 8, board: [-448.5, 3043.9, -0.51] },
  { id: 'why-not', name: 'Why Not', a: [-339.9, 3151.4], b: [-367.8, 3162.4], yaw: -1.2, w: 7, board: [-427.6, 3196.2, -0.95] },
  { id: 'amphitheatre', name: 'Amphitheatre', a: [788.9, -2269], b: [768.6, -2291.1], yaw: -2.4, w: 5.3, board: [757, -2323.7, -2.65] },
]
