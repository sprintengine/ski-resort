import * as THREE from 'three'
import { area, exploring, named, start as chosen } from './areas.js'
import { lookOf } from './signage.js'
import { drawOn, LIFT, open } from './world.js'
import * as paint from './paint.js'
import { fresco } from './fresco.js'
import { wear as wearing } from './wear.js'
import { worn as wornBy } from './worn.js'
import { film as filmFor, needed } from './film.js'
import { steady as tripodFor } from './steady.js'
import { choice, EASED, guess, heavy, judge, LOOK, PARTS, picksOf, QUALITY, sharpness } from './quality.js'
import * as headroom from './headroom.js'
import * as clock from './clock.js'
import { breaks } from './break.js'
import { freeze, gives, hourOf, settleTo, SNOW, snowAt, thaw, wordFor, WORDS } from './conditions.js'
import {
  calm,
  cliffAhead,
  deepAt,
  equip,
  newSkier,
  press as pressFor,
  rocky,
  stony,
  slant,
  SOON,
  step,
  sunk,
  wadeAt,
  leads,
  tapped,
  tumbled as drops,
  TURNS,
  topple,
  light,
  way,
} from './ski.js'
import { descend, LONG, overEdge, tie } from './abseil.js'
import { ropework } from './ropework.js'
import { tiedAt } from './riders.js'
import { back as skisOn, byRock, gait, mayPutOn, mayTakeOff, onFoot as walks, putOn, slopes, takeOff, walk } from './foot.js'
import { shape } from './body.js'
import { dyes, KINDS, load as lastLook, save as keepLook, nearest as likest, pack as packed, PALETTE, PRESETS, STRANGERS as LOOKS, stranger, unpack } from './loadout.js'
import { joints, newBones, place as placed, tumbled } from './riders.js'
import { arrivals } from './arrivals.js'
import { departures } from './departures.js'
import { among, at as whereabouts, attend, patience, populate, restsIn, spread, swerve } from './crowd.js'
import { LEAST as PAUSE } from './homing.js'
import { clashes } from './clash.js'
import { atMost } from './contact.js'
import { dolls, strays } from './dolls.js'
import { PUSH, snowballs } from './snowballs.js'
import { LASTS, leave as imprint, lift as offSnow, mark, MINE, newPushes, newTrail, noPushes, pushes, strides } from './tracks.js'
import { leansOver, facing, ragdoll, skier, stand, towardsView } from './skier.js'
import { gather, hold as holds, moves, whipped } from './tricks.js'
import { newPlants, plant } from './plants.js'
import * as score from './score.js'
import { plan, village } from './village.js'
import { between, connect } from './net.js'
import { AIR, BALL, BLAST, ELSEWHERE, FALLEN, FOOT, HIT, kindBits, kindOf, LEFT, OPEN, OPENBALL, pageOf, PHOTO, PLOUGH, QUEUE, RIDING, RIGHT, ROCKETS, ROPE, shapeBits, shapeOf, TRICK, TUCK, withPage } from './flags.js'
import { enter as herdsOf, HERDS, wildlife } from './wildlife.js'
import { banked, clatter, click, found as chime, hear, ignite, level, scream, silent, startSound, thud, tread, whoosh } from './sound.js'
import { glass, placeIn } from './glass.js'
import { drawn as sketch, glyph } from './glyphs.js'
import { input, offers } from './input.js'
import { lean, newPush, pushTo, row, sideOf, stays, steer, thumbs, tip as caption } from './touch.js'
import { inUse, pad, whirls } from './pads.js'
import { sign, signed } from './buttons.js'
import { finished, PRIMER, wanted } from './lessons.js'
import './options.js'
import { throng } from './throng.js'
import { settings } from './settings.js'
import * as keys from './keys.js'
import { thrower, thrown } from './thrown.js'
import { hidden, NEON, newBlaze, rocketry } from './rocketry.js'
import { big } from './bank.js'
import { ACTIONS, ASTRAY, BREAK, BUTTONS, CLASH, DESKTOP, DISCOVERY, fill, HELICOPTER, HINTS, MAP, MENU, PHOTO as CAMERA, PLACES, RECORDS, ROCKETS as ROCKET_TEXT, TOPPED } from './text.js'
import { mouse } from './mouse.js'
import { menu } from './menu.js'
import { counter, pacer, dotsFor } from './pace.js'
import { chase, clear, climbs, comes, drag, holdStill, KEPT, letsGo, lookUp, newRig, SEATS, SIDES } from './camera.js'
import { cross, forget, newCuts } from './cuts.js'
import { summits } from './drone.js'
import { look as through, view } from './views.js'
import * as lens from './photo.js'
import { follow, newCourse } from './along.js'
import * as queue from './queue.js'
import { bracing, passes, seatAt } from './boarding.js'
import { facing as facingTo, lifties, POST } from './liftie.js'
import * as stream from './stream.js'
import * as riding from './rides.js'
import { nightshift } from './nightshift.js'
import { frame as frameAt } from './ropeway.js'
import * as W from './ways.js'
import * as deeds from './deeds.js'
import { tale } from './tale.js'
import { use } from './use.js'
import { COURSES, enter as coursesOf, EVENTS, TRAPS } from './courses.js'
import { clockOf } from './course.js'
import { gates } from './gates.js'
import { parkland } from './parkland.js'
import { nth, racing } from './race.js'
import { either, stampede } from './stampede.js'
import { RIVALS } from './rivals.js'
import { crier, feats } from './feats.js'
import { ledger, value } from './ledger.js'
import { categories, onCourse } from './book.js'
import { goalsOf, isClean, stars } from './goals.js'
import { goesOn } from './goeson.js'
import * as records from './records.js'
import { load, save } from './progress.js'
import { hypot } from './sums.js'
import { nearest, places, runsFrom } from './places.js'
import { after, tripCard } from './journey.js'
import { newJournal } from './journal.js'
import { errands as openErrands } from './errands.js'
import { explorer } from './explorer.js'
import { free } from './mode.js'
import { bars } from './bars.js'
import { chatter, pubsOf } from './pubs.js'
import * as night from './night.js'
import { floodlights } from './floodlights.js'
import { helicopter } from './heli.js'
import { alight, called, steep } from './land.js'
import { nearestSlope, struggle } from './rescue.js'
import { marker, markers } from './marker.js'
import { BESIDE, wants } from './flight.js'
import { local } from './local.js'
import { lay as apronsOf } from './apron.js'
import { enter as findsOf } from './finds.js'
import { enter as endsOf } from './ends.js'
import { enter as tinyOf } from './tiny.js'
import { enter as hiddenOf } from './hidden.js'
import { enter as landmarksOf } from './landmarks.js'
import { enter as pagesFor } from './challenges.js'
import { loaded } from './loading.js'
import { stone } from './stone.js'

const { U } = paint
const $ = (s) => document.querySelector(s)
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v))
const ease = (rate, dt) => 1 - Math.exp(-rate * dt)
// Lets the page draw and listen between two pieces of work, once they have taken long enough to be noticed.
loaded(0.12) // all of its files have come
// What only this mountain needs. It has been on its way since somebody looked at the model, and goes on coming beside the ground.
const brought = local(area().id).then(({ course, drops, extra, finds, rockets }) => {
  coursesOf(area().id, course)
  for (const f of [herdsOf, hiddenOf, landmarksOf, pagesFor]) f(area().id, extra)
  findsOf(area().id, finds)
  if (!TEST) endsOf(area().id)
  if (!TEST) tinyOf(area().id)
  return { drops, finds, rockets }
})
brought.catch(() => {}) // whoever waits for it hears of it
const rest = () => new Promise((r) => setTimeout(r))
// A browser holds a timer back for 4 ms, which added up to a second of doing nothing. A message to ourselves comes back at once, and lets
// the page draw and listen as well. A timer is still used now and then, so that other timers are not kept waiting.
const post = new MessageChannel(),
  turns = []
post.port1.onmessage = () => turns.shift()()
let rested = performance.now(),
  timed = rested
const breathe = async () => {
  const now = performance.now()
  if (now - rested < 6) return
  if (now - timed > 60) {
    await rest()
    timed = performance.now()
  } else
    await new Promise((r) => {
      turns.push(r)
      post.port2.postMessage(0)
    })
  rested = performance.now()
}

// A worker makes the first mountain. The village is built on it here, and what stands in the way goes back to the worker.
async function atHome() {
  const worker = new Worker(new URL('./maker.js', import.meta.url), { type: 'module' }),
    next = () =>
      new Promise((yes, no) => {
        worker.onmessage = (e) => yes(e.data)
        worker.onerror = (e) => no(new Error(e.message || 'the worker did not start'))
      }),
    world = open((await next()).ground),
    built = plan(world),
    beams = night.litParts(world.runs),
    masts = night.masts(beams, world.runs, night.roomAtHome(world))
  worker.postMessage(world.solids)
  const { lines, pictures, trodden, B, drawn } = await next()
  worker.terminate()
  paint.setup(Object.assign(world, { B }), pictures)
  world.stone = stone(world, pictures.drifts, false)
  paint.setTracks(trodden)
  world.B = world.T = null // only the painter needs them, and it lets go of them as well
  drawOn(drawn)
  return { world, built, lines, beams, masts }
}
// The test slope has a worker of its own, which goes on making it anew. `bed` is what testbed.js has made, and nothing on every mountain.
let bed = null
async function onTestSlope() {
  bed = await (await import('./testbed.js')).testbed()
  const { world, pictures } = bed
  paint.setup(world, pictures)
  world.stone = stone(world, pictures.drifts, false)
  paint.setTracks(bed.trodden)
  world.B = world.T = null
  drawOn(bed.drawn)
  return { world, built: null, lines: [], beams: [], masts: [] }
}
async function elsewhere() {
  const place = await stream.fetchPlace(),
    world = stream.open(place),
    planned = riding.plan({ ...place.about, stops: area().stops, edge: world.edge }, world.height) // from the coarse map, which is all that there is yet
  W.forget(place.about.runs)
  riding.stand(planned, world)
  const beams = night.litParts(world.runs),
    masts = night.masts(beams, world.runs, night.room({ ...place, pubs: pubsOf(area().id) }, planned.stands, beams))
  planned.stands.clear.push(...night.felled(masts))
  apronsOf(planned.stands, (await brought).finds)
  place.worker.postMessage({ stands: planned.stands })
  paint.setup(world, place.pictures)
  world.stone = stone(world, place.pictures.drifts, true)
  drawOn(place.drawn)
  return { world, built: null, lines: [], planned, homes: place.village, beams, masts }
}
// A phone or a tablet does not say how strong it is, so it finds out while it is being played on.
const remembered = { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }, // it may not even let itself be touched
  hand = matchMedia('(pointer: coarse)').matches,
  known = hand ? headroom.load(remembered, Date.now()) : null
// Smooth edges cannot be turned off later, so whoever could not keep up the last time begins without them.
const gl = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: !(known?.held < headroom.PLAINEST), powerPreference: 'high-performance' })
// Nothing here asks three.js to change a colour. If it could, it would make every shader once for the screen and once more for the picture that
// steady.js mixes, and that second time would come while somebody skis.
gl.outputColorSpace = THREE.LinearSRGBColorSpace
const scene = new THREE.Scene(),
  WIDE = !!area().data, // a place whose ground is fetched as you come near it
  TEST = !!area().test, // or the test slope, where there is nobody and nothing besides the snow
  cam = new THREE.PerspectiveCamera(62, 1, 0.3, area().seen ? 38000 : WIDE ? 26000 : 7000)
scene.matrixAutoUpdate = false // or everything in it would be placed again for every picture, whether it had moved or not
const { world, built, lines, planned, homes, beams, masts } = await (WIDE ? elsewhere() : TEST ? onTestSlope() : atHome()),
  { drops: DROPS } = await brought
loaded(0.4)
await breathe()
await breathe()
const snow = paint.terrain(scene, world),
  flat = fresco(gl, scene, WIDE, area().fine && { at: area().fine, bring: world.refine })
