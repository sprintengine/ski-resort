// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'rainbow-i', name: 'Rainbow I', colour: 'black', long: 924, drop: 329, floor: 34, gates: [[-650, 2044.7, 2.88, 8], [-615.1, 1848.5, -3.1, 8], [-664.1, 1659.8, -2.6, 8], [-822, 1479.6, -2.29, 8], [-1062.1, 1321.4, -2.09, 8]], sign: [-641.9, 2055.1, 2.63], splits: [1, 2, 3] },
  { id: 'gold-fantastic', name: 'Gold Fantastic', colour: 'red', long: 1196, drop: 193, floor: 67, gates: [[962.2, 1111.2, 2.18, 8], [1011.8, 1042.3, 2.98, 8], [1013.1, 826.5, 3.09, 8], [1042.4, 612.9, 2.88, 8], [1145.2, 300.9, 2.8, 8], [1268.5, -14.1, 2.5, 8]], sign: [961.6, 1124.4, 1.93], splits: [2, 3, 4] },
  { id: 'foxtrot', name: 'Foxtrot', colour: 'black', long: 744, drop: 190, floor: 38, gates: [[-219.3, -1779.4, 2.18, 8], [-54, -1916.9, 2.49, 8], [-20.3, -2010.7, 2.94, 8], [-33, -2221.3, -2.87, 8], [-91.2, -2429.3, -2.87, 8]], sign: [-219.9, -1766.2, 1.93], splits: [1, 2, 3] },
  { id: 'red', name: 'Red', colour: 'black', long: 660, drop: 158, floor: 30, gates: [[571.4, -340.7, -3.02, 8], [519.5, -664.5, -2.98, 8], [476.6, -993.7, -3.03, 8]], sign: [562, -331.4, -2.76], splits: [1] },
]
// prettier-ignore
export const traps = [
  { id: 'rainbow-i', name: 'Rainbow I', a: [-745.7, 1563.9], b: [-764, 1540.1], yaw: -2.49, w: 8, board: [-783, 1502.8, -2.61] },
  { id: 'gold-fantastic', name: 'Gold Fantastic', a: [1135.1, 329.1], b: [1145.2, 300.9], yaw: 2.8, w: 8, board: [1173.5, 269.5, 2.49] },
  { id: 'foxtrot', name: 'Foxtrot', a: [-35.6, -1963.1], b: [-26.3, -1991.6], yaw: 2.83, w: 8, board: [-8.6, -2030.8, -3.37] },
  { id: 'red', name: 'Red', a: [546.5, -494.7], b: [541.8, -524.3], yaw: -2.98, w: 7.9, board: [525.1, -562.1, -2.73] },
]
