// Fills the screen with the game.
import { settings } from './settings.js'
import './options.js'
const { document, desktop } = globalThis
// A page may only fill the screen when somebody has just asked for it, so the switch says what is true and not what was once chosen.
if (document && !desktop) {
  const truth = () => settings.set('graphics.fullscreen', !!document.fullscreenElement)
  // The bars of a phone's browser take a third of a screen that lies on its side, so the game fills it from the first touch on, and again
  // after a swipe has brought the bars back. The switch in the settings ends that. The browsers of an iPhone do not let a page do it, but
  // from its home screen the game has no bars.
  let wants = matchMedia('(pointer: coarse)').matches
  const touched = (e) => {
    if (wants && e.pointerType === 'touch' && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {})
  }
  addEventListener('pointerup', touched, true)
  truth()
  document.addEventListener('fullscreenchange', () => {
    truth()
    // Otherwise Escape leaves the full screen and never reaches the game. Only some browsers let a page have it.
    if (document.fullscreenElement) navigator.keyboard?.lock?.(['Escape']).catch(() => {})
    else navigator.keyboard?.unlock?.()
  })
  settings.on(
    'graphics.fullscreen',
    (on) => {
      if (on === !!document.fullscreenElement) return
      wants = on
      if (on) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(truth)
      else document.exitFullscreen().catch(() => {})
    },
    false,
  )
} else if (desktop) settings.on('graphics.fullscreen', (on) => desktop.fullscreen?.(on), false)
