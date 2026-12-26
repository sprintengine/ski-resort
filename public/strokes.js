// Edges that a brush has left, for the cards of the lessons, the pages of the sketchbook and whatever people say.
const mix = (a, b, t) => a + (b - a) * t
// The outline of one broad stroke of a brush, with bristles at both ends, as a shape to cut things out with.
export function stroke(seed, deep = 0.04, rough = 0.02) {
  const wave = (v, k) => Math.sin(v * k + seed * 1.7 * k) * 0.5 + 0.5,
    // How far in the paint ends at the height `v`, and further in at the corners. `other` makes the two ends differ.
    end = (v, other) => {
      const corner = Math.abs(2 * v - 1) ** 6,
        hair = 0.45 * wave(v + other, 5) + 0.3 * wave(v + other, 19) + 0.5 * wave(v + other, 71) * wave(v + other, 27)
      return deep * mix(hair, 2.6, corner)
    },
    flat = (v) => rough * (0.6 * wave(v, 6) + 0.4 * wave(v, 15)),
    out = [],
    say = (x, y) => out.push(`${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`)
  for (let i = 0; i <= 20; i++) say(mix(2.6 * deep, 1 - 2.6 * deep, i / 20), flat(i / 20))
  for (let i = 1; i < 70; i++) say(1 - end(i / 70, 0), mix(rough, 1 - rough, i / 70))
  for (let i = 20; i >= 0; i--) say(mix(2.6 * deep, 1 - 2.6 * deep, i / 20), 1 - flat(i / 20 + 3))
  for (let i = 69; i > 0; i--) say(end(i / 70, 2), mix(rough, 1 - rough, i / 70))
  return `polygon(${out.join()})`
}
