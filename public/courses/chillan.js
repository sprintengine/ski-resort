// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'huemul', name: 'Huemul', colour: 'black', long: 1332, drop: 416, floor: 50, gates: [[1027.3, -471.6, -0.69, 8], [941.8, -366, -0.3, 8], [952.1, -236, -0.52, 8], [779.5, -52.6, -0.85, 8], [675.7, 13.6, -1.34, 8], [299.7, 72.6, -1.08, 5], [124.6, 314.2, -0.23, 5]], sign: [1040.5, -471, -0.44], splits: [2, 4, 5] },
  { id: 'tres-mari-as-altas', name: 'Tres Marías Altas', colour: 'red', long: 1435, drop: 203, floor: 91, gates: [[886.5, -1548.2, 2.83, 8], [892.6, -1633.3, -2.21, 8], [665.1, -1676.7, -1.61, 8], [454.1, -1583.4, -0.96, 8], [268.1, -1395.2, -0.77, 8], [49, -1248.6, -0.7, 8], [-41, -1088.8, -0.29, 8], [-38.3, -957.8, 0.21, 8]], sign: [894, -1537.4, 2.58], splits: [2, 4, 5] },
  { id: 'tres-mari-as-bosque', name: 'Tres Marías Bosque', colour: 'blue', long: 1703, drop: 260, floor: 94, gates: [[-1485.9, 48.3, 0.47, 6.8], [-1502, 407.7, 0.25, 7], [-1358, 550.2, -0.07, 7], [-1464.2, 627.5, -0.41, 7], [-1530, 877.7, -0.11, 7], [-1506.3, 992.9, -0.27, 7], [-1578.1, 1105.9, 0.11, 7], [-1482.9, 1335.2, 0.79, 7], [-1317.8, 1378.1, 1.7, 7]], sign: [-1497.1, 47.4, 0.44], splits: [1, 3, 6] },
  { id: 'campo', name: 'Campo', colour: 'red', long: 1232, drop: 197, floor: 66, gates: [[-1510, 391.6, -0.75, 8], [-1692.6, 604.6, -0.39, 8], [-1762.8, 808.2, -0.27, 8], [-1771.7, 1026.2, 0.06, 8], [-1666.6, 1243, 0.72, 8], [-1439.5, 1373, 1.6, 5]], sign: [-1512.3, 378.5, -1], splits: [1, 3, 4] },
]
// prettier-ignore
export const traps = [
  { id: 'huemul', name: 'Huemul', a: [935.2, -219], b: [913.5, -198.2], yaw: -0.81, w: 8, board: [892.7, -163.1, -0.5] },
  { id: 'tres-mari-as-altas', name: 'Tres Marías Altas', a: [505.5, -1610.2], b: [478.8, -1596.6], yaw: -1.1, w: 8, board: [452.3, -1568, -0.55] },
  { id: 'tres-mari-as-bosque', name: 'Tres Marías Bosque', a: [-1483.7, 323], b: [-1493.3, 351.4], yaw: -0.33, w: 7, board: [-1493.9, 396.9, 0.35] },
  { id: 'campo', name: 'Campo', a: [-1754.8, 1089.4], b: [-1741.5, 1116.3], yaw: 0.46, w: 8, board: [-1714.3, 1146.3, 0.81] },
]
