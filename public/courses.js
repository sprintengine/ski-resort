// The timed runs and the speed traps. There is a file for each mountain in public/courses, which tools/courses.js makes. The game only
// brings that of the mountain that you are on, see local.js, and the servers and the tests bring all of them with courses.js beside server.js.
// A gate is [x, z, which way it faces, half its width], in metres. `floor` is the least time that a run can take, in seconds, and
// `splits` are the gates where a time is shown. A sign is [x, z, which way people look at it]. `a` and `b` are the two beams of a trap, 30 m
// apart, and `w` is half of how wide they are.

// A new number starts every list of times afresh. It has to grow when a gate moves.
export const VERSION = 1
// The race of a mountain goes from the top to the bottom, if there is one. Its `line` is [x, z, half the width], ten metres apart. It begins
// above the start line, which is `start` metres down it, and ends behind the finish at `finish`.
export const COURSES = {},
  TRAPS = {},
  EVENTS = {}
export function enter(id, { courses = [], traps = [], events = [] }) {
  COURSES[id] = courses
  EVENTS[id] = events
  TRAPS[id] = traps
}