await breathe()
const forest = paint.forest(scene, world.trees || [], WIDE ? 12000 : undefined)
if (WIDE) world.attach(paint.tiles(gl, forest.plant, forest.fell))
// Where no run begins at the top of a lift, a signpost and flags show a way down.
const led = homes && world.about?.marked && (await import('./marked.js'))
if (led) {
  homes.signs.push(...led.signs(world.about.marked, HINTS.wayDown))
  scene.add((await import('./waymarks.js')).flagged(world.about.marked.flatMap(led.flags)))
}
// The houses, the poles and the signposts of a place that is made from a map.
const around = homes && (await (await import('./hamlet.js')).hamlet(scene, world, homes, breathe, lookOf(area().id)))
// The wall, the towers and whatever else people come to see here. Without the line of a wall it is only not drawn.
const drystone = area().walls && (await fetch(`${area().data}walls.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)),
  sights = await (await import('./monuments.js')).monuments(scene, world, area(), drystone, breathe),
  // The path up Everest or K2 with everybody on it, and the snow that hangs over its ridge.
  ascent = area().wild ? await (await import('./climbers.js')).climbers(scene, world, area().id, breathe) : null,
  waymarks = ascent && (await import('./waymarks.js')).waymarks(scene, world, ascent.line),
  overhang = world.about?.cornices && (await import('./cornice.js')).cornices(scene, world, world.about.cornices),
  icefall = world.about?.seracs && (await import('./seracs.js')).seracs(scene, world, world.about.seracs),
  topped = deeds.topper(area().id)
loaded(0.55)
// The ropes and the signs in front of the cliffs. Without them it is only less safe. The short cut at home is meant to be open, so
// there is only a sign where it begins.
const EDGE = [73.5, -128, 0]
const strings = ropework(scene, world) // and those that people go down on
let ropes = null
Promise.all([
  import('./ropes.js'),
  WIDE ? fetch(`${area().data}cliffs.json`).then((r) => (r.ok ? r.json() : {})) : TEST ? {} : { signs: [EDGE] },
])
  .then(([{ hang }, found]) => {
    ropes = hang(scene, found, () => {
      tread(1)
      if (performance.now() < roped) return
      roped = performance.now() + 20e3
      tell(HINTS.cliffRope)
    })
  })
  .catch((e) => console.warn('There are no ropes at the cliffs:', e.message))
let roped = 0, // until when nobody needs to hear that again
  ahead = 0, // until when a cliff ahead is spoken of
  looked = 0 // and when it was last looked for
// Beyond the runs nothing is roped off, so a cliff that you are heading for is said a few seconds before.
function lookAhead(now) {
  const free = WIDE && !doll && !ride && !wait && !rides?.on && !map && me.piste < 0.3 && me.v.lengthSq() > 36
  if (free && now - looked > 250) {
    looked = now
    if (cliffAhead(world, me.p, me.v)) ahead = now + 900
  }
  if (!free || walks(me)) ahead = 0
}
// How rich the picture is. The graphics card decides, unless the address names a quality or somebody chooses one.
const card = () => {
  const c = gl.getContext(),
    e = c.getExtension('WEBGL_debug_renderer_info')
  return c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)
}
const wish = new URLSearchParams(location.search)
let tripod = null, // what keeps the picture from glittering, see steady.js
  film = null, // and what a camera does to it, see film.js
  shownAt = 0 // when the last picture was drawn
let tried = {} // what the sandbox changes about the quality
const DENSE = 1.8 // how many times as many dots there are to a point on a device in the hand
let quality, sharp, old, mine, others // the last two are your own tracks and those of everybody else
let room = hand ? headroom.begin(known) : null, // which step of the ladder it is on
  climbing = false // whether that ladder counts, and nobody has chosen a quality
const page = { wide: 0, high: 0 } // how big the picture is, in points. The size of the window would also change while somebody zooms.
const size = () => {
  page.wide = $('#c').clientWidth || innerWidth
  page.high = $('#c').clientHeight || innerHeight
  gl.setPixelRatio(dotsFor(settings.get('graphics.scale'), sharp.at, devicePixelRatio, page.wide, page.high, quality.dots ?? (hand ? headroom.DOTS : undefined)))
  gl.setSize(page.wide, page.high, false)
  U.res.value.set(page.wide, page.high)
  cam.aspect = page.wide / page.high
  paint.CLOTHES.cloth.value = quality.folds && sharp.at >= Math.min(0.8, sharp.most) ? 1 : 0 // a machine that is too slow for sharp pictures has no folds in its clothes
}
// What the player has chosen part by part.
const own = Object.keys(PARTS).map((part) => `graphics.own.${part}`),
  picks = () => Object.fromEntries(Object.keys(PARTS).map((part) => [part, settings.get(`graphics.own.${part}`)]))
let tierNow = '' // the name of the quality that is drawn
// Changes it at any time, also while somebody is skiing. quality.js lists the names, and any other one is chosen here.
export function enrich(name, strokes) {
  climbing = hand && (!name || name === 'auto')
  const step = headroom.LADDER[room?.at],
    { cast, deep, ice } = quality || {}
  tierNow = climbing ? step.tier : name && name !== 'auto' ? name : guess(card(), hand)
  quality = choice(tierNow, strokes, settings.get('graphics.light'), picks())
  // Its dots are so small that it has to have more of them to be sharp, and that nobody can see how thick the paint is.
  if (hand) Object.assign(quality, { fine: false, relief: 0, sharp: quality.sharp * DENSE, least: quality.least * DENSE })
  Object.assign(quality, tried)
  paint.rich(quality)
  if (cast !== quality.cast || deep !== quality.deep || ice !== quality.ice) flat?.again()
  if (!quality.steady) tripod?.drop()
  film?.drop(quality)
  others?.limit(quality.tracks)
  mine?.limit(quality.tracks)
  old?.size(quality.worn)
  sharp = climbing
    ? sharpness(Math.min(devicePixelRatio, step.sharp), step.sharp)
    : sharpness(Math.min(devicePixelRatio * (quality.over ?? 1), quality.sharp), quality.least, quality.over && Math.min(devicePixelRatio, 2), quality.over && 0.8)
  size()
}
// What the address names counts until something is chosen in the menu.
const wished = () => [wish.get('quality') || settings.get('graphics.quality'), wish.get('strokes') || settings.get('graphics.strokes')]
enrich(...wished())
// Takes the picture to another step of the ladder.
function climb(next) {
  const { at } = room
  room = next
  if (climbing && room.at !== at) enrich(...wished())
}
let thrownOut = known?.at // when the browser last threw the page out, which is remembered for a while
const note = (running) => room && headroom.save(remembered, room, running, thrownOut)
// How many seconds one picture takes, all of it. A card draws when it likes, and only has to be done once somebody reads a dot.
const dot = new Uint8Array(4),
  finish = () => {
    const c = gl.getContext()
    c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, dot)
  }
function costs() {
  finish()
  const from = performance.now()
  draw()
  finish()
  return (performance.now() - from) / 1000
}
addEventListener('resize', size)
settings.on('graphics.scale', size, false)

/* ---------- people ---------- */
// The shapes of a body take a moment to make.
for (const kind of KINDS)
  for (const level of [0, 1, 2, 3]) {
    shape(kind, level)
    await breathe()
  }
// A place without a lift has one with no chairs, which nobody can get on.
const lift = built
  ? await village(scene, world, built, breathe)
  : { chairs: [], update() {}, count: () => 0, chairFor: () => 0, gate() {} }
let worn = lastLook(), // what you wear and what you ride
  hero = skier(worn)
scene.add(hero)
// The other skiers follow the shared clock, so that friends see the same people in the same places.
// A few are out at eight, the hill is busiest after lunch, and they drift home before the lift shuts. Nobody is out where there are no runs.
const CROWD = TEST || !world.runs.length ? 0 : WIDE ? 2400 : 800, // friends would not see the same people if this were not the same for all
  people = Array.from({ length: LOOKS }, (_, i) => stranger(i)), // the ways of being dressed that there are among them
  GHOST = LOOKS, // and two more, for the pale skier who shows your best run and for whoever follows you down
  GUEST = LOOKS + 1,
  RACER = LOOKS + 2, // and one for each of those who race from the top to the bottom, see rivals.js. Max has two
  ways = lines.filter((l) => l.path),
  // Where people queue, for everybody who skis past.
  goals = (planned ? planned.lifts.filter((l) => l.loop) : built ? [{ lanes: queue.LANES }] : []).map(({ lanes }) => ({ lanes })),
  queues = goals.map(({ lanes }) => queue.filled(lanes))
const crowd = await populate(CROWD, {
  ...{ runs: world.runs, ways, lines: queues, queues: goals, breathe },
  height: world.coarse || world.height, // the same on every machine, whatever ground has come
  clear: world.clear,
})
// Each is dressed like somebody who rides the same, so that they are still the same person in a queue and on a chair.
for (const [i, o] of crowd.entries()) {
  const goofy = o.side < 0,
    like = people.flatMap((q, n) => (q.kind === o.kind && (q.kind !== 1 || !!q.goofy === goofy) ? [n] : []))
  Object.assign(o, { outfit: like.length ? like[i % like.length] : i % LOOKS, goofy, p: {}, n: [0, 1, 0], trail: newTrail() })
}
// Everybody but you and your friends is drawn in one go, near or far. These are the poses that any of them can take, the same ones for each
// kind of rider: 33 leans from one side to the other, the same while they brake, a fall to each side with getting up again, and
// what they do when they are not on their way down. Whoever is close by has a row of their own after those.
const LEANS = 33,
  FALL = 25,
  BRAKES = LEANS,
  FALLS = LEANS * 2,
  STILL = FALLS + FALL * 2,
  // On a chair, behind a bar, waiting on foot, with their things beside them in a cabin, walking with them, and at rest beside a run.
  STILLS = { sit: { sit: 1 }, stand: { crouch: 0.07 }, walk: { crouch: 0.07, walk: 1 }, carry: { crouch: 0.05, carry: 1 }, haul: { carry: 1, pole: 1, stride: 0.05 }, rest: { crouch: 0.07, rest: 1 } },
  ROW = Object.fromEntries(Object.keys(STILLS).map((how, i) => [how, STILL + i])),
  SITS = STILL + Object.keys(STILLS).length, // from their feet onto a chair
  SITTING = 7,
  BLOCK = SITS + SITTING,
  // Beginners on skis are in a snowplough, those on a board slide down across the hill, and on a sledge both heels are in the snow.
  BRAKING = [{ spread: 0.8 }, { skid: 1.1, brake: 0.6 }, { brake: 1 }],
  // A block for each kind, and one more for those who have their right foot in front on a board.
  blocks = [...KINDS.map((name, kind) => ({ name, kind, goofy: false })), { name: 'board', kind: 1, goofy: true }],
  blockOf = (kind, goofy) => BLOCK * (kind === 1 && goofy ? 3 : kind),
  FIRST = BLOCK * blocks.length,
  LIVE = Math.max(...Object.values(QUALITY).map((q) => q.live)),
  pack = paint.riders(
    scene,
    KINDS.map((kind) => [0, 1, 2, 3].map((level) => shape(kind, level))),
    { max: CROWD + 700, poses: FIRST + LIVE, looks: RACER + RIVALS.length + 1 },
  ),
  frameOf = newBones(),
  kept = {},
  pose = (row, o, kind = 0) => pack.pose(row, placed(joints(o, KINDS[kind], kept), frameOf)),
  // `lean` is from -1 to 1, and the skis stay on the snow while the body tips over.
  leaning = (lean) => ({ lean: -lean * 0.8, roll: -lean * 0.4 })
blocks.forEach(({ name, kind, goofy }, k) => {
  const row = k * BLOCK
  for (let i = 0; i < LEANS; i++) {
    const lean = (i / (LEANS - 1)) * 2 - 1,
      over = { goofy, ...leaning(lean) },
      { skid = 0, ...brakes } = BRAKING[kind]
    pose(row + i, { crouch: 0.28 + 0.3 * Math.abs(lean), ...over }, kind)
    pose(row + BRAKES + i, { crouch: 0.16, ...brakes, skid: goofy ? -skid : skid, ...over }, kind)
  }
  for (const [k, side] of [-1, 1].entries())
    for (let i = 0; i < FALL; i++) pack.pose(row + FALLS + k * FALL + i, placed(tumbled((i / (FALL - 1)) * 2, side, name), frameOf))
  for (let i = 0; i < SITTING; i++) pose(row + SITS + i, { goofy, crouch: 0.07, walk: 1, sit: i / (SITTING - 1) }, kind)
  for (const how in STILLS) pose(row + ROW[how], { goofy, ...STILLS[how] }, kind)
})
for (let i = 0; i < LOOKS; i++) pack.look(i, dyes(people[i]), people[i].bag)
pack.look(GHOST, dyes(stranger(0)).map(() => 'bfe4ff'))
pack.look(GUEST, dyes({ colours: [26, 8, 16, 3, 1, 2, 20, 22], skin: 0 }), false)
const HOURS = night.hoursOf('home') // when the lift of the first mountain runs
// The people in the queue, from the seat backwards, in each lane from the left.
const PEOPLE = new Map(),
  WHO = new Map() // those of them who have skied down to it from further up, see queue.js
let lanes = queue.LANES.map(() => []),
  chairs = 0 // how many have gone
// Whoever looks after the lift, and which chair was the last one that somebody went to.
let goes = 0
const staff =
  built &&
  lifties(scene, world, [
    (([u, v]) => {
      const at = [LIFT.x + u, LIFT.z0 - v]
      return { x: at[0], z: at[1], yaw: facingTo(at, queue.LANES[0].pts[1]), calls: () => Math.abs(chairs - goes) < 0.15 }
    })(POST.chair),
  ])
const keyOf = (c, i) => `${c.p.came} ${c.p.chair} ${i}`
function moveQueue(now, dt) {
  chairs = now
  const seen = new Set(),
    gates = queue.LANES.map(() => false)
  if (!built) return
  lanes = queue.LANES.map(({ side }) => queue.people(now, side, held, HOURS, WHO))
  lanes.forEach((all, i) => {
    const l = queue.LANES[i],
      here = wait?.lane === l && wait.mode !== 'off',
      line = queue.file(l, here && wait.mode !== 'quit' ? { s: wait.s, first: wait.behind.first } : null)
    for (const c of all) {
      if (c.ticket <= now) continue
      const want = queue.whereIs(l, c, now)
      if (want > l.far.at(-1)) continue // they are still on the slope, see arrivals.js
      const key = keyOf(c, i),
        o = PEOPLE.get(key) || { outfit: c.p.outfit, s: want, stride: 0, how: 'walk' }
      PEOPLE.set(key, o)
      seen.add(key)
      // Whoever lies in the snow keeps their place, and lets the chairs go that would come too soon for them.
      if (queue.misses(o, c.ticket - now)) queue.lets(held, c.ticket, l.side)
      const s = line.least(c, o.fall ? o.s : Math.max(o.s + (want - o.s) * ease(5, dt), o.s - queue.HURRY * dt)),
        gone = Math.abs(s - o.s)
      o.s = s
      o.push = clamp((gone / Math.max(dt, 0.001)) * 1.5, 0, 1)
      if (o.push > 0.2 && s < l.far[2]) goes = now
      o.stride += gone / 1.6
      line.stands(s)
      const at = queue.spot(l, s),
        aside = queue.strolls(l, c.p, s) + (here && wait.mode === 'quit' ? queue.yields(l, s - wait.s) : 0)
      at.x -= Math.cos(at.yaw) * aside
      at.z += Math.sin(at.yaw) * aside
      if (strays(o, at)) Object.assign(o, { push: 0.8, stride: o.stride + dt })
      Object.assign(o, { x: at.x, z: at.z, y: world.height(at.x, at.z), n: world.normal(at.x, at.z), yaw: at.yaw })
      o.d = Math.hypot(o.x - cam.position.x, o.z - cam.position.z)
      // Whoever is next gets ready to sit down.
      o.sit = s < 0.3 ? bracing((c.ticket - now) / queue.PACE) : 0
      if (passes(l, s, o.push > 0.1)) gates[i] = true
    }
  })
  if (/lane|quit/.test(wait?.mode) && passes(wait.lane, wait.s, Math.abs(wait.v) > 0.3))
    gates[wait.lane.i] = true
  lift.gate(gates, cam.position, dt)
  if (wait?.mode === 'lane' && wait.s < wait.lane.far[2] + 1 && Math.abs(wait.v) > 0.3) goes = now
  staff.step(cam.position, me.p, dt)
  for (const k of PEOPLE.keys()) if (!seen.has(k)) PEOPLE.delete(k)
}
// The lane that a seat belongs to.
const atSeat = (seat) => queue.LANES.reduce((a, b) => (Math.abs(b.seat - seat) < Math.abs(a.seat - seat) ? b : a))
// Where somebody is on a chair, and how far they sit. `late` is where they stood when it came, if that was not quite their place.
function onSeat(c, seat, late) {
  const [x, z] = atSeat(seat).pts[0],
    { sit, at } = seatAt(seat, c.up ? c.since : 1e9, c.since < 2 ? world.height(x, z) - c.o.position.y : -3.2, late)
  return {
    sit,
    p: V(...at)
      .applyEuler(c.o.rotation)
      .add(c.o.position),
  }
}
// Whoever got on each chair is sitting on it, unless a player has that seat.
function fillChairs(taken) {
  const got = lanes.map((all) => new Map(all.map((c) => [c.ticket, c.p.outfit])))
  for (const c of lift.chairs) {
    // The empty chair that comes round behind you is left out while it would fill the picture.
    c.o.visible = !(
      wait?.mode === 'off' &&
      c.gone < 12 &&
      Math.hypot(c.o.position.x - cam.position.x, c.o.position.z - cam.position.z) < W.NEAR
    )
    if (!c.up) continue
    for (const [i, { seat }] of queue.LANES.entries()) {
      const outfit = got[i].get(c.ticket)
      if (outfit === undefined || taken.has(`${lift.chairFor(c.ticket)} ${i}`)) continue
      const { p, sit } = onSeat(c, seat),
        n = V(0, 1, 0).applyEuler(c.o.rotation)
      show({ x: p.x, y: p.y, z: p.z, yaw: c.o.rotation.y + Math.PI, n: [n.x, n.y, n.z], outfit, how: 'sit', sit })
    }
  }
}
// Draws one of them. `lean` is there for somebody who skis, and `how` for anybody else.
const shown_ = { roll: 0, look: 0, row: 0, next: 0, blend: 0, there: 1 },
  close = [], // those who would like a pose of their own in this picture
  // Whoever has one keeps it for a little longer, and somebody who tumbles needs it most.
  rank = (o) => o.d - (o.own ? 6 : 0) - (o.doll ? 1e3 : 0),
  nearer = (a, b) => rank(a) - rank(b)
const UPRIGHT = [0, 1, 0],
  tumbling = dolls(world, KINDS) // and those who have just been knocked over
let live = 0 // how many have had one
function show(o) {
  const what = pack.sees(o.x, o.y, o.z)
  if (!what) return
  o.d = hypot(o.x - cam.position.x, o.y + 1 - cam.position.y, o.z - cam.position.z)
  if (what === 2 && o.d < 80 && (o.doll || !o.how || (o.how === 'walk' && o.push > 0.01) || (o.how === 'haul' && (o.push > 0.01 || o.carry < 1)))) close.push(o)
  else paintOne(o, (o.own = false))
}
// A place in a strip of poses, from 0 to 1, lies between two of its rows.
function strip(s, row, many, at) {
  at = clamp(at, 0, 1) * (many - 1)
  const i = Math.min(many - 2, at | 0)
  s.row = row + i
  s.next = s.row + 1
  s.blend = at - i
}
function paintOne(o, own) {
  const { d, how } = o,
    { kind, goofy } = 'kind' in o ? o : people[o.outfit], // those who only wait or ride have what goes with their clothes
    block = blockOf(kind, goofy),
    rocks = o.shaken > 0 ? 0.3 * o.shaken * Math.sin(o.shaken * 14) : 0,
    s = Object.assign(shown_, { x: o.x, y: o.y, z: o.z, yaw: o.yaw, n: o.n, look: o.outfit, kind, roll: 0, next: 0, blend: 0 })
  s.there = (o.there ?? 1) * clamp((d - 1.6) / 1.4, 0, 1) * clamp((1450 - d) / 200, 0, 1) // a helmet right at the eye would fill the picture
  if (o.doll && own) {
    Object.assign(s, { yaw: 0, n: UPRIGHT, row: FIRST + live++ })
    pack.pose(s.row, placed(tumbling.pose(o), frameOf))
    return pack.put(s)
  }
  if (o.p?.down) return strip(s, block + FALLS + (o.side > 0 ? FALL : 0), FALL, o.p.down / 2), pack.put(s)
  if (how) {
    // Whoever has it in their hands stands with it as in a cabin when they wait, and is on it again when they have put it on.
    const { carry = 1, push } = o,
      hauls = how === 'haul'
    s.row = block + ROW[!hauls ? how : carry < 0.5 ? 'stand' : push > 0.3 ? how : 'carry']
    // Between their feet and a chair.
    if ((how === 'sit' || how === 'walk') && o.sit > 0 && o.sit < 1 && !own) strip(s, block + SITS, SITTING, o.sit)
    s.roll = rocks
    if (own) pose((s.row = FIRST + live++), { goofy, sit: how === 'walk' && o.sit < 1 ? o.sit : 0, crouch: 0.08, pole: push, stride: o.stride, ...(hauls ? { carry } : { walk: 1 }) }, kind)
  } else {
    const { p } = o
    s.roll = -p.pull * 0.4 + rocks
    if (own) {
      const face = turned(o.x, o.z, o.yaw, p.speed) * clamp((80 - d) / 25, 0, 1) * (1 - p.still), // the others all face straight on
        rest = clamp(p.still * 2 - 1, 0, 1)
      pose((s.row = FIRST + live++), { goofy, crouch: p.crouch, spread: p.plough, brake: p.brake || p.slip * 0.6, skid: face, rest, pole: p.push || 0, stride: p.stride || 0, pace: (p.pace || 0) * 0.8, ...leaning(p.pull) }, kind)
    } else if (p.still > 0.7) s.row = block + ROW.rest
    else strip(s, block + (p.plough || p.slip || p.brake > 0.5 ? BRAKES : 0), LEANS, p.pull * 0.5 + 0.5)
  }
  pack.put(s)
}
// Whether somebody at a place would be noticed: 1 for yes, 0 when they are out of the picture or behind a hill, and -1 when they are
// so far away that nobody sees them come or go.
function noticed(x, z) {
  const y = world.height(x, z),
    e = cam.position,
    d = hypot(x - e.x, z - e.z)
  if (!pack.sees(x, y, z)) return 0
  if (d > 550) return -1
  for (let k = 1; k < 14; k++) {
    const t = k / 14
    if (world.height(mix(e.x, x, t), mix(e.z, z, t)) > mix(e.y, y + 2, t) + 0.3) return 0
  }
  return 1
}
const sight = { x: 1e9, y: 0, z: 0, sec: 0 }, // where the picture was seen from last, and when
  within = (x, z) => (x - cam.position.x) ** 2 + (z - cam.position.z) ** 2 < 1450 ** 2,
  // They come out and go home between two laps, and never in the middle of a run.
  outAt = (o, began) => {
    const hour = clock.hourAt(Math.max(0, began))
    return hour >= o.comes && hour < o.goes
  },
  waiting = patience(),
  tired = (x, z) => waiting.tired(Math.hypot(x - cam.position.x, z - cam.position.z)),
  tally = { sec: 0, n: 0 }, // of the pieces of track that were made lately
  sees = { seen: noticed, near: within, anew: true, dt: 0, tired },
  nearby = [], // those of the crowd who are within 60 m, for whoever wants to run into them
  beside = [] // and everybody else on the snow there: on the way to a lift or from it, and in a queue
// Whoever comes down to a lift asks for a place in its queue some time before, and goes there once they have come to rest. From then on arrivals.js has
// them, and then the queue, the lift and departures.js. Their next lap begins when nobody sees it.
const ASKS = 70, // seconds before they are there
  LIFTS = 900, // metres from the lift, where somebody could see it
  soon = { lap: 0, left: 0 }
function homewards(o, sec) {
  const lift = inflow?.list[o.way.to],
    next = 0.4 + (0.2 * o.outfit) / LOOKS
  o.asks = sec + next
  if (!lift || hypot(lift.x - cam.position.x, lift.z - cam.position.z) > LIFTS) return
  restsIn(o, sec, soon)
  let { lap, left } = soon
  // They are still down there from the last one, because somebody looks.
  if (o.out && o.on < lap) [lap, left] = [o.on, -1]
  if (left > ASKS || o.went === lap || (!o.out && !outAt(o, sec + left - o.done))) return
  if (o.slot && o.slotted !== lap) o.slot = null
  o.slot ??= inflow.claim(o.way.to, Math.max(0, left) + PAUSE + o.way.trek, o.outfit)
  o.slotted = lap
  if (left > 0) o.asks = sec + Math.min(next, left + 0.02)
  if (!o.slot || left > 0) return
  if (!o.out) whereabouts(o, sec, o.p)
  if (o.p.down || o.p.still < 1) return
  inflow.sets(Object.assign(o, { there: o.out ? o.there : 0 }), o.slot)
  Object.assign(o, { went: lap, on: null, out: false, there: 0, slot: null, aside: 0, trail: newTrail() })
}
// Nobody turns faster than this, in radians a second, however slowly they go.
const SWINGS = 4.5
const turnsTo = (o, yaw, dt) => {
  const d = Math.atan2(Math.sin(yaw - o.yaw), Math.cos(yaw - o.yaw))
  return o.yaw === undefined || !dt || Math.abs(d) < SWINGS * dt || !o.here ? yaw : o.yaw + Math.sign(d) * SWINGS * dt
}
function moveCrowd(sec, taken) {
  pack.begin(cam)
  live = 0
  fillChairs(taken)
  for (const o of PEOPLE.values()) show(o)
  for (const o of rides?.folk || []) show(o)
  const eye = cam.position,
    guest = errands.guest(),
    // Whoever stands in a queue is seen by everybody, and the others only by those who ski well.
    inLine = /glide|lane|quit/.test((wait || (rides?.on?.lift?.loop && rides.on))?.mode),
    players = inLine ? [] : [me.p],
    line = [...PEOPLE.values(), ...(rides?.waiting || [])].filter((o) => Math.hypot(o.x - eye.x, o.z - eye.z) < 90)
  beside.length = 0
  for (const o of line) {
    if (o.shaken > 0) o.shaken -= sees.dt / 0.9
    if (Math.hypot(o.x - eye.x, o.z - eye.z) < 60) beside.push(o)
  }
  if (inLine) line.push(me.p)
  for (const f of friends.values()) if (f.p) (f.flags & QUEUE ? line : players).push(f.p)
  if (guest) players.push(guest)
  // Whoever has just been carried elsewhere, or has joined another clock, has a picture that is all new.
  sees.anew = Math.hypot(eye.x - sight.x, eye.y - sight.y, eye.z - sight.z) > 60 || Math.abs(sec - sight.sec) > 2
  sees.dt = clamp(sec - sight.sec, 0, 0.1)
  waiting.next(sees.dt)
  Object.assign(sight, { x: eye.x, y: eye.y, z: eye.z, sec })
  nearby.length = 0
  if ((tally.sec += sees.dt) > 1) {
    const { total } = others,
      lasts = (quality.tracks * tally.sec) / Math.max(1, total() - tally.n)
    reach = clamp(reach * clamp(lasts / LEAST, 0.8, 1.1), 45, 130)
    Object.assign(tally, { sec: 0, n: total() })
  }
  let histories = 3 // the tracks of those who have just come near are worked out for so many of them in one picture
  for (const o of present) {
    if (o.way.to !== undefined && (!(sec < o.asks) || o.asks > sec + 2)) homewards(o, sec)
    // Nobody has to know where somebody is all the time who is out of the picture and a long way off. They are looked for again after
    // `o.rests`, each at a moment of their own, or as soon as they could be about to come into it.
    if (sec < o.rests && !sees.anew && !(o.out && pack.sees(o.x, o.y, o.z, 6))) continue
    // And nobody sees a few centimetres at 300 m, so whoever is that far away is only moved in every other picture.
    if (o.d > 300 && o.out && !sees.anew && (frames + o.i) % 2) {
      show(o)
      continue
    }
    const { p } = o
    o.there = attend(o, sec, outAt, p, sees)
    // The run is closed while a race comes down it.
    if (o.there > 0 && race.closed(p.x, p.z)) o.there = Math.max(0, Math.min(o.there, 1 - (o.shut = (o.shut || 0) + sees.dt * 1.4)))
    else if (o.shut) o.shut = 0
    o.out = o.there > 0
    if (!o.out) {
      o.rests = sec + 0.3 + (0.3 * o.outfit) / LOOKS
      o.here = false
      if (o.trail.last) o.trail = newTrail()
      continue
    }
    const d = hypot(p.x - eye.x, p.z - eye.z)
    o.rests = d > 200 ? sec + 0.1 + (0.1 * o.outfit) / LOOKS : 0
    if (o.shaken > 0) o.shaken -= sees.dt / 0.9
    if (d < 60) {
      swerve(o, p, players, sees.dt, line)
      nearby.push(o)
    } else if (Math.abs(o.aside) > 0.01) swerve(o, p, players, sees.dt, line) // they had made way for a friend
    else o.aside = 0
    if (d < reach) {
      if (o.trail.last) follows(o, p, snowTime, d < 25, d)
      else if (histories-- > 0) backdate(o, sec, d)
    } else if (d > reach + 30 && o.trail.last) o.trail = newTrail()
    o.x = p.x
    o.z = p.z
    // Whoever is close by sinks into the snow as you do.
    o.y = world.height(p.x, p.z) - (d < 60 ? sunk(deepAt(world, p.x, p.z), p.speed) * clamp((60 - d) / 15, 0, 1) : 0)
    o.n = world.normal(p.x, p.z)
    o.yaw = turnsTo(o, p.yaw, sees.dt)
    o.here = true
    show(o)
  }
  for (const o of race.racers()) {
    const { p } = o,
      d = (o.d = hypot(p.x - eye.x, p.z - eye.z))
    if (o.shaken > 0) o.shaken -= sees.dt / 0.9
    if (d < 60) {
      nearby.push(o)
    }
    if (d < reach) follows(o, p, snowTime, d < 25, d)
    else if (o.trail.last) o.trail = newTrail()
    show(Object.assign(o, { x: p.x, z: p.z, y: world.height(p.x, p.z) + p.lift, n: world.normal(p.x, p.z), yaw: p.yaw, here: true }))
  }
  for (const o of race.watchers()) show(Object.assign(o, { y: world.height(o.x, o.z), n: UPRIGHT }))
  // Those who are on their way to a queue, or have come up with a lift. They take no part in a collision, but they make way, and a snowball
  // finds them as it does the others.
  // Racers go round each other by themselves, see field.js.
  const all = nearby.filter((o) => !o.who)
  const passes = (o) => {
    const { p } = o,
      d = hypot(p.x - eye.x, p.z - eye.z)
    if (race.closed(p.x, p.z)) return
    if (d < 60) {
      swerve(o, p, players, sees.dt, line)
      all.push(o)
      beside.push(o)
    } else if (Math.abs(o.aside) > 0.01) swerve(o, p, players, sees.dt, line) // or they would jump back
    if (o.shaken > 0) o.shaken -= sees.dt / 0.9
    ;({ kind: o.kind, goofy: o.goofy } = people[o.outfit])
    if (d < reach && !o.how) follows(o, p, snowTime, d < 25, d)
    else if (o.trail.last) o.trail = newTrail()
    show(Object.assign(o, { x: p.x, z: p.z, y: world.height(p.x, p.z), n: world.normal(p.x, p.z), yaw: turnsTo(o, p.yaw, sees.dt), here: true }))
  }
  inflow?.step(eye, sees, passes)
  outflow?.step(sec, eye, sees, passes)
  machines?.step(sec, eye, players, sees, [mine, others, myThrown, theirs])
  spread(all, sees.dt)
  tumbling.step(sees.dt)
  // Your best run goes along with you, as somebody who is only half there.
  const shade = race.ghost()
  if (shade) {
    const d = Math.hypot(shade.x - me.p.x, shade.z - me.p.z)
    const n = world.normal(shade.x, shade.z),
      p = { pull: shade.lean, crouch: 0.28 + 0.3 * Math.abs(shade.lean), plough: 0, slip: 0, brake: 0, still: 0, down: 0, speed: 8 }
    show(Object.assign(shade, { n, p, kind: Math.max(0, KINDS.indexOf(shade.kind)), outfit: GHOST, there: 0.5 * clamp((d - 3) / 2, 0, 1) }))
  }
  if (guest) {
    if (guest.shaken > 0) guest.shaken -= sees.dt / 0.9
    show(Object.assign(guest, { outfit: GUEST }))
    if (guest.p.speed > 0.5) follows(guest, Object.assign(guest.p, { x: guest.x, z: guest.z, yaw: guest.yaw, skid: 0 }), snowTime, true, guest.d || 0)
    else guest.trail = newTrail()
  }
  // Those who are nearest move in their own way, and the others take the poses that anybody can.
  close.sort(nearer)
  close.forEach((o, i) => paintOne(o, (o.own = i < quality.live)))
  close.length = 0
  pack.end()
}
// What everybody else leaves in the snow. It fades once they are gone, and stays longer in powder.
const PIECE = 1.1, // metres of track between two spots, for people close by
  LEAST = 14 // seconds that tracks ought to stay before new ones need their place
let snowTime = 0, // seconds that this game has been moving, by which tracks fade
  reach = 130 // metres within which people leave any. On a busy run there would soon be too many of them.
others = paint.tracks(scene, Math.max(...Object.values(QUALITY).map((q) => q.tracks)), 21.5)
others.limit(quality.tracks)
// Where the snow lands that their skis throw, and yours. See thrown.js.
const theirs = thrown(scene, quality.tracks * 4, 21.7),
  myThrown = thrown(scene, quality.tracks * 4, 22.5)
// And what the whole day has left there, see worn.js. Of the tracks that somebody really leaves, all of yours stay, and some of the others'.
const paths = wornBy({ runs: world.runs, clear: world.clear, height: world.coarse || world.height })
old = wearing(gl, paths)
old.size(quality.worn)
const SOME = 6 // one person in so many
function imprinted(trail, last, own) {
  if (last && trail.last && trail.last !== last && hypot(trail.last[0] - last[0], trail.last[1] - last[1]) < 5) old.keep(last, trail.last, own)
}
function follows(o, p, when, live, d) {
  const { last } = o.trail,
    piece = PIECE * clamp(d / 30, 1, 2.4)
  if (last && !live && hypot(p.x - last[0], p.z - last[1]) < piece) return
  const way = p.yaw - p.skid
  o.trail.crowd = true
  track(o.trail, KINDS[o.kind], p.x, p.z, Math.sin(way), Math.cos(way), p.down ? 1.3 : p.skid, p.plough || p.brake, p.pull, when, live, piece)
}
// Cars have packed the snow of a road harder than any machine packs a run.
const givesAt = (x, z) => gives(world.snow) * (1 - 0.5 * (world.road?.(x, z) || 0))
function track(trail, kind, x, z, dx, dz, slide, plough, edge, when, live, piece = PIECE) {
  const deep = deepAt(world, x, z)
  const { last } = trail
  imprint(trail, mark(kind, x, z, dx, dz, { slide, plough, edge, deep, firm: givesAt(x, z) }), piece, others.put, when, mix(LASTS.piste, LASTS.powder, deep), live)
  const d = hypot(x - cam.position.x, z - cam.position.z)
  if (d < 100) {
    const { hard = 0, soft = 0 } = world.snow || {}
    trail.throws ??= thrower()
    if (!last) trail.throws.heading = null
    theirs.skis(trail.throws, when, { x, z, turned: Math.abs(Math.sin(slide)), both: plough > 0.4, snow: { deep, ice: 0.7 * hard, slush: 0.4 * soft }, share: clamp(1.4 - d / 70, 0, 1), crowd: trail.crowd })
  }
  if ((trail.luck ??= Math.floor(Math.random() * SOME)) === 0) imprinted(trail, last)
}
// Whoever has just come near has been skiing all along, so their last tracks are there already.
const before = {}
function backdate(o, sec, d) {
  const step = clamp(1.2 / Math.max(1, o.p.speed), 0.1, 0.4)
  for (let t = 14; t >= 0; t -= step) if (whereabouts(o, sec - t, before) && before.lap === o.p.lap) follows(o, before, snowTime - t, false, d)
}

/* ---------- you ---------- */
const start = chosen() // where the day begins
let resume = placeIn(location.search) // where somebody was before the page had to be loaded again
if (resume) {
  const [west, east, north, south] = world.edge
  Object.assign(resume, { x: clamp(resume.x, west, east), z: clamp(resume.z, north, south) })
}
const me = equip(Object.assign(newSkier(start.x, start.z, world), { goofy: worn.goofy, feel: TURNS }), hero.kind, worn.skis),
  key = {}
let playing = false, // until then the title or the model is in front
  ride = null,
  wait = null, // your place in the queue
  doll = null,
  down = 0,
  look = { crouch: 0, lift: 0, squash: 0, roll: 0, lean: 0, skid: 0, over: 0, reach: 0, grab: 0, grip: 1, slant: 0, brake: 0, walk: 0, glance: 0, air: 0, astern: 0, land: 0, idle: 0, plants: newPlants() },
  fov = 60
// Puts on something else. Whoever is in the air or on the ground changes what they ride when they are back on their feet.
const bodies = { [hero.kind]: hero } // one for each kind that has been ridden
let laid = null // what lies ready for that moment
function wear(look_) {
  laid = null
  // The rocket skis are skis, whatever else somebody rides, and they are always the same colour.
  const next = me.rocket ? { ...look_, kind: 0, skis: 0, colours: look_.colours.map((c, i) => (i === 5 ? NEON : c)) } : look_
  if (!hero.wear(next)) {
    if (doll || me.air) return void (laid = look_)
    scene.remove(hero)
    hero = bodies[KINDS[next.kind]] ??= skier(next)
    hero.wear(next)
    hero.visible = true // it may have been put away while it held the camera
    scene.add(hero)
    calm(me)
    Object.assign(look, { crouch: 0, lean: 0, skid: 0, over: 0, reach: 0, grab: 0, brake: 0, glance: 0, air: 0, astern: 0, land: 0, idle: 0 })
  }
  worn = look_
  equip(me, hero.kind, next.skis)
  me.rocket ? fire.fit(hero) : fire.unfit(hero)
  me.goofy = worn.goofy
}
// What lies over the menu may take a moment to come. Nobody gets two of them for pressing twice, or one after they have gone on.
let coming = false
async function layOver(open) {
  if (coming) return
  coming = true
  try {
    await open()
  } catch (e) {
    console.error(e)
    tell(HINTS.failed)
  }
  coming = false
}
// The screen for that lies over the menu, so everything waits as it does there.
const dressUp = () =>
  layOver(async () => {
    const { wardrobe } = await import('./wardrobe.js')
    if (pause.on)
      wardrobe(
        laid || worn,
        (next) => {
          wear(next)
          setTimeout(() => stopped && frame(last)) // the picture behind the menu shows it already
        },
        { hat: errands.hat },
      )
  })
const rig = newRig(),
  course = newCourse(), // the way that you have been going, which the view follows
  peaks = summits(area().peaks, world.height),
  held = new Set() // the places that players have had, see `pass` in queue.js
const MOST = 3600,
  spray = paint.dabs(scene, MOST, 40)
mine = paint.tracks(scene, 3200, 22)
mine.limit(quality.tracks)
const fire = rocketry(scene, world, { room: hand ? 2000 : 4500, rich: quality.close ? 1 : 0.55 })
let loose = false, // away from the runs, where you go the way that you look
  steers = 0 // which way you last steered
// One bit of snow in the air. The `soft` ones are clouds, and the others flecks that fly on and fall. A `tone` near 0 is stone.
function fling(p, d, size, life, soft, tone) {
  spray.put(p, d, size, life, soft ? 1 : 0, tone ?? (soft ? 0.45 + Math.random() * 0.5 : Math.random() < 0.55 ? 1 : 0.4 + Math.random() * 0.25))
}
function puff(p, v, n, spread, size = 1, life = 1) {
  const any = () => Math.random() - 0.5
  for (let i = 0; i < n; i++) {
    const soft = i % 4 === 0
    fling(
      V(p.x + any() * 0.5, p.y + 0.05, p.z + any() * 0.5),
      V(v.x + any() * spread, v.y + Math.random() * spread * 0.7, v.z + any() * spread),
      (soft ? 0.25 + Math.random() * 0.3 : 0.05 + Math.random() * 0.09) * size,
      (0.45 + Math.random() * 0.6) * life,
      soft,
    )
  }
}
function drift(dt) {
  spray.seen.value.set(me.p.x, me.p.y + 1.1, me.p.z)
  spray.step(dt)
}
let dead = 0, // since when they are past saving, or 0. They still tumble on down, for as long as the slope takes them
  watched = 0 // and since when there is no more of that to watch, because they lie still or the player has skipped it
function heard(what, how, cause) {
  const v = me.v.clone(),
    { deep } = me
  if (what === 'crash' && cause === 'drop') {
    doll = ragdoll(hero, v, world, true)
    me.v.set(0, 0, 0)
    doll.fatal = doll.goes = true
    doll.hush = scream()
  } else if (what === 'crash') {
    const bumped = cause === 'body' || cause === 'ball' // by somebody, and there is snow in the air already
    if (!bumped) puff(me.p, v.clone().multiplyScalar(0.4), 60 + 60 * deep, 7, 1.2)
    if (!bumped) myThrown.down(me.p.x, me.p.z, v, 0.6 * v.length(), me)
    thud(clamp(how / 14, 0.4, 1))
    doll = ragdoll(hero, v, world, false, me.tumble, bumped ? clamp((how - 6) / 14, 0, 1) : 0)
    me.v.set(0, 0, 0)
    doll.bumped = bumped
    doll.rock = cause === 'rock'
    doll.iced = cause === 'ice'
    if (cause === 'edge') tell(HINTS.edge)
    doll.railed = cause === 'track' || cause === 'train' ? cause : ''
    if (cause === 'track') doll.over = { x: v.x, z: v.z }
  } else if (what === 'land') {
    puff(me.p, v.multiplyScalar(0.45), ((6 + how * 4) * (0.5 + deep)) | 0, 2 + how * 0.4)
    if (!stony(world, me.p.x, me.p.z)) myThrown.down(me.p.x, me.p.z, me.v, how, me)
    look.squash = clamp(how / 9, 0, 1)
    tread(clamp(how / 9, 0.25, 1))
    if (how > 5) thud(how / 40)
  } else if (what === 'blast') {
    ignite()
    puff(me.p, v.multiplyScalar(0.3), 30, 5)
  } else if (what === 'boost') {
    puff(me.p, v.multiplyScalar(0.5), 26, 4)
    tread(0.6)
  } else if (what === 'whirl') whoosh()
  else if (what === 'grind') how ? clatter(0.35) : tread(0.5)
  else if (what === 'trick') {
    score.trick(how, cause)
    if (cause.flips && cause.landing !== 'crash' && !TEST) deeds.deed('flip')
    if (cause.landing === 'clean') tread(0.8)
    if (cause.landing === 'sketchy') puff(me.p, v, 30, 4)
  } else if (what === 'jump') {
    score.jump(how, cause)
    const more = cause.landed && !lessons && (score.hint(cause.air) || score.reachHint(cause.air))
    if (more) tell(more(input.how, pad.names))
  } else if (what === 'shot') faceShot(how, v)
  else if (what === 'pole') tread(0.35)
  else if (what === 'kick') {
    tread(0.9)
    whoosh()
    puff(me.p, V(0, 1, 0), 14, 3)
  } else if (what === 'touch') {
    tread(1)
    puff(me.p, V(0, -1, 0), 22, 3)
  } else if (what === 'tied') {
    clatter(0.2)
    tell(HINTS.ropeEnds, 3000)
  } else if (what === 'down') {
    clatter(0.15)
    if (how > 3) tell(fill(HINTS.ropeDown, { m: Math.round(how) }), 4000)
  } else if (what === 'foot') tread(how ? 0.12 : 0.28)
  else if (what === 'slip') tread(0.9)
  else if (what === 'scrape') {
    tread(0.6)
    for (let i = 0; i < 9; i++) {
      const d = V(Math.random() * 3 - 1.5, 1 + Math.random() * 2, Math.random() * 3 - 1.5).addScaledVector(v, 0.5)
      fling(me.p.clone().add(V(0, 0.05, 0)), d, 0.03 + 0.06 * Math.random(), 0.5, false, 0.12)
    }
  }
}
// Two people have run into each other at `p`, and go on with `v` between them. The snow flies up in a ring round the place, across the way
// `n` from one to the other, and the faster it was the more of it there is and the longer it hangs there.
const booms = [] // what is still to come of it, as [seconds until then, what to do]
function burst(p, v, close, [nx, nz] = [0, 1]) {
  if (Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > 160) return
  const hard = clamp((close - 4) / 16, 0, 1),
    less = quality.close ? 1 : 0.5, // a cloud close to the eye is a lot to paint
    ring = (many, fast, clouds, big) => {
      const at = V(p.x, Math.max(p.y, world.height(p.x, p.z) + 0.25), p.z)
      for (let i = 0; i < many * less; i++) {
        const a = Math.random() * Math.PI * 2,
          out = fast * (0.45 + 0.75 * Math.random()),
          up = Math.sin(a) * out,
          side = Math.cos(a) * out,
          along = (Math.random() - 0.5) * fast * 0.7
        fling(
          at.clone().add(V((Math.random() - 0.5) * 0.5, (Math.random() - 0.3) * 0.5, (Math.random() - 0.5) * 0.5)),
          V(v.x * 0.55 - nz * side + nx * along, Math.abs(up) * 0.95 + 1.2, v.z * 0.55 + nx * side + nz * along),
          (0.05 + 0.1 * Math.random() + (i % 7 ? 0 : 0.14)) * (1 + 0.6 * hard),
          0.6 + 0.8 * Math.random(),
          false,
        )
      }
      for (let i = 0; i < clouds * less; i++) {
        const a = Math.random() * Math.PI * 2,
          out = fast * (0.25 + 1.1 * Math.random())
        fling(
          at.clone().add(V((Math.random() - 0.5) * 0.9, Math.random() * 0.6, (Math.random() - 0.5) * 0.9)),
          V(v.x * 0.45 - nz * Math.cos(a) * out + (Math.random() - 0.5) * fast * 0.6, Math.abs(Math.sin(a)) * out * 0.8 + 0.5, v.z * 0.45 + nx * Math.cos(a) * out + (Math.random() - 0.5) * fast * 0.6),
          (0.22 + 0.5 * Math.random() ** 1.5) * big,
          (0.9 + 1.1 * Math.random()) * (1 + 0.5 * hard),
          true,
          i % 5 < 2 ? 0.34 + 0.16 * Math.random() : 0.75 + 0.25 * Math.random(), // some of it in the shade, or it would not show in front of snow
        )
      }
    }
  ring(60 + 190 * hard, 4 + 7 * hard, 26 + 40 * hard, 1.1 + 0.9 * hard)
  if (hard > 0.25) booms.push([0.08, () => ring(110 * hard, 7 + 5 * hard, 16, 1.5)], [0.17, () => ring(60 * hard, 5, 18, 1.9 + hard)])
  clatter(hard)
}
function boom(dt) {
  for (let i = booms.length - 1; i >= 0; i--) if ((booms[i][0] -= dt) <= 0) booms.splice(i, 1)[0][1]()
}
// A turn in deep snow throws it up over the tips, past the head and into the camera.
function faceShot(much, v) {
  tread(0.5 * much)
  const ahead = V(Math.sin(leads(me)), 0, Math.cos(leads(me))),
    any = () => Math.random() - 0.5,
    n = (quality.close ? 70 : 30) * much
  for (let i = 0; i < n; i++) {
    const from = me.p
        .clone()
        .addScaledVector(ahead, 0.4 + 0.9 * Math.random())
        .add(V(any() * 0.9, 0.1, any() * 0.9)),
      d = v
        .clone()
        .multiplyScalar(0.65 + 0.35 * Math.random())
        .add(V(any() * 5, 2.6 + 3 * Math.random() * much, any() * 5))
    spray.put(from, d, i % 5 ? 0.3 + 0.35 * Math.random() : 0.4 + 0.3 * Math.random(), 0.6 + 0.6 * Math.random(), i % 5 ? 2 : 1, Math.random())
  }
}
// Powder. It leaves the skis in two sheets, one to each side, which fold outwards like the wave at the bow of a boat. In a turn nearly all of it
// goes to the outside, high and wide, and the finest of it stays behind in the air as a long veil over the track. It comes in gusts,
// because no snow is quite even. It is thrown sideways and hardly forwards, so it stays where it was and does not follow the skier.
let sheet = 0,
  veil = 0
function powder(dt, { speed, deep, ahead, right, way, carve, bite, dug, less }) {
  const fast = clamp((speed - 1.5) / 11, 0, 1.4),
    gust = 0.55 + 0.45 * Math.sin(me.time * 9.1) * Math.sin(me.time * 23.7 + 1) + 0.35 * Math.sin(me.time * 5.3),
    turn = clamp(carve * 1.3 + bite, 0, 1.2),
    big = less < 1 ? 1.3 : 1
  sheet += dt * deep * less * fast * Math.max(0.25, gust) * (260 + 460 * turn * (0.4 + dug))
  veil += dt * deep * less * fast * (26 + 55 * turn)
  while (sheet > 1 || veil > 1) {
    const fine = sheet <= 1
    fine ? veil-- : sheet--
    const side = Math.random() < 0.5 + 0.46 * Math.min(1, turn * 1.4) ? way : -way,
      main = side === way ? turn : 0, // the wave on the outside of a turn
      along = Math.random(),
      out = (1 + 0.13 * speed) * (0.5 + 0.8 * Math.random()) * (1 + 1.5 * main),
      up = (0.7 + 0.09 * speed) * (0.35 + 0.9 * Math.random()) * (1 + 1.3 * main * (0.5 + dug)),
      from = me.p
        .clone()
        .addScaledVector(ahead, 0.7 - 1.5 * along - speed * dt * Math.random())
        .addScaledVector(right, side * (0.16 + 0.2 * along))
    from.y = world.height(from.x, from.z) + 0.04
    const d = me.v.clone().multiplyScalar(fine ? 0.12 + 0.3 * Math.random() : 0.3 + 0.35 * Math.random())
    d.addScaledVector(right, side * out).y += up * (fine ? 0.9 : 1.15)
    if (fine) spray.put(from, d, (0.42 + 0.4 * Math.random()) * big * (1 + 0.3 * main), 0.9 + 1.3 * Math.random(), 1, Math.random())
    else spray.put(from, d, (0.16 + 0.3 * Math.random()) * big * (1 + 0.5 * main), 0.4 + 0.55 * Math.random() * (1 + 0.4 * main), 2, Math.random())
  }
}
// Deep snow has some weight: thick and white at the skis, with clods in it that drop back beside the track.
let lumps = 0,
  thick = 0
function clods(dt, { speed, deep, ahead, right, way, turn, less }) {
  const fast = clamp((speed - 2) / 12, 0, 1.4)
  lumps += dt * deep * less * fast * 170 * turn
  thick += dt * deep * less * fast * 270 * turn
  while (lumps > 1 || thick > 1) {
    const lump = lumps > 1
    lump ? lumps-- : thick--
    const side = Math.random() < 0.5 + 0.48 * Math.min(1, turn * 1.5) ? way : -way,
      main = side === way ? turn : 0,
      from = me.p
        .clone()
        .addScaledVector(ahead, 0.7 - 1.5 * Math.random() - speed * dt * Math.random())
        .addScaledVector(right, side * (0.2 + 0.15 * Math.random())),
      d = me.v
        .clone()
        .multiplyScalar(0.35 + 0.35 * Math.random())
        .addScaledVector(right, side * (0.8 + 0.12 * speed) * (0.4 + 0.8 * Math.random()) * (1 + main))
    from.y = world.height(from.x, from.z) + 0.05
    d.y += (0.6 + 0.09 * speed) * (0.4 + 0.8 * Math.random()) * (1 + 1.1 * main)
    if (lump) spray.put(from, d, 0.05 + 0.12 * Math.random() ** 2, 0.5 + 0.5 * Math.random(), 0, Math.random() < 0.7 ? 1 : 0.5)
    else spray.put(from, d, (0.2 + 0.22 * Math.random()) * (1 + 0.4 * main), 0.3 + 0.3 * Math.random(), 2, 0.6 + 0.4 * Math.random())
  }
}
let flecks = 0,
  puffs = 0,
  path = newTrail(), // your own
  steps = newPushes(),
  throws = thrower()
function trails(dt) {
  if (me.air || walks(me) || me.v.lengthSq() < 0.5) throws.heading = null
  if (me.air || me.v.lengthSq() < 0.5) return offSnow(path), noPushes(steps)
  if (walks(me)) {
    // Nobody leaves footprints on rock.
    offSnow(path)
    if (stony(world, me.p.x, me.p.z)) return noPushes(steps)
    const at = { x: me.p.x, z: me.p.z, way: [me.v.x, me.v.z], stride: me.stride, pole: me.poling, snow: { deep: me.deep, firm: givesAt(me.p.x, me.p.z) } }
    return void pushes(steps, 'foot', at, PIECE / 2, mine.put, snowTime, mix(MINE.piste, MINE.powder, me.deep))
  }
  const speed = me.v.length(),
    { deep } = me,
    ahead = V(Math.sin(leads(me)), 0, Math.cos(leads(me))),
    right = V(ahead.z, 0, -ahead.x),
    fast = clamp(speed / 12, 0, 1.6),
    bite = clamp((me.side - 2.2) / 6, 0, 1) + me.plough * 0.35 + (me.mode === 'stop' ? 0.6 : 0),
    carve = Math.abs(me.edge) * clamp((speed - 7) / 12, 0, 1),
    way = Math.abs(me.drift) > 0.5 ? Math.sign(me.drift) : -Math.sign(me.edge) || 1
  // Much of it is a lot to paint close to the eye.
  const less = quality.close ? 1 : 0.5,
    dug = clamp(me.sink / 0.35, 0, 1) // how far a turn has pressed them down into deep snow, which is when the most of it flies
  // Skis that are only tipped over a little throw next to nothing, see bank.js.
  const slides = Math.max(me.side, 0.26 * me.plough * speed),
    hard = me.mode === 'stop' ? 1 : big({ speed, bend: throws.bend, slide: slides, snow: me })
  // Slush is too heavy to hang in the air, and flies in lumps.
  // A groomed run and the settled snow beside it are firm, so only an edge throws snow. Powder flies whenever you move.
  const settled = Math.max(me.piste, 1 - deep)
  flecks += dt * fast * (settled * (1 - 0.7 * me.ice) * (1 + 0.8 * me.slush) * (bite * 1200 + carve * 130 * hard) + deep * less * (60 * fast + bite * 260 + carve * 260))
  puffs += dt * fast * settled * (1 - deep) * (1 - 0.7 * me.ice) * (1 - 0.7 * me.slush) * (bite * 170 + carve * 5)
  if (!stony(world, me.p.x, me.p.z)) myThrown.skis(throws, snowTime, { x: me.p.x, z: me.p.z, slide: slides, both: me.plough > 0.4, way, snow: me, life: 90 })
  if (deep > 0.02) clods(dt, { speed, deep, ahead, right, way, turn: hard * clamp(carve * 1.3 + bite, 0, 1.2), less })
  while (flecks > 1 || puffs > 1) {
    const soft = puffs > 1
    soft ? puffs-- : flecks--
    // It leaves the edge anywhere along the ski, and fans out to the outside of the turn.
    const out = me.plough > 0.4 || (bite + carve < 0.1 && deep > 0.5) ? (Math.random() < 0.5 ? -1 : 1) : way,
      from = me.p
        .clone()
        .addScaledVector(right, out * (0.2 + 0.1 * Math.random()) * (Math.random() < 0.7 ? 1 : -1))
        .addScaledVector(ahead, Math.random() * 1.3 - 0.75),
      rise = 0.15 + 0.95 * Math.random(),
      push = (0.6 + speed * (0.06 + 0.42 * Math.min(1, bite) + 0.14 * carve)) * (0.25 + 0.75 * Math.random()) * (soft ? 0.7 : 1) * (1 + 0.8 * deep * carve * dug)
    from.y = world.height(from.x, from.z) + 0.03
    fling(
      from,
      me.v
        .clone()
        .multiplyScalar(0.45 + 0.35 * Math.random())
        .addScaledVector(right, out * push * Math.cos(rise))
        .add(V(0, push * Math.sin(rise) + 0.4 + deep * (0.6 + 1.6 * fast * dug * Math.random()), 0)),
      soft ? (0.16 + 0.24 * Math.random()) * mix(1, 1.6 + 0.5 * dug, deep) : 0.024 + 0.075 * Math.random() ** 3 * (0.6 + bite),
      (soft ? 0.5 : 0.35) + 0.6 * Math.random() * mix(1, 1.5, deep),
      soft,
    )
  }
  if (deep > 0.02) powder(dt, { speed, deep, ahead, right, way, carve, bite, dug, less: quality.close ? 1 : 0.34 })
  // The more the skis go sideways, the wider they sweep. Pieces are longer at speed, so that there are always enough of them.
  const slide = speed > 1 ? -Math.atan2(me.drift, Math.max(0.1, me.v.dot(ahead))) : 0,
    firm = givesAt(me.p.x, me.p.z),
    spot = mark(hero.kind, me.p.x, me.p.z, me.v.x, me.v.z, { slide, plough: me.plough, edge: me.edge, deep, firm })
  const { last } = path,
    piece = Math.max(0.4, speed * 0.06),
    life = mix(MINE.piste, MINE.powder, deep),
    off = { x: me.p.x, z: me.p.z, way: [me.v.x, me.v.z], stride: me.stride, pole: me.poling, ...skis(me.n, me.yaw, speed, me.sprint), sprint: me.sprint, slide, goofy: me.goofy, snow: { deep, firm } }
  if (pushes(steps, hero.kind, off, piece, mine.put, snowTime, life, (from, to) => old.keep(from, to, true))) return offSnow(path)
  imprint(path, spot, piece, mine.put, snowTime, life, true)
  imprinted(path, last, true)
}

/* ---------- going somewhere else ---------- */
// Everywhere that the map can take you.
const spots = places(area(), world.about, planned),
  // The helicopter also lands where no lift goes. Nobody has to find those places first, and they do not count as found.
  beyond = DROPS.map((d) => ({ ...d, id: `heli:${d.x}:${d.z}`, kind: 'heli', of: [] })),
  lonely = !!area().wild,
  // On the map of the helicopter they are the first, and all other summits come after them.
  tops = (lonely ? spots : beyond).map((p) => ({ ...p, kind: 'heli' }))
// Whether somebody can ski there.
const inPlay = (x, z) => (world.play ? world.play(x, z).every((v, i) => v === [x, z][i]) : Math.max(Math.abs(x), Math.abs(z)) < 900) && !(area().sea && world.height(x, z) < 1)
for (const p of world.about?.places || [])
  if (p.kind === 'peak' && inPlay(p.x, p.z) && !tops.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 250)) tops.push({ id: `heli:${p.x}:${p.z}`, name: p.name, x: p.x, z: p.z, kind: 'summit', of: [] })
// Any other spot on it, or nothing where nobody can ski. `top` is one of those above when it was that which was chosen.
const dropAt = (x, z, top) => {
  ;[x, z] = world.play ? world.play(x, z) : [clamp(x, -900, 900), clamp(z, -900, 900)]
  if (area().sea && world.coarse(x, z) < 1) return null
  if (top?.kind === 'heli') return { ...top, of: [], free: true, chosen: true }
  return { id: `heli:${Math.round(x)}:${Math.round(z)}`, name: top?.name || called(tops, { x, z }), x, z, kind: 'heli', of: [], free: true }
}
if (!WIDE && !TEST) {
  const [x, z] = world.runs[1].pts[6] // clear of the signs at the top
  Object.assign(
    spots.find((p) => p.from === 'top'),
    { x, z },
  )
}
const here = () => (doll ? doll.hip : me.p)
// The map begins blank, and only what is on it can be gone to, unless somebody has switched on that they can go anywhere.
const trek = explorer({
  ...{ area: area(), scene, world, runs: TEST ? [] : world.named || world.runs, places: spots, about: world.about, planned },
  lift: built && [queue.MOUTH, { x: LIFT.x, z: LIFT.z1 }],
  heard: () => $('#icons').classList.add('new'),
})
let rode = false, // whether you have been on a train or a lift that nobody has heard of the end of
  leaving = false,
  fate = null // the choice after a cliff, while it is there
// `tops.last` is where you were put down last, by a lift or by the map. It is kept for the next visit, but a place that the address or the
// picker names comes before that.
const spotOf = (p) => ({ id: p.id, name: p.name, x: p.x, z: p.z, yaw: p.yaw || 0 }),
  first = (exploring() && trek.last) || spotOf(spots.find((p) => p.from === start.id) || start)
// What was kept may be a place that is none, because nobody can write down a number that is not one.
const isPlace = (p) => !!p && Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.yaw)
const keptTop = load('tops')[area().id]
W.tops.last = (!exploring() && !named() && isPlace(keptTop) && keptTop) || first
const lastTop = () => W.tops.last
// Whoever goes back to exploring goes on from the last place that they came to by themselves.
settings.on('game.free', (on) => on || (W.tops.last = trek.last), false)
const toLastTop = () => fill(MENU.backTo, { place: lastTop().name.replace(/^The /, 'the ') })
function cameTo(place) {
  rode = false
  if (!isPlace(spotOf(place))) return
  W.tops.last = spotOf(place)
  if (!free()) trek.last = W.tops.last
  else save('tops', { ...load('tops'), [area().id]: W.tops.last })
}
// Something has let go of you there. The place has the name of whatever is near it.
const gotOff = ({ id, x, z, yaw } = { x: me.p.x, z: me.p.z, yaw: me.yaw }) => {
  trek.arrived({ x, z, n: id })
  cameTo({ ...nearest(spots, x, z, 160), x, z, yaw, name: nearest(spots, x, z, 160)?.name || MENU.gotOff })
}
W.onLift((what) => what.on || gotOff(what))
// Stands you at a place, in the middle of nothing: no trick, no track that goes on from where you were, and nothing that had you before.
function put(x, z, yaw = 0, speed = 0) {
  ride = wait = doll = steady = null
  dead = watched = 0
  rode = rig.on = false
  Object.assign(me, newSkier(x, z, world), { yaw })
  clash.peace.came(clash.t)
  path = newTrail()
  steps = newPushes()
  me.v.set(speed * Math.sin(yaw), 0, speed * Math.cos(yaw))
  Object.assign(look, { crouch: 0, lean: 0, roll: 0, squash: 0, skid: 0, slant: 0, reach: 0, grab: 0, glance: 0 })
  // Everything here comes closer to what it should be little by little, and nothing ever gets there from what is not a number.
  for (const k in look) if (Number.isNaN(look[k])) look[k] = 0
  if (Number.isNaN(rig.eye.x + rig.eye.y + rig.eye.z + rig.yaw + rig.mid.x)) Object.assign(rig, newRig())
  if (Number.isNaN(fov)) fov = 60
}
// Whoever is nowhere, because some sum went wrong, would see a black picture and never get out of it. So they go back to where they last stood.
const footing = { x: me.p.x, z: me.p.z, yaw: me.yaw }
function regain() {
  const { x, y, z } = here()
  if (Number.isFinite(x + y + z + me.v.x + me.v.y + me.v.z + me.yaw)) {
    if (!doll && !me.air) Object.assign(footing, { x, z, yaw: me.yaw })
    return
  }
  console.warn('The skier was nowhere, and is back at', footing.x, footing.z)
  backOnFoot()
}
// Nothing holds you any more, and you stand where you last stood on your skis.
function backOnFoot() {
  leave()
  rides?.drop()
  heli.drop()
  put(footing.x, footing.z, footing.yaw)
}
// Puts a skier down where they were when the page had to be loaded again.
function goOn() {
  const { x, z, yaw } = resume,
    n = world.normal(x, z)
  resume = null
  Object.assign(me, newSkier(x, z, world), { yaw })
  me.v.set(n[0], 0, n[2])
  const url = new URL(location)
  for (const k of ['again', 'x', 'z', 'yaw']) url.searchParams.delete(k)
  history.replaceState(null, '', url)
}
function standAt({ x, z, yaw = 0 }) {
  put(x, z, yaw, 2)
  world.rails?.aside(me.p)
  world.wall(me.p, 0.8)
  me.p.y = world.height(me.p.x, me.p.z)
}
// Brings you to a place in the dark, with whatever is left of the day, and stands you there with `set`. Whatever had you before lets go,
// and a run that is being timed is over. If the ground there cannot be fetched, you stay where you are, and the answer is false.
async function carry(x, z, set) {
  if (travelling || leaving) return false
  leaving = true
  leave()
  const dark = $('#dark')
  dark.style.transition = 'opacity 0.3s'
  dark.style.opacity = 1
  if (map) toggleMap()
  closePhoto()
  fate?.remove()
  fate = null
  let there = false
  try {
    // A train or a cable car may have begun to fetch the ground at its own end meanwhile, and only one of them can do that at a time.
    do await new Promise((r) => setTimeout(r, 320))
    while (travelling)
    there = true
    if (WIDE) await travel(x, z, 15).catch(() => (there = false))
    if (there) {
      doll?.hush?.()
      rides?.drop()
      heli.drop()
      errands.went() // also for whoever goes back to the start of a timed run
      if (wait) giveUp() // or the place in the queue stays empty
      set()
    } else {
      tell(HINTS.groundFailed)
      if (dead && doll) {
        me.below = 0
        getUp()
      }
    }
  } finally {
    // Whatever went wrong, it must not stay dark.
    dead = watched = 0
    last = performance.now()
    leaving = false
    dark.style.opacity = 0
    setTimeout(() => leaving || (dark.style.transition = ''), 320)
  }
  return there
}
// Somebody has thrown their map away, so the day begins at the bottom again.
async function cleanSheet() {
  pause.close()
  W.tops.last = trek.last
  if (await goTo(lastTop())) tell(trek.welcome(), 12e3)
}
const goTo = (place) =>
  // Whoever explores only goes to where they have been, whoever asks for it.
  spots.includes(place) && !trek.knows(place)
    ? Promise.resolve(false)
    : carry(place.x, place.z, () => {
        // Only now is the real ground there.
        if (place.free && !place.chosen) place = { ...place, ...alight(world, place, inPlay) }
        standAt(place)
        cameTo(place)
        if (place.kind === 'heli') flyIn(place)
      })
/* ---------- back to the slope ---------- */
// For whoever is in a hole, or somewhere that is hard to get out of. It is no place on the map, so the last lift top stays what it was.
const effort = struggle()
let putBack = null, // where that was the last time
  striving = false // whether they are trying to get on
const canSlope = () => playing && !(ride || wait || rides?.on || heli.on || race.holds || resting || travelling || leaving)
function toSlope() {
  if (!canSlope()) return Promise.resolve(false)
  const { x, z } = here(),
    find = () => nearestSlope(world, { x, z }, { inside: inPlay, last: putBack }),
    to = find()
  return carry(to.x, to.z, () => {
    // Only now is it known what stands there.
    const place = find()
    standAt(place)
    putBack = place
    effort.over()
  })
}
use.offer('slope', {
  ...{ fast: 3, rank: -0.5, when: () => canSlope() && (effort.stuck || !!world.lip?.(me.p.x, me.p.z)) },
  ...{ words: ACTIONS.slope, label: ACTIONS.slopeButton, act: toSlope },
})
/* ---------- the marker ---------- */
// Somebody drops one where they stand, and comes back to it to try that bit again. It asks which one first, because the button is easily
// pressed by mistake, and then they would have lost the place where they were.
const flagged = marker(scene, world),
  // Whoever stands beside one has no use for it, unless they have just gone over the edge there.
  choosable = () => (fate || dead ? flagged.all : flagged.from(here())),
  canRetry = () => canSlope() && choosable().length > 0
function dropMark() {
  if (!canSlope()) return
  if (doll || dead || inAir()) return tell(HINTS.markOnSnow)
  const { n } = flagged.drop({ x: me.p.x, y: me.p.y, z: me.p.z, yaw: me.yaw })
  tell(fill(HINTS.marked, { n }))
}
function askMark() {
  if (!canRetry()) return
  pause.page(
    MENU.retry,
    markers({
      ...{ list: choosable, from: here, where: (m) => called(spots, m) },
      go(m) {
        pause.close()
        toMark(m)
      },
      stay: () => pause.close(),
    }),
  )
  // The last one is what most people want, and one step back is all it takes for the others.
  document.querySelector('#menu .marks button')?.focus({ preventScroll: true, focusVisible: true })
}
function toMark(at) {
  if (!canSlope()) return
  carry(at.x, at.z, () => {
    standAt(at)
    me.v.set(0, 0, 0)
    effort.over()
  })
}
/* ---------- the helicopter ---------- */
const heli = helicopter(scene, world, { puff })
// It brings you to a place that you are at already.
function flyIn(place) {
  me.v.set(0, 0, 0)
  heli.land({ x: me.p.x, z: me.p.z, yaw: place.yaw || 0 }, () => lonely && trek.arrived(place))
}
// What you ask it for while you fly it yourself. Nothing, while something lies over the game, so that it stays where it is.
function steering() {
  if (map || pause.on || glass.on || leaving || primer) return {}
  const by = (a, b) => (key[a] ? 1 : 0) - (key[b] ? 1 : 0),
    stick = pad.on ? pad : touch.on ? touch : { x: 0, y: 0 },
    clean = (v) => (Math.abs(v) < 0.15 ? 0 : clamp(v, -1, 1))
  let ahead = clean(by('KeyW', 'KeyS') - stick.y),
    turn = clean(by('KeyA', 'KeyD') - stick.x)
  if (settings.get('camera.calm') && heli.hands && (ahead || turn)) {
    // The view does not come round with it, so it goes the way that you push it in the picture.
    const off = rig.yaw + rig.look.yaw + Math.atan2(turn, ahead) - heli.hands.now.yaw,
      much = Math.min(1, Math.hypot(ahead, turn)),
      round = Math.atan2(Math.sin(off), Math.cos(off))
    turn = clamp(round * 1.5, -1, 1)
    ahead = much * Math.max(0, Math.cos(round))
  }
  return {
    ahead,
    turn,
    up: clean((key.Space ? 1 : 0) - (key.ShiftLeft || key.ShiftRight ? 1 : 0) + (pad.on ? pad.zoom : 0)),
  }
}
// Hands it to you, over `place`, or where it has just taken you up.
function takeOver(place) {
  letGo()
  // From a little way behind it, so that you see where you were going.
  const yaw = place?.yaw || 0,
    [x, z] = place ? [place.x - 170 * Math.sin(yaw), place.z - 170 * Math.cos(yaw)] : []
  heli.fly(steering, place && { x, z, yaw, y: Math.max(world.height(x, z), world.height(place.x, place.z)) + 45 })
  tell(touch.on ? HELICOPTER.touch : '', touch.on ? 9e3 : 0)
}
// The same trip as `goTo`, but you do the flying.
const flyTo = (place) =>
  carry(place.x, place.z, () => {
    if (!place.chosen) place = { ...place, ...alight(world, place, inPlay) }
    standAt(place)
    me.v.set(0, 0, 0)
    takeOver(place)
  })
// Lets it land on the best snow below, or right where it hovers when it is `down` already.
function touchDown(down = false) {
  const { now: h } = heli.hands,
    at = down ? { x: h.x + BESIDE * Math.cos(h.yaw), z: h.z - BESIDE * Math.sin(h.yaw) } : alight(world, h, (x, z) => inPlay(x, z) && (!WIDE || world.sure(x, z)))
  if (!inPlay(at.x, at.z) || (WIDE && !world.sure(at.x, at.z)) || steep(world.height, at.x, at.z) > 1.3) return tell(HELICOPTER.tooSteep)
  const spot = { ...at, yaw: h.yaw }
  heli.settle(spot, () => {
    // The view stays as it is until they have made up their mind where to go.
    steady = { gaze: spot.yaw, until: performance.now() + 4000 }
    const place = { id: `heli:${Math.round(spot.x)}:${Math.round(spot.z)}`, name: called(tops, spot), ...spot }
    if (lonely) trek.arrived(place)
    cameTo(place)
  })
  Object.assign(me, newSkier(spot.x, spot.z, world), { yaw: spot.yaw })
  if (!rig.still) rig.mid.copy(me.p)
  path = newTrail()
  steps = newPushes()
  letGo()
}
// Your own place is where it is, so that the ground comes along.
function aboard() {
  const { hands } = heli
  if (!hands) return
  const { x, y, z, yaw } = hands.now
  me.p.set(x, y, z)
  me.v.set(0, 0, 0)
  me.yaw = yaw
  if (hands.above() < 0.5 && hands.speed < 3 && steering().up < 0) touchDown(true)
}
// It fetches you from wherever you have come to, and then you fly it.
const flownTo = () => (lonely || /^heli:/.test(lastTop().id) || area().fetched?.includes(lastTop().name) ? lastTop() : null),
  canCall = () => {
    const top = playing && !race.on && flownTo()
    return !!top && wants(me.p, { ...top, y: world.height(top.x, top.z) })
  }
function callIn() {
  letGo()
  me.v.set(0, 0, 0)
  if (!heli.fetch({ x: me.p.x, z: me.p.z, yaw: me.yaw }, () => takeOver())) tell(HINTS.noLanding)
}
// In a crevasse. The offer to go back to the slope brings them out of it.
const inGap = () => playing && !me.air && !!world.gap?.(me.p.x, me.p.z)
use.offer('helicopter', {
  ...{ fast: 1, rank: -1, when: canCall, words: ACTIONS.helicopter, label: ACTIONS.helicopterButton },
  act: callIn,
})
/* ---------- the test slope ---------- */
// Paints the hill that has just been made, with nobody's tracks on it. `lost` says that the graphics card has lost everything else as well.
async function newHill(lost = false) {
  const next = await bed.remake(lost)
  forest.fell(world.trees)
  next.trees.forEach((t, i) => (world.trees[i][1] = t[1]))
  forest.plant(world.trees)
  Object.assign(world, { T: next.T, B: next.B, made: (world.made || 0) + 1 })
  if (lost) {
    paint.setup(world, { ...next.pictures, lane: next.lane })
    paint.setTracks(next.trodden)
    drawOn(next.drawn)
  } else paint.reground(world, next.lane, next.trodden)
  world.B = world.T = null
  smoothed()
}
function smoothed() {
  myThrown.wipe(() => true)
  mine.wipe(() => true)
  old.wipe()
  path = newTrail()
}
function toTop() {
  heli.drop()
  fate?.remove()
  fate = null
  const { x, z, yaw } = bed.start
  put(x, z, yaw, Math.max(2, bed.speed))
  rig.on = false
  document.querySelector('#dark').style.opacity = 0
}
if (TEST)
  bed.panel({
    ...{ me, height: world.height, again: toTop, smooth: smoothed },
    async rebuild() {
      travelling = true // nothing else may paint the light meanwhile
      try {
        await newHill()
        await paint.develop(gl, rest)
        flat.again()
        toTop()
      } finally {
        travelling = false
        last = performance.now()
      }
    },
    hour: () => (frames = 0),
    opened(on) {
      if (on) letGo()
      else if (!hand) mouselook.take()
    },
  })
// A run that is being timed ends when the skier is taken away.
function leave() {
  race.end('')
  feat.drop()
}
// The sea does not freeze over. Whoever skis into it gets out, but not by themselves.
const WET = -1.1 // metres, which is where the shore is painted
function swim() {
  leave()
  letGo()
  me.v.set(0, 0, 0)
  puff(me.p, V(0, 3.5, 0), 90, 6, 1.5)
  thud(0.6)
  fate = after(
    fill(HINTS.sea, { sea: area().sea }),
    [
      ...(canRetry() ? [[HINTS.retryInstead, askMark, 'back']] : []),
      [HINTS.slopeInstead, toSlope, 'runs'],
      [toLastTop(), () => goTo(lastTop()), 'top'],
      [HINTS.mapInstead, toggleMap, 'map'],
    ],
    { close: () => pause.open(), also: { view: toggleMap } },
  )
}
function die() {
  leave()
  dead = performance.now()
  if (doll) doll.goes = true
}
const tumbles = V() // how fast they are going
// Whether they have come to the end of the map.
function atEnd({ x, z }) {
  const [a, b] = WIDE ? world.play(x, z) : [x, z]
  return a !== x || b !== z
}
// The whole way down can be watched, or skipped. Whoever is still in the race from the top is fetched back into it soon enough.
const plunges = () => !!doll && !watched && !leaving && (!!dead || !!doll.fatal)
function skipFall() {
  if (!dead) die()
  watched = performance.now()
  doll.hush?.()
  doll.hush = null
}
const onRock = () => doll.still < 1 && rocky(world, doll.hip.x, doll.hip.z)
// Nobody gets up while they are still on their way down a wall.
const canRise = () => !!doll && !dead && !doll.flail && doll.since > 1.2 && !onRock() && (doll.speed < 2 || me.below === 0)
function getUp() {
  let { x, z } = doll.hip
  clash.peace.rose(clash.t)
  // Whoever lies on rock gets up at the foot of it.
  for (let i = 0; i < 80 && stony(world, x, z); i++) {
    const n = world.normal(x, z),
      l = Math.hypot(n[0], n[2])
    if (!l) break // it is level, so there is no foot to go to
    x += (n[0] / l) * 1.5
    z += (n[2] / l) * 1.5
  }
  me.p.set(x, world.height(x, z), z)
  // Whoever fell on the railway gets up beside it, on the side that they were going to.
  world.rails?.aside(me.p, doll.over)
  world.wall(me.p, 0.8)
  me.p.y = world.height(me.p.x, me.p.z)
  const n = world.normal(me.p.x, me.p.z)
  me.yaw = Math.atan2(n[0], n[2])
  me.v.set(n[0], 0, n[2])
  me.ground = null // but the rock that they came down stays counted until they have stood on snow for a moment
  me.air = me.tuck = false
  skisOn(me)
  calm(me)
  veer = 0
  tip.set(0, 0, 0)
  me.edge = me.slip = me.slide = me.spin = me.over = me.charge = me.drive = me.flick = me.light = me.halt = me.pace = 0
  me.n.set(...n)
  doll = null
  look.crouch = 1
}

/* ---------- the clock, the lift and friends ---------- */
let base = clock.START,
  baseAt = performance.now(),
  stopped = 0 // when the world came to stand still behind the menu, or 0 while it moves
const seconds = () => base + ((stopped || performance.now()) - baseAt) / 1000
const friends = new Map()
let net = null,
  sent = 0,
  part = 0 // of your look, which was told last
const tag = (name) => {
  const t = document.createElement('span')
  t.textContent = name
  t.append(document.createElement('small'))
  $('#tags').append(t)
  return t
}
const welcome = (f) => {
  if (friends.has(f.id)) return
  const o = skier(f.outfit)
  o.visible = false
  scene.add(o)
  friends.set(f.id, { ...f, o, wears: PRESETS[f.outfit] || PRESETS[0], pages: [], reports: [], tag: tag(f.name), lift: 0, skid: 0, sink: 0, steps: 0, trail: newTrail(), pushes: newPushes() })
}
// Every report of a friend says what they ride, and has a third of what they wear. An older game sends none of that, and then they
// are in the preset that came with their name.
function dress(f, flags) {
  const kind = kindOf(flags),
    part = pageOf(flags)
  if (part && (f.pages[part.n - 1] !== part.page || f.wears.skin !== part.skin || !!f.wears.hat !== part.hat)) {
    f.pages[part.n - 1] = part.page
    f.wears = unpack(f.pages, part.skin, part.hat) || f.wears
  } else if (f.wears.kind === kind && f.rocket === !!(flags & ROCKETS)) return
  if (f.wears.kind !== kind) f.wears = { ...f.wears, kind }
  f.rocket = !!(flags & ROCKETS)
  if (f.o.wear(f.rocket ? { ...f.wears, skis: 0, colours: f.wears.colours.map((c, i) => (i === 5 ? NEON : c)) } : f.wears)) return void (f.rocket ? fire.fit(f.o) : fire.unfit(f.o))
  const o = skier(f.wears)
  o.visible = f.o.visible
  scene.remove(f.o)
  scene.add(o)
  Object.assign(f, { o, doll: null, trail: newTrail() })
  if (f.rocket) fire.fit(o)
}
const goodbye = (id) => {
  const f = friends.get(id)
  if (f) {
    scene.remove(f.o)
    rides?.gone(id)
    f.tag.remove()
    friends.delete(id)
    clash.forget(id)
  }
}
// The clock has been put to another hour, so nobody keeps the place in a queue that they had at the old one.
function jumped() {
  frames = 0
  allAnew()
}
function allAnew() {
  clash.anew()
  inflow?.anew()
  for (const o of crowd) Object.assign(o, { slot: null, went: undefined, asks: 0 })
}
// As many people as the player wants. The menu lies over the mountain when that changes, so they may come and go at once.
let present = [], // those of the crowd who are there at all
  asFor = ''
function peopled() {
  const { runs, lifts } = throng(settings.get('game.people'), !!net),
    now = `${runs} ${lifts}`
  if (now === asFor) return
  asFor = now
  queue.crowded(lifts)
  present = crowd.filter((o) => among(o, runs))
  for (const o of crowd) if (!among(o, runs)) Object.assign(o, { out: false, here: false, there: 0, on: null, aside: 0, trail: newTrail() })
  allAnew()
  outflow?.anew()
  sight.x = 1e9 // so that everybody is put where they belong
}
// Goes to the mountain that everyone shares. The answer is empty when it worked, and otherwise says why it did not.
const join = (name) =>
  new Promise((done) => {
    const line = connect(
      { name, outfit: likest(worn), who: settings.get('game.board') ? records.secret() : undefined },
      {
        at: () => Math.max(0, seconds() - 40).toFixed(2),
        clock: (s) => {
          net = line
          moveOn() // nothing waits behind the menu any more, and the time of the others must not be moved by that wait
          done('')
          if (Math.abs(s + 40 - seconds()) < 1.5) return
          base = s + 40
          baseAt = performance.now()
          jumped()
        },
        refused: (why) => done(why === 1013 ? HINTS.full : HINTS.notReached),
        all: (l) => l.forEach(welcome),
        full: () => tell(HINTS.full),
        join: welcome,
        leave: goodbye,
        lost: () => {
          for (const id of [...friends.keys()]) goodbye(id)
          book.lost()
        },
        ...book.on,
        idle: () => {
          net = null
          tell(HINTS.idle)
          notice.until = Infinity // nobody is looking, so it stays until they are back
        },
        e: (e) => {
          const { 1: what } = e
          if (what === 'race') race.heard(e)
          if (what === 'pack') race.pack(e)
          else if (what === 'hit') clash.hit(e)
          else if (what === 'down') clash.down(e)
          else if (what === 'throw') balls.thrown(e)
          else if (what === 'ball') {
            const by = balls.landed(e)
            if (!by) return
            if (!clash.mayBall()) return void (onSkis() && nudge(1))
            const [dx, dz] = atMost(e[3], e[4], PUSH)
            clash.peace.fell(clash.t)
            me.v.x += dx
            me.v.z += dz
            tipOver(7, 'ball', fill(CLASH.ball, { name: by.name }))
          }
        },
        move: ([id, s]) => {
          const f = friends.get(id)
          if (!f) return
          clash.flags(f, s[9])
          f.reports.push({ t: performance.now(), s })
          dress(f, s[9])
        },
      },
    )
  })
async function together(name) {
  const why = await join(name),
    n = friends.size
  const who = n ? fill(n === 1 ? HINTS.oneOther : HINTS.others, { n }) : HINTS.onlyYou,
    // They are told once that the others can see how they do.
    first = !why && book.shared() && settings.get('game.board') && !told()
  tell(why || (first ? `${who}. ${HINTS.shared}` : who))
  return why || who
}
// True from the second time on.
const told = () => {
  const kept = load('records')
  if (!kept.told) save('records', { ...kept, told: 1 })
  return !!kept.told
}
// A friend on the lift says which chair they are on, and is drawn on it, so that they never trail behind it.
const onChair = (f) => {
  const s = f.reports.at(-1)?.s
  return s && s[9] & RIDING && lift.chairs[s[7]] ? { i: s[7], seat: atSeat(s[8]).seat } : null
}
// The ticket of a friend who is in the queue.
const ticketOf = (f) => {
  const s = f.reports.at(-1)?.s
  return s && s[9] & QUEUE && Number.isInteger(s[7]) ? queue.pass(s[7], atSeat(s[8]).side) : 0
}
// Sends a report, with what you ride and the next third of what you wear.
function tellNow(s) {
  part = (part % 3) + 1
  s[9] = withPage(s[9] | (me.rocket ? 0 : kindBits(worn.kind)), packed(worn)[part - 1], part, worn.skin, worn.hat)
  net.send(s)
}
const OVER = 0.22 // how far round the body of somebody who skis backwards turns. The head does the rest
const HOP = 0.1 // how far the skis come off the snow in a flick
function report(now) {
  if (!net || now - sent < 66) return
  sent = now
  const p = doll ? doll.hip : me.p,
    r = (v) => Math.round(v * 1000) / 1000
  tellNow(
    [
      p.x,
      p.y + (doll ? 0 : HOP * me.light),
      p.z,
      me.yaw,
      ...(rides?.on
        ? rides.report()
        : [
            ...(me.rope ? [me.rope.x - p.x, me.rope.z - p.z, me.rope.off] : [look.crouch, look.lean, look.roll + look.slant]),
            ride ? ride.i : wait ? wait.ticket || 0 : me.trick ? me.trick.flip.at : me.stride,
            ride
              ? ride.seat
              : wait
                ? wait.ticket
                  ? wait.lane.seat
                  : 0
                : me.trick
                  ? 0
                  : Math.abs(me.pace) || me.poling,
          ]),
    ]
      .map(r)
      .concat(
        (rides?.on ? ELSEWHERE : 0) |
          (ride ? RIDING : 0) |
          (wait?.ticket ? QUEUE : 0) |
          (doll ? FALLEN : 0) |
          (me.air ? AIR : 0) |
          (me.tuck ? TUCK : 0) |
          (photo ? PHOTO : 0) |
          (me.trick && !doll && !ride && !wait && !rides?.on ? TRICK | shapeBits(me.trick.shape) : 0) |
          (doll?.bumped && doll.age < 1.5 ? HIT : 0) |
          (balls.mine.full && !doll ? BALL : 0) |
          (clash.mayFall() ? OPEN : 0) |
          (clash.mayBall() ? OPENBALL : 0) |
          (me.afoot && !doll && !ride && !wait && !rides?.on ? FOOT : 0) |
          (me.rocket ? ROCKETS : 0) |
          (me.rocket && me.blast > 0.3 && !doll ? BLAST : 0) |
          (me.rope?.on && !doll && !ride && !wait && !rides?.on ? ROPE : 0) |
          ((me.air ? me.reach > 0.35 : me.plough > 0.35) && !doll && !ride && !wait && !rides?.on ? PLOUGH : 0) |
          (ride || wait || rides?.on || me.trick || !me.pace ? 0 : me.pace > 0 ? LEFT : RIGHT),
      ),
  )
}
// A friend in a queue does not say how far they are in their stride, so that comes from how far they get. Nobody walks that fast on the way
// in and on the way off, where they glide.
// `gear` is how much of what they ride is in their hands.
function onFoot(f, p, last, dt, gear = 0) {
  const gone = Math.min(0.3, Math.hypot(p.x - last.x, p.z - last.z)),
    glides = gone > 3.9 * dt && gone < 9 * dt
  f.steps += gone / 1.6
  f.push = mix(f.push || 0, gone > 0.004 && !glides ? 1 : 0, 0.12)
  f.foot = mix(f.foot ?? 1, glides ? 0 : 1, 0.12)
  return { crouch: 0.08, walk: f.foot, pole: f.push, stride: f.steps, carry: gear }
}
// Somebody who has taken off what they ride, or is about to: `foot` is how much of it is in their hands. They are upright, however steep it is.
// `plumb` is how upright they were on their skis, which across a hill is never less than 0.8.
function strolls(o, p, n, yaw, { foot, stride, pole, speed, plumb }) {
  const [ahead, left] = slopes([n.x, n.y, n.z], yaw)
  stand(o, p, V(0, 1, 0), yaw)
  o.pose({ crouch: 0.1, carry: foot, stride, pole, plumb: mix(Math.max(0.8, plumb), 1, smooth(0, 0.1, foot)), ground: { ahead, left, long: gait(ahead, speed) } })
}
// Somebody on a rope faces the wall that they go down. `n` is how the ground lies under them, `stake` where the rope is tied, `on` how far they have leant
// back into it and `off` how far they are off the wall. Whoever draws the ropes hears of this one.
const hanging = []
function dangles(o, p, n, yaw, { stake: [x, z], on, off, rise, stride, pole, long = LONG }) {
  const [ahead, left] = slopes([n.x, n.y, n.z], yaw)
  rise ??= clamp(ahead, 0, 4)
  const out = off / Math.hypot(1, rise),
    f = V(Math.sin(yaw), 0, Math.cos(yaw)),
    at = p.clone().addScaledVector(f, -out * rise).setY(p.y + out),
    tied = tiedAt(rise),
    from = at.clone().addScaledVector(f, tied.z).setY(at.y + tied.y),
    to = V(x, world.height(x, z) + 0.4, z).sub(from),
    away = to.length()
  if (away < 1) to.set(0, 1, 0).addScaledVector(f, 0.6) // it hangs loose beside the stake
  stand(o, at, V(0, 1, 0), yaw)
  o.pose({ carry: 1, stride, pole, ground: { ahead: clamp(ahead, -1, 1), left: clamp(left, -1, 1), long: 1 }, rope: { on, off, rise, to: [to.x * f.z - to.z * f.x, to.y, to.x * f.x + to.z * f.z] } })
  if (on > 0.3) hanging.push({ stake: [x, z], tied: from.toArray(), below: long - away, yaw: yaw + Math.PI })
}
// Whoever stands still on their skis is upright too, and not square to the snow. Across the hill their `roll` sees to that already, so then only
// what goes up or down in front of them is left.
function plumbed(n, yaw, plumb, rolled = true) {
  if (plumb < 0.01) return
  const [ahead, left] = slopes([n.x, n.y, n.z], yaw)
  return { plumb, ground: { ahead, left: rolled ? 0 : left } }
}
// How fast a friend goes who has come this far since the last picture. Whoever was put elsewhere, or whose reports were held up for a
// moment, has not skied there, and must not run into anybody with that speed.
const pace = (way, dt) => (way.length() > 20 ? way.set(0, 0, 0) : way.divideScalar(Math.max(dt, 0.001)).clampLength(0, 60))
// Nobody sends which keys they press, so their turns are seen from how they lean.
const planting = (f, x, z, lean, flags, pole, dt) =>
  plant((f.plants ??= newPlants()), { x, z, speed: f.v.length(), turn: -lean * 2.5, free: !(flags & (AIR | TRICK | TUCK | PLOUGH | LEFT | RIGHT)) && pole < 0.3 }, world.height, dt)
function showFriends(now, dt) {
  for (const f of friends.values()) {
    if (!f.reports.length) {
      f.tag.hidden = true
      continue
    }
    const [x, y, z, yaw, crouch, lean, roll, stride, pole, flags] = between(f.reports, now),
      p = V(x, y, z),
      last = f.p || p
    let pushing
    const chair = onChair(f)
    const place = chair && onSeat(lift.chairs[chair.i], chair.seat)
    if (chair) p.copy(place.p)
    const seat = flags & ELSEWHERE ? rides?.friend(f.id, f.reports.at(-1).s.slice(4, 9), f.o) : false
    f.o.visible = seat !== null
    if (seat) p.copy(f.o.position)
    else if (flags & ELSEWHERE) {
      stand(f.o, p, V(0, 1, 0), yaw)
      f.o.pose(onFoot(f, p, last, dt, rides?.gearOf(f.reports.at(-1).s.slice(4, 9))))
    } else if (flags & FALLEN) {
      if (!f.doll) f.doll = ragdoll(f.o, (f.v || V()).clone().clampLength(0, 30), world, false, 0, flags & HIT ? 0.4 : 0)
      f.doll.hip.lerp(p, ease(1.2, dt))
      f.late = Math.min((f.late || 0) + dt, 0.05)
      for (; f.late > 1 / 120; f.late -= 1 / 120) f.doll.step(1 / 120)
      f.doll.draw(f.late * 120)
    } else {
      f.doll = null
      f.v = (f.v || V()).lerp(pace(p.clone().sub(last), dt), ease(13, dt))
      f.skid += ((flags & AIR ? 0 : turned(x, z, yaw, f.v.length())) - f.skid) * ease(8, dt)
      f.spread = (f.spread || 0) + ((flags & PLOUGH && !(flags & AIR) ? 0.8 : 0) - (f.spread || 0)) * ease(8, dt)
      f.reach = (f.reach || 0) + ((flags & PLOUGH && flags & AIR && !(flags & TRICK) ? 1 : 0) - (f.reach || 0)) * ease(8, dt)
      pushing = skis(V(...world.normal(x, z)), yaw, f.v.length(), 0)
      const back = f.v.lengthSq() > 9 && f.v.x * Math.sin(yaw) + f.v.z * Math.cos(yaw) < 0
      f.glance = (f.glance || 0) + ((back && !(flags & (AIR | TRICK)) ? 1 : 0) - (f.glance || 0)) * ease(5, dt)
      f.lift += ((flags & AIR && flags & TUCK ? 0.42 : 0) - f.lift) * ease(10, dt)
      // How deep they are in the snow follows from where they are and how fast they go, so nobody has to send it.
      f.sink += ((flags & (AIR | QUEUE) || chair ? 0 : (flags & FOOT ? sunk(wadeAt(world, x, z), 0) * 0.6 : sunk(deepAt(world, x, z), f.v.length()))) - f.sink) * ease(5, dt)
      // Everybody takes as long for it, so it is enough to know that they do.
      f.gear = clamp((f.gear || 0) + (flags & FOOT ? dt : -dt) / W.GEAR, 0, 1)
      f.still = mix(f.still ?? 1, flags & (AIR | QUEUE | TRICK) || pole > 0.3 ? 0 : 1 - smooth(0.2, 0.9, f.v.length()), ease(3, dt))
      f.hangs = clamp((f.hangs || 0) + (flags & ROPE ? dt : -9 * dt), 0, 1)
      if (flags & ROPE && f.gear === 1 && !chair) dangles(f.o, p, V(...world.normal(x, z)), yaw, { stake: [x + crouch, z + lean], on: f.hangs, off: roll, stride, pole })
      else if (f.gear && !chair) strolls(f.o, p.clone().add(V(0, -f.sink, 0)), V(...world.normal(x, z)), yaw, { foot: f.gear, stride, pole: flags & FOOT ? pole : 0, speed: f.v.length(), plumb: f.still })
      else if (chair) {
        f.o.position.copy(p)
        f.o.rotation.set(0, Math.PI, 0)
        f.o.pose({ sit: place.sit })
      } else if (flags & PHOTO) {
        stand(f.o, p, V(...world.normal(x, z)), yaw)
        f.o.pose({ crouch: 0.08, ...plumbed(V(...world.normal(x, z)), yaw, 1, false) })
      } else {
        // Nobody sends how fast they turn over, so that follows from how far they have come since the last picture.
        const turns = flags & TRICK && f.turns && dt > 0.001 ? { flip: (stride - f.turns.at) / dt, spin: Math.atan2(Math.sin(yaw - f.turns.yaw), Math.cos(yaw - f.turns.yaw)) / dt } : { flip: 0, spin: 0 },
          turning = gather((f.look ??= { grab: 0, grip: 1 }), flags & TRICK ? { flip: { at: stride, way: Math.abs(turns.flip) > 2 ? 1 : 0 }, spin: { rate: Math.abs(turns.spin) > 2.5 ? turns.spin : 0 } } : null, dt),
          spot = p.clone().add(V(0, f.lift - f.sink, 0)),
          up = flags & AIR ? V(0, 1, 0.1).normalize() : V(...world.normal(x, z))
        f.turns = flags & TRICK ? { at: stride, yaw } : null
        if (flags & AIR) leansOver(spot, up, f.v, turning.whirl)
        stand(
          f.o,
          spot,
          up,
          yaw,
          roll,
          flags & TRICK ? { flip: whipped({ at: stride }) } : undefined,
        )
        holds(f.look, flags & TRICK ? shapeOf(flags) : 0, dt)
        f.o.pose(
          flags & QUEUE
            ? onFoot(f, p, last, dt)
            : {
                arm: flags & TRICK ? undefined : balls.armOf(f),
                plants: f.o.kind === 'ski' ? planting(f, x, z, lean, flags, pole, dt) : undefined,
                crouch,
                lean,
                roll: flags & TRICK ? 0 : roll,
                air: flags & AIR ? 1 : 0,
                stride,
                pole: flags & (LEFT | RIGHT) ? 0 : pole,
                ...pushing,
                astern: pole && !back && f.v.x * Math.sin(yaw) + f.v.z * Math.cos(yaw) < -0.5 ? 1 : 0,
                time: now / 1000,
                ...f.look,
                pace: flags & LEFT ? pole : flags & RIGHT ? -pole : 0,
                ...plumbed(V(...world.normal(x, z)), yaw, f.still),
                skid: f.skid,
                spread: back ? -f.spread : f.spread,
                reach: f.reach,
                glance: f.glance < 0.01 ? 0 : f.glance,
                brake: f.o.kind === 'board' ? clamp(Math.abs(Math.sin(f.skid)) * 1.5 - 0.7, 0, 1) : 0,
              },
        )
      }
    }
    if (f.rocket && !chair && !f.doll) {
      f.push = (f.push || 0) + ((flags & BLAST ? 1 : 0) - (f.push || 0)) * ease(8, dt)
      f.blaze ??= newBlaze()
      fire.trail(f.blaze, x, z, f.push, y - world.height(x, z))
      f.o.updateMatrixWorld()
      if (f.v) fire.burn(f.blaze, f.o, f.v, f.push, dt, p.distanceTo(cam.position))
    }
    f.taking = !!(flags & PHOTO)
    f.air = !!(flags & AIR)
    if (chair || flags & (AIR | FALLEN | QUEUE | ELSEWHERE) || p.distanceTo(cam.position) > 200) offSnow(f.trail), noPushes(f.pushes)
    else if (f.v.lengthSq() > 1) {
      const heading = Math.atan2(f.v.x, f.v.z),
        slide = Math.atan2(Math.sin(yaw - heading), Math.cos(yaw - heading)),
        deep = (flags & FOOT ? wadeAt : deepAt)(world, x, z),
        off = { x, z, way: [f.v.x, f.v.z], stride, pole: flags & (LEFT | RIGHT) ? 0 : pole, ...pushing, slide, goofy: f.o.goofy, snow: { deep, firm: givesAt(x, z) } }
      if (flags & FOOT) {
        offSnow(f.trail)
        if (stony(world, x, z)) noPushes(f.pushes)
        else pushes(f.pushes, 'foot', off, PIECE / 2, others.put, snowTime, mix(LASTS.piste, LASTS.powder, deep))
      } else if (pushes(f.pushes, f.o.kind, off, PIECE / 2, others.put, snowTime, mix(LASTS.piste, LASTS.powder, deep))) offSnow(f.trail)
      else track(f.trail, f.o.kind, x, z, f.v.x, f.v.z, slide, f.spread, -lean, snowTime, true)
    }
    f.p = p
    f.at = p.clone().add(V(0, 2.3, 0))
  }
  point()
}
// Every player has a name over their head. When they are out of sight, it waits at the edge and points to them.
function point() {
  const side = 14,
    top = 120,
    low = page.high - 190,
    taken = [],
    from = doll ? doll.hip : me.p,
    near = [...friends.values()]
      .filter((f) => f.at && f.reports.length)
      .sort((a, b) => a.at.distanceTo(from) - b.at.distanceTo(from))
  for (const f of near) hang(f.tag, f.at, f.taking ? ' takes a photo' : '')
  // So has whatever a job that you took on asks you to go to. Nothing else hangs in the picture: whoever explores finds their own way.
  const now = errands.marks()
  for (const m of now) {
    if (!marked.has(m.id)) marked.set(m.id, tag(m.name))
    const o = marked.get(m.id)
    if (o.firstChild.textContent !== m.name) o.firstChild.textContent = m.name
    hang(o, V(m.x, world.height(m.x, m.z) + m.up, m.z), '', 'goal ')
  }
  for (const [id, o] of marked) if (!now.some((m) => m.id === id)) o.hidden = true
  function hang(o, at, more, kind = '') {
    const eye = at.clone().applyMatrix4(cam.matrixWorldInverse),
      q = at.clone().project(cam),
      ahead = eye.z < -0.5,
      seen = ahead && Math.abs(q.x) < 1 && Math.abs(q.y) < 1,
      way = seen ? 0 : Math.sign(ahead ? q.x : eye.x) || 1,
      far = Math.round(at.distanceTo(from) / 10) * 10
    let x = (q.x * 0.5 + 0.5) * page.wide,
      y = (0.5 - q.y * 0.5) * page.high
    if (!seen) {
      x = way < 0 ? side : page.wide - side
      y = clamp(ahead ? y : page.high / 2, top, low)
      while (taken.some((t) => t.way === way && Math.abs(t.y - y) < 40)) y += 40
      taken.push({ way, y })
    } else if (kind) y = clamp(y, Math.max(100, roof), low)
    o.hidden = false
    o.className = kind + (way < 0 ? 'left' : way ? 'right' : '')
    o.lastChild.textContent = (far < 50 ? '' : far < 1000 ? `${far} m` : `${(far / 1000).toFixed(1)} km`) + more
    o.style.transform = `translate(${x}px,${y}px) translate(${way < 0 ? 0 : way ? -100 : -50}%,-100%)`
  }
}
const marked = new Map() // the names that hang over what a job is about

/* ---------- the words and the keys ---------- */
// The lessons show how to move. How to look round is only said, once they are over.
const looking = () =>
  pad.on
    ? signed(HINTS.lookPad, pad.names, { look: input.sign('view'), photo: input.sign('photo') })
    : touch.on
      ? HINTS.lookTouch
      : fill(HINTS.lookKeys, { how: settings.get('camera.mouse') ? HINTS.mouse : HINTS.arrows })
let lessons = null,
  primer = null // the pages with the controls, before the first run
// Shows the controls while the skier waits. The lessons come after it, but not for whoever skips it.
async function introduce() {
  const { primer: show } = await import('./primer.js')
  pause.close()
  letGo()
  primer = show({
    kind: hero.kind,
    end(skipped) {
      primer = null
      finished(undefined, PRIMER)
      if (skipped) {
        finished()
        lessons?.close()
      }
      setOff()
      moveOn()
      teach().catch(noLessons)
    },
  })
  if (still()) standStill()
}
const noLessons = (e) => console.warn('The game is playing without its lessons:', e.message)
const teach = async () => {
  if (TEST || lessons || !wanted()) return
  const { teacher } = await import('./teacher.js')
  lessons = teacher(() => {
    lessons = null
    tell(looking())
  })
}
let said = '',
  roof = 0, // on a tablet the words are at the top, and what hangs over a place stays below them
  intro = 0,
  notice = { text: '', until: 0 }
// While the world stands still its clock does too, and moveOn() adds all of that time. So it counts from when that began, or words that came late in
// a long break would stay for as long as the break had been.
const tell = (text, ms = 7e3) => (notice = { text, until: (stopped || performance.now()) + ms })
const untell = (text) => notice.text === text && (notice = { text: '', until: 0 })
for (const back of ['keydown', 'pointerdown']) addEventListener(back, () => notice.until === Infinity && tell(notice.text), true)
const say = (h) => {
  if (h) h = input.words(h)
  if (h === said) return
  said = h
  const o = $('#say')
  if (h) o.innerHTML = h
  o.style.opacity = h ? 1 : 0
  roof = h && touch.on && o.offsetTop < page.high / 2 ? o.offsetTop + o.offsetHeight + 42 : 0
}
const atLift = () => built && Math.hypot(me.p.x - queue.MOUTH.x, me.p.z - queue.MOUTH.z) < 45
function hint(sec) {
  const other = rides?.hint(me)
  if (heli.hands && performance.now() > notice.until)
    return touch.on
      ? ''
      : pad.on
        ? signed(HELICOPTER.pad, pad.names)
        : HELICOPTER.keys
  if (heli.on) return performance.now() < notice.until ? notice.text : touch.on ? '' : HINTS.skipFlight
  if (rides?.on) return touch.on && rides.riding ? '' : other
  if (ride) return touch.on ? '' : HINTS.skipLift
  if (plunges()) return input.has('skipFall') && !touch.on && !race.on ? HINTS.skipFall : ''
  if (dead) return ''
  if (doll?.iced) return HINTS.ice
  if (doll?.rock && doll.age < 4) return HINTS.rock
  if (doll?.railed && doll.age < 4) return doll.railed === 'train' ? HINTS.train : HINTS.rails
  if (doll?.words && doll.age < 2.6) return doll.words
  if (doll) return canRise() && !touch.on ? HINTS.getUp : ''
  if (wait) return wait.hint
  if (performance.now() < ahead) return `<b>${HINTS.cliffAhead}</b>`
  if (performance.now() - late < 1500) return HINTS.loading
  const o = offered(),
    press = o ? fill(HINTS.press, { what: o.words }) : ''
  if (race.holds) return touch.on ? '' : (race.hint ?? HINTS.start)
  if (performance.now() < notice.until) return o?.rank && !touch.on ? `${notice.text}${/[.!?]$/.test(notice.text) ? '' : '.'} ${press}` : notice.text
  if (race.on || (race.told && touch.on)) return '' // the card with the time is where the words would be
  if (inGap()) return `${HINTS.crevasse} ${touch.on ? '' : press}`
  // The helicopter can be called from anywhere, so what is right in front of them comes before it.
  if (me.rope) {
    if (me.rope.on < 1 || ropeSaid > 14) return ''
    return touch.on ? HINTS.rope.touch : pad.on ? signed(HINTS.rope.pad, pad.names) : HINTS.rope.keys
  }
  if (o?.id === 'rope' && !me.afoot && !touch.on) return `${press}${HINTS.orWalk}`
  if (!(o?.rank >= 0) && o?.id !== 'rope') {
    if (me.afoot && me.foot === 1 && mayPutOn(me, world)) return touch.on ? '' : HINTS.rideOn[hero.kind]
    if (rocks()) return HINTS.walk[hero.kind]
  }
  if (o && !touch.on) return press
  if (atLift() && !clock.liftOpen(sec, HOURS)) return night.shutWords(sec, HOURS)
  if (other) return other
  if (pad.on && silent() && performance.now() < intro) return hand ? HINTS.soundTouch : HINTS.soundClick
  return TEST ? '' : night.lastCall(sec)
}
/* ---------- the rocket skis ---------- */
// They hover somewhere on every mountain. Whoever finds them takes their own skis off there and puts these on, and from then on they have
// them whenever they are on that mountain, see rocketry.js. In a timed run everybody is on their own skis.
const { rockets: hides } = await brought,
  rockets = (() => {
    const { id, name } = area(),
      kept = () => load('rockets')[id], // 1 while they wear them, and 2 when they have found them and go without
      blaze = newBlaze(),
      pair = hides && hidden(scene, world, fire, hides),
      gear = () => dyes(worn)[3]
    let had = kept(),
      swap = '', // what they put on: 'rockets' or 'own'
      fresh = false // whether they have only found them now
    pair?.show(!had)
    // What is on their feet follows from what they have chosen, and from the race.
    const suit = () => {
      const on = had === 1 && !race.on
      if (!!me.rocket === on || doll || me.air) return
      me.rocket = on
      wear(laid || worn)
    }
    const keep = (v) => {
      had = v
      save('rockets', { ...load('rockets'), [id]: v })
    }
    const change = (to) => {
      if (swap) return
      if (!walks(me)) {
        if (me.air || me.v.length() > 3.5) return tell(ROCKET_TEXT.slow, 4000)
        me.v.set(0, 0, 0)
        takeOff(me)
      }
      swap = to
    }
    const self = {
      get found() {
        return !!had
      },
      get on() {
        return had === 1
      },
      get swap() {
        return swap
      },
      pair,
      change: () => change(had === 1 ? 'own' : 'rockets'),
      arm: () => input.add('rocket', { when: () => !!me.rocket && onSkis() && !walks(me) && !race.on }),
      take() {
        fresh = !had
        change('rockets')
      },
      step(dt) {
        // Whoever is knocked over in the middle of it, or carried off, has what they were about to put on.
        const torn = swap && (!onSkis() || !walks(me))
        if (swap && (torn || me.foot === 1)) {
          keep(swap === 'rockets' ? 1 : 2)
          if (swap === 'rockets') self.arm()
          suit()
          if (fresh) pair?.show(false, gear())
          clatter(0.2)
          if (me.afoot && (torn || mayPutOn(me, world))) putOn(me)
          swap = ''
          if (fresh) {
            fresh = false
            chime()
            trek.tell.show({ size: 'full', over: ROCKET_TEXT.over, name: ROCKET_TEXT.name, under: fill(ROCKET_TEXT.under, { mountain: name.replace(/^The /, 'the ') }), colour: [226, 62, 16] })
            tell(ROCKET_TEXT.how, 14000)
          }
        }
        suit()
        pair?.step(snowTime, dt, cam.position)
        if (!me.rocket || ride || rides?.on || heli.on) return void (blaze.last = null)
        const { x, y, z } = doll ? doll.hip : me.p,
          power = doll ? 0 : me.blast
        fire.trail(blaze, x, z, power, y - world.height(x, z))
        if (doll || !hero.visible) return
        hero.updateMatrixWorld()
        fire.burn(blaze, hero, me.v, power, dt, hero.position.distanceTo(cam.position))
      },
      loud: () => (me.rocket && !doll ? me.blast : 0),
      // The hidden pair can be heard before it is seen, by whoever comes near.
      hums: () => (pair?.there ? clamp(1 - Math.hypot(me.p.x - pair.x, me.p.z - pair.z) / 90, 0, 1) : 0),
    }
    if (pair)
      use.offer('rockets', {
        ...{ x: pair.x, z: pair.z, r: 6, fast: 3, rank: 2, words: ROCKET_TEXT.take, label: ROCKET_TEXT.takeButton },
        ...{ when: () => pair.there && !swap && onSkis() && !race.on && !me.air, act: self.take },
      })
    return self
  })()
/* ---------- walking ---------- */
// Whether somebody stands where the way on may be over rock. Nothing changes while they stand, so it is only looked at now and then.
let stands = { at: -1e9, is: false }
function rocks() {
  if (!onSkis() || waits() || race.on || !mayTakeOff(me) || me.v.length() > 0.8) return false
  const now = performance.now()
  if (now - stands.at > 400) stands = { at: now, is: byRock(me, world) }
  return stands.is
}
// Beside rock the button of a pad that uses things does it as well, unless there is something to use.
const padWalks = () => pad.on && rocks() && !(offered()?.rank >= 0) && offered()?.id !== 'rope'
// Going down on a rope, where nobody could walk. It is looked for now and then, and only while they stand still or walk.
let edge = { at: -1e9, wall: null }
function wallHere() {
  if (!onSkis() || waits() || race.on || inAir() || me.rope || (walks(me) ? me.foot < 1 : !mayTakeOff(me))) return null
  const now = performance.now()
  if (now - edge.at > 300) edge = { at: now, wall: overEdge(me, world) }
  return edge.wall
}
use.offer('rope', {
  ...{ fast: 3, rank: -0.2, when: () => !!wallHere(), words: ACTIONS.abseil, label: ACTIONS.abseilButton },
  act() {
    const wall = wallHere()
    if (!wall) return
    tie(me, wall)
    edge.at = -1e9
  },
})
let ropeSaid = 0 // for how long they have been told how it works
// What the keys, the stick or a thumb ask of somebody on a rope. Down on the screen is down the wall, and to the side is as they see it.
function lowering() {
  if (waits()) return {}
  const by = pad.on ? pad : touch.on ? touch : null,
    x = (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0) || by?.x || 0,
    y = (key.KeyS ? 1 : 0) - (key.KeyW ? 1 : 0) || (Math.abs(by?.y || 0) > 0.25 ? by.y : 0) || (pad.on ? (pad.forward ? 1 : 0) - (pad.back ? 1 : 0) : 0), // the right trigger is always the one that goes on
    view = seenFrom(),
    right = -Math.cos(view - me.rope.way) // whether the right of the screen is to the left of whoever looks down the wall
  return { down: clamp(y, -1, 1), side: Math.abs(x) < 0.25 ? 0 : clamp(x, -1, 1) * Math.sign(right || 1), kick: !!key.Space }
}
// The view comes round to look along the wall, or they would only see the top of their own head. It is another camera, so cuts.js hides the change.
let onRope = false,
  aside = 1 // the side of them that it is seen from
function ropeView() {
  const on = !!me.rope && me.foot === 1
  if (on === onRope) return
  onRope = on
  const { rope, p } = me,
    low = (yaw) => world.height(p.x - 7 * Math.sin(yaw), p.z - 7 * Math.cos(yaw))
  // From the side where the ground is lower, and more of the mountain can be seen.
  if (on) {
    const wall = rope.way + Math.PI
    aside = low(wall + 0.95) < low(wall - 0.95) ? 1 : -1
    rig.yaw = wall + 0.95 * aside
    // At the foot of it they see along it and a little out from it. With the wall behind the camera there would be no room for it.
  } else if (walks(me)) rig.yaw = me.yaw + 1.75 * aside
  Object.assign(rig, { on: false, turn: 0, gather: 0 })
  Object.assign(rig.look, { yaw: 0, up: 0 })
}
function stepOut() {
  if (rockets.swap) return // they are busy with their skis
  if (walks(me)) {
    // Whoever has only just begun with either of them may think again.
    if (!me.afoot) me.afoot = true
    else if (me.foot < 1 || mayPutOn(me, world)) putOn(me)
    else tell(HINTS.noSnow, 4000)
  } else if (mayTakeOff(me)) takeOff(me)
  else tell(HINTS.stopToWalk, 4000)
}
// Which way they want to walk: always the way that the keys, the stick or a thumb point on the screen, because the view does not turn with them.
function strolling() {
  if (waits() || rockets.swap) return { go: null, run: false }
  const by = pad.on ? pad : touch.on ? touch : null,
    x = (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0) || by?.x || 0,
    y = (key.KeyS ? 1 : 0) - (key.KeyW ? 1 : 0) || by?.y || (pad.on ? (pad.back ? 1 : 0) - (pad.forward ? 1 : 0) : 0), // its triggers go on and back as well
    far = Math.hypot(x, y)
  if (droning()) cam.getWorldDirection(gazes)
  const view = droning() ? Math.atan2(gazes.x, gazes.z) : rig.yaw + rig.look.yaw
  return {
    go: far < 0.2 ? null : { yaw: view - Math.atan2(x, -y), much: clamp(far * 1.2, 0.35, 1) },
    run: !!(key.ShiftLeft || key.ShiftRight || pad.sprint || (touch.on && far > 1.25)),
  }
}
const inField = (e) => e.target.tagName === 'INPUT'
addEventListener('keydown', (e) => {
  // The menu and the records listen for themselves, and say so when they have used a key.
  if (!playing || pause.on || primer || glass.on || errands.on || tale.on || board.holds || e.defaultPrevented || inField(e) || e.metaKey || e.ctrlKey) return
  const code = keys.code(e.code)
  if (!photo && bed?.key(code, e.repeat)) return
  if (photo) return photoKey(e, code)
  if (fate && !map) {
    if (code === 'KeyM' && !e.repeat) toggleMap()
    else if (fate.key(code)) e.preventDefault()
    else if (code === 'Escape' && !e.repeat) pause.open()
    return
  }
  if (map) {
    if (/KeyM|Escape/.test(code) && !e.repeat) toggleMap()
    return
  }
  if (code === 'Escape') return void (e.repeat || press(code))
  if (code === 'Tab' && (e.shiftKey || e.altKey)) return // the browser goes back to the button before
  if (/Arrow|Space|Tab/.test(code) || e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  press(keys.press(e.code))
  if (!hand) mouselook.take()
})
const from = {} // what the skier was doing when each of the keys went down
// Whatever is pressed comes here as the key that the game was made with, also from a thumb or a pad. The first who can use it has it.
function press(code) {
  if (!code) return
  if (input.taken) return void input.run(code)
  if (rides?.press(code)) return
  // One press never does two things.
  if (code === 'KeyE' && ride) return void (ride.done = true)
  if (code === 'KeyE' && race.press()) return
  key[code] = true
  from[code] = mode()
  if (input.run(code, mode())) return
  if (code === 'Space' && canRise()) {
    getUp()
    key.Space = false
  }
  if (code === 'Escape') pause.open()
  if (code === 'KeyM') toggleMap()
  if (code === 'KeyN') quiet()
}
const quiet = () => settings.set('sound.on', !settings.get('sound.on'))
const release = (code) => {
  key[code] = false
  input.over(code)
}
// What E would do here, besides the lift.
const offered = () =>
  ride || wait || doll || dead || rides?.on || me.air || waits() || travelling || leaving ? null : use.near(me.p, me.v.length())
const touch = thumbs({ press, release }),
  icons = row({ press, release })
// Lets go of everything, or somebody who opens the menu in a turn would still be turning after it.
function letGo() {
  for (const k in key) if (key[k]) release(k)
  touch.drop()
  pad.drop()
}
const inAir = () => me.air && me.airTime > 0.12 && !doll && !ride && !wait && !rides?.on
// What the skier is doing, by the names in input.js, where the buttons for each of them are.
const mode = () =>
  input.taken?.mode ??
  (ride || rides?.skips ? 'ride' : race.holds ? 'countdown' : plunges() ? 'falling' : dead ? 'dead' : wait || rides?.on ? 'queue' : doll ? 'fallen' : inAir() ? 'air' : me.rope ? 'rope' : walks(me) ? 'foot' : 'snow')
const doing = () => ({ mode: mode(), rise: canRise(), kept: !!me.kept?.tuck, rock: touch.on && rocks() })
input.now = doing
// Whoever picks up something else lets go of what they had.
input.heard(() => {
  for (const k in key) if (key[k]) release(k)
  if (notice.until === Infinity) tell(notice.text)
  if (pad.on) untell(HINTS.padGone) // it is back
  // An iPad keeps the bumpers and the triggers of a pad to itself for as long as a page fills the screen.
  if (pad.on && hand && document.fullscreenElement && /Mac|iPad/.test(navigator.userAgent)) {
    shrunk = true
    document.exitFullscreen().catch(() => {})
  }
})
let shrunk = false // whether the game itself has left the full screen
pad.gone(() => {
  if (!playing) return
  tell(HINTS.padGone)
  if (!net && !waits(false)) pause.open()
})
// What the keys, and the thumbs or a game pad, ask for between them.
let flick = '' // what a game pad has asked for with its button
const again = { side: 0, at: -1e9 } // and which way that was and when, because the same button soon after it makes more of the turn
const turning = { dir: 0, held: 0 },
  tap = { held: '', last: '', at: 0, time: 0 }
const NO_WISH = steer(0, 0),
  round = { held: '', last: '', at: 0, time: 0 } // the same for forward, which turns them round in the air
const gazes = new THREE.Vector3(),
  // The drone looks where it likes, so nobody has one whose view is to stay as it is.
  droning = () => view.now === 'drone' && !settings.get('camera.calm')
const gaze = () => {
  if (droning()) cam.getWorldDirection(gazes)
  return droning() ? Math.atan2(gazes.x, gazes.z) : rig.yaw + rig.look.yaw
}
// Whether a push means a way on the screen. A thumb always does, and the keys and the stick of a pad do unless the player would rather turn to their
// own left and right.
const onScreen = () => touch.on || settings.get('controls.steering') === 'camera'
// The push that is going on, see `pushTo`. `by` is how far the view has come round since it began, without what the player turned it, because on a run
// it may turn a corner. The push goes on meaning the way that it did.
const pushing = newPush(),
  leant = { x: 0, y: 0 }
let took = null, // where the push was when they left the snow, until it moves
  flew = null // and where the stick of a pad was in a trick, until they have come down and it moves
// Whether the player pushes to a side or back on the screen. The view may not come round behind them meanwhile, or the way that they are turning to would
// go on round with it, and so would they.
const sideways = () => pushing.side !== 0
// What the keys, a thumb or the stick of a pad ask for, all in the same way. Without an answer the keys and the stick do what they do by themselves.
function onTheScreen(dt) {
  const keys = !pad.on && !touch.on,
    raw = keys ? { x: (key.KeyD ? 1 : 0) - (key.KeyA ? 1 : 0), y: (key.KeyS ? 1 : 0) - (key.KeyW ? 1 : 0) } : pad.on ? pad : touch,
    { x, y } = raw
  if (me.air) {
    pushing.side = sideOf(x, y)
    flew = pad.on && me.trick ? { x, y } : null
    leant.x = leant.y = 0
    if (!me.kept?.asks && stays(took, x, y)) return { ...NO_WISH, x, y, forward: pad.on && pad.go, back: pad.on && pad.brake, sprint: raw.sprint }
    return (took = null)
  }
  took = { x, y }
  // Whoever has pulled the stick for a trick has not let go of it yet when they come down, and does not mean to turn round there.
  if (flew && pad.on && me.time - me.landed < 0.5 && Math.hypot(x, y) > 0.3 && stays(flew, x, y)) return { ...NO_WISH, x, y, forward: pad.go, back: pad.brake, sprint: raw.sprint }
  flew = null
  // S brakes at once, and A or D with it all the way.
  if (keys) lean(leant, x, y, dt)
  const push = keys ? (y > 0 ? { x: x * Math.SQRT1_2, y: x ? Math.SQRT1_2 : 1 } : leant) : { x, y, brake: pad.on && pad.brake, on: pad.on && pad.go },
    way = gaze()
  if (droning()) pushing.by = 0
  const to = pushTo(pushing, push, way, leads(me), { speed: me.v.length(), dt, climbs: !wait && !rides?.on })
  // A tap of a key stays on the edges, and only one that is held ends in a skid.
  if (keys && !to.back) {
    const most = Math.abs(pressFor(turning, Math.sign(to.turn), !!key.KeyW, dt))
    to.turn = clamp(to.turn, -most, most)
  }
  return { ...to, back: to.back || (pad.on && pad.leaves), x, y, sprint: raw.sprint }
}
// The left of the screen is on the right of whoever comes towards the camera, and then this is -1.
const turnedTo = () => (onScreen() && !me.air && Math.cos(leads(me) - gaze()) < 0 ? -1 : 1)
function asked(dt = 0) {
  if (waits()) {
    Object.assign(pushing, newPush())
    return { turn: 0, forward: false, back: false, tuck: false, grab: false, shape: false, sprint: false, quick: '' }
  }
  if (!onScreen()) Object.assign(pushing, newPush())
  const to = onScreen() ? onTheScreen(dt) : null,
    thumb = to || (pad.on ? pad : touch),
    back = to ? to.back : !!key.KeyS || thumb.back,
    side = (key.KeyA ? 1 : 0) - (key.KeyD ? 1 : 0),
    now = flick,
    // `tapped` only knows back, so this is told of forward as if it were that. It listens on the snow as well, or a key that has been
    // held since then would count as the first push.
    // The stick of a pad flips them in the air, so there it is a trigger.
    push = pad.on ? +pad.go : touch.on ? -touch.y : 0,
    about = !!tapped(round, 0, Math.max(key.KeyW ? 1 : 0, push), dt, pad.on || touch.on ? SOON.stick : SOON.keys) && me.air,
    // The same key grabs a ski in the air, and that is not yet a wish to skate off once they are down.
    grab = !!(key.ShiftLeft || key.ShiftRight),
    fresh = (k) => key[k] && from[k] !== 'air',
    // A thumb that pushes on for a moment skates off by itself.
    dash = touch.on && me.since.forward > 0.6 && me.v.length() < 9,
    sprint = !!(thumb.sprint || (dash && thumb.forward) || fresh('ShiftLeft') || fresh('ShiftRight')) && !me.air && !me.gripped
  if (dt) flick = ''
  // Two taps to the left are the left of the screen as well.
  const over = to ? turnedTo() : 1,
    taps = touch.on
      ? // A thumb that comes back for another push does not mean a flick, but nobody pushes three times without meaning it.
        tapped(tap, -touch.x, touch.y, dt, SOON.stick).match(/^hard.*/)?.[0]
      : pad.on
        ? tapped(tap, side || -thumb.x, key.KeyS ? 1 : thumb.y, dt, SOON.stick)
        : tapped(tap, side, key.KeyS ? 1 : 0, dt, SOON.keys),
    quick = (over < 0 ? taps?.replace(/left|right/, (way) => (way === 'left' ? 'right' : 'left')) : taps) || now
  return {
    turn: to ? to.turn : thumb.turn || pressFor(turning, side, !!key.KeyW, dt),
    sprint,
    face: loose && !droning() ? rig.yaw + rig.look.yaw : undefined,
    forward: ((!to && !!key.KeyW) || thumb.forward || (sprint && !thumb.round)) && !((pad.on || touch.on || to) && back),
    back,
    round: !!thumb.round,
    aimed: !!thumb.aimed,
    about,
    // In the air the stick of a pad flips and spins them by itself, and its triggers say how far they fly.
    ...(pad.on && { stick: whirls(pad), further: pad.go, sooner: pad.brake }),
    tuck: !!key.Space,
    rocket: !!me.rocket && !!key.KeyZ,
    grab,
    shape: !!key.KeyQ,
    quick,
  }
}
// Dragging looks round. The view goes back to the way ahead once you are moving.
const canvas = $('#c')
let hold = null
const swing = { yaw: 1, up: 1 } // how fast the player likes the camera to turn. Less than nothing is the other way round
settings.on(['camera.speed', 'camera.invert', 'camera.mirror'], () => {
  const fast = settings.get('camera.speed') / 100
  swing.yaw = settings.get('camera.mirror') ? -fast : fast
  swing.up = settings.get('camera.invert') ? -fast : fast
})
const turnView = (yaw, up) => view.turn(yaw) || drag(rig, yaw, up)
// The mouse looks round by itself, unless something with buttons is in front of the game.
const mouselook = mouse(canvas, {
  may: () => playing && settings.get('camera.mouse') && !photo && (!waits(false) || (!!heli.hands && !map && !pause.on && !leaving)) && !board?.on && !rides?.asks,
  turn: (x, y) => turnView(-x * 0.003 * swing.yaw, y * 0.0024 * swing.up),
  // Friends play on while one of them is in another window, and so does the game.
  out: () => (document.hasFocus() || !net) && pause.open(),
})
canvas.onpointerdown = (e) => {
  if (!playing || hold || mouselook.on) return
  canvas.setPointerCapture(e.pointerId)
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY }
  rig.look.held = true
}
// The click that gives the mouse to the game does nothing else, and the ones after it throw.
canvas.onclick = (e) => {
  if (mouselook.on) balls.mine.how === 'hold' && press('KeyF')
  else if (e.pointerType !== 'touch') mouselook.take()
}
canvas.onpointermove = (e) => {
  if (e.pointerId !== hold?.id || mouselook.on) return
  turnView((hold.x - e.clientX) * 0.005 * swing.yaw, (e.clientY - hold.y) * 0.004 * swing.up)
  hold.x = e.clientX
  hold.y = e.clientY
}
canvas.onpointerup = canvas.onpointercancel = (e) => {
  if (e.pointerId !== hold?.id) return
  hold = null
  rig.look.held = false
}
addEventListener('keyup', (e) => release(keys.release(e.code)))
addEventListener('blur', letGo)
// The map of the mountain. Any place on it can be chosen, and you wait where you are until it is closed. A lift goes on, and so does
// the day.
let map = null,
  dropping = false, // whether it is there to choose where the helicopter goes
  chart = null // what is ready for it, see `keep` in model.js. A phone has no room for that
const credit = $('#model small').textContent // the page lets go of the model once play begins
// The same model for the helicopter. All of it can be seen, whatever has been found, and it can be put down anywhere.
function dropMap() {
  if (map) toggleMap()
  dropping = true
  toggleMap()
  dropping = false
}
function toggleMap() {
  if (TEST) return // there is none
  if (map) {
    const { el, model, shut } = map
    map = null
    shut()
    el.inert = true
    el.style.opacity = 0
    last = performance.now()
    // A phone has no room for two mountains for longer than it must.
    if (hand) model?.free()
    else model?.hide()
    setTimeout(() => {
      el.remove()
      if (!hand) model?.free()
    }, 350)
    fate?.focus()
    return
  }
  closePhoto()
  letGo()
  noRecords()
  const el = document.createElement('div'),
    stage = document.createElement('div'),
    row = document.createElement('p'),
    drop = dropping,
    card = chart?.card,
    mine = (map = { el, model: null, covers: false })
  mine.shut = pad.screen({
    stops: () => [...(drop && !trip.el.hidden ? [trip.button, trip.other] : []), ...row.children],
    ...(drop && { roam: (x, y) => mine.model?.roam(x, y) }),
    back: toggleMap,
    look: (x, y, nearer) => mine.model?.spin(-x, y, nearer),
    jump: (x, y) => !!mine.model?.jump(x, y),
    also: { view: toggleMap, y: () => goTo(lastTop()) },
  })
  el.id = 'map'
  stage.className = 'model'
  stage.append(card?.canvas || document.createElement('canvas'), Object.assign(document.createElement('small'), { textContent: credit }))
  const trip = tripCard({
    go: goTo,
    ...(drop && { fly: flyTo }),
    facts: (p) => ({
      height: WIDE ? world.about.base + world.height(p.x, p.z) : 0,
      runs: p.free ? [] : runsFrom([...world.runs, ...(world.downs || [])], p),
      note: p.free && steep(world.coarse || world.height, p.x, p.z) > 0.7 && HELICOPTER.steep,
    }),
  })
  for (const [icon, text, f] of [
    ['back', dead ? MAP.backFallen : MAP.back, toggleMap],
    ['top', toLastTop(), () => goTo(lastTop())],
    [
      'records',
      MAP.records,
      () => {
        toggleMap()
        board.open(true)
      },
    ],
    ['mountain', MAP.mountain, () => location.assign(location.pathname)],
  ]) {
    if (drop && /top|records/.test(icon)) continue

    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'disc'
    b.ariaLabel = text
    // B goes back from here and Y to the top, as `also` says above.
    b.append(sketch(icon), caption(text, null, pad.on && { back: sign('b', pad.names), top: sign('y', pad.names) }[icon]))
    b.onclick = f
    row.append(b)
  }
  if (drop) {
    el.append(
      Object.assign(document.createElement('div'), {
        className: 'how',
        textContent: HELICOPTER.pick[pad.on ? 'pad' : hand || touch.on ? 'touch' : 'keys'],
      }),
    )
  } else if (!free()) el.append(trek.title())
  if (!drop) $('#icons').classList.remove('new')
  const coming = Object.assign(document.createElement('div'), { className: 'coming', textContent: MAP.coming })
  coming.setAttribute('role', 'status')
  el.append(row, stage, coming, trip.el) // the Tab key comes to the buttons first, and then to the places
  document.body.append(el)
  row.firstChild.focus({ preventScroll: true }) // or a key would still press whatever had the focus behind the map
  el.offsetWidth // so that it fades in
  el.style.opacity = 1
  // The second click of a double one must not press what is under it now.
  row.style.pointerEvents = 'none'
  setTimeout(() => {
    mine.covers = true
    row.style.pointerEvents = ''
  }, 350)
  import('./model.js')
    .then((m) =>
      m.model(stage, {
        only: area().id,
        ...(card && { gl: card.gl, shape: chart.shape }),
        over: () => map !== mine,
        you: () => ({ x: here().x, z: here().z, yaw: me.yaw }),
        places: drop ? tops : [...spots, ...beyond],
        ...(drop && { drop: dropAt, begin: tops.reduce((a, b) => (Math.hypot(b.x - here().x, b.z - here().z) < Math.hypot(a.x - here().x, a.z - here().z) ? b : a)) }),
        ...(!drop &&
          !free() && { knows: trek.knows, marks: trek.marks, sheet: trek.paper, news: trek.unroll(here()) }),
        chosen(p) {
          trip.show(p)
          // Enter and the space bar set off, whatever was pressed last.
          if (drop && !row.contains(document.activeElement)) trip.button.focus({ preventScroll: true })
        },
        go: goTo,
        others: () =>
          [...friends.values()]
            .filter((f) => f.p)
            .map((f) => ({ id: f.id, name: f.name, x: f.p.x, z: f.p.z, colour: `#${PALETTE[f.wears.colours[0]][0]}` })),
      }),
    )
    .then((model) => {
      if (map !== mine) return model.free()
      mine.model = model
      model.show()
      coming.remove()
      stage.style.opacity = 1
      if (drop) trip.button.focus({ preventScroll: true })
    })
    .catch((e) => {
      console.error(e)
      if (map === mine) toggleMap()
      tell(HINTS.mapFailed)
    })
}
/* ---------- the camera in your hand ---------- */
// You stand still behind it, as you do in front of the map, and everybody else goes on. On a lift it rides along with you.
let photo = null
// Whether something is in front of the game, so that the skier waits. The countdown of a timed run is one of these things, except for
// whoever has to know whether the countdown itself goes on.
let resting = false // during a break
const waits = (starts = race.holds) => !!(map || bed?.open || pause.on || primer || glass.on || input.waits || board.holds || errands.on || tale.on || fate || resting || race.asks || starts)
const canPhoto = () => seat() !== 'cabin' || !!rides?.riding
const nextView = () => tell(view.next(), 1500)
settings.on(['camera.view', 'camera.calm'], () => document.body.classList.toggle('drone', droning()))
// What you sit in or stand on. From inside a cabin there is little to see but its walls, so there the camera of the ride keeps its place.
const seat = () =>
  ride
    ? 'chair'
    : rides?.riding
      ? { chair: 'chair', drag: 'snow' }[rides.on.lift?.kind] || 'cabin'
      : wait || rides?.on
        ? 'queue'
        : 'snow'
