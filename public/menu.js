// The menu: a few large buttons while the game waits, and the settings behind one of them. It shows whatever has been added in
// settings.js. Everything on it can be reached with the mouse, a finger, the keyboard and a game pad.
import './options.js'
import { free, give, keyOf, printed, stamp, words } from './keys.js'
import { input } from './input.js'
import { pad } from './pads.js'
import { settings } from './settings.js'

const { desktop, document } = globalThis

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
// Each one gives the thing to put in the row, and `show`, which is told the value whenever it changes. `adjust` on an element is what
// the left and the right of a keyboard or a pad do there.
const CONTROLS = {
  choice(s, name) {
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
        out.textContent = `${v}${unit && ` ${unit}`}`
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
        text.textContent = printed(keyOf(action)) || 'None'
        box.classList.remove('waiting')
      }
    box.onclick = () => {
      text.textContent = 'Press a key'
      box.classList.add('waiting')
      say('Escape leaves it as it is.')
      listen((physical) => {
        if (!physical) say()
        else if (!free(physical)) say('That key cannot be given away.')
        else {
          const other = give(action, physical)
          say(other === false ? 'That key cannot be given away.' : other && `It has changed places with “${other}”.`)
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
      box.textContent = 'Done'
      setTimeout(() => (box.textContent = s.label), 1500)
    }
    return { box, show() {} }
  },
}

/* ---------- the menu ---------- */
// `entries()` lists the buttons of the first page: what is written on each, what it does, and whether the menu stays open for that.
// Without it there are only the settings. `head()` gives the title of that page and a line under it. `opened` and `closed` are
// called when it comes and goes.
export function menu({ entries, head, opened, closed } = {}) {
  let el = null,
    inner = null,
    behind = [], // what was made to wait for the menu, and gets its turn back
    focused = null,
    tab = 'Graphics',
    page = '', // 'first', 'settings' or 'list'
    from = 'Settings', // the button of the first page that led here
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
  const clear = () => {
    if (waiting) hear('')
    for (const stop of stops) stop()
    stops = []
  }
  function first(then = 0) {
    clear()
    page = 'first'
    const { title, note } = head?.() || {},
      all = entries().map(([text, f, stays]) =>
        make('button', {
          type: 'button',
          textContent: text,
          onclick: () => {
            if (!stays) close()
            f()
          },
        }),
      )
    inner.className = 'panel first scrolls'
    inner.replaceChildren(
      make('h2', { textContent: title || 'Menu' }),
      ...(note ? [make('p', { textContent: note })] : []),
      ...all,
    )
    all[then]?.focus({ preventScroll: true })
  }
  function row(s, i) {
    const name = `setting-${i}`,
      hint = make('small', { textContent: s.hint }),
      restart = () => (s.restart ? ' Takes effect when you start the game again.' : ''),
      say = (text) => (hint.textContent = (text || s.hint) + restart()),
      { box, show } = CONTROLS[s.type](s, name, { listen, say })
    say()
    stops.push(settings.on(s.id, show))
    const o = make('div', { className: `row ${s.type}-row` })
    if (s.type !== 'button') o.append(make('div', { className: 'what' }, make('span', { id: name, textContent: s.label }), hint))
    else if (s.hint) o.append(hint)
    o.append(box)
    return { o, show, s }
  }
  function chosen(focus) {
    clear()
    page = 'settings'
    from = 'Settings'
    const tabs = settings.tabs()
    if (!tabs.includes(tab)) tab = tabs[0]
    const rows = settings
        .list(tab)
        .filter((s) => s.when())
        .map(row),
      list = make(
        'div',
        { className: 'list scrolls', role: 'tabpanel', id: 'settings-list', 'aria-label': tab },
        ...rows.map((r) => r.o),
      ),
      back = make('button', { type: 'button', className: 'leave', textContent: entries ? 'Back' : 'Done', onclick: api.back }),
      bar = make(
        'div',
        { className: 'tabs', role: 'tablist' },
        ...tabs.map((t) => {
          const b = make('button', {
            type: 'button',
            role: 'tab',
            textContent: t,
            tabIndex: t === tab ? 0 : -1,
            'aria-selected': t === tab,
            'aria-controls': 'settings-list',
            onclick: () => go(t),
          })
          b.adjust = turn
          return b
        }),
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
          textContent: 'Back to the defaults',
          onclick: () => settings.reset(tab),
        }),
      )
    inner.className = 'panel settings'
    inner.replaceChildren(make('header', {}, make('h2', { textContent: 'Settings' }), back), bar, list)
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
        how.innerHTML = m[by].map(step).join(' + ')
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
    const back = make('button', { type: 'button', className: 'leave', textContent: 'Back', onclick: api.back })
    inner.className = 'panel settings'
    inner.replaceChildren(make('header', {}, make('h2', { textContent: title }), back), list)
    back.focus({ preventScroll: true })
  }
  // Any other page. `fill(redraw)` gives what is on it, and is asked again when it has to be drawn afresh.
  function other(title, fill) {
    clear()
    page = 'list'
    from = title
    const back = make('button', {
        type: 'button',
        className: 'leave',
        textContent: entries ? 'Back' : 'Done',
        onclick: api.back,
      }),
      list = make('div', { className: 'list scrolls', role: 'region', 'aria-label': title }),
      draw = () => {
        if (!inner?.contains(list)) return // it has been left in the meantime
        const had = list.contains(document.activeElement)
        list.replaceChildren(...fill(draw))
        if (had) back.focus({ preventScroll: true })
      }
    inner.className = 'panel settings'
    inner.replaceChildren(make('header', {}, make('h2', { textContent: title }), back), list)
    draw()
    back.focus({ preventScroll: true })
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
  const reachable = () => [...inner.querySelectorAll('button:not(:disabled, [tabindex="-1"]), input, .move:not([tabindex="-1"])')]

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
    el = inner = null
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
        el = make('div', { id: 'menu', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Menu' }, inner)
        document.body.append(el)
        addEventListener('keydown', onKey, true)
        shut = pad.screen({
          ...{ stops: reachable, back: api.back, close, turn },
          // The buttons of the first page stand side by side, so down has to go down.
          get walk() {
            return page === 'first'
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
            entries().findIndex(([text]) => text === from),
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

/* ---------- full screen ---------- */
// A page may only fill the screen when somebody has just asked for it, so the switch says what is true and not what was once chosen.
if (document && !desktop) {
  const truth = () => settings.set('graphics.fullscreen', !!document.fullscreenElement)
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
      if (on) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(truth)
      else document.exitFullscreen().catch(() => {})
    },
    false,
  )
} else if (desktop) settings.on('graphics.fullscreen', (on) => desktop.fullscreen?.(on), false)
