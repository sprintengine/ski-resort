// What only one mountain needs besides its ground: its timed runs, where the helicopter lands, and what there is to find there. Each has a
// file of its own for it, so that a game with fifty mountains loads as fast as one with five. It is brought while somebody still looks at
// the model of the mountain, see ahead.js.
import { AREAS } from './areas.js'

// The file of an `extra` area holds any of these, in the shapes that the lists in the files have which are named here:
//   herds                        wildlife.js
//   hidden                       hidden.js, with the names of the spots
//   landmarks                    landmarks.js
//   challenges, spots, peaks     challenges.js, with the words of the pages
async function extraOf({ id, extra }) {
  if (!extra) return {}
  const r = await fetch(new URL(`${id}/extra.json`, import.meta.url))
  if (!r.ok) throw new Error(`${id}/extra.json ${r.status}`)
  return r.json()
}
// What there is to discover, see finds.js.
async function findsOf(id) {
  const r = await fetch(new URL(`finds/${id}.json`, import.meta.url))
  if (!r.ok) throw new Error(`finds/${id}.json ${r.status}`)
  return r.json()
}
// Where the rocket skis are, see rocketry.js.
async function rocketsOf(id) {
  const r = await fetch(new URL(`rockets/${id}.json`, import.meta.url))
  if (!r.ok) throw new Error(`rockets/${id}.json ${r.status}`)
  return r.json()
}
let last = null
export function local(id) {
  if (last?.id === id) return last.all
  // The test slope is no mountain, and has nothing of the kind.
  if (!AREAS.some((a) => a.id === id)) return Promise.resolve({ course: {}, drops: [], extra: {}, finds: [], rockets: null })
  const all = Promise.all([import(`./courses/${id}.js`), import(`./drops/${id}.js`), extraOf(AREAS.find((a) => a.id === id)), findsOf(id), rocketsOf(id)]).then(
    async ([course, { drops }, extra, finds, rockets]) => {
      // What the racers have learned about the race there, see tools/practise.js. Without it they still race, but not as well.
      const [race] = course.events || []
      if (race) race.learned = await import(`./lines/${id}.js`).then((m) => m.line, () => undefined)
      return { course, drops, extra, finds, rockets }
    },
  )
  last = { id, all }
  all.catch(() => last?.all === all && (last = null)) // whoever needs it tries again
  return all
}
