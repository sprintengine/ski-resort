import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { songsAt } from '../public/music.js'

test('the songs follow the light', () => {
  const [day, sunset, night] = [8, 16, 23].map(songsAt)
  assert.equal(new Set([day, sunset, night]).size, 3)
  for (const h of [6.5, 11.9, 12, 14.9]) assert.equal(songsAt(h), day)
  for (const h of [15, 17.5]) assert.equal(songsAt(h), sunset)
  for (const h of [18, 3, 6.4]) assert.equal(songsAt(h), night)
  for (const s of [day, sunset, night].flat()) assert.ok(existsSync(new URL(`../public/music/${s}.mp3`, import.meta.url)), s)
})
