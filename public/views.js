// The three ways to see yourself: from near, from further off, and from a drone that keeps the mountains in the picture. Going from the
// drone to any other camera, or back, takes a moment, so that nobody loses sight of where they are.
import * as THREE from 'three'
import { FAR, NEAR } from './camera.js'
import { fly, newDrone, turn } from './drone.js'
import { action } from './keys.js'
import { settings } from './settings.js'

const V = () => new THREE.Vector3()
export const VIEWS = [
  ['near', 'Near'],
  ['far', 'Far'],
  ['drone', 'Drone'],
]
action('view', 'KeyC', 'Near view, far view or drone')
settings.add({
  id: 'camera.view',
  tab: 'Camera',
  label: 'See yourself from',
  hint: 'The drone keeps the mountains in the picture.',
  type: 'choice',
  options: VIEWS,
  default: 'near',
})
const SWOOP = 0.9 // seconds from one camera to the other

const drone = newDrone()
export const view = {
  get now() {
    return settings.get('camera.view')
  },
  // The arm of the camera behind you, for `chase`.
  get arm() {
    return view.now === 'far' ? FAR : NEAR
  },
  // Goes on to the next one, and gives its name.
  next() {
    const i = VIEWS.findIndex(([id]) => id === view.now),
      [id, name] = VIEWS[(i + 1) % VIEWS.length]
    settings.set('camera.view', id)
    return id === 'drone' ? name : `${name} view`
  },
  drone,
  // Turns the drone, if it is flying. The answer says whether it is.
  turn(yaw) {
    if (drone.on) turn(drone, yaw)
    return drone.on
  },
}

// Where the last picture was taken from, seen from the skier, and what the swoop began with.
const was = { eye: V(), at: V(), fov: 60, body: V(), flown: false, left: 0, from: { eye: V(), at: V(), fov: 60 } },
  out = { eye: V(), at: V(), fov: 60 },
  flying = V()
// What the camera sees: `rig` is the camera behind the skier or of a ride, with its `fov`. `may` is whether the drone can fly now, and
// `v` is how the skier moves.
export function look(rig, fov, world, body, v, dt, yaw, peaks, may) {
  const flown = may && view.now === 'drone'
  // Whoever is suddenly somewhere else begins again there.
  if (was.body.distanceTo(body) > 12) {
    drone.on = false
    was.left = 0
    was.flown = flown
  }
  if (flown) fly(drone, world, body, flying.copy(v), dt, yaw, peaks)
  else drone.on = false
  const from = flown ? drone : rig
  out.eye.copy(from.eye)
  out.at.copy(from.at)
  out.fov = flown ? drone.fov : fov
  if (flown !== was.flown) {
    was.left = SWOOP
    was.from.eye.copy(was.eye)
    was.from.at.copy(was.at)
    was.from.fov = was.fov
  }
  was.left = Math.max(0, was.left - dt)
  if (was.left) {
    const t = was.left / SWOOP,
      k = t * t * (3 - 2 * t) // how much is left of the old one
    out.eye.lerp(was.from.eye.add(body), k)
    out.at.lerp(was.from.at.add(body), k)
    was.from.eye.sub(body)
    was.from.at.sub(body)
    out.fov += (was.from.fov - out.fov) * k
    out.eye.y = Math.max(out.eye.y, world.height(out.eye.x, out.eye.z) + 1.2)
  }
  was.flown = flown
  was.eye.copy(out.eye).sub(body)
  was.at.copy(out.at).sub(body)
  was.fov = out.fov
  was.body.copy(body)
  return out
}
