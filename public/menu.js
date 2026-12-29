// The menu: a few large buttons while the game waits, and the settings behind one of them. It shows whatever has been added in
// settings.js. Everything on it can be reached with the mouse, a finger, the keyboard and a game pad.
import './options.js'
import { drawn, NAMES } from './glyphs.js'
import { free, give, keyOf, printed, stamp, words } from './keys.js'
import { input } from './input.js'
import { pad } from './pads.js'
import { settings } from './settings.js'
import { sign } from './buttons.js'
import { edge, stroke } from './strokes.js'
import { fill, MENU, SETTINGS } from './text.js'

const { document } = globalThis,
  DAB = stroke(3, 0.022, 0.09) // the paint under what is chosen

// What a control goes to when it is moved one step back (-1) or on (1). It stops at both ends.
export function stepped({ type, options, min, max, step }, value, by) {
  if (type === 'switch') return by > 0
  if (type === 'range') return Math.max(min, Math.min(max, value + by * step))
  const all = listed(options),
    i = all.findIndex(([v]) => v === value)
  return all[Math.max(0, Math.min(all.length - 1, i + by))][0]
}
const listed = (options) => (typeof options === 'function' ? options() : options)

const make = (tag, props = {}, ...inside) => {
  const { className = '', ...more } = props,
    o = Object.assign(document.createElement(tag), { className })
  for (const [k, v] of Object.entries(more))
    if (k in o) o[k] = v
    else o.setAttribute(k, v)
  o.append(...inside)
  return o
}

/* ---------- the controls ---------- */
// Two or three short words fit side by side on one rail. A setting that is `broad` has the whole width, and room for more.
export const onRail = (options) => options.length < 4 && options.every(([, text]) => text.length <= 36 / options.length)
// Each one gives the thing to put in the row, and `show`, which is told the value whenever it changes. `adjust` on an element is what
// the left and the right of a keyboard or a pad do there.
const CONTROLS = {
  choice(s, name) {
    if (!s.broad && !onRail(listed(s.options))) return stepper(s, name)
    const box = make('div', { className: 'choice', role: 'radiogroup', 'aria-labelledby': name }),
      all = listed(s.options).map(([value, text]) => {
        const b = make('button', { type: 'button', role: 'radio', textContent: text })
        b.onclick = () => settings.set(s.id, value)
        b.adjust = (by) => settings.set(s.id, stepped(s, settings.get(s.id), by))
        box.append(b)
        return { b, value }
      })
    return {
      box,
      show(v) {
        const was = box.contains(document.activeElement)
        for (const { b, value } of all) {
          b.setAttribute('aria-checked', value === v)
          b.tabIndex = value === v ? 0 : -1
          if (was && value === v) b.focus({ preventScroll: true })
        }
        if (!all.some((o) => o.value === v) && all[0]) all[0].b.tabIndex = 0
      },
    }
  },
  range(s, name) {
    const { min, max, step, unit = '' } = s,
      input = make('input', { type: 'range', min, max, step, 'aria-labelledby': name }),
      out = make('output'),
      box = make('div', { className: 'range' }, input, out)
    input.oninput = () => settings.set(s.id, +input.value)
    input.adjust = (by) => settings.set(s.id, stepped(s, settings.get(s.id), by))
    return {
      box,
      show(v) {
        input.value = v
        input.style.setProperty('--full', `${((v - min) / (max - min)) * 100}%`)
        out.textContent = `${v}${unit && (unit === '°' ? unit : ` ${unit}`)}`
        input.setAttribute('aria-valuetext', out.textContent)
      },
    }
  },
  switch(s, name) {
    const box = make('button', { type: 'button', className: 'switch', role: 'switch', 'aria-labelledby': name }, make('i'))
    box.onclick = () => settings.set(s.id, !settings.get(s.id))
    box.adjust = (by) => settings.set(s.id, stepped(s, 0, by))
    return { box, show: (v) => box.setAttribute('aria-checked', v) }
  },
  key(s, name, { listen, say }) {
    const action = s.id.slice(s.id.indexOf('.') + 1),
      text = make('span', { id: `${name}-key` }),
      box = make('button', { type: 'button', className: 'cap', 'aria-labelledby': `${name} ${name}-key` }, text),
      show = () => {
        text.textContent = printed(keyOf(action)) || SETTINGS.noKey
        box.classList.remove('waiting')
      }
    box.onclick = () => {
      text.textContent = SETTINGS.pressKey
      box.classList.add('waiting')
      say(SETTINGS.newKey)
      listen((physical) => {
        if (!physical) say()
        else if (!free(physical)) say(SETTINGS.badKey)
        else {
          const other = give(action, physical)
          say(other === false ? SETTINGS.badKey : other && fill(SETTINGS.swapped, { other }))
        }
        show()
      })
    }
    return { box, show }
  },
  button(s) {
    const box = make('button', { type: 'button', className: 'press', textContent: s.label })
    box.onclick = () => {
      settings.press(s.id)
      box.textContent = SETTINGS.pressed
      setTimeout(() => (box.textContent = s.label), 1500)
    }
    return { box, show() {} }
  },
}

