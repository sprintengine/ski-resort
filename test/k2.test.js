globalThis.location = new URL('http://x/?area=k2')
const { summits } = await import('./wild.js')
summits({ K2: 8611, 'Broad Peak': 8051, 'Broad Peak North': 7490 })
