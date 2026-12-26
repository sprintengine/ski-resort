// What a player has done, kept between two visits. Every part of the game that has something to keep has a drawer of its own here, and
// in the desktop game it goes with them to another computer. A drawer from a newer version of the game is read, but never written over.
const browser = {
  getItem: (k) => globalThis.localStorage.getItem(k),
  setItem: (k, v) => globalThis.localStorage.setItem(k, v),
}
const V = 1,
  key = (part) => `progress.${part}`
const read = (part, store) => {
  try {
    const o = JSON.parse(store.getItem(key(part)))
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {}
  } catch {
    return {} // nothing has been kept yet, it is broken, or this page may not keep anything
  }
}
// Something that cannot be read is put aside before it is written over, in case somebody can still save a part of it.
function keepBroken(part, store) {
  const text = store.getItem(key(part))
  if (!text) return
  try {
    JSON.parse(text)
  } catch {
    store.setItem(`${key(part)}.bad`, text)
  }
}
const drawer = () => globalThis.desktop?.store ?? browser
// An object with whatever was kept, which is empty at first.
export const load = (part, store = drawer()) => read(part, store)
// False when it could not be kept.
export function save(part, o, store = drawer()) {
  if (read(part, store).v > V) return false
  try {
    keepBroken(part, store)
    store.setItem(key(part), JSON.stringify({ ...o, v: V }))
    return true
  } catch {
    return false
  }
}
