// Somebody skis down the line of points that comes in, for tools/marked.js: node tools/guide.js <area> < points.json
import './asked.js'
import fs from 'node:fs'
import { guided } from '../test/guided.js'

console.log(JSON.stringify(await guided(JSON.parse(fs.readFileSync(0, 'utf8')))))
