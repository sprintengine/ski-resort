// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'north-hoback', name: 'North Hoback', colour: 'black', long: 1164, drop: 609, floor: 36, gates: [[-961.1, 1179.8, 0.99, 5.8], [-662.7, 1246.9, 1.25, 8], [-367.7, 1369.8, 1.1, 8], [-159, 1524.7, 0.93, 8], [52.4, 1682.9, 0.93, 5]], sign: [-964.4, 1170.5, 1.22], splits: [1, 2, 3] },
  { id: 'wide-open', name: 'Wide Open', colour: 'red', long: 960, drop: 410, floor: 34, gates: [[544.8, -1195.1, -0.08, 7.9], [540.7, -987, 0.26, 5], [600.1, -783.6, 0.31, 5.9], [695.6, -533.8, 0.51, 8], [834.5, -305.1, 0.68, 8]], sign: [535.1, -1204, -0.34], splits: [1, 2, 3] },
  { id: 'rawlins-bowl', name: 'Rawlins Bowl', colour: 'black', long: 1100, drop: 491, floor: 35, gates: [[-353.7, 879.3, 1.13, 6.8], [-122.1, 949.5, 1.07, 8], [-57.3, 1038.3, 1.1, 8], [277, 1158.2, 1.24, 8], [624.3, 1279, 1.14, 5]], sign: [-365.6, 885.6, 0.88], splits: [1, 3] },
  { id: 'rendezvous-trail', name: 'Rendezvous Trail', colour: 'red', long: 1664, drop: 402, floor: 84, gates: [[-1784.7, 563.3, -0.12, 8], [-1663.4, 864.9, 0.67, 6.6], [-1451.7, 1004, 1.3, 8], [-1271.3, 995.2, 1.92, 7.9], [-1137.8, 909.7, 1.71, 8], [-873.3, 965.8, 1.57, 5.2], [-651.2, 940.6, 1.41, 8], [-434.9, 906.3, 2.24, 8]], sign: [-1794.2, 554.1, -0.37], splits: [1, 3, 5] },
  { id: 'buffalo-bowl', name: 'Buffalo Bowl', colour: 'black', long: 852, drop: 420, floor: 27, gates: [[-33.3, 745.5, 1.12, 5], [152.2, 847.4, 1, 8], [331.2, 960.9, 1.05, 8], [501.7, 1081.1, 0.69, 8], [684.6, 1189.5, 0.77, 8]], sign: [-33.3, 727.2, 1.37], splits: [1, 2, 3] },
  { id: 'werner', name: 'Werner', colour: 'red', long: 1068, drop: 345, floor: 40, gates: [[1340.3, -813.7, -0.22, 6.8], [1316.4, -681.1, 0.13, 8], [1378.6, -531.4, 0.05, 5], [1313.2, -356.6, -0.17, 8], [1334.2, -142.3, 0.22, 7.3], [1443.9, 73, 0.72, 8], [1557.8, 103.9, 1.42, 8]], sign: [1349.8, -820.2, 0.08], splits: [2, 3, 4] },
  { id: 'crowheart', name: 'Crowheart', colour: 'black', long: 776, drop: 350, floor: 31, gates: [[1490.1, -1273.9, 1.97, 6.7], [1845.5, -1294.8, 1.12, 8], [2024.5, -1093.7, 0.5, 8], [2040.5, -959.8, 0.2, 5]], sign: [1486.6, -1256.8, 1.59], splits: [1, 2] },
  { id: 'sundance', name: 'Sundance', colour: 'red', long: 740, drop: 322, floor: 26, gates: [[61.1, -343.9, 0.81, 5], [343, -107.7, 0.92, 8], [618.9, 139.4, 0.75, 5]], sign: [51.4, -345.3, 0.56], splits: [1] },
]
// prettier-ignore
export const traps = [
  { id: 'north-hoback', name: 'North Hoback', a: [-256.7, 1451.6], b: [-232.6, 1469.5], yaw: 0.93, w: 8, board: [-194.3, 1485.1, 1.18] },
  { id: 'wide-open', name: 'Wide Open', a: [756.7, -425.9], b: [771.8, -400], yaw: 0.53, w: 8, board: [800.5, -370.4, 0.78] },
  { id: 'rawlins-bowl', name: 'Rawlins Bowl', a: [146.5, 1097.5], b: [167.6, 1118.8], yaw: 0.78, w: 8, board: [196.6, 1152.7, 1.07] },
  { id: 'rendezvous-trail', name: 'Rendezvous Trail', a: [-1319.5, 1008.5], b: [-1290.5, 1000.5], yaw: 1.84, w: 8, board: [-1264.6, 983.1, 2.36] },
]
