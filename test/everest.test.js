globalThis.location = new URL('http://x/?area=everest')
const { summits } = await import('./wild.js')
summits({ 'Mount Everest': 8849, Lhotse: 8516, Nuptse: 7864, Changtse: 7543, Pumori: 7161, 'Kala Patthar': 5644 })
