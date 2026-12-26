// The glass that a phone or a tablet is played on. The browser wants to do things with fingers as well: zoom, scroll, mark words and go
// to sleep. Here it is kept from them, on every screen from the title onwards, and a page that was zoomed all the same is put right.
// style.touch-action in index.html does most of it: nothing on the page can be zoomed or scrolled but what has the class `scrolls`.
const { document, visualViewport: view } = globalThis,
  root = document?.documentElement,
  QUICK = 350, // milliseconds between two taps that Safari takes for one double tap
  SLACK = 12 // points that a finger may move and still have tapped

export const glass = {
  zoomed: false, // the picture is bigger than the screen, and does not go back by itself
  upright: false, // a phone that is held upright, on which nobody can ski
  get on() {
    return glass.zoomed || glass.upright
  },
  where: () => null, // main.js says where the skier is, for the page to come back there
}
const heard = []
glass.heard = (f) => heard.push(f)
const tell = () => heard.forEach((f) => f())

// The address at which the same place is loaded afresh. A new page is never zoomed, and an old one that is only loaded again may be.
export function afresh(href, place, now) {
  const url = new URL(href)
  url.searchParams.set('again', now)
  if (place) for (const k of ['area', 'x', 'z', 'yaw']) url.searchParams.set(k, typeof place[k] === 'number' ? Math.round(place[k] * 100) / 100 : place[k])
  return url.href
}
// The place in such an address, or nothing.
export function placeIn(search) {
  const wish = new URLSearchParams(search),
    [x, z, yaw] = ['x', 'z', 'yaw'].map((k) => (wish.get(k) ? +wish.get(k) : NaN))
  return wish.has('again') && [x, z, yaw].every(Number.isFinite) ? { id: 'again', x, z, yaw } : null
}
// A desk with a touch screen may stand any way it likes, and so may a screen that is as big as a desk.
export const mustTurn = (portrait, coarse, shorter) => portrait && coarse && shorter < 1100

