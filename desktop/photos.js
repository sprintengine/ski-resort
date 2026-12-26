// Puts photos where people look for their pictures.
import { promises as fs } from 'node:fs'
import { join } from 'node:path'

const MOST = 40e6 // bytes
const STARTS = { png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], jpg: [0xff, 0xd8, 0xff] }
// The page only hands over bytes. What they are is read from them, and anything that is not a picture is refused.
export const kind = (b) =>
  b instanceof Uint8Array && b.length <= MOST ? Object.keys(STARTS).find((k) => STARTS[k].every((v, i) => b[i] === v)) : undefined

const two = (n) => String(n).padStart(2, '0')
export const named = (d) =>
  `Fresh Paint ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}`

// The path of the new file. It never writes over another one.
export async function keep(folder, bytes, at = new Date()) {
  const type = kind(bytes)
  if (!type) throw new Error('This is not a picture')
  await fs.mkdir(folder, { recursive: true })
  for (let i = 1; i < 100; i++) {
    const path = join(folder, `${named(at)}${i > 1 ? ` (${i})` : ''}.${type}`)
    try {
      await fs.writeFile(path, bytes, { flag: 'wx' })
      return path
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
    }
  }
  throw new Error('There are too many photos of this second')
}
