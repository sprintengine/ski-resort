// The pubs. Each one stands where there is a real bar, but the names are made up. x and z are the middle of the tables outside, y is the
// height of the snow there, and `yaw` is the way that they look, with the house behind them. test/pubs.test.js looks whether there is room.
export const PUBS = {
  wengen: [
    { name: 'The Tipsy Marmot', x: -3553.0, y: 77.7, z: -3753.0, yaw: -1.35 },
    { name: 'The Yodelling Goat', x: -3562.4, y: 86.1, z: -3932.5, yaw: -2.03 },
    { name: 'The Last Run', x: -3565.5, y: 74.2, z: -3664.0, yaw: -1.04 },
    { name: 'The Crooked Pole', x: -3519.3, y: 75.7, z: -3657.1, yaw: 0.57 },
    { name: 'The Dizzy Hare', x: -3410.4, y: 76.0, z: -3640.0, yaw: 0.80 },
    { name: 'The Wobbly Cow', x: -4574.5, y: -395.8, z: -2223.4, yaw: 1.63 },
    { name: 'The Thirsty Ibex', x: -4447.4, y: -408.9, z: -1798.3, yaw: 1.33 },
    { name: 'The Lost Glove', x: -4585.6, y: -390.3, z: -2415.7, yaw: 1.36 },
    { name: 'The Foggy Goggle', x: -5556.6, y: 451.0, z: 1274.6, yaw: -2.15 },
    { name: 'The Wet Sock', x: -2975.3, y: 506.6, z: -858.1, yaw: -0.25 },
    { name: 'The Snoring Bear', x: -495.5, y: 861.4, z: -1457.6, yaw: 2.12 },
    { name: 'The Hot Toddy', x: 301.9, y: 680.6, z: -2093.8, yaw: -0.57 },
    { name: 'The Merry Avalanche', x: -1953.4, y: 1025.5, z: -4300.0, yaw: 0.36 },
    { name: 'The Frozen Moustache', x: -346.0, y: 607.1, z: -5113.6, yaw: -0.45 },
    { name: 'One More Then Home', x: 3782.7, y: -251.4, z: -5606.7, yaw: 0 },
    { name: 'The Melted Fondue', x: 5449.4, y: -160.9, z: -5729.4, yaw: 0.10 },
    { name: 'The Singing Kettle', x: 5527.7, y: -160.9, z: -5748.0, yaw: 0.11 },
  ],
  stanton: [
    { name: 'The Dancing Boots', x: 3915.9, y: 209.1, z: 1282.6, yaw: -0.94 },
    { name: 'The Barmy Badger', x: 3917.0, y: 256.7, z: 1065.1, yaw: -1.19 },
    { name: 'The Jolly Yeti', x: 4460.6, y: 102.4, z: 1188.5, yaw: 2.68 },
    { name: 'The Purple Moose', x: 4668.9, y: 89.0, z: 1075.2, yaw: 2.76 },
    { name: 'The Spilled Schnapps', x: 4690.5, y: 88.1, z: 1063.4, yaw: -1.81 },
    { name: 'The Woolly Hat', x: 4627.8, y: 94.1, z: 1038.7, yaw: -2.03 },
    { name: 'The Sleepy Dormouse', x: 4699.5, y: 88.4, z: 971.6, yaw: -0.78 },
    { name: 'The Bent Ski', x: 4731.8, y: 87.3, z: 1013.4, yaw: -1.91 },
    { name: 'The Good Excuse', x: 4807.8, y: 85.6, z: 864.0, yaw: 0.75 },
    { name: 'The Giddy Chamois', x: 5157.9, y: 81.3, z: 441.7, yaw: -0.83 },
    { name: 'The Sunburnt Nose', x: 4802.0, y: 825.4, z: 3855.6, yaw: 1.24 },
    { name: 'The Long Lunch', x: 3399.8, y: 645.9, z: 233.7, yaw: -1.50 },
    { name: 'The Hiccup', x: 4566.6, y: 98.1, z: 1184.4, yaw: 2.45 },
    { name: 'The Loud Accordion', x: 4658.8, y: 89.8, z: 1117.5, yaw: 2.67 },
    { name: 'The Round Table', x: 4425.7, y: 104.5, z: 1263.2, yaw: -0.33 },
    { name: 'The Hungry Crow', x: 5497.3, y: 142.9, z: -77.7, yaw: 1.21 },
    { name: 'The End of the Road', x: -3507.6, y: 208.8, z: 192.3, yaw: -1.69 },
  ],
}
export const pubsOf = (area) => PUBS[area] || []
const HEARD = 80 // metres
// How well the nearest pub can be heard at a place, from 0 to 1.
export function chatter(pubs, { x, y, z }) {
  const far = pubs.reduce((least, p) => Math.min(least, Math.hypot(p.x - x, p.y - y, p.z - z)), HEARD)
  return (1 - far / HEARD) ** 1.5
}
// Where the guests stand, as [to the side, forwards, the way they look, the hand of a clock that each one drinks by].
export const GUESTS = [
  [-2.55, -0.1, 1.5, 0],
  [-1.5, 0.95, 2.9, 2.1],
  [0.75, 0.1, 1.45, 4.4],
  [1.75, 1.05, 3.3, 1.2],
  [2.6, -0.25, -1.4, 3.3],
]
export const TABLES = [[-1.6, 0], [1.7, 0.05]]
// A place in front of a pub, as [x, z].
export const spot = ({ x, z, yaw }, u, v) => [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)]
