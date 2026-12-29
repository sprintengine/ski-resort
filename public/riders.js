// How a rider holds themselves: where every joint is for a way of standing, for each of the things that people ride, and where that puts
// the parts of the body in body.js. It draws nothing and does not know the mountain, so a test or another screen can use it.
import * as THREE from 'three'
import { bone, BONES, BOOT, FORE, HAND, HEAD, HIPS, RUNNER, SHIN, THIGH, TORSO, UPPER } from './body.js'
import { KINDS } from './loadout.js'
import { PACE } from './ski.js'
import { skating } from './tracks.js'
import { SHAPES_OF } from './tricks.js'
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const SIDES = [-1, 1]
// A pose is worked out for dozens of people in every frame, so its points can be taken from a heap that is used again each time.
let heap = null,
  used = 0
const V = (x = 0, y = 0, z = 0) => (heap ? (heap[used++] ??= new THREE.Vector3()).set(x, y, z) : new THREE.Vector3(x, y, z))
const copy = (v) => V().copy(v)
const [LEFT, UP, ALONG] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]
// The joint between two bones of a length that lie from `a` to `b` and bend towards `way`.
function bend(a, b, l1, l2, way) {
  const d = copy(b).sub(a),
    l = clamp(d.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.005),
    x = (l1 * l1 - l2 * l2 + l * l) / (2 * l),
    h = Math.sqrt(Math.max(0, l1 * l1 - x * x))
  d.normalize()
  return copy(a)
    .addScaledVector(d, x)
    .addScaledVector(copy(way).addScaledVector(d, -way.dot(d)).normalize(), h)
}
const THIGHS = 0.46, // how long the two parts of a leg are
  ARMS = 0.3, // and those of an arm
  BACK = 0.52, // from the hips to the chest
  WIDE = 0.195 // from the middle of the chest to a shoulder

