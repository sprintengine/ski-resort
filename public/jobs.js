// What the people of a mountain ask you to do, and how far you have got with it. Nothing here draws anything or knows the page.
//
// Another job is one more entry. `from` asks for it. `kind` is one of
//   carry   something goes to a person, or to a place
//   find    something lies in one of the `spots` and goes to a person
//   tell    a person has to hear something before the lifts shut
//   guide   somebody follows you down, see guest.js
// `par` is how many seconds somebody takes who does not hang about. Nobody ever fails for being later than that, they only hear another
// line. What they say is in text.js, by the same `id`. What is kept goes by the `id`, so an id never changes.
import { fill, JOBS as TEXT, PEOPLE, SKETCHBOOK, TALK } from './text.js'

const LIST = {
  wengen: [
    {
      ...{ id: 'bread', kind: 'carry', from: 'lotti', to: { person: 'ueli' }, item: 'bread', par: 300 },
    },
    {
      ...{ id: 'radio', kind: 'tell', from: 'lotti', to: { person: 'beat' }, hours: [15.4, 16.2], gives: 'hat' },
    },
    {
      ...{ id: 'glove', kind: 'find', from: 'vreni', to: { person: 'vreni' }, item: 'glove' },
      spots: [[-3234, -3866], [-3276, -3873], [-3275, -3824]], // prettier-ignore
    },
    {
      ...{ id: 'lostski', kind: 'find', from: 'beat', to: { person: 'lotti' }, item: 'ski' },
      spots: [[-1643, -1061], [-1603, -1057], [-1345, -562]], // prettier-ignore
    },
    {
      ...{ id: 'map', kind: 'guide', from: 'sepp', to: { x: -223, z: -5105, r: 40 }, par: 420 },
      ...{ guest: { x: -1691, z: -4159, yaw: 1.2 } },
    },
    {
      ...{ id: 'wet', kind: 'carry', from: 'nora', to: { x: -7951, z: 382, r: 7, yaw: 2.04 }, item: 'parcel', par: 330 },
    },
    {
      ...{ id: 'postcards', kind: 'carry', from: 'kathi', to: { x: -5870, z: 1641, r: 7, yaw: 1.6 }, item: 'letters', par: 900 },
    },
  ],
  stanton: [
    {
      ...{ id: 'dumplings', kind: 'carry', from: 'resi', to: { person: 'magda' }, item: 'bread', par: 330 },
    },
    {
      ...{ id: 'lastcabin', kind: 'tell', from: 'resi', to: { person: 'toni' }, hours: [15.2, 16.1], gives: 'hat' },
    },
    {
      ...{ id: 'mitten', kind: 'find', from: 'burgi', to: { person: 'burgi' }, item: 'glove' },
      spots: [[4760, 526], [4860, 540], [4700, 458]], // prettier-ignore
    },
    {
      ...{ id: 'oneski', kind: 'find', from: 'toni', to: { person: 'resi' }, item: 'ski' },
      spots: [[1476, 30], [1500, 30], [1890, 236]], // prettier-ignore
    },
    {
      ...{ id: 'rendlmap', kind: 'guide', from: 'alois', to: { x: 4688, z: 4587, r: 40 }, par: 300 },
      ...{ guest: { x: 4921, z: 3932, yaw: 0.4 } },
    },
    {
      ...{ id: 'colours', kind: 'carry', from: 'magda', to: { person: 'jakob' }, item: 'parcel', par: 1500 },
    },
  ],
  whistler: [
    {
      ...{ id: 'bananabread', kind: 'carry', from: 'joyce', to: { person: 'luc' }, item: 'bread', par: 660 },
    },
    {
      ...{ id: 'forgotten', kind: 'tell', from: 'joyce', to: { person: 'gord' }, hours: [15.2, 16.1], gives: 'hat' },
    },
    {
      ...{ id: 'moose', kind: 'find', from: 'priya', to: { person: 'priya' }, item: 'glove' },
      spots: [[-1119, -3884], [-1150, -3883], [-1157, -3913]], // prettier-ignore
    },
    {
      ...{ id: 'hopping', kind: 'find', from: 'gord', to: { person: 'doug' }, item: 'ski' },
      spots: [[-2602, 2387], [-2811, 2310], [-2939, 2209]], // prettier-ignore
    },
    {
      ...{ id: 'othermountain', kind: 'guide', from: 'luc', to: { x: 2603, z: 152, r: 40 }, par: 330 },
      ...{ guest: { x: 3487, z: -525, yaw: -2.2 } },
    },
    {
      ...{ id: 'wall', kind: 'carry', from: 'louise', to: { person: 'priya' }, item: 'parcel', par: 1500 },
    },
  ],
  valleys: [
    {
      ...{ id: 'oldcheese', kind: 'carry', from: 'colette', to: { person: 'basile' }, item: 'parcel', par: 1500 },
    },
    {
      ...{ id: 'dogradio', kind: 'tell', from: 'fernand', to: { person: 'etienne' }, hours: [15.2, 16.1], gives: 'hat' },
    },
    {
      ...{ id: 'thrown', kind: 'find', from: 'margaux', to: { person: 'margaux' }, item: 'glove' },
      spots: [[3706, -8670], [3788, -8648], [3755, -8874]], // prettier-ignore
    },
    {
      ...{ id: 'soloski', kind: 'find', from: 'etienne', to: { person: 'fernand' }, item: 'ski' },
      spots: [[-2579, 7921], [-2034, 8040], [-1990, 8012]], // prettier-ignore
    },
    {
      ...{ id: 'glasses', kind: 'guide', from: 'odile', to: { x: 263, z: -5572, r: 40 }, par: 240 },
      ...{ guest: { x: 1147, z: -5202, yaw: 1.7 } },
    },
    {
      ...{ id: 'fortyhats', kind: 'carry', from: 'basile', to: { person: 'margaux' }, item: 'parcel', par: 1300 },
    },
  ],
  davos: [
    {
      ...{ id: 'nutcake', kind: 'carry', from: 'ursina', to: { x: 985, z: -885, r: 7, yaw: 0.8 }, item: 'bread', par: 640 },
    },
    {
      ...{ id: 'count', kind: 'tell', from: 'ursina', to: { person: 'reto' }, hours: [15.2, 16.1], gives: 'hat' },
    },
    {
      ...{ id: 'cabglove', kind: 'find', from: 'flurina', to: { person: 'flurina' }, item: 'glove' },
      spots: [[2425, -9843], [2442, -9550], [2484, -8813]], // prettier-ignore
    },
    {
      ...{ id: 'applause', kind: 'find', from: 'lieni', to: { person: 'menga' }, item: 'ski' },
      spots: [[-2135, 10186], [-2385, 9927], [-2750, 9350]], // prettier-ignore
    },
    {
      ...{ id: 'fifth', kind: 'guide', from: 'flurina', to: { x: 1744, z: -8617, r: 40 }, par: 420 },
      ...{ guest: { x: 2278, z: -10099, yaw: 2.18 } },
    },
    {
      ...{ id: 'flower', kind: 'carry', from: 'balz', to: { person: 'menga' }, item: 'parcel', par: 780 },
    },
  ],
  home: [
    {
      ...{ id: 'post', kind: 'carry', from: 'ida', to: { person: 'karl' }, item: 'letters', par: 240 },
    },
    {
      ...{ id: 'home', kind: 'guide', from: 'ida', to: { x: -70, z: 780, r: 45 }, par: 330, gives: 'hat' },
      ...{ guest: { x: 344, z: -460, yaw: -0.8 } },
    },
    {
      ...{ id: 'mitten', kind: 'find', from: 'karl', to: { person: 'karl' }, item: 'glove' },
      spots: [[272, -318], [204, -115], [173, 385]], // prettier-ignore
    },
  ],
  mayrhofen: [
    {
      ...{ id: 'cheese', kind: 'carry', from: 'zenzi', to: { person: 'wastl' }, item: 'bread', par: 330 },
    },
    {
      ...{ id: 'signal', kind: 'tell', from: 'luis', to: { person: 'hias' }, hours: [14.6, 15.8], gives: 'hat' },
    },
    {
      ...{ id: 'postbag', kind: 'carry', from: 'hias', to: { person: 'nandl' }, item: 'letters', par: 1800 },
    },
    {
      ...{ id: 'plumbline', kind: 'guide', from: 'wastl', to: { x: 490, z: -727, r: 40 }, par: 240 },
      ...{ guest: { x: 1213, z: -559, yaw: -2.4 } },
    },
    {
      ...{ id: 'leftglove', kind: 'find', from: 'nandl', to: { person: 'nandl' }, item: 'glove' },
      spots: [[-4350, 1196], [-4484, 1338], [-4706, 1550]], // prettier-ignore
    },
    {
      ...{ id: 'garnet', kind: 'carry', from: 'rosina', to: { x: 874, z: 154, r: 7, yaw: 0.6 }, item: 'letters', par: 700 },
    },
  ],
}
// With the words for them, which are in text.js.
export const JOBS = Object.fromEntries(
  Object.entries(LIST).map(([area, list]) => [
    area,
    list.map((job) => {
      const { to, ...words } = TEXT[area][job.id]
      return { ...job, ...words, to: to ? { ...job.to, name: to } : job.to, ...(job.guest && { guest: { ...job.guest, name: PEOPLE.tim.name } }) }
    }),
  ]),
)
export const jobsOf = (area) => JOBS[area] || []