// Records that somebody only looks at while they ski would lie under the map or over the camera, and still take the keys.
const noRecords = () => board?.holds || board?.close()
function togglePhoto() {
  if (photo) return closePhoto()
  if (!playing || travelling || leaving || waits() || doll || dead || seat() === 'queue') return
  if (me.air && seat() === 'snow') return // nobody has a hand free
  letGo()
  noRecords()
  if (hold) canvas.onpointerup({ pointerId: hold.id })
  const to = cam.getWorldDirection(V()),
    l = lens.newLens(Math.atan2(to.x, to.z)),
    hint = pad.on
      ? signed(CAMERA.pad, pad.names)
      : touch.on
        ? CAMERA.touch
        : keys.words(CAMERA.keys)
  photo = { lens: l, seat: seat(), busy: false, glass: lens.finder(l, { take: takePhoto, close: closePhoto, hint }) }
}
function closePhoto() {
  if (!photo) return
  photo.glass.remove()
  photo = null
  hero.visible = true
  letGo()
}
function photoKey(e, code) {
  if (code === 'Escape' || code === 'KeyP') return void (e.repeat || closePhoto())
  if (e.target.closest?.('#photo button') && /^(Enter|Space)$/.test(e.code)) return // the browser presses it
  if (/^(Space|Enter|NumpadEnter)$/.test(code)) {
    e.preventDefault()
    if (!e.repeat) takePhoto()
  } else if (/^[+=]$/.test(e.key)) lens.zoom(photo.lens, 0.9)
  else if (/^[-_]$/.test(e.key)) lens.zoom(photo.lens, 1.1)
  else if (/^(Arrow\w+|Key[WASD])$/.test(code)) {
    e.preventDefault()
    if (!e.repeat) key[keys.press(e.code)] = true
  } else if (code === 'KeyN' && !e.repeat) quiet()
}
// The picture is drawn once more, as sharp as it can be. The canvas only holds it until this is over, so nothing here may wait.
function takePhoto() {
  if (!photo || photo.busy) return
  const mine = photo,
    { glass } = mine,
    hour = clock.hourAt(seconds())
  mine.busy = true
  gl.setPixelRatio(
    Math.min(
      dotsFor(100, 0, touch.on ? 2 : 4, innerWidth, innerHeight),
      gl.capabilities.maxTextureSize / Math.max(innerWidth, innerHeight),
    ),
  )
  gl.setSize(innerWidth, innerHeight, false)
  draw(true)
  // A graphics card that has just gone away draws nothing, and nobody wants a black photo.
  const black = gl.getContext().isContextLost(),
    blob = new Promise((done) => (black ? done(null) : canvas.toBlob(done, 'image/jpeg', 0.93)))
  // What is in the picture is worked out right here as well, for the sketchbook.
  const found = black ? null : journal.take(insight(), canvas)
  if (!black) lens.onPhoto.tell({ canvas, camera: cam, hour, blob })
  size()
  draw()
  taken = drawn = 0 // that frame was late for a good reason
  click()
  glass.flash()
  blob
    .then(async (b) => {
      if (!b) throw new Error('the picture was empty')
      const { page, more, stamp, kept } = found,
        { n, of } = journal.count
      glass.show(b, page && { head: fill(CAMERA.filled, { n, of }), text: more > 0 ? fill(CAMERA.more, { photo: page.text, n: more }) : page.text })
      if (page) banked(stamp ? 5 : 2)
      if (!TEST) deeds.deed('photo')
      const room = await kept
      if (stamp) glass.say(fill(CAMERA.stamp, { name: stamp.name }), 5000)
      else if (!room) glass.say(CAMERA.full, 4000)
      else if (!page) glass.say(CAMERA.kept)
      if (stamp?.lens) lens.lengthen(stamp.lens)
      if (!settings.get('game.photos')) return
      const where = await lens.save(b, lens.nameFor(area().id, hour), touch.on)
      if (where && !page) glass.say(where)
    })
    .catch((e) => {
      console.error(e)
      glass.say(CAMERA.failed)
    })
    .finally(() => (mine.busy = false))
}

