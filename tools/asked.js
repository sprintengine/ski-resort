// Makes the ground of the tests that of the area that a tool is asked for. It has to come before anything that loads public/areas.js, and without waiting for anything.
if (process.argv[2]) globalThis.location ??= new URL(`http://x/?area=${process.argv[2]}`)
