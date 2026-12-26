import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { songAt } from '../public/music.js'

test('the song follows the light', () => {
  const songs = [8, 11.9, 12, 14.9, 15.5, 17.5, 18, 23, 3].map(songAt)
  assert.deepEqual(songs, [
    'morning-arpeggios',
    'morning-arpeggios',
    'first-light-on-a-mountain',
    'first-light-on-a-mountain',
    'last-run-of-the-day',
    'last-run-of-the-day',
    'moonlit-snow',
    'moonlit-snow',
    'moonlit-snow',
  ])
  for (const s of songs) assert.ok(existsSync(new URL(`../public/music/${s}.mp3`, import.meta.url)))
})
