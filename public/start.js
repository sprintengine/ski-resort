// What happens before the game: the title, and then the globe that you choose a mountain from. The game is only loaded after that.
import { fetchAll, GAME, GLOBE, leave, near } from './ahead.js'
import { choose, exploring, linked, named, start } from './areas.js'
import { glass } from './glass.js'
import { drawn } from './glyphs.js'
import { pad } from './pads.js'
import './options.js'
import './full.js'
import { onLoaded } from './loading.js'
import { settings } from './settings.js'
import { EXPLORE, fill, MENU, TITLE } from './text.js'
import { level, startSound } from './sound.js'
import * as mode from './mode.js'

const $ = (s) => document.querySelector(s),
  title = $('#start'),
  stage = $('#model'),
  form = $('#start form'),
  turnOff = (off) => form.querySelectorAll('button').forEach((b) => (b.disabled = off)),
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
for (const b of form.querySelectorAll('button')) b.prepend(drawn(b.value))
// How far somebody has come with the whole game, once there is something to tell.
const got = mode.total()
if (got.been) {
  const line = document.createElement('p'),
    much = document.createElement('b')
  line.className = 'whole'
  much.textContent = fill(EXPLORE.game, { percent: mode.percent(got.all) })
  line.append(much, ` ${fill(got.done ? EXPLORE.beenDone : EXPLORE.been, got)}`)
  form.prepend(line)
}
const quiet = form.querySelector('.quiets'),
  small = (text, icon) => {
    const b = Object.assign(document.createElement('button'), {
      type: 'button',
      className: 'quiet',
      disabled: true,
    })
    b.append(drawn(icon), text)
    quiet.append(b)
    return b
  },
  on = (text, icon, f) => {
    const b = small(text, icon)
    b.onclick = async () => {
      if (!pad.on) b.blur() // a pad comes back to it afterwards
      sheet ||= import('./menu.js').then((m) => m.menu())
      f(await sheet)
    }
  }
const dress = small(TITLE.character, 'rider')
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
on(MENU.settings, 'settings', (menu) => menu.open())
if (globalThis.desktop) {
  let page = null
  on(TITLE.friends, 'together', async (menu) => menu.page(MENU.together, (page ||= (await import('./company.js')).company())))
}
on(MENU.credits, 'credits', async (menu) => menu.page(MENU.credits, (await import('./credits.js')).CREDITS))

if (linked?.test) form.querySelector('[value=together]').hidden = true // nobody else is there
// An address that names a mountain goes there without the globe.
const from = start().id,
  told = exploring() || (linked && (linked.test || named())) // and it may say how to ski, or name the spot, and then nothing has to be asked
if (exploring()) settings.set('game.free', false)
// Asks how to ski before anything of the mountains can be seen, because whoever explores would rather not know what is there. The answer is
// whether somebody has chosen, and not gone back.
let back = null
const how = () =>
  new Promise((r) => {
    const el = document.createElement('div'),
      answer = (yes) => {
        back = null
        el.remove()
        form.classList.remove('asks')
        r(yes)
      },
      button = (icon, text, f, small) => {
        const b = Object.assign(document.createElement('button'), { type: 'button', onclick: f })
        b.append(drawn(icon), text)
        if (small) b.append(Object.assign(document.createElement('small'), { textContent: small }))
        el.append(b)
        return b
      },
      ways = [
        ['explore', TITLE.explore, TITLE.exploreHint, false],
        ['pin', TITLE.anywhere, TITLE.anywhereHint, true],
      ]
    el.className = 'how'
    for (const [icon, text, small, free] of ways)
      button(icon, text, () => (settings.set('game.free', free), answer(true)), small)
    button('back', MENU.back, (back = () => answer(false))).className = 'quiet'
    form.classList.add('asks')
    form.append(el)
    // The second tap of a double tap lands where the answers are now.
    el.inert = true
    setTimeout(() => {
      el.inert = false
      el.firstChild.focus({ preventScroll: true })
    }, 400)
  })

// A game pad works everything before the game as well. It leaves out the name, which nobody can write with it.
const buttonsOf = (o) => () => [...o.querySelectorAll('button:not(:disabled, .behind)')].filter((b) => !b.closest('[hidden]')),
  shown = (o) => () => !o.hidden && !o.inert
