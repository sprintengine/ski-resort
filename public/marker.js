// The little flag that somebody puts in the snow, to come back to it and try that bit again. Only they can see it.
import { beam, brushed, model, pillow, place, sheet } from './shapes.js'
const HIGH = 2.1, // metres
  LONG = 0.95,
  RED = 'ff5a2e'
const { sin } = Math
function flag() {
  return model(
    [
      brushed(beam([0, -0.6, 0], [0, HIGH, 0], 0.06, 0.06, '3a2f6b'), 0.4, 0.05, 2),
      // It hangs a little, and waves.
      brushed(sheet(8, 4, (u, v) => [0.03 + LONG * u, HIGH - 0.04 - 0.62 * v * (1 - 0.35 * u) - 0.16 * u, 0.09 * sin(u * 5)], RED, [1, -0.2, 0]), 0.3, 0.07, 3),
      brushed(sheet(8, 4, (u, v) => [0.03 + LONG * u, HIGH - 0.04 - 0.62 * (1 - v) * (1 - 0.35 * u) - 0.16 * u, 0.09 * sin(u * 5) - 0.01], RED, [1, -0.2, 0]), 0.3, 0.07, 3),
      pillow(0.5, 0.14, 0.5, 'fdf4e8', 0.6).translate(0, 0.02, 0),
    ],
    0.3,
    0.06,
    2,
  )
}
export function marker(scene, world) {
  let o = null,
    at = null
  return {
    // Where they stood, as { x, z, yaw }, or nothing.
    get at() {
      return at
    },
    // It goes beside them, or it would be in the way when they come back.
    drop({ x, z, yaw }) {
      at = { x, z, yaw }
      if (!o) scene.add((o = place(flag(), 60)))
      o.rotation.y = yaw + Math.PI
    },
    // The ground gets finer as somebody comes near, and the flag stays on it.
    show() {
      if (!at) return
      const x = at.x - 1.3 * Math.cos(at.yaw),
        z = at.z + 1.3 * Math.sin(at.yaw)
      o.position.set(x, world.height(x, z), z)
    },
  }
}
