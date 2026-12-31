// All the text that a player reads in the game. This is the only file to change to improve the wording.
//
// How to edit it:
//   - Change only what is between the quotes. The names in front, such as `resume:`, are used by the game.
//   - {name}, {time} and other words in curly brackets are filled in by the game. Keep them, but move them where you like.
//   - <b>E</b> is a key. The game shows the player's own key, or the right button on a phone or a game pad.
//   - {a}, {ls} and {lsUp} in a text for a game pad are pictures of its buttons and sticks. buttons.js has the list of them.
//   - Inside '...' use the curly apostrophe ’ and not the straight one.
//
// How to write it:
//   - Short, plain sentences. Say what a thing does or what to do next.
//   - A message about something that happened only says what happened. It gives no advice.
//   - Use the word that players know, such as "lift", "run" and "graphics".
//   - No riddles and no poetry.
//   - What people say has to fit on a card: at most 109 characters for a greeting, 134 for a job and 59 for an answer to a snowball. A test
//     says so when something is too long.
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
    'graphics.own.ice': { label: 'Shiny ice', hint: 'Gives ice a hard shine and fine scratches.' },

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
    'camera.calm': { label: 'Reduce camera movement', hint: 'For anyone who feels sick when they play or watch. The camera goes along with you, but only turns, tilts or zooms when you move it yourself.' },
    'camera.speed': { label: 'Camera speed', hint: 'How fast the camera turns when you look around.' },
    'camera.mouse': { label: 'Look around by moving the mouse', hint: 'When this is off, hold the mouse button and drag to look around.' },
    'camera.invert': { label: 'Invert vertical', hint: 'Swaps looking up and looking down.' },
    'camera.mirror': { label: 'Invert horizontal', hint: 'Swaps looking left and looking right.' },

    // Controls
    'controls.steering': {
      label: 'Steering',
      hint: 'Choose what left means, on the keys and on a controller. On your screen, pulling back also brings you back towards the camera.',
      options: { camera: 'Left on my screen', skier: 'The skier’s left' },
    },
    'controls.forward': { label: 'Go forward' },
    'controls.back': { label: 'Slow down and go back' },
    'controls.left': { label: 'Turn left' },
    'controls.right': { label: 'Turn right' },
    'controls.crouch': { label: 'Crouch, jump and do tricks' },
    'controls.grab': { label: 'Sprint, and grab your skis in the air' },
    'controls.shape': { label: 'Do a pose in the air' },
    'controls.use': { label: 'Talk, use something or skip a lift ride' },
    'controls.walk': { label: 'Take your skis off to walk, and put them on again' },
    'controls.rocket': { label: 'Fire your rockets' },
    'controls.ball': { label: 'Pick up and throw a snowball' },
    'controls.view': { label: 'Change the camera view' },
    'controls.photo': { label: 'Take a photo' },
    'controls.map': { label: 'Open the map' },
    'controls.mark': { label: 'Drop a marker' },
    'controls.retry': { label: 'Go back to a marker' },
    'controls.slope': { label: 'Go back to the nearest slope' },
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
      options: { auto: 'Change through the day', good: 'Good snow', groomed: 'Freshly groomed', skied: 'Skied out', fresh: 'Fresh snow', soft: 'Slush', icy: 'Icy snow' },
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
  slope: 'Back to the slope', // for when you are stuck
  mark: 'Drop a marker',
  retry: 'Go back to a marker',
  walk: { ski: 'Take skis off and walk', board: 'Take board off and walk', sledge: 'Carry sledge and walk' },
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
  finds: 'Discoveries',
  black: 'Black runs',
  records: 'Records',
  together: 'Ski together',
  rest: 'Take a break',
  skipTutorial: 'Skip the tutorial',
  mountains: 'Choose another mountain',
  credits: 'Credits',
  quit: 'Quit the game',
}

// The page that asks which marker to go back to. The last one that was dropped is at the top.
export const MARKERS = {
  name: 'Marker {n}',
  higher: '{far} away, {up} m higher',
  lower: '{far} away, {up} m lower',
  level: '{far} away',
  stay: 'Stay here',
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
  pad: '{ls} to fly, {rt} to go up and {lt} to go down. {a} to land',
  touch: 'Fly with the stick. Go down to the snow, or press Land',
  tooSteep: 'You can’t land here',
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
  skipFall: 'Skip',
  rise: 'Up',
  sink: 'Down',
  land: 'Land',
  bound: 'Kick off',
  leave: 'Leave',
  use: 'Use',
  walk: 'Walk',
  rocket: 'Rockets',
  ball: 'Snowball',
  view: 'View',
  photo: 'Camera',
  map: 'Map',
  menu: 'Menu',
  records: 'Records',
  slope: 'Back to the slope',
  mark: 'Marker',
  retry: 'Try again',
  take: 'Take photo',
  close: 'Back',
  mute: 'Sound',
  voice: 'Talk',
  up: 'Get up',
  trick: 'Trick',
}

/* ---------- the names of keys ---------- */
export const KEYS = { space: 'space', shift: 'shift', rightShift: 'right shift', escape: 'Escape', tab: 'Tab', none: 'no key', leftStick: 'the left stick', rightStick: 'the right stick', cross: { up: 'D-pad up', down: 'D-pad down', left: 'D-pad left', right: 'D-pad right' } }
// What a screen reader says for the picture of a stick.
export const SIGNS = {
  ls: 'left stick',
  rs: 'right stick',
  lsUp: 'left stick up',
  lsDown: 'left stick down',
  lsLeft: 'left stick left',
  lsRight: 'left stick right',
  lsSide: 'left stick to the side',
  lsUpSide: 'left stick up and to the side',
  lsDownSide: 'left stick down and to the side',
}

/* ---------- the snow ---------- */
export const SNOW = { good: 'Good snow', groomed: 'Freshly groomed', skied: 'Skied out', fresh: 'Fresh snow', soft: 'Slush', icy: 'Icy', ice: 'On ice' }

/* ---------- the title screen ---------- */
export const TITLE = {
  name: 'Your name',
  noName: 'Skier', // for players who leave the name empty
  alone: 'Ski alone',
  together: 'Ski together',
  character: 'Your character',
  friends: 'Who to ski with',
  explore: 'Explore',
  exploreHint: 'Start at the top with a blank map. It fills in as you ski.',
  anywhere: 'Start anywhere',
  anywhereHint: 'See the whole map and choose where to start.',
  mapData: 'Map data © OpenStreetMap contributors, Overture Maps Foundation, swisstopo, BEV, IGN, INGV, Natural Resources Canada, USGS, LINZ, Copernicus and the others in the credits',
}
// When a phone is held upright, or the page is zoomed in.
export const SCREEN = {
  turnPhone: 'Turn your phone sideways',
  turnTablet: 'Turn your tablet sideways',
  locked: 'If the screen does not turn, its rotation is locked. You can unlock it in the quick settings or the Control Centre.',
  zoomed: 'The screen is zoomed in',
  zoomedHint: 'Pinch with two fingers to zoom out, or press the button.',
  zoomOut: 'Reset the zoom',
}

/* ---------- choosing a mountain ---------- */
export const GLOBE = {
  mouse: 'Choose a glowing place. Drag to turn the globe and see more places.',
  touch: 'Tap a glowing place. Drag to turn the globe and see more places.',
  pad: 'Choose a place with {ls} and press {a} to go there. Turn the globe with {rs}.',
  countries: { ch: 'Switzerland', at: 'Austria', fr: 'France', it: 'Italy', de: 'Germany', cl: 'Chile', ar: 'Argentina' },
  // Places that are close together share one of these names while you are far away. Each is one or two words, so that there is room for all of them.
  regions: {
    alps: 'Alps',
    andes: 'Andes',
    rockies: 'Rockies',
    sierra: 'California',
    scandinavia: 'Scandinavia',
    lapland: 'Lapland',
    carpathians: 'Carpathians',
    balkans: 'Balkans',
    caucasus: 'Caucasus',
    japan: 'Japan',
    korea: 'Korea',
    snowy: 'Australia',
    southern: 'New Zealand',
  },
  whole: 'Whole globe',
  all: 'All places', // the button that opens a list of them, under the names of the continents
  close: 'Close',
  continents: { atlantic: 'Atlantic', northAmerica: 'North America', southAmerica: 'South America', europe: 'Europe', africa: 'Africa', asia: 'Asia', oceania: 'Oceania' },
  failed: 'This mountain did not load. Please try again in a moment.',
  noGlobe: 'The globe did not load',
}
export const MOUNTAIN = {
  runs: '{km} km of runs',
  offPiste: '{km} km of off-piste', // on a mountain without lifts
  lift: '1 lift',
  lifts: '{n} lifts',
  helicopter: 'Helicopter',
  start: '1 starting point',
  starts: '{n} starting points',
  go: 'Ski from here',
  fly: 'Fly there',
  back: 'Back to the globe',
  last: 'Last time', // on the place where you started the last time
  goUp: 'Take a lift up from here', // on a place in the valley, where no run begins
  // How you get to a place.
  by: { lift: 'Lift', train: 'Train', 'train and lift': 'Train and lift' },
}

/* ---------- messages while you ski ---------- */
export const HINTS = {
  press: 'Press <b>E</b> to {what}', // {what} is one of the texts under ACTIONS
  start: 'Press <b>E</b> to start now', // during the countdown of a timed run
  startNow: 'Press <b>E</b> to start without waiting for more people',
  getUp: 'Press <b>space</b> to get up',
  skipLift: 'Press <b>E</b> to skip to the top',
  skipDown: 'Press <b>E</b> to skip to the bottom',
  skipFlight: 'Press <b>E</b> to skip the flight',
  skipFall: 'Press <b>X</b> to skip', // on the way down from a cliff

  // How to look around, after the tutorial.
  lookKeys: 'Look around with the <b>{how}</b>. Press <b>C</b> to change the view, <b>P</b> to take a photo and <b>Escape</b> to open the menu.',
  mouse: 'mouse',
  arrows: 'arrow keys',
  lookPad: 'Look around with {rs}. Press {look} to change the view and {photo} to take a photo.',
  lookTouch: 'Drag on the right side of the screen to look around. The map and the camera are in the menu.',

  // The queue of a lift.
  leaveQueue: 'Press <b>E</b> to leave the queue',
  backQueue: 'Press <b>E</b> to go back to the queue',
  joining: 'Going to the lift. Press <b>E</b> to cancel.',
  chairNext: 'Your chair is next',
  chairNow: 'Your chair is here',
  toLift: 'To the lift', // on a signpost
  wayDown: 'Way down', // on one that leads to nothing with a name
  blocked: 'You can’t get into the queue from here. Go to the front of the ropes.',
  waitHere: 'Wait here', // on a sign in front of the lift
  getOnHere: 'Get on here',

  // The runs at the top of a lift, as in "Left: 5 Lauberhorn".
  left: 'Left',
  ahead: 'Ahead',
  right: 'Right',

  // Falls and danger.
  cliffAhead: 'Cliff ahead',
  cliffRope: 'This area is closed. There is a cliff below.',
  cliffSign: 'Cliff', // on a sign
  cliff: 'You fell off a cliff',
  sea: 'You fell into {sea}',
  crevasse: 'You fell into a crevasse.',
  edge: 'You fell because your skis were sideways when you landed',
  ice: 'You slipped on ice',
  rock: 'You can’t ski on bare rock. Stop above it and press <b>X</b> to walk.',

  // Walking, for each thing that people ride.
  walk: {
    ski: 'There is rock here. Press <b>X</b> to take your skis off and walk.',
    board: 'There is rock here. Press <b>X</b> to take your board off and walk.',
    sledge: 'There is rock here. Press <b>X</b> to carry your sledge and walk.',
  },
  rideOn: {
    ski: 'Press <b>X</b> to put your skis on',
    board: 'Press <b>X</b> to put your board on',
    sledge: 'Press <b>X</b> to sit on your sledge',
  },
  stopToWalk: 'Stop first, and then press <b>X</b> to walk',
  noSnow: 'There is no snow here',
  // On a rope, down a wall that is too steep to walk.
  rope: {
    keys: 'Hold <b>S</b> to go down and <b>W</b> to climb back up. Press <b>Space</b> to kick off from the rock.',
    pad: 'Pull {lsDown} to go down and push {lsUp} to climb back up. Press {a} to kick off from the rock.',
    touch: 'Pull the stick down to go down. Press Kick off to jump away from the rock.',
  },
  orWalk: ', or <b>X</b> to walk', // after "Press E to go down on a rope"
  ropeEnds: 'That is all of the rope. You tie a new one here.',
  ropeDown: 'You came down {m} m on the rope',
  train: 'You were hit by a train',
  rails: 'You tripped on the railway',
  retryInstead: 'Go back to a marker',
  slopeInstead: 'Back to the slope',
  mapInstead: 'Choose on the map',

  // The marker that you drop to try a bit again.
  marked: 'Marker {n} dropped. Press <b>G</b> to choose a marker to go back to.',
  markOnSnow: 'You can drop a marker when you are standing on the snow',

  // The helicopter.
  noLanding: 'The helicopter can’t land here',
  offPiste: 'There are no lifts on this mountain. A helicopter takes you to the top. When you stop further down, you can call it again and fly it yourself.',

  // Skiing with others.
  full: 'The shared mountain is full, so you are skiing alone',
  notReached: 'Could not connect to other players, so you are skiing alone',
  idle: 'You did not move for a long time, so you are skiing alone now',
  onlyYou: 'Nobody else is here yet',
  oneOther: 'One other player is on this mountain',
  others: '{n} other players are on this mountain',
  shared: 'Other players can see your best times and jumps. You can turn this off in Settings, under Game.',

  // Loading, sound and controls.
  failed: 'That did not load',
  mapFailed: 'The map did not load',
  groundFailed: 'This part of the mountain did not load',
  loading: 'The mountain ahead is still loading',
  soundTouch: 'Touch the screen once to turn on the sound',
  soundClick: 'Click once or press any key to turn on the sound',
  padGone: 'The controller has disconnected',
  slow: 'The game is running slower on this device now, so the picture is less detailed',
  tooMuch: 'Your graphics settings are too high for this computer, so distant details are turned off',
  ultraTooMuch: 'Ultra is too high for this computer, so distant details are turned off',
  time: 'It is {time}', // after a break
}
// What a key does, after "Press E to", and the word on the button of a phone.
export const ACTIONS = {
  use: 'Use',
  lift: 'take the {lift}',
  liftButton: 'Get on',
  lifts: { chair: 'chairlift', drag: 'drag lift', gondola: 'gondola', cable: 'cable car', rail: 'train' },
  leaveLift: 'Leave',
  backToLift: 'Go back',
  talk: 'talk to {name}',
  talkButton: 'Talk',
  race: 'race or do tricks on the {run}',
  raceFrom: 'race or do tricks from {run}', // for a run with a name such as "Wengen to Lauterbrunnen"
  raceButton: 'Start run',
  again: 'start again',
  againButton: 'Again',
  helicopter: 'call the helicopter',
  helicopterButton: 'Helicopter',
  slope: 'go back to the nearest slope', // when you are stuck
  slopeButton: 'Back to the slope',
  abseil: 'go down on a rope',
  abseilButton: 'Rope down',
  // The button that ends a walk, for each thing that people ride.
  rideOn: { ski: 'Skis on', board: 'Board on', sledge: 'Sledge on' },
}
// The buttons at the edge of the map.
export const MAP = {
  back: 'Back to skiing',
  backFallen: 'Back',
  records: 'Records',
  mountain: 'Choose another mountain',
  coming: 'Unfolding the map…',
  north: 'Turn north to the top', // on the compass
  // The two places on the first mountain. Keep "The" in front of them.
  top: 'The top',
  lift: 'The lift',
}
export const CLASH = {
  over: 'You fell over {name}',
  into: 'You ran into {name}',
  hit: '{name} ran into you',
  ball: '{name} hit you with a snowball',
}
export const SNOWBALLS = {
  button: 'Snowball',
  throw: 'Throw',
  hits: ['Splat!', 'Got them!', 'Bullseye!', 'Smack!'], // one of these when you hit somebody
  falls: ['Right on the helmet!', 'Down they go!'], // or of these too, when they fall over
  person: 'Splat!',
  first: 'Your first hit',
  count: '{n} hits',
  down: 'Already down!',
  again: 'You just hit them!', // so soon after the last one that it does not count
  got: 'Got {name}!',
  stood: '{name} stayed on their feet',
}

