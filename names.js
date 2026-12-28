// Names are seen by strangers, and in the book of records they stay after a player has gone. So they are kept to letters, digits and a
// few marks, and the plainest insults do not get in. It is a small list on purpose: it stops nobody who tries hard.
import { TITLE } from './public/text.js'

const LONG = 16
// These count anywhere in a name, and the short ones only as a word of their own, because many good names have them inside.
const INSIDE = ['nigger', 'nigga', 'faggot', 'hitler', 'fuck', 'wichser', 'fotze', 'hurensohn', 'arschloch', 'siegheil', 'schwuchtel'],
  WORDS = ['cunt', 'fag', 'nazi', 'rape', 'rapist', 'shit', 'bitch', 'whore', 'slut', 'hure', 'neger', 'kike', 'spic', 'coon', 'tranny', 'retard', 'spast']
const LOOKS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' }
const read = (s) =>
  s
    .toLowerCase()
    .replace(/[013457@$]/g, (c) => LOOKS[c])
    .normalize('NFD')
    .replace(/\p{M}/gu, '')

export function clean(name) {
  if (typeof name !== 'string') return TITLE.noName
  // Letters that are twice as wide become plain ones, and anything that cannot be seen or turns the text round goes.
  const plain = name.slice(0, 200).normalize('NFKC'),
    seen = [...plain.replace(/[^\p{L}\p{M}\p{N}\-_.'! @$]/gu, '').replace(/\p{M}{3,}/gu, '')],
    words = read(seen.join('')).split(/[^\p{L}]+/u)
  if (INSIDE.some((w) => words.join('').includes(w)) || words.some((w) => WORDS.includes(w.replace(/s$/, '')) || WORDS.includes(w))) return TITLE.noName
  const out = seen.join('').replace(/[@$]/g, '').replace(/ +/g, ' ').trim()
  return [...out].slice(0, LONG).join('').trim() || TITLE.noName
}
