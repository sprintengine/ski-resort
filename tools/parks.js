// Lays the snow parks on the ground of an area. It writes parks.json into the folder of the area, which public/parks.js explains:
//   node tools/parks.js <area> [folder]
// Run it again whenever the area has been made afresh, after tools/ways.js. It says what is in the way.
//
// Another park is one more entry in parks.json beside this file. A line goes straight `from` one place `to` another, down the hill, and `put` names what stands on it, from
// the top: S, M, L and XL are jumps, and the rest are in JIBS of public/parks.js. Things with a + between them stand side by side. They are spread
// evenly over the line, so make it longer or name fewer of them if the tool says that there is no room. With @ and a number a thing begins, and a jump has its
// lip, so many metres down the line instead. That is for the jumps that are built of earth, which the survey shows as mounds.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { apart } from '../public/houses.js'
import { coarse } from '../public/maps.js'
import { extent, JIBS, JUMPS, STEP } from '../public/parks.js'
import { plan } from '../public/rides.js'
import { level } from '../public/ropeway.js'
import { chunks, openArea } from './open.js'

const PARKS = JSON.parse(fs.readFileSync(new URL('./parks.json', import.meta.url)))
const { atan2, ceil, cos, hypot, max, min, sin } = Math
const RUN_IN = 26, // metres before the first thing on a line, to pick up speed
  APART = 14, // and at least so many between two of them
  ASIDE = 3.4 // metres from one to the next where things stand side by side
const tidy = (v, n = 1) => +v.toFixed(n)