/* ---------- the tutorial ---------- */
// The pages before the first run.
export const PRIMER = {
  pages: ['How to ski', 'Speed and jumps', 'Sharper turns', 'On the mountain'],
  page: 'Page {n} of {of}',
  skip: 'Skip',
  back: 'Back',
  next: 'Next',
  start: 'Start skiing',
  look: 'Look around',
  lift: 'Take a lift when you are near one',
  map: 'Open the map',
  ball: 'Pick up a snowball, then throw it',
  ballTouch: 'Pick one up, then tap again to throw it',
  photo: 'Take a photo',
  menu: 'Pause the game and change settings',
  menuTouch: 'Map, camera and settings',
  mouse: 'Mouse',
  arrows: 'Arrow keys',
  drag: 'Drag on the right',
}
// One lesson at a time, while you ski. `keys` is for a keyboard, `stick` for a game pad and `touch` for a phone. `pad` is for a game pad
// when it is different from `stick`. The picture beside the words shows which key it is.
export const LESSONS = {
  push: { keys: '<b>Hold</b> to push forward and go faster.', stick: 'Push <b>up</b> to go faster.', pad: 'Push {lsUp} to go faster.', touch: 'Push the stick the way you want to <b>go</b>.' },
  sprint: {
    keys: '<b>Hold</b> to speed up quickly when you are slow.',
    stick: 'Push the stick all the way <b>up</b> and hold it to speed up quickly.',
    pad: 'Push {lsUp} and press {l3} to speed up quickly.',
  },
  carve: {
    keys: 'Tap <b>left</b> and <b>right</b> to make smooth turns.',
    stick: 'Push <b>a little</b> to each side to make smooth turns.',
    pad: 'Push {lsSide} <b>a little</b> to make smooth turns.',
    touch: 'Push a little to <b>each side</b> to turn.',
  },
  turn: { keys: '<b>Hold</b> longer to turn right round.', stick: 'Push <b>further</b> to turn right round.', pad: 'Push {lsSide} <b>further</b> to turn right round.', touch: 'Push <b>all the way to the side</b> to turn hard.' },
  skid: { keys: '<b>Hold</b> longer to turn harder and skid.', stick: 'Push <b>further</b> to turn harder and skid.', pad: 'Push {lsSide} <b>further</b> to turn harder and skid.', touch: 'Push <b>all the way to the side</b> to turn hard.' },
  skidSledge: { keys: '<b>Hold</b> longer to turn harder.', stick: 'Push <b>further</b> to turn harder.', pad: 'Push {lsSide} <b>further</b> to turn harder.' },
  flick: { keys: 'Tap <b>twice</b> quickly to make a quick turn.', stick: 'Push <b>twice</b> quickly to make a quick turn.', pad: 'Press {b} to make a quick turn.' },
  sharp: {
    keys: 'Tap <b>three times</b> quickly to turn very sharply.',
    stick: 'Push <b>three times</b> quickly to turn very sharply.',
    touch: 'Push to one side <b>three times</b> quickly to turn very sharply.',
    pad: 'Press {b} <b>twice</b> quickly to turn very sharply.',
  },
  jump: { keys: 'Hold to crouch, then <b>let go</b> to jump.', pad: 'Hold {a} to crouch, then <b>let go</b> to jump.' },
  stop: { keys: 'Slow down and <b>turn</b> at the same time to stop.', pad: 'Pull {lsDown} and <b>turn</b> at the same time to stop.', touch: 'Pull <b>down</b> to stop.' },
  tight: { keys: 'Brake <b>for a moment</b> while you turn to turn tighter.', stick: 'Pull back <b>for a moment</b> while you turn to turn tighter.', pad: 'Pull {lsDown} <b>for a moment</b> while you turn to turn tighter.' },
  stopBoard: { keys: '<b>Hold</b> to slide sideways and stop.', pad: 'Hold {lsDown} to slide sideways and stop.' },
  stopSledge: { keys: '<b>Hold</b> to brake with your heels.', pad: 'Hold {lsDown} to brake with your heels.' },
}

/* ---------- tricks ---------- */
export const TRICKS = {
  // The words that the names of flips and spins are made of, such as "Double back flip" or "Left 360".
  times: { 1: '{trick}', 2: 'Double {trick}', 3: 'Triple {trick}', 4: 'Quad {trick}' },
  more: '{n} × {trick}', // for more flips than that
  words: { back: 'back flip', front: 'front flip', left: 'left {n}', right: 'right {n}', misty: 'misty {n}', rodeo: 'rodeo {n}', cork: 'cork {n}' },
  grab: '{name} grab',
  // What somebody slides along in a snow park.
  rails: {
    along: '{thing} slide',
    across: 'sideways {thing} slide',
    things: { box: 'box', floor: 'wide box', kink: 'bent box', rail: 'rail', down: 'bent rail', rainbow: 'rainbow box' },
  },

  // What is on the screen while you do them.
  clean: 'Clean landing',
  sketchy: 'Rough landing, half points',
  backwards: 'Backwards',
  best: 'Your best trick so far',
  nearlyBack: 'Almost a back flip',
  nearlyFront: 'Almost a front flip',
  lost: 'Points lost',
  crash: 'Crash',
  told: '{name}, {points} points', // read out by a screen reader
  toldLost: 'You fell and lost {points} points',
  toldFell: 'You fell',
  points: 'points',
  // How to do a flip, for players who have jumped high but never tried a trick.
  tryKeys: 'Press <b>Space</b> again in the air and hold <b>S</b> to do a back flip',
  tryPad: 'Pull {lsDown} in the air to do a back flip',
  tryTouch: 'Press <b>Trick</b> in the air and pull the stick <b>down</b> to do a back flip',
  // How to choose how far a jump goes, for players who have not found it yet.
  reachKeys: 'In the air, hold <b>W</b> to fly further, or <b>S</b> to land sooner',
  reachPad: 'In the air, hold {rt} to fly further, or {lt} to land sooner',
  reachStick: 'In the air, push the stick <b>up</b> to fly further, or <b>down</b> to land sooner',

  // The page with all of them in the menu.
  pages: {
    reach: { title: 'How far you jump', note: 'Press these after you leave the snow. They give no points, and they do not work during a trick.' },
    turns: { title: 'Flips and spins', note: 'Keep holding to keep turning, and let go before you land. Point your skis the way you are going, or you will fall.' },
    grabs: { title: 'Grabs', note: 'You can do a grab during a flip or a spin.' },
    shapes: { title: 'Poses', note: 'These are easiest on a big, straight jump.' },
    points: { title: 'Points', note: 'Each flip, spin, grab or pose in one jump multiplies your points, up to {most} times. If you fall, you get no points for that jump.' },
  },
  reach: {
    far: ['Fly further', 'Spread your skis and lean forward.'],
    near: ['Land sooner', 'Tuck in to come down faster.'],
  },
  turns: {
    'back-flip': ['Back flip', 'Turn over backwards.'],
    'front-flip': ['Front flip', 'Turn over forwards.'],
    'spin-left': ['Left 180, 360, 540, 720', 'Spin to the left. A higher jump gives you time for more turns.'],
    'spin-right': ['Right 180, 360, 540, 720', 'Spin to the right. A higher jump gives you time for more turns.'],
    switch: ['Turn to ski backwards', 'Do this twice quickly in the air to make a half turn. Do it again to face forwards.'],
    cork: ['Cork 720 or rodeo 540', 'A back flip and a spin at the same time.'],
    misty: ['Misty 540 or 720', 'A front flip and a spin at the same time.'],
  },
  // How to do them on a phone.
  stick: {
    forward: 'stick up',
    back: 'stick down',
    left: 'stick left',
    right: 'stick right',
    'forward and to the side': 'stick up and to the side',
    'back and to the side': 'stick down and to the side',
  },
  // Grabs and poses, first the name and then how it is done. They are in the order of tricks.js, so do not move them.
  ski: [
    ['Safety', 'Hold the ski under your boot with the hand on the same side.'],
    ['Nose', 'Hold the tip of the ski with one hand.'],
    ['Mute', 'Cross your skis and hold the opposite ski in front of the boot.'],
    ['Tail', 'Reach back and hold the tail of the ski with one hand.'],
    ['Japan', 'Pull one leg up, stretch the other, and reach behind your knee to hold the ski.'],
    ['Stalefish', 'Swing your legs to the side and reach behind you to hold the tail of the opposite ski.'],
    ['Truck driver', 'Hold both ski tips, one with each hand.'],
    ['Spread eagle', 'Stretch your arms and legs out to the sides.'],
    ['Daffy', 'Do the splits in the air, with one ski in front and one behind.'],
    ['Backscratcher', 'Bend your knees and point your ski tips down, so that the tails come up behind your back.'],
  ],
  board: [
    ['Indy', 'Hold the edge under your toes with your back hand.'],
    ['Nose grab', 'Pull up the front of the board with your front hand.'],
    ['Melon', 'Hold the edge under your heels with your front hand.'],
    ['Tail grab', 'Pull up the back of the board with your back hand.'],
    ['Method', 'Hold the edge under your heels with your front hand, arch your back and pull the board up behind you.'],
    ['Stalefish', 'Reach around your back leg and hold the edge under your heels.'],
    ['Rocket air', 'Pull up the front of the board with both hands and stretch your back leg.'],
    ['Shifty', 'Turn the board sideways and keep your chest facing the same way.'],
    ['Tail poke', 'Stretch your back leg to push the back of the board down.'],
    ['Nose poke', 'Stretch your front leg to push the front of the board down.'],
  ],
  sledge: [
    ['One hand', 'Hold on with one hand and wave with the other.'],
    ['Horn grab', 'Pull up the front of the sledge with one hand.'],
    ['Cross rail', 'Reach over your knees and hold the opposite side of the sledge.'],
    ['Tail grab', 'Reach back, hold the end of the sledge and lift your feet.'],
    ['Side saddle', 'Swing both legs over one side and hold on with both hands.'],
    ['Lookback', 'Turn to look behind you and hold on to the back.'],
    ['Rocking horse', 'Pull up the front with both hands and lean far back.'],
    ['Starfish', 'Let go and stretch your arms and legs out to the sides.'],
    ['Superman', 'Hold on with your hands and stretch your body out behind the sledge.'],
    ['Candle', 'Lie on your back and point your legs straight up.'],
  ],
}

