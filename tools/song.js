// Gets a song ready for the game: evens out how loud it is, fades it in and out, and saves it in public/music.
//   node tools/song.js "Deep Reverb.wav" "Deep Reverb"
// Then add its name to SONGS in public/music.js. It needs ffmpeg.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const LOUDNESS = -18, // LUFS
  IN = 5, // seconds
  OUT = 10
const [from, title] = process.argv.slice(2)
if (!title) throw new Error('Usage: node tools/song.js <recording> <title>')
const ffmpeg = (...args) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', '-i', from, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 })
  if (r.error || r.status) throw r.error || new Error(r.stderr)
  return r.stderr
}
const heard = ffmpeg('-af', 'ebur128=framelog=quiet', '-f', 'null', '-')
const loudness = +heard.match(/I:\s+(-?[\d.]+) LUFS/)[1]
const [h, m, s] = heard.match(/Duration: (\d+):(\d+):([\d.]+)/).slice(1).map(Number)
const name = title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const to = fileURLToPath(new URL(`../public/music/${name}.mp3`, import.meta.url))
const fades = `afade=t=in:d=${IN},afade=t=out:st=${h * 3600 + m * 60 + s - OUT}:d=${OUT}:curve=hsin`
ffmpeg('-map_metadata', '-1', '-metadata', `title=${title}`, '-af', `volume=${LOUDNESS - loudness}dB,${fades}`, '-b:a', '192k', to)
console.log(`${name}: ${loudness} LUFS before, ${LOUDNESS} now`)
