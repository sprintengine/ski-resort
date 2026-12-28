// What can be chosen before the game has loaded, or without it. The parts of the game add their own. What each of them is called is in text.js.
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
    type: 'choice',
    // `auto` is not a quality, so whoever looks it up finds none and works one out.
    options: ['auto', 'phone', 'low', 'medium', 'high', 'very', 'ultra', 'custom'],
    default: 'auto',
    broad: true,
    here: true,
  })
  .add({
    id: 'graphics.strokes',
    tab: 'Graphics',
    type: 'choice',
    options: ['normal', 'coarse'],
    default: 'normal',
  })
  .add({
    id: 'graphics.light',
    tab: 'Graphics',
    when: () => !custom(),
    type: 'choice',
    options: ['auto', 'plain', 'paint', 'full'],
    default: 'auto',
    here: true,
  })
// Every part of the picture by itself, for whoever chooses Custom. quality.js says what each of them does.
for (const [group, parts] of Object.entries({
  textures: ['steady', 'over', 'aniso', 'fine', 'paint', 'snow', 'folds'],
  light: ['shapes', 'flow', 'ao', 'rays', 'deep', 'ice'],
  world: ['far', 'trees', 'houses', 'people', 'tracks'],
  camera: ['vignette', 'bloom', 'grade', 'dof', 'motion', 'flare', 'fringe', 'film', 'crisp'],
}))
  for (const part of parts) {
    const { on, from, steps = from || STEPS } = PARTS[part]
    settings.add({
      id: `graphics.own.${part}`,
      tab: 'Graphics',
      group,
      when: custom,
      here: true,
      ...(on ? { type: 'switch' } : { type: 'choice', options: steps }),
      default: picksOf('high')[part],
    })
  }
settings
  .add({
    id: 'graphics.fps',
    tab: 'Graphics',
    group: 'screen',
    type: 'choice',
    options: [30, 60, 120, 144, 0],
    default: 60, // more than that is a lot more work, and hardly anybody sees it
    here: true,
  })
  .add({
    id: 'graphics.rate',
    tab: 'Graphics',
    group: 'screen',
    type: 'switch',
    default: false,
    here: true,
  })
  .add({
    id: 'graphics.scale',
    tab: 'Graphics',
    group: 'screen',
    type: 'choice',
    options: ['auto', ...[50, 67, 80, 100, 125, 150].map((n) => [n, `${n} %`])],
    default: 'auto',
    here: true,
  })
  .add({
    id: 'graphics.fullscreen',
    tab: 'Graphics',
    group: 'screen',
    type: 'switch',
    default: ({ desktop }) => !!desktop,
    when: () => !!desktop || !!document?.fullscreenEnabled, // an iPhone has none
    here: true,
    passing: !desktop, // or one tab of a browser would take another out of it
  })
  .add({
    id: 'graphics.uncapped',
    tab: 'Graphics',
    group: 'screen',
    type: 'switch',
    default: false,
    when: () => !!desktop,
    restart: true,
    here: true,
  })
// Nobody wants to find the game silent the next day because of one press of a key.
settings.add({ id: 'sound.on', tab: 'Sound', type: 'switch', default: true, passing: true })
for (const id of ['all', 'music', 'effects'])
  settings.add({ id: `sound.${id}`, tab: 'Sound', type: 'range', min: 0, max: 100, step: 5, unit: '%', default: 100 })
settings
  .add({
    id: 'camera.wide',
    tab: 'Camera',
    type: 'range',
    min: 50,
    max: 85,
    step: 1,
    unit: '°',
    default: 60,
  })
  .add({
    id: 'camera.calm',
    tab: 'Camera',
    type: 'switch',
    // Whoever has asked their computer or phone for less movement wants that here too.
    default: () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  })
  .add({
    id: 'camera.speed',
    tab: 'Camera',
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
    type: 'switch',
    default: true,
    when: () => !!globalThis.matchMedia?.('(any-pointer: fine)').matches,
  })
  .add({ id: 'camera.invert', tab: 'Camera', type: 'switch', default: false })
  .add({ id: 'camera.mirror', tab: 'Camera', type: 'switch', default: false })
  .add({
    id: 'game.people',
    tab: 'Game',
    type: 'choice',
    options: ['none', 'few', 'some', 'many'],
    default: USUAL,
  })
  .add({
    id: 'game.free',
    tab: 'Game',
    type: 'switch',
    default: true,
  })
  .add({
    id: 'game.photos',
    tab: 'Game',
    type: 'switch',
    default: ({ desktop }) => !!desktop,
    here: true,
  })
  .add({
    id: 'game.speed',
    tab: 'Game',
    type: 'switch',
    default: false,
  })
  .add({ id: 'game.lessons', tab: 'Game', type: 'button', press: () => again() })