/* ---------- timed runs and records ---------- */
// On the sign at the top of a snow park, for one of them and for more.
export const PARKS = {
  jumps: ['{n} jump', '{n} jumps'],
  jibs: ['{n} rail or box', '{n} rails and boxes'],
  pipes: ['Halfpipe', '{n} halfpipes'],
}
export const RACE = {
  best: 'Best {time}',
  noBest: 'No best time yet',
  go: 'Go!',
  // Why a run ended early.
  gate: 'You missed a gate',
  lost: 'You left the run',
  still: 'You stopped for too long',
  slow: 'You ran out of time',
  gone: 'The run was cancelled',
  // On the card after the finish.
  first: 'Your first time on this run',
  newBest: 'New best time, {time} faster',
  behind: '{time} slower than your best',
  // On the signs beside the run, in capital letters.
  sign: 'TIMED RUN',
  signLong: '{long}, {drop} m down',
  signBest: 'Your best {time}',
  finish: 'FINISH   {run}',
  trap: 'YOUR SPEED',
  trapUnit: 'km/h',
  trapBest: 'km/h     best today {speed}',
  trapAhead: 'SPEED TRAP',
  trapNote: 'ahead, steep slope',
  // At the sign, where you choose what to do on the run.
  about: '{long} long and {drop} m down.',
  aboutBest: 'Your best time is {time}.',
  aboutTricks: 'Your best trick run is {points} points.',
  timed: 'Timed run',
  tricks: 'Trick run',
  notNow: 'Not now',
  // While you ski.
  gates: 'Gate {n} of {all}',
  gatesTo: 'Gate {n} of {all}, beat {time}',
}
// The race from the top to the bottom, against everybody at once.
export const STAMPEDE = {
  name: '{place} Stampede',
  offer: 'join the {name}',
  button: 'Race',
  joins: 'join {who} in the {name}',
  several: '{n} people',
  // On the card at the start.
  about: '{long} long, {drop} m down, against {n} racers',
  choose: 'Choose a difficulty',
  level: 'Difficulty',
  levels: {
    blue: { name: 'Easy', about: 'The others take their time.' },
    red: { name: 'Medium', about: 'The others race to win.' },
    black: { name: 'Hard', about: 'The others hardly make a mistake.' },
  },
  best: 'Your best: {place}',
  waiting: { one: '{name} is waiting at the start.', more: '{n} people are waiting at the start.' },
  wait: 'Wait for others to join',
  join: 'Join them',
  notNow: 'Not now',
  // While you wait for others.
  starts: 'Starts in {time}',
  people: { one: 'Only you and {bots} racers so far', more: '{n} people and {bots} racers' },
  invited: '{name} is waiting for others at the start of the {race}',
  joined: '{name} joined the race',
  tooLate: 'That race has already started',
  // On the way down.
  missed: 'You missed a gate, so you are back on the course',
  lost: 'You left the course, so you are back on it',
  // After the finish.
  place: '{place} of {of}',
  won: 'You won!',
  better: 'Your best place so far',
  faster: 'Your fastest time so far',
  again: 'Race again',
  // On the arches and boards, in capital letters.
  start: 'START',
  half: 'HALFWAY',
  left: '{far} TO GO',
}
// The people in that race, by their names in rivals.js. They are the same on every mountain. `about` says who they are, and then comes what
// they shout when they pass you, when you pass them, and when they fall. None of it is on any screen now, because a race has nothing written over it.
export const RACERS = {
  max: { name: 'Max', about: 'He wears all black or all red, and he never brakes.', says: ['Move!', 'No way!', 'Who put snow here?'] },
  ingrid: { name: 'Ingrid', about: 'She has won more cups than she can carry.', says: ['On your left.', 'Not bad.', 'That never happens!'] },
  rocco: { name: 'Rocco', about: 'All orange, all noise, no plan.', says: ['Vroom!', 'Cheater!', 'I meant to do that!'] },
  yuki: { name: 'Yuki', about: 'She smiles the whole way down and still beats you.', says: ['Hello and goodbye!', 'Nice skiing!', 'Oops!'] },
  bruno: { name: 'Bruno', about: 'Big as a bear, and he steers like one.', says: ['Coming through!', 'Wait for me!', 'I am fine!'] },
  greta: { name: 'Greta', about: 'She makes perfect turns and tells you about yours.', says: ['Bend your knees!', 'Sloppy, but fast.', 'How embarrassing.'] },
  hans: { name: 'Hans', about: 'He is only here for lunch at the bottom.', says: ['Is this the way to lunch?', 'Save me a seat!', 'My sandwich!'] },
  zara: { name: 'Zara', about: 'She never says much. She is just gone.', says: ['Bye.', 'Hm.', 'Ow.'] },
  otto: { name: 'Otto', about: 'He tells jokes until you miss a gate.', says: ['Knock knock!', 'You missed my joke!', 'That was slapstick!'] },
  lena: { name: 'Lena', about: 'She skis as if somebody were filming.', says: ['Did you get that?', 'Show-off!', 'Cut that part!'] },
  dash: { name: 'Dash', about: 'He bet his lunch that a snowboard is faster.', says: ['Boards rule!', 'Double or nothing!', 'Bail!'] },
  nils: { name: 'Nils', about: 'He waxed his skis for nine hours.', says: ['It is the wax.', 'Which wax is that?', 'Not my skis!'] },
  coco: { name: 'Coco', about: 'All pink, and louder than the lift.', says: ['Wheee!', 'Heeey!', 'Again! Again!'] },
  viktor: { name: 'Viktor', about: 'He trains at five in the morning and tells everybody.', says: ['I got up at five.', 'I will train more.', 'Pain is good.'] },
  marta: { name: 'Marta', about: 'She teaches skiing, and you are her pupil now.', says: ['Follow me!', 'Well done!', 'Never do this.'] },
  piet: { name: 'Piet', about: 'He thought that sledges were allowed.', says: ['No brakes!', 'I need a bigger hill!', 'Left! I said left!'] },
  amara: { name: 'Amara', about: 'It is her first winter, and she is already fast.', says: ['I love snow!', 'Teach me that!', 'I hate snow!'] },
  finn: { name: 'Finn', about: 'He looks for jumps where there are none.', says: ['Did you see my jump?', 'Boring line!', 'Worth it!'] },
  sofia: { name: 'Sofia', about: 'She knows the shortest way round every bend.', says: ['Inside line!', 'Good line!', 'Wrong line!'] },
  gus: { name: 'Gus', about: 'He has skied since skis were planks.', says: ['Good morning!', 'Kids these days.', 'My back!'] },
  kai: { name: 'Kai', about: 'He is so relaxed that he may fall asleep.', says: ['Hey.', 'No rush.', 'Nap time.'] },
  elsa: { name: 'Elsa', about: 'She sings on every run, and badly.', says: ['La la la!', 'Sing with me!', 'Wrong note!'] },
  tomas: { name: 'Tomas', about: 'He counts every racer that he passes.', says: ['And one more!', 'Minus one.', 'Back to zero.'] },
  nadia: { name: 'Nadia', about: 'Second place is a bad word to her.', says: ['Too slow.', 'I will be back.', 'No! No! No!'] },
  bertie: { name: 'Bertie', about: 'He says sorry to everybody, trees included.', says: ['Sorry!', 'After you!', 'So sorry!'] },
  freya: { name: 'Freya', about: 'She races like a Viking with a boat to catch.', says: ['Raaah!', 'Come back here!', 'Still a Viking!'] },
  luca: { name: 'Luca', about: 'His hair matters more to him than his time.', says: ['Do I look fast?', 'Mind the hair!', 'My hair!'] },
  mimi: { name: 'Mimi', about: 'Small, quick, and never where you look.', says: ['Peekaboo!', 'Found me!', 'Boing!'] },
  stefan: { name: 'Stefan', about: 'He has worked out the whole race with a ruler.', says: ['As planned.', 'Not in my plan.', 'New plan.'] },
  priscilla: { name: 'Priscilla', about: 'She asked for a red carpet instead of snow.', says: ['Make way, darling.', 'How rude!', 'My outfit!'] },
  omar: { name: 'Omar', about: 'He is friends with everybody, even at full speed.', says: ['Great day, right?', 'Go, go, go!', 'High five from here!'] },
  heidi: { name: 'Heidi', about: 'She named all her cows after ski runs.', says: ['Moo-ve over!', 'My cows are faster!', 'Good, soft snow.'] },
  axel: { name: 'Axel', about: 'He broke both poles last week. In one race.', says: ['Eat my snow!', 'Lucky!', 'Those were new!'] },
  june: { name: 'June', about: 'She is always calm, and always just ahead.', says: ['Lovely.', 'Off you go.', 'Oh well.'] },
  bjorn: { name: 'Bjorn', about: 'He has never made a turn that he liked.', says: ['Straight on!', 'Wait, brakes?', 'Found a turn!'] },
  rosa: { name: 'Rosa', about: 'She waves at everybody, and it costs her a minute.', says: ['Hi! Hi! Hi!', 'Bye bye!', 'I was waving!'] },
  walter: { name: 'Walter', about: 'He wants a quiet sledge ride. He will not get it.', says: ['Oh dear, oh dear!', 'Slow down, please!', 'Finally, a rest.'] },
  suki: { name: 'Suki', about: 'She drinks four hot chocolates before each race.', says: ['Zoom zoom zoom!', 'More chocolate!', 'Spilled it!'] },
  leo: { name: 'Leo', about: 'He says that he won last year. He did not.', says: ['Just like last year!', 'I let you pass!', 'That does not count!'] },
}
// The goals of a timed run, with a star for each.
export const GOALS = {
  time: 'Finish in under {time}',
  clean: 'Finish without falling',
}
// A trick run: points for every trick from the top to the bottom.
export const TRICK_RUN = {
  how: 'Land tricks, then ski through a gate to keep the points',
  open: '{points} points to keep at the next gate',
  again: 'Same trick again, only {points} points',
  kept: '{points} points kept',
  lost: 'You fell and lost {points} points',
  // On the card after the finish.
  points: '{points} points',
  first: 'Your first trick run here',
  newBest: 'New best, {points} points more',
  behind: '{points} points less than your best',
  same: 'The same as your best',
  none: 'No points this time. Land a trick, then ski through a gate.',
}
export const RECORDS = {
  title: 'Records',
  back: 'Back to skiing',
  close: 'Close',
  everywhere: 'Whole mountain',
  runs: 'Timed runs',
  tricks: 'Trick runs',
  traps: 'Speed traps',
  jump: 'Longest jump',
  speed: 'Top speed',
  trick: 'Best trick',
  trap: '{name} speed trap',
  points: '{n} points',
  today: 'Today',
  ever: 'All time',
  columns: ['Rank', 'Name', 'Record', 'Details'],
  noneEver: 'There are no records here yet.',
  noneToday: 'There are no records here yet today.',
  shared: 'These are the records of all online players. A new day starts at midnight in Switzerland.',
  loading: 'Loading the records…',
  own: 'These are your own records. Choose Ski together to compare them with other players.',
  remove: 'Delete my records',
  removeSure: 'Press again to delete them',
  removed: 'Deleted everywhere',
  removedHere: 'Deleted on this computer',
  // Messages at the top of the screen.
  bestYet: 'Your best so far',
  yourBest: 'Your best is {speed}',
  longest: 'Your longest jump so far',
  fastest: 'Your top speed so far',
  before: 'Your record was {value}',
  bestEver: '{name} set a new all-time record',
  bestToday: '{name} set today’s best',
  onBoard: 'You are on the leaderboard',
  rankEver: '{what}, {rank}',
  rankToday: '{what}, {rank} today',
}

/* ---------- the map that fills in as you ski ---------- */
// The rocket skis that are hidden on every mountain. Nobody reads any of this before they have found a pair, so nothing here says where they are.
export const ROCKETS = {
  take: 'put on the rocket skis',
  takeButton: 'Put on',
  over: 'You found them',
  name: 'Rocket skis',
  under: 'They work anywhere on {mountain}, even straight uphill',
  how: 'Hold <b>Z</b> to blast off. It works uphill too.',
  on: 'Put your rocket skis on', // in the menu
  off: 'Take your rocket skis off',
  slow: 'Stop on the snow first to change your skis',
}
// Whoever stands beside the painted board of a village, see hosts.js. They know roughly where something is, and not what it is.
export const HOSTS = {
  hello: 'Welcome to {town}! Have a look at our board. We painted it ourselves.',
  rumours: {
    History: 'Something happened {far} {way} of here, long ago. You can still find a trace of it.',
    Legend: 'My grandmother told me an old legend. It is about a place {far} {way} of here.',
    Mystery: 'Nobody has ever explained what is {far} {way} of here. Will you go and look?',
    Wartime: 'There is something from the war {far} {way} of here. We do not forget it.',
    Nature: 'Nature did something very strange {far} {way} of here. You should see it.',
    Sport: 'Skiers still talk about what somebody dared to do {far} {way} of here.',
    'Film and books': 'There is a famous story about a place {far} {way} of here.',
  },
  rumour: 'People say that there is something to be found {far} {way} of here.',
  none: 'You have found everything that is hidden on this mountain. I never thought that anybody would!',
  end: 'If you go down the valley as far as you can, you come to a finish. Hardly anybody has crossed it.',
  metres: 'about {n} m',
  kilometres: 'about {n} km',
  ways: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'],
  splat: ['We do that better in this village!', 'Good throw! Now help me shovel.', 'Is that how you say hello?', 'Brr! That went down my neck.'],
}
// The smallest ski area of a mountain, see tiny.js.
export const TINY = {
  found: ['Far away from everybody', 'The smallest ski area', 'One hut, one rope and {n} m of snow'],
  done: 'You have been there',
  open: 'Somebody is said to have a ski lift of their own, far from all the others.',
  rumour: 'Somebody has built a ski lift of their own, {far} {way} of here. Hardly anybody knows.',
  keeper: 'Sam',
  says: [
    'Welcome! This must be the smallest ski area of them all. We have one hut, one rope and one run.',
    'The rope is frozen today, so you have to walk up. It is only {n} metres.',
    'We met on another mountain? No, that was my cousin. All of us are called Sam.',
    'You are the first guest this week. You are also the biggest crowd that we have ever had.',
  ],
  splat: 'No snowballs in the ski area, please!',
}
// The discoveries, see finds.js: the line above the name when one is made, what the key E does beside it, and the page with its story.
export const DISCOVERY = {
  made: 'Discovery {n} of {of}',
  some: '{n} of {of} discoveries', // at the top of the map
  read: 'read its story',
  label: 'Read',
  count: 'Discovery {n} of {of} here',
  painted: 'Painted near {place}',
  on: 'Ski on',
  back: 'Back', // when the story has been opened from the menu

  // A village that somebody skis into: above its name, and below it. The last one is for a mountain where the map only names this one.
  town: ['You have come to', 'Village {n} of {of} on this mountain', 'It lies here in real life too'],
  camp: ['You have come to', 'Camp {n} of {of} on this mountain', 'It stands here in real life too'],
  board: 'A painted board here tells its story', // when it has one, after the line below its name
  // Somebody has skied as far as the map goes.
  end: ['You have reached', 'The end of the map', 'This is as far as {name} goes'],
  endDone: 'You have been there',
  endOpen: 'Not reached yet. Follow a valley as far as it goes.',
  towns: 'Villages',
  camps: 'Camps',
  visited: 'Skied into',
  noTown: 'None yet. Go on down a valley, and see what you come to.',

  // The page in the menu.
  how: 'Every mountain has true stories, legends and mysteries hidden on it. Look for something that does not belong there, on a patch of groomed snow.',
  here: 'Found on this mountain',
  all: 'Found on all mountains',
  unknown: '?',
  near: '{sort}, somewhere near {place}',
}
export const EXPLORE = {
  // Before the game starts.
  explored: '{percent}% explored',
  // The whole game, with all of its mountains.
  game: '{percent}% of the game explored',
  been: '{been} of {of} mountains visited',
  beenDone: '{been} of {of} mountains visited, {done} completed',
  goOnFrom: 'You continue from {place}',
  goOn: 'Continue exploring',
  blank: 'Blank map',
  blankNote: 'You start at the top. The map fills in as you ski.',
  start: 'Start exploring',

  // The first message on a blank map.
  welcome: 'Your map is blank and fills in as you ski.',
  notKept: 'This browser can’t save your map, so it will be gone when you leave.',
  kinds: { cable: 'the cable car', gondola: 'the gondola', chair: 'the chairlift', drag: 'the drag lift' },
  lift: 'the {name} lift', // for a lift whose name does not say that it is one
  startWith: 'Start with {lift}', // on the map

  // When you have found something: first the line above the name, then the one below it.
  place: ['You found a new place', 'You can start here from now on'],
  topOf: 'The top of {lift}.',
  summit: ['You reached a new summit', 'Added to your map'],
  spot: ['You found a hidden spot', '{n} of {of} hidden spots found'],
  landmark: 'You found hidden spot {n} of {of}', // above the name, where a line about a landmark stands below it
  foot: ['You found a new lift', 'Ride it to the top to unlock a new starting point'],
  ride: ['You rode a new lift', 'Added to your map'],
  run: ['Run completed', '{far}, added to your map'],
  wayDown: ['Way down completed', '{far}, added to your map'],
  part: 'Your map',
  all: 'Map completed',
  allNote: 'You found every run, every lift and every hidden spot',
  allNoteWild: 'You found every way down and every hidden spot',

  // The train, when you do not know the next station yet.
  up: 'Unknown station, up the line',
  down: 'Unknown station, down the line',

  // The line at the top of the map.
  lifts: '{have} of {of} lifts',
  runs: '{have} of {of} runs',
  waysDown: '{have} of {of} ways down',
  spots: '{have} of {of} hidden spots',
  unlock: 'To start anywhere, turn on “Unlock the whole map” in Settings, under Game',

  // The page in the menu.
  whole: 'Whole game',
  wholeHow: 'Every mountain counts the same. To complete one, ski its runs, ride its lifts and find its starting points and hidden spots.',
  others: 'Other mountains',
  count: '{have} of {of}',
  finished: '{have} of {of} completed, {km} of {allKm}',
  percent: '{n}%',
  barRuns: 'Runs',
  barWaysDown: 'Ways down',
  barLifts: 'Lifts',
  barPlaces: 'Starting points',
  barSummits: 'Summits',
  barSpots: 'Hidden spots',
  barLand: 'Area explored',
  listPlaces: 'Places you have found',
  listRuns: 'Completed runs',
  noRuns: 'Ski a run from top to bottom to complete it.',
  listSpots: 'Hidden spots',
  noSpots: 'Look for a painting on an easel. A pencil cross on your map means that you have been near a hidden spot.',
  erase: 'Delete my map and start again',
  eraseSure: 'Press again to delete it',
}

/* ---------- the accomplishments of the black runs ---------- */
export const BLACK = {
  // When you have skied one: the line above its name and the one below, and what is said after the last one of a mountain.
  skied: { over: 'Black run completed', under: '{n} of {of} black runs here', all: 'Every black run', allNote: 'Now try them all without falling' },
  clean: { over: 'Black run without falling', under: '{n} of {of} here without falling', all: 'Black run master', allNote: 'You skied every black run without falling' },
  // The page in the menu.
  how: 'Ski a black run from top to bottom to complete it. For a star, do it without falling. If you fall, start again from the top.',
  barSkied: 'Completed',
  barClean: 'Without falling',
  list: 'Runs',
  markSkied: 'Completed',
  markClean: 'Without falling',
  numbered: 'Run {n}', // for a run without a name
  hidden: '{n} more to find',
  others: 'Other mountains',
  other: '{skied} of {of} completed, {clean} without falling',
}

