// How far the game is with starting. main.js says what it has done, and the bar on the page listens. It loads nothing, because the page
// has it from the beginning.
let part = 0.05, // so that the bar can be seen at once
  heard = null
export const loaded = (to) => {
  if (to <= part) return
  part = to
  heard?.(part)
}
export function onLoaded(f) {
  heard = f
  f(part)
}
