// The game's own files, as the window asks for them. Nothing outside `root` can be reached. It reads no files, so it can be tested.
import { createHash } from 'node:crypto'
import { extname, join, normalize, sep } from 'node:path'

// The browser keeps what a page has saved under this address, so it may never change once people play.
export const HOME = 'freshpaint://game'
export const OFFICIAL = 'wss://freshpaint.gamedog.dev'
// The same as in server.js. A test compares them.
export const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}
export const typeOf = (file) => TYPES[extname(file)] || 'application/octet-stream'

// The file that an address means, or null.
export function locate(root, address) {
  try {
    const { protocol, host, pathname } = new URL(address)
    if (`${protocol}//${host}` !== HOME) return null
    const path = decodeURIComponent(pathname),
      file = normalize(join(root, path === '/' ? 'index.html' : path))
    return file.startsWith(root + sep) && !file.includes('\0') ? file : null
  } catch {
    return null
  }
}
export const ours = (address) => typeof address === 'string' && address.startsWith(`${HOME}/`)

// What the page may load. The one script that stands in the page itself is named by its hash, which is made again at each start.
export function policy(html) {
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    // The browser turns the line ends of Windows into plain ones before it looks, and git may have put those into the file.
    ([, text]) => `'sha256-${createHash('sha256').update(text.replace(/\r\n?/g, '\n')).digest('base64')}'`,
  )
  return [
    `default-src 'self'`,
    `script-src 'self' ${inline.join(' ')}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data:`,
    `media-src 'self' blob:`,
    `connect-src 'self' blob: ${OFFICIAL} ws://127.0.0.1:*`,
    `worker-src 'self'`,
    `object-src 'none'`,
    `base-uri 'none'`,
    `form-action 'self'`,
  ].join('; ')
}

// Pages that a link in the game may open, in the player's own browser.
const ELSEWHERE = ['openstreetmap.org', 'threejs.org', 'swisstopo.admin.ch', 'freshpaint.gamedog.dev']
export function outside(address) {
  try {
    const { protocol, hostname } = new URL(address)
    return protocol === 'https:' && ELSEWHERE.some((h) => hostname === h || hostname.endsWith(`.${h}`))
  } catch {
    return false
  }
}
