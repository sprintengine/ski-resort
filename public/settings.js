// Everything that a player can choose, in one place. Whoever has something to choose adds it here, the menu shows what has been
// added, and whoever acts on it listens. What a player reads about it is in text.js, under its id. Nothing here touches the page or knows the game, so it can be tested by itself.
import { SETTINGS } from './text.js'

export const TABS = ['Graphics', 'Sound', 'Camera', 'Controls', 'Game', 'Voice']
const TYPES = ['choice', 'range', 'switch', 'key', 'button']
const KEY = 'settings'

// The value as it is kept, or nothing when it does not fit.
function clean({ type, options, min, max }, v) {
  if (type === 'switch') return typeof v === 'boolean' ? v : undefined
  if (type === 'range') return Number.isFinite(v) && v >= min && v <= max ? v : undefined
  if (type === 'key') return typeof v === 'string' && /^\w{1,24}$/.test(v) ? v : undefined
  if (type !== 'choice') return
  // A list that is only known when the menu opens may lack something for now, such as a microphone that is not plugged in.
  if (typeof options === 'function') return /^(string|number)$/.test(typeof v) ? v : undefined
  return options.some(([o]) => o === v) ? v : undefined
}

// Puts in the words from text.js. An option may come without its name, and one that has none there is shown as it is.
function worded(spec) {
  const { options: names = {}, ...words } = SETTINGS.items[spec.id] || {},
    all = { ...words, ...spec }
  if (Array.isArray(spec.options))
    all.options = spec.options.map((o) => (Array.isArray(o) ? o : [o, names[o] ?? SETTINGS.levels[o] ?? String(o)]))
  return all
}

// `store` keeps what follows the player to another computer, and `here` what belongs to this one. Both have getItem and setItem, as
// localStorage has, and on the web they are the same. `where` says what kind of machine it is, for the options that ask.
export function make(store, here = store, where = {}) {
  const specs = new Map(),
    heard = [],
    // Only what differs from the default is kept. An id that nobody has added stays as it was, so that a part of the game which loads
    // later, or an older version, loses nothing.
    boxes = [...new Set([store, here])].map((store) => ({ store, kept: load(store) })),
    // What is only true of this page, such as whether it fills the screen, is not written down (`passing`).
    now = { kept: Object.create(null) },
    box = (spec) => (spec.passing ? now : spec.here ? boxes.at(-1) : boxes[0]).kept,
    known = (id) => {
      if (!specs.has(id)) throw new Error(`There is no setting called ${id}`)
      return specs.get(id)
    },
    get = (id) => {
      const s = known(id)
      return box(s)[id] ?? s.default
    }
  let late = null
  function load(store) {
    const kept = Object.create(null)
    try {
      const { values } = JSON.parse(store.getItem(KEY))
      if (values && typeof values === 'object' && !Array.isArray(values)) Object.assign(kept, values)
    } catch {} // nothing has been kept, or it cannot be read
    return kept
  }
  function save() {
    clearTimeout(late)
    late = null
    for (const { store, kept } of boxes)
      try {
        store.setItem(KEY, JSON.stringify({ v: 1, values: kept }))
      } catch {} // a private window may not remember anything
  }
  // A slider changes many times in a second, and only the last one has to be kept.
  function soon() {
    clearTimeout(late)
    late = setTimeout(save, 250)
    late.unref?.()
  }
  function tell(id) {
    const value = specs.get(id).type === 'button' ? undefined : get(id)
    for (const h of [...heard])
      if (h.ids.includes(id))
        try {
          h.f(value, id)
        } catch (e) {
          console.error(e)
        }
  }
  const all = {
    add(spec) {
      const { id, tab, type } = spec
      if (specs.has(id)) throw new Error(`The setting ${id} is there already`)
      if (!TABS.includes(tab) || !TYPES.includes(type))
        throw new Error(`The setting ${id} has a tab or a type that does not exist`)
      const s = { hint: '', when: () => true, ...worded(spec) }
      if (typeof s.default === 'function') s.default = s.default(where)
      if (type !== 'button' && clean(s, s.default) === undefined) throw new Error(`The default of ${id} does not fit`)
      specs.set(id, s)
      const kept = box(s)
      if (id in kept && clean(s, kept[id]) === undefined) delete kept[id]
      return all
    },
    get,
    set(id, value) {
      const s = known(id),
        v = clean(s, value)
      if (v === undefined) return false
      if (v === get(id)) return true
      const kept = box(s)
      if (v === s.default) delete kept[id]
      else kept[id] = v
      if (!s.passing) soon()
      tell(id)
      return true
    },
    // `f(value, id)` is called at once, unless `now` is false, and at every change. The answer stops it.
    on(ids, f, now = true) {
      const h = { ids: [].concat(ids), f }
      h.ids.forEach(known)
      heard.push(h)
      if (now) for (const id of h.ids) f(get(id), id)
      return () => {
        const i = heard.indexOf(h)
        if (i >= 0) heard.splice(i, 1)
      }
    },
    // A button has no value. Those who listen for it hear that it has been pressed.
    press(id) {
      known(id).press?.()
      tell(id)
    },
    // Back to the defaults: everything, one tab of it, or a single one.
    reset(tab, id) {
      const changed = [...specs.values()].filter((s) => (!tab || s.tab === tab) && (!id || s.id === id) && s.id in box(s))
      for (const s of changed) delete box(s)[s.id]
      if (changed.length) soon()
      for (const s of changed) tell(s.id)
    },
    list: (tab) => [...specs.values()].filter((s) => !tab || s.tab === tab),
    tabs: () => TABS.filter((t) => all.list(t).some((s) => s.when())),
    // Writes down at once what has changed.
    save: () => late && save(),
    // Another tab of the browser has changed something.
    again() {
      const was = new Map([...specs.values()].filter((s) => s.type !== 'button').map((s) => [s.id, get(s.id)]))
      for (const b of boxes) b.kept = load(b.store)
      for (const s of specs.values()) if (s.id in box(s) && clean(s, box(s)[s.id]) === undefined) delete box(s)[s.id]
      for (const [id, v] of was) if (get(id) !== v) tell(id)
    },
  }
  return all
}

// Reading localStorage throws where a browser has been told to keep nothing.
const browser = {
  getItem: (k) => globalThis.localStorage.getItem(k),
  setItem: (k, v) => globalThis.localStorage.setItem(k, v),
}
const { desktop } = globalThis
export const settings = make(desktop?.store ?? browser, browser, {
  touch: !!globalThis.matchMedia?.('(pointer: coarse)').matches,
  desktop: !!desktop,
})
if (globalThis.document) {
  addEventListener('pagehide', settings.save)
  addEventListener('storage', (e) => e.key === KEY && settings.again())
}
