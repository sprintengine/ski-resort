// The three ways to see yourself: from near, from further off, and from a drone that keeps the mountains in the picture. cuts.js
// goes from the drone to any other camera, and back.
import * as THREE from 'three'
import { FAR, NEAR } from './camera.js'
import { fly, newDrone, turn } from './drone.js'
import { settings } from './settings.js'

const V = () => new THREE.Vector3()
export const VIEWS = [
  ['near', 'Close'],
  ['far', 'Far'],
  ['drone', 'Drone'],
]
settings.add({
  id: 'camera.view',
  tab: 'Camera',
  label: 'Camera view',
  hint: 'How close the camera is. The drone films you from the air.',
  type: 'choice',
  options: VIEWS,
  default: 'near',
})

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

const out = { eye: V(), at: V(), fov: 60, flown: false },
  last = V(), // where the skier was
  flying = V()
// What the camera sees: `rig` is the camera behind the skier or of a ride, with its `fov`. `may` is whether the drone can fly now, and
// `v` is how the skier moves. `flown` in the answer says whether it does.
export function look(rig, fov, world, body, v, dt, yaw, peaks, may) {
  out.flown = may && view.now === 'drone'
  // Whoever is suddenly somewhere else begins again there.
  if (last.distanceTo(body) > 12) drone.on = false
  last.copy(body)
  if (out.flown) fly(drone, world, body, flying.copy(v), dt, yaw, peaks)
  else drone.on = false
  const from = out.flown ? drone : rig
  out.eye.copy(from.eye)
  out.at.copy(from.at)
  out.fov = out.flown ? drone.fov : fov
  return out
}
