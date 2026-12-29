// The people who race from the top to the bottom. They are the same on every mountain, so that you get to know them: each has a name, clothes that
// you can tell from far away, and a way of skiing. text.js has their names and what they shout. Another one is one more line here and one there.
// How they ski, which field.js explains. `shove` is how little they care for whoever is in front of them.
const STYLES = {
  // The ones to beat.
  ace: { pace: 19.2, push: 11, grip: 9.4, wind: 0.0031, falls: 0.5, shove: 0.4, swing: 1.1, wakes: 0.1 },
  // As fast as those, and twice as often in the snow.
  wild: { pace: 20.2, push: 11, grip: 9.8, wind: 0.003, falls: 3.4, shove: 1, swing: 0.8, wakes: 0.05 },
  // Good skiers with nice turns.
  neat: { pace: 18, push: 10, grip: 8, wind: 0.0036, falls: 0.3, shove: 0.1, swing: 2.2, wakes: 0.35 },
  solid: { pace: 16.8, push: 9.5, grip: 7.2, wind: 0.0038, falls: 0.7, shove: 0.5, swing: 1.8, wakes: 0.3 },
  // They ride straight at everything and hope.
  brave: { pace: 18.6, push: 9, grip: 6.4, wind: 0.0036, falls: 4, shove: 0.8, swing: 1, wakes: 0.2 },
  // Here for the fun of it.
  merry: { pace: 15, push: 8.5, grip: 6.2, wind: 0.0042, falls: 1.6, shove: 0.3, swing: 2.8, wakes: 0.6 },
  calm: { pace: 13.2, push: 8, grip: 5.6, wind: 0.0045, falls: 0.4, shove: 0, swing: 3, wakes: 1.1 },
}
// A look: coat, trousers, helmet, goggles, bag, gear, boots and gloves, by their numbers in PALETTE of loadout.js. One number alone is a colour from
// head to toe.
const all = (c, gear = c) => [c, c, c, c, c, gear, c, c],
  duo = (a, b, gear = a) => [a, b, a, b, a, gear, b, b]
const [SKI, BOARD, SLEDGE] = [0, 1, 2]
const one = (id, style, colours, skin, more = {}) => ({ id, style, kind: SKI, goofy: false, bag: false, colours, skin, ...more })
export const RIVALS = [
  one('max', 'wild', all(21, 0), 0, { other: all(0, 21) }), // all black or all red, never anything else
  one('ingrid', 'ace', all(31, 28), 0),
  one('rocco', 'wild', all(16), 1),
  one('yuki', 'ace', duo(3, 31), 1),
  one('bruno', 'brave', all(25, 19), 2),
  one('greta', 'neat', duo(24, 14), 0),
  one('hans', 'calm', duo(29, 30), 0, { bag: true }),
  one('zara', 'ace', all(5, 14), 3),
  one('otto', 'merry', duo(16, 8), 0),
  one('lena', 'neat', duo(17, 31), 0),
  one('dash', 'wild', duo(26, 21), 2, { kind: BOARD }),
  one('nils', 'solid', duo(4, 14), 0),
  one('coco', 'merry', all(27, 3), 1),
  one('viktor', 'solid', duo(22, 21), 0),
  one('marta', 'neat', duo(11, 13), 1),
  one('piet', 'brave', duo(16, 31, 16), 0, { kind: SLEDGE }),
  one('amara', 'solid', duo(2, 10), 3),
  one('finn', 'brave', duo(7, 9), 0),
  one('sofia', 'neat', all(1, 2), 1),
  one('gus', 'calm', duo(19, 24), 2, { bag: true }),
  one('kai', 'solid', duo(12, 16), 1, { kind: BOARD, goofy: true }),
  one('elsa', 'merry', duo(28, 8), 0),
  one('tomas', 'solid', duo(0, 9), 1),
  one('nadia', 'ace', duo(21, 14), 2),
  one('bertie', 'calm', duo(14, 7), 0, { bag: true }),
  one('freya', 'brave', duo(5, 26), 0),
  one('luca', 'neat', duo(9, 0), 1),
  one('mimi', 'merry', duo(3, 2), 0, { kind: BOARD }),
  one('stefan', 'solid', all(23, 21), 0),
  one('priscilla', 'calm', duo(27, 31), 0),
  one('omar', 'solid', duo(15, 20), 3),
  one('heidi', 'merry', duo(11, 24), 0),
  one('axel', 'wild', duo(2, 21), 0),
  one('june', 'neat', duo(31, 0), 2),
  one('bjorn', 'brave', duo(8, 2), 0),
  one('rosa', 'merry', duo(0, 27), 1),
  one('walter', 'calm', duo(6, 25), 0, { kind: SLEDGE }),
  one('suki', 'solid', duo(26, 5), 1),
  one('leo', 'brave', duo(20, 16), 2, { kind: BOARD }),
].map((o, i) => ({
  ...STYLES[o.style],
  ...o,
  i,
  // Nobody is quite like the next one of their kind.
  ...((k) => ({ pace: STYLES[o.style].pace * k, grip: STYLES[o.style].grip * k }))(0.97 + 0.06 * (((i * 7) % 11) / 10)),
  ...(o.kind === SLEDGE && { swing: 0.6 }),
}))
// The order in which they stand at the start of one race. The seed shuffles them, so everybody who races together sees the same.
export function lineup(seed, many = RIVALS.length) {
  const list = RIVALS.slice()
  let h = Math.floor(seed) >>> 0 || 1
  for (let i = list.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0
    const j = Math.floor((h / 4294967296) * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list.slice(0, many)
}