/* ---------- the sketchbook ---------- */
// What the camera sees, as plain numbers.
const seenBy = new THREE.Matrix4()
const insight = () => ({
  eye: cam.position.toArray(),
  matrix: seenBy.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements,
  ...{ fov: cam.fov, hour: clock.hourAt(seconds()), sun: U.sun.value.toArray(), disc: U.disc.value },
})
// Everything that is about, for whoever wants to know what is in a photo.
function about() {
  const all = [...herd.list(), ...errands.list()],
    flies = heli.where,
    { x, y, z } = cam.position,
    somebody = (kind, id, name, o, more) => Math.hypot(o.x - x, o.z - z) < 150 && all.push({ kind, id, name, p: [o.x, o.y + 0.9, o.z], tall: 1.75, ...more })
  if (flies) all.push({ kind: 'helicopter', id: 'helicopter', name: CAMERA.things.helicopter, p: [flies.x, flies.y + 1.7, flies.z], tall: 3.6 })
  for (const [i, o] of crowd.entries()) if (o.out) somebody('skier', i, CAMERA.things.skier, o, { speed: o.p.down || o.p.still > 0.7 ? 0 : o.p.speed })
  for (const o of PEOPLE.values()) somebody('skier', '', CAMERA.things.skier, o)
  for (const o of rides?.folk || []) somebody('skier', '', CAMERA.things.skier, o)
  for (const o of outflow?.people || []) somebody('skier', '', CAMERA.things.skier, o, { speed: o.p.speed })
  for (const f of friends.values()) if (f.p && f.o.visible) somebody('friend', f.id, f.name, f.p, { air: f.air, speed: f.v?.length() || 0 })
  for (const o of rides?.shown([x, y, z]) || []) all.push({ name: CAMERA.things[o.kind], ...o })
  const moving = clock.liftRuns(seconds(), HOURS)
  for (const [i, c] of lift.chairs.entries()) {
    const p = c.o.position
    if (p.distanceTo(cam.position) > 220) continue
    const taken = c.up ? lanes.filter((l) => l.some((o) => o.ticket === c.ticket)).length : 0
    all.push({ kind: 'chair', id: i, name: CAMERA.things.chair, p: [p.x, p.y - 2.4, p.z], tall: 3, moving, taken })
  }
  return all
}
const journal = newJournal({
  ...{ area: area().id, world, about, survey: world.about?.places, yaw: WIDE ? undefined : 0 },
  places: (x, z) => nearest(spots, x, z, WIDE ? 600 : 60)?.name,
})
for (const s of journal.stamps()) if (s.has && s.lens) lens.lengthen(s.lens)
// Beside a discovery the key E opens the page with its story, and a picture of the place is painted for it: from a little way in front of
// it, without the skier.
const storyOf = (o, more) =>
  tale.open(o, {
    ...trek.found,
    place: nearest(spots, o.x, o.z, 1e5)?.name || area().name,
    // From far away there is only the coarse ground, and nothing to paint.
    picture: Math.hypot(o.x - me.p.x, o.z - me.p.z) < 150 ? portrait(o) : null,
    ...more,
  })
