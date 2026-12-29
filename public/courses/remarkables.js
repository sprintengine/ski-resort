// The timed runs and the speed traps of one mountain. tools/courses.js makes this file, so change it there.
// prettier-ignore
export const courses = [
  { id: 'homeward-bound-run', name: 'Homeward Bound Run', colour: 'black', long: 1152, drop: 383, floor: 52, gates: [[-795.2, -119.7, -2.2, 8], [-1075.3, -333, 3.06, 8], [-914.4, -488.4, 2.33, 8], [-750.5, -646.7, 2.49, 8], [-630.2, -816.3, 2.78, 8], [-625, -948.8, 2.87, 8]], sign: [-782.5, -123.5, -2.45], splits: [1, 2, 3] },
  { id: 'casterway', name: 'Casterway', colour: 'blue', long: 1236, drop: 161, floor: 79, gates: [[1017.5, -349, -0.29, 7], [817.1, -219.9, -0.93, 7], [614.5, -85.3, -0.6, 7], [635.8, 57.5, -0.13, 7], [567.7, 363.6, -0.79, 7], [500, 402.5, -1.62, 7], [316.5, 350.1, -2.12, 7]], sign: [1026.5, -357.7, 0.34], splits: [1, 3, 4] },
  { id: 'alta-chute', name: 'Alta Chute', colour: 'black', long: 1060, drop: 221, floor: 59, gates: [[-588.6, 467.9, 1.65, 5], [-473.7, 478.4, 1.05, 8], [-323.7, 639.3, 1.14, 8], [45.1, 752.6, 1.51, 8], [208.2, 480.6, 2.62, 8]], sign: [-597.2, 461.9, 1.9], splits: [2, 3] },
]
// prettier-ignore
export const traps = [
  { id: 'homeward-bound-run', name: 'Homeward Bound Run', a: [-982.6, -423.7], b: [-960.8, -444.3], yaw: 2.33, w: 8, board: [-939.1, -479.5, 2.58] },
  { id: 'casterway', name: 'Casterway', a: [586.9, 164.2], b: [578, 192.8], yaw: -0.3, w: 7, board: [576.6, 232.1, 0.16] },
  { id: 'alta-chute', name: 'Alta Chute', a: [-376.3, 603.2], b: [-352.3, 621.3], yaw: 0.92, w: 8, board: [-322.2, 661.6, 0.92] },
]
