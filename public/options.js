// What can be chosen before the game has loaded, or without it. The parts of the game add their own.
import { again } from './lessons.js'
import { PARTS, picksOf, STEPS } from './quality.js'
import { settings } from './settings.js'
import { USUAL } from './throng.js'
import './keys.js'

const { desktop, document } = globalThis,
  custom = () => settings.get('graphics.quality') === 'custom'
settings
  .add({
    id: 'graphics.quality',
    tab: 'Graphics',
    label: 'Picture quality',
    hint: 'Automatic picks what runs well on your device. With Custom you switch each effect on or off yourself.',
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
    hint: 'Bump mapping, volumetric lighting and sharper shadows. They look great, but can slow the game down.',
    when: () => !custom(),
    type: 'choice',
    options: [
      ['auto', 'Automatic'],
      ['plain', 'Off'],
      ['paint', 'Bump mapping only'],
      ['full', 'All'],
    ],
    default: 'auto',
    here: true,
  })
// Every part of the picture by itself, for whoever chooses Custom. quality.js says what each of them does.
const WORDS = { low: 'Low', medium: 'Medium', high: 'High', very: 'Very high', ultra: 'Ultra' }
const LEVELS = { 2: '2x', 4: '4x', 8: '8x', 16: '16x' },
  LOOKS = { none: 'None', warm: 'Warm', cool: 'Cool', vivid: 'Vivid', soft: 'Soft', mono: 'Black and white' }
for (const [group, ...rows] of [
  [
    'Edges and textures',
    ['steady', 'Temporal anti-aliasing (TAA)', 'Blends each picture with the last ones, so that thin things far away don\'t flicker.'],
    ['over', 'Supersampling (SSAA)', 'Draws up to four times as many dots as your screen has. Needs a very fast graphics card.'],
    ['aniso', 'Anisotropic filtering', 'Keeps brush strokes sharp on ground that you see at a flat angle.', LEVELS],
    ['fine', 'High-resolution textures', 'Brush strokes on the snow and in the sky have cleaner edges.'],
    ['paint', 'Bump mapping', 'Thick paint, with ridges that catch the sun.'],
    ['snow', 'Detail textures', 'Fine snow and rock close to you.'],
    ['folds', 'Cloth detail', 'Folds in clothes.'],
  ],
  [
    'Light and shadow',
    ['shapes', 'Shadow quality', 'Sharp shadows of trees and houses. High reaches about 75 metres, and Ultra about 160.', { low: 'Low', very: 'High', ultra: 'Ultra' }],
    ['flow', 'Smooth sun shadows', 'Shadows creep along with the sun. When this is off, they move in steps.'],
    ['ao', 'Ambient occlusion', 'Soft shade where things meet, such as a tree and the snow.'],
    ['rays', 'Volumetric lighting', 'Sunbeams in the haze between the mountains.'],
    ['deep', 'Subsurface scattering', 'Light seeps into the snow, so its shadows have a soft blue glow.'],
    ['ice', 'Ice reflections', 'Ice is clear, with cracks inside, and the sky and the sun shine in it.'],
  ],
  [
    'World detail',
    ['far', 'Draw distance', 'How far away you see trees. Ultra reaches almost 10 km.'],
    ['trees', 'Tree quality', 'How many brush strokes trees have.'],
    ['houses', 'House quality', 'How far away houses show their finest shape.'],
    ['people', 'Skier quality', 'How far away other skiers are finely drawn, and how many move in their own way.'],
    ['tracks', 'Snow tracks', 'How many ski tracks stay, and how sharp the old ones are.'],
  ],
  [
    'Camera effects',
    ['vignette', 'Vignette', 'Darkens the corners of the picture.'],
    ['bloom', 'Bloom', 'Bright light spills over. You see it best round lamps at night.'],
    ['grade', 'Colour grading', '', LOOKS],
    ['dof', 'Depth of field', 'You are sharp, and what is far behind you or very near the camera is blurred.'],
    ['motion', 'Motion blur', 'Whatever rushes past is smeared.'],
    ['flare', 'Lens flare', 'Spots of light when you look at the sun.'],
    ['fringe', 'Chromatic aberration', 'Coloured edges near the corners, as in a cheap lens.'],
    ['film', 'Film grain'],
    ['crisp', 'Sharpening', 'Makes edges clearer.'],
  ],
])
  for (const [part, label, hint = '', names = WORDS] of rows) {
    const { on, from, steps = from || STEPS } = PARTS[part]
    settings.add({
      id: `graphics.own.${part}`,
      tab: 'Graphics',
      group,
      label,
      hint,
      when: custom,
      here: true,
      ...(on ? { type: 'switch' } : { type: 'choice', options: steps.map((s) => [s, names[s]]) }),
      default: picksOf('high')[part],
    })
  }
settings
  .add({
    id: 'graphics.fps',
    tab: 'Graphics',
    group: 'Screen',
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
    group: 'Screen',
    label: 'Show frames per second',
    hint: 'Puts a small number in the top right corner while you ski.',
    type: 'switch',
    default: false,
    here: true,
  })
  .add({
    id: 'graphics.scale',
    tab: 'Graphics',
    group: 'Screen',
    label: 'Render scale',
    hint: 'A lower number is blurrier, but runs faster. Automatic keeps the game smooth.',
    type: 'choice',
    options: [['auto', 'Automatic'], ...[50, 67, 80, 100, 125, 150].map((n) => [n, `${n} %`])],
    default: 'auto',
    here: true,
  })
  .add({
    id: 'graphics.fullscreen',
    tab: 'Graphics',
    group: 'Screen',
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
    group: 'Screen',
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
    id: 'camera.wide',
    tab: 'Camera',
    label: 'Field of view',
    hint: 'A higher number shows more round you and feels faster. It widens a little more as you speed up.',
    type: 'range',
    min: 50,
    max: 85,
    step: 1,
    unit: '°',
    default: 60,
  })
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
    id: 'game.people',
    tab: 'Game',
    label: 'Other skiers',
    hint: 'How many people are on the runs and at the lifts. When you ski together, the lifts are equally busy for everyone.',
    type: 'choice',
    options: [
      ['none', 'None'],
      ['few', 'A few'],
      ['some', 'Some'],
      ['many', 'Crowded'],
    ],
    default: USUAL,
  })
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