for (const o of trek.finds)
  use.offer(o.id, {
    ...{ x: o.x, z: o.z, r: 9, fast: 3, rank: 1, words: o.press || DISCOVERY.read, label: DISCOVERY.label },
    act: () => storyOf(o),
  })
function portrait({ x, z, yaw = 0 }) {
  // It stands in the part of the screen that the words leave free: to the left, or above them on a tall screen.
  const tall = cam.aspect < 1,
    [s, c] = [Math.sin(yaw), Math.cos(yaw)],
    // From nearer by where a wall is in the way.
    before = (v) => [x - s * v + c * v * 0.18, z - c * v - s * v * 0.18],
    level = (v) => new THREE.Vector3(before(v)[0], world.height(...before(v)) + 1.6, before(v)[1]),
    from = before(clamp(2 + 7 * world.sight(level(2), level(9)), 4, 9)),
    aside = tall ? 0 : 3.4,
    foot = world.height(x, z),
    was = hero.visible
  hero.visible = false
  cam.position.set(from[0], Math.max(world.height(...from) + 1.5, foot + 1.2), from[1])
  cam.lookAt(x - c * aside, foot + (tall ? -2.4 : 2.7), z + s * aside)
  cam.fov = tall ? 74 : 56
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  draw(true)
  const picture = new Promise((done) => (gl.getContext().isContextLost() ? done(null) : canvas.toBlob(done, 'image/jpeg', 0.92)))
  hero.visible = was
  if (stopped) setTimeout(() => stopped && frame(last)) // behind the menu nothing else would paint the picture anew
  return picture
}
const openBook = () =>
  layOver(async () => {
    const { sketchbook } = await import('./sketchbook.js')
    await sketchbook(journal, { name: area().name, more: errands.stamps(), wanted: () => pause.on })
  })

