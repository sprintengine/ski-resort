// What can be chosen before the game has loaded, or without it. The parts of the game add their own.
import { again } from './lessons.js'
import { settings } from './settings.js'
import './keys.js'

const { desktop, document } = globalThis
settings
  .add({
    id: 'graphics.quality',
    tab: 'Graphics',
    label: 'Picture quality',
    hint: 'Automatic picks what runs well on your device.',
    type: 'choice',
    // `auto` is not a quality, so whoever looks it up finds none and works one out.
    options: [
      ['auto', 'Automatic'],
      ['phone', 'Lowest'],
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
    label: 'Brush stroke size',
    hint: 'Small strokes show more detail, but can slow the game down.',
    type: 'choice',
    options: [
      ['fine', 'Small'],
      ['normal', 'Medium'],
      ['coarse', 'Large'],
    ],
    default: 'normal',
  })
  .add({
    id: 'graphics.light',
    tab: 'Graphics',
    label: 'Extra effects',
    hint: 'Thick paint, sunbeams and sharper shadows. They look great, but can slow the game down.',
    type: 'choice',
    options: [
      ['auto', 'Automatic'],
      ['plain', 'Off'],
      ['paint', 'Thick paint only'],
      ['full', 'All'],
    ],
    default: 'auto',
    here: true,
  })
  .add({
    id: 'graphics.fps',
    tab: 'Graphics',
    label: 'Maximum frames per second',
    hint: 'A higher number looks smoother, but needs a faster device.',
    type: 'choice',
    options: [
      [30, '30'],
      [60, '60'],
      [120, '120'],
      [144, '144'],
      [0, 'Match my screen'],
    ],
    default: 60, // more than that is a lot more work, and hardly anybody sees it
    here: true,
  })
  .add({
    id: 'graphics.rate',
    tab: 'Graphics',
    label: 'Show frames per second',
    hint: 'Puts a small number in the top right corner while you ski.',
    type: 'switch',
    default: false,
    here: true,
  })
  .add({
    id: 'graphics.scale',
    tab: 'Graphics',
    label: 'Picture sharpness',
    hint: 'A lower number is blurrier, but runs faster. Automatic keeps the game smooth.',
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
    label: 'Turn off V-Sync',
    hint: 'The game can run faster than your screen, but the picture may look torn.',
    type: 'switch',
    default: false,
    when: () => !!desktop,
    restart: true,
    here: true,
  })
// Nobody wants to find the game silent the next day because of one press of a key.
settings.add({ id: 'sound.on', tab: 'Sound', label: 'Sound', type: 'switch', default: true, passing: true })
for (const [id, label] of [
  ['all', 'Overall volume'],
  ['music', 'Music volume'],
  ['effects', 'Sound effects volume'],
])
  settings.add({ id: `sound.${id}`, tab: 'Sound', label, type: 'range', min: 0, max: 100, step: 5, unit: '%', default: 100 })
settings
  .add({
    id: 'camera.speed',
    tab: 'Camera',
    label: 'Camera speed',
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
    label: 'Look around by moving the mouse',
    hint: 'When this is off, hold the mouse button and drag to look around.',
    type: 'switch',
    default: true,
    when: () => !!globalThis.matchMedia?.('(any-pointer: fine)').matches,
  })
  .add({ id: 'camera.invert', tab: 'Camera', label: 'Invert vertical', hint: 'Swaps looking up and looking down.', type: 'switch', default: false })
  .add({ id: 'camera.mirror', tab: 'Camera', label: 'Invert horizontal', hint: 'Swaps looking left and looking right.', type: 'switch', default: false })
  .add({
    id: 'game.free',
    tab: 'Game',
    label: 'Unlock the whole map',
    hint: 'When this is off, the map starts blank and fills in as you explore.',
    type: 'switch',
    default: true,
  })
  .add({
    id: 'game.photos',
    tab: 'Game',
    label: 'Save photos to this device',
    hint: 'Your photos are always in your sketchbook. This also saves each one as a file.',
    type: 'switch',
    default: ({ desktop }) => !!desktop,
    here: true,
  })
  .add({
    id: 'game.speed',
    tab: 'Game',
    label: 'Show your speed',
    hint: 'Puts your speed in the corner of the screen while you ski.',
    type: 'switch',
    default: false,
  })
  .add({ id: 'game.lessons', tab: 'Game', label: 'Replay the tutorial', type: 'button', press: () => again() })
