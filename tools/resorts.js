// Puts the resorts that have a small file of their own, tools/areas/<id>.json, on the list of the game:
//   node tools/resorts.js
// It writes public/resorts.js for the game and courses.js for the servers, and an empty list for whatever has not been made of a new resort
// yet, so that it can be looked at at once. `area` in such a file is an entry of public/areas.js without `size`, `cell` and `data`, and
// tools/README.md says what else may stand there. A test says so when this was forgotten.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const FOLDER = new URL('./areas/', import.meta.url),
  PUBLIC = new URL('../public/', import.meta.url),
  NEEDS = ['name', 'where', 'globe', 'west', 'north', 'model', 'summit', 'peaks', 'starts'],
  EMPTY = {
    courses: '// prettier-ignore\nexport const courses = []\n// prettier-ignore\nexport const traps = []\n',
    drops: 'export const drops = []\n',
  }
// Everything that the small files say, by the id of the resort.
export const small = () =>
  readdirSync(FOLDER)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ id: f.slice(0, -5), ...JSON.parse(readFileSync(new URL(f, FOLDER), 'utf8')) }))
// What the small file of one of them says, or nothing.
export const about = (id) => small().find((s) => s.id === id)

const lit = (v) =>
  typeof v === 'string'
    ? v.includes("'") ? JSON.stringify(v) : `'${v}'`
    : Array.isArray(v)
      ? `[${v.map(lit).join(', ')}]`
      : v && typeof v === 'object'
        ? `{ ${Object.entries(v)
            .map(([k, v]) => `${/^[a-z]\w*$/i.test(k) ? k : lit(k)}: ${lit(v)}`)
            .join(', ')} }`
        : String(v)
function entry({ id, area }) {
  for (const k of NEEDS) if (area?.[k] === undefined) throw new Error(`tools/areas/${id}.json has no \`area.${k}\``)
  if (!/^[a-z][a-z0-9]*$/.test(id)) throw new Error(`${id} has to be a short name in small letters`)
  if (!area.starts.some((s) => s.id === area.summit)) throw new Error(`${id}: no start is the summit ${area.summit}`)
  const extra = existsSync(new URL(`${id}/extra.json`, PUBLIC)) && { extra: true }
  return { ...{ id, name: area.name, where: area.where, size: 2048, cell: 2, data: `${id}/`, stops: [] }, ...area, ...extra }
}
export const resorts = (all = small()) =>
  `// The resorts that are made from one small file each. tools/resorts.js writes this from tools/areas/<id>.json, so change them there.\n` +
  `// prettier-ignore\nexport const RESORTS = [\n${all.map((s) => `  ${lit(entry(s))},\n`).join('')}]\n`
// `ids` are those of all areas.
export const courses = (ids) =>
  `// The timed runs of all mountains, for the servers and the tests. The game only brings those of one. tools/resorts.js writes this.\n` +
  `import { enter } from './public/courses.js'\n${ids.map((id) => `import * as ${id} from './public/courses/${id}.js'\n`).join('')}\n` +
  `for (const [id, all] of Object.entries({ ${ids.join(', ')} })) enter(id, all)\n`

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = resorts()
  writeFileSync(new URL('resorts.js', PUBLIC), text)
  const { AREAS } = await import('../public/areas.js'),
    ids = AREAS.map((a) => a.id)
  if (new Set(ids).size < ids.length) throw new Error('Two areas have the same id')
  for (const [kind, empty] of Object.entries(EMPTY))
    for (const id of ids) {
      const file = new URL(`${kind}/${id}.js`, PUBLIC)
      if (!existsSync(file)) writeFileSync(file, empty)
    }
  // The game asks for the streams of every real place, and a file that is not there would stand in the console as a mistake.
  for (const { data } of AREAS)
    if (data && existsSync(new URL(data, PUBLIC)) && !existsSync(new URL(`${data}water.bin`, PUBLIC))) writeFileSync(new URL(`${data}water.bin`, PUBLIC), deflateSync('{"streams":[]}'))
  writeFileSync(new URL('../courses.js', import.meta.url), courses(ids))
  console.log(`${ids.length} areas, ${text.length} bytes of resorts`)
}