if (document) {
  const finger = matchMedia('(pointer: coarse)'),
    coarse = () => finger.matches && root.classList.add('coarse')
  coarse()
  finger.addEventListener('change', coarse)
  // A computer with a touch screen only shows that it has one when somebody touches it.
  addEventListener('pointerdown', (e) => e.pointerType === 'touch' && root.classList.add('coarse'), true)

  /* ---------- fingers ---------- */
  const stop = (e) => !glass.zoomed && e.cancelable && e.preventDefault(),
    firm = { passive: false, capture: true },
    field = (o) => o?.closest?.('input, textarea, select')
  for (const what of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(what, stop, firm)
  document.addEventListener('dblclick', stop, firm)
  document.addEventListener('touchmove', (e) => (e.touches.length > 1 || (e.scale ?? 1) !== 1) && stop(e), firm)
  // A browser makes no click of a tap while another finger is down, so nobody could press a button and steer. And it makes a zoom of
  // two quick ones. So a button is pressed here, and the browser hears nothing of it. The thumbs look after themselves, and so does the
  // model, but for the card on it and the way back.
  const mine = (o) => !!o && !o.closest('#thumbs') && (!o.closest('.model') || !!o.closest('.trip, .back'))
  const from = new Map()
  let last = -1e9,
    done = null // the buttons that have just been pressed here
  // Once another finger has moved, the browser cannot be asked any more to leave its click out.
  document.addEventListener(
    'click',
    (e) => {
      if (!e.isTrusted || !done || e.timeStamp - done.at > 600 || !done.buttons.has(e.target.closest?.('button')) || !e.detail) return
      e.preventDefault()
      e.stopImmediatePropagation()
    },
    true,
  )
  // A finger that moves a list, or stops one that still rolls on, has not pressed what lies under it.
  let rolled = -1e9
  document.addEventListener(
    'scroll',
    () => {
      rolled = performance.now()
      for (const f of from.values()) f.far = true
    },
    { passive: true, capture: true },
  )
  document.addEventListener(
    'touchstart',
    (e) => {
      const far = performance.now() - rolled < 80 && !!e.target.closest?.('.scrolls')
      for (const t of e.changedTouches) from.set(t.identifier, { x: t.clientX, y: t.clientY, far })
    },
    { passive: true, capture: true },
  )
  document.addEventListener(
    'touchmove',
    (e) => {
      for (const t of e.changedTouches) {
        const f = from.get(t.identifier)
        if (f && Math.hypot(t.clientX - f.x, t.clientY - f.y) > SLACK) f.far = true
      }
    },
    { passive: true, capture: true },
  )
  document.addEventListener(
    'touchend',
    (e) => {
      const quick = e.timeStamp - last < QUICK,
        taps = [...e.changedTouches].filter((t) => from.has(t.identifier) && !from.get(t.identifier).far)
      last = e.timeStamp
      for (const t of e.changedTouches) from.delete(t.identifier)
      if (glass.zoomed || field(e.target)) return
      const buttons = new Set(taps.map((t) => t.target.closest?.('button')).filter(mine))
      if (!buttons.size && !quick) return
      if (e.cancelable) e.preventDefault()
      if (buttons.size && field(document.activeElement)) document.activeElement.blur() // as it would by itself
      done = { buttons, at: e.timeStamp }
      for (const o of buttons) if (!o.disabled && !o.closest('[inert]')) o.click()
    },
    firm,
  )
  document.addEventListener('touchcancel', (e) => [...e.changedTouches].forEach((t) => from.delete(t.identifier)), { passive: true })

  /* ---------- a zoom that happened all the same ---------- */
  const tag = document.querySelector('meta[name=viewport]'),
    usual = tag.content
  let due = 0,
    card = null
  const lay = () => {
    if (card)
      Object.assign(card.style, {
        width: `${view.width * view.scale}px`,
        height: `${view.height * view.scale}px`,
        transform: `translate(${view.offsetLeft}px,${view.offsetTop}px) scale(${1 / view.scale})`,
      })
  }
  function settle(zoomed) {
    clearTimeout(due)
    due = 0
    if (glass.zoomed === zoomed) return
    glass.zoomed = zoomed
    root.classList.toggle('zoomed', zoomed)
    if (zoomed) {
      card = document.createElement('div')
      card.id = 'zoomed'
      card.setAttribute('role', 'alertdialog')
      card.innerHTML =
        '<div><h2>The picture is zoomed in</h2><p>Pinch it back to its size with two fingers, or let the game do it.</p><button type="button">Put it right</button></div>'
      card.querySelector('button').onclick = () => location.replace(afresh(location.href, glass.where(), Date.now()))
      document.body.append(card)
      lay()
    } else {
      card.remove()
      card = null
    }
    tell()
  }
  // First it is asked for politely. Some browsers go back when the page says anew how big it is.
  function ask() {
    if (field(document.activeElement)) document.activeElement.blur()
    tag.content = `${usual},minimum-scale=1`
    requestAnimationFrame(() => (tag.content = usual))
    due = setTimeout(() => settle(view.scale > 1.02), 400)
  }
  function look() {
    if (view.scale <= 1.02) settle(false)
    else if (!glass.zoomed) due ||= setTimeout(ask, 300)
    lay()
  }
  if (view) {
    for (const what of ['resize', 'scroll']) view.addEventListener(what, look)
    look() // a browser may bring a page back as it was, zoom and all
  }
  // An iPhone moves the page up to make room for its keyboard, and does not always move it back. Nobody could do that with a finger.
  document.addEventListener('focusout', (e) => field(e.target) && setTimeout(() => field(document.activeElement) || scrollTo(0, 0), 100))

  /* ---------- only on its side ---------- */
  const portrait = matchMedia('(orientation: portrait)')
  let locked = 0
  function turned() {
    const now = mustTurn(portrait.matches, finger.matches, Math.min(screen.width, screen.height))
    if (now === glass.upright) return
    glass.upright = now
    root.classList.toggle('upright', now)
    const o = document.querySelector('#turn')
    o.classList.remove('late')
    clearTimeout(locked)
    if (now) {
      o.querySelector('b').textContent = Math.min(screen.width, screen.height) < 600 ? 'Turn your phone' : 'Turn your tablet'
      if (field(document.activeElement)) document.activeElement.blur()
      locked = setTimeout(() => o.classList.add('late'), 4000)
    }
    tell()
  }
  portrait.addEventListener('change', turned)
  finger.addEventListener('change', turned)
  turned()

  /* ---------- a screen that stays awake ---------- */
  // The buttons of a game pad do not count as touches, so a phone would go dark in the middle of a run.
  let wanted = false,
    lock = null
  async function hold() {
    if (!wanted || lock || document.hidden) return
    try {
      lock = await navigator.wakeLock?.request('screen')
      lock?.addEventListener('release', () => (lock = null))
      if (!wanted) lock?.release()
    } catch {} // the battery may be too low for it
  }
  glass.awake = (on) => {
    if (wanted === on) return
    wanted = on
    if (on) hold()
    else lock?.release()
  }
  document.addEventListener('visibilitychange', hold)
}
