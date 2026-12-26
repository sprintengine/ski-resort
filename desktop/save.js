// What a player has done and chosen, in one small file that Steam can carry to their other computers. A power cut may come at any
// moment, so a new file is written beside the old one and then takes its place, and the one before is kept.
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeSync } from 'node:fs'
import { dirname } from 'node:path'

const MOST = 256e3 // characters, all together
const WAIT = 100 // milliseconds, so that a slider does not write a file for each step

export function open(path) {
  const read = (from) => {
    try {
      const { v, values } = JSON.parse(readFileSync(from, 'utf8'))
      if (v !== 1 || typeof values !== 'object' || !values) return null
      return new Map(Object.entries(values).filter(([, s]) => typeof s === 'string'))
    } catch {
      return null
    }
  }
  const main = read(path)
  let sound = !!main, // whether the file there is worth keeping as the one before
    late = null
  const values = main || read(`${path}.bak`) || new Map()
  const store = {
    all: () => Object.fromEntries(values),
    get: (k) => values.get(k) ?? null,
    // False when it was not taken.
    set(k, s) {
      if (typeof k !== 'string' || typeof s !== 'string' || k.length > 100) return false
      let size = k.length + s.length
      for (const [a, b] of values) if (a !== k) size += a.length + b.length
      if (size > MOST) return false
      if (values.get(k) === s) return true
      values.set(k, s)
      late ??= setTimeout(store.flush, WAIT)
      return true
    },
    flush() {
      if (!late) return
      clearTimeout(late)
      late = null
      try {
        mkdirSync(dirname(path), { recursive: true })
        const f = openSync(`${path}.tmp`, 'w')
        try {
          writeSync(f, JSON.stringify({ v: 1, values: store.all() }))
          fsyncSync(f)
        } finally {
          closeSync(f)
        }
        if (sound) renameSync(path, `${path}.bak`)
        renameSync(`${path}.tmp`, path)
        sound = true
      } catch (e) {
        console.error('Could not save:', e.message) // the disk is full, or somebody else has the file open. The next change tries again.
      }
    },
  }
  return store
}