/* ---------- poses ---------- */
// Everything is in the rider's own space, where z is forward. What an option means is the same for every kind, and a kind leaves out
// what it has no use for:
//   crouch, lean, roll, air, over, turn, skid   how the body is held
//   pole, stride, kick, pace                    pushing off, and stepping round on the spot
//   spread                                      a snowplough, and less than 0 is one with the tails together, for whoever goes backwards
//   glance                                      how far they look back over a shoulder, from -1 to 1, and over the right one if it is more
//                                               than 0. On a board it is always the one that the chest is turned to
//   reach                                       in the air, how far they spread out to fly further, from 0 to 1. To come down sooner they crouch
//   brake                                       how hard they brake, on a board or a sledge
//   climb, fan, rise                            on skis, how they push off from them, as `strides` in tracks.js says, and how steep it is ahead
//   astern                                      whether they push themselves backwards, from 0 to 1
//   land                                        how hard the snow has just come up under them
//   idle, time                                  how much they only stand there, and seconds, for whatever moves by itself
//   sprint                                      how much of the pushing is as hard as they can
//   goofy                                       whether the right foot is in front, on a board
//   sit                                         on a chair, from 0 to 1
//   walk                                        with a sledge behind them on its rope
//   carry                                       on their own feet with what they ride in their hands, from 0 to 1: they bend down, take it
//                                               off and pick it up. It stands beside them, and with `pole` and `stride` they walk with it
//   ground                                      for whoever walks over steep ground, as { ahead, left, long }: how much it goes up in front of them and
//                                               to their left, and how long their steps are, as `gait` in foot.js says
//   plumb                                       with `ground`, how much the body is upright and not square to the snow, from 0 to 1, for whoever
//                                               still has on what they ride. With `carry` y is straight up, and without it y is square to the snow
//   rest                                        sitting in the snow behind a board
//   arm                                         what one hand does with a snowball, as { how, t }: 'scoop', 'hold' or 'throw'
//   plants                                      the poles that they plant for a turn, the right one first, as plants.js gives them
//   turning                                     what the body does in a flip and a spin, as `gathers` in tricks.js says
//   grab, grip                                  how far the body has got into what is held in the air, and its number in tricks.js
// The answer has a point for each joint: hip, chest, head, and one for each side of hipSide, shoulder, knee, foot, elbow, hand, tip,
// skiAt, skiDir and skiUp. The right side comes first. A board or a sledge is the first runner, and the second one is the rope of the sledge. `twist` is how far the body is turned. `look` is where the head points and `toe` where the boots do, if that
// is not straight on.
function onSkis({
  crouch = 0,
  lean = 0,
  air = 0,
  sit = 0,
  turn = 0,
  roll = 0,
  spread = 0,
  skid = 0,
  pole = 0,
  stride = 0,
  over = 0,
  pace = 0,
  kick = 0,
  climb = 0,
  fan = 0.22,
  rise = 0,
  astern = 0,
  land = 0,
  idle = 0,
  time = 0,
  brake = 0,
  reach = 0,
  grab = 0,
  grip = 0,
  plants,
  turning,
}) {
  const held = grab ? SHAPES_OF.ski[grip] : null
  // Whoever plants a pole comes forward with it, over the front of the boots, and a little to that side.
  const free = plants ? (1 - pole) * (1 - sit) * (1 - grab) * (1 - reach) * (1 - rises(0.6, 1.3, Math.abs(turn * 0.3 + skid))) : 0,
    ahead = SIDES.map((_, i) => (free ? free * plants[i].much * rises(0, 0.9, plants[i].t) * (1 - rises(1.7, 3, plants[i].t)) : 0)),
    forward = Math.max(...ahead),
    aside = ahead[1] - ahead[0]
  if (held) crouch = mix(crouch, held.crouch, grab)
  const phase = stride * Math.PI * 2, // where it is 0 the arms are in front, and half way round they have pushed right back
    kicks = kick * pole,
    // They set off tall, with their weight in front of their boots, and fall onto the poles with their chest rather than their knees.
    pull = pole * (1 - astern) * (0.5 - 0.5 * Math.cos(phase - 0.5)),
    bows = pull * (1 - climb * kick)
  crouch = Math.max(clamp(crouch + brake * 0.2, 0, 1), pole * 0.08 + 0.18 * bows + 0.12 * kicks)
  const hip = sit
    ? V(0, 0.5, -0.17)
    : V(-lean * 0.14, mix(0.94, 0.52, crouch), mix(-0.05, -0.28, crouch) + over * 0.16 + forward * 0.13 + pole * (1 - kicks) * (1 - astern) * (0.1 - 0.16 * bows))
  // Stepping round on the spot, the ski on the inside opens first, and the other one closes up to it.
  const at = (stride - Math.floor(stride)) * 2,
    much = Math.abs(pace),
    part = at % 1,
    open = (at < 1 ? 1 : -1) * part * part * (3 - 2 * part) + (at < 1 ? 0 : 1),
    vee = (much * PACE * open) / 2,
    raised = much * Math.sin(part * Math.PI),
    mover = Math.sign(pace) * (at < 1 ? 1 : -1)
  hip.x -= mover * raised * 0.05
  // Whoever pushes off from their skis has all their weight on one of them while it glides. They are tall there, sink as the leg begins to push,
  // and fall forward onto the other ski, which comes down in front of them. Up a hill they lean into it, or they would tip over backwards.
  const shove = kicks * Math.sin(phase),
    sinks = Math.cos(phase * 2),
    legs = kicks ? SIDES.map((s) => skating(stride, s, climb)) : null // which is also where their tracks are
  hip.x += shove * mix(0.13, 0.11, climb) + idle * 0.022 * Math.sin(time * 0.6)
  hip.y -= kicks * (0.035 + 0.04 * sinks) + idle * 0.006 * Math.sin(time * 1.6)
  hip.z += kicks * (0.08 + 0.05 * sinks) + pole * 0.8 * clamp(rise, 0, 0.45)
  // Nobody's legs are longer than they are, so the hips go to where both boots can be reached.
  if (legs)
    for (let k = 0; k < 2; k++)
      legs.forEach((leg, i) => {
        const d = V(SIDES[i] * (mix(0.15, leg.aside, kicks) - 0.1), 0.13, leg.ahead * kicks).sub(hip),
          far = d.length() - THIGHS * 1.95
        if (far > 0) hip.addScaledVector(d.normalize(), far)
      })
  // Spread out they lie on the air like a ski jumper: over their tips, with the skis in a V and the arms wide.
  hip.y -= 0.03 * reach
  hip.z += 0.2 * reach
  // With the skis drawn up under them there has to be room for the legs.
  if (held) hip.y += 0.05 * grab * rises(0.5, 0.9, held.crouch)
  const tilt = sit ? 0.05 : mix(mix(0.32, 1.15, crouch), 0.85, reach) + 0.14 * forward + 0.4 * bows + 0.22 * land - 0.28 * brake + pole * Math.atan(clamp(rise, 0, 0.45)) * 0.9
  // The body can face another way than the skis, and turns over the hips.
  // The shoulder on that side goes along with the arm. Over a ski that glides the chest points where it goes, and in steps it goes against the legs.
  const face = -turn * 0.3 - skid - aside * 0.16 + mix(shove * fan * 0.8, kicks * 0.2 * Math.cos(phase), climb),
    round = (v, by = face) => v.applyAxisAngle(UP, by)
  // They sit back from where the chest points to, and not from the skis, or they would fall over sideways in a stop.
  if (!sit) hip.applyAxisAngle(UP, face * 0.6 * (1 - pole))
  const dir = round(V(0, Math.cos(tilt), Math.sin(tilt)))
    .add(V(lean * 0.4 + aside * 0.07 + shove * 0.07, 0, 0))
    .normalize()
  const chest = copy(hip).addScaledVector(dir, BACK)
  const J = {
    hip,
    chest,
    dir,
    twist: face,
    hipSide: SIDES.map((s) => copy(hip).add(round(V(s * 0.1, 0, 0), face * 0.5))),
    shoulder: SIDES.map((s) => copy(chest).add(round(V(s * WIDE, -0.05, 0)))),
    head: copy(chest)
      .addScaledVector(dir, 0.17)
      .add(round(V(0, 0.05, 0.03))),
    foot: [],
    knee: [],
    elbow: [],
    hand: [],
    tip: [],
    skiDir: [],
    skiUp: [],
    skiAt: [],
  }
  for (const s of SIDES) {
    const step = pole * Math.sin(stride * Math.PI * 2 + (s > 0 ? Math.PI : 0))
    // Both skis stay on the snow when the body tips over, so the inside knee bends and the outside leg reaches.
    const lift = s === mover ? raised : 0
    const i = (s + 1) / 2,
      skate = legs?.[i],
      // They push from the inside edge, which bites more and more until the leg is straight.
      edged = skate ? kicks * mix(skate.down ? mix(0.04, 0.34, skate.far ** 2) : 0.34 * clamp((skate.aside - 0.07) / 0.53, 0, 1), 0.26, climb) : Math.max(0, spread) * 0.2
    const wide = s * (mix(0.15, skate?.aside ?? 0, kicks) + Math.abs(spread) * 0.1 + reach * 0.13 + Math.abs(roll) * 0.05 + vee * 0.6),
      tip = clamp(roll + lean * 0.5, -1.1, 1.1) + s * edged,
      up = V(-Math.sin(tip - roll), Math.cos(tip - roll), 0),
      high = 0.04 + 0.05 * Math.abs(Math.sin(tip)) + mix(Math.max(0, step) * 0.015, (skate?.high ?? 0) * mix(0.1, 0.17, climb), kicks) + lift * 0.09 + (sit ? 0.09 : 0)
    const ski = V(
      wide * Math.cos(roll) + high * Math.sin(roll),
      high * Math.cos(roll) - wide * Math.sin(roll),
      sit ? 0.28 : mix(step * 0.09, skate?.ahead ?? 0, kicks) - s * lean * 0.1,
    )
    const foot = copy(ski).addScaledVector(up, 0.09)
    J.skiAt.push(ski)
    J.foot.push(foot)
    // In a snowplough the knees come together.
    J.knee.push(bend(J.hipSide[i], foot, THIGHS, THIGHS, V(s * (0.15 - 0.3 * Math.max(0, spread) + 0.2 * kicks) + lean * 0.4, 0.2, 1)))
    const out = -s * (spread * 0.3) + s * kicks * fan + s * vee + s * reach * 0.36
    // On the lift the tips hang a little high, which keeps them out of the snow where the chair sets off.
    J.skiDir.push(V(Math.sin(out), sit ? 0.2 : air * 0.12 + reach * 0.26 + kicks * (skate?.high ?? 0) * mix(0.05, 0.12, climb), Math.cos(out)).normalize())
    J.skiUp.push(up)
    const shoulder = J.shoulder[i]
    // In the air the hands never quite keep still, and as they land they drop a little after everything else.
    const rest = V(
      s * (mix(0.49 + air * 0.16, 0.17, crouch) + 0.1 * land + 0.16 * brake),
      mix(-0.29 + air * (0.23 + 0.05 * Math.sin(time * 5.3 + s * 1.3)) + s * lean * 0.12, -0.12, crouch) - 0.16 * land + 0.05 * brake,
      mix(0.32, 0.42, crouch) + air * 0.05 * Math.cos(time * 4.4 + s),
    ).lerp(V(s * 0.72, 0, -0.12), reach)
    // On the spot, the poles take turns: one plants while the other pushes.
    const turns = mix(1, s * Math.sign(pace), much),
      // Up a steep hill each pole goes with the ski on the other side, and not both of them together.
      at = phase + (s > 0 ? Math.PI * kick * rises(0.3, 0.8, climb) : 0),
      arm = turns * Math.cos(at),
      arms = Math.max(pole, much * 0.55),
      back = Math.max(0, -turns * Math.sin(at)) // on their way to the front again
    // The hands plant in front with the elbows bent, are pulled down past the hips, and end behind them on straight arms.
    const push = V(s * 0.28, -0.42 + 0.17 * arm * (1 + arm), 0.12 + arm * (0.4 - 0.1 * arm))
    // Backwards they stand the poles in the snow in front and push themselves away from them.
    if (astern) push.lerp(V(s * 0.3, -0.36 - 0.05 * arm, 0.28 - 0.2 * arm), astern)
    const hand = sit ? V(s * 0.27, 0.96, 0.12) : copy(chest).add(round(rest.lerp(push, arms)))
    J.hand.push(hand)
    // The elbows stay beside the ribs and point back while they pull. Out to the side, the shoulders would roll in.
    J.elbow.push(bend(shoulder, hand, ARMS, ARMS, round(V(s * 0.8, -0.9, -0.3).lerp(V(s * 0.18, -0.5, -1), arms))))
    // While they push, the tips stand in the snow behind the hands, and on the way back they come off it.
    const down = clamp((hand.y - 0.02 - 0.16 * back) / 1.1, 0.25, 0.97)
    const lie = V(s * 0.1, mix(-0.62, 0.02, crouch), mix(-0.85, -1.05, crouch)).lerp(V(s * 0.06, -down, Math.sqrt(1 - down * down) * (2 * astern - 1)), arms)
    J.tip.push(copy(hand).add(sit ? V(0, -0.95, 0.2) : round(lie.setLength(1.1))))
    if (free && plants[i].t < 3) plantsPole(J, i, plants[i].t, free * plants[i].much, face, roll)
  }
  if (turning) turnsOver(J, turning, 1 - grab)
  if (held) {
    held.skis.forEach(([x, y, z, out, up], i) => {
      J.skiAt[i].lerp(V(x, y, z), grab)
      J.skiDir[i].lerp(V(Math.sin(out) * Math.cos(up), Math.sin(up), Math.cos(out) * Math.cos(up)), grab).normalize()
      J.skiUp[i].addScaledVector(J.skiDir[i], -J.skiUp[i].dot(J.skiDir[i])).normalize()
      J.foot[i].copy(J.skiAt[i]).addScaledVector(J.skiUp[i], 0.09)
      // Folded up small, the chest comes down between the knees and not into them.
      J.knee[i].copy(bend(J.hipSide[i], J.foot[i], THIGHS, THIGHS, V(SIDES[i] * (0.15 + 0.6 * rises(0.5, 0.9, held.crouch) * grab), 0.2, 1)))
    })
    // A hand that holds a ski goes wherever the ski is.
    held.hands.forEach((h, i) => {
      const free = h.along === undefined,
        to = free ? copy(chest).add(V(...h)) : copy(J.skiAt[h.ski]).addScaledVector(J.skiDir[h.ski], h.along),
        was = copy(J.hand[i])
      if (!free) to.add(V().crossVectors(J.skiUp[h.ski], J.skiDir[h.ski]).multiplyScalar(h.across))
      J.hand[i].lerp(to, grab)
      J.elbow[i].copy(bend(J.shoulder[i], J.hand[i], ARMS, ARMS, V(SIDES[i] * 0.8, free ? -0.5 : -0.1, -0.5)))
      J.tip[i].add(J.hand[i]).sub(was)
    })
  }
  return J
}
// Flips and spins on skis. For a flip they reach up tall and throw themselves over, fold up into a ball with their hands at their shins, and open
// out again when they see the snow. For a spin the head and the shoulders go first, with one arm across the chest and the other one behind, and
// the skis come after them.
const BALL = { hip: [0, 0.5, -0.2], tilt: 0.82, ski: 0.26 }
function turnsOver(J, { way = 0, set = 0, tuck = 0, open = 0, whirl = 0 }, much) {
  const spin = clamp(whirl, -1, 1) * much,
    [up, ball, out] = [set, tuck, open].map((v) => v * much),
    turned = Math.abs(spin) * (1 - 0.6 * ball),
    all = Math.min(1, up + ball + out + turned)
  if (all < 0.001) return
  const back = way > 0,
    face = J.twist + 0.6 * spin * (1 - 0.45 * ball),
    round = (v) => v.applyAxisAngle(UP, face),
    dir = copy(J.dir)
  // A spin is made standing tall over the skis.
  J.hip.lerp(V(0.03 * spin, 0.84, -0.07), 0.75 * turned * (1 - ball))
  dir.lerp(round(V(-0.1 * spin, Math.cos(0.3), Math.sin(0.3))), 0.8 * turned * (1 - ball))
  J.hip.lerp(V(0, 0.95, back ? 0.05 : -0.08), up)
  dir.lerp(round(V(0, 1, back ? -0.24 : 0.3)), up)
  J.hip.lerp(V(...BALL.hip), ball)
  dir.lerp(round(V(0, Math.cos(BALL.tilt), Math.sin(BALL.tilt))), ball)
  J.hip.lerp(V(0, 0.87, -0.1), out)
  dir.lerp(round(V(0, Math.cos(0.38), Math.sin(0.38))), out)
  J.dir.copy(dir.normalize())
  J.twist = face
  J.chest.copy(J.hip).addScaledVector(J.dir, BACK)
  J.head.copy(J.chest).addScaledVector(J.dir, 0.17).add(round(V(0, 0.05, 0.03)))
  // Who looks for the snow finds it: over the shoulder in a spin, over the head in a back flip, and past the knees in a front flip.
  const nod = back ? 0.6 * up + 0.5 * ball - 0.3 * out : -0.15 * up - 0.75 * ball + 0.1 * out,
    gaze = turnedTo(face + 0.75 * spin * (1 - 0.5 * ball), way ? nod : -0.22 * turned).normalize()
  J.look = turnedTo(J.twist).lerp(gaze, all).normalize()
  SIDES.forEach((s, i) => {
    J.hipSide[i].copy(J.hip).add(V(s * 0.1, 0, 0).applyAxisAngle(UP, face * 0.4))
    const shoulder = J.shoulder[i].copy(J.chest).add(round(V(s * WIDE, -0.05, 0))),
      leads = s * Math.sign(spin) > 0
    // The skis come up under them in the ball, and stay together.
    const ski = J.skiAt[i],
      lie = J.skiDir[i]
    ski.lerp(V(s * 0.125, 0.05, 0.03 * s), Math.max(ball, 0.7 * turned))
    lie.lerp(V(0, Math.sin(BALL.ski), Math.cos(BALL.ski)), ball).normalize()
    lie.lerp(V(-0.06 * s, back ? 0.18 : -0.1, 1), 0.7 * up).normalize()
    J.skiUp[i].lerp(UP, ball)
    J.skiUp[i].addScaledVector(lie, -J.skiUp[i].dot(lie)).normalize()
    J.foot[i].copy(ski).addScaledVector(J.skiUp[i], 0.09)
    J.knee[i].copy(bend(J.hipSide[i], J.foot[i], THIGHS, THIGHS, V(s * 0.12, 0.2, 1)))
    // From the chest to each hand, and the way that its pole points from there.
    const to = copy(J.hand[i]).sub(J.chest),
      hold = copy(J.tip[i]).sub(J.hand[i]).setLength(1),
      elbow = round(V(s * 0.8, -0.8, -0.3))
    to.lerp(round(leads ? V(s * 0.36, -0.3, -0.2) : V(s * 0.02, -0.17, 0.35)), turned)
    hold.lerp(round(leads ? V(s * 0.25, -0.5, -0.85) : V(s * 0.75, -0.25, -0.65)), turned)
    to.lerp(round(V(s * 0.3, 0.4, back ? 0.16 : 0.3)), up)
    hold.lerp(round(V(s * 0.45, 0.1, -0.9)), up)
    to.lerp(copy(J.knee[i]).lerp(J.foot[i], 0.3).add(V(s * 0.115, 0.02, 0.07)).sub(J.chest), ball)
    hold.lerp(V(s * 0.12, 0.1, -1), ball)
    to.lerp(round(V(s * 0.5, -0.16, 0.27)), out)
    hold.lerp(round(V(s * 0.35, -0.55, -0.75)), out)
    elbow.lerp(V(s * 0.9, 0.2, -0.3), ball)
    J.hand[i].copy(to.add(J.chest).sub(shoulder).clampLength(0.1, ARMS * 1.96).add(shoulder))
    J.elbow[i].copy(bend(shoulder, J.hand[i], ARMS, ARMS, elbow))
    J.tip[i].copy(J.hand[i]).addScaledVector(hold.normalize(), POLE)
  })
}
// Swings a pole forward from the wrist, stands it in the snow beside the front of the skis, and lets the skier go past it. `t` is as in plants.js.
const POLE = 1.1
function plantsPole(J, i, t, much, face, roll) {
  const s = SIDES[i],
    shoulder = J.shoulder[i],
    was = copy(J.tip[i]).sub(J.hand[i]).setLength(1),
    on = Math.min(1, much * 2.2) * rises(0, 0.8, t) * (1 - rises(2, 3, t)),
    // How far the tip is in front of the hand, as an angle: it swings through under the hand, and stays behind as they ski on.
    past = clamp(t - 1, 0, 1),
    angle = t < 1 ? mix(-0.9, 0.36, rises(0.1, 1, t)) : mix(0.36, -0.62, past),
    // It is carried over the snow until it touches, and again once it is out of it.
    over = t < 1 ? 0.09 * (1 - rises(0.6, 1, t)) : 0.16 * rises(2, 2.5, t),
    out = 0.16,
    down = Math.cos(angle) * Math.cos(out),
    to = V(s * 0.3, 0, mix(0.44, 0.5, much) - 0.16 * past).applyAxisAngle(UP, face).add(J.chest)
  const pole = V(s * Math.sin(out) * Math.cos(angle), -down, Math.sin(angle)).applyAxisAngle(UP, face)
  // The snow is not level where the whole body is tipped over, and the hand is as high as the pole makes it.
  to.y = -(to.x + pole.x * POLE) * Math.tan(roll) + POLE * down + over
  to.sub(shoulder).clampLength(0.1, ARMS * 1.96).add(shoulder)
  const hand = J.hand[i].lerp(to, on)
  J.elbow[i].copy(bend(shoulder, hand, ARMS, ARMS, V(s * 0.7, -0.8, -0.2).applyAxisAngle(UP, face)))
  J.tip[i].copy(was.lerp(pole, on).setLength(POLE)).add(hand)
}
// On steep ground what they ride lies along the snow, but nobody stands square to a mountain: from the boots up they are upright.
// `LIES` turns whatever is on the snow, and `STANDS` the body over it.
const [LIES, STANDS, BENT] = Array.from({ length: 3 }, () => new THREE.Quaternion())
const [ACROSS, SQUARE, FORTH, TURNED] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()]
function lie({ carry = 0, plumb = 0, ground }) {
  // The same as `stand` in skier.js does for somebody who faces z.
  SQUARE.set(-ground.left, 1, -ground.ahead).normalize()
  FORTH.set(0, 0, 1).addScaledVector(SQUARE, -SQUARE.z).normalize()
  BENT.setFromRotationMatrix(TURNED.makeBasis(ACROSS.crossVectors(SQUARE, FORTH), SQUARE, FORTH))
  LIES.identity()
  STANDS.identity()
  if (carry) {
    LIES.copy(BENT)
    STANDS.slerp(BENT, 1 - plumb)
  } else STANDS.slerp(BENT.invert(), plumb)
}
// How much higher the snow is at a place beside them, for whoever is upright.
const hill = ({ ahead = 0, left = 0 } = {}, x, z) => clamp(z * ahead + x * left, -0.5, 0.5)
// For skis, where every joint is known already.
function upright(J, o) {
  lie(o)
  for (const v of [J.hip, J.chest, J.head, J.dir, ...J.hipSide, ...J.shoulder, ...J.elbow, ...J.hand, ...J.tip]) v.applyQuaternion(STANDS)
  for (const v of [...J.foot, ...J.skiAt, ...J.skiDir, ...J.skiUp]) v.applyQuaternion(LIES)
  J.look = turnedTo(J.twist).applyQuaternion(STANDS)
  // One boot is lower than the other, and they come down until they can reach it.
  for (let k = 0; k < 2; k++)
    J.foot.forEach((f, i) => {
      const d = copy(f).sub(J.hipSide[i]),
        far = d.length() - THIGHS * 1.95
      if (far <= 0) return
      d.setLength(far)
      for (const v of [J.hip, J.chest, J.head, ...J.hipSide, ...J.shoulder, ...J.elbow, ...J.hand, ...J.tip]) v.add(d)
    })
  J.foot.forEach((f, i) => J.knee[i].copy(bend(J.hipSide[i], f, THIGHS, THIGHS, V(SIDES[i] * 0.15, 0.2, 1).applyQuaternion(STANDS))))
  // A pole stands on the snow and not in it.
  const up = flat(o.carry ? 0 : o.roll || 0, 0, 1, 0).applyQuaternion(LIES)
  J.tip.forEach((t, i) => {
    const pole = copy(t).sub(J.hand[i]),
      long = pole.length()
    for (let k = 0; k < 3; k++) {
      const low = 0.02 - up.dot(copy(J.hand[i]).add(pole))
      if (low > 0) pole.addScaledVector(up, low).setLength(long)
    }
    t.copy(J.hand[i]).add(pole)
  })
  return J
}
// And for the other kinds. Whoever sits on a sledge goes with it, and only holds their back upright.
function level(k, o, sits = false) {
  lie(o)
  const on = [k.at, k.along, k.up, ...k.foot, ...k.toe, ...(k.rope ? [k.rope] : []), ...(sits ? [k.hip, ...k.hand, ...k.hold] : [])]
  for (const v of on) v.applyQuaternion(LIES)
  for (const v of [k.dir, k.look, ...(sits ? [] : [k.hip, ...k.hand, ...k.hold])]) v.applyQuaternion(STANDS)
  return k
}
// On foot two skis are held as one, sole to sole: upright beside somebody who waits, and on the shoulder of somebody who walks.
const UPRIGHT = [[-0.4, 0.72, 0.1], [0, 1, 0], [-1, 0, 0], [-0.38, 1.2, 0.12], [0, -1, 0.1]], // prettier-ignore
  SHOULDERED = [[-0.28, 1.57, -0.22], [0.03, -0.14, 1], [0, 1, 0.14], [-0.28, 1.47, 0.33], [0, 0.12, -1]] // prettier-ignore