export async function work(id, folder) {
  const opened = await openArea(id, folder),
    { place, dir, about, maps } = opened,
    { west, north } = about,
    said = [],
    chunk = await chunks(opened, ({ height, houses, trees }) => ({ height, houses, trees })),
    edge = [west + about.first * 512 + 40, west + about.columns * 512 - 40, north + 40, north + about.rows * 512 - 40],
    { pads, boxes, lifts } = plan({ ...about, stops: place.stops, edge }, coarse([maps.near, maps.rim])),
    height = (x, z) => level(pads, x, z, chunk(x, z).height(x, z))
  const parks = (PARKS[id] || []).map(({ name, about: _, wide = 0, sign, lines: all }) => {
    const lines = all.map(({ from, to, put = '', half, pipe, hard }, n) => {
      const [x, z] = from,
        long = hypot(to[0] - x, to[1] - z),
        yaw = atan2(to[0] - x, to[1] - z),
        [a, b] = [sin(yaw), cos(yaw)],
        who = `${name}, line ${n + 1}`,
        things = put.split(' ').filter(Boolean).map((all) => all.split('@')[0].split('+')),
        fixed = put.split(' ').filter(Boolean).map((all) => +all.split('@')[1] || 0),
        w = pipe ? 0 : (half ?? max(...things.flat().map((k) => (JUMPS[k]?.half ?? 3) + 1.5)))
      // The slope as it is, without its bumps, and never up.
      let y = Array.from({ length: ceil(long / STEP) + 1 }, (_, i) => {
        const s = i * STEP
        return [-3, 0, 3].reduce((sum, o) => sum + height(x + a * s + b * o, z + b * s - a * o), 0) / 3
      })
      const raw = y
      for (let k = 0; k < 3; k++)
        y = y.map((_, i) => {
          const r = min(7, i, y.length - 1 - i)
          return y.slice(i - r, i + r + 1).reduce((p, q) => p + q, 0) / (2 * r + 1)
        })
      for (let i = 1; i < y.length; i++) y[i] = min(y[i], y[i - 1] - 0.05 * STEP)
      const moved = max(...y.map((v, i) => Math.abs(v - raw[i])))
      if (moved > 2.5) said.push(`${who}: the snow moves by ${tidy(moved)} m`)
      const sizes = things.map((all) => all.map((kind) => extent({ kind }))),
        before = sizes.map((all) => max(...all.map((e) => e[0]))),
        after = sizes.map((all) => max(...all.map((e) => e[1]))),
        sum = (l) => l.reduce((p, q) => p + q, 0),
        gap = things.length ? (long - RUN_IN - sum(before) - sum(after)) / things.length : 0,
        out = []
      if (things.length && !fixed.some(Boolean) && gap < APART) said.push(`${who}: only ${tidy(gap)} m between two things`)
      let s = RUN_IN
      things.forEach((all, i) => {
        s = fixed[i] || s + before[i]
        if (fixed[i] && i && s - before[i] - out.at(-1).s - after[i - 1] < APART) said.push(`${who}: ${all[0]} is too near to the thing before it`)
        all.forEach((kind, k) => out.push({ kind, s: tidy(s), lat: tidy((k - (all.length - 1) / 2) * ASIDE) }))
        s += after[i] + gap
      })
      const drop = (y[0] - y.at(-1)) / long
      said.push(`${who}: ${long.toFixed(0)} m long, ${(Math.atan(drop) * 57.3).toFixed(1)} degrees, from ${tidy(min(...y.slice(1).map((v, i) => Math.atan((y[i] - v) / STEP) * 57.3)))} to ${tidy(max(...y.slice(1).map((v, i) => Math.atan((y[i] - v) / STEP) * 57.3)))}, ${tidy(gap)} m between things`)
      // What is in the way.
      const R = (pipe ? pipe + 11 : w) + 1
      for (let s = 0; s <= long; s += 2)
        for (const o of Array.from({ length: 2 * ceil(R / 2) + 1 }, (_, i) => R * (i / ceil(R / 2) - 1))) {
          const [px, pz] = [x + a * s + b * o, z + b * s - a * o],
            hit = [...boxes.filter((b) => b.stops), ...chunk(px, pz).houses].find((h) => hypot(h.x - px, h.z - pz) < 60 && apart(h, px, pz) < 1)
          if (hit) said.push(`${who}: something stands at ${hit.x.toFixed(0)}, ${hit.z.toFixed(0)}`)
          about.runs.forEach((r, i) => {
            const p = r.points.find((p) => hypot(p[0] - px, p[1] - pz) < p[2] + 1)
            if (p) said.push(`${who}: run ${i} (${r.name}) at ${px.toFixed(0)}, ${pz.toFixed(0)}`)
          })
        }
      return { x, z, yaw: tidy(yaw, 4), long: tidy(long), half: tidy(w), hard, ...(pipe && { pipe: { high: pipe } }), y: y.map((v) => tidy(v, 2)), put: out }
    })
    // One strip round all of the lines.
    const yaw = lines[0].yaw,
      [a, b] = [sin(yaw), cos(yaw)],
      ends = lines.flatMap((l) => [0, l.long].flatMap((s) => [-1, 1].map((k) => [l.x + sin(l.yaw) * s + cos(l.yaw) * k * (l.pipe ? l.pipe.high + 11 : l.half + 3), l.z + cos(l.yaw) * s - sin(l.yaw) * k * (l.pipe ? l.pipe.high + 11 : l.half + 3)]))),
      s = ends.map(([x, z]) => x * a + z * b),
      t = ends.map(([x, z]) => x * b - z * a),
      mid = (min(...t) + max(...t)) / 2,
      at = (s) => [s * a + mid * b, s * b - mid * a].map((v) => tidy(v)),
      floor = [...at(min(...s)), ...at(max(...s)), tidy((max(...t) - min(...t)) / 2 + wide)]
    const [sx, sz] = sign || [lines[0].x + b * (lines[0].half + 3.5), lines[0].z - a * (lines[0].half + 3.5)]
    return { name, sign: [tidy(sx), tidy(sz), yaw], floor, lines }
  })
  return { dir, parks, said: [...new Set(said)] }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { dir, parks, said } = await work(process.argv[2], process.argv[3])
  console.log(said.join('\n'))
  if (parks.length) fs.writeFileSync(path.join(dir, 'parks.json'), JSON.stringify(parks))
}