pad.screen({ on: shown(title), stops: () => buttonsOf(title)().filter((b) => b.offsetParent && !b.closest('[inert]')), walk: 'rows', get back() { return back } })
pad.screen({ on: () => glass.on, first: true, stops: () => [...document.querySelectorAll('#zoomed button')], walk: 'rows' })
let off = null // takes the model away from the pad

// The title comes first, and the rest is fetched while it is being read.
let coming = null,
  leaves = null // goes back from the globe to the title
const fetchGlobe = () => (coming ||= import('./globe.js').then((m) => m.globe(stage, { near, left: leave, leave: () => leaves?.() })))
const ahead = async () => {
  if (linked) near(linked.id, start())
  else {
    fetchAll(GLOBE)
    await fetchGlobe().catch(() => (coming = null))
  }
  fetchAll(GAME)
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
  const globe = await fetchGlobe()
  window.M = globe // for the tests and for the browser's console
  stage.inert = true // so that the second tap of a double tap on the title does not choose a mountain
  stage.hidden = false
  globe.show()
  off = pad.screen({
    on: shown(stage),
    stops: () => buttonsOf(stage)().filter((b) => b.offsetParent), // the places, the card and the way back come and go
    walk: true,
    begin: () => globe.begin(),
    step: (dx, dy) => globe.step(dx, dy),
    look: (x, y, nearer) => globe.spin(-x, y, nearer),
    back: () => globe.back(),
  })
  await next()
  await next()
  stage.style.opacity = 1
  await fade(title)
  stage.inert = false
  stage.focus() // so that the next thing that the keyboard comes to is the first place, and Enter goes to the last one
  const picked = await Promise.race([globe.picked, new Promise((r) => (leaves = r))])
  leaves = null
  if (!picked) {
    off()
    globe.hide()
    title.hidden = false
    await next()
    title.style.opacity = 1
    title.inert = false
    await fade(stage)
    return null
  }
  const { id, from, explore, arrived, loaded } = picked
  choose(id, from, explore)
  onLoaded(loaded)
  await arrived
  off()
  return globe
}
// Takes the picture of the model away with one broad stroke of a brush. The edge of the stroke is a picture with bristles, a third as
// wide as the mask, and only the place of the mask moves.
async function wipe(o) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !CSS.supports('mask-size', '300% 100%')) return fade(o)
  // Two rows of pointed hairs, of which the front one is thin paint. The brush is round, so its middle is ahead.
  const row = (far, long, seed) => {
    let path = 'M100 0'
    for (let k = 0; k <= 170; k++) {
      const y = k / 1.7,
        noise = Math.abs(Math.sin(k * 12.99 + seed) * 43758.5) % 1,
        round = far + 5 * (y / 50 - 1) ** 2 + 0.9 * Math.sin(y * 0.21 + seed) + 0.5 * Math.sin(y * 0.67 + seed)
      path += `L${(round - (k % 2 ? long * noise * noise : 0)).toFixed(2)} ${y.toFixed(2)}`
    }
    return `${path}L100 100Z`
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${row(43, 9, 1)}" opacity=".45"/><path d="${row(45, 11, 5)}"/></svg>`
  o.inert = true
  o.style.mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}") 100% 0 / 300% 100% no-repeat`
  await o.animate(
    { maskPosition: ['100% 0', '0% 0'] },
    { duration: 900, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' },
  ).finished
  o.hidden = true
}
form.onsubmit = async (e) => {
  e.preventDefault()
  const name = form.elements.name.value.trim() || TITLE.noName,
    together = e.submitter?.value === 'together'
  try {
    localStorage.setItem('name', name)
  } catch {}
  startSound() // a tablet only allows this straight after a touch
  document.activeElement?.blur()
  turnOff(true)
  if (!told && !(await how())) return turnOff(false)
  try {
    // Whoever follows a link to a spot begins there, also with a map that is still blank.
    if (linked) choose(linked.id, from, !named() && !mode.free())
    const model = linked ? null : await choice()
    if (!linked && !model) return turnOff(false)
    const game = await import('./main.js')
    await game.ready
    await game.play({ name, together })
    // The first pictures of the game are the slowest, so they are drawn before anything gives way to them.
    await next()
    await next()
    onLoaded(() => {}) // the bar goes with the stage
    await (model ? wipe(stage) : fade(title))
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