function skis(o) {
  const { carry = 0 } = o
  const J = onSkis(o)
  if (o.ground) upright(J, o)
  if (!carry) return J
  const
    k = {
      ...{ hip: J.hip, dir: J.dir, turn: J.twist, foot: J.foot, hand: J.hand, toe: J.skiDir.map(copy) },
      look: J.look || turnedTo(J.twist),
      hold: J.tip.map((t, i) => copy(t).sub(J.hand[i])),
      ...{ at: copy(J.skiAt[0]), along: copy(J.skiDir[0]), up: copy(J.skiUp[0]) },
    },
    walks = afoot(o, UPRIGHT, SHOULDERED),
    stands = { hip: copy(walks.hip), dir: copy(walks.dir), foot: walks.foot.map(copy), toe: walks.toe.map(copy) },
    pair = SIDES.map((s) => ({ at: copy(walks.at).addScaledVector(walks.up, -s * 0.012), up: copy(walks.up).multiplyScalar(-s) })),
    along = copy(walks.along),
    much = rises(0.62, 0.96, carry),
    // On skis their elbows are out to the sides, and on foot they are behind them.
    ways = { elbows: walks.elbows.map((w) => mixed(ELBOWS, w, much)), knees: mix(0.4, walks.knees, much), pelvis: mix(J.twist, walks.pelvis, much) },
    body = limbs({ ...stepsOut(k, walks, stands, carry, o.ground), ...ways })
  body.skiAt = J.skiAt.map((v, i) => v.lerp(pair[i].at, much))
  body.skiDir = J.skiDir.map((v) => v.lerp(along, much).normalize())
  body.skiUp = J.skiUp.map((v, i) => {
    v.lerp(pair[i].up, much)
    return v.addScaledVector(body.skiDir[i], -v.dot(body.skiDir[i])).normalize()
  })
  return body
}
// The other kinds have both feet on one thing. Each way of being is a short list of points: where the hips are and which way the back goes from
// there (`dir`), how far the body is turned, the feet and the hands, which way the boots, the head and what the hands hold point, and the
// runner itself. Two ways of being are blended by blending those points, and only then come the knees and the elbows.
const flip = (v) => V(-v.x, v.y, v.z)
const points = (k) => [k.hip, k.dir, k.look, k.at, k.along, k.up, ...k.foot, ...k.toe, ...k.hand, ...k.hold, ...(k.rope ? [k.rope] : [])]
function blend(a, b, t) {
  if (t <= 0) return a
  if (t >= 1) return b
  const to = points(b)
  if (a.sole || b.sole) a.sole = copy(a.sole || a.up).lerp(b.sole || b.up, t).normalize()
  points(a).forEach((v, i) => v.lerp(to[i], t))
  a.turn = mix(a.turn, b.turn, t)
  a.up.addScaledVector(a.along, -a.up.dot(a.along) / a.along.lengthSq())
  for (const v of [a.dir, a.look, a.along, a.up, ...a.toe]) v.normalize()
  return a
}
// Somebody whose right foot is in front does everything the other way round.
function mirrored(k) {
  const swap = ([a, b]) => [flip(b), flip(a)]
  return {
    ...{ hip: flip(k.hip), dir: flip(k.dir), look: flip(k.look), turn: -k.turn, at: flip(k.at), up: flip(k.up) },
    ...{ foot: swap(k.foot), toe: swap(k.toe), hand: swap(k.hand), hold: swap(k.hold) },
    ...(k.sole && { sole: flip(k.sole) }),
    along: flip(k.along).negate(), // the bindings have to point the other way, and both ends of a board are the same
  }
}
// Fills in everything else.
// `elbows` says where each elbow points, as [to its own side, up, forward], `knees` how far the knees point out to the sides, and `pelvis` how far
// the hips are turned, where that is not the way that the chest is.
const ELBOWS = [0.5, -0.8, -0.4]
function limbs({ hip, dir, look, turn, foot, toe, hand, hold, at, along, up, rope, sole, elbows = [ELBOWS, ELBOWS], knees = 0.4, pelvis = turn }) {
  const F = V(Math.sin(turn), 0, Math.cos(turn)),
    side = (w) => V(w * Math.cos(turn), 0, -w * Math.sin(turn)),
    hipSide = () => SIDES.map((s) => copy(hip).add(V(s * 0.1 * Math.cos(pelvis), 0, -s * 0.1 * Math.sin(pelvis))))
  // Nobody's legs are longer than they are, so the hips go to where the feet can be reached.
  for (let k = 0; k < 2; k++)
    hipSide().forEach((h, i) => {
      const d = copy(foot[i]).sub(h),
        over = d.length() - THIGHS * 1.97
      if (over > 0) hip.addScaledVector(d.normalize(), over)
    })
  const hips = hipSide(),
    chest = copy(hip).addScaledVector(dir, BACK),
    shoulder = SIDES.map((s) => copy(chest).add(side(s * WIDE)).addScaledVector(dir, -0.05))
  hand = hand.map((h, i) => h.sub(shoulder[i]).clampLength(0, ARMS * 1.96).add(shoulder[i])) // and nor are their arms
  return {
    ...{ hip, chest, dir, shoulder, look, foot, toe, hand, hipSide: hips, twist: turn },
    ...(sole && { sole }),
    head: copy(chest).addScaledVector(dir, 0.17).add(V(0, 0.05, 0)).addScaledVector(F, 0.03),
    knee: SIDES.map((s, i) => bend(hips[i], foot[i], THIGHS, THIGHS, side(s * knees).add(F).add(V(0, 0.25, 0)))),
    elbow: SIDES.map((s, i) => bend(shoulder[i], hand[i], ARMS, ARMS, side(s * elbows[i][0]).addScaledVector(F, elbows[i][2]).add(V(0, elbows[i][1], 0)))),
    tip: hand.map((h, i) => copy(h).add(hold[i])),
    skiAt: [at, rope ? copy(at).addScaledVector(up, 0.3).addScaledVector(along, 0.6) : at],
    skiDir: [along, rope || along],
    skiUp: [up, rope ? copy(up).addScaledVector(rope, -up.dot(rope)).normalize() : up],
  }
}
// The body tips over as a whole, by `roll`, but what it stands on stays on the snow. This says where a place over the snow is for the body.
const flat = (roll, x, y, z) => V(x * Math.cos(roll) + y * Math.sin(roll), y * Math.cos(roll) - x * Math.sin(roll), z)
const turnedTo = (a, y = 0) => V(Math.sin(a), y, Math.cos(a))

