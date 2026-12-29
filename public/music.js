// The music follows the light: some songs for the day, some for the sunset and some for the night. The songs of one part take turns.
// tools/song.js gets a new one ready. Then its name goes in here.
const SONGS = [
  [6.5, ['high-altitude', 'deep-reverb', 'glacial-solitude']],
  [15, ['last-run-of-the-day']],
  [18, ['moonlit-snow']],
]
const LOUD = 0.3 // it stays under the sound of the snow
const REST = 20e3 // a while of quiet between two songs
export const songsAt = (hour) => (SONGS.findLast(([from]) => hour >= from) || SONGS.at(-1))[1]

// Returns a function that is told the hour, and changes the song when it is time.
export function musician(ctx, out) {
  let songs = null,
    now = null
  async function begin(turn) {
    const song = songs[turn % songs.length]
    const me = (now = { gain: ctx.createGain() })
    me.gain.gain.value = 0
    me.gain.connect(out)
    try {
      const r = await fetch(`music/${song}.mp3`, { priority: 'low' })
      if (!r.ok) throw new Error(`${song} ${r.status}`)
      me.url = URL.createObjectURL(await r.blob())
      if (now !== me) return URL.revokeObjectURL(me.url)
      me.el = new Audio(me.url)
      ctx.createMediaElementSource(me.el).connect(me.gain)
      me.el.onended = () => {
        me.due = false
        setTimeout(() => {
          if (now !== me) return
          end(me)
          begin(turn + 1)
        }, REST)
      }
      me.due = true
      me.el.play().catch(() => {}) // the next touch tries again
      me.gain.gain.setTargetAtTime(LOUD, ctx.currentTime, 2)
    } catch (e) {
      console.warn('The game is playing without music:', e.message)
    }
  }
  // A browser may hold the music back until you touch something, or stop it while another app plays.
  const again = () => now?.due && now.el.paused && now.el.play().catch(() => {})
  for (const e of ['keydown', 'pointerup']) addEventListener(e, again)
  function end(me) {
    me.gain.gain.setTargetAtTime(0, ctx.currentTime, 2)
    setTimeout(() => {
      me.el?.pause()
      me.gain.disconnect()
      if (me.el) URL.revokeObjectURL(me.url)
    }, 12e3)
  }
  return (hour) => {
    const next = songsAt(hour)
    if (next === songs) return
    songs = next
    if (now) end(now)
    begin(Math.floor(Math.random() * songs.length)) // so that a short visit does not always hear the same one
  }
}
