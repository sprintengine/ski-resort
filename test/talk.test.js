import assert from 'node:assert/strict'
import test from 'node:test'

// As much of a page as a card needs.
const element = () => ({
  style: {},
  classList: { add() {} },
  append(...all) {
    this.children = all
  },
  setAttribute() {},
  remove() {},
  focus() {},
  blur() {},
})
test('whoever asks hears that a card is there for as long as it is', async (t) => {
  const { talk } = await import('../public/talk.js') // before there is a page, so that nothing else of the game begins
  Object.assign(globalThis, {
    document: { createElement: element, body: element(), activeElement: null },
    addEventListener() {},
    removeEventListener() {},
  })
  t.after(() => ['document', 'addEventListener', 'removeEventListener'].forEach((k) => delete globalThis[k]))
  assert.equal(talk.on, false)
  const answer = talk({ name: 'Ida', text: 'Good morning.', choices: [['yes', 'Yes'], ['', 'Bye']] })
  assert.equal(talk.on, true, 'or the skier goes on behind it')
  talk.close()
  assert.equal(await answer, '')
  assert.equal(talk.on, false)
})