/* ---------- the camera and the sketchbook ---------- */
export const PHOTO = {
  title: 'Camera',
  zoomOut: 'Zoom out',
  zoomIn: 'Zoom in',
  take: 'Take a photo',
  close: 'Put the camera away',
  alt: 'The photo you just took',
  keys: '<b>Space</b> takes the photo, <b>+</b> and <b>−</b> zoom, and <b>P</b> puts the camera away',
  pad: '{a} takes the photo, {rt} and {lt} zoom, and {b} puts the camera away',
  touch: 'Drag to look around. Use two fingers to zoom.',
  filled: 'Added to your sketchbook, {n} of {of}',
  more: '{photo}, and {n} more',
  stamp: 'New stamp in your sketchbook: {name}',
  kept: 'Saved in your sketchbook',
  full: 'There is no space left for this photo in your sketchbook',
  failed: 'The photo could not be taken. Please try again.',
  inPictures: 'Saved in your pictures',
  inDownloads: 'Saved in your downloads',
  shared: 'Shared',
  // What the camera sees, under the picture.
  things: {
    skier: 'A skier',
    helicopter: 'The helicopter',
    chair: 'A chairlift',
    drag: 'A drag lift',
    cabin: 'A gondola',
    cable: 'A cable car',
    train: 'A train',
    sun: 'The sun',
    moon: 'The moon',
    range: 'The mountains',
    deer: 'A deer',
    stag: 'A stag',
    ibex: 'An ibex',
    chamois: 'A chamois',
    sign: 'The signpost',
    hut: 'The hut',
    houses: 'The houses',
  },
  many: '{n} {things}', // such as "3 deer"
  plural: { skier: 'skiers', deer: 'deer', ibex: 'ibex', chamois: 'chamois' },
}
export const SKETCHBOOK = {
  title: 'Sketchbook of {mountain}',
  before: 'Previous page',
  after: 'Next page',
  close: 'Close the sketchbook',
  empty: 'Empty page',
  filled: '{n} of {of} photos taken',
  how: 'Press {key} to open the camera. It tells you when one of these is in the picture.',
  howTouch: 'Open the camera from the menu. It tells you when one of these is in the picture.',
  together: 'Only when you ski together',
  stamps: 'Stamps',
  others: 'Your other photos',
  othersNote: 'All your other photos go here. The book keeps the 24 newest.',
  taken: '{place}, {time}. Taken on {date}.',
  notHere: 'You have taken this photo, but it is not saved on this device.',
  hint: 'Open the camera and look for this. It tells you when it is in the picture.', // for a photo that has no hint of its own
  back: 'Back',
  share: 'Share',
  save: 'Save to this device',
  failed: 'That did not work',
  use: 'Use it for “{photo}”',
  delete: 'Delete photo',
  deleteSure: 'Press again to delete it',
  alt: 'A photo of {what}',
  offMap: 'Off the map',
  // The stamps that you can earn, first the name and then what it is for.
  five: ['Good start', 'Take 5 photos from the sketchbook'],
  ten: ['Long lens', 'Take 10 photos from the sketchbook. Your camera can then zoom further.'],
  all: ['Full sketchbook', 'Take every photo in the sketchbook'],
  carryOne: ['Delivery', 'Deliver something for someone'],
  carry: ['Delivery', 'Do all {n} deliveries'],
  hat: ['Woolly hat', 'Get a hat for doing this job: {job}'],
  heart: ['Local hero', 'Do all {n} jobs on this mountain'],
}

/* ---------- your character ---------- */
export const CHARACTER = {
  title: 'Your character',
  kinds: ['Skier', 'Snowboarder', 'Sledger'],
  done: 'Done',
  which: 'What you ride',
  wear: 'What you wear',
  look: 'Outfit',
  looks: 'Outfits',
  looksNote: 'Choose one to start with',
  lookN: 'Outfit {n}',
  random: 'Random outfit',
  skin: 'Skin colour',
  skinN: 'Skin colour {n}',
  skis: 'Type of skis',
  gear: ['Skis', 'Board', 'Sledge'],
  parts: { coat: 'Jacket', trousers: 'Trousers', helmet: 'Helmet', goggles: 'Goggles', bag: 'Backpack', boots: 'Boots', gloves: 'Gloves' },
  bagOff: 'Take off the backpack',
  bagOn: 'Wear a backpack',
  right: 'Right foot in front',
  left: 'Left foot in front',
  helmet: 'Wear the helmet',
  hat: 'Wear the woolly hat',
  width: 'Width',
  radius: 'Turn radius',
  ice: 'Grip on ice',
  float: 'Float in deep snow',
  outOf: '{n} out of 10',
  colours: {
    ember: 'Bright orange',
    teal: 'Teal',
    sun: 'Yellow',
    pink: 'Pink',
    blue: 'Blue',
    violet: 'Violet',
    cream: 'Cream',
    green: 'Green',
    indigo: 'Indigo',
    navy: 'Navy',
    plum: 'Plum',
    crimson: 'Crimson',
    midnight: 'Midnight blue',
    ivory: 'Ivory',
    butter: 'Light yellow',
    mint: 'Mint',
    orange: 'Orange',
    lagoon: 'Turquoise',
    denim: 'Denim blue',
    ochre: 'Ochre',
    ink: 'Dark purple',
    black: 'Black',
    slate: 'Slate grey',
    silver: 'Silver',
    forest: 'Dark green',
    brown: 'Brown',
    lime: 'Lime',
    rose: 'Light pink',
    ice: 'Light blue',
    wine: 'Dark red',
    sand: 'Sand',
    white: 'White',
  },
}
// The skis, first the name and then what they are good at.
export const SKIS = {
  all: ['All-mountain', 'Good at everything, on the runs and off them.'],
  slalom: ['Slalom', 'For short, quick turns on the runs. Good grip on ice.'],
  racing: ['Racing', 'The fastest skis, for long turns. The best grip on ice.'],
  freeride: ['Freeride', 'Best off the runs, but still good on them.'],
  powder: ['Powder', 'Float best in deep snow. Slow to turn on the runs, and slippery on ice.'],
}

/* ---------- the people on the mountains ---------- */
// `at` is where they are. They say one of the `hello` texts when you talk to them, `evening` when the sun goes down, and `splat` when you
// hit them with a snowball.
export const PEOPLE = {
  // Lauterbrunnen
  lotti: { name: 'Lotti', at: 'Kleine Scheidegg', hello: ['Be careful, the step is icy.', 'Lunch is at twelve. Today we have soup.'], evening: 'Look at the Eiger. It glows orange like this every evening.', splat: 'Good throw! Now I need to warm up.' },
  ueli: { name: 'Ueli', at: 'Wengernalp', hello: ['If you stay quiet, you can hear ice falling on the Jungfrau.', 'The train is always on time here.'], splat: 'Hey, that was cold!' },
  vreni: { name: 'Vreni', at: 'Wengen', hello: ['Remember to bend your knees.', 'I teach the children without poles. It helps them to find their balance.'], splat: 'Nice throw! Now show me how well you ski.' },
  beat: { name: 'Beat', at: 'the Lauberhorn', hello: ['The wind is coming from the west. The weather may change.', 'Down there is the start of the famous Lauberhorn race.'], splat: 'Hey, watch where you throw that!' },
  sepp: { name: 'Sepp', at: 'Männlichen', hello: ['Always close the safety bar on the chairlift.', 'You can see three valleys from here.'], splat: 'Great, now I have even more snow to shovel.' },
  nora: { name: 'Nora', at: 'Birg', hello: ['I am painting the view. Snow is harder to paint than you think.', 'Look at the shadows on the snow. They are blue in the morning.'], splat: 'Please be careful, my painting is still wet!' },
  kathi: { name: 'Käthi', at: 'the Schilthorn', hello: ['You can see about 200 mountain tops from here.', 'The start of this run is very steep. Take your time.'], splat: 'That was a good shot!' },

  // St. Anton
  resi: { name: 'Resi', at: 'the Galzig', hello: ['We have dumplings until three. After that there is soup.', 'You can ski down in every direction from here.'], evening: 'Everyone has gone down and it is quiet. This is my favourite time of day.', splat: 'Brr! I am going back to the stove.' },
  toni: { name: 'Toni', at: 'the Valluga', hello: ['On a clear day you can see five countries from here.', 'Please stay on the marked runs. We have not checked the rest of the mountain today.'], splat: 'Hey! I am on duty here.' },
  burgi: { name: 'Burgi', at: 'Nasserein', hello: ['People have learned to ski on this slope for a hundred years.', 'Look where you want to go, not at your feet.'], splat: 'Good throw! Now practise your turns.' },
  alois: { name: 'Alois', at: 'the Rendl', hello: ['Most people ski on the other side of the valley, so it is quieter here.', 'You can see the whole Arlberg from up here.'], splat: 'Now I have to shovel that too.' },
  magda: { name: 'Magda', at: 'St. Christoph', hello: ['There has been a shelter for travellers here for 600 years.', 'Crossing this pass used to be dangerous. Would you like some tea?'], splat: 'That was not very polite!' },
  jakob: { name: 'Jakob', at: 'Zürs', hello: ['There are no trees up here, so I hardly need any green paint.', 'Snow is very hard to paint. I am still learning.'], splat: 'You nearly hit my painting!' },

  // Whistler
  joyce: { name: 'Joyce', at: 'the Roundhouse', hello: ['We have split pea soup every day.', 'People always ask me which mountain is better. I like them both.'], evening: 'The lifts have stopped and there is no queue for soup. Sit down for a minute.', splat: 'This coat needed a wash anyway.' },
  gord: { name: 'Gord', at: 'Whistler Peak', hello: ['It often rains in the village when it is snowing up here.', 'The bowls are not groomed. If you are not sure about one, choose an easier run.'], splat: 'Sorry, was I in your way?' },
  priya: { name: 'Priya', at: 'the Upper Village', hello: ['Point your ski tips together to slow down. Keep your skis side by side to go faster.', 'Everyone falls when they learn. Just get up and try again.'], splat: 'Good throw! Now show me your snowplough.' },
  luc: { name: 'Luc', at: '7th Heaven', hello: ['I came here from Québec for one winter. That was 19 years ago.', 'This side faces south, so it gets the most sun.'], splat: 'We make bigger snowballs in Québec.' },
  doug: { name: 'Doug', at: 'Creekside', hello: ['The first lifts in Whistler were built here in Creekside.', 'It is 1,500 metres down from the peak to here. I walked it once.'], splat: 'That was my last dry hat!' },
  louise: { name: 'Louise', at: 'Symphony', hello: ['Most people ski straight through this bowl, so I can paint in peace.', 'I have used up all my blue paint on the shadows.'], splat: 'Careful, the paint is still wet!' },

  // Courchevel, Méribel and Val Thorens
  odile: { name: 'Odile', at: 'the Saulire', hello: ['Today we have onion soup.', 'You can see Courchevel from one window and Méribel from the other.'], evening: 'Look, the snow turns pink at this time of day.', splat: 'That was cold! I am going back to the stove.' },
  etienne: { name: 'Étienne', at: 'the Cime Caron', hello: ['My dog can find people under two metres of snow.', 'It is always windy up here. Close your jacket.'], splat: 'Watch out, or my dog will come after you!' },
  fernand: { name: 'Fernand', at: 'Val Thorens', hello: ['I clear the snow in the village. It takes me all day.', 'This is the highest ski village in Europe.'], splat: 'I just cleared the snow here!' },
  margaux: { name: 'Margaux', at: 'Courchevel', hello: ['I have forty children in my class today.', 'The first thing I teach the children is how to stop.'], splat: 'The six-year-olds in my class throw better than that.' },
  colette: { name: 'Colette', at: 'Saint-Martin', hello: ['I make cheese. This one has been in my cellar for two years.', 'My cows come up here in June, when the snow has gone.'], splat: 'Hey, don’t hit the cheese!' },
  basile: { name: 'Basile', at: 'Mont Vallon', hello: ['I like to paint mountains, because they stay still. Clouds are harder.', 'I mix my paint with melted snow.'], splat: 'Please throw those the other way.' },

  // Davos
  ursina: { name: 'Ursina', at: 'the Parsennhütte', hello: ['I baked a nut cake this morning.', 'There is room by the stove if you want to warm up.'], evening: 'Everyone has gone down now. The mountains turn pink at this time of day.', splat: 'That will melt all over my floor.' },
  reto: { name: 'Reto', at: 'the Weissfluh', hello: ['I measure how deep the snow is every morning.', 'I study snowflakes. I have looked at 4,000, and no two were the same.'], splat: 'That is good, wet snow. Nice throw!' },
  menga: { name: 'Menga', at: 'Davos Platz', hello: ['I look after the ice rink in Davos. The ice is best after a cold night.', 'Many people come to Davos to skate, not only to ski.'], splat: 'In ice hockey you would get a penalty for that.' },
  balz: { name: 'Balz', at: 'the Schatzalp', hello: ['I am the gardener here. There are 5,000 kinds of plants under this snow.', 'Come back in June, when the garden is in flower.'], splat: 'Careful, there are plants under there!' },
  flurina: { name: 'Flurina', at: 'the Madrisa', hello: ['I groom the runs all night, so that they are smooth in the morning.', 'I see the sun rise from my machine every day.'], splat: 'My snow groomer throws further than that.' },
  lieni: { name: 'Lieni', at: 'the Rinerhorn', hello: ['I am practising the alphorn. My neighbours asked me to do it up here.', 'I can play four notes so far.'], splat: 'You nearly hit my alphorn!' },

  // Fresh Paint Mountain
  ida: { name: 'Ida', at: 'the top', hello: ['It is always cold up here. I hope you have warm gloves.', 'Watercolour is a good first run. It is the easiest one.'], evening: 'Look at the mountains in the evening sun. It is a good time for a photo.', splat: 'Brr! Now I need some hot soup.' },
  karl: { name: 'Karl', at: 'the foot of the lift', hello: ['A chair leaves every few seconds, all day long.', 'I look after the bottom of the lift. I have never been to the top.'], splat: 'Hey! I am trying to work here.' },

  // Mayrhofen
  zenzi: { name: 'Zenzi', at: 'the Penken', hello: ['This is grey cheese. It comes from this valley, and you should try it.', 'We have bread and cheese for lunch.'], evening: 'This is the best time of day to enjoy the view.', splat: 'That was cold! I have enough snow already.' },
  wastl: { name: 'Wastl', at: 'the Horberg', hello: ['I groom the runs all night. By noon they are bumpy again.', 'The Plumb Line is so steep that my machine needs a rope there. Be careful.'], splat: 'I will flatten that one tonight.' },
  rosina: { name: 'Rosina', at: 'the Horbergjoch', hello: ['Most people come up here for the view. I come to look for stones.', 'You can find red garnets in the rock here.'], splat: 'Only snow? I was hoping for a garnet.' },
  nandl: { name: 'Nandl', at: 'Lanersbach', hello: ['I deliver the post here. I know every house in the valley.', 'I carry the letters uphill and come back down with an empty bag.'], splat: 'Careful, the letters will get wet!' },
  hias: { name: 'Hias', at: 'the station', hello: ['The railway here is narrow, so the trains are small.', 'This is the last station. From here you take a lift.'], splat: 'I just swept this platform!' },
  luis: { name: 'Luis', at: 'the Ahorn', hello: ['I keep an eagle. He is out flying at the moment.', 'My eagle can see a mouse from two kilometres away.'], splat: 'My eagle would have caught that.' },

  // Somebody who has lost their way and follows you down.
  tim: { name: 'Tim', call: 'Wait for me!', steep: 'That is too steep for me. I will go another way.', splat: 'Hey, what was that for?', fallen: 'Are you all right? I was following you!' },
}
export const TALK = {
  // What you can answer.
  yes: { carry: 'Yes, I’ll take it', find: 'Yes, I’ll look for it', guide: 'Yes, I’ll help him', tell: 'Yes, I’ll tell him' },
  no: 'Not today',
  goodbye: 'Goodbye',
  welcome: 'You’re welcome',
  thanks: 'Thank you',
  onMyWay: 'OK, I’ll do it',
  giveUp: 'I can’t do it today',
  anything: 'Can I help with anything?',
  follow: 'Yes, follow me',
  morning: 'Wait until sunrise',
  evening: 'Wait until the evening sun',

  // What happens then.
  noWaiting: 'You can’t skip time here when you ski together.',
  waited: 'It is {time}. You had a warm drink with {name}.',
  hat: 'You got a woolly hat! To take it off, open Character in the menu',
  quick: '{job}: done in {time}. That was quick!',
  takeTo: '{found} Take it to {name}.',
  slow: '{name} is slow. Look back sometimes to check that he is still there.',
  note: 'You find a note on the bench: “{text}”',
  near: 'It must be somewhere near here',
  lookFor: 'Look for {what}', // on the map and in the picture
  crash: '{name}: Are you all right?', // when you fall over them

  // The page in the menu.
  none: 'There are no jobs on this mountain',
  noneNote: 'You can find people with jobs on the other mountains.',
  now: 'Current job',
  stop: 'Give up this job',
  later: 'More jobs',
  people: 'People with jobs',
  peopleNote: 'Stop next to them to talk. Each one stands by a pole with an orange flag.',
  done: 'Completed jobs',
  doneNote: 'You can do these again.',
  roles: { carry: 'Delivery for {name}', find: 'Lost item for {name}', guide: 'Guide for {name}', tell: 'Message for {name}' },
  times: '{role}, {n} times',
}