// On a board both feet stand across it, the left one in front, with the chest to the right and the head turned to look along it. In a turn to the
// right they press their toes down with their knees deep and their back straight, and in one to the left they sit back over their heels.
const STANCE = 0.26, // metres from the middle of the board to a foot
  ANKLE = 0.108 // and from the board up to it
// Where the feet are on a board: `along` it, and with the toes to its right.
function strapped(at, along, up) {
  const right = V().crossVectors(along, up)
  return {
    ...{ at, along, up },
    foot: SIDES.map((s) => copy(at).addScaledVector(along, s * STANCE).addScaledVector(up, ANKLE)),
    toe: SIDES.map((s) => copy(right).addScaledVector(along, s > 0 ? 0.3 : -0.1).normalize()),
  }
}
// Flips and spins on a board, as `turnsOver` does them on skis.
function tossed(k, { way = 0, set = 0, tuck = 0, open = 0, whirl = 0 }, much) {
  const spin = clamp(whirl, -1, 1) * much,
    [up, ball, out] = [set, tuck, open].map((v) => v * much),
    turned = Math.abs(spin) * (1 - 0.6 * ball),
    back = way > 0
  if (up + ball + out + turned < 0.001) return k
  const was = k.turn
  k.turn += 0.5 * spin * (1 - 0.4 * ball)
  const F = turnedTo(k.turn),
    tall = (y, f, tilt, along, t) => {
      k.hip.lerp(V(0, y, 0).addScaledVector(F, f), t)
      k.dir.lerp(V(0, Math.cos(tilt), along).addScaledVector(F, Math.sin(tilt)), t).normalize()
    },
    chest = copy(k.hip).addScaledVector(k.dir, BACK),
    // The hands from the chest, turned with it.
    hands = k.hand.map((h) => h.sub(chest).applyAxisAngle(UP, k.turn - was))
  tall(0.84, -0.06, 0.2, 0, 0.7 * turned * (1 - ball))
  tall(0.96, 0, 0.05, back ? -0.24 : 0.28, up)
  tall(0.5, -0.16, 0.72, back ? -0.06 : 0.1, ball)
  tall(0.86, -0.08, 0.3, 0.05, out)
  k.look.lerp(turnedTo(clamp(1.1 * spin, k.turn - 1.3, k.turn + 1.3), back ? 0.45 * (up + ball) - 0.3 * out : -0.6 * ball - 0.2 * out - 0.2 * turned), Math.min(1, up + ball + out + turned)).normalize()
  const at = (x, y, f) => V(x * Math.cos(k.turn), y, -x * Math.sin(k.turn)).addScaledVector(F, f)
  chest.copy(k.hip).addScaledVector(k.dir, BACK)
  SIDES.forEach((s, i) => {
    const leads = s * Math.sign(spin) > 0
    hands[i].lerp(leads ? at(s * 0.4, -0.24, -0.16) : at(s * 0.02, -0.16, 0.34), turned)
    hands[i].lerp(at(s * 0.3, 0.42, 0.18), up)
    hands[i].lerp(at(s * 0.3, -0.36, 0.26), ball)
    hands[i].lerp(at(s * 0.52, -0.08, 0.14), out)
    k.hand[i].copy(hands[i]).add(chest)
  })
  return k
}
function riding({ crouch = 0, lean = 0, roll = 0, skid = 0, air = 0, over = 0, brake = 0, pace = 0, stride = 0 }) {
  const heel = clamp(-lean, 0, 1),
    toe = clamp(lean, 0, 1),
    c = clamp(crouch + 0.22 * brake + 0.12 * toe, 0, 1),
    part = (stride * 2) % 1,
    hop = Math.abs(pace) * Math.sin(part * Math.PI) * 0.12, // on the spot they hop round
    e = clamp(roll + lean * 0.5, -1.05, 1.05),
    along = V(0, air * 0.1, 1).normalize(),
    up = V(-Math.sin(e - roll), Math.cos(e - roll), 0),
    at = flat(roll, 0, 0.012 + 0.115 * Math.abs(Math.sin(e)) + hop, 0),
    // The chest opens towards the way that they go, and the most in a turn over the heels and where the board slides sideways.
    turn = -1.12 + 0.18 * c + 0.4 * heel - 0.12 * toe + clamp(-skid * 0.35, -0.3, 0.35),
    F = turnedTo(turn),
    tilt = mix(0.12, 0.92, c) + heel * 0.3 - toe * 0.28,
    hip = V(-lean * 0.05, mix(0.98, 0.52, c) + hop * 0.7, over * 0.1 + 0.02).addScaledVector(F, mix(-0.03, -0.2, c) - 0.16 * heel + 0.13 * toe),
    dir = V(0, Math.cos(tilt), 0.06).addScaledVector(F, Math.sin(tilt)).normalize(),
    chest = copy(hip).addScaledVector(dir, BACK),
    wide = 1 + 0.35 * air - 0.25 * c,
    // The hand in front shows the way over the nose, and the other one balances behind.
    front = turnedTo(turn + 1.12 - 0.35 * toe).multiplyScalar(0.42 * wide),
    back = turnedTo(turn - 2.0 + 0.3 * heel).multiplyScalar(0.4 * wide)
  front.y = -0.2 + 0.24 * air + 0.1 * heel - 0.05 * toe + hop
  back.y = -0.24 + 0.32 * air + 0.16 * toe - 0.06 * heel + hop
  return {
    ...{ hip, dir, turn, ...strapped(at, along, up) },
    look: turnedTo(clamp(-skid - lean * 0.35, turn - 1.3, turn + 1.3), -0.06 - 0.1 * c),
    hand: [back.add(chest), front.add(chest)],
    hold: [V(-0.3, -1, -0.5), V(0.1, -1, 0.5)],
  }
}
// With the back foot out of its binding they push themselves along like on a scooter.
function scooting({ stride = 0, sprint = 0, air = 0 }) {
  const a = stride * Math.PI * 2,
    much = 1 + 0.35 * sprint,
    swing = Math.cos(a),
    board = strapped(V(0, 0.012, 0), V(0, 0, 1), V(0, 1, 0)),
    dir = V(-0.05, 1, 0.38 + 0.32 * sprint + 0.08 * Math.sin(a)).normalize(),
    hip = V(-0.07, 0.9 - 0.08 * sprint - 0.03 * Math.abs(swing), 0.12 - 0.04 * swing),
    chest = copy(hip).addScaledVector(dir, BACK)
  board.foot[0].set(-0.27, 0.09 + 0.17 * much * Math.max(0, -Math.sin(a)) + air * 0.1, 0.02 + 0.38 * much * swing)
  board.toe[0].set(-0.35, -0.35 * Math.max(0, -swing), 1).normalize()
  return {
    ...{ hip, dir, turn: -0.5, ...board },
    look: V(0, -0.08, 1).normalize(),
    hand: [V(-0.3, -0.27, 0.12 - 0.3 * much * swing).add(chest), V(0.27, -0.24, 0.16 + 0.3 * much * swing).add(chest)],
    hold: [V(-0.2, -1, 0.1), V(0.2, -1, 0.1)],
  }
}
// On a chair the board hangs from the foot in front, a little to the side, and the other foot rests on it.
function onChair() {
  const along = turnedTo(0.5, 0.16).normalize(),
    up = V(0, 1, -0.16).normalize(),
    at = V(-0.02, 0.05, 0.16),
    board = strapped(at, along, up)
  board.foot[0].copy(at).addScaledVector(along, -0.04).addScaledVector(up, ANKLE - 0.02).add(V(-0.05, 0, 0))
  board.toe[0].set(-0.25, 0, 1).normalize()
  board.toe[1].set(-0.75, 0.05, 0.8).normalize()
  return {
    ...{ hip: V(0, 0.5, -0.17), dir: V(0, 1, 0.06).normalize(), turn: 0, ...board },
    look: V(0.05, -0.02, 1).normalize(),
    hand: [V(-0.2, 0.68, 0.17), V(0.2, 0.68, 0.17)],
    hold: [V(0.9, 0, 0.4), V(-0.9, 0, 0.4)],
  }
}
// Somebody on their own feet who has what they ride in their hands. `held` and `borne` say how, for whoever stands and for whoever walks: where
// it is, which way it points, which way its top looks, where the right hand holds it and where that hand points.
function afoot({ pole = 0, stride = 0, ground }, held, borne) {
  const swing = Math.cos(stride * Math.PI * 2),
    // They are lowest while both feet are down, and rise over the leg that they stand on.
    rise = 0.5 - 0.5 * Math.cos(stride * Math.PI * 4),
    over = Math.sin(stride * Math.PI * 2),
    [at, along, up, hand, hold] = held.map((v, i) => V(...v).lerp(V(...borne[i]), pole)),
    legs = SIDES.map((s) => step(stride + (s > 0 ? 0 : 0.5)))
  // On steep ground one foot stands higher than the other, and the hips come down until the lower one can be reached.
  const { ahead = 0, left = 0, long = 1 } = ground || {},
    snow = (x, z) => clamp(z * ahead + x * left, -0.5, 0.5),
    feet = SIDES.map((s, i) => {
      const x = s * mix(0.12, 0.085, pole),
        z = mix(s * 0.03, legs[i].z * long, pole)
      return V(x, 0.085 + legs[i].y * pole + snow(x, z), z)
    }),
    sinks = Math.max(0, 0.085 - Math.min(...feet.map((f) => f.y))) * 0.9 + 0.08 * Math.min(1, Math.abs(ahead)) * pole
  for (const v of [at, hand]) v.y -= sinks
  // What is on the shoulder goes up and down with it.
  for (const v of [at, hand]) v.add(V(0.025 * over * pole, (0.03 * rise - 0.03) * pole, 0))
  const free = held === UPRIGHT ? staff(stride, long, snow, 1.2 - sinks) : swings(stride, sinks),
    rests = V(0.27, 0.9 - sinks, 0.07)
  return {
    hip: V(0.03 * (1 - pole) + 0.03 * over * pole, mix(0.93, 0.875 + 0.035 * rise, pole) - sinks, 0),
    dir: V(-0.02 * (1 - pole) - 0.02 * over * pole, 1, 0.1 + 0.06 * pole + 0.2 * clamp(ahead, -0.4, 1)).normalize(),
    turn: 0.13 * swing * pole, // the shoulders go against the legs
    pelvis: -0.16 * swing * pole, // and the hips with them
    knees: 0.12,
    elbows: [mixed(ELBOWS, [0.3, -1, 0.25], pole), [0.16, -0.55, -1]],
    ...{ at, along: along.normalize(), up: up.normalize(), sole: V(0, 1, 0) },
    foot: feet,
    toe: SIDES.map((s, i) => V(s * 0.16, legs[i].tip * pole + 0.7 * clamp(ahead, -1, 1), 1).normalize()),
    look: V(0.12 * (1 - pole), -0.02 - 0.14 * pole, 1).normalize(),
    hand: [hand, rests.lerp(free.hand, pole)],
    hold: [hold, V(0.1, -1, 0.1).lerp(free.hold, pole)],
  }
}
const mixed = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
// The hand that has the poles walks with them: it stands them in the snow in front, together with the foot on the other side, goes past them while
// they stay where they are, and swings them forward again low over the ground.
function staff(stride, long, snow, most) {
  const t = stride + 0.5 - Math.floor(stride + 0.5),
    x = 0.33,
    [front, back] = [0.36, 0.36 - 0.77 * long],
    [held, gone] = [0.4, 0.02], // where the hand is as they go in, and as they come out
    stands = (z, h) => {
      const y = snow(x, z)
      return [V(x - 0.05, y + Math.sqrt(Math.max(0.5, POLE * POLE - (h - z) ** 2)), h), V(x, y, z)]
    }
  let hand, tip
  if (t < 0.5) [hand, tip] = stands(mix(front, back, t * 2), mix(held, gone, t * 2))
  else {
    const u = rises(0, 1, t * 2 - 1),
      [from, to] = [stands(back, gone), stands(front, held)],
      lifts = Math.sin(Math.PI * u)
    hand = from[0].lerp(to[0], u)
    hand.y += 0.035 * lifts
    tip = from[1].lerp(to[1], u)
    tip.y += 0.13 * lifts
  }
  hand.y = Math.min(hand.y, most) // up a hill they hold it lower
  return { hand, hold: tip.sub(hand).setLength(POLE) }
}
// Without poles it only swings.
function swings(stride, sinks) {
  const swing = -Math.cos(stride * Math.PI * 2)
  return { hand: V(0.27 - 0.03 * Math.max(0, swing), 0.85 + 0.07 * Math.max(0, swing) - sinks, 0.04 + 0.24 * swing), hold: V(0.1, -1, 0.2 + 0.35 * swing) }
}
// One leg of somebody who walks, `t` steps on. For half of the time the foot stands on the snow while they go past over it: first on its heel, and
// at the end on its toes. Then it swings to the front, with the knee bent.
function step(t) {
  const p = t - Math.floor(t),
    LONG = 0.385 // metres in front of the hips and behind them, so that it stays where it is while they go on
  if (p < 0.5) {
    const heel = 1 - rises(0, 0.09, p),
      off = rises(0.36, 0.5, p)
    return { z: mix(LONG, -LONG, p * 2), y: 0.05 * off, tip: 0.32 * heel - 0.55 * off }
  }
  const u = p * 2 - 1
  return { z: mix(-LONG, LONG, rises(0, 1, u)), y: 0.05 * (1 - rises(0, 0.4, u)) + 0.15 * Math.sin(Math.PI * u) ** 1.3, tip: mix(-0.55, 0.32, rises(0.1, 0.9, u)) }
}
// It stays on the snow until their hands are down there, and comes up with them.
const lifted = (carry) => rises(0.4, 1, carry)
// Between riding, `k`, and walking with it, `to`, they go down in their knees and reach for their boots.
function picksUp(k, to, carry, ground) {
  const down = Math.sin(Math.PI * clamp(carry, 0, 1)) ** 2
  k = blend(k, to, lifted(carry))
  if (!down) return k
  k.hip.y -= 0.36 * down
  k.hip.z -= 0.16 * down
  k.dir.lerp(V(0, 0.5, 0.85), down).normalize()
  k.look.lerp(V(0, -0.7, 0.7), down * 0.7).normalize()
  k.hand.forEach((h, i) => h.lerp(V(SIDES[i] * 0.2, 0.36 + hill(ground, SIDES[i] * 0.2, 0.2), 0.2), down * (i ? 1 : 1 - lifted(carry))))
  return k
}
// Skis come off one at a time: they push the binding down with the tip of a pole and step out of it to the side, first with one foot and then with
// the other. With both beside the skis they bend down, put them together, and come up with them. `k` is how they stand on them, `to` how they
// carry them, and `stands` how their legs are then.
function stepsOut(k, to, stands, carry, ground) {
  const out = [rises(0.13, 0.28, carry), rises(0.33, 0.48, carry)],
    press = [rises(0, 0.13, carry) * (1 - rises(0.15, 0.28, carry)), rises(0.19, 0.32, carry) * (1 - rises(0.35, 0.48, carry))],
    down = rises(0.41, 0.64, carry) * (1 - rises(0.67, 0.95, carry)),
    up = rises(0.62, 0.96, carry),
    // They come up to their full height as soon as they begin.
    tall = rises(0, 0.12, carry),
    from = { foot: k.foot.map(copy), toe: k.toe.map(copy) }
  k.hip.lerp(stands.hip, tall * 0.8)
  k.dir.lerp(stands.dir, tall * 0.6).normalize()
  blend(k, to, Math.min(up, 0.9999)) // `blend` would give back the other one when it is all of it
  SIDES.forEach((s, i) => {
    // Beside the ski, and in again once it is gone.
    // The steeper it is across the skis, the closer to them.
    const x = s * mix(0.33, 0.24, Math.min(1, Math.abs(ground?.left || 0))),
      aside = V(x, 0.085 + hill(ground, x, -0.05), -0.05).lerp(stands.foot[i], up),
      t = out[i]
    k.foot[i].copy(from.foot[i]).lerp(aside, t)
    k.foot[i].y += 0.15 * Math.sin(Math.PI * t) + 0.07 * Math.sin(Math.PI * up) * (i ? 1 : 0)
    k.toe[i].copy(from.toe[i]).lerp(stands.toe[i], t).normalize()
    k.hand[i].lerp(V(s * 0.24, 1.03 + hill(ground, s * 0.19, -0.26), -0.15), press[i])
    k.hold[i].lerp(V(-s * 0.05, -0.92, -0.11), press[i])
    k.hip.x += s * 0.05 * press[i] - s * 0.07 * Math.sin(Math.PI * t)
  })
  if (press[0] + press[1] > 0) {
    const most = Math.max(...press)
    k.look.lerp(V(0, -0.75, 0.4), most * 0.6).normalize()
    k.dir.lerp(V((press[1] - press[0]) * 0.12, 1, 0.12), most).normalize()
  }
  if (!down) return k
  k.hip.y -= 0.34 * down
  k.hip.z -= 0.24 * down
  k.dir.lerp(V(0, 0.42, 0.9), down).normalize()
  k.look.lerp(V(0, -0.75, 0.65), down * 0.8).normalize()
  k.hand.forEach((h, i) => h.lerp(V(SIDES[i] * 0.13, 0.2 + hill(ground, SIDES[i] * 0.13, 0.18), 0.18), down * (1 - (i ? 0.6 : 1) * up)))
  return k
}
// On the way to a rest they sit down in the snow behind their board.
function resting() {
  const board = strapped(V(0, 0.13, 0), V(0, 0, 1), V(-0.55, 0.84, 0).normalize())
  return {
    ...{ hip: V(0.62, 0.17, 0), dir: V(-0.1, 1, 0).normalize(), turn: -1.5, ...board },
    look: V(-1, 0.02, 0.45).normalize(),
    hand: [V(0.12, 0.42, -0.3), V(0.1, 0.42, 0.3)],
    hold: [V(-0.6, -0.4, 0.6), V(-0.6, -0.4, -0.6)],
  }
}
// What is held in the air on one runner. The numbers are in tricks.js.
function gripping(k, held, turnBy) {
  const [x, y, z, out, tilt, tip] = held.ride,
    along = V(Math.sin(out) * Math.cos(tilt), Math.sin(tilt), Math.cos(out) * Math.cos(tilt)),
    up = V(-Math.sin(tip || 0), Math.cos(tip || 0), 0),
    at = V(x, y, z)
  up.addScaledVector(along, -up.dot(along)).normalize()
  const left = V().crossVectors(up, along),
    on = (l, u, a) => copy(at).addScaledVector(left, l).addScaledVector(up, u).addScaledVector(along, a),
    hip = held.hip ? V(...held.hip) : k.hip,
    dir = held.back ? V(...held.back).normalize() : k.dir,
    chest = copy(hip).addScaledVector(dir, BACK),
    to = { ...k, hip, dir, at, along, up, turn: held.turn ?? k.turn }
  if (held.feet) {
    to.foot = held.feet.map((f) => (f.on ? on(...f.on) : V(...(Array.isArray(f) ? f : f.at))))
    to.toe = held.feet.map((f) => (f.toe ? V(...f.toe).normalize() : V(0, 0.6, 0.8)))
  } else Object.assign(to, strapped(at, along, up))
  if (k.rope) to.rope = copy(along).negate().addScaledVector(up, -0.04).normalize()
  to.hand = held.hands.map((h) => (h.on ? on(...h.on) : V(...h).add(chest)))
  to.hold = held.hands.map((h, i) => (h.on ? (h.round ? copy(left) : copy(along)) : k.hold[i]))
  if (held.look) to.look = V(...held.look).normalize()
  return turnBy ? turnBy(to) : to
}
// A board stands beside them, and goes under their arm.
const BESIDE = [[-0.4, 0.8, 0.1], [0, 1, 0], [1, 0, 0], [-0.38, 1.2, 0.12], [0, -1, 0.1]], // prettier-ignore
  UNDER_ARM = [[-0.42, 0.98, 0.04], [0, 0.06, 1], [1, 0, 0], [-0.45, 0.86, 0.06], [0, -0.3, 1]] // prettier-ignore
