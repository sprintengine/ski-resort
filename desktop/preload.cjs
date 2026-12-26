// All that the page can ask of the computer. It runs in the sandbox, so it can only pass questions on to main.js, which checks them.
const { contextBridge, ipcRenderer } = require('electron')

const now = ipcRenderer.sendSync('begin'),
  saved = new Map(Object.entries(now.saved)),
  ask = (name, ...a) => ipcRenderer.invoke(name, ...a)
let server = now.server
// Whoever asks to go somewhere else hears why it did not work, or an empty answer.
const moved = (r) => {
  server = r.server
  return r
}

contextBridge.exposeInMainWorld('desktop', {
  version: now.version,
  platform: now.platform,
  // Where the others are: wss://.. or ws://.. It changes after host.start, host.stop and join.
  server: () => server,
  // Like localStorage, but kept in one file that Steam can carry to other computers.
  store: {
    getItem: (k) => saved.get(String(k)) ?? null,
    setItem: (k, v) => {
      saved.set(String(k), String(v))
      ipcRenderer.send('save', String(k), String(v))
    },
  },
  // PNG or JPEG bytes, in a Uint8Array or an ArrayBuffer. Gives the path of the new file.
  savePhoto: (bytes) => ask('photo', new Uint8Array(bytes)),
  showPhoto: () => ask('show'), // opens the folder, with the last photo picked out
  fullscreen: (on) => ask('fullscreen', on), // without `on` it only answers. Gives whether it is on
  onFullscreen: (f) => void ipcRenderer.on('fullscreen', (_, on) => f(on)), // F11 and Alt+Enter change it too
  flags: (o) => ask('flags', o), // { uncapped, overlay }, which count from the next start on. Gives them all
  quit: () => ask('quit'),
  host: {
    start: () => ask('host').then(moved), // gives { addresses: ['http://192.168.1.5:8080'], why: '' }
    stop: () => ask('unhost').then(moved),
  },
  join: (address) => ask('join', address).then((r) => moved(r).why), // an empty address goes back to the mountain that everyone shares
  deed: (id) => ask('deed', id),
  presence: (text) => ask('presence', text),
})
