// The music follows the light: one song for the morning, one for the afternoon, one for the sunset and one for the night.
const SONGS = [
  [6.5, 'morning-arpeggios'],
  [12, 'first-light-on-a-mountain'],
  [15, 'last-run-of-the-day'],
  [18, 'moonlit-snow'],
]
const LOUD = 0.3 // it stays under the sound of the snow
const REST = 20e3 // a while of quiet before a song comes round again
export const songAt = (hour) => (SONGS.findLast(([from]) => hour >= from) || SONGS.at(-1))[1]

// Returns a function that is told the hour, and changes the song when it is time.
export function musician(ctx, out) {
  let name = '',
    now = null
  async function begin(song) {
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
      const play = () => {
        me.due = true
        if (now === me) me.el.play().catch(() => {}) // the next touch tries again
      }
      me.el.onended = () => {
        me.due = false
        setTimeout(play, REST)
      }
      play()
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
    const song = songAt(hour)
    if (song === name) return
    name = song
    if (now) end(now)
    begin(song)
  }
}