// Escape stops the world for someone who is alone, and there is nothing to draw then. Friends share one clock and one lift, so
// together it all goes on, and you wait where you are.
// What the day is like. It stands in the menu and nowhere else, so that nothing lies over the mountain while you ski.
function outside() {
  const hour = clock.hourAt(seconds()),
    snow = wordFor(world.snow)
  return [
    glyph(hour > 7 && hour < 17.5 ? 'sun' : 'moon') + clock.face(hour),
    `<i class="${snow}"></i>${WORDS[snow]}`,
    ...(score.total ? [fill(MENU.points, { points: score.total.toLocaleString('en') })] : []),
  ]
}
// The shared mountain has a clock of its own, which would lose you your place in the queue or on the lift.
let joining = false
const alone = () => !(net || joining || wait || ride || rides?.on)
// Why nobody can take a break now, or nothing.
const noBreak = () =>
  net || joining
    ? BREAK.notTogether
    : race.on || race.holds
      ? BREAK.notTimed
      : ride || wait || rides?.on
        ? BREAK.notLift
        : doll || dead || inAir()
          ? BREAK.notDown
          : ''
async function invite() {
  joining = true
  await together(myName)
  joining = false
}
const pause = menu({
  head: () => ({ title: net ? MENU.title : MENU.paused, note: net ? MENU.notPaused : '', now: outside() }),
  entries: () =>
    [
      { text: MENU.resume, icon: 'play', place: 'big' },
      race.on && { text: MENU.quitRun, icon: 'leave', place: 'big', does: () => race.end('gone') },
      canSlope() && { text: MENU.slope, icon: 'runs', place: 'big', does: toSlope },
      { text: toLastTop(), icon: 'top', place: 'big', does: () => goTo(lastTop()) },
      TEST && { text: bed.menu, icon: 'controls', place: 'big', does: () => bed.toggle(true) },
      !TEST && { text: MENU.helicopter, icon: 'heli', place: 'big', does: dropMap },
      !TEST && { text: MENU.map, icon: 'map', place: 'big', does: toggleMap, fresh: $('#icons').classList.contains('new') },
      onSkis() && !race.on && !inAir() && { text: me.afoot ? ACTIONS.rideOn[hero.kind] : MENU.walk[hero.kind], icon: me.afoot ? 'ski' : 'walk', place: 'big', does: stepOut },
      rockets.found && onSkis() && !race.on && !inAir() && !walks(me) && { text: rockets.on ? ROCKET_TEXT.off : ROCKET_TEXT.on, icon: 'rocket', place: 'big', does: rockets.change },
      { text: MENU.settings, icon: 'settings', place: 'big', does: () => pause.open('last'), stays: true },
      canPhoto() && seat() !== 'queue' && { text: MENU.photo, icon: 'camera', does: togglePhoto },
      { text: MENU.view, icon: 'view', does: nextView },
      canSlope() && !doll && !dead && !inAir() && { text: MENU.mark, icon: 'game', does: dropMark },
      canRetry() && { text: MENU.retry, icon: 'back', does: askMark, stays: true },
      { text: MENU.character, icon: 'rider', does: dressUp, stays: true },
      !TEST && { text: MENU.sketchbook, icon: 'book', does: openBook, stays: true },
      { text: MENU.tricks, icon: 'tricks', does: () => pause.show(MENU.tricks, moves(hero.kind)), stays: true },
      !TEST && { text: MENU.jobs, icon: 'jobs', does: () => pause.show(MENU.jobs, errands.page()), stays: true },
      !TEST && trek.black && { text: MENU.black, icon: 'ski', does: () => pause.page(MENU.black, trek.blackPage()), stays: true },
      !TEST && trek.finds.length && { text: MENU.finds, icon: 'find', does: () => pause.page(MENU.finds, trek.findsPage((o) => storyOf(o, { on: DISCOVERY.back }))), stays: true },
      !TEST && { text: MENU.progress, icon: 'explore', does: () => pause.page(MENU.progress, trek.page(cleanSheet)), stays: true },
      !TEST && { text: MENU.records, icon: 'records', does: () => board.open(true) },
      globalThis.desktop
        ? { text: MENU.together, icon: 'together', does: meet, stays: true }
        : !TEST && alone() && { text: MENU.together, icon: 'together', does: invite },
      !TEST && {
        ...{ text: MENU.rest, icon: 'rest', stays: true },
        does: () => pause.page(MENU.rest, breaks({ seconds, not: noBreak, take: (hour) => (pause.close(), takeBreak(hour)) })),
      },
      // The cross on their card needs the pointer, which the mouse look has taken.
      lessons?.showing && { text: MENU.skipTutorial, icon: 'lessons', place: 'small', does: () => (lessons?.dismiss(), pause.close()) },
      { text: MENU.mountains, icon: 'mountain', place: 'small', does: () => location.assign(location.pathname) },
      {
        ...{ text: MENU.credits, icon: 'credits', place: 'small', stays: true },
        does: () =>
          layOver(async () => {
            const { CREDITS } = await import('./credits.js')
            if (pause.on) pause.page(MENU.credits, CREDITS)
          }),
      },
      globalThis.desktop && { text: MENU.quit, icon: 'leave', place: 'small', does: () => desktop.quit() },
    ].filter(Boolean),
  opened() {
    closePhoto()
    noRecords()
    if (hold) canvas.onpointerup({ pointerId: hold.id })
    letGo()
    if (still()) standStill()
    // A phone that has been put down with the menu open may go to sleep after a while.
    dim = setTimeout(() => glass.awake(false), 120e3)
  },
  closed() {
    clearTimeout(dim)
    glass.awake(true)
    moveOn()
  },
})
// The desktop game can also ski with the computers near by, so there it is a page of its own.
let myName = '',
  companyPage = null
async function meet() {
  companyPage ||= (await import('./company.js')).company({
    together: () => !!net,
    async meet() {
      net?.close()
      net = null
      for (const id of [...friends.keys()]) goodbye(id)
      book.lost() // the board of the last mountain
      return together(myName)
    },
  })
  if (pause.on) pause.page(MENU.together, companyPage)
}
// A phone that is held upright, or a picture that is zoomed, stops everything as the menu does.
glass.where = () => ({ area: area().id, x: me.p.x, z: me.p.z, yaw: me.yaw })
glass.heard(() => {
  if (!playing || !glass.on) return
  if (hold) canvas.onpointerup({ pointerId: hold.id })
  letGo()
  if (still()) standStill()
})
// Whoever goes away to another page comes back to a game that has waited for them.
let dim = 0,
  back = -1e9 // when they last did
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) back = performance.now()
  if (!playing) return
  letGo()
  if (document.hidden && !net && !waits(false)) pause.open()
  note(!document.hidden) // a page that is out of sight may be thrown out for any reason
  level({ still: document.hidden || !!stopped, away: document.hidden && document.documentElement.classList.contains('coarse') })
})
addEventListener('pagehide', () => playing && note(false))
const still = () => (pause.on || primer || glass.on) && !net
function standStill() {
  if (stopped) return
  stopped = performance.now()
  level({ still: true })
}
// Everything that was going to happen at a certain time happens that much later.
function moveOn() {
  if (!stopped) return
  const gone = performance.now() - stopped
  stopped = 0
  baseAt += gone
  intro += gone
  notice.until += gone
  late += gone
  if (steady) steady.until += gone
  roped += gone
  ahead += gone
  race.later(gone)
  if (dead) dead += gone
  if (watched) watched += gone
  last = performance.now()
  counted = counter() // the time in the menu is not a slow picture
  level({ still: false })
}
// A picture that stands still has to be drawn again when something about it has changed.
const redraw = () => stopped && draw()
addEventListener('resize', redraw)
// An iPhone says that it has been turned before the page has its new shape.
new ResizeObserver(() => {
  const o = $('#c')
  if (o.clientWidth === page.wide && o.clientHeight === page.high) return
  size()
  redraw()
}).observe($('#c'))
settings.on('graphics.scale', redraw, false)
// Whoever chooses Custom for the first time begins with what they had until then.
settings.on(
  'graphics.quality',
  (name) => {
    if (name !== 'custom' || !own.every((id) => settings.get(id) === settings.list('Graphics').find((s) => s.id === id).default)) return
    for (const [part, pick] of Object.entries(picksOf(tierNow))) settings.set(`graphics.own.${part}`, pick)
  },
  false,
)
let changing = false // whether the picture is about to be made anew. Many parts may change at once, and it is only made once.
settings.on(
  ['graphics.quality', 'graphics.strokes', 'graphics.light', ...own],
  async (_, id) => {
    if (changing || (own.includes(id) && settings.get('graphics.quality') !== 'custom')) return
    changing = true
    await null
    changing = false
    enrich(settings.get('graphics.quality'), settings.get('graphics.strokes')) // which counts more than the address from now on
    wish.delete('quality')
    wish.delete('strokes')
    redraw()
  },
  false,
)
settings.on('game.lessons', () => playing && !primer && introduce().catch(noLessons), false)
// A browser that leaves the full screen on Escape keeps the key to itself. One press is meant to do both.
document.addEventListener('fullscreenchange', () => {
  const mine = shrunk
  shrunk = false
  if (document.fullscreenElement || !playing || mine) return
  if (photo) closePhoto()
  else if (!waits(false)) pause.open()
})
if (globalThis.desktop) addEventListener('blur', () => playing && !net && !waits(false) && pause.open())
// Where a chairlift ends, the day begins on it, just before you get off, and where there are no lifts in the helicopter.
const comesUp = () => (lonely ? flyIn(first) : rides?.arrive(me, seconds())),
  introduces = () => !TEST && wanted(undefined, undefined, PRIMER),
  setOff = () => {
    if (delayed) comesUp()
    delayed = false
  }
let delayed = false // whether that waits until they can see it, because the lifts go on for the others meanwhile
async function begin(name) {
  playing = true
  myName = name
  deeds.again()
  deeds.presence(fill(DESKTOP.skiing, { mountain: area().name }))
  if (resume) goOn()
  else {
    standAt(first)
    delayed = !!net
    if (!delayed) comesUp()
  }
  glass.awake(true)
  intro = performance.now() + 8e3
  if (TEST) toTop()
  const hello = TEST ? !touch.on && bed.hint : lonely ? HINTS.offPiste : !free() && trek.welcome()
  if (hello) tell(hello, 12e3)
  document.activeElement?.blur()
  startSound()
  $('#thumbs').hidden = false
  // Nobody is connected to anything until they want company.
  $('#top').hidden = false
  pad.game = {
    press,
    release,
    mode,
    // With the stick in the middle, it goes to the other side from last time.
    flick(side) {
      if (wait || ride || doll || rides?.on) return
      const now = performance.now(), // `me.time` begins again whenever they are put somewhere
        soon = now - again.at < SOON.stick * 1000,
        to = side * turnedTo() || (soon ? again.side : -me.last),
        more = soon && to === again.side
      flick = (more ? 'hard ' : '') + (to > 0 ? 'left' : 'right')
      Object.assign(again, { side: to, at: more ? -1e9 : now })
    },
    away: () => lessons?.dismiss() || press('Escape'),
    map: toggleMap,
  }
  // The way back of an Android phone, and of a pad on an older iPhone, opens the menu and does not leave the mountain.
  if (hand) {
    history.pushState(null, '')
    addEventListener('popstate', () => {
      history.pushState(null, '')
      if (!waits(false)) pause.open()
    })
  }
  // The first frame is the slowest. It is drawn here, behind the model, and not in play.
  const drawing = (last = performance.now())
  frame(last)
  if (hand) {
    drawAll()
    if (!known && climbing) climb(headroom.probed(room, 1000 * Math.min(...[0, 1, 2, 3].map(costs).slice(2))))
    note(true)
  }
  finish() // a card may still be busy with it
  await (introduces() ? introduce() : teach()).catch(noLessons)
  if (!net) baseAt += (stopped || performance.now()) - drawing // or the chair would be at the top by now
  if (!primer) setOff()
  gl.setAnimationLoop(tick)
  if (wish.has('sandbox')) import('./sandbox.js').then((m) => m.sandbox(window.G, paint)).catch(console.error)
}
// A phone only builds what it needs to draw something when it is first drawn, and stands still for it. So one of everything that comes
// later, such as a fall, is drawn once while the picture is still covered.
function drawAll() {
  const back = [],
    ask = scene.onBeforeRender
  scene.traverse((o) => {
    const { geometry: g } = o
    back.push([o, o.visible, o.frustumCulled, g?.instanceCount, o.count])
    o.visible = true
    o.frustumCulled = false
    if (g?.isInstancedBufferGeometry) g.instanceCount = 1
    if (o.isInstancedMesh) o.count = 1
  })
  scene.onBeforeRender = () => {}
  gl.render(scene, cam)
  scene.onBeforeRender = ask
  // The other way round, because several things may share one shape.
  for (const [o, visible, culled, many, count] of back.reverse()) {
    o.visible = visible
    o.frustumCulled = culled
    if (o.geometry?.isInstancedBufferGeometry) o.geometry.instanceCount = many
    if (o.isInstancedMesh) o.count = count
  }
}
// start.js calls this once a mountain has been chosen and is ready.
export async function play({ name, together: company }) {
  if (introduces()) await import('./primer.js').catch(() => {}) // nobody waits for it once the day has begun
  baseAt = performance.now() // the day begins now, however long the title was up
  if (company && !TEST) await together(name)
  await begin(name)
  intro = Math.max(intro, notice.until + 8e3)
}

/* ---------- the queue for the lift ---------- */
// ways.js moves you in the queue and away from the top, as it does at every other lift. `wait` is where you are in that, and its `mode`
// is 'off' for whoever is getting off.
const onSnow = { floor: (s, x, z) => world.height(x, z), normal: (s, x, z) => world.normal(x, z) },
  home = built && {
    door: W.doorOf(queue.LANES),
    // No tool looks at this mountain, so the way off is worked out here.
    ...(() => {
      const top = { x: LIFT.x, z: LIFT.z1, fx: 0, fz: -1, s: -1, put: frameAt(LIFT.x, LIFT.z1, 0, 1) },
        { from, yaw, under, post } = W.stepping(top, 'chair'),
        free = (x, z, r) => !world.wall({ x, y: world.height(x, z) + 0.5, z }, r),
        out = W.wayOut(from, yaw, { height: world.height, runs: W.known(world.runs), free, under })
      return { off: { ...out, under, post, ...W.trail(W.curve(from, yaw, out.to, out.yaw)) } }
    })(),
  }
// How many seconds it is until the chair comes, for whoever stands where it does. Nobody sits down for a drag lift or a cabin.
const toSeat = () => {
  const q = wait || rides?.on
  if (q.mode !== 'lane' || !q.ticket || q.s > 0.3 || (!wait && q.lift?.kind !== 'chair')) return 1e9
  return (q.ticket - (wait ? chairs : q.lift.loop.count(clock.liftSeconds(seconds(), q.lift.hours)))) / queue.PACE
}
let steady = null // where the view stays for a moment after you have got off, and until when
const tellHome = (end, on) => {
  const [x, z] = end ? home.off.to : [queue.MOUTH.x, queue.MOUTH.z]
  W.tellLift({ id: 'home', name: MAP.lift, end, on, x, z, yaw: end ? home.off.gaze : 0 })
}
const crowdIn = (l) => lanes[l.i]
const giveUp = () => {
  if (wait.ticket) held.delete(queue.pass(wait.ticket, wait.lane.side))
  wait.ticket = 0
}
function leaveQueue() {
  if (wait.mode === 'quit') {
    if (!clock.liftOpen(seconds(), HOURS)) return
    W.backIn(wait)
    return takeTicket(chairNow())
  }
  giveUp()
  if (wait.mode !== 'glide') return void W.quits(wait)
  wait = null
}
const chairNow = () => lift.count(clock.liftSeconds(seconds(), HOURS))
function takeTicket(now) {
  takesIt(queue.ticketFor(wait.lane, wait.s, now, crowdIn(wait.lane), held, { at: drawnAt(wait.lane, now) }), now)
}
// How far back somebody in a lane is drawn, or should be if they are not.
const drawnAt = (l, now) => (c) => PEOPLE.get(keyOf(c, l.i))?.s ?? queue.whereIs(l, c, now)
const takesIt = (ticket, now, was) => {
  wait.ticket = ticket
  wait.behind = queue.take(held, wait.lane, wait.s, now, crowdIn(wait.lane), ticket, was, drawnAt(wait.lane, now))
}
// The answer is whether there was a way in.
function enterQueue() {
  // The lane where the next free chair comes first, and of two the nearer one.
  const now = chairNow(),
    next = (l, s) => queue.ticketFor(l, s, now, crowdIn(l), held, { at: drawnAt(l, now) }),
    pick = (all) =>
      all
        .map((l) => ({ l, n: next(l, queue.mouthAt(l) + 8), d: Math.abs(l.pts[l.mouth][0] - me.p.x) }))
        .sort((a, b) => a.n - b.n || a.d - b.d)[0].l,
    got = W.wayIn(me, home.door, world, pick)
  if (!got) return false
  wait = { ...W.joins(me, got), ticket: 0, hint: '' }
  takeTicket(now)
  settle()
  return true
}
// Whatever the skis were doing is over.
function settle() {
  me.air = me.tuck = false
  calm(me)
  me.edge =
    me.slip =
    me.slide =
    me.spin =
    me.over =
    me.charge =
    me.plough =
    me.drive =
    me.flick =
    me.light =
    me.halt =
    me.pace =
      0
}
function stepQueue(now, dt) {
  acc = 0
  if (wait.mode === 'off') {
    if (!W.moveOff(wait, me, dt, asked(dt), onSnow)) return
    steady = { gaze: home.off.gaze, until: performance.now() + 3000 }
    wait = null
    return
  }
  // Whoever is in the crowd goes to the gate where they get on first.
  if (wait.mode === 'lane' && wait.ticket && now > (wait.looks || 0)) {
    wait.looks = now + 0.7 * queue.PACE
    const { i } = wait.lane,
      to = [queue.LANES[i - 1], queue.LANES[i + 1]].find(
        (o) =>
          o &&
          queue.room(o, wait.s, now, crowdIn(o), drawnAt(o, now)) &&
          queue.ticketFor(o, wait.s, now, crowdIn(o), held, { at: drawnAt(o, now) }) < wait.ticket,
      )
    if (to) {
      queue.leaves(held, wait.behind)
      W.crosses(wait, me, to)
      takeTicket(now)
    }
  }
  const { lane: l } = wait,
    again = () => queue.ticketFor(l, wait.s, now, crowdIn(l), held, { mine: wait.behind })
  // When nobody is in the way there may be an earlier chair than they thought.
  if (wait.mode !== 'quit' && queue.sooner(wait.s, now, wait.ticket)) {
    const n = again()
    if (n < wait.ticket) takesIt(n, now, wait.behind)
  }
  const left = wait.ticket - now,
    said = W.moveIn(wait, me, dt, asked(dt), wait.mode === 'quit' ? 0 : queue.most(l, wait, now, crowdIn(l), drawnAt(l, now)), onSnow)
  if (said === 'quit') giveUp()
  if (said === 'free') {
    giveUp()
    wait = null
    return
  }
  if (wait.mode === 'quit') return void (wait.hint = HINTS.backQueue)
  const { s } = wait
  wait.hint =
    wait.mode === 'glide'
      ? HINTS.joining
      : s < 0.5
        ? HINTS.chairNow
        : s < l.far[1] + 0.5
          ? HINTS.chairNext
          : HINTS.leaveQueue
  if (left <= 0 && s < 1) {
    const [x, z] = l.pts[0],
      { seat } = l
    ride = { i: lift.chairFor(wait.ticket), side: l.off, seat, late: [seat + me.p.x - x, me.p.z - z - queue.STANDS] }
    me.v.set(0, 0, 0)
    wait = null
    tellHome(0, true)
  } else if (left <= 0) {
    // Too slow, so that chair goes without you.
    takesIt(again(), now, wait.behind)
  }
}
// Off the chair, which is still beside you, or out of the dark after a skipped ride.
function getOff(skipped) {
  const { side } = ride
  ride = null
  if (skipped) {
    const { x, z, yaw } = home.off.spot(W.slid(W.PAST))
    Object.assign(me, newSkier(x, z, world), { yaw })
  }
  settle()
  const go = W.begins(W.known(world.runs), ...home.off.to, world.height(...home.off.to), world.height)
  const hint = W.say(W.choices(go, home.off.gaze))
  wait = {
    ...W.setsOff(home.off, { side, sits: !skipped, at: skipped ? null : me.p.clone(), t: skipped ? W.PAST : 0 }),
    ticket: 0,
    hint,
  }
  tell(hint)
  tellHome(1, false)
}

