// Puts what the files of the resorts say about their own into the lists, as main.js does in the game. See public/local.js.
import { readFileSync } from 'node:fs'
import { enter as challenges } from '../public/challenges.js'
import { enter as hidden } from '../public/hidden.js'
import { enter as herds } from '../public/wildlife.js'
import { TESTED } from './tested.js'

for (const { id, extra } of TESTED)
  if (extra) for (const f of [challenges, hidden, herds]) f(id, JSON.parse(readFileSync(new URL(`../public/${id}/extra.json`, import.meta.url), 'utf8')))
