// All the text that a player reads in the game. This is the only file to change to improve the wording.
//
// How to edit it:
//   - Change only what is between the quotes. The names in front, such as `resume:`, are used by the game.
//   - {name}, {time} and other words in curly brackets are filled in by the game. Keep them, but move them where you like.
//   - <b>E</b> is a key. The game shows the player's own key, or the right button on a phone or a game pad.
//   - Inside '...' use the curly apostrophe ’ and not the straight one.
//
// How to write it:
//   - Short, plain sentences. Say what a thing does or what to do next.
//   - Use the word that players know, such as "lift", "run" and "graphics".
//   - No riddles and no poetry.
//
// The names of real mountains, runs and lifts come from map data and are not in here.

/* ---------- the settings ---------- */
export const SETTINGS = {
  tabs: { Graphics: 'Graphics', Sound: 'Sound', Camera: 'Camera', Controls: 'Controls', Game: 'Game', Voice: 'Voice' },
  groups: {
    textures: 'Edges and textures',
    light: 'Light and shadow',
    world: 'World detail',
    camera: 'Camera effects',
    screen: 'Screen',
  },
  // The choices of most graphics settings.
  levels: { low: 'Low', medium: 'Medium', high: 'High', very: 'Very high', ultra: 'Ultra' },
  // Each setting has a `label`, most have a `hint` under it, and some have names for their `options`.
  items: {
    'graphics.quality': {
      label: 'Graphics quality',
      hint: 'Automatic picks the best quality for your device. Custom lets you change each effect yourself.',
      options: { auto: 'Automatic', phone: 'Lowest', low: 'Low', medium: 'Medium', high: 'High', very: 'Very high', ultra: 'Ultra', custom: 'Custom' },
    },
    'graphics.strokes': { label: 'Brush stroke size', options: { normal: 'Medium', coarse: 'Large' } },
    'graphics.light': {
      label: 'Extra effects',
      hint: 'Adds bump mapping, volumetric lighting and sharper shadows. Can lower your frame rate.',
      options: { auto: 'Automatic', plain: 'Off', paint: 'Bump mapping only', full: 'All' },
    },

    // Graphics, Custom: edges and textures
    'graphics.own.steady': { label: 'Temporal anti-aliasing (TAA)', hint: 'Smooths jagged edges and stops distant details flickering.' },
    'graphics.own.over': { label: 'Supersampling (SSAA)', hint: 'Renders at a higher resolution than your screen for sharper edges. Needs a very fast graphics card.' },
    'graphics.own.aniso': { label: 'Anisotropic filtering', hint: 'Keeps the ground sharp in the distance.', options: { 2: '2x', 4: '4x', 8: '8x', 16: '16x' } },
    'graphics.own.fine': { label: 'High-resolution textures', hint: 'Sharper brush strokes on the snow and in the sky.' },
    'graphics.own.paint': { label: 'Bump mapping', hint: 'Makes the paint look thick, with ridges that catch the light.' },
    'graphics.own.snow': { label: 'Detail textures', hint: 'Adds fine detail to snow and rock close to you.' },
    'graphics.own.folds': { label: 'Cloth detail', hint: 'Adds folds to clothes.' },

    // Graphics, Custom: light and shadow
    'graphics.own.shapes': {
      label: 'Shadow quality',
      hint: 'Sharp shadows from trees and houses. High shows them up to 75 metres away, and Ultra up to 160.',
      options: { low: 'Low', very: 'High', ultra: 'Ultra' },
    },
    'graphics.own.flow': { label: 'Smooth sun shadows', hint: 'Shadows move smoothly with the sun. When this is off, they move in small jumps.' },
    'graphics.own.ao': { label: 'Ambient occlusion', hint: 'Adds soft shadows where objects meet, such as a tree and the snow.' },
    'graphics.own.rays': { label: 'Volumetric lighting', hint: 'Shows sunbeams in the haze between mountains.' },
    'graphics.own.deep': { label: 'Subsurface scattering', hint: 'Lets light pass into the snow, which gives its shadows a soft blue glow.' },
    'graphics.own.ice': { label: 'Ice reflections', hint: 'Makes ice clear, with cracks inside and reflections of the sky.' },

    // Graphics, Custom: world detail
    'graphics.own.far': { label: 'Draw distance', hint: 'How far away you can see trees. Ultra reaches almost 10 km.' },
    'graphics.own.trees': { label: 'Tree quality', hint: 'How detailed trees are.' },
    'graphics.own.houses': { label: 'House quality', hint: 'How far away houses keep their full detail.' },
    'graphics.own.people': { label: 'Skier quality', hint: 'How far away other skiers keep their full detail.' },
    'graphics.own.tracks': { label: 'Snow tracks', hint: 'How many ski tracks stay in the snow, and how sharp they are.' },

    // Graphics, Custom: camera effects
    'graphics.own.vignette': { label: 'Vignette', hint: 'Darkens the corners of the screen.' },
    'graphics.own.bloom': { label: 'Bloom', hint: 'Adds a glow around bright lights. Easiest to see at night.' },
    'graphics.own.grade': {
      label: 'Colour grading',
      hint: 'Changes the overall colours of the game.',
      options: { none: 'None', warm: 'Warm', cool: 'Cool', vivid: 'Vivid', soft: 'Soft', mono: 'Black and white' },
    },
    'graphics.own.dof': { label: 'Depth of field', hint: 'Keeps your skier sharp and blurs what is very near or far away.' },
    'graphics.own.motion': { label: 'Motion blur', hint: 'Blurs things that move past quickly.' },
    'graphics.own.flare': { label: 'Lens flare', hint: 'Shows spots of light when you look towards the sun.' },
    'graphics.own.fringe': { label: 'Chromatic aberration', hint: 'Adds coloured edges near the corners of the screen.' },
    'graphics.own.film': { label: 'Film grain', hint: 'Adds fine noise, like old film.' },
    'graphics.own.crisp': { label: 'Sharpening', hint: 'Makes edges clearer.' },

    // Graphics: screen
    'graphics.fps': { label: 'Maximum frames per second', hint: 'A higher number looks smoother, but needs a faster device.', options: { 0: 'Match my screen' } },
    'graphics.rate': { label: 'Show frames per second', hint: 'Shows your frame rate in the top right corner.' },
    'graphics.scale': {
      label: 'Render scale',
      hint: 'A lower number runs faster but looks blurrier. Automatic adjusts it to keep the game smooth.',
      options: { auto: 'Automatic' },
    },
    'graphics.fullscreen': { label: 'Full screen' },
    'graphics.uncapped': { label: 'Turn off V-Sync', hint: 'Lets the game run faster than your screen refreshes. The picture may tear.' },

    // Sound
    'sound.on': { label: 'Sound' },
    'sound.all': { label: 'Overall volume' },
    'sound.music': { label: 'Music volume' },
    'sound.effects': { label: 'Sound effects volume' },

    // Camera
    'camera.view': { label: 'Camera view', hint: 'How close the camera is. The drone films you from the air.', options: { near: 'Close', far: 'Far', drone: 'Drone' } },
    'camera.wide': { label: 'Field of view', hint: 'A higher number shows more around you and makes you feel faster.' },
    'camera.calm': { label: 'Reduce camera movement', hint: 'For anyone who feels sick when they play or watch. The view stays the same width at any speed, and the edges get darker when you go fast.' },
    'camera.speed': { label: 'Camera speed', hint: 'How fast the camera turns when you look around.' },
    'camera.mouse': { label: 'Look around by moving the mouse', hint: 'When this is off, hold the mouse button and drag to look around.' },
    'camera.invert': { label: 'Invert vertical', hint: 'Swaps looking up and looking down.' },
    'camera.mirror': { label: 'Invert horizontal', hint: 'Swaps looking left and looking right.' },

    // Controls
    'controls.steering': {
      label: 'Left and right keys',
      hint: 'Choose whether you turn towards the left of your screen or the skier’s own left.',
      options: { camera: 'Left on my screen', skier: 'The skier’s left' },
    },
    'controls.forward': { label: 'Go forward' },
    'controls.back': { label: 'Slow down and go backwards' },
    'controls.left': { label: 'Turn left' },
    'controls.right': { label: 'Turn right' },
    'controls.crouch': { label: 'Crouch, jump and do tricks' },
    'controls.grab': { label: 'Sprint, and grab your skis in the air' },
    'controls.shape': { label: 'Do a pose in the air' },
    'controls.use': { label: 'Talk, use something or skip a lift ride' },
    'controls.ball': { label: 'Pick up and throw a snowball' },
    'controls.view': { label: 'Change the camera view' },
    'controls.photo': { label: 'Take a photo' },
    'controls.map': { label: 'Open the map' },
    'controls.mute': { label: 'Turn sound on or off' },
    'controls.voice': { label: 'Talk to nearby players' },

    // Game
    'game.people': {
      label: 'Other skiers',
      hint: 'How many people are on the runs and at the lifts. When you ski together, the lifts are equally busy for everyone.',
      options: { none: 'None', few: 'A few', some: 'Some', many: 'Crowded' },
    },
    'game.free': { label: 'Unlock the whole map', hint: 'When this is off, the map starts blank and fills in as you explore.' },
    'game.photos': { label: 'Save photos to this device', hint: 'Your photos are always in your sketchbook. This also saves each one as a file.' },
    'game.speed': { label: 'Show your speed', hint: 'Shows your speed in the corner of the screen while you ski.' },
    'game.lessons': { label: 'Replay the tutorial' },
    'game.crash': {
      label: 'Who you can crash into',
      hint: 'Other players can only knock you over when you ski together.',
      options: { all: 'Everyone', folk: 'Only computer skiers', off: 'No one' },
    },
    'game.snowballs': { label: 'Other players can hit you with snowballs' },
    'game.snow': {
      label: 'Snow conditions',
      hint: 'Timed runs always have good snow, so that times are fair.',
      options: { auto: 'Change through the day', good: 'Good snow', fresh: 'Fresh snow', soft: 'Soft snow', icy: 'Icy snow' },
    },
    'game.board': { label: 'Share my records online', hint: 'When you ski together, everyone can see your name, best times and longest jumps.' },
    'game.ghost': { label: 'Race against yourself', hint: 'On timed runs, a pale skier shows your best run so far.' },
  },
  title: 'Settings',
  restart: 'Restart the game to apply this.',
  reset: 'Reset these settings',
  resetSure: 'Press again to reset',
  pressed: 'Done', // on a button for a moment after it was pressed
  noKey: 'None', // on a control that has no key
  pressKey: 'Press a key',
  newKey: 'Press a new key, or Escape to cancel.',
  badKey: 'You can’t use that key.',
  swapped: 'Swapped with “{other}”.',
}