// Every lift and every train is taken with the key for whatever is there, and by nobody who has not pressed it.
const offerLift = (id, { x, z, r }, what, when, enter) =>
  use.offer(`lift ${id}`, {
    ...{ x, z, r, when, fast: W.JOIN.fast, words: fill(ACTIONS.lift, { lift: what }), label: ACTIONS.liftButton },
    act: () => enter() || tell(HINTS.blocked),
  })
if (built) offerLift('home', { ...home.door, r: W.JOIN.near }, ACTIONS.lifts.chair, () => clock.liftOpen(seconds(), HOURS), enterQueue)

/* ---------- the lifts and trains of other mountains ---------- */
// `data` has the lifts and the railway of an area, in the shape of area.json. `ready(x, z)` gives a promise for the ground at a place.
// The plan has to be made, and put on the world with `riding.stand`, before the ground is painted.
let rides = null,
  machines = null, // those that comb the runs at night
  inflow = null, // those who ski down to the queues
  outflow = null // and those who have got off at the top
const openRides = (data, ready, planned = riding.plan(data, world.height)) => {
  rides = riding.rides(scene, world, planned, { ready, sound: tread, stations: trek.stations })
  rides.doors.forEach((d, i) => offerLift(i, d, d.what, d.open, () => rides.enter(me, seconds(), d)))
  return rides
}
if (planned)
  openRides(
    world.about,
    (x, z, limit = 15) =>
      travel(x, z, limit).catch((e) => {
        tell(HINTS.groundFailed)
        throw e
      }),
    planned,
  )
if (rides || built) {
  const about = { runs: world.runs, clear: world.clear, sure: world.sure, height: world.coarse || world.height }
  inflow = arrivals({
    ...{ ...about, streets: world.ways },
    queues: rides ? rides.queues : [{ lanes: queue.LANES, hours: HOURS, who: WHO, now: () => chairs }],
  })
  outflow = departures({
    ...{ ...about, lines: queues, queues: goals, inflow: () => inflow },
    tops: rides
      ? rides.tops
      : [
          {
            ...{ off: home.off, v: 2, from: 0 },
            got: (secs) => lanes.flatMap((all, i) => queue.arrived(all, chairs, queue.LANES[i], lift.rides, secs, clock.stoodFor(seconds(), HOURS))),
          },
        ],
  })
}

// Whoever explores alone does not stand at a cable car for minutes. The clock is only theirs, so it goes on in the dark to when the next
// cabin comes in.
const BEFORE = 6 // seconds before that
let hurries = false
function hurry(sec) {
  const cable = rides?.on?.mode === 'lane' && rides.on.lift?.cable,
    comes = () => -cable.when(seconds()).since
  if (!cable || hurries || leaving || stopped || !cable.when(sec).moving || comes() < BEFORE * 2) return
  hurries = true
  const dark = $('#dark')
  dark.style.transition = 'opacity 0.35s'
  dark.style.opacity = 1
  setTimeout(() => {
    hurries = false
    if (leaving) return
    if (!net && rides.on?.mode === 'lane') base += Math.max(0, comes() - BEFORE)
    dark.style.opacity = 0
    setTimeout(() => leaving || hurries || (dark.style.transition = ''), 350)
  }, 400)
}

/* ---------- timed runs, speed traps and records ---------- */
const book = records.open(area().id, { line: () => net, heard: (r) => heardOf(r) }),
  courses = COURSES[area().id] || [],
  traps = TRAPS[area().id] || [],
  news = crier($('#news')),
  bestOf = (course) => {
    const b = book.best(`run:${course.id}`)
    return b && clockOf(b.v)
  },
  doneOn = (course) => ({ best: book.best(`run:${course.id}`)?.v, clean: isClean(area().id, course) }),
  stage = await gates(scene, world, { courses, traps }, bestOf, breathe, (course) => stars(goalsOf(course, doneOn(course)))),
  park = parkland(scene, world),
  runs = racing(area().id, courses, stage, {
    me,
    doneOn,
    onTrick: score.onTrick,
    records: book,
    height: world.height,
    busy: () => !!(ride || wait || doll || rides?.on),
    other: () => race.on,
    told: (text) => tell(text),
    puff: () => puff(me.p, me.v.clone().multiplyScalar(0.4), 70, 6, 1.2),
    finished: (best) => banked(best ? 5 : 2),
    go: (x, z, yaw) =>
      carry(x, z, () => put(x, z, yaw)),
  }),
  // The race from the top to the bottom, against everybody at once.
  event = EVENTS[area().id]?.[0],
  race = either(
    runs,
    event &&
      stampede(area().id, event, stage, {
        ...{ me, scene, world, friends, seconds, lines: queues, began: 40 },
        net: () => net,
        eye: () => cam.position,
        busy: () => !!(ride || wait || doll || rides?.on || heli.on || runs.on),
        dead: () => !!dead,
        told: (text) => tell(text),
        puff: () => puff(me.p, me.v.clone().multiplyScalar(0.4), 70, 6, 1.2),
        finished: (best) => banked(best ? 5 : 2),
        go: (x, z, yaw, speed) => carry(x, z, () => put(x, z, yaw, speed)),
        trail: () => newTrail(),
        dress(i, { colours, skin, bag }) {
          pack.look(RACER + i, dyes({ colours, skin }), bag)
          return RACER + i
        },
        looks: LOOKS,
        cheer: (m) => trek.tell.show({ size: 'half', soon: true, colour: [255, 90, 46], ...m }),
      }),
  ),
  feat = feats(traps, stage, { records: book, cheer: news.cheer, onJump: score.onJump, onTrick: (f) => score.onTrick((e) => me.rocket || f(e)) }),
  board = ledger(area().id, { records: book, where: () => [me.p.x, me.p.z] }),
  titles = new Map(categories(area().id).map((o) => [o.c, o.title]))
// The shared board has taken something down, of yours or of somebody else.
function heardOf(r) {
  if (r.mine || r.no) race.place(r)
  if (r.no) return
  if (!r.mine) news.news(r.all === 1 || r.day === 1 ? fill(r.all === 1 ? RECORDS.bestEver : RECORDS.bestToday, r) : r.name, value(r.c, r.v), titles.get(r.c))
  else if (!onCourse(r.c) && (r.all || r.day))
    news.news(RECORDS.onBoard, value(r.c, r.v), fill(r.all ? RECORDS.rankEver : RECORDS.rankToday, { what: titles.get(r.c), rank: nth(r.all || r.day) }))
}
/* ---------- the people who are always there ---------- */
const errands = await openErrands({
  ...{ area: area().id, scene, world, breathe, me, seconds, tell },
  hero: () => hero,
  worn: () => worn,
  alone: () => !net,
  racing: () => !!(race.on || race.holds),
  riding: () => !!(ride || wait || rides?.on),
  off: () => (doll ? 'down' : me.air ? 'air' : ''),
  cheer: (star) => banked(star ? 5 : 2),
  lying: (words) => doll && !doll.fatal && (doll.words ||= words),
  give(hat) {
    wear({ ...(laid || worn), hat })
    keepLook(laid || worn)
  },
  seen: (x, z) => noticed(x, z) === 1,
  wait: later,
  signs: homes?.signs,
  hosts: TEST ? [] : trek.hosts,
})
const pubs = pubsOf(area().id),
  inns = await bars(scene, world, pubs, breathe),
  lamps = floodlights(scene, world, beams, masts)
// Lets some time go by in the dark.
async function later(sec) {
  if (leaving || travelling) return false
  leaving = true
  const dark = $('#dark')
  dark.style.transition = 'opacity 0.9s'
  dark.style.opacity = 1
  await new Promise((r) => setTimeout(r, 1300))
  try {
    if (!net) {
      base += sec
      jumped()
    }
    frames = 0
  } finally {
    leaving = false
    dark.style.opacity = 0
    setTimeout(() => leaving || (dark.style.transition = ''), 950)
  }
  return !net
}
// A break until it is `hour`. The skier stays where they are meanwhile, and stands there afterwards.
async function takeBreak(hour) {
  if (noBreak()) return
  const sec = clock.until(seconds(), hour)
  resting = true
  const done = await later(sec)
  resting = false
  if (!done) return
  leave()
  put(me.p.x, me.p.z, leads(me))
  errands.rested(sec)
  const words = night.backWords(seconds())
  tell(`${fill(HINTS.time, { time: clock.face(clock.hourAt(seconds())) })}${words && `. ${words}`}`)
}
// What happens in one step of the skier, or of whoever has fallen, on the way from one place to the next.
let missing = 0 // for how long there has been no ground in front of them
function passed(dt, x, z, at) {
  const from = [x, z],
    to = [at.x, at.z]
  race.step(dt, from, to, !!doll)
  feat.step(dt, from, to, { air: me.air, speed: me.v.length(), off: !!doll || !!me.rocket }) // nothing that rockets do is a record
}
/* ---------- running into people, and snowballs ---------- */
const QUIET = [
    ...spots,
    ...(planned ? [...planned.lifts.flatMap((l) => l.ends), ...planned.trains.stations] : built ? [queue.MOUTH, { x: LIFT.x, z: LIFT.z1 }] : []),
  ],
  onSkis = () => !doll && !ride && !wait && !rides?.on && !dead && !travelling && !leaving,
  // You go down, whatever you were doing, and lose what you had made of the jump.
  tipOver = (close, cause, words) => {
    me.v.y += Math.min(1.6, 0.08 * close)
    topple(me, close, cause, heard)
    if (doll) doll.words = words?.replace(/[<&]/g, '') // it has a name in it, and what is said can hold tags
  },
  nudge = (much) => {
    me.wobble = Math.max(me.wobble, much)
    tread(0.3 + 0.4 * much)
    puff(me.p, me.v.clone().multiplyScalar(0.4), 4 + 10 * much, 3)
  },
  company = {
    ...{ me, crowd, nearby, beside, friends, cam, page, burst, nudge },
    racer: (n) => race.racer(n),
    always: errands.near,
    guests: inns.near,
    began: 40, // what `seconds` is when the clock of the group begins
    net: () => net,
    free: () => onSkis() && playing && !waits(),
    racing: () => race.on,
    away: () => race.on || !inUse(),
    calm: (x, z, r) => !!nearest(QUIET, x, z, r) || (world.road?.(x, z) || 0) > 0.5,
    ok: (x, z) => world.clear(x, z, 0.5) && !rocky(world, x, z),
    fall: tipOver,
    // Whoever is nearly at a queue leaves the way that the clock has for them, and whoever carries their skis has dropped them.
    floor(o, v, close) {
      if (o.outfit !== undefined && !('kind' in o)) Object.assign(o, { kind: people[o.outfit].kind, goofy: people[o.outfit].goofy })
      const it = inflow?.falls(o) || o,
        fell = tumbling.fells(it, v, close, !!inflow?.own.has(it) || o === errands.guest())
      if (fell && it.how === 'haul') it.carry = 0
      return fell
    },
    tumble: (o, v, close) => (o.out ? nearby : beside).includes(o) && tumbling.add(o, v, close),
    gust: (p) => {
      puff(p, me.v.clone().multiplyScalar(0.5), 30, 3, 1.3)
      whoosh()
    },
  },
  clash = clashes(company),
  balls = snowballs(scene, world, {
    ...{ ...company, clash, bit: fling },
    body: () => hero,
    can: () => onSkis() && !walks(me) && !inAir() && !waits() && !rocky(world, me.p.x, me.p.z),
    ice: () => me.lost > 0,
    has: () => !doll && !dead && !leaving && !walks(me),
    says: ({ name, splat }) => tell(`${name}: ${splat}`, 4000),
    points: () => input.how === 'keys' && mouselook.on && !droning(), // the drone looks at the mountains
    look: () => (droning() ? leads(me) : rig.yaw + rig.look.yaw),
    splash(p, v) {
      if (p.distanceTo(cam.position) > 160) return
      for (let i = 0; i < 72; i++) {
        const soft = i % 3 === 0,
          any = () => Math.random() - 0.5
        fling(
          p.clone().add(V(any() * 0.4, any() * 0.4, any() * 0.4)),
          V(v.x * 0.35 + any() * 6, 1 + Math.random() * 3.4, v.z * 0.35 + any() * 6),
          soft ? 0.24 + 0.36 * Math.random() : 0.05 + 0.13 * Math.random(),
          0.5 + 0.6 * Math.random(),
          soft,
          soft && i % 2 ? 0.4 : undefined,
        )
      }
      thud(0.3)
      tread(1)
    },
  })
machines = TEST ? null : await nightshift(scene, world, { planned, ends: QUIET, lit: night.lit, breathe })
/* ---------- what can be pressed besides ---------- */
input.add('leave', {
  does: () => wait && leaveQueue(),
  when: () => (wait ? W.leaves(wait) || W.returns(wait) : !!rides?.leaves),
  text: () => (wait?.mode === 'quit' || rides?.quits ? ACTIONS.backToLift : ACTIONS.leaveLift),
})
input.add('use', {
  does: () => (padWalks() ? stepOut() : use.press(me.p, me.v.length())),
  when: () => !!offered() || padWalks(),
  text: () => (padWalks() ? BUTTONS.walk : offered()?.label || ACTIONS.use),
})
input.add('walk', {
  does: stepOut,
  when: () => onSkis() && !race.on && !inAir(),
  text: () => (me.afoot ? ACTIONS.rideOn[hero.kind] : BUTTONS.walk),
})
input.add('skipFall', { does: skipFall, when: () => plunges() && doll.age > 0.4 && !race.on })
input.add('sprint', {})
if (rockets.found) rockets.arm()
input.add('ball', { does: balls.go, when: balls.ready, text: balls.text })
input.add('view', { does: nextView })
input.add('photo', { does: togglePhoto, when: canPhoto })
input.add('mark', { does: dropMark })
input.add('retry', { does: askMark, when: canRetry })
input.add('slope', { does: toSlope, when: canSlope })
input.add('records', { does: () => board.open() })
input.during('photo', {
  when: () => !!photo,
  press(code) {
    if (code === 'Space') takePhoto()
    else if (code === 'Escape' || code === 'KeyP') closePhoto()
  },
})
// The helicopter has you like a lift does, so a thumb and a pad have their button for skipping it.
input.during('fly', {
  when: () => !!heli.hands,
  press(code) {
    if (code === 'KeyE') touchDown()
    else if (code === 'Escape') pause.open()
    else if (code === 'KeyM') dropMap()
    else if (code === 'KeyN') quiet()
    else key[code] = true
  },
})
input.during('ride', {
  when: () => heli.on,
  press(code) {
    if (/KeyE|Space/.test(code)) heli.skip()
    else if (code === 'Escape') pause.open()
    else if (code === 'KeyN') quiet()
  },
})
// The list of stations comes and goes by itself.
pad.screen({ on: () => $('#where')?.hidden === false, stops: () => [...$('#where').children], walk: 'rows', pull: true })

/* ---------- each frame ---------- */
const remember = deeds.watcher(area().id, WIDE || TEST ? [] : world.runs)
let last = performance.now(),
  acc = 0,
  shot = null,
  travelling = false,
  late = -1e9, // when somebody last had to wait for the ground in front of them
  frames = 1, // `ready` has painted the light already
  taken = 0, // seconds and frames since the last look at how well the card keeps up
  drawn = 0,
  began = performance.now(), // when play began, or the clock was put to another hour
  wasRunning = null,
  peeks = 1, // the shoulder that they look over when they ski backwards, 1 for the right
  swaps = 0, // for how many seconds they have been turning to the other side
  veer = 0 // how fast the skis are turning, in radians a second
const tip = V() // and how fast the way that they lie is changing
// The skier moves in fixed steps, so a frame that falls between two of them is carried on by what is left over.
const shown = () => me.p.clone().addScaledVector(me.v, acc)
// The same for the way that the skis point and lie. Without it a turn would be seen in steps on a fast screen.
const pointed = () => me.yaw + veer * acc,
  lying = () => me.n.clone().addScaledVector(tip, acc).normalize()
const drawNow = pacer(),
  shadowNow = pacer(),
  soundNow = pacer(),
  palsNow = pacer(), // friends move on the map too
  limit = () => (inUse() ? settings.get('graphics.fps') : 15) // a window that nobody is using needs few
let counted = counter()
// One picture, if it is time for one. It is true when one was made. Whatever goes wrong in it must not stop the game, see goeson.js.
const tick = goesOn(picture, () => backOnFoot())
function picture(now) {
  if (travelling) return
  if (still()) return standStill()
  if (stopped) moveOn() // the others came or went while the menu was open
  if (!drawNow(now, limit())) return
  frame(now)
  const rate = settings.get('graphics.rate') && counted(now)
  if (rate) write('#rate', `${rate}<small>fps</small>`)
  return true
}
settings.on('graphics.rate', (on) => on || write('#rate', ''), false)
// How far a skier's body is turned from the skis to face the way that they are going. Someone who is crossing flat snow looks ahead.
// Beside the runs `free` leaves the runs out of it, and then only the slope counts.
const wild = Object.create(world, { runs: { value: null }, lean: { value: 0 } })
function turned(x, z, yaw, speed, free = false) {
  const h = world.height,
    steep = Math.hypot(h(x - 20, z) - h(x + 20, z), h(x, z - 20) - h(x, z + 20)) / 40
  // On a road they look where they are going, whatever the hill beside it does.
  const much = clamp(Math.max(free ? 0 : (speed - 5) / 3, (steep - 0.1) / 0.1), 0, 1) * (1 - (world.road?.(x, z) || 0))
  return much && facing(yaw, way(free ? wild : world, x, z)) * much
}
// How much they kick off from their skis, and do not only push with the poles.
// How somebody who faces `yaw` pushes off from their skis, on snow that is square to `n`.
const skis = (n, yaw, speed, sprint) => {
  const rise = -(n.x * Math.sin(yaw) + n.z * Math.cos(yaw)) / Math.max(n.y, 0.3)
  return { ...strides(speed, rise, sprint), rise }
}
const herd = WIDE ? wildlife(scene, world, HERDS[area().id] || [], hand ? 2 : 3) : wildlife(scene, world, ...(TEST ? [[]] : []))
// The page only has to lay itself out again when a number has changed.
// The snow of this hour. It changes slowly, and at once only for whoever is carried to another hour or to the start of a timed run.
world.snow = { ...SNOW.groomed }
const today = Math.floor(Date.now() / 864e5)
let snowed = { sec: -1e9, asked: '' }
function weather(sec, dt) {
  const set = settings.get('game.snow'),
    asked = race.on ? 'race' : set,
    now = Math.abs(sec - snowed.sec) > 20 || (asked !== snowed.asked && snowed.asked !== 'race')
  if (bed) Object.assign(world.snow, bed.snow)
  else settleTo(world.snow, race.on ? SNOW.groomed : { ...snowAt(sec, net ? 0 : today), ...SNOW[set] }, dt, now)
  snowed = { sec, asked }
  const { cold, warm } = bed ? bed.levels(world.snow) : { cold: freeze(world.snow), warm: thaw(world.snow) }
  world.freeze = cold
  // What has frozen is painted with the ground, which has to be painted again if that is not what it shows.
  if (Math.abs(U.freeze.value - world.freeze) > 0.05) flat.again()
  U.freeze.value = world.freeze
  world.thaw = warm
  if (Math.abs(U.thaw.value - world.thaw) > 0.05) flat.again()
  U.thaw.value = world.thaw
  U.combed.value = flat.snow.combed = 1 - 0.9 * world.snow.fresh
}
// Whoever has chosen how much the runs have been skied sees the tracks of that, and not those of the hour.
function trodden() {
  const { skied } = bed ? bed.snow : SNOW[settings.get('game.snow')] || {}
  if (skied === undefined || race.on) return
  U.trkH.value = hourOf(skied)
  U.trkF.value = 1
}
const written = {}
const write = (where, text) => {
  if (written[where] !== text) $(where).innerHTML = written[where] = text
}
function frame(now) {
  if (bed) {
    base = bed.sec
    baseAt = now
  }
  const dt = clamp((now - last) / 1000, 0, 0.05),
    gone = clamp((now - last) / 1000, 0, 0.25) // how long it really was, unless something else held it up
  last = now
  frames++
  if (frames === 1) began = now
  pad.poll()
  mouselook.step()
  // Everything that goes by the clock moves by as much as the picture does. The time of day would also count how long the browser took to begin.
  const sec = stopped ? seconds() : base + (now - baseAt) / 1000,
    hour = clock.hourAt(sec)
  U.t.value = now / 1000
  weather(sec, dt)
  peopled()
  paint.light(hour)
  trodden()
  // The shadows creep on by a strip at a time, and need no more strips on a fast screen.
  if (frames === 1 || shadowNow(now, hand ? 30 : 60)) paint.follow(gl, now, frames === 1)
  if (map?.covers && (rides?.riding || ride || (friends.size && palsNow(now, 10)))) map.model?.wake()
  // Frames that are late for another reason than the card do not count: under the map, in a window at the back, and at the start.
  // Nor do any while the player has chosen how sharp the picture is.
  if (map?.covers || !inUse() || (climbing ? frames < 60 : now - began < 4000) || settings.get('graphics.scale') !== 'auto') taken = drawn = 0
  else {
    taken += climbing ? dt : gone
    drawn++
  }
  if (taken > LOOK) {
    const gap = taken / drawn
    if (climbing) {
      const { held, hot } = room
      climb(headroom.look(room, { gap, dt: taken, limit: limit(), quiet: !!(ride || rides?.on || doll || waits()), cost: costs }))
      if (room.held !== held) note(true)
      if (room.hot && !hot && settings.get('graphics.fps') > 30)
        tell(HINTS.slow)
    } else {
      const before = sharp.at
      sharp = judge(sharp, gap, limit())
      if (sharp.at !== before) size()
      // It cannot get any less sharp, and is still far too slow.
      else if (heavy(sharp, gap, limit()) && quality.over) {
        Object.assign(quality, EASED)
        paint.rich(quality)
        tell(tierNow === 'custom' ? HINTS.tooMuch : HINTS.ultraTooMuch)
      }
    }
    taken = drawn = 0
  }

  if (laid && !doll && !me.air) wear(laid)
  // A lift, a train, the helicopter and a timed run all want them on their skis.
  if (walks(me) && (ride || wait || rides?.on || heli.on || race.on)) skisOn(me)
  const chair = lift.count(clock.liftSeconds(sec, HOURS)) // the number of the chair that is loading
  for (const f of friends.values()) if (ticketOf(f)) held.add(ticketOf(f))
  if (doll) {
    let over = false
    // Nobody sees the rest of it once it is dark.
    acc = watched && now - watched > 600 ? 0 : acc + dt
    while (acc > 1 / 120) {
      const { hip } = doll,
        { x, z } = hip
      doll.step(1 / 120)
      passed(1 / 120, x, z, hip)
      acc -= 1 / 120
      over ||= drops(me, world, hip, 1 / 120)
    }
    if (doll.speed > 3 && Math.random() < 1 - 0.4 ** (dt * 60) && doll.hip.y < world.height(doll.hip.x, doll.hip.z) + 0.5)
      puff(doll.hip, V(0, 1, 0), 2, 3)
    if (doll.goes && !doll.hush && doll.knock > 5 && !watched) {
      thud(clamp(doll.knock / 20, 0.2, 0.8))
      puff(doll.hip, doll.going(tumbles).clone().multiplyScalar(0.4), 24, 5, 1.2)
    }
    doll.knock = 0
    // The whole drop counts, because the first knock is often against the face of the cliff.
    if (doll.hush && !doll.flail) {
      doll.hush()
      doll.hush = null
      thud(1)
      puff(doll.hip, V(0, 2, 0), 70, 8, 1.4)
    }
    // Someone who slides down a few metres of rock gets up at the foot of it and skis on. A high wall is the end of them.
    if (!dead && (doll.fatal ? !doll.flail : over)) die()
    const wet = area().sea && doll.hip.y < 0.5
    // It is over when they get no further, are in the sea, or come to the end of the map.
    if (dead && !watched && (wet || doll.stays > 2.5 || atEnd(doll.hip))) watched = now
    const gone = watched ? (now - watched) / 1000 : 0
    if (!leaving) $('#dark').style.opacity = clamp(gone / 0.6, 0, 1)
    if (dead) {
      // It waits for the map and the menu, or it would lie on top of them.
      if (gone > 0.6 && !fate && !leaving && !map && !pause.on && !board.on)
        fate = after(wet ? fill(HINTS.sea, { sea: area().sea }) : HINTS.cliff, [
          ...(canRetry() ? [[HINTS.retryInstead, askMark, 'back']] : []),
          [HINTS.slopeInstead, toSlope, 'runs'],
          [toLastTop(), () => goTo(lastTop()), 'top'],
          [HINTS.mapInstead, toggleMap, 'map'],
        ], { close: () => pause.open(), also: { view: toggleMap } })
    } else if (onRock()) {
      // Nobody can stand up there. Whoever is still on it after a while has to be fetched.
      if (doll.since > 14) die()
    } else if (doll.since > 6 || (doll.since > 2.4 && doll.speed < 0.5)) getUp()
  } else if (rides?.on) {
    rides.step(me, sec, dt, asked(dt), rig)
    acc = 0
  } else if (wait) stepQueue(chair, dt)
  else if (waits(false)) {
    acc = 0
    // The others ski on, and so does the clock that they share.
    if (net) race.step(dt, [me.p.x, me.p.z], [me.p.x, me.p.z])
  } else if (race.hold(dt)) acc = 0
  else if (!ride) {
    acc += dt
    while (acc > 1 / 120 && !doll) {
      const { x, z } = me.p,
        { yaw } = me
      tip.copy(me.n)
      const on = walks(me),
        input = me.rope ? lowering() : on ? strolling() : asked(1 / 120)
      steers = input.turn || 0
      striving = me.rope ? false : on ? !!input.go : input.forward || input.sprint || !!input.round
      if (me.rope) descend(me, input, world, 1 / 120, heard)
      else if (on) walk(me, input, world, 1 / 120, heard)
      else step(me, input, world, 1 / 120, heard)
      veer = Math.atan2(Math.sin(me.yaw - yaw), Math.cos(me.yaw - yaw)) * 120
      tip.subVectors(me.n, tip).multiplyScalar(120)
      // Nobody skis on ground that has not come yet. It is asked for long before, so this only happens when the network has gone.
      ropes?.cross(me, x, z, me.p.y - world.height(me.p.x, me.p.z))
      if (WIDE && !doll && world.hold(me, { x, z }, 1 / 120)) {
        late = now
        if ((missing += 1 / 120) > 1) runs.end('gone') // the race against everybody goes on
      } else missing = 0
      passed(1 / 120, x, z, doll ? doll.hip : me.p)
      if (!doll) trails(1 / 120)
      acc -= 1 / 120
    }
  }
  // On foot it takes a while to get anywhere, and only whoever cannot move at all is stuck.
  if (onSkis() && !waits() && !(walks(me) && me.v.length() > 0.3)) effort.step(dt, me.p, striving)
  else if (!waits()) effort.over()
  if (area().sea && !doll && !me.air && !fate && !leaving && me.p.y < WET) swim()
  if (!pause.on && !primer) {
    heli.step(dt, cam.position)
    aboard()
  }
  boom(dt)
  race.tick(dt, !net && waits(false))
  clash.step(dt, sec)
  balls.step(dt, sec)
  regain()
  if (race.on && !race.holds && (ride || wait || rides?.on)) leave()
  if (!free() && !net) hurry(sec)
  if (ride || rides?.riding) rode = true
  else if (rode && !rides?.on && !doll) gotOff()
  rides?.update(sec, cam.position, dt)
  lift.update(clock.liftSeconds(sec, HOURS), now)
  moveQueue(chair, dt)
  const speed = me.v.length(),
    queues = wait || rides?.on
  // They get off a chair and a drag lift as they sat there, and walk out of a cabin.
  if (ride || queues?.mode === 'ride') look.walk = ride || /chair|drag/.test(queues.lift.kind) ? 0 : 1
  hanging.length = 0
  if (me.rope) ropeSaid += dt
  ropeView()
  if (doll) doll.draw(acc * 120)
  else if (heli.pose(hero)) {
    // It has you in its door.
  } else if (rides?.pose(me, hero)) {
    // It has put you in your seat.
  } else if (ride) {
    const c = lift.chairs[ride.i]
    const { p, sit } = onSeat(c, ride.seat, ride.late)
    me.p.copy(p)
    hero.position.copy(me.p)
    hero.rotation.set(0, Math.PI, 0)
    hero.pose({ sit, crouch: 0.2 * (1 - sit) })
    if (c.off || ride.done) {
      if (ride.done) rig.on = false
      getOff(ride.done)
    }
  } else if (wait?.mode === 'off' && wait.sits && wait.t < W.RISE) {
    // Up from the seat.
    const k = wait.t / W.RISE
    hero.position.copy(me.p)
    hero.rotation.set(0, me.yaw, 0)
    hero.pose({ sit: 1 - k, crouch: 0.4 * k })
  } else {
    // How far the body leans comes from how hard the turn pulls, which is what holds a carve up.
    const pull = clamp(speed / 13, 0, 1) * (me.fakie ? -1 : 1), // backwards their left is on the other side
      lean = -(me.edge - 0.45 * me.slip * Math.sign(me.drift)) * pull
    look.lean += (lean - look.lean) * ease(9, dt)
    const planted = plant(
      look.plants,
      {
        ...{ x: me.p.x, z: me.p.z, speed, turn: steers, flick: me.flick, sharp: me.sharp, carves: me.since.forward > 0.3 && !me.flick },
        // Off a bump they are in the air for a moment, and plant it as they come down.
        free: !(me.fakie || me.trick || me.tuck || me.halt || me.plough > 0.3 || me.poling > 0.3 || me.sprint > 0.3 || queues || (me.air && me.airTime > 0.25)),
      },
      world.height,
      dt,
    )
    // Across a slope you stand up straight, not square to the snow, and that puts the uphill foot higher.
    const across = me.n.x * Math.cos(me.yaw) - me.n.z * Math.sin(me.yaw),
      upright = me.air ? 0 : Math.asin(clamp(across, -1, 1)) * 0.8
    look.roll += (clamp(lean * mix(0.85, 0.4, me.slip) + upright, -0.95, 0.95) - look.roll) * ease(9, dt)
    // The body faces wherever the player looks while the skis turn under it. The drone looks at the mountains by itself, so there it is
    // down the run. Whoever skis backwards looks over the shoulder on the inside of a long turn. A trick needs the whole body, and whoever
    // queues faces the way that they walk.
    // Nobody swings their head from side to side in short turns.
    swaps = me.edge * peeks < -0.3 ? swaps + dt : 0
    if (swaps > 1) peeks = -peeks
    look.glance += ((me.fakie && !me.trick && !queues ? peeks : 0) - look.glance) * ease(5, dt)
    const face =
      me.trick || look.grab > 0.02 || queues
        ? 0
        : me.fakie
          ? OVER * peeks
          : !droning()
            ? towardsView(me.yaw, rig.yaw + rig.look.yaw)
            : me.air
              ? 0
              : turned(me.p.x, me.p.z, me.yaw, speed, loose)
    look.skid += (face - look.skid) * ease(me.flick ? 20 : me.fakie ? 4 : 8, dt)
    look.over += (Math.max(me.over, me.drive * (me.fakie ? 0.3 : 1)) - look.over) * ease(8, dt)
    look.squash *= 1 - ease(5, dt)
    look.land += (Math.min(1, look.squash) - look.land) * ease(16, dt) // the arms and the chest go down after the legs
    look.air += ((me.air && !me.rail ? smooth(0.05, 0.25, me.airTime) : 0) - look.air) * ease(12, dt)
    look.astern += ((me.astern ? 1 : 0) - look.astern) * ease(8, dt)
    look.idle += ((me.air ? 0 : 1 - smooth(0.2, 0.9, speed)) * (1 - me.poling) * (1 - Math.abs(me.pace)) - look.idle) * ease(3, dt)
    // Off a jump they stretch, draw their legs up under them, and reach for the snow again just before it comes.
    const flies = me.air && !me.trick && !me.rail ? smooth(0.15, 0.45, me.airTime) : 0,
      lands = flies && me.p.y + me.v.y * 0.28 < world.height(me.p.x + me.v.x * 0.28, me.p.z + me.v.z * 0.28),
      // The snow is never quite smooth, and it is the knees that take it up.
      gone = me.p.x + me.p.z,
      hums = me.air ? 0 : 0.035 * smooth(3, 12, speed) * Math.sin(gone * 0.83) * Math.sin(gone * 0.31 + 1)
    look.reach += (Math.max(0, me.reach) * (1 - look.grab) - look.reach) * ease(14, dt)
    if (me.reach > 0.7) score.reached()
    const crouch = clamp(
      (me.tuck ? 0.95 : me.reach < 0 ? mix(0.2, 0.95, -me.reach) : mix(0.16, lands ? 0.02 : 0.42, flies) + 0.42 * me.drive + 0.24 * Math.abs(look.lean) + 0.15 * me.slip + hums) +
        look.squash * 0.6 -
        (me.time - me.released < 0.25 ? 0.2 : 0) -
        0.25 * me.light -
        0.28 * light(me), // the legs bend as deep snow pushes back, and stretch as they come up out of it
      0,
      1,
    )
    look.brake += ((me.mode === 'stop' && !me.air ? 1 : 0) - look.brake) * ease(8, dt)
    // On foot as far as the lift, but not on the way into the queue and on the way off, which is much faster than anybody walks.
    look.walk += ((queues && queues.mode !== 'glide' && queues.mode !== 'off' ? 1 : 0) - look.walk) * ease(6, dt)
    look.crouch += (crouch - look.crouch) * ease(13, dt)
    holds(look, me.trick?.shape || 0, dt)
    const turning = gather(look, me.trick, dt),
      rounds = Math.min(1, turning.set + turning.open + Math.abs(turning.whirl)) * (1 - look.grab)
    // Whoever is in a ball has drawn their legs up under them, and whoever is stretched out has not.
    look.lift += ((me.air && !me.rail && me.tuck ? mix(0.42, 0.1, rounds * (1 - turning.tuck)) : 0) - look.lift) * ease(10, dt)
    look.slant += (slant(me.trick) - look.slant) * ease(12, dt)
    look.roll += 0.1 * me.wobble * Math.sin(me.time * 13) * dt * 60
    const spot = shown().add(V(0, look.lift + HOP * me.light - me.sink + me.rise * acc, 0)),
      way = lying()
    if (me.air) leansOver(spot, way, me.v, turning.whirl)
    stand(
      hero,
      spot,
      way,
      pointed(),
      look.roll + look.slant,
      // What is left over between two steps counts here too. A spin is in the way that the skis point already.
      me.trick ? { flip: whipped({ at: me.trick.flip.at + me.trick.flip.rate * acc, goal: me.trick.flip.goal }) } : undefined,
    )
    if (me.rope && me.foot === 1) dangles(hero, shown(), lying(), pointed(), { ...me.rope, stake: [me.rope.x, me.rope.z], stride: me.stride, pole: me.poling })
    else if (walks(me)) strolls(hero, shown().add(V(0, -me.sink, 0)), lying(), pointed(), { foot: me.foot, stride: me.stride, pole: me.poling, speed, plumb: look.idle })
    else hero.pose({
      arm: me.trick || look.grab > 0.02 ? undefined : balls.arm(),
      reach: look.reach,
      turning,
      grab: look.grab,
      grip: look.grip,
      crouch: look.crouch,
      lean: look.lean,
      air: look.air,
      spread: me.fakie ? -me.plough : me.plough, // backwards the tails are together
      brake: look.brake,
      sprint: me.sprint * me.poling, // whoever is as fast as they can be sits down on their sledge
      walk: look.walk,
      sit: bracing(queues ? toSeat() : 1e9),
      carry: queues && !wait ? queues.gear || 0 : 0,
      roll: look.roll,
      skid: look.skid,
      glance: Math.abs(look.glance) < 0.01 ? 0 : look.glance,
      pole: me.poling,
      ...skis(me.n, me.yaw, speed, me.sprint),
      astern: look.astern,
      land: look.land,
      idle: look.idle,
      time: me.time,
      over: look.over * (1 - Math.abs(me.pace)),
      plants: hero.kind === 'ski' ? planted : undefined,
      pace: me.pace,
      stride: me.stride,
      ...(queues || me.rail ? null : plumbed(lying(), pointed(), look.idle)),
    })
  }
  // Whoever is carried off the lift, or knocked over, needs both hands.
  if (photo && (doll || photo.seat !== seat())) closePhoto()
  if (photo) hero.visible = photo.seat === 'cabin'
  const body = doll ? doll.seen : ride ? me.p : shown(),
    ground = world.height(body.x, body.z)
  U.me.value.set(body.x, ride || rides?.riding || heli.on ? 9 : Math.max(0, body.y - ground), body.z)
  U.who.value.set(body.x, body.y + 0.9, body.z, photo ? 0 : 1)
  drift(dt)
  if (WIDE) {
    world.follow(body.x, body.z, (doll?.goes ? doll.going(tumbles) : me.v).x, (doll?.goes ? tumbles : me.v).z, dt, Math.min(1.2, 80 * dt) * (hand && frames < 300 ? 0.5 : 1)) // at most 8 % of a frame, and less while a phone gets going
    paint.move(world.origin)
  }
  herd.step(body, now / 1000, dt)
  flagged.show()
  errands.step(body, cam.position, dt, tumbling.draws)
  inns.step(body, cam.position, dt, tumbling.draws)
  lamps.step(cam.position, dt)
  aim(body, speed, dt)
  const spotted = photo && !photo.busy && journal.look(insight(), now)
  if (spotted) photo.glass.sees(spotted)
  lookAhead(now)
  ropes?.swing(dt)
  snowTime += dt
  mine.now.value = others.now.value = snowTime
  fire.step(snowTime)
  rockets.step(dt)
  theirs.step(snowTime)
  myThrown.step(snowTime)
  const seats = [ride, ...[...friends.values()].map(onChair)].filter(Boolean)
  moveCrowd(sec, new Set(seats.map((s) => `${s.i} ${atSeat(s.seat).i}`)))
  showFriends(now, dt)
  strings.draw(hanging)
  ascent?.step(cam.position, { x: body.x, y: body.y, z: body.z, speed }, seconds(), dt)
  balls.show(dt)
  report(now)
  stage.show(cam.position, now)
  park.show(cam.position, now)
  race.show()
  feat.show(now)
  news.show(now, race.told)
  if (!map?.covers) draw()
  if (!playing) return // a test can ask for frames before play begins
  if (heli.hands) write('#speed', !settings.get('game.speed') ? '' : `${Math.round(heli.hands.speed * 3.6)}<small>km/h</small>`)
  else write('#speed', !settings.get('game.speed') || heli.on || ride || wait || doll || rides?.on ? '' : `${Math.round(speed * 3.6)}<small>km/h</small>`)
  bed?.step(dt, !!doll || waits())
  // A moment to say what has been discovered: on the snow and in nobody's way.
  if (!TEST) trek.step(
    dt,
    {
      ...{ x: body.x, z: body.z, riding: !!ride || !!rides?.riding || heli.on, fell: !!doll, snow: !(doll || ride || wait || rides?.on || waits(false) || leaving || (walks(me) && !area().wild)) },
      away: leaving,
      talks: errands.on || tale.on,
      races: race.on || race.told,
      ready: !(me.air || doll || dead || race.on || waits() || leaving || wait?.mode === 'off' || rides?.on?.mode === 'off' || $('#news').className),
    },
    cam.position,
  )
  const top = !TEST && topped({ x: body.x, z: body.z, carried: !!doll || me.air || heli.on || !!rides?.on })
  if (top) {
    const [over, name, under] = deeds.deed(top) ? TOPPED[area().id].first : TOPPED[area().id].again
    trek.tell.show({ size: 'full', over, name, under, colour: [196, 42, 30] })
  }
  const famous = !TEST && !top && playing && !(doll || heli.on || rides?.on) && waymarks?.passes(body)
  if (famous) {
    const [name, under] = PLACES[famous],
      lost = ASTRAY[area().id]
    trek.tell.show(famous === 'astray' ? { size: 'full', over: lost[0], name: lost[1], under: lost[2], colour: [196, 42, 30] } : { size: 'half', over: area().name, name, under, colour: [35, 80, 168] })
  }
  if (!TEST) remember(dt, {
    p: me.p,
    speed: me.rocket ? Math.min(speed, 20) : speed,
    hour,
    carried: !!(wait || ride || rides?.on || heli.on),
    lift: !!(ride || rides?.riding),
    off: !!doll || me.air || walks(me),
    friends: friends.size,
  })
  const words = hint(sec)
  say(words)
  lessons?.step(
    me,
    dt,
    !!(waits() || droning() || race.on || words || doll || ride || wait || rides?.on),
    input.how,
    pad.names,
  )
  const state = doing()
  touch.offer(offers(state))
  icons(state.mode)
  score.live(doll ? null : me.trick)
  const liftFar = !built ? 1e9 : Math.min(...[LIFT.z0, LIFT.z1].map((z) => Math.hypot(body.x - LIFT.x, body.z - z)))
  if (soundNow(now, 60))
    hear({
      hour,
      speed: ride || rides?.riding ? 6 : waits() ? 0 : doll ? doll.speed * 0.6 : speed,
      onSnow: !waits() && !walks(me) && !me.air && !ride && !doll && !wait && !rides?.on,
      piste: me.piste,
      deep: me.deep,
      rise: me.rise,
      slip: me.slip,
      ice: me.ice,
      slush: me.slush,
      lost: me.lost,
      hard: world.snow.hard,
      side: me.side,
      edge: Math.abs(me.edge),
      liftNear: Math.max(rides?.hum || 0, clock.liftOpen(sec, HOURS) || ride ? clamp(ride ? 0.5 : 1 - liftFar / 90, 0, 1) : 0),
      pubNear: chatter(pubs, body),
      machineNear: machines?.hum || 0,
      rocket: waits() ? 0 : rockets.loud(),
      idling: waits() ? 0 : rockets.hums(),
      heliNear: heli.near,
      riding: !!ride || !!rides?.riding,
    })
}
const pan = { yaw: 0, up: 0 },
  cuts = newCuts(),
  blink = $('#blink'),
  head = V(),
  inHand = { eye: V(), at: V(), fov: 0 } // where the camera in your hand is