// How near is near enough, in metres, and how fast somebody may still be going, in metres a second.
const MEET = 6,
  SLOW = 3,
  TAKE = 2.5,
  LOOK = 40 // from here on they have to look for it themselves

/* ---------- one job at a time ---------- */
// `s` is what is kept of it: which one, how far it has got, when it began, how often they fell, and the place where the thing lies.
// `went` is true for somebody who has let the map take them, which is quick, but not what `par` is for.
export const start = (job, sec, pick = 0) => ({
  id: job.id,
  stage: job.kind === 'find' || job.kind === 'guide' ? 'go' : 'back',
  at: sec,
  falls: 0,
  went: false,
  spot: job.kind === 'find' ? pick % job.spots.length : undefined,
})
// Something that was kept in a file, or null when it is not a job that can go on. The world has gone on without them meanwhile, so nobody
// waits with a guest or with news.
export function resume(jobs, s, sec) {
  const job = s && typeof s === 'object' && jobs.find((j) => j.id === s.id)
  if (!job || job.kind === 'guide' || job.kind === 'tell' || !['go', 'back'].includes(s.stage)) return null
  const fresh = start(job, sec - (Number.isFinite(s.took) ? Math.max(0, s.took) : 0), Number.isInteger(s.spot) && s.spot >= 0 ? s.spot : 0)
  return { ...fresh, stage: job.kind === 'find' ? s.stage : 'back', falls: s.falls > 0 ? 1 : 0, went: !!s.went }
}
export const kept = (s, sec) => s && { id: s.id, stage: s.stage, falls: s.falls, spot: s.spot, went: s.went, took: Math.round(sec - s.at) }
// Where they have to go now, as { x, z, r, name, about }. `about` is true for a place that is not told exactly.
export function goal(job, s, people) {
  if (s.stage === 'go') {
    if (job.kind === 'guide') return { x: job.guest.x, z: job.guest.z, r: 9, name: job.guest.name }
    const [x, z] = job.spots[s.spot]
    // The middle of the circle is not where it lies, or the way to it would give it away.
    return { x: x + 9 * Math.sin(s.spot * 2 + 1), z: z + 9 * Math.cos(s.spot * 2 + 1), r: LOOK, name: fill(TALK.lookFor, { what: job.what }), about: true }
  }
  if (!job.to.person) return job.to
  const { x, z, name } = people.find((p) => p.id === job.to.person)
  return { x, z, r: MEET, name }
}
// Goes on with it. `now` is { x, z, sec, speed, busy, shut, riding, gap }: `busy` is somebody who lies in the snow or sits in a lift,
// `shut` is whether the lifts have stopped, and `gap` what guest.js says about whoever follows them. The answer is the word for what has
// happened, or nothing: found, met, there, lost.
export function step(job, s, now, people) {
  // Whoever was in the last chair has until the top to say it.
  if (job.kind === 'tell' && now.shut && !now.riding) {
    const to = goal(job, s, people)
    if (Math.hypot(now.x - to.x, now.z - to.z) > 500) return 'lost'
  }
  if (job.kind === 'guide' && s.stage === 'back' && now.gap === 'lost') return 'lost'
  if (now.busy) return ''
  if (s.stage === 'go') {
    if (job.kind === 'guide') {
      if (Math.hypot(now.x - job.guest.x, now.z - job.guest.z) > 9 || now.speed > SLOW) return ''
      s.stage = 'back'
      return 'met'
    }
    const [x, z] = job.spots[s.spot]
    if (Math.hypot(now.x - x, now.z - z) > TAKE || now.speed > 9) return ''
    s.stage = 'back'
    return 'found'
  }
  const { x, z, r } = goal(job, s, people)
  // Whoever has only just been asked stands beside the person it goes to as well, when that is the same one.
  return Math.hypot(now.x - x, now.z - z) < r && now.speed < (job.kind === 'guide' ? 6 : SLOW) && now.gap !== 'far' ? 'there' : ''
}
// What is said at the end, and whether that was quick.
export function outcome(job, s, sec) {
  const took = sec - s.at,
    star = !!job.par && took < job.par && !s.went && !s.falls
  return { took, star, text: (s.falls && job.fell) || (job.par && (took > job.par || s.went) && job.late) || job.thanks }
}

