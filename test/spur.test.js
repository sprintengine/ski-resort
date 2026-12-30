// The climbers' path up K2 by the Abruzzi Spur.
globalThis.location = new URL('http://localhost/?area=k2')
const { ascent } = await import('./ascent.js')

ascent({ rope: 5000, free: 2000, named: 11, astray: 'North Ridge', ski: ['The Bottleneck', 'Abruzzi Spur', 'Godwin-Austen Glacier'] })
