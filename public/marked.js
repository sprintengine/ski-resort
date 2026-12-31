// The ways down from the places where a lift or a train sets people down and no run begins, such as the Jungfraujoch. tools/marked.js has found them, and they
// are `marked` in area.json. Each has a signpost that says where it goes and how far that is, and orange flags in the snow. waymarks.js draws the flags. Nothing
// here is on the screen itself, and nobody has to go that way.
const { abs, atan2, hypot, sin, cos } = Math
const FLAG = { far: 46, near: 22, bend: 0.5, wide: 4.5 }, // metres between two flags, straight on and round a bend, radians that make up for the distance, and metres from the line
  GATE = 110 // metres in which there are flags on both sides, so that the beginning looks like a way

// The flags of a way as { x, z, s, n }, where `n` counts them from the top. Beyond the first ones they are now on the one side and now on the other.
export function flags({ points: q }) {
  const all = []
  let [s, gone, bent, n] = [0, FLAG.far - 26, 0, 0] // the first ones are near the top
  for (let i = 1; i < q.length - 1; i++) {
    const a = atan2(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]),
      b = atan2(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]),
      l = hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])
    s += l
    gone += l
    bent += abs(atan2(sin(b - a), cos(b - a)))
    if (gone < FLAG.near || (gone < FLAG.far && bent < FLAG.bend)) continue
    gone = bent = 0
    for (const side of s < GATE ? [1, -1] : [n % 2 ? 1 : -1]) all.push({ x: q[i][0] + cos(b) * FLAG.wide * side, z: q[i][1] - sin(b) * FLAG.wide * side, s, n })
    n++
  }
  return all
}
// The signposts, in the shape of those of the village. `down` is what is on one that leads to nothing with a name.
export const signs = (marked, down) =>
  marked.filter((m) => m.sign).map(({ name, long, kind, sign: { way, ...at } }) => ({ ...at, rows: [{ name: name || down, colour: 'marked', way, kind, long: Math.round(long / 10) * 10 }] }))
