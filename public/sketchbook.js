// The sketchbook as you see it: an open book over the menu, with a pencil drawing on every page that still waits for a photo. journal.js
// knows what is in it. A page is turned with the arrows, the bumpers of a pad or a finger.
import { isFree } from './album.js'
import { face } from './clock.js'
import { input } from './input.js'
import { pad, toward } from './pads.js'
import { drawing } from './pencil.js'
import { nameFor, save } from './photo.js'
import { stroke } from './strokes.js'

const make = (tag, props = {}, ...inside) => {
  const o = document.createElement(tag)
  for (const [k, v] of Object.entries(props))
    if (k in o) o[k] = v
    else o.setAttribute(k, v)
  o.append(...inside)
  return o
}
const TAPE = ['#ff5a2e', '#1f9e94', '#e08a12', '#8a55d6', '#e5487f', '#3f74e0'],
  ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
  CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  TICK = '<svg class="tick" viewBox="0 0 42 42" aria-hidden="true"><path d="M3 20C6 18 9 19 11 23L14 29C19 17 27 8 39 2 40 2 41 3 40 4 31 13 22 26 17 38 16 41 12 41 11 38 9 32 6 26 2 22 2 21 2 20 3 20Z"/></svg>'
// The stamps: a ring that is printed a little unevenly, with a picture in it.
const INSIDE = {
  eye: '<path d="M22 50Q36 34 50 34T78 50Q64 66 50 66T22 50Z"/><circle cx="50" cy="50" r="9"/><circle cx="50" cy="50" r="3.4" fill="currentColor"/><path d="M34 28l-4-7M50 25v-8M66 28l4-7"/>',
  lens: '<path d="M27 40h28v20H27zM55 36h15v28H55zM70 40l6-3v26l-6-3M33 40v-6h12v6M34 60v8h12v-8"/><path d="M62 36v28"/>',
  signed: '<path d="M24 58C30 34 38 30 38 40S28 66 34 64 46 44 50 46 44 62 50 60 58 44 62 48 56 62 64 58L78 46M30 72Q52 66 74 69"/>',
  carry: '<path d="M30 46h40v26H30zM30 46l8-12h24l8 12M50 34v38M30 56h40"/>',
  heart: '<path d="M50 72C30 58 26 46 32 38S48 36 50 46C52 36 62 32 68 38S70 58 50 72Z"/>',
  hat: '<path d="M30 60Q30 36 50 36T70 60M27 60h46v10H27zM36 60v10M45 60v10M54 60v10M63 60v10"/><circle cx="50" cy="30" r="6"/>',
}
export const stampPicture = (id, seed = 1) => {
  const ring = (r, k) =>
    `<path d="M${Array.from({ length: 49 }, (_, i) => {
      const a = (i / 48) * 2 * Math.PI,
        q = r + 0.7 * Math.sin(a * 5 + seed + k) + 0.5 * Math.sin(a * 11 + k)
      return `${(50 + q * Math.cos(a)).toFixed(1)} ${(50 + q * Math.sin(a)).toFixed(1)}`
    }).join('L')}Z"/>`
  return `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ring(46, 0).replace('<path', '<path stroke-width="4"')}${ring(39, 2)}${INSIDE[id]}</svg>`
}

