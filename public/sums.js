// How long an arrow is. Math.hypot does the same, but it is several times as slow and leaves garbage behind with each call, which shows
// where it is asked thousands of times for every picture.
export const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z)