/* ---------- their jobs ---------- */
// `ask` is how they ask you, and `on` is the reminder of what to do. At the end you hear `thanks`, or `late` if you were slow, or `fell` if
// you fell on the way. `lost` is for when it did not work out. `found` is for when you have found something, and `met` is what Tim says when
// you find him. `to` is the name of the place that you have to go to.
export const JOBS = {
  wengen: {
    bread: {
      name: 'Bread for Wengernalp',
      ask: 'Ueli has run out of bread. Could you take him this loaf while it is still warm? He is down at Wengernalp.',
      on: 'Take the bread to Ueli. He is by the railway at Wengernalp. The blue run goes there.',
      thanks: 'It is still warm! That was quick, thank you.',
      late: 'It is cold now, but it will still taste good. Thank you.',
      fell: 'It is a bit squashed, but it will still taste good. Thank you.',
    },
    radio: {
      name: 'The last chair',
      ask: 'Beat is still at the top of the Lauberhorn, and his radio is flat. The last chair leaves at 16:30. Could you go up and tell him?',
      on: 'Tell Beat that the last chair leaves at 16:30. He is at the top of the Lauberhorn.',
      thanks: 'Is it that late already? Thank you for telling me. Here, take this hat. It gets cold up here.',
      lost: 'You were too late. The chairlift has closed, and Beat is on his way down.',
    },
    glove: {
      name: 'A lost glove',
      ask: 'One of the children has lost a glove. It must be near the practice slope. Could you look for it?',
      on: 'Look for a small red glove near the practice slope.',
      what: 'the glove',
      found: 'You found the glove.',
      thanks: 'Thank you! She will be so happy to have it back.',
    },
    lostski: {
      name: 'A lost ski',
      ask: 'Someone has lost a ski on the Engi run. They are waiting at Lotti’s hut. Could you look for it?',
      on: 'Look for the ski beside run 44, the Engi. Then take it to Lotti at Kleine Scheidegg.',
      what: 'the ski',
      found: 'You found the ski.',
      thanks: 'Thank you! The owner is inside having soup. I will tell them right away.',
    },
    map: {
      name: 'Help Tim find the way',
      ask: 'A young man called Tim is lost. He is standing beside run 2 with his map. Could you show him the way down?',
      on: 'Find Tim beside run 2, not far down. Then lead him to the bottom of the run.',
      to: 'Bottom of run 2',
      met: 'Hello! I am lost. Can I follow you down?',
      thanks: 'Thank you! I would not have found the way without you.',
      lost: 'Tim lost sight of you and followed some other people.',
    },
    wet: {
      name: 'A painting for Nora’s sister',
      ask: 'This painting is for my sister. Could you leave it on the bench at the bottom of the Riggli chair? Be careful, the paint is still wet.',
      on: 'Take the painting to the bench at the bottom of the Riggli chair. Run 11 goes there.',
      to: 'The bench',
      thanks: 'Thank you for bringing the painting. It looks perfect!',
      late: 'Thank you for bringing the painting. The paint is dry now.',
      fell: 'Thank you for bringing the painting. It is a little smudged, but I still like it.',
    },
    postcards: {
      name: 'Postcards for Mürren',
      ask: 'Visitors write a lot of postcards up here. Could you take them down to Mürren and leave them on the bench?',
      on: 'Take the postcards to the bench in Mürren, near the cable car. Start with the black run from the top.',
      to: 'The bench',
      thanks: 'Thank you for the postcards! They will go out with today’s post.',
      late: 'Thank you for the postcards. They will go out tomorrow.',
      fell: 'Thank you for the postcards. They are a little wet, but you can still read them.',
    },
  },
  stanton: {
    dumplings: {
      name: 'Dumplings for St. Christoph',
      ask: 'Magda has a lot of guests today, and I have made too many dumplings. Could you take her some before they get cold?',
      on: 'Take the dumplings to Magda in St. Christoph. Run 64 goes there from the Galzig.',
      thanks: 'They are still hot! Thank you, my guests will be happy.',
      late: 'They are cold now, but I can heat them up. Thank you.',
      fell: 'They are a bit squashed, but I can put them in the soup. Thank you.',
    },
    lastcabin: {
      name: 'The last cabin',
      ask: 'Toni is still up on the Valluga, and his radio is flat. The last cable car leaves at 16:30. Could you go up and tell him?',
      on: 'Tell Toni that the last cable car leaves at 16:30. He is at the top of the first Valluga cable car.',
      thanks: 'Is it that late already? Thank you for telling me. Here, take this hat. You look cold.',
      lost: 'You were too late. The cable car has closed, and Toni is on his way down.',
    },
    mitten: {
      name: 'A lost mitten',
      ask: 'One of the children has lost a mitten. It must be near the practice slope at Nasserein. Could you look for it?',
      on: 'Look for a small mitten near the practice slope at Nasserein.',
      what: 'the mitten',
      found: 'You found the mitten.',
      thanks: 'Thank you! His hand was getting very cold.',
    },
    oneski: {
      name: 'A lost ski',
      ask: 'Someone has lost a ski in the Steißbachtal and had to walk to Resi’s hut. Could you look for it?',
      on: 'Look for the ski beside run 55, high up in the Steißbachtal. Then take it to Resi on the Galzig.',
      what: 'the ski',
      found: 'You found the ski.',
      thanks: 'Thank you! The owner is inside. I will tell them right away.',
    },
    rendlmap: {
      name: 'Help Tim find the way',
      ask: 'A young man called Tim went down run 11, but he is on the wrong side of the valley. Could you show him the way down?',
      on: 'Find Tim beside run 11, not far down. Then lead him to the bottom of the run.',
      to: 'Bottom of run 11',
      met: 'I was looking for the Valluga. Is it on the other side? Can I follow you down?',
      thanks: 'Thank you! Now I know where I am.',
      lost: 'Tim lost sight of you and followed some other people.',
    },
    colours: {
      name: 'Paint for Jakob',
      ask: 'Jakob left his paints here, and he is in Zürs now. It is a long way, over two passes. Could you take them to him?',
      on: 'Take the paints to Jakob in Zürs. Go to Rauz, take the Flexenbahn, and ski down from the Ochsenboden.',
      thanks: 'You came all the way from St. Christoph? Thank you! Now I can finish my painting.',
      late: 'Thank you! I have been drawing in pencil all day. Now I can add some colour.',
      fell: 'Thank you! Some of the colours have mixed, but I can still use them.',
    },
  },
  whistler: {
    bananabread: {
      name: 'Banana bread for Luc',
      ask: 'Luc has been working since six and never stops for lunch. Could you take him this banana bread? He is on the other mountain.',
      on: 'Take the banana bread to Luc at the top of 7th Heaven. Take the gondola across, ski down Expressway, and ride the chair up.',
      thanks: 'Banana bread, and it is still warm! Thank you, I was hungry.',
      late: 'It is cold now, but I am very hungry. Thank you!',
      fell: 'It is a bit flat, but it still tastes good. Thank you!',
    },
    forgotten: {
      name: 'A message for Gord',
      ask: 'Gord left his radio here again. The lifts close at 16:30. Could you go up to the peak and tell him?',
      on: 'Tell Gord that the lifts close at 16:30. He is at the top of the Peak Express.',
      thanks: 'They close at 16:30? Then I must hurry. Thank you! Here, take this hat to keep you warm.',
      lost: 'You were too late. The lifts have closed, and Gord is on his way down.',
    },
    moose: {
      name: 'The moose mitten',
      ask: 'One of the children has lost a mitten with a moose on it. It must be near the practice slope. Could you look for it?',
      on: 'Look for a small mitten with a moose on it. It is near the practice slope in the Upper Village.',
      what: 'the mitten',
      found: 'You found the mitten.',
      thanks: 'Thank you! It is her favourite pair.',
    },
    hopping: {
      name: 'A lost ski',
      ask: 'Someone has lost a ski on Peak to Creek and had to go down to Doug on one leg. Could you look for it?',
      on: 'Look for the ski beside Peak to Creek, high up. Then take it to Doug in Creekside.',
      what: 'the ski',
      found: 'You found the ski.',
      thanks: 'Thank you! The owner came five kilometres on one ski. They will be very happy.',
    },
    othermountain: {
      name: 'Help Tim find the way',
      ask: 'Tim is meeting his friends on Whistler, but this is Blackcomb. He is waiting beside Cloud Nine. Could you show him the way down?',
      on: 'Find Tim beside Cloud Nine, about a third of the way down. Then lead him to the bottom of the run.',
      to: 'Bottom of Cloud Nine',
      met: 'Is this not Whistler? Then I am on the wrong mountain. Can I follow you down?',
      thanks: 'Thank you! Now I can go and meet my friends.',
      lost: 'Tim lost sight of you and followed a ski class.',
    },
    wall: {
      name: 'A picture for the ski school',
      ask: 'This picture is for the wall of the ski school. Could you take it to Priya, down in the Upper Village?',
      on: 'Take the picture to Priya in the Upper Village. Take Burnt Stew Trail, the Harmony chair and the gondola across, and ski down.',
      thanks: 'It is beautiful! Thank you, we will hang it up today.',
      late: 'It is beautiful! Thank you for bringing it all this way.',
      fell: 'It is a little smudged, but it is still beautiful. Thank you!',
    },
  },
  valleys: {
    oldcheese: {
      name: 'Cheese for Basile',
      ask: 'Basile is painting on Mont Vallon and only has apples to eat. Could you take him this cheese?',
      on: 'Take the cheese to Basile at the top of Mont Vallon. The gondola starts at the far end of the valley, behind Mottaret.',
      thanks: 'This is Colette’s best cheese! Thank you, that was quick.',
      late: 'Cheese! Thank you, I was getting very hungry.',
      fell: 'It is a bit squashed, but it still tastes good. Thank you!',
    },
    dogradio: {
      name: 'A message for Étienne',
      ask: 'Étienne’s dog has buried his radio in the snow again. The last cable car leaves at 16:30. Could you go up the Cime Caron and tell him?',
      on: 'Tell Étienne that the last cable car leaves at 16:30. He is at the top of the Cime Caron.',
      thanks: 'It leaves at 16:30? Thank you for telling me! Here, take this hat. It is cold up here.',
      lost: 'You were too late. The cable car has closed, and Étienne is on his way down with his dog.',
    },
    thrown: {
      name: 'A lost mitten',
      ask: 'One of the children threw a snowball, and his mitten flew off with it. It must be near the children’s slope. Could you look for it?',
      on: 'Look for a small mitten near the children’s slope in Courchevel, the Jardin d’Enfants.',
      what: 'the mitten',
      found: 'You found the mitten.',
      thanks: 'Thank you! I will tie it to his jacket this time.',
    },
    soloski: {
      name: 'A lost ski',
      ask: 'Someone has lost a ski on the red run called Cime. The owner is with Fernand in Val Thorens. Could you look for it?',
      on: 'Look for the ski beside the run called Cime, high up. Then take it to Fernand in Val Thorens.',
      what: 'the ski',
      found: 'You found the ski.',
      thanks: 'Thank you! The owner has been helping me clear the snow. Now they can go skiing again.',
    },
    glasses: {
      name: 'Help Tim find the way',
      ask: 'Tim left his glasses here, and now he can’t see where he is going. He is beside the blue run Biche. Could you show him the way down?',
      on: 'Find Tim beside Biche, on the Méribel side. Then lead him to the bottom of the run.',
      to: 'Bottom of Biche',
      met: 'Hello, is someone there? I can’t see much without my glasses. Can I follow you down?',
      thanks: 'Thank you! I could not have done that without you.',
      lost: 'Tim lost sight of you and followed some other people.',
    },
    fortyhats: {
      name: 'A painting for Margaux',
      ask: 'I have painted Margaux’s ski class, all forty of them in red hats. Could you take the painting to her in Courchevel?',
      on: 'Take the painting to Margaux, beside the children’s slope in Courchevel. Ski to Mottaret, and go over the Saulire.',
      thanks: 'That is my whole class! Thank you, the children will love it.',
      late: 'That is my whole class! The children have gone home, so I will show them tomorrow. Thank you.',
      fell: 'That is my whole class! One hat is a little smudged, but the children will love it.',
    },
  },
  davos: {
    nutcake: {
      name: 'Nut cake for Wolfgang station',
      ask: 'The signalman at Wolfgang station has been working since six and is hungry. Could you leave this nut cake on the bench there for him?',
      on: 'Take the nut cake to the bench by Wolfgang station. Take run 42 to the Gruobenalp, and run 16 down from there.',
      to: 'The bench at Wolfgang',
      thanks: 'Thank you for the cake! I was very hungry.',
      late: 'Thank you for the cake! It was worth the wait.',
      fell: 'Thank you for the cake! It is mostly crumbs now, but it tastes good.',
    },
    count: {
      name: 'A message for Reto',
      ask: 'Reto is studying snowflakes on the Weissfluh with his radio off. The last cable car leaves at 16:30. Could you go up and tell him?',
      on: 'Tell Reto that the last cable car leaves at 16:30. He is on the Weissfluh. Take the cable car, and then the next one to the summit.',
      thanks: 'Is it that late already? Thank you for telling me! Here, take this hat to keep you warm.',
      lost: 'You were too late. The cable car has closed, and Reto is on his way down.',
    },
    cabglove: {
      name: 'A lost glove',
      ask: 'I lost a glove last night when I was grooming run 4. It fell out of the window of my machine. Could you look for it?',
      on: 'Look for a red glove beside run 4. The Schaffürggli chair goes up to it.',
      what: 'the glove',
      found: 'You found the glove.',
      thanks: 'Thank you! Now both my hands will be warm tonight.',
    },
    applause: {
      name: 'A lost ski',
      ask: 'A man took off a ski to listen to my music, and it slid away down run 8. He is with Menga in Davos Platz now. Could you look for it?',
      on: 'Look for the ski beside run 8. Then take it to Menga in Davos Platz. You can take the train there from Glaris.',
      what: 'the ski',
      found: 'You found the ski.',
      thanks: 'Thank you! He has been skating while he waited. I will tell him.',
    },
    fifth: {
      name: 'Help Tim find the way',
      ask: 'A young man called Tim is standing beside run 4 with a very big map. I think he is lost. Could you show him the way down?',
      on: 'Find Tim beside run 4, a little below the Schaffürggli. Then lead him to the bottom of the run.',
      to: 'Bottom of run 4',
      met: 'There are five mountains on this map, and I don’t know which one I am on. Can I follow you down?',
      thanks: 'Thank you! Following you was much easier than reading the map.',
      lost: 'Tim lost sight of you and followed some other people.',
    },
    flower: {
      name: 'A flower for Menga',
      ask: 'This plant has flowered months too early. Menga works on the ice all day, so I think she would like it. Could you take it to her?',
      on: 'Take the flower to Menga in Davos Platz, by the Bolgen lift. Take the railway down from the Schatzalp, then follow the street.',
      thanks: 'A real flower in winter? How lovely! Please thank Balz for me.',
      late: 'A flower! It has closed for the night, but it will open again tomorrow. Thank you.',
      fell: 'A flower! It has lost a leaf, but it is still lovely. Thank you.',
    },
  },
  home: {
    post: {
      name: 'Letters for Karl',
      ask: 'These letters need to go down to the valley. Could you take them to Karl at the bottom of the lift?',
      on: 'Take the letters to Karl at the bottom of the lift.',
      thanks: 'Thank you! That was quick.',
      late: 'Thank you! I was waiting for these.',
      fell: 'Thank you! They are a little wet, but I can still read them.',
    },
    home: {
      name: 'Help Tim find the way',
      ask: 'A young man called Tim is lost. I think he is standing beside Watercolour with his map. Could you show him the way down?',
      on: 'Find Tim beside Watercolour, not far down. Then lead him to the bottom of the lift.',
      to: 'Bottom of the lift',
      met: 'Hello! I can’t find the lift. Can I follow you down?',
      thanks: 'Thank you! I would not have found the way without you. I have two hats, so please take one.',
      lost: 'Tim lost sight of you and followed some other people.',
    },
    mitten: {
      name: 'A lost mitten',
      ask: 'A child has lost a mitten beside Watercolour. Could you look for it?',
      on: 'Look for a small red mitten beside Watercolour.',
      what: 'the mitten',
      found: 'You found the mitten.',
      thanks: 'Thank you! The child is still here, so I can give it back right away.',
    },
  },
  mayrhofen: {
    cheese: {
      name: 'Supper for Wastl',
      ask: 'Wastl drives his snow groomer all night and forgets to eat. Could you take him this bread and cheese? He is down at the Horberg.',
      on: 'Take the bread and cheese to Wastl at the Horberg. Run 53 goes along the ridge, and run 31 goes down to him.',
      thanks: 'Bread and grey cheese! Thank you, that was quick.',
      late: 'Bread and grey cheese! Thank you, I was getting hungry.',
      fell: 'There is some snow on it, but it still tastes good. Thank you!',
    },
    signal: {
      name: 'A message for Hias',
      ask: 'My eagle likes to sit on the railway signal, and then the trains have to stop. Could you tell Hias before the lifts close?',
      on: 'Tell Hias about the eagle. He is at the station in Mayrhofen. You can take the cable car down, or ski down run 5.',
      thanks: 'So that is why the signal has been red since lunch! Thank you. Here, take this hat.',
      lost: 'You were too late. The lifts have closed, and Hias has found the eagle himself.',
    },
    postbag: {
      name: 'Letters for Lanersbach',
      ask: 'This bag of letters is for Nandl in Lanersbach. By road it would get there tomorrow. Could you take it over the mountain today?',
      on: 'Take the letters to Nandl in Lanersbach. Go up the Penken, take the 150er Tux, and ski on past the Eggalm.',
      thanks: 'You brought these over the mountain? That was very quick, thank you!',
      late: 'That is still faster than by road. Thank you!',
      fell: 'A few letters are wet, but they will dry. Thank you!',
    },
    plumbline: {
      name: 'Help Tim find the way',
      ask: 'Tim wanted to ski the Plumb Line, but it was too steep for him. He is beside run 33 now. Could you show him the way down?',
      on: 'Find Tim near the top of run 33, below the Knorren chair. Then lead him to the bottom of the run.',
      to: 'Bottom of run 33',
      met: 'The Plumb Line is much too steep for me! Can I follow you down this run?',
      thanks: 'Thank you! I think I will have a rest in the café now.',
      lost: 'Tim lost sight of you and followed some other people.',
    },
    leftglove: {
      name: 'A lost glove',
      ask: 'I have lost a glove on my round today. It must be beside run 77b. Could you look for it?',
      on: 'Look for a red glove beside run 77b, above the village.',
      what: 'the glove',
      found: 'You found the glove.',
      thanks: 'Thank you! My hand was getting very cold.',
    },
    garnet: {
      name: 'A garnet for the chapel',
      ask: 'The chapel on the Penken is built in the shape of a garnet. I want to give it a real one. Could you leave this on the bench beside it?',
      on: 'Take the garnet to the bench below the chapel, on the ridge of the Penken. Run 53 goes past it.',
      to: 'The bench',
      thanks: 'Thank you for the garnet! It will look beautiful in the chapel.',
      late: 'Thank you for the garnet. I am glad that it got here safely.',
      fell: 'Thank you for the garnet. It is not damaged, and I hope that you are not hurt.',
    },
  },
}

