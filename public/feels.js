// Ways for the skis to answer the controls, to try one against another on the test slope. They stay off the public site, like the slope itself: a
// skier without a `feel` skis as ever, and only the test slope and tools/turns.js give them one. `step` in ski.js reads it.
//
// Nobody outside those studios knows the numbers of another game. What is named after one is our imitation of what reviews, guides and players say
// about it, and `from` says what that was. It is not a copy, and nobody has measured the real thing.
//
//   points  the stick says where to go on the screen, and not which way to turn. `stickTo` in touch.js works that out
//   turn    what holding the stick does, at more than a walk. Without it, it is a carve when held half way and a skid when held right over
//     lead    how far the skis point ahead of the way that you go, in radians, with the stick right over
//     rate    how fast they get there at most, in radians a second, and `snap` how suddenly that begins
//     bite    how many times as hard as today the snow pushes you round
//     keep    how much of the speed that this takes comes back along the skis. Today it is 0.65
//     curve   more than 1 makes a small push of the stick gentler. A full one stays the same
//   brake   what a brake in the middle of a turn does, with the same names. `drag` is how hard it slows you down, `last` how many seconds of it are not
//           yet a stop, and `first` how long you have to be turning before it
//   crouch  how much of the turning is left in a crouch
//   push    how much harder leaning forward drives you, in metres a second every second, and `wide` how much of the turning is left then
//   plough  how many times as hard the brake works straight on
const SOONER = { lead: 0.55, rate: 3.6, snap: 12, bite: 1.3, keep: 0.8, curve: 1.2 },
  WHIP = { lead: 1.1, rate: 7, snap: 18, bite: 2.5, keep: 0.65, drag: 2.5, last: 0.8, first: 0 }
export const FEELS = {
  now: { name: 'Ours today', says: 'Half a push carves, a full one skids.', ride: null },
  sooner: { name: 'Quicker stick', says: 'Hold the stick and you go that way at once.', ride: { turn: SOONER } },
  riders: {
    name: 'Snow Riders style',
    says: 'Wide turns, until a dab of the brake whips the skis round.',
    from: 'Players and reviews: brake and steer together for tight bends, crouching goes faster and turns less, the right trigger speeds you up.',
    ride: { turn: { lead: 0.36, rate: 2.6, snap: 9, bite: 0.9, keep: 0.8, curve: 1 }, brake: WHIP, crouch: 0.5, push: 0.8, wide: 1, plough: 1.5 },
  },
  both: { name: 'Quicker stick + brake whip', says: 'Hold to turn at once, and dab the brake to whip round.', ride: { turn: SOONER, brake: WHIP } },
  ssx: {
    name: 'SSX style',
    says: 'A little is a long drift, all of it a cut straight across. Hardly any speed is lost.',
    from: 'A hands-on: careful drifts from a slight push, and sharp, almost right-angled cuts from a quick yank.',
    ride: { turn: { lead: 0.95, rate: 6.5, snap: 20, bite: 2.4, keep: 0.97, curve: 2 }, push: 1.2, wide: 0.9 },
  },
  steep: {
    name: 'Steep style',
    says: 'Heavy and wide. It takes a moment to answer.',
    from: 'A review: skiing is heavier and clunkier than its snowboarding, and good at speed.',
    ride: { turn: { lead: 0.38, rate: 1.8, snap: 4, bite: 0.95, keep: 0.9, curve: 1 }, crouch: 0.6, push: 0.6, wide: 0.7 },
  },
  grand: {
    name: 'Grand Mountain style',
    says: 'Turning is how you slow down.',
    from: 'A review and a list of its keys: you turn to gain or lose momentum, and there is a quick turn and a drifting one.',
    ride: { turn: { lead: 0.8, rate: 4, snap: 12, bite: 1.5, keep: 0.25, curve: 1 }, brake: { ...WHIP, lead: 0.9, drag: 4 }, plough: 1.3 },
  },
  point: {
    name: 'Point where to go',
    says: 'Push the stick to where you want to go on the screen. You turn until you go there, and no further.',
    points: true,
    ride: { turn: SOONER, brake: WHIP },
  },
}
// The same feel with more or less turning, where 1 is as it stands above. The brake keeps what it costs and how long it lasts.
export function stronger(ride, by) {
  if (!ride || by === 1) return ride
  const more = (o) => o && { ...o, lead: Math.min(1.3, o.lead * by ** 0.7), rate: o.rate * by, snap: o.snap * by ** 0.5, bite: o.bite * by }
  return { ...ride, turn: more(ride.turn), brake: more(ride.brake) }
}
