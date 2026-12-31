// What is fetched for the game before anybody has asked for it: its own files while you look at the globe, and the land of a mountain while
// you choose where on it to begin. So most of it is there by the time that you want to ski. It is only for speed, and the game
// fetches whatever is missing by itself.
import { AREAS } from './areas.js'
import { local } from './local.js'

// Every file that globe.js needs to start, and then main.js. A browser only finds out about them one after the other, as it reads the ones
// before, so they are named here. test/ahead.test.js says what has to be on these lists.
// prettier-ignore
export const GLOBE = ['globe.js', 'dabs.js', 'earth.js', 'model.js', 'carve.js', 'picker.js', 'places.js', 'regions.js', 'spread.js', 'relief.js', 'daylight.js',
  'sheet.js', 'explore.js', 'vendor/three.module.min.js', 'vendor/three.core.min.js']
// prettier-ignore
export const GAME = ['main.js', 'world.js', 'frost.js', 'glaze.js', 'solids.js', 'paint.js', 'body.js', 'loadout.js', 'cloth.js',
  'lines.js', 'facade.js', 'maps.js', 'night.js', 'clock.js', 'queue.js', 'ropeway.js', 'sums.js', 'blocks.js',
  'ski.js', 'skis.js', 'along.js', 'tricks.js', 'fresco.js', 'wear.js', 'worn.js', 'crowd.js', 'ways.js', 'houses.js',
  'steady.js', 'film.js', 'ice.js', 'headroom.js', 'conditions.js', 'riders.js', 'plants.js', 'arrivals.js', 'tracks.js', 'departures.js',
  'clash.js', 'flags.js', 'contact.js', 'dolls.js', 'skier.js', 'snowballs.js', 'ball.js', 'score.js', 'village.js', 'watchers.js',
  'heli.js', 'land.js', 'flight.js', 'signs.js', 'boards.js', 'signage.js', 'homes.js', 'shapes.js', 'trim.js', 'chalet.js', 'net.js', 'wildlife.js', 'mouse.js',
  'menu.js', 'strokes.js', 'pace.js', 'camera.js', 'cuts.js', 'drone.js', 'views.js', 'photo.js', 'stream.js', 'unpack.js',
  'rides.js', 'machines.js', 'railway.js', 'tow.js', 'yards.js', 'nightshift.js', 'groomers.js', 'deeds.js', 'use.js',
  'courses.js', 'course.js', 'gates.js', 'race.js', 'stampede.js', 'racecards.js', 'field.js', 'rivals.js', 'banners.js', 'goals.js', 'goeson.js', 'ghost.js', 'feats.js', 'ledger.js', 'book.js', 'records.js',
  'journey.js', 'journal.js', 'album.js', 'challenges.js', 'subjects.js', 'errands.js', 'folk.js', 'guest.js',
  'jobs.js', 'people.js', 'talk.js', 'explorer.js', 'black.js', 'easel.js', 'found.js', 'finds.js', 'ends.js', 'hosts.js', 'tiny.js', 'towns.js', 'apron.js', 'tale.js', 'keepsakes.js', 'hidden.js', 'bars.js', 'floodlights.js',
  'teacher.js', 'primer.js', 'hamlet.js', 'ropes.js', 'boarding.js', 'break.js', 'homing.js', 'rails.js', 'rescue.js', 'marker.js', 'stone.js', 'foot.js', 'abseil.js', 'ropework.js', 'thrown.js', 'rocketry.js', 'bank.js',
  'carriers.js', 'liftie.js', 'crevasse.js', 'landmarks.js', 'monuments.js', 'parks.js', 'parkland.js']

const saving = () => !!globalThis.navigator?.connection?.saveData // somebody pays for every bit of it
const named = new Set()
export function fetchAll(files) {
  if (named.has(files) || saving()) return
  named.add(files)
  for (const href of files) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href, fetchPriority: 'low' }))
}

// The worker that brings the land of a place, see chunks.js. It is begun early, and stream.js takes it over.
let place = null
function begin(id) {
  const worker = new Worker(new URL(`./chunks.js?area=${id}`, import.meta.url), { type: 'module' }),
    first = new Promise((yes, no) => {
      worker.onmessage = ({ data: m }) => (m.first ? yes(m.first) : m.failed && no(new Error(m.failed)))
      worker.onerror = (e) => no(new Error(e.message || 'the worker did not start'))
    }),
    made = { id, worker, first }
  first.catch(() => {
    worker.terminate()
    if (place === made) place = null // whoever needs it tries again
  })
  return made
}
const LONG = 512 // metres along one side of a piece of the land
// The names of the pieces round a spot, the nearest first. The game shows nothing before it has those 700 m round where you begin.
export function round({ west, north }, { x, z }, far = 2) {
  const u = (x - west) / LONG - 0.5,
    v = (z - north) / LONG - 0.5,
    all = []
  for (let r = Math.ceil(v - far); r <= v + far; r++) for (let c = Math.ceil(u - far); c <= u + far; c++) all.push([`${c}_${r}`, Math.hypot(c - u, r - v)])
  return all.sort((a, b) => a[1] - b[1]).map(([key]) => key)
}
// Begins with the mountain `id`, and with the ground round the place to start there. Only one mountain is kept.
export function near(id, start) {
  const area = AREAS.find((a) => a.id === id)
  if (place && place.id !== id) leave()
  if (saving()) return
  local(id).catch(() => {})
  if (!area?.data) return // the first mountain is not fetched, but made
  place ||= begin(id)
  place.worker.postMessage({ ahead: round(area, start) })
}
export function leave() {
  place?.worker.terminate()
  place = null
}
// Hands over the worker, with the first thing that it said.
export async function take(id) {
  if (place?.id !== id) leave()
  const { worker, first } = place || begin(id)
  place = null
  return { ...(await first), worker }
}
