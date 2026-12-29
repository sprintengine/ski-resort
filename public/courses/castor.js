// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'halco-n-peregrino', name: 'Halcón Peregrino', colour: 'black', long: 2575, drop: 725, floor: 100, gates: [[-185.9, -930, -0.36, 5], [-231.6, -713.6, -0.71, 8], [-500.4, -584.9, -0.39, 6.4], [-425.3, -365.3, -0.43, 5], [-573.8, -298.8, -0.68, 8], [-746.4, -39, -0.38, 8], [-755.2, 75.6, -0.67, 8], [-948, 128, -1.06, 8], [-1153.6, 272.6, -0.86, 8], [-1364.3, 404, -0.61, 8], [-1458.2, 656.7, 0, 8], [-1372.2, 859.5, 0.58, 8]], sign: [-188.4, -939.4, -0.61], splits: [2, 5, 8] },
  { id: 'avutarda', name: 'Avutarda', colour: 'blue', long: 1008, drop: 140, floor: 63, gates: [[-564.1, 888.9, 0.81, 5.6], [-387.6, 1056.6, -0.19, 7], [-624.5, 1097.8, -1.61, 6.4], [-873.8, 1068, -1.94, 7], [-1109.8, 997, -1.22, 5]], sign: [-562.2, 875.2, 1.07], splits: [1, 2, 3] },
  { id: 'gran-castor', name: 'Gran Castor', colour: 'black', long: 2103, drop: 460, floor: 108, gates: [[-388.7, -416.5, -1.88, 5], [-610.7, -555.8, -2.3, 8], [-787.6, -748.4, -1.66, 8], [-967, -568.6, -0.62, 8], [-1172.3, -421.4, -0.86, 8], [-1328, -134.5, -0.19, 8], [-1479.7, 157.8, -0.26, 8], [-1440.1, 547.7, 0.26, 5]], sign: [-378.9, -420.4, -2.14], splits: [2, 4, 6] },
  { id: 'zorro-colorado', name: 'Zorro Colorado', colour: 'black', long: 880, drop: 246, floor: 35, gates: [[768.2, -560.8, -0.92, 7.8], [504.5, -240.3, -0.48, 8], [450.2, 65.5, -0.31, 8], [373.2, 191.1, -0.62, 8]], sign: [768.2, -578.9, -1.37], splits: [1, 2] },
]
// prettier-ignore
export const traps = [
  { id: 'halco-n-peregrino', name: 'Halcón Peregrino', a: [-628.2, -219.7], b: [-644.7, -194.7], yaw: -0.58, w: 5.5, board: [-677.6, -163.7, -0.83] },
  { id: 'avutarda', name: 'Avutarda', a: [-956.5, 1036.1], b: [-986.5, 1035.6], yaw: -1.59, w: 7, board: [-1020.8, 1012.8, -2.11] },
  { id: 'gran-castor', name: 'Gran Castor', a: [-888.8, -664.7], b: [-908.2, -641.8], yaw: -0.7, w: 8, board: [-947.5, -622.5, -0.95] },
  { id: 'zorro-colorado', name: 'Zorro Colorado', a: [614.6, -361.5], b: [590, -344.5], yaw: -0.97, w: 8, board: [551.1, -325.3, -0.9] },
]
