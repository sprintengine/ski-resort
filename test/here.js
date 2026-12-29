// Some tests can only load one place, because the size of the ground is settled when the modules load. It is the first that AREAS names,
// or Wengen. This has to come before anything that loads public/areas.js.
globalThis.location ??= new URL(`http://x/?area=${(process.env.AREAS || 'wengen').split(',')[0]}`)