// Spread out on the air: over the nose, with both arms wide and the front of what they ride up.
function wide(k, reach) {
  const along = V(0, 0.42 * reach + k.along.y * (1 - reach), 1).normalize(),
    up = copy(k.up).addScaledVector(along, -k.up.dot(along)).normalize()
  Object.assign(k, strapped(k.at, along, up))
  k.dir.lerp(V(0, 0.9, 0.42), reach).normalize()
  const chest = copy(k.hip).addScaledVector(k.dir, BACK)
  k.hand.forEach((h, i) => h.lerp(V(SIDES[i] * 0.58, 0.12, 0).add(chest), reach))
  return k
}
function boarder(o) {
  const { goofy, sit = 0, pole = 0, grab = 0, grip = 0, lean = 0, roll = 0, skid = 0, pace = 0, carry = 0, rest = 0 } = o,
    held = grab && SHAPES_OF.board[grip],
    // Everything is worked out for the left foot in front. For the other one the mountain is the other way round, and then the body is.
    mine = goofy ? { ...o, lean: -lean, roll: -roll, skid: -skid, pace: -pace, ground: o.ground && { ...o.ground, left: -o.ground.left } } : o
  let k = riding(held ? { ...mine, crouch: mix(o.crouch || 0, held.crouch, grab) } : mine)
  k = blend(k, scooting(mine), pole)
  if (rest) k = blend(k, resting(), rest)
  if (o.reach) k = wide(k, o.reach)
  if (o.turning) k = tossed(k, goofy ? { ...o.turning, whirl: -o.turning.whirl } : o.turning, 1 - grab)
  if (held) k = blend(k, gripping(riding({ ...mine, crouch: held.crouch, lean: 0, roll: 0 }), held), grab)
  if (sit) k = blend(k, onChair(), sit)
  if (mine.ground) k = level(k, mine)
  if (carry) k = picksUp(k, afoot(mine, BESIDE, UNDER_ARM), carry, mine.ground)
  return limbs(goofy ? mirrored(k) : k)
}