// Lies over everything until it is closed. `name` is the mountain, `more` has stamps from other parts of the game, and `done` is called
// when the book has gone. The photos take a moment to be found, and then `wanted` says whether anybody still waits for it.
export async function sketchbook(journal, { name, more = [], done = () => {}, wanted = () => true }) {
  const photos = await journal.photos.all(journal.area)
  if (!wanted()) return null
  const urls = new Map(),
    urlOf = (p) => urls.get(p.id) || (urls.set(p.id, URL.createObjectURL(p.blob)), urls.get(p.id)),
    from = document.activeElement
  let at = 0, // the page on the left
    big = null, // the photo or the drawing that is looked at closely
    open = true,
    sheets = []
  // Every page as the things that are on it.
  let each = 0 // how many things there are on one page
  function lay() {
    each = innerHeight > 500 ? 6 : 4
    const chunk = (list) => Array.from({ length: Math.ceil(list.length / each) }, (_, i) => list.slice(i * each, i * each + each)),
      free = photos.filter((p) => isFree(p.id))
    sheets = chunk(journal.pages).map((list) => ({ title: name, cells: list.map((page) => ({ page, photo: journal.pictureOf(photos, page.id) })) }))
    const stamps = [...journal.stamps(), ...more]
    // They go under the last things if there is room.
    if (each > 4 && sheets.at(-1).cells.length < 3) sheets.at(-1).stamps = stamps
    else sheets.push({ title: 'Stamps', stamps })
    if (sheets.length % 2) sheets.push({ title: '', blank: true })
    if (free.length) sheets.push(...chunk(free.map((photo) => ({ photo }))).map((cells) => ({ title: 'Your other photos', cells })))
    else sheets.push({ title: 'Your other photos', note: 'Whatever else you take a photo of comes here. The newest 24 stay in the book.' })
    if (sheets.length % 2) sheets.push({ title: '', blank: true })
  }
  const spread = make('div', { className: 'spread' }),
    button = (className, label, html, press) => make('button', { type: 'button', className, 'aria-label': label, innerHTML: html, onclick: press }),
    before = button('turn before', 'The page before', ARROW, () => turn(-1)),
    after = button('turn after', 'The next page', ARROW, () => turn(1)),
    shutIt = button('away', 'Close the sketchbook', CROSS, () => close()),
    // The buttons come after the pages, or the first thing that a pad or the Tab key finds would be the way out.
    el = make('div', { id: 'book', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Sketchbook of ${name}` }, make('div', { className: 'cover' }, spread, before, after, shutIt)),
    behind = [...document.body.children].filter((o) => !o.inert && !/^(SCRIPT|CANVAS)$/.test(o.tagName))
  for (const o of behind) o.inert = true
  document.body.append(el)
  const single = () => el.classList.toggle('single', innerWidth < 700 || innerWidth < innerHeight),
    step = () => (single() ? 1 : 2)

  function print({ page, photo }, i) {
    const text = page?.text || photo.seen[0] || photo.place,
      ticked = page && journal.filled(page.id),
      b = make('button', { type: 'button', className: photo ? 'print' : ticked ? 'print drawn ticked' : 'print drawn' })
    b.style.setProperty('--turn', `${[-1.2, 0.9, 1.3, -0.8, 0.6, -1.4][i % 6]}deg`)
    b.style.setProperty('--tape', TAPE[(i * 5 + 1) % TAPE.length])
    b.style.setProperty('--tape2', TAPE[(i * 5 + 3) % TAPE.length])
    const frame = make('span', { className: 'frame' })
    if (photo) frame.append(make('img', { src: urlOf(photo), alt: '' }))
    else frame.innerHTML = drawing(page.draw) + (ticked ? TICK : '')
    b.append(
      frame,
      make('b', { textContent: text }),
      make('small', { textContent: photo ? `${photo.place}, ${face(photo.hour)}` : page.together ? 'When you ski together' : '' }),
    )
    b.onclick = () => closer({ page, photo })
    return b
  }
  function leaf(sheet, side, k) {
    const o = make('section', { className: `leaf ${side}`, 'aria-label': sheet?.title || 'An empty page' }),
      paper = make('div', { className: 'paper' })
    paper.style.clipPath = stroke(k + 3, 0.007, 0.011)
    o.append(paper)
    if (!sheet || sheet.blank) return o
    const { n, of } = journal.count,
      goesOn = side === 'right' && sheets[k - 1].title === sheet.title,
      head = make('header', {}, make('h2', { textContent: goesOn ? '' : sheet.title }))
    if (sheet.cells?.[0]?.page && !goesOn) head.append(make('p', { textContent: `${n} of ${of} filled` }))
    else if (goesOn && k === 1 && !n) head.append(make('p', { textContent: `${input.how === 'touch' ? 'The camera in the menu' : input.words('<b>P</b>').replace(/<[^>]+>/g, '') + ' takes out the camera, which'} finds these by itself` }))
    o.append(head)
    if (sheet.cells) o.append(make('div', { className: sheet.stamps ? 'cells few' : 'cells' }, ...sheet.cells.map((c, i) => print(c, i + k * 5))))
    if (sheet.stamps)
      o.append(
        make(
          'div',
          { className: 'stamps' },
          ...sheet.stamps.map((s, i) => {
            const round = make('div', { className: s.has ? 'stamp has' : 'stamp', innerHTML: stampPicture(s.picture || s.id, i) })
            round.style.color = s.has ? TAPE[(i * 2) % TAPE.length] : ''
            round.style.rotate = `${[-9, 6, -4, 8, -6, 4][i % 6]}deg`
            return make('div', { className: 'one' }, round, make('b', { textContent: s.name }), make('small', { textContent: s.text }))
          }),
        ),
      )
    if (sheet.note) o.append(make('p', { className: 'note', textContent: sheet.note }))
    return o
  }
  function draw() {
    const two = step() === 2
    if (two) at -= at % 2
    spread.replaceChildren(leaf(sheets[at], two ? 'left' : 'only', at), ...(two ? [leaf(sheets[at + 1], 'right', at + 1)] : []))
    before.style.visibility = at ? '' : 'hidden'
    after.style.visibility = at + step() < sheets.length ? '' : 'hidden'
    // What is not on these pages lets go of its picture.
    const seen = new Set([...spread.querySelectorAll('img')].map((o) => o.src))
    for (const [id, url] of urls)
      if (!seen.has(url) && big?.photo?.id !== id) {
        URL.revokeObjectURL(url)
        urls.delete(id)
      }
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  function turn(by, keep = false) {
    if (big) return
    const to = at + by * step()
    if (to < 0 || to >= sheets.length) return
    at = to
    draw()
    if (!calm) spread.animate([{ opacity: 0.25, translate: `${by * 18}px 0` }, { opacity: 1, translate: '0 0' }], { duration: 190, easing: 'ease-out' })
    const all = stops()
    if (!keep || !all.includes(document.activeElement)) (by > 0 || keep ? all[0] : all.findLast((b) => b.matches('.print')))?.focus({ preventScroll: true })
  }

  /* ---------- one of them, large ---------- */
  function closer(what) {
    const { page, photo } = what,
      back = document.activeElement,
      words = make('div', { className: 'words' }),
      row = make('div', { className: 'row' }),
      add = (text, press, className = '') => {
        const b = make('button', { type: 'button', textContent: text, className, onclick: () => press(b) })
        row.append(b)
        return b
      }
    big = { ...what, back }
    words.append(make('h2', { textContent: page?.text || photo.seen.slice(0, 3).join(', ') || photo.place }))
    if (photo) {
      const date = new Date(photo.at).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })
      words.append(make('p', { textContent: `${photo.place}, ${face(photo.hour)}. Taken on ${date}` }))
    } else
      words.append(
        make('p', {
          textContent: journal.filled(page.id)
            ? 'You have done this one, but its photo is not on this machine.'
            : page.hint || 'Take out the camera, and it will tell you when this is in the picture.',
        }),
      )
    add('Back', leaveIt, 'first')
    if (photo) {
      add(input.how === 'touch' && navigator.canShare ? 'Share' : 'Save to this device', async (b) => {
        const said = await save(photo.blob, nameFor(journal.area, photo.hour), input.how === 'touch').catch(() => 'That did not work')
        if (said) b.textContent = said
      })
      // A photo of something that has its page already can take the place of the one that is there.
      const fits = isFree(photo.id) && journal.pages.find((c) => photo.fits?.includes(c.id))
      if (fits)
        add(`Use it for “${fits.text}”`, async (b) => {
          b.disabled = true
          if (await journal.place(photo, fits.id)) await again()
          leaveIt()
        })
      if (!page || isFree(photo.id) || photo.id.endsWith(`/${page.id}`))
        add('Delete photo', async (b) => {
          if (!b.sure) {
            b.sure = true
            b.textContent = 'Press again to delete it'
            return void setTimeout(() => ((b.sure = false), (b.textContent = 'Delete photo')), 4000)
          }
          await journal.photos.drop(photo.id)
          await again()
          leaveIt()
        })
    }
    const sheet = make('div', { className: photo ? 'sheet' : 'sheet drawn' }),
      o = make('div', { className: 'big' }, sheet)
    if (photo) sheet.append(make('img', { src: urlOf(photo), alt: `A photo of ${photo.seen.join(', ') || photo.place}` }))
    else sheet.insertAdjacentHTML('beforeend', drawing(page.draw))
    sheet.append(words, row)
    big.o = o
    spread.inert = before.inert = after.inert = true
    shutIt.style.visibility = 'hidden'
    el.append(o)
    row.firstChild.focus({ preventScroll: true })
  }
  async function again() {
    photos.splice(0, photos.length, ...(await journal.photos.all(journal.area)))
    lay()
    at = Math.min(at, sheets.length - 1)
  }
  function leaveIt() {
    if (!big) return
    const { o, back, page, photo } = big
    o.remove()
    big = null
    spread.inert = before.inert = after.inert = false
    shutIt.style.visibility = ''
    const i = [...spread.querySelectorAll('.print')].indexOf(back)
    draw()
    const all = [...spread.querySelectorAll('.print')]
    ;(all[Math.min(i, all.length - 1)] || shutIt).focus({ preventScroll: true })
  }

  /* ---------- keys, pads and fingers ---------- */
  const stops = () =>
      big
        ? [...big.o.querySelectorAll('button')]
        : [...spread.querySelectorAll('.print'), ...[before, after, shutIt].filter((b) => b.style.visibility !== 'hidden')],
    middle = (b) => {
      const { x, y, width, height } = b.getBoundingClientRect()
      return [x + width / 2, y + height / 2]
    },
    screen = {
      stops,
      walk: true,
      back: () => (big ? leaveIt() : close()),
      close: () => close(),
      turn: (by) => turn(by, true),
    },
    shut = pad.screen(screen)
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code],
      page = { PageUp: -1, PageDown: 1 }[e.code]
    if (e.code !== 'Escape' && !way && !page) return
    e.preventDefault()
    e.stopPropagation()
    if (page) return turn(page, true)
    if (!way) return void (e.repeat || screen.back())
    const all = stops().filter((b) => big || b.matches('.print')),
      here = all.indexOf(document.activeElement),
      to = here < 0 ? 0 : toward(middle(all[here]), all.map(middle), ...way)
    if (all[to]) all[to].focus({ preventScroll: true, focusVisible: true })
    else if (way[0]) turn(way[0])
  }
  let finger = null,
    swiped = false
  spread.onpointerdown = (e) => {
    finger = { x: e.clientX, y: e.clientY }
    swiped = false
  }
  spread.onpointerup = (e) => {
    const far = finger ? e.clientX - finger.x : 0
    if (Math.abs(far) > 50 && Math.abs(far) > 1.5 * Math.abs(e.clientY - finger.y)) {
      swiped = true
      turn(far < 0 ? 1 : -1)
    }
    finger = null
  }
  spread.addEventListener('click', (e) => swiped && (e.stopPropagation(), (swiped = false)), true)
  const onSize = () => {
    if (big) return
    if (each !== (innerHeight > 500 ? 6 : 4)) {
      lay()
      at = 0
    }
    draw()
  }
  addEventListener('keydown', onKey, true)
  addEventListener('resize', onSize)

  function close() {
    if (!open) return
    open = false
    removeEventListener('keydown', onKey, true)
    removeEventListener('resize', onSize)
    shut()
    for (const o of behind) o.inert = false
    el.inert = true
    el.style.opacity = 0
    setTimeout(() => {
      el.remove()
      for (const url of urls.values()) URL.revokeObjectURL(url)
    }, 200)
    if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true })
    done()
  }
  lay()
  draw()
  el.offsetWidth // so that it fades in
  el.style.opacity = 1
  stops()[0].focus({ preventScroll: true })
  return { close, el, turn }
}
