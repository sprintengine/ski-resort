// Runs the game's server for the others on this network, in a process of its own, so that neither can hold the other up.
import { pathToFileURL } from 'node:url'

const { start } = await import(pathToFileURL(process.argv[2]))
const tell = (m) => process.parentPort.postMessage(m)
let why
// Another program may have the usual port.
for (const port of [8080, 8081, 8082, 8083, 0])
  try {
    const { port: got } = await start({ port, host: '0.0.0.0' })
    tell({ port: got })
    why = null
    break
  } catch (e) {
    why = e.message
  }
if (why) tell({ why })