// On a sledge they sit with their feet on the runners in front and hold on to the seat beside them. They lean with their back, and the foot on the
// inside of a turn goes down into the snow. To brake they put both heels in, and to go fast they lie back.
function sitting({ crouch = 0, lean = 0, roll = 0, skid = 0, air = 0, brake = 0, spread = 0, pole = 0, stride = 0, over = 0 }) {
  brake = Math.max(brake, Math.abs(spread))
  const a = stride * Math.PI * 2,
    push = pole * Math.cos(a),
    // Whatever else the body does, the sledge lies on the snow, and what they sit on is the sledge.
    e = clamp(lean * 0.16, -0.2, 0.2) - roll,
    up = V(-Math.sin(e), Math.cos(e), 0),
    left = V(Math.cos(e), Math.sin(e), 0),
    at = V(0, 0.004 + 0.19 * Math.abs(Math.sin(lean * 0.16)), 0),
    on = (l, u, z) => copy(at).addScaledVector(left, l).addScaledVector(up, u).add(V(0, 0, z)),
    low = Math.max(0, (crouch - 0.3) / 0.7) * (1 - brake),
    back = mix(mix(0.16, -0.06, crouch / 0.3 > 1 ? 1 : crouch / 0.3), -1.05, low) - 0.42 * brake + 0.2 * over + pole * (0.24 - 0.14 * Math.cos(a)),
    hip = on(-lean * 0.05, 0.455 + 0.03 * air, mix(-0.24, -0.1, low) - 0.06 * brake),
    dir = copy(up).multiplyScalar(Math.cos(back)).addScaledVector(left, -lean * 0.5).add(V(0, 0, Math.sin(back))).normalize(),
    turn = clamp(-skid * 0.3 - lean * 0.25, -0.5, 0.5)
  return {
    ...{ hip, dir, turn, at, up, along: V(0, 0, 1) },
    look: turnedTo(clamp(-skid * 0.6 - lean * 0.3, turn - 1, turn + 1), 0.02).normalize(),
    foot: SIDES.map((s) => {
      const down = Math.max(0, -s * lean - 0.15) * (1 - air),
        out = Math.max(brake, pole, down)
      return on(
        s * mix(mix(0.155, 0.13, low), 0.33, Math.min(1, out * 1.6)),
        mix(mix(0.235, 0.36, low), 0.085 + pole * 0.13 * Math.max(0, -Math.sin(a)), Math.min(1, out * 1.3)),
        mix(0.5, mix(0.52 + 0.05 * brake, 0.22 + 0.3 * push, pole), out) + 0.1 * low,
      )
    }),
    toe: SIDES.map((s) => V(s * 0.2, mix(mix(0.8, 0.45, pole), 0.55, brake), 0.6).normalize()),
    hand: SIDES.map((s) => on(s * 0.195, 0.315, mix(-0.12, -0.32, low) - 0.05 * brake)),
    hold: SIDES.map(() => V(0, 0, 1)),
    rope: V(0, -0.03, -1).addScaledVector(up, 0).normalize(),
  }
}
// To get going they run behind it with their hands on it.
function running({ stride = 0 }) {
  const a = stride * Math.PI * 2
  return {
    ...{ hip: V(0, 0.74 + 0.03 * Math.cos(a * 2), -1.0), dir: V(0, 0.42, 0.9).normalize(), turn: 0 },
    ...{ at: V(0, 0.004, 0), along: V(0, 0, 1), up: V(0, 1, 0), rope: V(0, -0.03, -1).normalize() },
    look: V(0, 0.05, 1).normalize(),
    foot: SIDES.map((s) => V(s * 0.12, 0.09 + 0.24 * Math.max(0, -s * Math.sin(a)), -1.12 + s * 0.42 * Math.cos(a))),
    toe: SIDES.map((s) => V(0, -0.6 * Math.max(0, -s * Math.cos(a)), 1).normalize()),
    hand: SIDES.map((s) => V(s * 0.175, 0.32, -0.47)),
    hold: SIDES.map(() => V(0, 0, 1)),
  }
}
// They walk with the sledge behind them on its rope.
function towing({ pole = 0, stride = 0 }) {
  const a = stride * Math.PI * 2,
    hand = V(-0.2, 0.74, -0.24),
    at = V(-0.06, 0.004, -1.42),
    rope = copy(hand).sub(V(-0.06, 0.304, -0.82)).normalize()
  return {
    ...{ hip: V(0, 0.93 - 0.02 * pole * Math.abs(Math.cos(a)), 0), dir: V(0, 1, 0.08 + 0.12 * pole).normalize(), turn: 0 },
    ...{ at, along: V(0, 0, 1), up: V(0, 1, 0), rope },
    look: V(0, -0.04, 1).normalize(),
    foot: SIDES.map((s) => V(s * 0.11, 0.085 + 0.12 * pole * Math.max(0, -s * Math.sin(a)), s * 0.27 * pole * Math.cos(a) + (1 - pole) * s * 0.03)),
    toe: SIDES.map((s) => V(s * 0.12, -0.4 * pole * Math.max(0, -s * Math.cos(a)), 1).normalize()),
    hand: [hand, V(0.27, 0.95, 0.08 - 0.22 * pole * Math.cos(a))],
    hold: [copy(rope).negate(), V(0.1, -1, 0.1)],
  }
}
// On a chair it lies across their knees.
const lapful = () => ({
  ...{ hip: V(0, 0.5, -0.17), dir: V(0, 1, 0.03).normalize(), turn: 0 },
  ...{ at: V(-0.08, 0.6, 0.23), along: V(1, 0.04, 0.12).normalize(), up: V(-0.04, 1, 0).normalize(), rope: V(-1, -0.06, -0.12).normalize() },
  look: V(0, -0.02, 1).normalize(),
  foot: SIDES.map((s) => V(s * 0.14, 0.12, 0.26)),
  toe: SIDES.map((s) => V(s * 0.1, 0.1, 1).normalize()),
  hand: [V(-0.3, 0.92, 0.1), V(0.28, 0.93, 0.13)],
  hold: [V(1, 0, 0), V(1, 0, 0)],
})
const HELD = [[-0.24, 0.98, 0.04], [0, 0.06, 1], [-1, 0, 0], [-0.45, 0.86, 0.06], [0, -0.3, 1]] // prettier-ignore
const ON_END = [[-0.52, 0.56, 0.1], [0, 1, 0], [1, 0, 0], [-0.38, 1.1, 0.1], [0, -1, 0.1]] // prettier-ignore
function sledger(o) {
  const { sit = 0, pole = 0, sprint = 0, walk = 0, carry = 0, reach = 0, grab = 0, grip = 0 } = o,
    held = grab && SHAPES_OF.sledge[grip]
  let k = sitting(held ? { ...o, crouch: mix(o.crouch || 0, held.crouch, grab) } : o)
  if (sprint) k = blend(k, running(o), sprint)
  if (walk) k = blend(k, towing({ ...o, pole }), walk)
  if (reach) {
    // They lean back and stretch their legs out to both sides, with their hands still on the seat.
    k.dir.lerp(V(0, 1, -0.45), reach).normalize()
    k.foot.forEach((f, i) => f.lerp(V(SIDES[i] * 0.42, 0.52, 0.55), reach))
  }
  if (held) k = blend(k, gripping(sitting({ crouch: held.crouch, air: 1 }), held), grab)
  if (sit) k = blend(k, lapful(), sit)
  if (o.ground) k = level(k, o, true)
  if (carry) {
    // They pull it behind them when they walk, and stand it up beside them when they wait.
    // Over rock it cannot be pulled, so there it goes under an arm.
    const c = Object.assign(afoot(o.ground ? o : { stride: o.stride }, ON_END, o.ground ? HELD : ON_END), { rope: V(0.1, -1, 0).normalize() })
    k = picksUp(k, o.ground ? c : blend(c, towing({ ...o, pole }), pole), carry, o.ground)
  }
  return limbs(k)
}
// Somebody who stands on their own feet and has all day. `stance` says what they do with their hands, `time` is in seconds, `wave` how
// far a hand is up, and `gaze` how far the head is turned.
const HANDS = {
  hips: () => [V(-0.225, 1.0, 0.05), V(0.225, 1.0, 0.05), V(0.8, -0.5, 0.3), V(-0.8, -0.5, 0.3)],
  folded: () => [V(0.13, 1.19, 0.25), V(-0.14, 1.14, 0.27), V(1, 0.1, 0.2), V(-1, 0.15, 0.2)],
  // As you hold your arms when you show somebody how to ski.
  wide: (t) => [V(-0.4, 1.06 + 0.02 * Math.sin(t * 1.1), 0.33), V(0.4, 1.06 + 0.02 * Math.sin(t * 1.1 + 1), 0.33), V(0.3, -0.5, 1), V(-0.3, -0.5, 1)],
  leaning: () => [V(-0.33, 1.17, 0.27), V(-0.2, 1.2, 0.28), V(0.9, -0.4, 0.2), V(-0.9, -0.3, 0.2)],
  // A mug in the right hand, and every few seconds a sip from it.
  drinking: (t) => {
    const sip = Math.min(1, Math.max(0, Math.sin(t * 0.7) * 3 - 1.7))
    return [V(-0.225, 1.0, 0.05), V(0.21, 1.14, 0.3).lerp(V(0.05, 1.47, 0.23), sip), V(0.8, -0.5, 0.3), V(0, 1, 0).lerp(V(0, 0.75, -0.65), sip)]
  },
  // Hands behind the back, for whoever keeps an eye on something all day.
  ushers: () => [V(-0.09, 0.98, -0.2), V(0.09, 0.95, -0.21), V(0.8, -0.4, 0.2), V(-0.8, -0.4, 0.2)],
  // A brush in one hand, which goes over the picture now and then, and the colours in the other.
  painting: (t) => {
    const at = Math.max(0, Math.sin(t * 0.5))
    return [V(-0.27, 1.06, 0.3), V(0.2 + 0.05 * Math.sin(t * 2.1) * at, 1.16 + at * 0.14 + 0.03 * Math.sin(t * 3.3) * at, 0.42 + 0.06 * at), V(0.2, -0.2, 1), V(-0.2, 0.7, 1)]
  },
}
// Somebody who climbs along a rope: `rope` is 1 when it is to their left, -1 for the right and 0 for none. That hand slides along it, and the other one
// has the axe. `pole`, `stride` and `ground` are as for everybody who walks. Short steps, and bent forward, as there is hardly any air.
function climbing({ rope = 0, wave = 0, gaze = 0, time = 0, ...o }) {
  const { pole = 0, stride = 0 } = o,
    k = afoot(o, HELD, HELD),
    swing = Math.cos(stride * Math.PI * 2) * pole,
    breath = 0.012 * Math.sin(time * 2.6)
  k.dir.z += 0.1 * pole
  k.hand = SIDES.map((s) => (-s === rope ? V(s * 0.36, 0.86, 0.34 + 0.05 * swing * s) : V(s * 0.27, 0.95 + breath, 0.12 - 0.2 * swing * s)))
  k.hold = SIDES.map((s) => (-s === rope ? V(-s * 0.2, -0.3, 1) : V(s * 0.1, -1, 0.35)))
  const free = rope < 0 ? 0 : 1,
    s = SIDES[free],
    beat = Math.sin(time * 7)
  k.hand[free].lerp(V(s * (0.36 + 0.09 * beat), 1.7, 0.16), wave)
  k.hold[free].lerp(V(s * 0.4 * beat, 1, 0.1), wave)
  k.look = V(Math.sin(gaze), -0.12 * pole, Math.cos(gaze)).normalize()
  return limbs(k)
}
// Somebody who goes down a wall on a rope, with their face to it. They lean back until their legs stand square on the rock, one hand holds the rope in
// front of them and the other one lets it run at their hip. What they ride is on their back. `rope` has how steep the wall is as `rise`, in metres up for
// each metre ahead, `on`, which is how far they have leant back, `off`, how far they are off the wall in metres, and `to`, the way to the stake.
const harness = (rise) => {
  const l = Math.hypot(1, rise)
  return V(0, 0.16 + 0.68 / l + 0.03, (-0.68 * rise) / l + 0.14)
}
// The same for whoever draws the rope, who wants to know where it is tied to them.
export const tiedAt = (rise) => harness(clamp(rise, 0, 4))
function hangs(o, k, pack) {
  const { rope, stride = 0, pole = 0 } = o,
    rise = clamp(rope.rise, 0, 4),
    l = Math.hypot(1, rise),
    along = V(0, rise / l, 1 / l), // up the wall
    out = V(0, 1 / l, -rise / l), // and away from it
    tied = harness(rise),
    hip = copy(tied).add(V(0, -0.03, -0.14)),
    bent = rises(0, 0.35, rope.off) * (1 - 0.5 * rises(0.35, 0.8, rope.off)),
    dir = V(0, 1, 0).addScaledVector(out, 0.42).normalize(),
    to = V(...rope.to).normalize(),
    foot = SIDES.map((s) => {
      const t = Math.sin((stride + (s > 0 ? 0 : 0.5)) * Math.PI * 2)
      return V(s * 0.17, 0, 0)
        .addScaledVector(along, 0.05 + s * 0.05 + 0.15 * t * pole)
        .addScaledVector(out, 0.085 + 0.07 * Math.max(0, Math.cos((stride + (s > 0 ? 0 : 0.5)) * Math.PI * 2)) * pole)
        .lerp(V(s * 0.15, hip.y - 0.42, hip.z + 0.36), 0.62 * bent)
    }),
    [across, thick] = pack,
    back = copy(hip).addScaledVector(dir, 0.3).add(V(0, 0, -0.27))
  return blend(
    k,
    {
      ...{ hip, dir, turn: 0.16, foot, toe: SIDES.map((s) => copy(along).add(V(s * 0.12, 0, 0)).normalize()), sole: out },
      look: V(0.45, -0.35, 0.8).normalize(), // over their shoulder, to where they are going
      hand: [copy(tied).addScaledVector(to, 0.42).add(V(-0.03, 0, 0)), copy(hip).add(V(0.3, -0.02, -0.02))],
      hold: [V(-0.1, -1, -0.25), V(0.15, -1, -0.2)],
      ...{ at: back, along: copy(dir).add(V(across, 0, 0)).normalize(), up: V(...thick) },
      ...(k.rope && { rope: V(0, -1, 0) }),
    },
    Math.min(rope.on, 0.9999),
  )
}
// How each of them lies on a back: how far to the side its tip leans, and which way its top looks.
const PACKS = { ski: [0.22, [-1, 0, 0]], board: [0.16, [0, 0, -1]], sledge: [0, [0, 0, -1]] }
function roped(o, kind) {
  // Whoever has their right foot in front carries their board on the other side.
  const other = kind === 'board' && o.goofy,
    left = other ? -1 : 1,
    mine = { pole: o.pole, stride: o.stride, ground: o.ground && { ...o.ground, left: left * (o.ground.left || 0) } },
    rope = { ...o.rope, to: [left * o.rope.to[0], o.rope.to[1], o.rope.to[2]] },
    [held, borne] = kind === 'ski' ? [UPRIGHT, SHOULDERED] : kind === 'board' ? [BESIDE, UNDER_ARM] : [ON_END, HELD],
    k = afoot(mine, held, borne)
  if (kind === 'sledge') k.rope = V(0.1, -1, 0).normalize()
  const how = hangs({ ...o, rope }, k, PACKS[kind]),
    J = limbs(other ? mirrored(how) : how)
  if (kind !== 'ski') return J
  // Two skis, with their undersides together.
  const [at, up, along] = [copy(J.skiAt[0]), copy(J.skiUp[0]), copy(J.skiDir[0])]
  return Object.assign(J, {
    skiAt: SIDES.map((s) => copy(at).addScaledVector(up, -s * 0.012)),
    skiUp: SIDES.map((s) => copy(up).multiplyScalar(-s)),
    skiDir: SIDES.map(() => copy(along)),
  })
}
function standing({ stance = 'hips', time = 0, wave = 0, gaze = 0, nod = 0, ...o }) {
  if (stance === 'climbing') return climbing({ time, wave, gaze, ...o })
  const sway = Math.sin(time * 0.43) * 0.022,
    breath = Math.sin(time * 1.5) * 0.006,
    bow = stance === 'leaning' ? 0.16 : stance === 'wide' ? 0.12 : 0.03,
    [left, right, holdLeft, holdRight] = HANDS[stance](time),
    swing = Math.sin(time * 8.5)
  if (stance === 'ushers') {
    // One arm shows people the way to their seat, again and again, and the other hand is held out low for them to come.
    const at = (time * 0.85) % 1,
      on = rises(0.05, 0.5, at) - rises(0.6, 1, at)
    for (const [h, a, b] of [[left, V(-0.2, 1.12, 0.46), V(-0.62, 1.2, 0.16)], [holdLeft, V(0.25, 0.3, 1), V(-1, 0.12, 0.35)]]) h.lerp(a.lerp(b, on), rises(0, 1, wave)) // prettier-ignore
    right.lerp(V(0.3, 1.02, 0.3), wave)
    holdRight.lerp(V(-0.3, -0.1, 1), wave)
  } else {
    right.lerp(V(0.36 + 0.09 * swing, 1.73, 0.16), wave)
    holdRight.lerp(V(0.4 * swing, 1, 0.1), wave)
  }
  for (const h of [left, right]) h.add(V(sway, breath, 0))
  return limbs({
    ...{ hip: V(sway, stance === 'wide' ? 0.88 : 0.945, 0), dir: V(-sway * 0.7, 1, bow).normalize(), turn: 0 },
    ...{ at: V(0, 0, 0), along: V(0, 0, 1), up: V(0, 1, 0) },
    foot: SIDES.map((s) => V(s * (stance === 'wide' ? 0.19 : 0.13), 0.085, s * 0.025)),
    toe: SIDES.map((s) => V(s * 0.26, 0, 1).normalize()),
    look: V(Math.sin(gaze), -0.04 - nod, Math.cos(gaze)).normalize(),
    ...{ hand: [left, right], hold: [holdLeft, holdRight] },
  })
}
// For each kind: its pose, whether there are poles, and the tracks that it leaves, as [from the middle, half its width].
export const RIDERS = {
  ski: {
    joints: skis,
    poles: true,
    tracks: [
      [-0.17, 0.05],
      [0.17, 0.05],
    ],
  },
  board: { joints: boarder, poles: false, tracks: [[0, 0.125]] },
  foot: { joints: standing, poles: false, tracks: [] },
  sledge: {
    joints: sledger,
    poles: false,
    tracks: [
      [-0.19, 0.02],
      [0.19, 0.02],
    ],
  },
}
// Snowballs. One hand goes down beside the boots and drags through the snow, holds the ball up where everybody can see it, or throws it
// over the shoulder, while the body goes along with it. It is the right hand, and on a board the one at the toes.
const rises = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  low = (t) => rises(0, 0.3, t) * (1 - rises(0.62, 0.95, t))
// They go down in their knees for it. Whoever is on a sledge is low enough, and would lie down.
const bent = (o, kind) => (o.arm.how === 'scoop' && kind !== 'sledge' ? { ...o, crouch: mix(o.crouch || 0, 0.92, low(o.arm.t)) } : o)
// From the chest to the hand, `x` to its own side, at times from 0 to 1.
const THROW = [
  [0, 0.4, 0.06, 0.14],
  [0.2, 0.36, 0.3, -0.4],
  [0.36, 0.16, 0.38, 0.5],
  [0.58, -0.16, -0.26, 0.5],
  [1, 0, -0.35, 0.35],
]
function armed(J, { how, t }, i) {
  const s = SIDES[i],
    upper = [J.chest, J.head, ...J.shoulder, ...J.elbow, ...J.hand, ...J.tip],
    down = how === 'scoop' ? low(t) : 0,
    // How far the body goes over to that side, and how far it turns: back with the arm, and then after it.
    side = down * 0.62,
    on = how === 'throw' ? 1 - rises(0.62, 1, t) : 1,
    round = how === 'throw' ? s * (0.55 * rises(0, 0.18, t) - 1.15 * rises(0.2, 0.38, t)) * on : 0,
    over = how === 'throw' ? (0.4 * rises(0.2, 0.4, t) - 0.12 * rises(0, 0.18, t)) * on : 0
  for (const p of upper) {
    p.sub(J.hip).applyAxisAngle(UP, round)
    p.applyAxisAngle(ALONG, -s * side).applyAxisAngle(LEFT, over)
    p.add(J.hip)
  }
  J.twist = (J.twist || 0) + round
  const { chest } = J,
    shoulder = J.shoulder[i],
    held = V(s * 0.4, 0.06, 0.14).add(chest),
    to = V(),
    pole = V(s * 0.2, -0.45, -0.95)
  let much = 1
  if (how === 'scoop') {
    // From in front of the boot to behind it, and then up.
    to.set(s * 0.52, 0.04 + 0.03 * Math.sin(t * 30), mix(0.4, -0.3, rises(0.12, 0.65, t))).lerp(held, rises(0.62, 0.95, t))
    pole.lerp(V(s * 0.3, 0.12, -1), down)
    much = rises(0, 0.25, t)
  } else if (how === 'throw') {
    const k = Math.max(1, THROW.findIndex((p) => p[0] >= t)),
      [a, b] = [THROW[k - 1], THROW[k]],
      f = rises(a[0], b[0], t)
    to.set(s * mix(a[1], b[1], f), mix(a[2], b[2], f), mix(a[3], b[3], f)).add(chest)
    pole.set(s * 0.35, mix(-0.4, 0.5, rises(0, 0.36, t)), -0.8)
    much = on
  } else to.copy(held)
  const hand = J.hand[i].lerp(to, much)
  hand.sub(shoulder).clampLength(0.08, ARMS * 1.96).add(shoulder)
  J.elbow[i].copy(bend(shoulder, hand, ARMS, ARMS, V(s * 0.7, -0.7, -0.35)))
  const was = V().copy(J.tip[i]).sub(J.hand[i])
  J.tip[i].copy(hand).add(was.setLength(1).lerp(pole.normalize(), much).setLength(1.1))
  J.ball = V().copy(hand).sub(J.elbow[i]).setLength(0.13).add(hand)
  return J
}