/* ---------- the photos for the sketchbook ---------- */
// First the title, then the hint if there is one. A photo that is the same on every mountain is under `everywhere`, and a mountain can have
// its own text for it.
export const PHOTOS = {
  everywhere: {
    ibex: ['An ibex'],
    'ibex-dawn': ['An ibex in the early morning'],
    chamois: ['Two chamois in one picture'],
    deer: ['A deer'],
    'deer-3': ['Three deer in one picture', 'They live in small groups, so look around when you find one.'],
    'deer-dawn': ['A deer in the early morning', 'Take the photo before 9:15.'],
    stag: ['A stag with antlers', 'There is one in every group of deer.'],
    lastchair: ['The last lifts of the day', 'Take a photo of a moving chairlift after 16:15. The lifts close at 16:30.'],
    cable: ['A moving cable car'],
    close: ['A skier passing close to you', 'They need to be less than 9 metres away and going fast.'],
    six: ['Six people in one picture', 'Try the queue of a busy lift.'],
    lights: ['The village at night', 'The lights come on after sunset.'],
    moon: ['The moon', 'Look up on a clear night.'],
    friend: ['A friend in the air', 'Take a photo of another player during a jump.'],
  },
  wengen: {
    eiger: ['The Eiger'],
    'eiger-evening': ['The Eiger in the evening sun', 'Take the photo between 16:00 and sunset.'],
    'eiger-sun': ['The sun next to the Eiger', 'Go to Männlichen between 8:30 and 10:30.'],
    three: ['The Eiger, Mönch and Jungfrau together'],
    silver: ['The Silberhorn from Wengernalp', 'It is the white pyramid next to the Jungfrau. Look up from Wengernalp.'],
    wetterhorn: ['The Wetterhorn', 'It is to the left of the Eiger, on the far side of Grindelwald. Zoom in.'],
    schilthorn: ['The Schilthorn from across the valley', 'Take the photo from the Wengen side.'],
    tschuggen: ['The Tschuggen from Männlichen'],
    row: ['Three peaks from the Schilthorn', 'Get the Eiger, Mönch and Jungfrau in one picture.'],
    ibex: ['An ibex', 'They live on the steep slopes beside runs 5, 15 and 25, and below the Riggli. Zoom in, because they run away if you get close.'],
    'ibex-dawn': ['An ibex in the early morning', 'Look on the steep slopes beside runs 5, 15 and 25 before 9:15.'],
    chamois: ['Two chamois in one picture', 'They live beside runs 12, 24, 36 and 44. Zoom in, because they run away if you get close.'],
    train: ['The train at Kleine Scheidegg'],
    lotti: ['Lotti at her hut', 'She is at Kleine Scheidegg, next to a pole with an orange flag.'],
    lights: ['Wengen at night', 'The lights come on after sunset.'],
  },
  stanton: {
    valluga: ['The Valluga', 'It is the highest mountain here, with a cable car station on top.'],
    'valluga-evening': ['The Valluga in the evening sun'],
    patteriol: ['The Patteriol from the Galzig', 'It is the steep, pointed peak in the south, at the end of the next valley. Zoom in.'],
    riffler: ['The Hoher Riffler', 'Look down the valley from St. Anton. It is the highest peak there. Zoom in.'],
    rogg: ['The Roggspitze', 'It is behind the Valluga. Look from the top of the Valluga or from the Trittkopf.'],
    weiss: ['The Weißschrofenspitze from the Kapall'],
    pair: ['The Valluga and the Schindlerspitze'],
    ibex: ['An ibex', 'They live on the steep slopes beside runs 14, 85, 134 and 145. Zoom in, because they run away if you get close.'],
    'ibex-dawn': ['An ibex in the early morning', 'Look on the steep slopes beside runs 14, 85, 134 and 145 before 9:15.'],
    chamois: ['Two chamois in one picture', 'They live beside runs 1, 43, 105 and 144. Zoom in, because they run away if you get close.'],
    cable: ['A moving cable car', 'Two cable cars go up to the Valluga, one after the other.'],
    train: ['The train at St. Anton'],
    resi: ['Resi at her hut', 'She is on the Galzig, next to a pole with an orange flag.'],
    lights: ['St. Anton at night', 'The lights come on after sunset.'],
  },
  whistler: {
    blackcomb: ['Blackcomb Peak', 'You can see it well from the Roundhouse and from Symphony.'],
    'blackcomb-evening': ['Blackcomb Peak in the evening sun'],
    whistler: ['Whistler Mountain from the Rendezvous', 'Look back across the valley, along the cable of the Summit Link.'],
    spearhead: ['The Spearhead from the Roundhouse', 'It is to the left of Blackcomb Peak and a little further away. Zoom in.'],
    horstman: ['Horstman Peak from Symphony'],
    wedge: ['Wedge Mountain', 'It is the highest peak in the north-east. Zoom in.'],
    pair: ['Blackcomb Peak and the Spearhead'],
    deer: ['A deer', 'They live beside Franz’s, Northern Lights, Gear Jammer and Rock N’Roll. Zoom in, because they run away if you get close.'],
    'deer-dawn': ['A deer in the early morning', 'Look beside Franz’s, Northern Lights, Gear Jammer or Rock N’Roll before 9:15.'],
    cabin: ['A moving gondola', 'The Summit Link goes from one mountain to the other, high above the valley.'],
    two: ['A chair with two people on it'],
    joyce: ['Joyce at her hut', 'She is at the Roundhouse, next to a pole with an orange flag.'],
    luc: ['Luc with his shovel', 'He is at the top of 7th Heaven.'],
  },
  valleys: {
    peclet: ['The Aiguille de Péclet', 'It is the highest mountain here, behind Val Thorens.'],
    'peclet-evening': ['Aiguille de Péclet in the evening sun'],
    fruit: ['The Aiguille du Fruit from the Saulire', 'It is the long grey ridge in the south, between Mottaret and Courchevel.'],
    saulire: ['The Saulire from Courchevel'],
    burgin: ['The Dent de Burgin', 'It is the sharp peak next to the Saulire. The best view is from Méribel.'],
    caron: ['The Cime Caron from Les Menuires'],
    masse: ['The Masse from across the valley'],
    vallon: ['Mont Vallon from Mottaret', 'It is at the end of the valley. Zoom in.'],
    pair: ['The Saulire and the Dent de Burgin'],
    ibex: ['An ibex', 'They live on the steep slopes beside Campagnol, Creux Noirs, Lac Blanc and the Col de l’Audzin. Zoom in, because they run away if you get close.'],
    'ibex-dawn': ['An ibex in the early morning', 'Look on the steep slopes beside Campagnol, Creux Noirs, Lac Blanc and the Col de l’Audzin before 9:15.'],
    chamois: ['Two chamois in one picture', 'They live beside Petit Mélèze, Bartavelle, Pic Bleu and the Bouquetin on the Masse. Zoom in, because they run away if you get close.'],
    cable: ['A moving cable car', 'The two big ones go up the Saulire from Courchevel and up the Cime Caron from Val Thorens.'],
    odile: ['Odile at her hut', 'She is on the Saulire, next to a pole with an orange flag.'],
    lights: ['Courchevel at night', 'The lights come on after sunset.'],
  },
  davos: {
    weissfluh: ['The Weissfluh', 'It is the highest mountain of the Parsenn, with a cable car station on top.'],
    schiahorn: ['The Schiahorn from the Strelapass', 'It is the steep mountain in the north.'],
    'schiahorn-evening': ['The Schiahorn in the evening sun'],
    pair: ['The Jakobshorn and the Brämabüel', 'They are next to each other, so look from across the valley.'],
    casanna: ['The Casanna from the Parsennhütte'],
    pischahorn: ['The Pischahorn from the Gotschnagrat', 'It is the highest peak in the south-east, behind Laret. Zoom in.'],
    schwarzhorn: ['The Flüela Schwarzhorn', 'It is the highest peak of all, in the south-east. Look from the Parsenn or the Strelapass, and zoom in.'],
    madrisahorn: ['The Madrisahorn', 'It is in the north, behind the runs of the Madrisa. You can see it well from the Gotschnagrat.'],
    ibex: ['An ibex', 'They live beside run 3 in the Hauptertäli, above the Strelapass, below the Brämabüel, and beside run 1 on the Madrisa. Zoom in.'],
    'ibex-dawn': ['An ibex in the early morning', 'Look in the same places as for the other ibex photo, before 9:15. The first lifts open at 8:00.'],
    chamois: ['Two chamois in one picture', 'They live beside run 43 on the Gotschna, run 22, run 8 on the Rinerhorn and run 9 on the Madrisa. Zoom in.'],
    cable: ['A moving cable car', 'They go over the Gotschnaboden, up to the Weissfluh and up the Jakobshorn.'],
    train: ['The train at Klosters'],
    ursina: ['Ursina at her hut', 'She is at the Parsennhütte, next to a pole with an orange flag.'],
    lights: ['Davos at night', 'The lights come on after sunset.'],
  },
  home: {
    range: ['The mountains down the valley'],
    'range-dawn': ['The mountains in the early morning'],
    'range-evening': ['The mountains in the evening sun'],
    'range-stars': ['The mountains at night'],
    deer: ['A deer', 'They live in the forest beside the runs. Zoom in, because they run away if you get close.'],
    'deer-3': ['Three deer in one picture', 'They live in groups of three, in the forest beside the runs.'],
    lastchair: ['The last lifts of the day', 'Take a photo of the moving chairlift after 20:30. It closes at 21:00.'],
    'chair-full': ['A chair with two people on it'],
    sign: ['The signpost at the top'],
    hut: ['The hut at the top'],
    ida: ['Ida at her hut', 'She stands next to the hut at the top.'],
    karl: ['Karl at the lift', 'He stands at the bottom of the lift.'],
    shelf: ['Palette Knife from below', 'Stand on the slope below the cliff and look up at the ledge.'],
    lights: ['The houses at night', 'The lights come on after sunset.'],
  },
  mayrhofen: {
    ahornspitze: ['The Ahornspitze', 'It is the big mountain in the east, behind the runs of the Ahorn.'],
    'ahornspitze-evening': ['The Ahornspitze in the evening sun'],
    rastkogel: ['The Rastkogel from the Eggalm', 'It is the highest mountain in the north-east, on the other side of the next valley.'],
    wanglspitze: ['The Wanglspitze from the valley', 'Look up to the north-east from the last bends above Lanersbach. Zoom in.'],
    spitzegg: ['The Spitzegg across the valley', 'It is in the south, where there are no lifts. You can see it well from the runs on the Rastkogel.'],
    filzenkogel: ['The Filzenkogel from the Penken', 'It is right above the lifts of the Ahorn. Zoom in.'],
    'other-side': ['Two mountains from the Ahorn', 'Get the Rastkogel and the Wanglspitze in one picture. They are far away in the north-west. Zoom in.'],
    ibex: ['An ibex', 'They live on the steep slopes beside runs 61, 64 and 67a. Zoom in, because they run away if you get close.'],
    'ibex-dawn': ['An ibex in the early morning', 'Look on the steep slopes beside runs 61, 64 and 67a before 9:15.'],
    chamois: ['Two chamois in one picture', 'They live beside runs 13, 66 and 77a. Zoom in, because they run away if you get close.'],
    stag: ['A stag with antlers', 'Look in the forest beside run 5 on the Ahorn and run 29 above the Horberg.'],
    cable: ['A moving cable car', 'One goes up the Ahorn, and one goes from the Penken to the Wanglspitze.'],
    train: ['The train at Mayrhofen', 'The station is at the lower end of the village. Follow the signs from the Ahornbahn.'],
    zenzi: ['Zenzi at her hut', 'She is on the Penken, next to a pole with an orange flag.'],
    lights: ['Mayrhofen at night', 'The lights come on after sunset.'],
  },
  donard: {
    donard: ['Slieve Donard', 'You can see it from any of the other summits. Zoom in.'],
    'donard-dawn': ['Slieve Donard in the early morning'],
    'donard-evening': ['Slieve Donard in the evening sun'],
    commedagh: ['Slieve Commedagh from Slieve Donard', 'It is the next summit along the ridge, in the north-west.'],
    bearnagh: ['Slieve Bearnagh', 'It is in the west, above Hare’s Gap. It has big rocks on top.'],
    binnian: ['Slieve Binnian', 'It is the long mountain in the south-west. Zoom in.'],
    lamagan: ['Slievelamagan across the valley', 'Look over the Annalong Valley from Slieve Donard or Chimney Rock.'],
    'sea-dawn': ['The sunrise', 'The sun comes up over the Irish Sea.'],
    both: ['Donard and Commedagh in one picture', 'Take the photo from Slievelamagan, or from the valley below them.'],
    heli: ['The helicopter', 'Take the photo quickly after it has dropped you off.'],
    'heli-donard': ['The helicopter in the evening sun'],
    deer: ['A deer', 'They live lower down, beside the Glen River and the Bloody Bridge River. Zoom in, because they run away if you get close.'],
    lights: ['Newcastle at night', 'The lights come on after sunset.'],
  },
  everest: {
    everest: ['Mount Everest', 'It is the highest mountain in the world. You can see it from Lhotse, Changtse and Kala Patthar.'],
    'everest-dawn': ['Mount Everest in the early morning'],
    'everest-evening': ['Mount Everest in the evening sun', 'Take the photo from Kala Patthar.'],
    'everest-kala': ['Mount Everest from Kala Patthar', 'Fly to Kala Patthar and look east.'],
    lhotse: ['Lhotse', 'It is south of the South Col, and the fourth highest mountain in the world.'],
    nuptse: ['Nuptse', 'It stands on the south side of the Western Cwm.'],
    changtse: ['Changtse', 'It is in the north, behind the North Col.'],
    pumori: ['Pumori', 'It is in the west, above Everest Base Camp.'],
    'pumori-evening': ['Pumori in the evening sun'],
    both: ['Everest and Lhotse in one picture', 'Try it from Kala Patthar, or from the Western Cwm.'],
    dawn: ['The sunrise', 'Fly up to a summit before the sun comes up.'],
    heli: ['The helicopter', 'Take the photo quickly after it has dropped you off.'],
    'heli-evening': ['The helicopter in the evening sun'],
    lights: ['Gorak Shep at night', 'It is the small village below Kala Patthar. The lights come on after sunset.'],
  },
  k2: {
    k2: ['K2', 'It is the second highest mountain in the world. You can see it from Broad Peak and from the glacier.'],
    'k2-dawn': ['K2 in the early morning'],
    'k2-evening': ['K2 in the evening sun'],
    'k2-broad': ['K2 from Broad Peak', 'Fly to the summit of Broad Peak and look north-west.'],
    broad: ['Broad Peak', 'It is on the other side of the Godwin-Austen Glacier from K2.'],
    'broad-evening': ['Broad Peak in the evening sun'],
    'broad-north': ['Broad Peak North', 'It is the lower summit at the north end of Broad Peak.'],
    angelus: ['The Angelus', 'It is the sharp mountain in the south-west of K2.'],
    both: ['K2 and the Angelus in one picture', 'Try it from the glacier near K2 Base Camp, or from Broad Peak.'],
    dawn: ['The sunrise', 'Fly up to a summit before the sun comes up.'],
    heli: ['The helicopter', 'Take the photo quickly after it has dropped you off.'],
    'heli-evening': ['The helicopter in the evening sun'],
    ibex: ['An ibex', 'They live low down, beside the glacier. Zoom in, because they run away if you get close.'],
    'ibex-dawn': ['An ibex in the early morning', 'Look beside the glacier before 9:15.'],
  },
}

