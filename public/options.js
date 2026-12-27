// What can be chosen before the game has loaded, or without it. The parts of the game add their own.
import { again } from './lessons.js'
import { PARTS, picksOf, STEPS } from './quality.js'
import { settings } from './settings.js'
import './keys.js'

const { desktop, document } = globalThis,
  custom = () => settings.get('graphics.quality') === 'custom'
settings
  .add({
    id: 'graphics.quality',
    tab: 'Graphics',
    label: 'Picture quality',
    hint: 'Automatic picks what runs well on your device. With Custom you set each part yourself.',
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
      ['custom', 'Custom'],
    ],
    default: 'auto',
    here: true,
  })
  .add({
    id: 'graphics.strokes',
    tab: 'Graphics',
    label: 'Brush stroke size',
    type: 'choice',
    options: [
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
    when: () => !custom(),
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
// Every part of the picture by itself, for whoever chooses Custom. quality.js says what each of them does.
const WORDS = { low: 'Low', medium: 'Medium', high: 'High', very: 'Very high', ultra: 'Ultra' }
for (const [part, label, hint = '', names] of [
  ['trees', 'Tree detail', 'How many brush strokes trees have, and how far away you still see them.'],
  ['far', 'Tree distance', 'How far away trees keep their branches.'],
  ['houses', 'House detail', 'How far away houses show their finest shape.'],
  ['people', 'Skier detail', 'How far away other skiers are finely drawn, and how many move in their own way.'],
  ['tracks', 'Tracks in the snow', 'How many ski tracks stay, and how sharp the old ones are.'],
  ['shapes', 'Tree and house shadows', 'Far shows their shape about 160 metres away, and Near about 75.', { low: 'Soft', very: 'Near', ultra: 'Far' }],
  ['snow', 'Fine snow and rock near you'],
  ['folds', 'Folds in clothes'],
  ['fine', 'Finer snow and sky', 'Brush strokes have cleaner edges.'],
  ['paint', 'Thick paint', 'Brush strokes have ridges that catch the sun.'],
  ['rays', 'Sunbeams', 'Haze between the mountains that the sun shines through.'],
  ['flow', 'Smooth sun shadows', 'Shadows creep along with the sun. When this is off, they move in steps.'],
  ['steady', 'Calm the flicker', 'Blends each picture with the last ones, so that trees far away hold still.'],
  ['over', 'Extra smooth edges', 'Draws up to four times as many dots as your screen has. This needs a very fast graphics card.'],
]) {
  const { on, steps = STEPS } = PARTS[part]
  settings.add({
    id: `graphics.own.${part}`,
    tab: 'Graphics',
    label,
    hint,
    when: custom,
    here: true,
    ...(on ? { type: 'switch' } : { type: 'choice', options: steps.map((s) => [s, (names || WORDS)[s]]) }),
    default: picksOf('high')[part],
  })
}
settings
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
