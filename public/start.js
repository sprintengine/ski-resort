// What happens before the game: the title, and then the model that you choose a mountain from. The game is only loaded after that.
import { choose, linked } from './areas.js'
import { glass } from './glass.js'
import { pad } from './pads.js'
import './options.js'
import { settings } from './settings.js'
import { level, startSound } from './sound.js'

const $ = (s) => document.querySelector(s),
  title = $('#start'),
  stage = $('#model'),
  form = $('#start form'),
  buttons = form.querySelectorAll('button'),
  turnOff = (off) => buttons.forEach((b) => (b.disabled = off)),
  next = () => new Promise((r) => requestAnimationFrame(r)),
  wait = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  form.elements.name.value = localStorage.getItem('name') || ''
} catch {}
// Safari only shows a button going down on a page that listens for touches.
addEventListener('touchstart', () => {}, { passive: true })

settings.on(['sound.all', 'sound.music', 'sound.effects'], (v, id) => level({ [id.slice(6)]: v / 100 }))
settings.on('sound.on', (on) => level({ muted: !on }))
let sheet = null
form.querySelector('.quiet').onclick = async (e) => {
  e.currentTarget.blur()
  sheet ||= import('./menu.js').then((m) => m.menu())
  ;(await sheet).open()
}
const dress = $('#dress')
dress.onclick = async () => {
  dress.disabled = true // it only opens once, however often it is pressed while it loads
  try {
    const [{ wardrobe }, { load }] = await Promise.all([import('./wardrobe.js'), import('./loadout.js')])
    dress.disabled = false
    dress.focus({ preventScroll: true }) // it comes back to here
    if (!title.inert) wardrobe(load())
  } catch (e) {
    console.error(e)
    dress.disabled = false
  }
}

// A game pad works everything before the game as well. It leaves out the name, which nobody can write with it.
const buttonsOf = (o) => () => [...o.querySelectorAll('button:not(:disabled, .behind)')],
  shown = (o) => () => !o.hidden && !o.inert
pad.screen({ on: shown(title), stops: buttonsOf(title) })
pad.screen({ on: () => glass.on, first: true, stops: () => [...document.querySelectorAll('#zoomed button')] })
let off = null // takes the model away from the pad

// The title comes first, and the rest is fetched while it is being read.
let coming = null
const fetchModel = () => (coming ||= import('./model.js').then((m) => m.model(stage)))
const ahead = () => {
  if (!linked) fetchModel().catch(() => (coming = null))
  const l = document.createElement('link')
  l.rel = 'modulepreload'
  l.href = 'main.js'
  document.head.append(l)
}
addEventListener('load', () => setTimeout(ahead, 100))

// Fades something out, and then takes it away.
async function fade(o) {
  o.inert = true
  o.style.opacity = 0
  await wait(750)
  o.hidden = true
}
async function choice() {
  const model = await fetchModel()
  window.M = model // for the tests and for the browser's console
  stage.inert = true // so that the second tap of a double tap on the title does not choose a mountain
  stage.hidden = false
  model.show()
  off = pad.screen({ on: shown(stage), stops: buttonsOf(stage), walk: true, look: (x, y) => model.spin(-x, y) })
  await next()
  await next()
  stage.style.opacity = 1
  await fade(title)
  stage.inert = false
  stage.focus() // so that the next thing that the keyboard comes to is the first mountain
  const { id, from, arrived } = await model.picked
  choose(id, from)
  await arrived
  off()
  // The page may stand still for a moment while the game starts. The browser moves a finished picture by itself, so the
  // camera seems to drift on however busy the page is.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('#model canvas').animate(
      { scale: [1, 1.3] },
      { duration: 14e3, easing: 'cubic-bezier(0.3, 0.1, 0.6, 1)', fill: 'forwards' },
    )
  return model
}
form.onsubmit = async (e) => {
  e.preventDefault()
  const name = form.elements.name.value.trim() || 'Skier',
    together = e.submitter?.value === 'together'
  try {
    localStorage.setItem('name', name)
  } catch {}
  startSound() // a tablet only allows this straight after a touch
  document.activeElement?.blur()
  turnOff(true)
  try {
    const model = linked ? null : await choice(),
      game = await import('./main.js')
    await game.ready
    await game.play({ name, together })
    // The first pictures of the game are the slowest, so they are drawn before anything gives way to them.
    await next()
    await next()
    await fade(model ? stage : title)
    model?.free()
    window.M = coming = null // so that nothing holds on to the model
    stage.remove()
    stage.replaceChildren() // its buttons would hold on to the model as well
    title.remove()
  } catch (e) {
    // Most likely the network has gone. A page keeps a module that did not load, so the next press starts it afresh.
    console.error(e)
    form.onsubmit = (e) => {
      e.preventDefault()
      location.reload()
    }
    title.hidden = title.inert = false
    title.style.opacity = 1
    stage.hidden = true
    turnOff(false)
  }
}
turnOff(false)