/* ---------- the menu while you ski ---------- */
export const MENU = {
  title: 'Menu',
  paused: 'Paused',
  notPaused: 'Other players keep skiing while this menu is open.',
  points: '{points} points today',
  back: 'Back',
  done: 'Done',

  resume: 'Back to skiing',
  quitRun: 'Quit this timed run',
  backTo: 'Go back to {place}',
  gotOff: 'where you got off', // the {place} when it has no name
  helicopter: 'Helicopter',
  map: 'Map',
  settings: 'Settings',
  photo: 'Take a photo',
  view: 'Change view',
  views: { near: 'Close view', far: 'Far view', drone: 'Drone view' }, // shown after the view has changed
  character: 'Character',
  sketchbook: 'Sketchbook',
  tricks: 'Tricks',
  jobs: 'Jobs',
  progress: 'Map progress',
  records: 'Records',
  together: 'Ski together',
  rest: 'Take a break',
  skipTutorial: 'Skip the tutorial',
  mountains: 'Choose another mountain',
  credits: 'Credits',
  quit: 'Quit the game',
}

// The page of the helicopter.
export const HELICOPTER = {
  // on the model where you choose a spot
  pick: { keys: 'Click anywhere, or drag the helicopter', touch: 'Tap anywhere, or drag the helicopter', pad: 'Move the helicopter to where you want to ski' },
  drop: 'Drop in here',
  fly: 'Fly it yourself',
  steep: 'Steep, so it lands as near as it can',
  near: 'Near {name}',
  open: 'Open snow',
  // while you fly it
  keys: '<b>W A S D</b> to fly, <b>Space</b> to go up and <b>Shift</b> to go down. <b>E</b> to land',
  pad: '<b>Left stick</b> to fly, <b>{up}</b> to go up and <b>{down}</b> to go down. <b>{land}</b> to land',
  touch: 'Fly with the stick. Go down to the snow, or press Land',
  tooSteep: 'You can’t land here. Fly to flatter snow',
}

