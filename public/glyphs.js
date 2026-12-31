// The small pictures on the buttons. All of them are drawn with one round pen on a square of 24, so that they look like one hand made them.
const DRAWN = {
  // what lies over the game
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  map: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5zM9 4v13.5M15 6.5V20"/>',
  camera: '<path d="M3 8h4l1.6-2.5h6.8L17 8h4v11H3z"/><circle cx="12" cy="13" r="3.4"/>',
  view: '<path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>',
  voice: '<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  back: '<path d="M10.5 5.5 4 12l6.5 6.500M4.5 12H20"/>',
  less: '<path d="M14.500 6 8.500 12l6 6"/>',
  more: '<path d="M9.500 6l6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  // the menu
  play: '<path d="M7.5 4.5v15L19.500 12z"/>',
  ski: '<path d="M5 20 16.5 5.500Q18 3.5 19 4M19 20 7.5 5.500Q6 3.5 5 4"/>',
  top: '<path d="M5 4h14M12 20.5V8.5M6.5 14 12 8.5l5.5 5.5"/>',
  sink: '<path d="M5 20h14M12 3.500v12M6.5 10 12 15.500l5.5-5.500"/>',
  game: '<path d="M6 21V4M6 4.500c4-2.5 7 2.5 12 0v8c-5 2.5-8-2.5-12 0"/>',
  rider: '<path d="M4 14.500C4 4 20 4 20 14.500V17h-4.500l-1-2.500h-5l-1 2.500H4z"/><path d="M4.5 10.500h15"/>',
  explore: '<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2 13.6 13.6 8.2 15.8 10.4 10.400z"/>',
  find: '<path d="M9.5 5.500a2.5 2.5 0 0 1 5 0M8 8.500h8l-.8-3H8.800zM8 8.500l-1 9h10l-1-9M6.5 20.500h11v-3h-11zM12 10.800c-2 2.2-1.6 4 0 4s2-1.800 0-4z"/>',
  jobs: '<path d="M4 8.5 12 4l8 4.500v8L12 21l-8-4.500zM4 8.500l8 4.5 8-4.500M12 13v8M8 6.300l8 4.5"/>',
  book: '<path d="M12 6.500C9.5 4.5 6.5 4.3 3 5v14c3.5-.7 6.5-.5 9 1.5 2.5-2 5.5-2.2 9-1.500V5c-3.5-.7-6.5-.5-9 1.500zM12 6.500v14"/>',
  records: '<path d="M7.5 4h9v6a4.5 4.5 0 0 1-9 0zM7.5 5.500H4c0 3.5 1.2 5 3.8 5.300M16.5 5.500H20c0 3.5-1.2 5-3.8 5.300M12 14.500V18M8 20.500c0-1.7 1.5-2.5 4-2.500s4 .8 4 2.500z"/>',
  tricks: '<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.400M17.8 2.800v4.200h-4.2"/><path d="M8.5 14.500l7-5"/>',
  together: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 2.5-6.5 6.5-6.500s6.5 2.5 6.5 6.500M15.5 4.800a3.5 3.5 0 0 1 0 6.400M18 14.200c2.2.9 3.5 3 3.5 5.8"/>',
  alone: '<circle cx="12" cy="7.5" r="3.8"/><path d="M4.5 20.500c0-4.5 3-7 7.5-7s7.5 2.5 7.5 7"/>',
  rest: '<path d="M4.5 10h12v5.500a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM16.5 11.500h1.500a2.700 2.700 0 0 1 0 5.400h-1.700M8 3.500c-1 1.200 1 2.300 0 3.500M12.5 3.500c-1 1.200 1 2.300 0 3.500"/>',
  settings: '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/>',
  mountain: '<path d="M2 19.5 9 6.500l4 7 2.5-3.500L22 19.500zM6.8 10.500l2.2 2 2-2.3"/>',
  credits: '<path d="M12 20S4 15.3 4 9.500A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 20 9.500C20 15.3 12 20 12 20z"/>',
  lessons: '<path d="M2.5 9.5 12 5l9.5 4.500L12 14zM6.5 11.500V16c3 2.5 8 2.5 11 0v-4.500M21.5 9.500V15"/>',
  leave: '<path d="M10 4H5v16h5M9.5 12H20M16 8l4 4-4 4"/>',
  // the pages of the settings
  graphics: '<path d="M20 4c-5 2-9.5 6-11 9.500l2.5 2.500C15 14.5 18.5 9.5 20 4zM8.5 14c-3 0-3 3.5-5.5 5 4 1.5 8 0 8-2.5"/>',
  sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4.2 4.2 0 0 1 0 6M18 6a8.4 8.4 0 0 1 0 12"/>',
  controls: '<path d="M7.5 7h9c3 0 4 2.5 4.8 7.5.4 3.3-2.5 4-4.3 1.800L15.5 14.500h-7L7 16.300c-1.8 2.2-4.7 1.5-4.3-1.800C3.5 9.5 4.5 7 7.5 7zM8 9.300v3M6.5 10.800h3M15.8 10.800h.01"/>',
  // the mountains
  runs: '<path d="M15.5 2.5C6 4.5 6 8.5 12 11s7 6-3.5 10.5"/>',
  lift: '<path d="M3 7.5 21 3.500M12 5.500V11M6.5 11h11v3.500a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/>',
  heli: '<path d="M3 4.500h15M10.5 4.500V8M6 13c0-3 2-5 5-5h2c1.500 0 2.500 1 3 2.500L21.500 9.500M6 13c0 2 1.500 3.500 3.500 3.500H13c2.500 0 3.800-2 3.500-4.500M8.500 16.500v3M13 16.500v3M5 19.500h12M21.500 7v5"/>',
  pin: '<path d="M12 21.500S5 15 5 9.800a7 7 0 0 1 14 0C19 15 12 21.5 12 21.500z"/><circle cx="12" cy="9.8" r="2.4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.5 12h2M19.5 12h2M5.3 5.300l1.4 1.400M17.3 17.300l1.4 1.400M18.7 5.300l-1.4 1.400M6.7 17.300l-1.4 1.4"/>',
  moon: '<path d="M19.5 14.500A8.3 8.3 0 0 1 9.5 4.500a8.3 8.3 0 1 0 10 10z"/>',
  // under the thumbs
  crouch: '<path d="M6 7l6 5 6-5M6 13l6 5 6-5"/>',
  jump: '<path d="M6 17l6-5 6 5M6 11l6-5 6 5"/>',
  ball: '<circle cx="13.5" cy="12" r="6.5"/><path d="M2.5 9h3M2 13h3.500M4 17h2.500M11 9.300c.6-.8 1.5-1.3 2.5-1.3"/>',
  rocket: '<path d="M12 2.500c3 2.500 4 5.500 4 9v4H8v-4c0-3.500 1-6.500 4-9zM8 11l-3 4v2.500h3M16 11l3 4v2.500h-3M10 18.500c0 1.500 1 2 2 3.500 1-1.500 2-2 2-3.500"/><circle cx="12" cy="9.500" r="1.500"/>',
  walk: '<path d="M13 3.500h.01M12.5 7.500 10 13l3.500 3 .5 5M10 13l-1 4-3.500 4M12.500 7.500 8 9.500 7 13M12.500 7.500l2.500 3.500 3.500 1"/>',
  grab: '<path d="M7.5 12.500V7a1.5 1.5 0 0 1 3 0V5a1.5 1.5 0 0 1 3 0v1.500a1.5 1.5 0 0 1 3 0V9a1.5 1.5 0 0 1 3 0v5c0 4-2.5 6.5-6 6.500s-5-1.5-6.5-4.500L4.5 12c-.7-1.7 1.3-2.5 2.2-1.200z"/>',
  skip: '<path d="M5 6l7 6-7 6zM13 6l7 6-7 6z"/>',
}
export const NAMES = Object.keys(DRAWN)
// One of them as a piece of a page. Whoever cannot see it needs words as well, so it says nothing by itself.
export const glyph = (name) => `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true">${DRAWN[name]}</svg>`
// The same as an element, for whoever puts a page together from pieces.
export function drawn(name) {
  const o = document.createElement('template')
  o.innerHTML = glyph(name)
  return o.content.firstChild
}