// More than fit on a rail: only the one that is chosen can be read, with an arrow to each side. All of it is one stop for the keyboard and
// the pad, and pressing it goes on to the next one, and from the last to the first.
function stepper(s, name) {
  const all = listed(s.options),
    go = (by) => settings.set(s.id, stepped(s, settings.get(s.id), by)),
    arrow = (icon, by) => make('button', { type: 'button', tabIndex: -1, 'aria-hidden': true, onclick: (e) => (e.stopPropagation(), go(by)) }, drawn(icon)),
    less = arrow('less', -1),
    more = arrow('more', 1),
    text = make('b'),
    marks = all.map(() => make('i')),
    box = make('div', { className: 'stepper', role: 'slider', tabIndex: 0, 'aria-labelledby': name, 'aria-valuemin': 1, 'aria-valuemax': all.length }, less, text, more, make('span', {}, ...marks))
  box.adjust = go
  box.onclick = () => {
    const i = all.findIndex(([v]) => v === settings.get(s.id))
    settings.set(s.id, all[(i + 1) % all.length][0])
  }
  return {
    box,
    show(v) {
      const i = all.findIndex(([value]) => value === v)
      text.textContent = all[i]?.[1] ?? ''
      box.setAttribute('aria-valuenow', i + 1)
      box.setAttribute('aria-valuetext', text.textContent)
      marks.forEach((o, k) => o.classList.toggle('on', k === i))
      less.disabled = i <= 0
      more.disabled = i === all.length - 1
    },
  }
}

