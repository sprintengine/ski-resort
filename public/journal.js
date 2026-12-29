// The sketchbook: it knows which of its pages have been filled, looks through the camera for what is still wanted, and puts photos in.
// challenges.js has the pages, subjects.js says what is in a picture, and sketchbook.js shows the book itself.
import { album, FREE } from './album.js'
import { needed, pagesOf, PEAKS, SPOTS } from './challenges.js'
import { runName } from './places.js'
import { load, save } from './progress.js'
import { meets, names, range, seen } from './subjects.js'
import { PHOTO as CAMERA, SKETCHBOOK } from './text.js'

const LOOK = 250 // milliseconds between two looks through the camera
const PHOTO = [960, 640]
// What a player gets for the pages that they have filled. A `lens` is how long the camera's is from then on, in degrees.
const stamp = ([name, text]) => ({ name, text })
export const STAMPS = [
  { id: 'eye', at: 5, ...stamp(SKETCHBOOK.five) },
  { id: 'lens', at: 10, ...stamp(SKETCHBOOK.ten), lens: 8 },
  { id: 'signed', at: Infinity, ...stamp(SKETCHBOOK.all) },
]
export const stampsOf = (area, filled) => {
  const all = needed(area),
    n = all.filter((c) => filled(c.id)).length
  // A mountain that has no pages has no stamps for them.
  return !all.length ? [] : STAMPS.map((s) => ({ ...s, need: Math.min(s.at, all.length), n, has: n >= Math.min(s.at, all.length) }))
}

// `about()` lists what is near you and moves, `places(x, z)` names a place, `runs` are those of the world, `survey` has the summits and
// `yaw` is the way to painted mountains. `told` hears of every page that is filled.
export function newJournal({ area, world, about, places = () => '', survey = [], yaw, photos = album(), told = () => {}, now = Date.now }) {
  const kept = load('journal'),
    done = { ...kept.done },
    pages = pagesOf(area),
    key = (id) => `${area}/${id}`,
    filled = (id) => key(id) in done
  // What stands still: the summits and the spots that a page is about.
  let still = null
  const fixed = () =>
    (still ??= [
      ...PEAKS.filter((p) => !p.area || p.area === area).map((p) => ({ ...p, ...survey.find((q) => q.name === p.id) }))
        .filter((p) => p.x !== undefined && yaw === undefined)
        .map((p) => ({ kind: 'peak', id: p.id, name: PEAKS.find((q) => q.id === p.id).name, tall: p.tall, p: [p.x, Math.max(world.height(p.x, p.z), p.y ?? -1e9), p.z] })),
      ...(SPOTS[area] || []).map((s) => ({ ...s, p: [s.x, world.height(s.x, s.z) + s.y, s.z] })),
    ])
  function recognise(camera) {
    const subjects = seen(camera, [...fixed(), ...about()], world)
    if (yaw !== undefined && range(camera, yaw, world.height)) subjects.unshift({ kind: 'range', id: 'range', name: CAMERA.things.range, size: 1, far: 1e9 })
    const photo = { subjects, hour: camera.hour, eye: camera.eye }
    return { ...photo, fits: pages.filter((c) => meets(c.need, photo)) }
  }
  // Where a photo was taken, in words.
  function placeOf([x, , z]) {
    const near = places(x, z)
    if (near) return near
    let best = '',
      least = 25
    for (const r of world.named || world.runs || [])
      for (let i = 0; i < r.pts.length; i += 3) {
        const d = Math.hypot(r.pts[i][0] - x, r.pts[i][1] - z)
        if (d < least) [best, least] = [runName(r), d]
      }
    return best || SKETCHBOOK.offMap
  }
  let due = 0
  const api = {
    area,
    pages,
    filled,
    photos,
    recognise,
    placeOf,
    stamps: () => stampsOf(area, filled),
    get count() {
      return { n: needed(area).filter((c) => filled(c.id)).length, of: needed(area).length }
    },
    // While the camera is up. The answer is null when it is not time to look again.
    look(camera, time) {
      if (time < due) return null
      due = time + LOOK
      const { subjects, fits } = recognise(camera),
        want = fits.findLast((c) => !filled(c.id))
      return { names: names(subjects.filter((o) => o.kind !== 'village')), want: want?.text || '' }
    },
    // A photo has been taken. `canvas` only holds it until this returns. The answer has the first page that it fills, if there is one, and
    // `kept`, which says whether the picture itself could be put in.
    take(camera, canvas) {
      const { subjects, fits, hour } = recognise(camera),
        fresh = fits.filter((c) => !filled(c.id)).reverse(), // the one that asks for the most comes first
        before = api.stamps().filter((s) => s.has).length,
        at = now(),
        [page] = fresh,
        [w, h] = PHOTO,
        small = Object.assign(document.createElement('canvas'), { width: w, height: h }),
        k = Math.min(canvas.width / w, canvas.height / h)
      small.getContext('2d').drawImage(canvas, (canvas.width - w * k) / 2, (canvas.height - h * k) / 2, w * k, h * k, 0, 0, w, h)
      for (const c of fresh) done[key(c.id)] = at
      if (fresh.length) save('journal', { ...load('journal'), done: { ...load('journal').done, ...done } })
      const stamp = api.stamps().filter((s) => s.has)[before],
        photo = {
          id: page ? key(page.id) : `${area}/${FREE}${at}`,
          ...{ area, at, hour, w, h },
          place: placeOf(camera.eye),
          seen: names(subjects, 5),
          fits: fits.map((c) => c.id),
        },
        saved = new Promise((yes) => small.toBlob(yes, 'image/jpeg', 0.85)).then((blob) => !!blob && photos.keep({ ...photo, blob }))
      // The browser is asked to look after the pictures once there is one that somebody would miss.
      if (page) globalThis.navigator?.storage?.persist?.().catch(() => {})
      for (const c of fresh) told(c, api.count)
      return { page, more: fresh.length - 1, stamp, kept: saved }
    },
    // The photo that belongs on a page. One photo may stand for several of them.
    pictureOf: (list, id) => list.find((p) => p.id === key(id)) || list.find((p) => p.fits?.includes(id)),
    // Gives a page another photo, and lets the old one go.
    async place(photo, id) {
      if (!(await photos.keep({ ...photo, id: key(id) }))) return false
      await photos.drop(photo.id)
      return true
    },
  }
  return api
}