// The page where you skip time.
export const BREAK = {
  now: 'It is {time}. Choose a time to skip to. You will stay in the same place.',
  today: 'Today',
  evening: 'This evening',
  tonight: 'Tonight',
  tomorrow: 'The next day',
  eveningNote: 'The floodlights are on. {open}.', // {open} is `openLate` or `liftOpenLate` under LIFTS
  tonightNote: 'It is dark, and the lifts are closed until 8:00.',
  // Why you cannot take a break right now.
  notTogether: 'You can only take a break when you ski alone, because everyone online shares the same clock.',
  notTimed: 'Finish or quit your timed run first.',
  notLift: 'You can take a break when you are off the lift.',
  notDown: 'You can take a break when you are back on your feet.',
}

// The page for skiing with others, in the desktop game.
export const TOGETHER = {
  online: 'Everyone online',
  onlineHint: 'Ski with players from all over the world.',
  join: 'Join',
  joined: 'You are here',
  chosen: 'Chosen',
  joining: 'Joining…',
  open: 'Your game is open',
  openHint: 'Ask your friends to type this address and choose the same mountain as you.',
  or: 'or', // between two addresses
  stop: 'Stop',
  stopping: 'Stopping…',
  host: 'Start a game for people near you',
  hostHint: 'For computers on the same Wi-Fi or network. It works without the internet. Windows may ask you to allow it.',
  start: 'Start',
  starting: 'Starting…',
  noNetwork: 'This computer is not on a network.',
  near: 'Join a game near you',
  nearHint: 'Type the address shown on your friend’s computer.',
  nearNow: 'You are in this game now.',
  address: 'Address of the other computer',
  searching: 'Looking for the game…',
  ready: 'Done. Now press Ski together.',
  failed: 'That did not work. Please try again in a while.',
  delete: 'Delete',
}