let blinked = 0 // how dark the page is for that now
// The way that the picture looks now, whichever camera it comes from.
const seenFrom = () => {
  cam.getWorldDirection(gazes)
  return Math.atan2(gazes.x, gazes.z)
}
function aim(body, speed, dt) {
  // The arrow keys move the camera round you and up and down, and it starts and stops gently.
  const want = {
    yaw: ((key.ArrowLeft ? 1 : 0) - (key.ArrowRight ? 1 : 0) - pad.look.x) * swing.yaw,
    up: ((key.ArrowUp ? 1 : 0) - (key.ArrowDown ? 1 : 0) + pad.look.y) * swing.up,
  }
  if (photo) {
    // Here up means up, and not that the camera climbs over you.
    want.yaw += ((key.KeyA ? 1 : 0) - (key.KeyD ? 1 : 0)) * swing.yaw
    want.up = ((key.ArrowUp || key.KeyW ? 1 : 0) - (key.ArrowDown || key.KeyS ? 1 : 0) - pad.look.y) * swing.up
  }
  for (const k in pan) pan[k] += (want[k] - pan[k]) * ease(8, dt)
  const turns = want.yaw || want.up || Math.abs(pan.yaw) + Math.abs(pan.up) > 0.02
  if (turns && photo)
    lens.turn(photo.lens, pan.yaw * 1.1 * lens.steady(photo.lens) * dt, pan.up * 0.9 * lens.steady(photo.lens) * dt)
  else if (turns) turnView(pan.yaw * 1.5 * dt, pan.up * 0.8 * dt)
  let chased = false,
    held = '' // which of its places the camera has while nothing but the player turns it
  const calm = settings.get('camera.calm')
  if (!calm) letsGo(rig)
  const carried = !calm && rides?.view(rig, me, dt)
  if (calm) {
    const on = rides?.on,
      riding = !!ride || !!rides?.riding,
      flies = heli.on,
      who = flies ? hero.position : body
    held = flies || (riding && /cable|gondola/.test(on?.lift?.kind)) ? 'cabin' : on && !riding && rides.room < 1e3 ? 'house' : view.now
    let yaw = seenFrom()
    if (rig.mid.distanceTo(who) > 12) {
      // They have been brought somewhere else, so it has to choose a way to look, once.
      Object.assign(course, newCourse())
      const along = follow(course, world, who.x, who.z, dt, me.yaw).view
      yaw = heli.gaze ?? (riding ? rides?.beyond : on ? (rides.gaze ?? rides.yaw) : undefined) ?? along
    }
    // The keys and a stick go by the way that it looks, on a run as well as beside it.
    loose = !doll && !wait && !on
    holdStill(rig, who, yaw, dt, world.height, KEPT[held], flies ? 'helicopter' : riding ? 'lift' : on || wait ? 'queue' : '')
  } else if (carried) {
    // It has moved the camera.
  } else if (ride) {
    // The view is from behind you and a little to the side of the chair, and can be dragged round it. This one goes up towards negative z.
    const [from, to] = [SEATS.chair.eye, SEATS.chair.at].map(([side, ahead, up]) => V(side, up, -ahead))
    rig.on = false
    const { yaw } = rig.look,
      up = climbs(rig),
      turn = clamp(Math.abs(yaw) + Math.abs(up), 0, 1)
    rig.eye
      .copy(from)
      .applyAxisAngle(V(0, 1, 0), yaw)
      .add(body)
    rig.eye.y = Math.max(rig.eye.y + up * 8, world.height(rig.eye.x, rig.eye.z) + 1.1)
    rig.at
      .copy(to)
      .multiplyScalar(1 - turn)
      .add(body)
    lookUp(rig)
  } else {
    chased = true
    // Whoever gets off a lift sees where they can go, and for a moment after that the view does not make up its mind for them.
    const gaze =
        wait?.mode === 'off'
          ? W.looks(wait)
          : (rides?.gaze ?? (steady && performance.now() < steady.until ? steady.gaze : undefined)),
      off = wait?.mode === 'off' || rides?.on?.mode === 'off'
    if (!rig.on || off) Object.assign(course, newCourse())
    if (gaze !== undefined) course.sure = 0
    // It looks along the run, whatever the skis are doing, and beside the runs it stays where it was pointed until they have gone
    // another way for a while. Only someone who is
    // walking is seen from behind. The view stays where it is while they are slow, unless they have only just set off.
    // Whoever has their skis off walks the way that it looks, so there nothing but the player turns it.
    const walking = me.poling > 0.2 && speed < 4.5 && !walks(me),
      ahead = follow(course, world, body.x, body.z, dt, gaze ?? leads(me)).view
    loose = !doll && !wait && !rides?.on && gaze === undefined && (loose ? course.on < 0.65 : course.on < 0.35)
    const aims = balls.dotted,
      stays = aims || walks(me) || (loose && (rig.look.idle < 3 || (walking && !steers) || sideways())),
      yaw = off
        ? gaze
        : race.holds
          ? me.yaw // the run lies ahead, wherever they were looking when they read the sign
          : wait
            ? wait.mode === 'quit'
              ? 0
              : Math.PI
            : doll?.goes && doll.going(tumbles).setY(0).lengthSq() > 9
              ? Math.atan2(tumbles.x, tumbles.z) // the way that they fall, with the valley beyond
              : comes(
                rig,
                stays || pushing.climbs || (walking && sideways()) ? rig.yaw : walking ? leads(me) : doll || speed > (course.sure < 1 ? 1 : 4.5) || !rig.on ? ahead : rig.yaw,
                dt,
              ),
      room = W.roomBehind(rides ? rides.way : (off || gaze !== undefined) && home?.off, body, rig.on ? rig.yaw : yaw),
      queues = wait || (rides?.on?.lift?.loop && rides.on),
      soon = queues?.mode === 'lane' && queues.s < 6 && (wait ? 'chair' : queues.lift.kind), // how they are about to go up
      arm = soon
        ? { ...view.arm, room: 5, beside: SIDES[soon] }
        : { ...view.arm, falls: !!doll?.goes, room: Math.min(room, rides?.room ?? Infinity), over: (wait || rides?.on) && !off && !(rides?.room < 1e3) ? 1.9 : 0 }
    if (heli.gaze !== undefined) Object.assign(rig, { yaw: heli.gaze, turn: 0, gather: 0 })
    const looked = rig.yaw + rig.look.yaw
    if (rides?.on) chase(rig, body, rides.yaw, speed, dt, world.height, { ...arm, foot: true })
    else chase(rig, body, heli.gaze ?? yaw, speed, dt, world.height, { ...arm, foot: !!wait || walking || race.holds, free: !off && !wait && !race.holds && gaze === undefined, aims })
    const round = rig.yaw + rig.look.yaw - looked,
      came = Math.atan2(Math.sin(round), Math.cos(round))
    // More than that at once is a new place and not a turn.
    pushing.by = Math.abs(came) > 0.3 ? 0 : pushing.by + came
  }
  loose &&= chased || calm
  fov += (settings.get('camera.wide') + (calm ? 0 : clamp(speed, 0, 32) * 0.15 + 9 * me.blast) - fov) * (calm ? 1 : ease(3, dt))
  const seen = photo ? inHand : through(rig, fov, world, body, doll ? V() : me.v, dt, rig.yaw + rig.look.yaw, peaks, chased && !heli.on),
    { eye, at } = seen
  if (photo) {
    const { lens: l } = photo
    lens.zoom(l, Math.exp(-1.2 * pad.zoom * dt))
    lens.settle(l, dt)
    if (photo.seat === 'cabin') eye.copy(rig.eye)
    else
      eye.set(body.x + 0.25 * Math.sin(l.yaw), body.y + (photo.seat === 'chair' ? 1.35 : 1.62), body.z + 0.25 * Math.cos(l.yaw))
    lens.point(l, eye, at)
    seen.fov = l.fov
    photo.glass.step()
  }
  U.zoom.value = photo ? lens.finer(seen.fov) : 1
  // Here the place of the eye is settled, whichever camera it is. The one behind you comes in front of the walls that would hide you.
  // The drone flies round them by itself, and what is in your hand or belongs to a ride stays where it is.
  if (chased && !photo && !droning())
    clear(rig, head.set(body.x, body.y + 1.5, body.z), dt, world.sight, world.height, eye)
  if (calm && !photo && held !== 'cabin') {
    // It may come nearer, but it goes on looking the same way.
    const { x, y, z } = eye
    clear(rig, head.set(rig.mid.x, rig.mid.y + 1.5, rig.mid.z), dt, world.sight, world.height, eye)
    at.add(eye).sub(head.set(x, y, z))
  }
  if (!photo && !calm) errands.view(eye, at)
  if (!photo && !calm) heli.view(eye, at)
  cam.position.copy(eye)
  cam.lookAt(at)
  cam.fov = seen.fov
  // The view never swings round from one camera to another. The one in your hand goes its own way, and the helicopter's
  // begins and ends as the one behind the skier.
  if (photo || shot) forget(cuts)
  else {
    const key = me.rope && me.foot === 1 ? 'rope' : held ? `still ${held}` : errands.with ? `with ${errands.with.id}` : carried || (ride ? 'chair' : seen.flown ? 'drone' : rig.beside ? 'seat' : 'skier')
    cross(cuts, key, seen, body, dt, rides?.dark > 0.9 || !!leaving, !held)
    cam.position.copy(eye)
    cam.lookAt(at)
    cam.fov = seen.fov
  }
  if (cuts.dark !== blinked) blink.style.opacity = blinked = cuts.dark
  if (shot) {
    cam.position.set(...shot.p)
    cam.lookAt(...shot.l)
    cam.fov = shot.f || 55
  }
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
// `still` is for a single picture, which has none before it to be mixed with.
function draw(still) {
  U.foc.value = page.high / 2 / Math.tan((cam.fov * Math.PI) / 360)
  U.inv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse)
  snow(cam)
  around?.draw(cam, U.stars.value)
  sights(cam.position)
  waymarks?.draw(cam.position)
  overhang?.(cam.position)
  icefall?.(cam.position)
  ropes?.draw(cam.position)
  paint.castNear(gl, cam, world.parts)
  paths.lifts(inflow?.list, outflow?.list)
  old.draw(cam, snowTime)
  flat.draw(cam) // it paints those shadows
  if (!needed(quality)) {
    gl.render(scene, cam)
    if (quality.vignette) (film ||= filmFor(gl)).corners(cam)
    return
  }
  film ||= filmFor(gl)
  const shade = quality.ao && ((seen) => film.shade(seen, cam)),
    now = performance.now(),
    dt = still ? 0 : clamp((now - shownAt) / 1000, 0.004, 0.1)
  shownAt = now
  let seen
  if (quality.steady && !still) seen = (tripod ||= tripodFor(gl)).draw(scene, cam, U.who.value, shade)
  else {
    seen = film.take(scene, cam)
    if (shade) seen.texture = shade(seen)
  }
  film.show(seen, cam, still ? { ...quality, steady: false } : quality, { me: U.who.value, sun: U.sun.value, disc: U.disc.value, night: U.stars.value, dt })
  if (still) film.drop(quality) // a photo is so big that nobody wants to keep its pictures
}
// Brings the ground round a far away place, and the light on it. Whoever goes there must not see the picture until it is done.
// It takes as long as it must, unless a `limit` in seconds is given, and then it fails when that has passed.
async function travel(x, z, limit = Infinity) {
  travelling = true // nothing else may paint the light meanwhile
  try {
    if (limit < Infinity && !world.sure(x, z) && !(await world.reachable(limit))) throw new Error('The server is away')
    if (!(await world.settle(x, z, 700, limit))) throw new Error('The ground did not come')
    paint.move(world.origin)
    await paint.develop(gl, rest)
    world.arrive()
  } finally {
    travelling = false
  }
}
// The game is ready once its shaders are compiled, its ground is on the graphics card and its light is painted.
export const ready = (async () => {
  loaded(0.65)
  if (wanted()) import('./teacher.js').catch(() => {}) // it is not fetched in the first seconds of play
  await gl.compileAsync(scene, cam)
  loaded(0.8)
  paint.light(clock.hourAt(seconds()))
  if (WIDE) {
    const { x, z } = resume || first
    await travel(x, z)
    Object.assign(me, newSkier(x, z, world))
  } else await paint.develop(gl, rest)
  // What has been put there meanwhile needs shaders too, and those that come later are made out of sight.
  await gl.compileAsync(scene, cam)
  // The map comes before whatever else needs shaders from now on.
  if (!hand && !TEST)
    import('./model.js')
      .then((m) => (chart = m.keep(area().id)))
      .catch((e) => console.warn(e.message)) // then it is made when it is opened
  paint.ripen(gl, scene, cam)
  loaded(0.95)
})()
// A tablet may take the graphics card away while another app is open, and with it everything that only the card had.
$('#c').addEventListener('webglcontextlost', () => {
  // A phone also takes it from whoever goes to another app, however little they use.
  if (!room || document.hidden || performance.now() - back < 3000) return
  thrownOut = Date.now()
  room = headroom.lost(room)
  note(playing)
})
$('#c').addEventListener('webglcontextrestored', async () => {
  if (room) enrich(...wished())
  flat.again()
  old.again()
  if (WIDE) {
    world.forget()
    around?.again()
    stage.again()
    race.again()
    park.again()
    // Somebody may be on their way already, and two at a time would each wait for ground that the other one has given up.
    while (travelling) await rest()
    await travel(here().x, here().z)
  } else {
    await (TEST ? newHill(true) : atHome())
    stage.again()
    race.again()
    park.again()
    await paint.develop(gl, rest)
  }
  redraw()
})
// Handles for the tests and for the browser's console.
window.G = {
  put: (x, z, yaw = 0, speed = 0) => {
    leave()
    rides?.drop()
    heli.drop()
    fate?.remove()
    fate = null
    put(x, z, yaw, speed)
  },
  travel,
  goTo,
  flyTo,
  lastTop,
  spots,
  trek,
  toggleMap,
  map: () => map,
  me,
  key,
  world,
  scene,
  gl,
  cam,
  lift,
  friends,
  begin,
  heard,
  thrown: [myThrown, theirs],
  rockets,
  fire,
  seconds,
  look,
  score,
  wear,
  worn: () => worn,
  bed,
  hero: () => hero,
  dress,
  touch,
  openRides,
  rides: () => rides,
  inflow: () => inflow,
  outflow: () => outflow,
  machines: () => machines,
  heli,
  beyond,
  callIn,
  rig,
  crowd,
  present: () => present,
  nearby,
  mine,
  others,
  old,
  paths,
  lines,
  pack,
  doll: () => doll,
  riding: () => ride,
  waiting: () => wait,
  setClock: (s) => {
    base = s
    baseAt = performance.now()
    jumped()
  },
  setShot: (s) => {
    shot = s
  },
  run: (n, dt = 1 / 60) => {
    gl.setAnimationLoop(null)
    let t = last
    for (let i = 0; i < n; i++) frame((t += dt * 1000))
    last = performance.now()
    gl.setAnimationLoop(tick)
  },
  cost: (n = 24) => {
    gl.setAnimationLoop(null)
    const px = new Uint8Array(4),
      g = gl.getContext(),
      wait = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px)
    frame(last + 16)
    wait()
    const t = performance.now()
    let cpu = 0
    for (let i = 0; i < n; i++) {
      const a = performance.now()
      frame(last + 16.7)
      cpu += performance.now() - a
      wait()
    }
    const all = (performance.now() - t) / n
    last = performance.now()
    return { all: +all.toFixed(1), cpu: +(cpu / n).toFixed(1), calls: gl.info.render.calls, triangles: gl.info.render.triangles }
  },
  enrich,
  // Changes some of what quality.js says, for the sandbox.
  tryOut: (o, name, strokes) => {
    tried = o
    enrich(name, strokes)
  },
  room: () => room,
  asked,
  sharp: () => gl.getPixelRatio(),
  pause,
  view,
  peaks,
  photo: () => photo,
  takePhoto,
  journal,
  errands,
  insight,
  herd,
  onPhoto: lens.onPhoto,
  use,
  flagged,
  clash,
  balls,
  burst,
  tumbling,
  beside,
  pubs: () => inns,
  race,
  board,
  records: book,
  news,
  courses,
  traps,
  net: () => net,
  fps: async (ms = 2000) => {
    const a = frames,
      t = performance.now()
    await new Promise((r) => setTimeout(r, ms))
    return Math.round(((frames - a) / (performance.now() - t)) * 1000)
  },
}
