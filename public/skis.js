// The skis that there are to choose from. Only numbers and names, so that the screen where you choose, the game and the tests can all use
// it. A saved look only holds the place of a pair in this list, so new ones go at the end.
//   width    under the foot, in millimetres. It says what they look like, and `float` is what it does: how well they float in deep snow
//   ride     what is different from the first ones, by the names of RIDE in ski.js. `arc` is the radius of a turn on the edge in metres,
//            and `ice` is how hard their edges hold on ice
export const SKIS = [
  {
    ...{ name: 'All-mountain', width: 82, float: 1 },
    says: 'A bit of everything, on the runs and beside them.',
    ride: {},
  },
  {
    ...{ name: 'Slalom', width: 66, float: 0.8 },
    says: 'Short, quick turns on the runs, on sharp edges.',
    ride: { grip: [12.8, 1], arc: 10, bite: 3.3, swing: [3.7, 2.3], wind: [0.0052, 0.0029], ice: 1.5 },
  },
  {
    ...{ name: 'Racing', width: 68, float: 0.75 },
    says: 'The fastest. Long turns, and the sharpest edges on ice.',
    ride: { grip: [14, 1], arc: 21, bite: 2.5, swing: [2.9, 2], snow: [0.031, 1], wind: [0.0046, 0.0026], ice: 1.7 },
  },
  {
    ...{ name: 'Freeride', width: 98, float: 1.2 },
    says: 'At home off the runs, and still good on them.',
    ride: { grip: [11.3, 1], arc: 16, bite: 2.3, cross: 0.88, swing: [3.3, 2.2], snow: [0.037, 1], ice: 0.8, hard: 13 },
  },
  {
    ...{ name: 'Powder', width: 116, float: 1.35 },
    says: 'They float in deep snow. Slow from edge to edge on the runs, and they slip on ice.',
    ride: { grip: [10.4, 1], arc: 19, bite: 1.9, cross: 0.72, swing: [3.1, 2.1], snow: [0.041, 1], wind: [0.0052, 0.003], ice: 0.6, hard: 13.5 },
  },
]
export const WIDE = 4 // the pair that friends see on whoever has wide ones
export const wide = (skis) => (SKIS[skis] || SKIS[0]).width > 90
