import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { test } from 'node:test'

// The browser alone loads some of these, such as main.js, so no other test would notice that one of them cannot be read.
test('every script of the game can be read', () => {
  for (const dir of ['', 'courses/', 'drops/']) {
    const at = new URL(`../public/${dir}`, import.meta.url)
    for (const f of readdirSync(at).filter((f) => f.endsWith('.js'))) {
      const { status, stderr } = spawnSync(process.execPath, ['--check', new URL(f, at).pathname], { encoding: 'utf8' })
      assert.equal(status, 0, stderr)
    }
  }
})