/* ---------- the lifts ---------- */
export const LIFTS = {
  closed: 'This lift is closed until 8:00',
  allClosed: 'The lifts are closed until 8:00',
  openLate: '{lift} is open until 21:00',
  liftOpenLate: 'The lift is open until 21:00',
  // The lift that stays open late on each mountain, for {lift}.
  late: {
    wengen: 'Bodmi above Grindelwald',
    stanton: 'The Nassereinbahn in St. Anton',
    whistler: 'The Magic Chair in the Upper Village',
    valleys: 'The Tovets chair in Courchevel',
    mayrhofen: 'Hinteranger in Lanersbach',
    davos: 'Selfranga above Klosters',
  },
  useMap: 'You can still go anywhere from the map',
  mostSoon: 'Most lifts close in one minute',
  mostClosed: 'Most lifts are closed now',
  lastSoon: 'The last lift leaves in one minute',
  lastGone: 'The last lift has left. This is your last run today.',
}

/* ---------- the buttons on a phone ---------- */
export const BUTTONS = {
  crouch: 'Crouch',
  grab: 'Grab',
  shape: 'Grab, tapped twice',
  skip: 'Skip',
  rise: 'Up',
  sink: 'Down',
  land: 'Land',
  leave: 'Leave',
  use: 'Use',
  ball: 'Snowball',
  view: 'View',
  photo: 'Camera',
  map: 'Map',
  menu: 'Menu',
  records: 'Records',
  take: 'Take photo',
  close: 'Back',
  mute: 'Sound',
  voice: 'Talk',
  up: 'Get up',
  trick: 'Trick',
}

/* ---------- the names of keys ---------- */
export const KEYS = { space: 'space', shift: 'shift', rightShift: 'right shift', escape: 'Escape', tab: 'Tab', none: 'no key' }

/* ---------- the snow ---------- */
export const SNOW = { good: 'Good snow', fresh: 'Fresh snow', soft: 'Soft snow', icy: 'Icy', ice: 'On ice' }

// Puts the values into a text: fill('Hello {name}', { name: 'Ida' }) is 'Hello Ida'.
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all)