// Where every joint is. With `into`, which is any object that is kept, the points are the same ones as the last time, so the answer
// only lasts until the next call.
export function joints(o, kind = 'ski', into = null) {
  heap = into && (into.heap ??= [])
  used = 0
  try {
    const J = posed(o, kind)
    if (o.glance) glances(J, o.glance, kind)
    return J
  } finally {
    heap = null
  }
}
// Only the head goes round, as far as a neck lets it. The rest of the body stays as it is.
const NECK = 1.6
function glances(J, much, kind) {
  const ahead = J.look ? Math.atan2(J.look.x, J.look.z) : J.twist,
    side = kind === 'board' ? Math.sign(J.twist) : -Math.sign(much)
  J.look = turnedTo(mix(ahead, J.twist + side * NECK, Math.min(1, Math.abs(much))), -0.05).normalize()
}
function posed(o, kind) {
  if (o.rope?.on > 0 && kind !== 'foot') return roped(o, kind)
  if (o.arm) return armed(RIDERS[kind].joints(bent(o, kind)), o.arm, kind === 'board' && o.goofy ? 1 : 0)
  if (kind !== 'ski' || !(o.sit > 0 && o.sit < 1)) return RIDERS[kind].joints(o)
  // Somebody who gets up from a chair on skis is between the two.
  const a = skis({ ...o, sit: 0 }),
    b = skis(o)
  for (const k in a)
    if (a[k].isVector3) a[k].lerp(b[k], o.sit)
    else if (Array.isArray(a[k])) a[k].forEach((v, i) => v.lerp(b[k][i], o.sit))
  for (const v of [a.dir, ...a.skiDir, ...a.skiUp]) v.normalize()
  return a
}
export { KINDS }
// Somebody who falls over onto the snow and gets up again: `d` goes from 0, on their feet, to 1, where they lie on their side, and on to
// 2, where they stand once more. `side` is 1 for a fall to the left and -1 for the right.
export function tumbled(d, side = 1, kind = 'ski') {
  const up = d > 1 ? d - 1 : 0,
    s = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
    // The hip goes down first and the shoulders after it. On the way up they gather their legs under them before they stand.
    [low, flat] = up ? [1 - s(0.15, 0.75, up), 1 - s(0, 0.55, up)] : [s(0, 0.7, d), s(0.2, 1, d)],
    J = joints({ crouch: up ? mix(0.95, 0.1, s(0.5, 1, up)) : mix(0.3, 0.8, s(0, 0.4, d)) }, kind),
    own = J.twist,
    hip = copy(J.hip).lerp(V(side * 0.4, 0.17, -0.16), low),
    chest = copy(J.chest).lerp(V(side * 0.86, 0.22, -0.34), flat),
    dir = chest.sub(hip).normalize(),
    one = kind !== 'ski',
    tilt = V(side * 0.75, 0.66, 0),
    // Where the skis come to lie: a board or a sledge in one place, and two skis beside each other with the upper one higher.
    lie = (i) => (one ? V(-side * 0.2, 0.08, 0) : V(-side * 0.24 + SIDES[i] * 0.11, SIDES[i] === side ? 0.08 : 0.15, SIDES[i] * 0.12)),
    skiAt = J.skiAt.map((v, i) => copy(v).lerp(lie(i), low)),
    skiUp = J.skiUp.map((v) => copy(v).lerp(tilt, low * 0.9).normalize()),
    skiDir = J.skiDir.map((v, i) => {
      const w = copy(v).add(V(one ? 0 : SIDES[i] * 0.16 * low, 0, 0))
      return w.addScaledVector(skiUp[i], -w.dot(skiUp[i])).normalize()
    }),
    foot = J.foot.map((f, i) => {
      const q = new THREE.Quaternion().setFromUnitVectors(J.skiUp[i], skiUp[i])
      return copy(f).sub(J.skiAt[i]).applyQuaternion(q).add(skiAt[i])
    }),
    // The arm on that side reaches out for the snow, and the other one lies across.
    hand = J.hand.map((h, i) => copy(h).lerp(SIDES[i] === side ? V(side * 1.24, 0.07, 0.02) : V(side * 0.92, 0.1, 0.12), flat))
  const hold = J.tip.map((h, i) => copy(h).sub(J.hand[i]).normalize().lerp(V(-side * 0.25, -0.03, -1), flat).setLength(1.1)),
    body = limbs({ hip, dir, turn: own, look: J.look, foot, toe: J.toe, hand, hold, at: skiAt[0], along: skiDir[0], up: skiUp[0] })
  if (kind === 'sledge') {
    skiAt[1] = copy(skiAt[0]).addScaledVector(skiUp[0], 0.3).addScaledVector(skiDir[0], 0.6)
    skiDir[1] = copy(skiDir[0]).negate()
  }
  Object.assign(body, { skiAt, skiDir, skiUp })
  body.head.y = Math.max(body.head.y, 0.17)
  return body
}

