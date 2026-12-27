// What can be chosen before the game has loaded, or without it. The parts of the game add their own.
import { again } from './lessons.js'
import { settings } from './settings.js'
import './keys.js'

const { desktop, document } = globalThis
settings
  .add({
    id: 'graphics.quality',
    tab: 'Graphics',
    label: 'Quality',
    hint: 'Automatic goes by your graphics card, or by how well your phone or tablet keeps up. Ultra is made for a strong one.',
    type: 'choice',
    // `auto` is not a quality, so whoever looks it up finds none and works one out.
    options: [
      ['auto', 'Automatic'],
      ['phone', 'Lightest'],
      ['low', 'Low'],
      ['medium', 'Medium'],
      ['high', 'High'],
      ['very', 'Very high'],
      ['ultra', 'Ultra'],
    ],
    default: 'auto',
    here: true,
  })
  .add({
    id: 'graphics.strokes',
    tab: 'Graphics',
    label: 'Brush strokes',
    hint: 'Fine strokes show more of the mountain, and are more work to draw.',
    type: 'choice',
    options: [
      ['fine', 'Fine'],
      ['normal', 'Normal'],
      ['coarse', 'Coarse'],
    ],
    default: 'normal',
  })
  .add({
    id: 'graphics.light',
    tab: 'Graphics',
    label: 'Light and paint',
    hint: 'Thick oil paint, beams of sun and sharper shadows. They look best, and are more work to draw.',
    type: 'choice',
    options: [
      ['auto', 'Automatic'],
      ['plain', 'Plain'],
      ['paint', 'Thick paint'],
      ['full', 'Everything'],
    ],
    default: 'auto',
    here: true,
  })
  .add({
    id: 'graphics.fps',
    tab: 'Graphics',
    label: 'Frame limit',
    hint: 'All or half of what your screen can show looks smoothest. More than 60 is more work to draw.',
    type: 'choice',
    options: [
      [30, '30'],
      [60, '60'],
      [120, '120'],
      [144, '144'],
      [0, 'As fast as the screen'],
    ],
    default: 60, // more than that is a lot more work, and hardly anybody sees it
    here: true,
  })
  .add({
    id: 'graphics.rate',
    tab: 'Graphics',
    label: 'Show the frame rate',
    hint: 'How many frames a second you get, in the top right corner while you ski. It never goes above the frame limit.',
    type: 'switch',
    default: false,
    here: true,
  })
  .add({
    id: 'graphics.scale',
    tab: 'Graphics',
    label: 'Resolution',
    hint: 'Automatic gets less sharp when frames come late.',
    type: 'choice',
    options: [['auto', 'Automatic'], ...[50, 67, 80, 100, 125, 150].map((n) => [n, `${n} %`])],
    default: 'auto',
    here: true,
  })
  .add({
    id: 'graphics.fullscreen',
    tab: 'Graphics',
    label: 'Full screen',
    type: 'switch',
    default: ({ desktop }) => !!desktop,
    when: () => !!desktop || !!document?.fullscreenEnabled, // an iPhone has none
    here: true,
    passing: !desktop, // or one tab of a browser would take another out of it
  })
  .add({
    id: 'graphics.uncapped',
    tab: 'Graphics',
    label: 'Ignore the refresh rate of the screen',
    hint: 'Draws more frames than the screen can show. The picture may tear.',
    type: 'switch',
    default: false,
    when: () => !!desktop,
    restart: true,
    here: true,
  })
// Nobody wants to find the game silent the next day because of one press of a key.
settings.add({ id: 'sound.on', tab: 'Sound', label: 'Sound', type: 'switch', default: true, passing: true })
for (const [id, label] of [
  ['all', 'Everything'],
  ['music', 'Music'],
  ['effects', 'Snow, wind and lifts'],
])
  settings.add({ id: `sound.${id}`, tab: 'Sound', label, type: 'range', min: 0, max: 100, step: 5, unit: '%', default: 100 })
settings
  .add({
    id: 'camera.speed',
    tab: 'Camera',
    label: 'How fast it turns',
    type: 'range',
    min: 25,
    max: 200,
    step: 5,
    unit: '%',
    default: 100,
  })
  .add({
    id: 'camera.mouse',
    tab: 'Camera',
    label: 'Move the mouse to look round',
    hint: 'When this is off, hold the button and drag.',
    type: 'switch',
    default: true,
    when: () => !!globalThis.matchMedia?.('(any-pointer: fine)').matches,
  })
  .add({ id: 'camera.invert', tab: 'Camera', label: 'Turn up and down round', type: 'switch', default: false })
  .add({
    id: 'game.free',
    tab: 'Game',
    label: 'Go anywhere on the map',
    hint: 'Turn this off to explore: you start at the top with a blank map, and paint it in as you go.',
    type: 'switch',
    default: true,
  })
  .add({
    id: 'game.photos',
    tab: 'Game',
    label: 'Save every photo as a file too',
    hint: 'They go into your sketchbook in any case, and you can save one from there.',
    type: 'switch',
    default: ({ desktop }) => !!desktop,
    here: true,
  })
  .add({ id: 'game.lessons', tab: 'Game', label: 'Show the lessons again', type: 'button', press: () => again() })