/* ---------- the hidden spots ---------- */
// The names of the places that you can find when you explore. The words in front of them are used by the game.
export const SPOTS = {
  home: {
    hut: 'Behind the hut',
    shelf: 'The end of the ledge',
    knoll: 'The small hill',
    wood: 'The forest',
    'last-house': 'The last house',
  },
  wengen: {
    lookout: 'Piz Gloria',
    lodge: 'The lodge at Birg',
    schilthoren: 'Chlys Schilthoren',
    seewlifura: 'Seewlifura',
    chrinna: 'Chrinna',
    allmihubel: 'Allmihubel',
    church: 'The church of Mürren',
    chapel: 'The Marienkapelle',
    mittelberg: 'Mittelberg',
    'wyssi-flue': 'Wyssi Flue',
    lauberhorn: 'The summit of the Lauberhorn',
    brandegg: 'The hill above Brandegg',
    fallbodenhubel: 'Fallbodenhubel',
    crown: 'The crown on the Männlichen',
    lunn: 'Sir Arnold Lunn’s stone',
  },
  stanton: {
    schindlergrat: 'The old top station of the Schindlergrat',
    kapallkopf: 'Kapallkopf',
    galzig: 'The summit of the Galzig',
    ulmer: 'The edge above the Steißbachtal',
    church: 'The church of St. Anton',
    'st-christoph': 'The old pass',
    maiensee: 'Maiensee',
    stuben: 'The last house before the pass',
    flexen: 'Flexenpass',
    zurs: 'The church of Zürs',
    seekopf: 'Seekopf',
    madloch: 'Madlochjoch',
    schneider: 'Hannes Schneider in bronze',
  },
  whistler: {
    summit: 'The summit of Whistler Mountain',
    little: 'Little Whistler',
    saddle: 'The edge above Glacier Bowl',
    piccolo: 'Piccolo Summit',
    flute: 'Flute Summit',
    horstman: 'Horstman Peak',
    glacier: 'The lake at the foot of the glacier',
    lakeside: 'The lake below Lakeside Bowl',
    pond: 'The pond on Blackcomb',
    'frozen-lake': 'The frozen lake below the Roundhouse',
    wood: 'The forest above the villages',
    knoll: 'The hill above the Upper Village',
    between: 'The hill between the two villages',
    inukshuk: 'The stone figure on the peak',
  },
  valleys: {
    'saint-martin': 'The church of Saint-Martin',
    cherferie: 'Pas de Cherferie',
    'roc-de-fer': 'Roc de Fer',
    tougnete: 'Col de Tougnète',
    'village-chapel': 'The chapel of Méribel Village',
    loze: 'Col de la Loze',
    assumption: 'The chapel of Courchevel',
    'bel-air': 'Mont Bel-Air',
    chanrossa: 'Col de Chanrossa',
    'pas-du-lac': 'Pas du Lac',
    chambre: 'Col de la Chambre',
    snows: 'Our Lady of the Snows in Val Thorens',
    rosael: 'Brèche de Rosaël',
    flame: 'The Olympic flame',
    jumps: 'The ski jumps of Le Praz',
  },
  mayrhofen: {
    chapel: 'The garnet chapel',
    penken: 'The summit of the Penken',
    knorren: 'The summit of the Knorren',
    wanglspitze: 'The summit of the Wanglspitze',
    schafskopf: 'Schafskopf',
    gerennte: 'The hill above the Upper Wall',
    rotkopf: 'Rotkopf',
    gschossberg: 'Gschößberg',
    'plumb-line': 'The bottom of the Plumb Line',
    rosary: 'The Rosenkranzkapelle',
    lanersbach: 'The church of Lanersbach',
    vorderlanersbach: 'The church of Vorderlanersbach',
    ahorn: 'The ridge above the last lift',
  },
  davos: {
    weissfluh: 'The summit of the Weissfluh',
    strela: 'The old way over the Strelapass',
    gruenturm: 'Grüenturm',
    seetaeli: 'The far side of the Seetäli',
    bobbahn: 'The old bob run',
    'st-theodul': 'The church of St. Theodul',
    bramabuel: 'The summit of the Brämabüel',
    clavadel: 'The huts of the Clavadeleralp',
    rinerhorn: 'The summit without a lift',
    spina: 'The barns at Spina',
    klosters: 'The church of Klosters',
    schlappin: 'The hamlet of Schlappin',
    spire: 'The twisted spire of Davos',
  },
  donard: {
    tor: 'The North Tor of Binnian',
    coachroad: 'The top of the Devil’s Coachroad',
    gap: 'Hare’s Gap',
    pot: 'The Pot of Pulgarve',
    shan: 'Shan Slieve',
    thomas: 'Thomas’s Mountain',
    millstone: 'Millstone Mountain',
    crossone: 'Crossone',
    bridge: 'The Bloody Bridge',
    shore: 'The shore below the mountains',
    'great-cairn': 'The Great Cairn',
    'lesser-cairn': 'The Lesser Cairn',
    tower: 'The tower on Commedagh',
    'ice-house': 'The ice house',
  },
  everest: {
    balcony: 'The Balcony',
    step: 'The North-East Ridge',
    geneva: 'The Geneva Spur',
    rongbuk: 'The Central Rongbuk Glacier',
    lake: 'The lake bed at Gorak Shep',
    changri: 'The Changri Shar Glacier',
    nup: 'The Lhotse Nup Glacier',
    lhotse: 'The Lhotse Glacier',
    kongma: 'The lakes below the Kongma La',
    lingtren: 'The glacier below Lingtren',
    basecamp: 'The boulder at Everest Base Camp',
    advanced: 'Advanced Base Camp',
    top: 'What the first two left at the top',
    bottles: 'Two old bottles on the South-East Ridge',
    footprints: 'Strange footprints',
  },
  k2: {
    west: 'Below the west face of K2',
    filippi: 'The De Filippi Glacier',
    head: 'The top of the Godwin-Austen Glacier',
    north: 'Below the north face of K2',
    cirque: 'The glacier north of Broad Peak',
    falchan: 'The far side of Broad Peak',
    col: 'The col on Broad Peak',
    angel: 'The ridge of the Angelus',
    savoia: 'The Savoia Glacier',
    spur: 'The foot of the Abruzzi Spur',
    gilkey: 'The Gilkey Memorial',
    basecamp: 'K2 Base Camp',
    top: 'The top of K2',
    'camp-1902': 'The camp of 1902',
  },
}
// What is said about some of them when they are found, below the name. Each one is a landmark that stands there. All of it is true, except on
// the first mountain. A line has to be short enough to read before it goes.
export const FACTS = {
  home: {
    shelf: 'A gold frame for the view. You can ski right through it.',
    knoll: 'Somebody was painting here, and left a brush behind.',
    'last-house': 'Whoever painted this mountain has left a tube of paint here.',
  },
  wengen: {
    lookout: 'The restaurant turns once an hour. A James Bond film made it famous in 1969.',
    crown: 'The Royal Walk leads up to this crown, for a view fit for a king.',
    lunn: 'He set the first modern slalom here in Mürren, in 1922.',
  },
  stanton: {
    schneider: 'He came from this village, and his way of skiing went round the world.',
  },
  whistler: {
    inukshuk: 'It is called an inukshuk. In the Arctic, stones like these show people the way.',
  },
  valleys: {
    flame: 'The slalom of the 1992 Winter Olympics was skied here in Les Menuires.',
    jumps: 'The ski jumpers of the 1992 Winter Olympics took off here.',
  },
  mayrhofen: {
    chapel: 'It has the shape of a garnet, a gemstone that is found in these mountains.',
  },
  davos: {
    weissfluh: 'The white ball is a weather radar. It sees snow coming from far away.',
    spire: 'The weather has slowly twisted its wooden spire.',
  },
  donard: {
    'great-cairn': 'A tomb about 5,000 years old, the highest of its kind in Britain and Ireland.',
    'lesser-cairn': 'Somebody was buried here in the Bronze Age, about 4,000 years ago.',
    tower: 'The Mourne Wall was built by hand from 1904 to 1922. It crosses 15 mountains.',
    'ice-house': 'A big house kept its ice in here from about 1840, long before fridges.',
  },
  everest: {
    basecamp: 'The colours of prayer flags stand for sky, air, fire, water and earth.',
    advanced: 'The last big camp on the north side, before the steep snow up to the North Col.',
    top: 'In 1953 Tenzing Norgay left sweets for the gods here, and Edmund Hillary a cross.',
    bottles: 'Two climbers turned back above here in 1953. Their oxygen helped the next two.',
    footprints: 'Eric Shipton took a photo of some like these west of here in 1951. Was it a yeti?',
  },
  k2: {
    gilkey: 'It remembers Art Gilkey, who died here in 1953, and others whom K2 has kept.',
    basecamp: 'The first people to reach the top of K2 set off near here in 1954.',
    top: 'In January 2021, ten climbers from Nepal waited below, to stand here together.',
    'camp-1902': 'The first team to try K2 camped on this side in 1902. They got to about 6,500 m.',
  },
}