/* ---------- the parts of the body ---------- */
export const HEADED = 0.9 // how large the head is next to the one in body.js, which is a little too large for the rest
export const newBones = () => Array.from({ length: BONES }, () => new THREE.Matrix4())
const [X, Y, Z, A, B, FRONT, SPINE] = Array.from({ length: 7 }, () => new THREE.Vector3()),
  Q = new THREE.Quaternion(),
  SMALL = new THREE.Vector3(1, 1, 1).multiplyScalar(HEADED)
// Puts the matrix of each part into `bones`, for a set of joints.
export function place(J, bones) {
  const set = (part, side, at, y, z) => {
    Y.copy(y).normalize()
    X.crossVectors(Y, z)
    if (X.lengthSq() < 1e-6) X.crossVectors(Y, A.set(0.1, 1, 0.3))
    X.normalize()
    bones[bone(part, side)].makeBasis(X, Y, Z.crossVectors(X, Y)).setPosition(at)
  }
  // Turns a part no further than it has to from the way that another one lies, so that a sleeve is bent and never wrung.
  const follow = (part, side, at, to, from, sign) => {
    from.extractBasis(X, Y, Z)
    if (sign < 0) {
      X.negate()
      Y.negate()
    }
    Q.setFromUnitVectors(Y, A.copy(to).sub(at).normalize())
    bones[bone(part, side)].makeBasis(X.applyQuaternion(Q), Y.applyQuaternion(Q), Z.applyQuaternion(Q)).setPosition(at)
  }
  const twist = J.twist || 0
  if (J.face) FRONT.copy(J.face)
  else FRONT.set(Math.sin(twist), 0, Math.cos(twist))
  SPINE.copy(J.chest).sub(J.hip).normalize()
  set(TORSO, 0, J.hip, SPINE, FRONT)
  // A neck does not let anybody look straight up or down.
  if (J.look) set(HEAD, 0, J.head, B.copy(J.look).multiplyScalar(-clamp(J.look.y, -0.75, 0.75) - 0.05).add(UP), J.look)
  else if (J.face) set(HEAD, 0, J.head, SPINE, FRONT)
  else set(HEAD, 0, J.head, B.copy(FRONT).multiplyScalar(0.1).add(UP), FRONT)
  bones[HEAD].scale(SMALL)
  B.copy(J.knee[0]).add(J.knee[1]).multiplyScalar(-0.5).add(J.hip).normalize()
  set(HIPS, 0, J.hip, B.add(SPINE), FRONT)
  for (const i of [0, 1]) {
    const [hip, knee, foot, shoulder, elbow, hand] = [J.hipSide[i], J.knee[i], J.foot[i], J.shoulder[i], J.elbow[i], J.hand[i]]
    // A knee points the way that it bends.
    const ahead = B.copy(knee).multiplyScalar(2).sub(hip).sub(foot).addScaledVector(FRONT, 0.1)
    set(THIGH, i, hip, SPINE.copy(knee).sub(hip), ahead)
    set(SHIN, i, knee, SPINE.copy(foot).sub(knee), ahead)
    // The boots stay on the feet when the skis come off.
    if (J.face) set(BOOT, i, foot, SPINE.negate(), ahead)
    follow(UPPER, i, shoulder, elbow, bones[TORSO], -1)
    follow(FORE, i, elbow, hand, bones[bone(UPPER, i)], 1)
    set(HAND, i, hand, SPINE.copy(J.tip[i]).sub(hand), B.copy(hand).sub(elbow))
    set(RUNNER, i, J.skiAt[i], SPINE.crossVectors(J.skiDir[i], B.crossVectors(J.skiUp[i], J.skiDir[i])), J.skiDir[i])
    if (J.toe) set(BOOT, i, foot, J.sole || J.skiUp[i], J.toe[i])
    else if (!J.face) bones[bone(BOOT, i)].copy(bones[bone(RUNNER, i)]).setPosition(foot)
  }
  return bones
}
