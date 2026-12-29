// Goes from one camera to another without swinging the view round, because that makes people feel sick, and most of all those who only watch.
// Where both look much the same way it glides across. Otherwise the picture goes dark for a moment, as if somebody blinks, and the other
// camera is there when it comes back. Nothing here draws, so it can be tested on its own.
import * as THREE from 'three'

const V = () => new THREE.Vector3()
export const TURN = 0.4, // radians between two views, up to which it glides
  SHUT = 0.14, // seconds until it is dark
  OPEN = 0.26, // and until it is light again
  GLIDE = 1.2
const AWAY = 12 // metres. Whoever goes further than that between two pictures has been taken somewhere else.

export const newCuts = () => ({ key: null, how: null, left: 0, dark: 0, was: { eye: V(), at: V(), fov: 60 }, from: { eye: V(), at: V(), fov: 60 }, body: V() })
// Whoever has a camera of their own for a while, such as the one in your hand, starts again afterwards.
export const forget = (c) => Object.assign(c, { key: null, how: null, dark: 0 })

const [a, b] = [V(), V()]
const between = (from, eye, at) => a.subVectors(from.at, from.eye).angleTo(b.subVectors(at, eye))
// `key` names the camera that `view` belongs to, with its `eye`, `at` and `fov`, and `body` is where the skier is. Changes `view` to what is to be
// seen now, and `dark` in `c` to how dark it is. Where the picture is `hidden` already, nobody sees a jump. Where it
// never `glides`, it goes dark for every change.
export function cross(c, key, view, body, dt, hidden = false, glides = true) {
  const { was, from } = c,
    { eye, at } = view
  if (c.key === null || hidden || c.body.distanceTo(body) > AWAY) Object.assign(c, { key, how: null, dark: 0 })
  else if (key !== c.key) {
    c.key = key
    // One that comes while it is still getting dark is simply the one that is there afterwards.
    if (c.how !== 'shut') {
      from.eye.copy(was.eye)
      from.at.copy(was.at)
      from.fov = was.fov
      if (!glides || between(from, eye, at) > TURN) c.how = 'shut'
      else Object.assign(c, { how: 'glide', left: GLIDE })
    }
  }
  if (c.how === 'shut') {
    c.dark = Math.min(1, c.dark + dt / SHUT)
    if (c.dark < 1) {
      eye.copy(from.eye).add(body)
      at.copy(from.at).add(body)
      view.fov = from.fov
    } else c.how = null
  } else {
    c.dark = Math.max(0, c.dark - dt / OPEN)
    if (c.how === 'glide') {
      c.left = Math.max(0, c.left - dt)
      const t = c.left / GLIDE,
        k = t * t * (3 - 2 * t) // how much is left of the old one
      eye.lerp(a.copy(from.eye).add(body), k)
      at.lerp(b.copy(from.at).add(body), k)
      view.fov += (from.fov - view.fov) * k
      if (!c.left) c.how = null
    }
  }
  was.eye.copy(eye).sub(body)
  was.at.copy(at).sub(body)
  was.fov = view.fov
  c.body.copy(body)
  return c
}
