// The sounds. Each one is a public domain recording, listed in sounds/README.md.
const FILES = ['snow', 'wind', 'crunch', 'hit', 'lift']
let ctx, out
const buf = {},
  loops = {}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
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
function loop(name, file, type, freq, rate = 1) {
  const s = ctx.createBufferSource(),
    g = ctx.createGain(),
    f = ctx.createBiquadFilter()
  s.buffer = buf[file]
  s.loop = true
  s.playbackRate.value = rate
  f.type = type
  f.frequency.value = freq
  g.gain.value = 0
  s.connect(f).connect(g).connect(out)
  s.start(0, Math.random() * s.buffer.duration)
  loops[name] = { s, g, f }
}
export async function startSound() {
  if (ctx) return
  try {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.9
    out.connect(ctx.destination)
    await Promise.all(
      FILES.map(async (n) => {
        const r = await fetch(`sounds/${n}.mp3`)
        if (!r.ok) throw new Error(`${n} ${r.status}`)
        buf[n] = await ctx.decodeAudioData(await r.arrayBuffer())
      }),
    )
    for (const n of ['snow', 'wind', 'lift']) buf[n] = seamless(buf[n])
    loop('glide', 'snow', 'lowpass', 1800, 0.9)
    loop('scrape', 'snow', 'highpass', 1500, 1.25)
    loop('powder', 'snow', 'lowpass', 480, 0.55)
    loop('wind', 'wind', 'lowpass', 900)
    loop('lift', 'lift', 'lowpass', 1500)
  } catch (e) {
    console.warn('The game is playing without sound:', e.message)
  }
}
const set = (n, v, rate, freq) => {
  const l = loops[n]
  if (!l) return
  const t = ctx.currentTime
  l.g.gain.setTargetAtTime(v, t, 0.06)
  if (rate) l.s.playbackRate.setTargetAtTime(rate, t, 0.08)
  if (freq) l.f.frequency.setTargetAtTime(freq, t, 0.08)
}
// Called on every frame with how the skier is moving.
export function hear({ speed, onSnow, piste, slip, side, edge, liftNear, riding }) {
  if (!loops.lift) return
  const s = clamp(speed / 22, 0, 1),
    on = onSnow ? 1 : 0,
    bite = clamp(slip * 0.8 + side / 9 + edge * 0.25, 0, 1.2)
  set('glide', on * piste * s * 0.45, 0.75 + s * 0.5)
  set('scrape', on * piste * s * bite * 0.75, 1 + s * 0.35 + slip * 0.2, 1100 + 1400 * (1 - slip))
  set('powder', on * (1 - piste) * s * (1.3 + bite), 0.5 + s * 0.3, 380 + 420 * s + 300 * bite)
  set('wind', 0.05 + s * s * 0.55 + (onSnow || riding ? 0 : 0.12), 0.9 + s * 0.35, 500 + 2200 * s)
  set('lift', liftNear * 0.35)
}
export function play(name, volume = 1, rate = 1, at = 0, length) {
  if (!buf[name] || !loops.lift) return
  const s = ctx.createBufferSource(),
    g = ctx.createGain()
  s.buffer = buf[name]
  s.playbackRate.value = rate * (0.93 + Math.random() * 0.14)
  g.gain.value = volume
  s.connect(g).connect(out)
  s.start(0, at, length)
}
export const crunch = (volume = 0.6, rate = 1) =>
  play('crunch', volume, rate, CRUNCHES[Math.floor(Math.random() * CRUNCHES.length)], 0.42)
const CRUNCHES = [0, 0.5, 1, 1.5]
export const mute = () => {
  if (!ctx) return false
  out.gain.value = out.gain.value ? 0 : 0.9
  return !out.gain.value
}
