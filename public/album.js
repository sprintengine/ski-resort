// The photos in the sketchbook, which are kept in the browser's own database on this machine. There is one for every page that has been
// filled, and the newest few of all the others. If they cannot be kept, they are there until the page is closed, and nothing else is lost.
const DB = 'fresh-paint',
  STORE = 'photos'
export const MOST = 24 // others than those on the pages
export const FREE = 'free/'
export const isFree = (id) => id.includes(`/${FREE}`)

// Which of the others have to go, so that there are no more than `most`. `all` has every photo as { id, at }.
export const tooMany = (all, most = MOST) =>
  all
    .filter((p) => isFree(p.id))
    .sort((a, b) => b.at - a.at)
    .slice(most)
    .map((p) => p.id)

const done = (request) =>
  new Promise((yes, no) => {
    request.onsuccess = () => yes(request.result)
    request.onerror = () => no(request.error)
  })
// What is there while there is no database.
export function memory() {
  const all = new Map()
  return {
    put: async (p) => void all.set(p.id, p),
    all: async () => [...all.values()],
    drop: async (id) => void all.delete(id),
  }
}
const SLOW = 4000 // milliseconds. Some browsers never answer at all, and then the book would never open.
// `gone` is called when the browser has closed the database by itself, as phones do with a page that was asleep.
async function database(indexedDB, gone) {
  const asked = indexedDB.open(DB, 1)
  asked.onupgradeneeded = () => asked.result.createObjectStore(STORE, { keyPath: 'id' })
  const db = await Promise.race([done(asked), new Promise((_, no) => setTimeout(no, SLOW, new Error('the database does not answer')))]),
    store = (mode) => db.transaction(STORE, mode).objectStore(STORE)
  db.onclose = gone
  db.onversionchange = () => (db.close(), gone())
  return {
    // It is only kept once the whole transaction is over, which is also when it says that there is no room.
    put: (p) =>
      new Promise((yes, no) => {
        const t = db.transaction(STORE, 'readwrite')
        t.objectStore(STORE).put(p)
        t.oncomplete = () => yes()
        t.onabort = t.onerror = () => no(t.error)
      }),
    all: async () => done(store('readonly').getAll()),
    drop: async (id) => done(store('readwrite').delete(id)),
  }
}
// `from` is there for the tests.
export function album(from = globalThis.indexedDB) {
  let store = null
  const ready = () => (store ??= Promise.resolve().then(() => database(from, () => (store = null))).catch(() => memory()))
  const api = {
    // Every photo of a mountain, the newest first: { id, area, blob, at, hour, place, seen, fits, w, h }.
    async all(area) {
      const list = await (await ready()).all().catch(() => [])
      return list.filter((p) => p.area === area).sort((a, b) => b.at - a.at)
    },
    // False when there was no room for it, even without the oldest of the others.
    async keep(photo) {
      const s = await ready(),
        put = () => s.put(photo).then(
          () => true,
          () => false,
        )
      let kept = await put()
      const list = await s.all().catch(() => [])
      if (!kept) {
        for (const id of tooMany(list, MOST / 2)) await s.drop(id).catch(() => {})
        kept = await put()
      } else for (const id of tooMany(list)) await s.drop(id).catch(() => {})
      return kept
    },
    drop: async (id) => (await ready()).drop(id).catch(() => {}),
  }
  return api
}
