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

const MOST = 8.3e6 // the dots of a 4K screen
// How many dots there are to one point of the page. `scale` is a part of what the screen has, in percent, or 'auto' for `auto`.
export const sharpness = (scale, auto, screen, wide, high) =>
  Math.min(scale === 'auto' ? auto : (screen * scale) / 100, Math.sqrt(MOST / Math.max(1, wide * high)))
// How long a frame took, as if the limit were at least 60. Someone who asks for 30 pictures a second does not have a slow computer.
export const lateness = (dt, limit) => dt * Math.min(1, (limit || 60) / 60)
