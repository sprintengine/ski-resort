// Going from one camera to another must never swing the view round.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { cross, forget, GLIDE, newCuts, OPEN, SHUT } from '../public/cuts.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z),
  body = V(0, 0, 0),
  // A camera 7 m behind the skier that looks along `yaw`.
  shot = (yaw, fov = 60) => ({ eye: V(-7 * Math.sin(yaw), 3, -7 * Math.cos(yaw)), at: V(7 * Math.sin(yaw), 0, 7 * Math.cos(yaw)), fov }),
  way = ({ eye, at }) => at.clone().sub(eye),
  // Shows `yaw` for some seconds, and gives the most degrees in a second that anybody saw it turn, and how dark it got.
  play = (c, key, yaw, seconds, last = null, hidden) => {
    let turned = 0,
      dark = 0
    for (let i = 0; i < seconds * 60; i++) {
      const view = shot(yaw)
      cross(c, key, view, body, 1 / 60, hidden)
      if (last && c.dark < 1) turned = Math.max(turned, (way(view).angleTo(last) * 60 * 180) / Math.PI)
      dark = Math.max(dark, c.dark)
      last = way(view)
    }
    return { turned, dark, last }
  }

test('a view that looks another way comes after a blink, and nobody sees it turn', () => {
  const c = newCuts(),
    { last } = play(c, 'skier', 0, 1),
    { turned, dark, last: after } = play(c, 'talk', 2.5, SHUT + OPEN + 0.1, last)
  assert.equal(dark, 1)
  assert.ok(turned < 0.01, `it turned by ${turned} degrees a second`)
  assert.ok(after.angleTo(way(shot(2.5))) < 1e-6 && c.dark === 0)
})
test('one that looks nearly the same way glides there in the light, and slowly', () => {
  const c = newCuts(),
    { last } = play(c, 'skier', 0, 1),
    { turned, dark, last: after } = play(c, 'chair', 0.35, GLIDE + 0.1, last)
  assert.equal(dark, 0)
  assert.ok(turned > 1 && turned < 35, `it turned by ${turned} degrees a second`)
  assert.ok(after.angleTo(way(shot(0.35))) < 1e-6)
})
test('nobody blinks where the page is dark, after a long way, or at the first picture', () => {
  const c = newCuts()
  assert.equal(play(c, 'skier', 0, 0.1).dark, 0)
  assert.equal(play(c, 'ride', 2, 0.1, null, true).dark, 0)
  cross(c, 'skier', shot(0), V(100, 0, 0), 1 / 60)
  assert.equal(c.dark, 0)
  forget(c)
  assert.equal(play(c, 'talk', 3, 0.1).dark, 0)
})
test('two changes in a row blink once and end at the last one', () => {
  const c = newCuts()
  play(c, 'skier', 0, 0.2)
  play(c, 'talk', 2, SHUT / 2)
  play(c, 'skier', 3, 1)
  assert.equal(c.dark, 0)
  assert.equal(c.key, 'skier')
})

test('where it never glides, it goes dark even for a view that looks the same way', () => {
  const c = newCuts()
  let dark = 0
  for (let i = 0; i < 120; i++) {
    cross(c, i < 60 ? 'near' : 'cabin', shot(0), body, 1 / 60, false, false)
    dark = Math.max(dark, c.dark)
    assert.notEqual(c.how, 'glide')
  }
  assert.equal(dark, 1)
})
