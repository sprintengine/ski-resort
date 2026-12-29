// The areas that the tests go through: all of them, or those that AREAS names, as in AREAS=vail,aspen. run.js does each of them by itself.
import { AREAS } from '../public/areas.js'
import { about } from '../tools/resorts.js'

const asked = (process.env.AREAS || '').split(',').filter(Boolean)
for (const id of asked) if (!AREAS.some((a) => a.id === id)) throw new Error(`There is no area ${id}`)
export const TESTED = asked.length ? AREAS.filter((a) => asked.includes(a.id)) : AREAS
// Whether a resort has a small file of its own. It may be much smaller than the older mountains.
export const small = (id) => !!about(id)
export const REAL = TESTED.filter((a) => a.data) // those with ground of their own
