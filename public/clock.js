// The day on the mountain. Everyone in a group shares it, so it is worked out from one number of seconds.
export const DAY = 45 * 60 // seconds of daylight, from 8:00 to 17:00, which is time for several runs
export const EVENING = 6 * 60 // seconds from 17:00 to 21:00, when only the runs with floodlights are open
export const LATE = 21 // when the last of those lifts shuts
export const NIGHT = EVENING + 4 * 60 // seconds from 17:00 to 8:00. Nothing runs after the evening, so the rest is short.
export const START = DAY / 6 // when you begin on your own: 9:30, as the sun reaches the slopes
export const LAST_LIFT = 16.5
// When a lift shuts, and when it stands still. The chairs run on until everyone who was in the queue is at the top. Most lifts shut in
// the afternoon, and those of the runs with floodlights in the evening. night.js knows which is which.
const hours = (closes) => ({ closes, empties: closes + 190 })
export const BY_DAY = hours(((LAST_LIFT - 8) / 9) * DAY),
  TILL_LATE = hours(DAY + EVENING)
export const EMPTIES = BY_DAY.empties
export const hourAt = (sec) => {
  const t = sec % (DAY + NIGHT)
  if (t < DAY) return 8 + (t / DAY) * 9
  const late = t - DAY - EVENING
  return late < 0 ? LATE + (late / EVENING) * (LATE - 17) : (LATE + (late / (NIGHT - EVENING)) * (32 - LATE)) % 24
}
export const untilLast = (sec, { closes } = BY_DAY) => closes - (sec % (DAY + NIGHT))
export const liftOpen = (sec, hours) => untilLast(sec, hours) > 0
export const liftRuns = (sec, { empties } = BY_DAY) => sec % (DAY + NIGHT) < empties - 0.1
// How long the lift has been running since the clock began. The chairs stand still when it is shut.
export const liftSeconds = (sec, { empties } = BY_DAY) =>
  Math.floor(sec / (DAY + NIGHT)) * empties + Math.min(sec % (DAY + NIGHT), empties)
// And for how long it has been standing still.
export const stoodFor = (sec, { empties } = BY_DAY) => Math.max(0, (sec % (DAY + NIGHT)) - empties)
export const face = (hour) => {
  const m = Math.floor((hour * 60) / 5) * 5
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}
