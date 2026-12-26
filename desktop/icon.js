// Draws build/icon.png, which the programs for each kind of computer get their icons from, out of the game's own icon.
import { readFileSync, writeFileSync } from 'node:fs'
import { app, BrowserWindow } from 'electron'

const SIZE = 1024,
  svg = readFileSync(new URL('../public/icon.svg', import.meta.url)).toString('base64')
app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: SIZE, height: SIZE, useContentSize: true, show: false, frame: false, transparent: true, webPreferences: { offscreen: { deviceScaleFactor: 1 } } })
  await w.loadURL(`data:text/html,<style>*{margin:0}img{display:block;width:${SIZE}px}</style><img src="data:image/svg+xml;base64,${svg}">`)
  await new Promise((r) => setTimeout(r, 1000))
  const picture = await w.webContents.capturePage({ x: 0, y: 0, width: SIZE, height: SIZE })
  writeFileSync(new URL('build/icon.png', import.meta.url), picture.toPNG())
  console.log(picture.getSize())
  app.quit()
})
