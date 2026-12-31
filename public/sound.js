// The sounds. Each one is a public domain recording, listed in sounds/README.md, unless it says here that it is made.
import { area } from './areas.js'
import { musician } from './music.js'
import { pubsOf } from './pubs.js'
import { scrape } from './scrape.js'
const LOOPS = ['glide', 'powder', 'carve', 'slush', 'wind', 'lift', ...(pubsOf(area().id).length ? ['pub'] : [])],
  FILES = [...LOOPS, 'step', 'fall', 'scream']
let ctx,
  out,
  effects, // everything but the music
  songs,
  music = () => {}
const buf = {},
  loops = {}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
// Blends the end of a recording into its start, so that it repeats without a click.
function seamless(b, fade = 0.5) {
  const f = Math.floor(fade * b.sampleRate),
    n = b.length - f,
    r = ctx.createBuffer(b.numberOfChannels, n, b.sampleRate)
  for (let c = 0; c < b.numberOfChannels; c++) {
    const a = b.getChannelData(c),
      d = r.getChannelData(c)
    for (let i = 0; i < n; i++) {
      const t = Math.min(1, i / f)
      d[i] = i < f ? a[i] * Math.sqrt(t) + a[n + i] * Math.sqrt(1 - t) : a[i]
    }
  }
  return r
}
function loop(name, freq) {
  const s = ctx.createBufferSource(),
    g = ctx.createGain(),
    f = ctx.createBiquadFilter()
  s.buffer = buf[name]
  s.loop = true
  f.type = 'lowpass'
  f.frequency.value = freq
  g.gain.value = 0
  s.connect(f).connect(g).connect(effects)
  s.start(0, Math.random() * s.buffer.duration)
  loops[name] = { s, g, f }
}
// The engine of a piste machine, which is no recording either: the slow knock of a big diesel with its overtones, the whine of what it
// drives, and the rattle of the tracks. Everything in it goes round a whole number of times, so that it repeats without a click.
function engine() {
  const long = 4,
    b = ctx.createBuffer(1, long * ctx.sampleRate, ctx.sampleRate),
    d = b.getChannelData(0),
    tone = (hertz, t, ph = 0) => Math.sin(2 * Math.PI * hertz * t + ph)
  let dull = 0
  for (let i = 0; i < d.length; i++) {
    const t = i / ctx.sampleRate,
      knock = 0.5 + 0.5 * tone(12, t)
    dull += (Math.random() * 2 - 1 - dull) * 0.12
    let v = dull * (0.25 + 0.5 * knock ** 3)
    for (let k = 1; k < 9; k++) v += (tone(36 * k, t, k * k) * (0.75 + 0.25 * tone(0.5, t, k))) / (1 + 0.8 * k)
    v += 0.05 * tone(412.25, t, 2 * tone(0.75, t))
    d[i] = Math.tanh(v * 0.8) * 0.5
  }
  return b
}
// The rotor of the helicopter: the slap of each blade as it goes by, the low air under it, and the thin whine of the turbine.
function rotor() {
  const long = 4,
    b = ctx.createBuffer(1, long * ctx.sampleRate, ctx.sampleRate),
    d = b.getChannelData(0),
    tone = (hertz, t, ph = 0) => Math.sin(2 * Math.PI * hertz * t + ph)
  let dull = 0,
    soft = 0
  for (let i = 0; i < d.length; i++) {
    const t = i / ctx.sampleRate,
      since = (t * 12.5) % 1, // of the time between two blades
      slap = Math.exp(-since * 7) * Math.min(1, since * 40)
    dull += (Math.random() * 2 - 1 - dull) * 0.2
    soft += (dull - soft) * 0.05
    let v = dull * (0.22 + 1.6 * slap) + 1.5 * soft
    v += slap * (tone(62.5, t) + 0.6 * tone(100, t, 1)) * 0.8
    v += 0.035 * tone(1840, t, tone(0.5, t)) + 0.02 * tone(2760, t)
    d[i] = Math.tanh(v) * 0.55
  }
  return b
}
// The rockets: a deep roar with a crackle in it, as a big fire has.
function roar() {
  const long = 5,
    b = ctx.createBuffer(1, long * ctx.sampleRate, ctx.sampleRate),
    d = b.getChannelData(0)
  let low = 0,
    mid = 0,
    pop = 0
  for (let i = 0; i < d.length; i++) {
    const t = i / ctx.sampleRate,
      hiss = Math.random() * 2 - 1
    low += (hiss - low) * 0.018
    mid += (hiss - mid) * 0.16
    if (Math.random() < 34 / ctx.sampleRate) pop = 0.5 + 0.5 * Math.random()
    pop *= 0.9965
    const beat = 1 + 0.22 * Math.sin(2 * Math.PI * 7 * t) + 0.14 * Math.sin(2 * Math.PI * 11.4 * t + 1)
    d[i] = Math.tanh((low * 6.5 + mid * 0.75) * beat + hiss * pop * 0.55 + 0.16 * Math.sin(2 * Math.PI * 46 * t)) * 0.6
  }
  return b
}
export async function startSound() {
  if (ctx) return
  try {
    ctx = new AudioContext()
    // A tablet holds the sound back until you touch it, and stops it when you go to another app.
    const wake = () => ctx.state !== 'running' && ctx.resume().catch(() => {})
    for (const e of ['keydown', 'pointerup', 'touchend']) addEventListener(e, wake) // not every Safari counts the second one
    ;[out, effects, songs] = Array.from({ length: 3 }, () => ctx.createGain())
    out.connect(ctx.destination)
    effects.connect(out)
    songs.connect(out)
    settle(0)
    music = musician(ctx, songs)
    await Promise.all(
      FILES.map(async (n) => {
        const r = await fetch(`sounds/${n}.mp3`, { priority: 'low' })
        if (!r.ok) throw new Error(`${n} ${r.status}`)
        buf[n] = await ctx.decodeAudioData(await r.arrayBuffer())
      }),
    )
    for (const n of LOOPS) {
      buf[n] = seamless(buf[n])
      loop(n, 6000)
    }
    const edge = scrape(ctx.sampleRate)
    buf.ice = ctx.createBuffer(1, edge.length, ctx.sampleRate)
    buf.ice.copyToChannel(edge, 0)
    buf.ice = seamless(buf.ice)
    loop('ice', 6000)
    buf.engine = engine()
    loop('engine', 300)
    buf.rotor = rotor()
    loop('rotor', 300)
    buf.rocket = seamless(roar())
    loop('rocket', 400)
  } catch (e) {
    console.warn('The game is playing without sound:', e.message)
  }
}
const set = (n, v, freq) => {
  const l = loops[n]
  if (!l) return
  const t = ctx.currentTime
  l.g.gain.setTargetAtTime(v, t, 0.09)
  if (freq) l.f.frequency.setTargetAtTime(freq, t, 0.12)
}
// Called on every frame with how the skier is moving. The recordings always play at the speed they were made at,
// because snow sounds wrong when it is slowed down or sped up. Going faster makes them louder and brighter instead.
export function hear({ hour, speed, onSnow, piste, deep = 1 - piste, rise = 0, slip, ice = 0, slush = 0, lost = 0, hard = 0, side, edge, liftNear, pubNear = 0, machineNear = 0, heliNear = 0, rocket = 0, idling = 0, riding }) {
  music(hour)
  if (!loops.lift) return
  const s = clamp(speed / 22, 0, 1),
    on = onSnow ? Math.sqrt(s) : 0,
    turn = clamp(slip * 0.8 + side / 9 + edge * 0.35, 0, 1),
    firm = Math.max(piste, 0.6 * (1 - deep)) // settled snow beside a run sounds of both
  set('glide', on * firm * 0.55 * (1 - turn * 0.5) * (1 - 0.75 * Math.max(ice, slush)), 2500 + 6500 * s)
  // Straight over ice the skis only rattle. Edges that find no hold on it scrape and chatter, loudly and high, and on a frozen run
  // every turn has a little of that.
  const scrapes = clamp(Math.max(lost * 4, turn), 0, 1)
  set('ice', on * Math.max(ice * mix(0.4, 1.25, scrapes), 0.45 * hard * turn * piste * (1 - deep)), mix(3500, 16000, Math.max(scrapes * ice, 0.5 * hard)))
  // Slush is wet and dull, and a turn pushes a heap of it aside.
  set('slush', on * slush * mix(0.6, 1.25, turn), mix(2200, 9000, turn))
  // Deep snow has no edge to scrape on.
  set(
    'carve',
    on * (1 - 0.9 * deep) * turn * (0.25 + 0.75 * firm) * 0.8 * (1 - 0.85 * ice) * (1 - 0.6 * slush),
    4000 + 9000 * s,
  )
  // It breathes with the skis as they ride up and down: a whump, a hush, and a whump again.
  const breath = clamp(1 - 0.9 * rise, 0.45, 1.9)
  set('powder', on * Math.max(1 - firm, deep) * 0.8 * mix(1, breath, deep), mix(1200 + 2600 * s, (500 + 1400 * s) * breath, deep))
  set('wind', (0.06 + s * s * 0.4) * (1 + 0.2 * deep) + (onSnow || riding ? 0 : 0.08), 1200 + 5000 * s)
  set('lift', liftNear * 0.7)
  set('engine', machineNear ** 2 * 0.45, 160 + 900 * machineNear ** 2)
  // Far away only its low beat is left.
  set('rotor', heliNear ** 2.2 * 0.75, 180 + 6500 * heliNear ** 3)
  // From near the hidden pair it is a low purr, and somebody who fires them hears all of it.
  set('rocket', Math.max(rocket * 0.85, idling ** 2 * 0.22), 260 + 5200 * rocket ** 1.5 + 500 * idling)
  set('pub', pubNear * 0.9, 700 + 9000 * pubNear) // from far away it is only a murmur
}
function play(name, volume, at, length) {
  // While the browser holds the sound back, they would pile up and all be heard at once afterwards.
  if (!buf[name] || !loops.lift || silent()) return
  const s = ctx.createBufferSource(),
    g = ctx.createGain()
  s.buffer = buf[name]
  s.playbackRate.value = 0.97 + Math.random() * 0.06
  g.gain.value = volume
  s.connect(g).connect(effects)
  s.start(0, at, length)
  return g.gain
}
// Each of these files holds several takes, one after another, so that the same one is not heard every time.
const take = (name, takes, gap) => (volume) => play(name, volume, Math.floor(Math.random() * takes) * gap, gap)
export const tread = take('step', 8, 0.7)
// The shutter of the camera is the shortest of those steps.
export const click = () => play('step', 0.3, 0.7, 0.06)
export const thud = take('fall', 4, 1.2)
// Skis, poles and boots that knock against each other, `much` from 0 to 1. Each knock is a short dry sound of wood, and the faster the
// two came together the more there are, all in a heap at first and then one by one.
export function clatter(much) {
  if (!ctx || silent()) return
  const many = Math.round(4 + 12 * much)
  let at = ctx.currentTime
  for (let i = 0; i < many; i++) {
    const g = ctx.createGain(),
      f = ctx.createBiquadFilter(),
      high = 420 + 900 * Math.random(),
      lasts = 0.03 + 0.06 * Math.random()
    f.type = 'bandpass'
    f.frequency.value = high * 2
    f.Q.value = 0.8
    g.gain.setValueAtTime((0.16 + 0.24 * much) * (1 - (0.7 * i) / many) * (0.6 + 0.4 * Math.random()), at)
    g.gain.exponentialRampToValueAtTime(0.0005, at + lasts)
    f.connect(g).connect(effects)
    // The overtones of a bar of wood do not go with each other as those of a string do.
    for (const times of [1, 2.76, 5.4]) {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = high * times
      o.connect(f)
      o.start(at)
      o.stop(at + lasts)
    }
    at += (0.012 + 0.05 * Math.random()) * (1 + (4 * i) / many)
  }
}
// A rush of air for each whole turn. It is a piece of the wind that swells and dies away.
export function whoosh() {
  const g = play('wind', 0.0001, 1 + Math.random() * 3, 0.42)
  if (!g) return
  const t = ctx.currentTime
  g.setValueAtTime(0.0001, t)
  g.linearRampToValueAtTime(0.5, t + 0.14)
  g.linearRampToValueAtTime(0.0001, t + 0.4)
}
// These are not recordings: a few soft notes, like a small wooden bell, because no recording climbs with the points.
const notes = (list, gap, volume) => {
  if (!ctx || silent()) return
  list.forEach((half, i) => {
    const t = ctx.currentTime + i * gap,
      g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(volume, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
    g.connect(effects)
    for (const [times, much] of [
      [1, 1],
      [3.9, 0.18],
    ]) {
      const o = ctx.createOscillator(),
        part = ctx.createGain()
      o.frequency.value = 523.25 * 2 ** (half / 12) * times
      part.gain.value = much
      o.connect(part).connect(g)
      o.start(t)
      o.stop(t + 0.55)
    }
  })
}
// One note more for each trick in the jump, and three that fall when they are lost.
export const banked = (times) => notes([0, 4, 7, 12, 16, 19].slice(0, times + 1), 0.075, 0.16)
export const lostAll = () => notes([-5, -9, -14], 0.13, 0.12)
// The numbers before a timed run, and a higher note for the start.
export const ticked = (left) => notes([left ? 7 : 19], 0, 0.16)
// Something has been discovered: one wide stroke of a wet brush, and then a deep bell that is a long time dying away. `soft` is for the
// smaller finds, which have a higher and shorter one. The music steps back for it.
// The rockets catch: a thump, and a rush of air that rises.
export function ignite() {
  if (!ctx || silent() || !buf.rocket) return
  const t = ctx.currentTime,
    s = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain(),
    o = ctx.createOscillator(),
    h = ctx.createGain()
  s.buffer = buf.rocket
  f.type = 'bandpass'
  f.Q.value = 0.7
  f.frequency.setValueAtTime(300, t)
  f.frequency.exponentialRampToValueAtTime(3200, t + 0.35)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(1.1, t + 0.06)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
  s.connect(f).connect(g).connect(effects)
  s.start(t, Math.random() * 3, 0.8)
  o.frequency.setValueAtTime(120, t)
  o.frequency.exponentialRampToValueAtTime(38, t + 0.25)
  h.gain.setValueAtTime(0.7, t)
  h.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
  o.connect(h).connect(effects)
  o.start(t)
  o.stop(t + 0.4)
}
export function found(soft = false) {
  if (!ctx || silent()) return
  const t = ctx.currentTime + 0.05,
    long = soft ? 0.45 : 0.8,
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
    d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  // The hairs hiss, and the paint under them is lower and slower.
  for (const [low, high, volume, late] of [
    [700, 2600, 0.16, 0],
    [260, 900, 0.3, 0.05],
  ]) {
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain()
    s.buffer = noise
    s.loop = true
    f.type = 'bandpass'
    f.Q.value = 0.9
    f.frequency.setValueAtTime(low, t + late)
    f.frequency.exponentialRampToValueAtTime(high, t + late + long)
    g.gain.setValueAtTime(0.0001, t + late)
    g.gain.linearRampToValueAtTime(volume * (soft ? 0.5 : 1), t + late + long * 0.35)
    g.gain.linearRampToValueAtTime(volume * 0.4, t + late + long * 0.8)
    g.gain.exponentialRampToValueAtTime(0.0001, t + late + long * 1.25)
    s.connect(f).connect(g).connect(effects)
    s.start(t + late)
    s.stop(t + late + long * 1.3)
  }
  const at = t + long * (soft ? 0.5 : 0.55),
    much = soft ? 0.1 : 0.2
  for (const [hertz, volume, lasts] of soft
    ? [[329.6, 1, 1.6], [493.9, 0.6, 1.4], [987.8, 0.15, 0.6]]
    : [[110, 1, 4.2], [164.8, 0.75, 3.6], [220.6, 0.35, 3], [329.6, 0.28, 2.4], [554.4, 0.1, 1.2]]) {
    const o = ctx.createOscillator(),
      g = ctx.createGain()
    o.frequency.value = hertz
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(much * volume, at + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, at + lasts)
    o.connect(g).connect(effects)
    o.start(at)
    o.stop(at + lasts + 0.05)
  }
  if (soft) return
  loud.back = true
  settle(0.12)
  clearTimeout(back)
  back = setTimeout(() => {
    loud.back = false
    settle(1.2)
  }, 3200)
}
let back = 0
// A camera: two short clicks, one for each curtain.
export function shutter() {
  play('step', 0.9, 0.05, 0.05)
  setTimeout(() => play('step', 0.6, 0.75, 0.05), 70)
}
// A long way down. It gets quieter as you fall, and the answer is what ends it.
const yell = take('scream', 2, 4)
export function scream() {
  const g = yell(0.55)
  g?.setTargetAtTime(0.12, ctx.currentTime + 0.6, 1.4)
  return () => {
    g?.cancelScheduledValues(ctx.currentTime)
    g?.setTargetAtTime(0, ctx.currentTime, 0.04)
  }
}
// Whether the browser still holds the sound back. It waits for a key or a click, and a game pad does not count.
export const silent = () => !!ctx && ctx.state !== 'running'
// How loud everything is, and the music and the rest of it, from 0 to 1. The key for the sound goes over the top of that, and so does
// a world that stands `still`, which has only its music. A phone that has been put `away` is silent.
const loud = { all: 1, music: 1, effects: 1, still: false, away: false, muted: false, back: false }
function settle(soon = 0.05) {
  if (!ctx) return
  for (const [g, v] of [
    [out, loud.muted || loud.away ? 0 : 0.9 * loud.all],
    [effects, loud.still ? 0 : loud.effects],
    [songs, loud.music * (loud.back ? 0.35 : 1)],
  ])
    if (soon) g.gain.setTargetAtTime(v, ctx.currentTime, soon)
    else g.gain.value = v
}
export function level(how) {
  Object.assign(loud, how)
  settle()
}