/* ---------- what has been done ---------- */
// `book` is what is kept: { done: { bread: { n, best, star } }, hat }.
export function finish(book, job, { took, star }) {
  const was = book.done?.[job.id] || { n: 0 },
    clean = Number.isFinite(was.best) ? was.best : Infinity
  return {
    ...book,
    hat: !!book.hat || job.gives === 'hat',
    done: { ...book.done, [job.id]: { n: was.n + 1, best: Math.round(Math.min(clean, took)), star: !!was.star || star } },
  }
}
export const isDone = (book, id) => !!book.done?.[id]
// What a person would like to ask for at this hour: what has never been done comes first. `again` is whether it has been done before.
export function wants(jobs, book, who, hour, shut = false) {
  const open = jobs.filter((j) => j.from === who && (!j.hours || (hour >= j.hours[0] && hour < j.hours[1] && !shut)))
  const urgent = (j) => (isDone(book, j.id) ? 2 : j.hours ? 0 : 1),
    job = open.sort((a, b) => urgent(a) - urgent(b))[0]
  return job ? { job, again: isDone(book, job.id) } : null
}
// The stamps that go into the sketchbook for it.
export function stamps(jobs, book) {
  if (!jobs.length) return []
  const done = (list) => list.filter((j) => isDone(book, j.id)).length,
    carries = jobs.filter((j) => j.kind === 'carry'),
    hat = jobs.find((j) => j.gives === 'hat'),
    words = ([name, text], values) => ({ name, text: fill(text, values) })
  return [
    { id: 'carry', picture: 'carry', ...words(carries.length > 1 ? SKETCHBOOK.carry : SKETCHBOOK.carryOne, { n: carries.length }), has: done(carries) === carries.length },
    { id: 'hat', picture: 'hat', ...words(SKETCHBOOK.hat, { job: hat?.name || '' }), has: !!book.hat },
    { id: 'heart', picture: 'heart', ...words(SKETCHBOOK.heart, { n: jobs.length }), has: done(jobs) === jobs.length },
  ]
}
