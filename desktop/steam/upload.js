// Makes the two or three small files that Steam's upload program reads, and prints the command that sends the game. It sends nothing.
//   STEAM_DEPOT_WINDOWS=1234561 STEAM_USER=our_build_account node steam/upload.js
// The number of the game is `steamApp` in package.json. STEAM_DEPOT_LINUX is only needed for a Linux version of its own.
// STEAM_PREVIEW=1 tries it without sending. STEAM_BRANCH is `beta` unless it is given.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url)),
  ROOT = dirname(HERE),
  OUT = join(ROOT, 'steam-out'),
  { steamApp, version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')),
  env = process.env,
  stop = (why) => {
    console.error(why)
    process.exit(1)
  }
const depots = { windows: env.STEAM_DEPOT_WINDOWS, linux: env.STEAM_DEPOT_LINUX },
  FOLDER = { windows: 'win-unpacked', linux: 'linux-unpacked' },
  wanted = Object.keys(depots).filter((k) => depots[k])
if (steamApp === 480) stop('package.json still has the number of Valve’s test game. Put your own in steamApp, and build again.')
if (!wanted.length) stop('Set STEAM_DEPOT_WINDOWS to the number of the depot for Windows.')
for (const k of wanted) {
  if (!/^\d+$/.test(depots[k])) stop(`The depot for ${k} has to be a number.`)
  if (!existsSync(join(ROOT, 'dist', FOLDER[k]))) stop(`Build it first: npm run ${k}`)
}
const words = {
  STEAM_DEPOT_WINDOWS: depots.windows,
  STEAM_DEPOT_LINUX: depots.linux,
  STEAM_APP: steamApp,
  VERSION: version,
  PREVIEW: env.STEAM_PREVIEW ? 1 : 0,
  BRANCH: env.STEAM_PREVIEW ? '' : (env.STEAM_BRANCH ?? 'beta'),
  DIST: join(ROOT, 'dist'),
  LOGS: join(OUT, 'logs'),
}
mkdirSync(words.LOGS, { recursive: true })
// A line about a depot that is not wanted goes.
const fill = (name) =>
  writeFileSync(
    join(OUT, name),
    readFileSync(join(HERE, name), 'utf8')
      .split('\n')
      .filter((l) => !Object.keys(depots).some((k) => !depots[k] && l.includes(`STEAM_DEPOT_${k.toUpperCase()}`)))
      .map((l) => (l.trim().startsWith('//') ? l : l.replace(/"([A-Z_]+)"/g, (all, w) => (w in words ? `"${words[w]}"` : all))))
      .join('\n'),
  )
fill('app.vdf')
for (const k of wanted) fill(`depot_${k}.vdf`)
console.log(`steamcmd +login ${env.STEAM_USER || '<build account>'} +run_app_build "${join(OUT, 'app.vdf')}" +quit`)
