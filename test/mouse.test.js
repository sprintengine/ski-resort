import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mouse } from '../public/mouse.js'

// A page that hides the pointer and gives it back, as a browser does.
function game() {
  const page = new EventTarget(),
    did = { turned: [], out: 0 },
    set = (el) => {
      page.pointerLockElement = el
      page.dispatchEvent(new Event('pointerlockchange'))
    },
    canvas = { requestPointerLock: async () => set(canvas) },
    state = { free: true }
  page.exitPointerLock = () => set(null)
  const m = mouse(canvas, { may: () => state.free, turn: (x, y) => did.turned.push([x, y]), out: () => did.out++ }, page),
    move = (x, y) => page.dispatchEvent(Object.assign(new Event('mousemove'), { movementX: x, movementY: y })),
    escape = () => page.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { code: 'Escape' }))
  return { m, page, did, state, move, escape }
}
test('the mouse turns the view once the game has it, and not before', () => {
  const { m, did, move } = game()
  move(5, 5)
  assert.deepEqual(did.turned, [])
  m.take()
  move(520, 499) // from where the pointer was
  move(3, -2)
  assert.deepEqual(did.turned, [[3, -2]])
})
test('a card gets the pointer back without opening the menu, and keeps it', () => {
  const { m, did, state, move } = game()
  m.take()
  state.free = false
  m.step()
  assert.ok(!m.on && !did.out)
  m.take()
  move(9, 9)
  assert.ok(!m.on && !did.turned.length)
})
test('Escape opens the menu once, whether the browser sends the key or not', () => {
  const { m, page, did, escape } = game()
  m.take()
  page.exitPointerLock()
  assert.equal(did.out, 1)
  assert.equal(escape(), false, 'that press must not close the menu again')
})
test('a browser without it changes nothing', () => {
  const m = mouse({}, { may: () => true, turn() {}, out() {} }, new EventTarget())
  m.take()
  assert.ok(!m.on)
})
