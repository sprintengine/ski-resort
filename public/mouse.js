// Looking round with the mouse without holding a button. The browser hides the pointer for that and gives it back on Escape, which it keeps
// to itself. `may()` is whether the game has no other use for the pointer now, `turn(x, y)` gets how far the mouse has moved, and
// `out()` is called when the player has pressed Escape.
export function mouse(canvas, { may, turn, out }, page = document) {
  let left = -1e9, // when Escape gave the pointer back
    fresh = false // the first move also has the way from where the pointer was before
  const on = () => page.pointerLockElement === canvas
  page.addEventListener('mousemove', (e) => {
    if (!on() || !may()) return
    if (!fresh) turn(e.movementX, e.movementY)
    fresh = false
  })
  page.addEventListener('pointerlockchange', () => {
    fresh = on()
    if (on() || !may()) return
    left = performance.now()
    out()
  })
  // Some browsers send that press of Escape as well, and it would close the menu that it has just opened.
  page.addEventListener(
    'keydown',
    (e) => {
      if (e.code !== 'Escape' || performance.now() - left > 150) return
      e.preventDefault()
      e.stopImmediatePropagation()
    },
    true,
  )
  return {
    get on() {
      return on()
    },
    // A browser only allows it just after a key or a click, and not at once after Escape. Without it, dragging still works.
    take() {
      if (on() || !may()) return
      try {
        canvas.requestPointerLock?.()?.catch?.(() => {})
      } catch {}
    },
    // For every picture: a card, the map or the menu needs the pointer.
    step() {
      if (on() && !may()) page.exitPointerLock()
    },
  }
}
