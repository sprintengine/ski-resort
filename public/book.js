// The book of records: who was the best at what, today and ever. It keeps nothing by itself, so the two servers and the game each put
// it away in their own manner, and all of them read it the same way.
import { COURSES, TRAPS, VERSION } from './courses.js'
import { fill, RECORDS } from './text.js'

export const ROWS = 10 // for each thing, today and for ever
const YEARS = 2 * 365 * 864e5 // a row that nobody has bettered or repeated goes after this long
// The date in Switzerland, where a day of records begins and ends for everybody. The day in the game is over in an hour.
export const dayOf = (now) => new Date(now).toLocaleDateString('sv', { timeZone: 'Europe/Zurich' })

// What there are records of. A run is won by the lowest number, and everything else by the highest.
export const low = (c) => c.startsWith('run:')
// What is skied from a sign to its finish, on time or for tricks.
export const onCourse = (c) => /^(run|tricks):/.test(c)
export function categories(area) {
  return [
    { c: 'jump', title: RECORDS.jump },
    { c: 'speed', title: RECORDS.speed },
    { c: 'trick', title: RECORDS.trick },
    ...(TRAPS[area] || []).map((t) => ({ c: `trap:${t.id}`, title: fill(RECORDS.trap, { name: t.name }), at: t.a })),
    ...(COURSES[area] || []).map((o) => ({ c: `run:${o.id}`, title: o.name, at: o.gates[0], colour: o.colour })),
    ...(COURSES[area] || []).map((o) => ({ c: `tricks:${o.id}`, title: o.name, at: o.gates[0], colour: o.colour })),
  ]
}
const better = (c, a, b) => (low(c) ? a < b : a > b)

export class Book {
  // A list is named by what it is about, and the list of a run by its layout too, because times on another one mean nothing.
  // `keeps` is for how long a row stays that nobody touches, in milliseconds.
  constructor(data, keeps = YEARS) {
    this.keeps = keeps
    const d = data?.v === 1 ? data : {}
    this.all = d.all && typeof d.all === 'object' ? d.all : {}
    this.day = d.day && typeof d.day === 'object' ? d.day : { date: '', lists: {} }
  }
  name = (c) => (onCourse(c) ? `${c}@${VERSION}` : c)
  turn(now) {
    const date = dayOf(now)
    if (this.day.date !== date) this.day = { date, lists: {} }
  }
  // Writes something down. `key` says who it is without anybody being told. The answer is the place in each list, or 0 for none, and
  offer(c, key, name, v, now, more) {
    this.turn(now)
    const id = this.name(c),
      put = (lists) => {
        const old = lists[id] || [],
          mine = old.find((r) => r.k === key)
        if (mine) {
          mine.n = name
          mine.at = now // they still come here
          if (!better(c, v, mine.v)) return 0
        }
        const row = { k: key, n: name, v, at: now, ...(more ? { m: more } : {}) },
          list = old.filter((r) => r !== mine)
        // Whoever was there first stays in front of somebody who does the same.
        const i = list.findIndex((r) => better(c, v, r.v)),
          place = i < 0 ? list.length : i
        if (place >= ROWS) return 0
        list.splice(place, 0, row)
        lists[id] = list.slice(0, ROWS)
        return place + 1
      }
    const day = put(this.day.lists),
      all = put(this.all)
    return { day, all, news: all === 1 || (day === 1 && this.day.lists[id].length > 1) }
  }
  best(c, key) {
    return this.all[this.name(c)]?.find((r) => r.k === key)
  }
  // What can be shown to anybody. The keys stay here, and `key` only marks the rows of whoever is asking: { day, all }, each with a list
  // of [name, value, when, more, mine] for every name of a record.
  board(now, key) {
    this.turn(now)
    const plain = (lists) =>
      Object.fromEntries(
        Object.entries(lists)
          .filter(([id]) => !id.includes('@') || id.endsWith(`@${VERSION}`))
          .map(([id, list]) => [
            id.split('@')[0],
            list.filter((r) => now - r.at < this.keeps).map((r) => [r.n, r.v, r.at, r.m ?? '', r.k === key ? 1 : 0]),
          ]),
      )
    return { day: plain(this.day.lists), all: plain(this.all) }
  }
  // Takes out every row that `which` picks, and says how many there were.
  strike(which) {
    let n = 0
    for (const lists of [this.day.lists, this.all])
      for (const id in lists) {
        const left = lists[id].filter((r) => !which(r))
        n += lists[id].length - left.length
        if (left.length) lists[id] = left
        else delete lists[id]
      }
    return n
  }
  forget = (key) => this.strike((r) => r.k === key)
  remove = (name) => this.strike((r) => r.n.toLowerCase() === name.toLowerCase())
  dump(now = Date.now()) {
    for (const id in this.all) this.all[id] = this.all[id].filter((r) => now - r.at < this.keeps)
    return { v: 1, all: this.all, day: this.day }
  }
}
