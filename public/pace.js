// How often a picture is drawn, and how many dots it has.

// Answers whether to draw now, so that `limit` pictures a second come out on any screen. A page only hears of the moments at which
// the screen is ready, so 60 on a screen of 144 waits for two or three of them, by turns. A picture that could not be drawn in its turn is not made up for.
export function pacer() {
  let due = 0
  return (now, limit) => {
    if (!limit) return true
    const gap = 1000 / limit
    if (due - now > gap * 2) due = now // the clock was put back, or the limit was much lower until now
    if (now < due - gap * 0.25) return false
    due = (now - due > gap ? now : due) + gap
    return true
  }
}

// Counts the pictures that are drawn. Call it at each one: it answers how many there were a second, every half a second, and otherwise
// nothing. After a wait of two seconds the game stood still or nobody was looking, so it begins again.
export function counter(every = 500) {
  let from = NaN,
    last = NaN,
    n = 0
  return (now) => {
    const on = now >= last && now - last < 2000
    last = now
    if (!on) {
      from = now
      n = 0
      return
    }
    n++
    if (now - from < every) return
    const rate = Math.round((n * 1000) / (now - from))
    from = now
    n = 0
    return rate
  }
}

const MOST = 8.3e6 // the dots of a 4K screen
// How many dots there are to one point of the page. `scale` is a part of what the screen has, in percent, or 'auto' for `auto`.
// There are never more than `most` in the whole picture.
export const dotsFor = (scale, auto, screen, wide, high, most = MOST) =>
  Math.min(scale === 'auto' ? auto : (screen * scale) / 100, Math.sqrt(most / Math.max(1, wide * high)))
