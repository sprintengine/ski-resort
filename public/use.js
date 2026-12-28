// What the key E does, when it is not for a lift. Signs, people and lifts all offer something here, and the nearest offer wins, so that
// two of them never answer to one press. Nothing here touches the page.
//   use.offer('course', { x, z, r, words: 'race the Long Downhill', label: 'Race', act() })
// `r` is how close somebody has to be, in metres, and `fast` how fast they may be, in metres a second. `words` come after "Press E to",
// and `label` is the one word on the button for a thumb. `when()` can say no for now. An offer without a place holds everywhere. One with
// a higher `rank` comes before anything that is nearer. The same name again changes the offer.
import { ACTIONS } from './text.js'

export function make() {
  const all = new Map()
  // The offer that counts for somebody at `p` who goes this fast, or null.
  const near = ({ x, z }, speed = 0) => {
    let best = null,
      least = 0
    for (const o of all.values()) {
      const d = o.x === undefined ? 0 : Math.hypot(o.x - x, o.z - z)
      if (d > o.r || speed > o.fast || (best && (o.rank < best.rank || (o.rank === best.rank && d >= least))) || !o.when()) continue
      best = o
      least = d
    }
    return best
  }
  return {
    offer: (id, o) => void all.set(id, { id, r: 8, fast: 6, rank: 0, label: ACTIONS.use, words: '', when: () => true, ...o }),
    drop: (id) => all.delete(id),
    near,
    // Does it. False when there was nothing to do.
    press(p, speed) {
      const o = near(p, speed)
      o?.act()
      return !!o
    },
  }
}
export const use = make()