/* ---------- the menu ---------- */
// `entries()` lists the buttons of the first page: the `text` on each, what it `does`, and whether the menu `stays` open for that. Its
// `place` is `big` for what most people come for, `small` for what is seldom needed, and otherwise it is a line in two columns all
// of them with an `icon` from glyphs.js. A dab of paint is on what is `fresh`. Without `entries` there are only the settings. `head()`
// gives the title of that page, a line under it, and as `now` a few things to know at the moment. `opened` and `closed` are called when
// it comes and goes.
export function menu({ entries, head, opened, closed } = {}) {
  let el = null,
    inner = null,
    wash = null, // the ink that it is written on
    behind = [], // what was made to wait for the menu, and gets its turn back
    focused = null,
    tab = 'Graphics',
    page = '', // 'first', 'settings' or 'list'
    from = SETTINGS.title, // the button of the first page that led here
    stops = [], // the listeners of the rows that can be seen
    shut = null, // takes it away from the game pad
    waiting = null // who wants the next key

  function listen(f) {
    waiting?.f('')
    const mine = (waiting = { f })
    setTimeout(() => waiting === mine && hear(''), 5000)
  }
  function hear(physical) {
    const { f } = waiting
    waiting = null
    f(physical)
  }
  // `first`, `sheet`, or `sheet tabbed` for one with names down the side. The ink grows or shrinks to fit. Its edge has the bristles of the
  // brush, which are as long on every page.
  function look(page) {
    el.className = page
    inner.className = `panel ${page}${page === 'first' ? ' scrolls' : ''}`
    wash.style.setProperty('--stroke', edge(5, { first: 0.1, sheet: 0.08 }[page] || 0.06))
  }
  // What stands at the top of every other page: the way out of it, and its name.
  function heading(title) {
    const words = entries ? MENU.back : MENU.done,
      out = make('button', { type: 'button', className: 'leave disc', title: words, 'aria-label': words, onclick: api.back }, drawn(entries ? 'back' : 'close'))
    return { out, top: make('header', {}, out, make('h2', { textContent: title })) }
  }
  const clear = () => {
    if (waiting) hear('')
    for (const stop of stops) stop()
    stops = []
  }
  function first(then = 0) {
    clear()
    page = 'first'
    const { title, note, now } = head?.() || {},
      places = { big: make('div', { className: 'big' }), tile: make('div', { className: 'tiles' }), small: make('div', { className: 'small' }) },
      all = entries().map(({ text, icon, place = 'tile', does, stays, fresh }) => {
        const b = make(
          'button',
          {
            type: 'button',
            className: fresh ? 'fresh' : '',
            onclick: () => {
              if (!stays) close()
              does?.()
            },
          },
          ...(icon ? [drawn(icon)] : []),
          text,
        )
        places[place].append(b)
        return b
      })
    look('first')
    places.big.style.setProperty('--dab', DAB)
    const about = make('div', { className: 'now' })
    about.append(
      ...(now || []).map((html) => {
        const o = make('span')
        o.innerHTML = html
        return o
      }),
    )
    inner.replaceChildren(
      make('header', {}, make('h2', { textContent: title || MENU.title }), about, ...(note ? [make('p', { textContent: note })] : [])),
      ...Object.values(places),
    )
    all[then]?.focus({ preventScroll: true })
  }
  function row(s, i) {
    const name = `setting-${i}`,
      hint = make('small', { textContent: s.hint }),
      restart = () => (s.restart ? ` ${SETTINGS.restart}` : ''),
      say = (text) => (hint.textContent = (text || s.hint) + restart()),
      { box, show } = CONTROLS[s.type](s, name, { listen, say })
    say()
    stops.push(settings.on(s.id, show))
    const o = make('div', { className: `row ${s.type}-row${s.broad ? ' broad' : ''}` })
    o.dataset.id = s.id
    if (s.type !== 'button') o.append(make('div', { className: 'what' }, make('span', { id: name, textContent: s.label }), hint))
    else if (s.hint) o.append(hint)
    o.append(box)
    return { o, show, s }
  }
  function chosen(focus) {
    clear()
    page = 'settings'
    from = SETTINGS.title
    const tabs = settings.tabs()
    if (!tabs.includes(tab)) tab = tabs[0]
    const rows = settings
        .list(tab)
        .filter((s) => s.when())
        .map(row),
      list = make(
        'div',
        { className: 'list scrolls', role: 'tabpanel', id: 'settings-list', 'aria-label': SETTINGS.tabs[tab] },
        // A long list has headings, over the first row of each group.
        ...rows
          .filter((r) => !/key|button/.test(r.s.type))
          .flatMap((r, i, all) => (r.s.group && r.s.group !== all[i - 1]?.s.group ? [make('h3', { textContent: SETTINGS.groups[r.s.group] }), r.o] : [r.o])),
      ),
      keys = rows.filter((r) => r.s.type === 'key'),
      { top } = heading(SETTINGS.title),
      bar = make(
        'div',
        { className: 'tabs big', role: 'tablist' },
        ...tabs.map((t) => {
          const b = make('button', {
            type: 'button',
            role: 'tab',
            tabIndex: t === tab ? 0 : -1,
            'aria-selected': t === tab,
            'aria-controls': 'settings-list',
            onclick: () => go(t),
          })
          if (NAMES.includes(t.toLowerCase())) b.append(drawn(t.toLowerCase()))
          b.append(SETTINGS.tabs[t])
          // The names stand below each other, so up and down goes from one to the next, and to the right is what they are about.
          b.adjust = (by) => (across() ? turn(by) : by > 0 && show(controls()[0]))
          b.onfocus = () => t !== tab && go(t)
          return b
        }),
      )
    bar.style.setProperty('--dab', DAB)
    if (keys.length) list.append(make('div', { className: 'keys' }, ...keys.map((r) => r.o)))
    list.append(...rows.filter((r) => r.s.type === 'button').map((r) => r.o))
    // Some rows are only there for one choice of another one. The list stays where it is, and so does whoever chose.
    const there = () => settings.list(tab).filter((s) => s.when()).map((s) => s.id).join(),
      begun = there()
    stops.push(
      settings.on(
        rows.filter((r) => r.s.type === 'choice').map((r) => r.s.id),
        (_, id) => {
          if (there() === begun) return
          const { scrollTop } = list
          chosen()
          const now = inner.querySelector('.list')
          now.scrollTop = scrollTop
          now.querySelector(`[data-id="${id}"] :is([aria-checked="true"], .stepper)`)?.focus({ preventScroll: true })
        },
        false,
      ),
    )
    // Moving one key can change what is written on another.
    if (tab === 'Controls') {
      let was = stamp()
      stops.push(
        settings.on(
          rows.filter((r) => r.s.type === 'key').map((r) => r.s.id),
          () => {
            if (was === (was = stamp())) return
            for (const r of rows) if (r.s.type === 'key') r.show()
          },
          false,
        ),
      )
    }
    if (rows.some((r) => r.s.type !== 'button'))
      list.append(
        make('button', {
          type: 'button',
          className: 'reset',
          textContent: SETTINGS.reset,
          // It cannot be undone, so it asks once more.
          onclick({ target }) {
            if (target.dataset.sure) settings.reset(tab)
            target.dataset.sure = target.dataset.sure ? '' : 'yes'
            target.textContent = target.dataset.sure ? SETTINGS.resetSure : SETTINGS.reset
            if (target.dataset.sure)
              setTimeout(() => {
                target.dataset.sure = ''
                target.textContent = SETTINGS.reset
              }, 4000)
          },
        }),
      )
    // What does not change to the side goes back to the names there.
    for (const b of list.querySelectorAll('button')) b.adjust ||= (by) => by < 0 && !across() && show(bar.querySelector('[aria-selected="true"]'))
    look('sheet tabbed')
    inner.replaceChildren(top, bar, list)
    if (focus) bar.querySelector('[tabindex="0"]').focus({ preventScroll: true })
  }
  // A page that is only there to be read. `all` has what is on it, as groups with a title, a note and the moves in it. A move may
  // have a button of its own, as `act`, which leaves the page.
  function sheet(title, all) {
    clear()
    page = 'list'
    from = title
    const by = input.how,
      list = make('div', { className: 'list scrolls', role: 'region', 'aria-label': title })
    for (const { title, note, moves } of all) {
      list.append(make('h3', { textContent: title }), make('p', { textContent: note }))
      for (const m of moves) {
        const how = make('span', { className: 'how' })
        // A single step may leave a choice between two keys.
        const step = (k) =>
          k
            .split(' or ')
            .map((k) => (by === 'keys' ? words(`<b>${k}</b>`) : `<b>${k}</b>`))
            .join(' or ')
        how.innerHTML = m[by].map(by === 'pad' ? (k) => sign(k, pad.names) : step).join(' + ')
        if (m.act)
          how.append(
            make('button', {
              type: 'button',
              textContent: m.act.text,
              onclick() {
                m.act.does()
                api.back()
              },
            }),
          )
        list.append(
          make(
            'div',
            { className: 'row move', tabIndex: m.act ? -1 : 0 },
            make('div', { className: 'what' }, make('span', { textContent: m.name }), make('small', { textContent: m.what })),
            how,
            make('output', { textContent: m.points }),
          ),
        )
      }
    }
    const { out, top } = heading(title)
    look('sheet')
    inner.replaceChildren(top, list)
    out.focus({ preventScroll: true })
  }
  // Any other page. `fill(redraw)` gives what is on it, and is asked again when it has to be drawn afresh.
  function other(title, fill) {
    clear()
    page = 'list'
    from = title
    const { out, top } = heading(title),
      list = make('div', { className: 'list scrolls', role: 'region', 'aria-label': title }),
      draw = () => {
        if (!inner?.contains(list)) return // it has been left in the meantime
        const had = list.contains(document.activeElement)
        list.replaceChildren(...fill(draw))
        if (had) out.focus({ preventScroll: true })
      }
    look('sheet')
    inner.replaceChildren(top, list)
    draw()
    out.focus({ preventScroll: true })
  }
  // Lines that are only there to be read, with a title over each group. A line can have the focus, so that a pad can move the page.
  const lines = (groups) => () =>
    groups.flatMap(({ title, note, lines }) => [
      make('h3', { textContent: title }),
      ...lines.map(([name, what]) =>
        make(
          'div',
          { className: 'row line move', tabIndex: 0 },
          make('div', { className: 'what' }, make('span', { textContent: name }), make('small', { textContent: what })),
        ),
      ),
      ...(note ? [make('p', { textContent: note })] : []),
    ])
  const go = (t) => {
    tab = t
    chosen(true)
  }
  function turn(by) {
    if (page !== 'settings') return
    const tabs = settings.tabs()
    go(tabs[(tabs.indexOf(tab) + by + tabs.length) % tabs.length])
  }
  const STOPS = 'button:not(:disabled, [tabindex="-1"]), input, .stepper, .move:not([tabindex="-1"])',
    controls = () => [...inner.querySelector('.list').querySelectorAll(STOPS)],
    // Whether the names of the settings stand beside each other over the page, as they do in a narrow window.
    across = () => getComputedStyle(inner.querySelector('.tabs')).display === 'flex'
  // Where up and down goes. Beside the settings that is either from name to name, or through what belongs to the one that is chosen.
  function reachable() {
    if (page !== 'settings' || across()) return [...inner.querySelectorAll(STOPS)]
    const names = [...inner.querySelectorAll('.tabs button')]
    return names.includes(document.activeElement) || !inner.querySelector('.list').contains(document.activeElement)
      ? [...names, inner.querySelector('.leave')]
      : [names.find((b) => b.getAttribute('aria-selected') === 'true'), ...controls()]
  }

  function onKey(e) {
    if (el.inert) return // something else lies over the menu
    if (waiting) {
      e.preventDefault()
      if (!e.repeat) hear(e.code === 'Escape' ? '' : e.code)
      // The space bar would press the button again as it comes up.
      const up = (e) => {
        e.preventDefault()
        removeEventListener('keyup', up, true)
      }
      return addEventListener('keyup', up, true)
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const at = document.activeElement,
      to = { ArrowUp: -1, ArrowDown: 1 }[e.code],
      side = { ArrowLeft: -1, ArrowRight: 1 }[e.code]
    if (e.code === 'Escape') {
      e.preventDefault()
      if (!e.repeat) api.back()
    } else if (to) {
      e.preventDefault()
      const all = reachable(),
        i = all.indexOf(at)
      show(all[i < 0 ? 0 : (i + to + all.length) % all.length])
    } else if (side && at?.adjust) {
      e.preventDefault()
      at.adjust(side)
    }
  }
  const show = (o) => {
    o?.focus({ preventScroll: true, focusVisible: true })
    o?.scrollIntoView({ block: 'nearest' })
  }
  const seen = (e) => page !== 'first' && pad.on && e.target.scrollIntoView({ block: 'nearest' })

  function close() {
    if (!el) return
    const old = el
    clear()
    removeEventListener('keydown', onKey, true)
    shut()
    for (const o of behind) o.inert = false
    behind = []
    el = inner = wash = null
    old.inert = true
    old.style.opacity = 0
    setTimeout(() => old.remove(), 200)
    if (focused?.isConnected && focused !== document.body) focused.focus({ preventScroll: true })
    else document.activeElement?.blur()
    closed?.()
  }
  const api = {
    // With the name of a tab it goes straight to the settings, and with any other text to the tab that was open last.
    open(t, show) {
      const fresh = !el
      if (fresh) {
        focused = document.activeElement
        behind = [...document.body.children].filter((o) => !o.inert && !/^(SCRIPT|CANVAS)$/.test(o.tagName))
        for (const o of behind) o.inert = true
        inner = make('div')
        inner.addEventListener('focusin', seen)
        el = make('div', { id: 'menu', role: 'dialog', 'aria-modal': 'true', 'aria-label': MENU.title }, (wash = make('div', { className: 'wash' })), inner)
        document.body.append(el)
        addEventListener('keydown', onKey, true)
        shut = pad.screen({
          ...{ stops: reachable, back: api.back, close, turn },
          // The buttons of the first page stand side by side, so down has to go down.
          get walk() {
            return page === 'first' && 'rows'
          },
        })
      }
      if (show) {
        api.direct = fresh
        show()
      } else if (t || !entries) {
        if (settings.tabs().includes(t)) tab = t
        api.direct = fresh
        chosen(true)
      } else first()
      if (!fresh) return
      el.offsetWidth // so that it fades in
      el.style.opacity = 1
      opened?.()
    },
    close,
    show(title, all) {
      api.direct = false
      sheet(title, all)
    },
    // The page `title` with whatever `fill` gives, or with the groups of lines that it is. It opens the menu if it has to.
    page: (title, fill) => api.open(title, () => other(title, Array.isArray(fill) ? lines(fill) : fill)),
    // One step back: from waiting for a key, from another page to the first one, or out.
    back() {
      if (waiting) return hear('')
      if (page !== 'first' && entries && !api.direct)
        first(
          Math.max(
            0,
            entries().findIndex(({ text }) => text === from),
          ),
        )
      else close()
    },
    get on() {
      return !!el
    },
  }
  return api
}