/* ---------- the pubs ---------- */
// The names are made up. You can change them, but do not add or remove any here, because each one belongs to a house.
export const PUBS = {
  wengen: [
    'The Tipsy Marmot',
    'The Yodelling Goat',
    'The Last Run',
    'The Crooked Pole',
    'The Dizzy Hare',
    'The Wobbly Cow',
    'The Thirsty Ibex',
    'The Lost Glove',
    'The Misty Mitten',
    'The Wet Sock',
    'The Snoring Bear',
    'The Hot Toddy',
    'The Merry Avalanche',
    'The Frozen Moustache',
    'One More Then Home',
    'The Melted Fondue',
    'The Singing Kettle',
    'The Cosy Fox',
    'The Upside-Down Goggles',
    'The Sleepy Chough',
    'The Yawning Cuckoo',
  ],
  stanton: [
    'The Dancing Boots',
    'The Barmy Badger',
    'The Jolly Yeti',
    'The Purple Moose',
    'The Spilled Schnapps',
    'The Woolly Hat',
    'The Sleepy Dormouse',
    'The Bent Ski',
    'The Good Excuse',
    'The Giddy Chamois',
    'The Sunburnt Nose',
    'The Long Lunch',
    'The Hiccup',
    'The Loud Accordion',
    'The Round Table',
    'The Dropped Mitten',
    'The Hungry Crow',
    'The End of the Road',
  ],
  whistler: [
    'The Soggy Toque',
    'The Polite Grizzly',
    'The Loud Loon',
    'The Shy Sasquatch',
    'The Lost Canoe',
    'The Sleepy Beaver',
    'The Second Helping',
    'The Flannel Shirt',
    'The Rattling Paddle',
    'The Patient Heron',
    'The Old Snowshoe',
    'The Burnt Marshmallow',
    'The Whistling Marmot',
    'The Steamed-Up Window',
    'The Raven and Sandwich',
  ],
  valleys: [
    'The Crumpled Beret',
    'The Left-Handed Croissant',
    'The Reluctant Waiter',
    'The Squeaky Cork',
    'The Unposted Letter',
    'The Sulking Cockerel',
    'The Runaway Raclette',
    'The Bottomless Onion Soup',
    'The Folded Napkin',
    'The Philosophical Donkey',
    'The Upside-Down Tart',
    'The Snoozing Baguette',
    'The Last But One',
    'The Second Cousin',
    'The Blue Shutters',
    'The Absent Cook',
    'The Rolling Cheese',
    'The Wrong Valley',
  ],
  mayrhofen: [
    'The Borrowed Zither',
    'The Overslept Eagle',
    'The Sleeping Signal',
    'The Missed Gondola',
    'The Third Pancake',
    'The Knitted Trousers',
    'The Wrong Mountain',
    'The Smoking Toboggan',
    'The Grey Cheese',
    'The Woken Hedgehog',
    'The Buttered Side',
    'The Patient Postman',
    'The Untuned Trombone',
    'The Lopsided Barn',
    'The Shy Trumpeter',
    'The Quiet Cuckoo',
    'The Short Platform',
    'The Second Breakfast',
  ],
  davos: [
    'The Flat Battery',
    'The Backwards Sledge',
    'The Third Spoon',
    'The Warm Radiator',
    'The Sleepless Porter',
    'The Knotted Scarf',
    'The Squeaky Pump',
    'The Last Potato',
    'The Leaning Milk Churn',
    'The Polite Wolf',
    'The Pressed Flower',
    'The Slipping Hat',
    'The Folded Map',
    'The Night Shift',
    'The Missing Fifth',
    'The Forgetful Donkey',
    'The Lamp Left On',
    'The Early Supper',
  ],
}

/* ---------- things to do for the first time ---------- */
// What is written at the top of a mountain, and on the arms of its posts: the name, and a small line below it.
export const SIGNPOSTS = {
  'lake-louise': ['Lake Louise', 'and the Chateau, 8 km'],
  victoria: ['Mount Victoria', '3,464 m'],
  temple: ['Mount Temple', '3,543 m'],
  top: ['Summit', 'Mount Everest', '8,849 m'],
  south: ['Ski route down', 'Follow the flags to Base Camp, 11.5 km'],
  north: ['North Col Route', 'Into Tibet. Rock on the way, skis off'],
  lhotse: ['Lhotse', '8,516 m'],
  makalu: ['Makalu', '8,485 m'],
  kangchenjunga: ['Kangchenjunga', '8,586 m'],
  'cho-oyu': ['Cho Oyu', '8,188 m'],
  step: ['Hillary Step', 'and the South Summit, 8,749 m'],
  'south-summit': ['South Summit', '8,749 m'],
  balcony: ['The Balcony', '8,400 m'],
  col: ['South Col', 'Camp 4, 7,900 m'],
  'camp-4': ['Camp 4', '7,900 m'],
  face: ['Lhotse Face', 'and Camp 2, 6,500 m'],
  'camp-2': ['Camp 2', '6,500 m'],
  'camp-1': ['Camp 1', '6,100 m'],
  icefall: ['Khumbu Icefall', 'and Base Camp, 5,364 m'],
  base: ['Base Camp', '5,364 m'],
  summit: ['Summit', '8,849 m'],
  'k2-top': ['Summit', 'K2', '8,611 m'],
  'k2-down': ['Ski route down', 'Follow the flags to Base Camp, 8.5 km'],
  'k2-north': ['North Ridge', 'Into China, away from Base Camp'],
  'broad-peak': ['Broad Peak', '8,051 m'],
  gasherbrum: ['Gasherbrum I', '8,080 m'],
  masherbrum: ['Masherbrum', '7,821 m'],
  'nanga-parbat': ['Nanga Parbat', '8,126 m'],
  'k2-abruzzi': ['Abruzzi Spur', 'The ski route to Base Camp'],
  'k2-cesen': ['Cesen Route', 'Another way up from Base Camp'],
  'k2-summit': ['Summit', '8,611 m'],
  'k2-spur': ['Abruzzi Spur', 'and the summit, 8,611 m'],
  'k2-base': ['K2 Base Camp', '5,000 m'],
}
// The boards at the famous places on the way down from the top of Everest, and below them those of K2: the name, how high it is, and what there is to know about it.
export const PLACES = {
  'hillary-step': ['Hillary Step', '8,790 m', 'First climbed by Tenzing Norgay and Edmund Hillary in 1953'],
  'south-summit': ['South Summit', '8,749 m', 'Higher than every other mountain on earth'],
  balcony: ['The Balcony', '8,400 m', 'Climbers rest here and see the sun rise'],
  'south-col': ['South Col', 'Camp 4, 7,900 m', 'The last camp below the summit'],
  'geneva-spur': ['Geneva Spur', '7,800 m', 'Named by the Swiss expedition of 1952'],
  'yellow-band': ['Yellow Band', '7,600 m', 'Rock that was once the floor of a sea'],
  'camp-3': ['Camp 3', '7,200 m', 'Tents on ledges cut into the ice'],
  'lhotse-face': ['Lhotse Face', '7,000 m', 'A wall of ice, more than 1,100 m high'],
  'camp-2': ['Camp 2', '6,500 m', 'The big camp in the Western Cwm'],
  cwm: ['Western Cwm', '6,300 m', 'Also called the Valley of Silence'],
  'camp-1': ['Camp 1', '6,100 m', 'The first camp above the Icefall'],
  icefall: ['Khumbu Icefall', '6,000 to 5,500 m', 'Stay between the flags and the rope'],
  'base-camp': ['Base Camp', '5,364 m', 'You made it down from the top of the world'],
  astray: ['Not the ski route', 'North Col Route, into Tibet', 'Turn round for the ski route: follow the orange flags'],
  'k2-traverse': ['The Traverse', '8,300 m', 'The way across below a wall of hanging ice'],
  'k2-bottleneck': ['The Bottleneck', '8,200 m', 'A steep gully, and the most feared part of the climb'],
  'k2-shoulder': ['The Shoulder', 'Camp 4, 7,600 m', 'The last camp below the summit'],
  'k2-camp-3': ['Camp 3', '7,300 m', 'The first good snow above the Black Pyramid'],
  'k2-pyramid': ['Black Pyramid', '7,000 m', 'About 400 m of dark rock, the hardest of the climb'],
  'k2-camp-2': ['Camp 2', '6,700 m', 'Tents out of the wind, above House’s Chimney'],
  'k2-chimney': ['House’s Chimney', '6,600 m', 'First climbed by Bill House in 1938'],
  'k2-camp-1': ['Camp 1', '6,000 m', 'The first camp on the Abruzzi Spur'],
  'k2-spur': ['Abruzzi Spur', '5,300 m', 'The Duke of the Abruzzi tried to climb K2 here in 1909'],
  'k2-advanced': ['Advanced Base Camp', '5,150 m', 'Where the glacier meets the mountain'],
  'k2-base': ['K2 Base Camp', '5,000 m', 'You made it down from the top of K2'],
  'k2-astray': ['Not the ski route', 'North Ridge, into China', 'Turn round for the ski route: follow the orange flags'],
}
// By the id of the mountain.
export const ASTRAY = {
  everest: ['Wrong way for Base Camp', 'North side of Everest', 'The ski route goes down the other side of the summit. Look for the orange flags.'],
  k2: ['Wrong way for Base Camp', 'The far side of K2', 'The ski route goes down the south-east side. Look for the orange flags.'],
}
export const SHRINE = ['In memory of', 'everyone who died', 'on Everest']
// What is said to somebody who stands at the sign on the top, by the id of the mountain: over the name, the name, and below it.
export const TOPPED = {
  everest: {
    first: ['The highest place on earth', 'Mount Everest', '8,849 m. Nobody in the world stands higher than you.'],
    again: ['Back on top of the world', 'Mount Everest', '8,849 m'],
  },
  k2: {
    first: ['The second highest place on earth', 'K2', '8,611 m. Climbers call it the Savage Mountain.'],
    again: ['Back on top of K2', 'K2', '8,611 m'],
  },
}
export const DEEDS = {
  'everest-summit': 'Stand on the summit of Mount Everest',
  'k2-summit': 'Stand on the summit of K2',
  'first-run': 'Your first run',
  'last-lift': 'Take one of the last lifts of the day',
  'all-home-runs': 'Ski every run on Fresh Paint Mountain',
  'wengen-to-lauterbrunnen': 'Ski from Wengen down to Lauterbrunnen',
  schilthorn: 'Ski from the Schilthorn down to Mürren',
  flip: 'Land a flip',
  'night-run': 'Ski in the dark',
  photo: 'Take a photo',
  'map-end': 'Ski to the end of a map',
  'smallest-area': 'Find the smallest ski area on a mountain',
  'first-discovery': 'Make your first discovery',
  'all-discoveries': 'Make every discovery on one mountain',
  'fifty-discoveries': 'Make 50 discoveries',
  'ten-villages': 'Ski into 10 villages on one mountain',
  villager: 'Talk to somebody in a real village',
  together: 'Ski a run with another player',
  'speed-100': 'Ski at 100 km/h',
  'black-run': 'Ski a black run from top to bottom',
  'black-run-clean': 'Ski a black run without falling',
  'all-black-runs': 'Ski every black run on one mountain',
  'all-black-runs-clean': 'Ski every black run on one mountain without falling',
}

/* ---------- the credits ---------- */
// Everything here has to be named by its licence or deserves it, so change it with care. README.md has the same with links.
export const CREDITS = [
  {
    title: 'The mountains',
    lines: [
      ['Heights of Wengen, Davos, Zermatt, Verbier and St. Moritz', 'swissALTI3D © swisstopo. The Italian side of Zermatt and Mont Blanc: Digital terrain model (DTM) of the Regione Autonoma Valle d’Aosta, from Mapterhorn, CC BY 4.0'],
      ['Heights of St. Anton, Mayrhofen, Kitzbühel and Ischgl', '© BEV, Bundesamt für Eich- und Vermessungswesen, Land Salzburg and swisstopo, from Mapterhorn, CC BY 4.0'],
      ['Heights of Whistler and Lake Louise', 'HRDEM by Natural Resources Canada, from Mapterhorn. Contains information licensed under the Open Government Licence – Canada'],
      ['Heights of Courchevel, Méribel, Val Thorens, Chamonix, Val d’Isère and Alpe d’Huez', 'LiDAR HD and RGE ALTI © IGN, from Mapterhorn, Licence Ouverte 2.0'],
      ['Heights of Cortina d’Ampezzo, Val Gardena and the Italian side of Piz Bernina', 'TINITALY 1.1 © INGV, Istituto Nazionale di Geofisica e Vulcanologia, CC BY 4.0, Provincia Autonoma di Trento, CC BY 2.5, and Autonome Provinz Bozen, from Mapterhorn'],
      ['Heights of the resorts in Norway, Sweden and Finland', '© Kartverket, CC BY 4.0, Lantmäteriet, and National Land Survey of Finland, 2025, CC BY 4.0, from Mapterhorn'],
      ['Heights of Zakopane, Jasná and Špindlerův Mlýn', 'Head Office of Geodesy and Cartography (GUGiK), Poland, DMR 5.0 © ÚGKK SR, CC BY 4.0, and DMR 4G © ČÚZK, CC BY 4.0, from Mapterhorn'],
      ['Heights of Kranjska Gora', 'Slovenian Environment Agency (ARSO), CC BY 4.0, © BEV, CC BY 4.0, and TINITALY 1.1 © INGV, CC BY 4.0, from Mapterhorn'],
      ['Heights of Sierra Nevada and Grandvalira', 'MDT02 and MDT05, CC BY 4.0 scne.es, and RGE ALTI © IGN, Licence Ouverte 2.0, from Mapterhorn'],
      ['Heights of the resorts in the USA', 'U.S. Geological Survey, 3D Elevation Program, from Mapterhorn'],
      ['Heights of the resorts in New Zealand', 'Toitū Te Whenua Land Information New Zealand, from Mapterhorn, CC BY 4.0'],
      ['Trees of all real mountains but Wengen', 'Canopy Height Maps by Meta and WRI, CC BY 4.0. Source imagery © 2016 Vantor'],
      [
        'Runs, lifts, railways, roads, streams, woods, houses and names',
        '© OpenStreetMap contributors, Open Database Licence (ODbL), openstreetmap.org/copyright. Some data from Overture Maps Foundation, overturemaps.org. Heights of buildings from Microsoft, ODbL',
      ],
      [
        'Trees of Wengen',
        'Canopy Height Maps v2 by Meta and World Resources Institute, 2026, CC BY 4.0, changed for the game. Source imagery © 2016 Vantor. Contains modified Copernicus Sentinel data 2022 and 2025',
      ],
      ['Woods that those maps of trees miss, on all real mountains', '© ESA WorldCover project 2021, CC BY 4.0. Contains modified Copernicus Sentinel data 2021, 2023, 2024 and 2025'],
      [
        'Heights of the Mourne Mountains, Everest and K2, of the resorts in South America, Asia, Australia and Africa, of those in Russia, Georgia, Ukraine, Romania, Bulgaria, Serbia and Bosnia, and of the land round every mountain',
        'Copernicus GLO-30, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved',
      ],
      ['Where rock shows through the snow on the famous mountains, and its colours', 'Contains modified Copernicus Sentinel data 2019 to 2025'],
      ['The globe', 'Made with Natural Earth. The mountains with places to ski from Copernicus GLO-90, as above, the other mountains from ETOPO1 by NOAA and GMTED2010 by USGS, through Terrain Tiles, and the colours from the Blue Marble by NASA'],
    ],
    note: 'The mountains in the game are not exact. Do not use the game to find your way on the real mountains.',
  },
  {
    title: 'Music and sounds',
    lines: [
      ['Songs', 'Made with Suno'],
      ['Skis and boots in the snow', 'Nox_Sound, Lydmakeren and craigsmith'],
      ['Wind', 'kyles'],
      ['The pubs', 'Pfannkuchn and Zac_Gist'],
      ['Lifts', 'nome_diva'],
      ['Falls', 'riippumattog'],
    ],
    note: 'The sounds come from freesound.org, where their makers share them for free (CC0).',
  },
  {
    title: 'Made with',
    lines: [
      ['three.js', '© three.js authors, MIT licence'],
      ['Federo', '© 2011 Cyreal, SIL Open Font License 1.1'],
      ['Inter', '© 2020 The Inter Project Authors, SIL Open Font License 1.1'],
      ['ws', '© Einar Otto Stangvik and others, MIT licence'],
      // Only in the desktop game.
      ['Electron and Chromium', '© their authors. Their licences are in the folder of the game', 'desktop'],
    ],
  },
]

/* ---------- the desktop game ---------- */
export const DESKTOP = {
  crashed: 'The game has stopped working',
  crashedWhy: 'Reason: {reason}',
  restart: 'Restart',
  quit: 'Quit',
  slow: 'The game can’t use your graphics card, so it will be slow',
  slowDriver: 'Installing a new driver for your graphics card may fix this.',
  slowRetry: 'Fresh Paint can restart and try to use your graphics card with its old driver. Installing a new driver is better.',
  goOn: 'Continue',
  skiing: 'Skiing at {mountain}', // what your friends see on Steam
  hostFailed: 'Your game could not be opened',
  badAddress: 'Please type an address such as 192.168.1.5:8080',
  noGame: 'There is no open game at that address',
}

// Puts the values into a text: fill('Hello {name}', { name: 'Ida' }) is 'Hello Ida'.
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all)
