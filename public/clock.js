// The day on the mountain. Everyone in a group shares it, so it is worked out from one number of seconds.
export const DAY = 45 * 60 // seconds of daylight, from 8:00 to 17:00, which is time for several runs
export const NIGHT = 5 * 60 // seconds from 17:00 to 8:00. The lifts are shut then, so it is short.
export const START = DAY / 6 // when you begin on your own: 9:30, as the sun reaches the slopes
export const LAST_LIFT = 16.5
const CLOSES = ((LAST_LIFT - 8) / 9) * DAY
export const EMPTIES = CLOSES + 190 // the chairs run on until everyone who was in the queue is at the top
export const hourAt = (sec) => {
  const t = sec % (DAY + NIGHT)
  return t < DAY ? 8 + (t / DAY) * 9 : (17 + ((t - DAY) / NIGHT) * 15) % 24
}
export const liftOpen = (sec) => sec % (DAY + NIGHT) < CLOSES
export const untilLast = (sec) => CLOSES - (sec % (DAY + NIGHT))
// How long the lift has been running since the clock began. The chairs stand still when it is shut.
export const liftSeconds = (sec) => Math.floor(sec / (DAY + NIGHT)) * EMPTIES + Math.min(sec % (DAY + NIGHT), EMPTIES)
export const face = (hour) => {
  const m = Math.floor((hour * 60) / 5) * 5
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}
