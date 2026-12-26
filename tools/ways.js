// Works out where the queue of every lift lies and how people get away from its top, on the fine ground of the chunks. It reads the
// chunks, area.json and far.bin in public/wengen, and writes ways.json there:
//   node tools/ways.js [folder] [--dry]
// tools/village.js reads that file, so it has to run afterwards. What this one makes does not depend on village.bin.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { AREAS } from '../public/areas.js'
import { apart, atlas, KIND } from '../public/houses.js'
import { coarse } from '../public/maps.js'
import { plan } from '../public/rides.js'
import { lanes, level } from '../public/ropeway.js'
import { COLUMNS, FIRST, nearest, NORTH, ROWS, SIZE, unpack, unpackFar, WEST } from '../public/unpack.js'
import { known, named, queueFor, stepping, wayOut } from '../public/ways.js'
import { meets, rooms } from './rooms.js'

const APART = 13 // metres from a queue to the next lift or station

export async function work(dir) {
  const read = (name) => fs.readFileSync(path.join(dir, name)),
    area = { ...JSON.parse(read('area.json')), ways: false },
    maps = await unpackFar(read('far.bin')),
    chunks = new Map(),
    found = []
  for (let c = FIRST; c < COLUMNS; c++)
    for (let r = 0; r < ROWS; r++) {
      if (!fs.existsSync(path.join(dir, `${c}_${r}.bin`))) continue
      const { height, houses } = await unpack(read(`${c}_${r}.bin`), c, r)
      chunks.set(`${c}_${r}`, height)
      found.push(...houses)
    }
  const survey = (x, z) => chunks.get(nearest(Math.floor((x - WEST) / SIZE), Math.floor((z - NORTH) / SIZE)).join('_'))(x, z),
    { west, north, stops } = AREAS.find((a) => a.data),
    edge = [west + area.first * 512 + 40, west + area.columns * 512 - 40, north + 40, north + area.rows * 512 - 40],
    { lifts, trains, boxes, pads } = plan({ ...area, stops, edge }, coarse([maps.near, maps.rim])),
    { list } = rooms(area, maps),
    height = (x, z) => level(pads, x, z, survey(x, z)),
    runs = known(area.runs)
  // The houses of the survey that will stand there. Those at a station or under a rope that is low go whatever the queue does.
  const taken = atlas(list, 32, (b) => Math.hypot(b.w, b.d) / 2 + 30),
    ends = [...lifts.flatMap((l) => l.ends.map((e) => ({ ...e, own: l }))), ...trains.stations],
    near = ends.flatMap((e) => [e, ...(e.lane ? [{ x: e.lane.pts[3][0], z: e.lane.pts[3][1], own: e.own }] : [])]),
    houses = found.filter(
      (h) =>
        h.kind !== KIND.station &&
        ends.some((e) => Math.hypot(e.x - h.x, e.z - h.z) < 260) &&
        !taken.at(h.x, h.z).some((b) => !(b.under > height(h.x, h.z) + h.h + 4) && meets(h, b)) &&
        !runs.near(h.x, h.z, 60).some((p) => apart(h, p.x, p.z) < p.w + 1),
    )
  const tracks = list.filter((b) => b.under === undefined && b.w === 6),
    solid = atlas([...houses, ...boxes.filter((b) => b.stops), ...tracks], 32, (b) => Math.hypot(b.w, b.d) / 2 + 8)
  const laid = [] // the queues so far
  const free = (x, z, r) => !solid.at(x, z).some((b) => apart(b, x, z) < r) && !laid.some((b) => apart(b, x, z) < r)
  const tidy = (v, n) => +v.toFixed(n),
    spots = (pts) => pts.map((p) => p.map((v) => tidy(v, 1)))
  const out = { queues: {}, offs: {} },
    said = []
  for (const l of lifts) {
    if (!l.loop) continue
    const others = near.filter((e) => e.own !== l && Math.hypot(e.x - l.low.x, e.z - l.low.z) < 80 + APART),
      q = queueFor(l.low, {
        height,
        runs,
        free: (x, z, r) => free(x, z, r) && !others.some((e) => Math.hypot(e.x - x, e.z - z) < APART),
      })
    if (!q) throw new Error(`There is no room for the queue of ${l.id} ${l.way.name}`)
    out.queues[named(l.kind, l.low)] = {
      ...{ mouth: q.mouth, pts: spots(q.pts) },
      pads: q.pads.map((p) => ({
        ...{ x: tidy(p.x, 2), z: tidy(p.z, 2), a: tidy(p.a, 4), w: p.w, d: tidy(p.d, 1), rim: p.rim },
        ...{ y: tidy(p.y, 2), gx: tidy(p.gx, 4), gz: tidy(p.gz, 4) },
      })),
    }
    laid.push(...q.pads)
    const far = lanes(l.way, q)[0].far
    said.push(
      `queue ${l.id} ${l.way.name}: dug ${q.dug.toFixed(1)} m, grade ${q.grade}, ${q.far.toFixed(0)} m from a run, turn ${((q.turned * 180) / Math.PI).toFixed(0)}, ${(q.busy * 100).toFixed(0)}% on runs, ${far.at(-1).toFixed(0)} m long`,
    )
  }
  const off = (e, kind, name) => {
    const { from, yaw, under } = stepping(e, kind),
      o = wayOut(from, yaw, { height, free, runs, under })
    if (!o) throw new Error(`There is no way off at ${name}`)
    out.offs[named(kind, e)] = {
      to: spots([o.to])[0],
      yaw: tidy(o.yaw, 3),
      gaze: tidy(o.gaze, 3),
      clear: o.clear,
      look: o.look,
    }
    said.push(`off ${name}: cost ${o.cost.toFixed(1)}`)
  }
  for (const l of lifts)
    l.ends.forEach((e, i) => (l.cable || i) && off(e, l.kind, `${l.id} ${l.way.name} ${i ? 'top' : 'low'}`))
  for (const s of trains.stations) off(s, 'rail', s.name)
  return { out, said }
}
// One place on every line, so that a change can be read.
export const text = ({ queues, offs }) => {
  const part = (all) =>
    `{\n${Object.entries(all)
      .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
      .join(',\n')}\n  }`
  return `{\n  "queues": ${part(queues)},\n  "offs": ${part(offs)}\n}\n`
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2),
    dir = args.find((a) => !a.startsWith('--')) || new URL('../public/wengen', import.meta.url).pathname,
    { out, said } = await work(dir)
  console.log(said.join('\n'))
  if (!args.includes('--dry')) fs.writeFileSync(path.join(dir, 'ways.json'), text(out))
}
