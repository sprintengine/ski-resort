// Who and what the game was made with, for the page in the menu. The words are in text.js. What is only in the desktop game is left out
// everywhere else.
import { CREDITS as TEXT } from './text.js'

export const CREDITS = TEXT.map((part) => ({ ...part, lines: part.lines.filter(([, , only]) => !only || globalThis.desktop).map(([what, who]) => [what, who]) }))
