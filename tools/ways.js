// Works out where the queue of every lift lies, how people get away from its top, the ramps under the drag lifts, and where a rope has to be higher than the coarse
// ground says, on the fine ground of the chunks. It reads the chunks, area.json and far.bin in public/<area>, and writes ways.json there:
//   node tools/ways.js <area> [folder] [--dry]
// tools/village.js reads that file, so it has to run afterwards. What this one makes does not depend on village.bin.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { apart, atlas, KIND } from '../public/houses.js'
import { coarse } from '../public/maps.js'
import { plan } from '../public/rides.js'
import { air, lanes, level } from '../public/ropeway.js'
import { ramps } from '../public/tow.js'
import { known, named, queueFor, stepping, wayOut } from '../public/ways.js'
import { links } from './links.js'
import { chunks, openArea } from './open.js'
import { meets, rooms } from './rooms.js'

const APART = 13 // metres from a queue to the next lift or station

export async function work(id, folder) {
  const opened = await openArea(id, folder),
    { place, dir, maps } = opened,
    area = { ...opened.about, ways: false },
    found = [],
    chunk = await chunks(opened, ({ height, houses }) => (found.push(...houses), height)),
    { stops } = place,
    { west, north } = area,
    edge = [west + area.first * 512 + 40, west + area.columns * 512 - 40, north + 40, north + area.rows * 512 - 40],
    on = (pads) => (x, z) => level(pads, x, z, chunk(x, z)(x, z)),
    planned = (snow) => plan({ ...area, stops, edge, snow }, coarse([maps.near, maps.rim])),
    snow = ropes(planned(), on),
    { lifts, trains, boxes, pads } = planned(snow),
    { list } = rooms({ ...area, snow }, maps, stops),
    height = on(pads),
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
  const laid = [], // the queues so far
    stuck = [] // what has no room. All of it is said at once, because a new area usually has a few
  const free = (x, z, r) => !solid.at(x, z).some((b) => apart(b, x, z) < r) && !laid.some((b) => apart(b, x, z) < r)
  const tidy = (v, n) => +v.toFixed(n),
    spots = (pts) => pts.map((p) => p.map((v) => tidy(v, 1)))
  const out = { queues: {}, offs: {}, snow, tows: {}, links: {} },
    said = []
  for (const l of lifts) {
    if (!l.loop) continue
    const others = near.filter((e) => e.own !== l && Math.hypot(e.x - l.low.x, e.z - l.low.z) < 80 + APART),
      close = [...pads, ...laid].filter((p) => Math.hypot(p.x - l.low.x, p.z - l.low.z) < 110),
      q = queueFor(l.low, {
        height,
        runs,
        made: (more) => (x, z) => level([...close, ...more], x, z, chunk(x, z)(x, z)),
        free: (x, z, r) => free(x, z, r) && !others.some((e) => Math.hypot(e.x - x, e.z - z) < APART),
      })
    if (!q) {
      stuck.push(`There is no room for the queue of ${l.id} ${l.way.name}, at ${spots([[l.low.x, l.low.z]])}`)
      continue
    }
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
    if (!o) return void stuck.push(`There is no way off at ${name}, at ${spots([[e.x, e.z]])}`)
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
  for (const l of lifts) {
    const all = l.kind === 'drag' ? ramps(l.way, height) : []
    if (all.length) out.tows[named(l.kind, l.low)] = all
  }
  for (const s of trains.stations) off(s, 'rail', s.name)
  // Where people leave a lift, and where they come to one.
  const both = [...lifts.flatMap((l) => l.ends.map((e, i) => ({ e, own: l, off: l.cable || i, name: `${l.id} ${l.way.name}`, kind: l.kind }))), ...trains.stations.map((e) => ({ e, own: e, off: true, name: e.name, kind: 'rail' }))],
    from = both.filter((b) => b.off).map(({ e, own, name, kind }) => ({ x: out.offs[named(kind, e)].to[0], z: out.offs[named(kind, e)].to[1], own, name })),
    to = both.flatMap(({ e, own, name, kind }) => {
      if (e.lane) return [{ x: e.lane.pts.at(-1)[0], z: e.lane.pts.at(-1)[1], own, name }]
      const q = e === own.low && out.queues[named(kind, e)]
      return q ? [{ x: q.pts[q.mouth][0], z: q.pts[q.mouth][1], own, name }] : []
    }),
    linked = links({ from, to, height, runs, free: (x, z, r) => !solid.at(x, z).some((b) => apart(b, x, z) < r) })
  linked.ways.forEach((p, i) => (out.links[i] = p))
  said.push(...linked.said)
  if (stuck.length) throw new Error(stuck.join('\n'))
  return { out, said, dir }
}
// Where whatever hangs from a rope would be too near to the snow, away from the stations, and how high the rope has to be there.
function ropes({ lifts, pads }, on) {
  const out = {}
  for (const { way } of lifts) {
    if (!way.k.air) continue
    // Only the pads near by count, and there are hundreds.
    const [x, , z] = way.mid,
      height = on(pads.filter((p) => Math.hypot(p.x - x, p.z - z) < way.reach + 60))
    for (let d = 30; d <= way.whole - 30; d += 2) {
      const short = way.k.air + 0.1 - air(way, d, height)
      if (short > 0) (out[named(way.kind, way.posts[0])] ??= []).push([d, +(way.height(d) + short).toFixed(1)])
    }
  }
  return out
}
// One place on every line, so that a change can be read.
export const text = ({ queues, offs, snow, tows, links }) => {
  const part = (all) =>
    `{\n${Object.entries(all)
      .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
      .join(',\n')}\n  }`
  return `{\n  "queues": ${part(queues)},\n  "offs": ${part(offs)},\n  "snow": ${part(snow)},\n  "tows": ${part(tows)},\n  "links": ${part(links)}\n}\n`
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2),
    { out, said, dir } = await work(...args.filter((a) => !a.startsWith('--')))
  console.log(said.join('\n'))
  if (!args.includes('--dry')) fs.writeFileSync(path.join(dir, 'ways.json'), text(out))
}
