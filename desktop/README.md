# Fresh Paint as a program

This folder puts the game in a window of its own, for Steam. It is Electron: the same page as on the web, drawn by a browser that comes
with it. The web game needs nothing from here.

## Build it

You need Node 22.12 or later, on Windows, Linux or a Mac.

```sh
npm install          # in the folder above, once
cd desktop
npm install
npm start            # the game, straight from the files that you are working on
npm run windows      # dist/Fresh-Paint-<version>-win-x64.zip, and the same in dist/win-unpacked
npm run linux        # dist/linux-unpacked
npm run mac          # dist/mac, not signed, so it is only for trying things out
```

Windows can be built on Linux as well. `npm run smoke` starts the real program without a graphics card, asks its page some thirty
questions, and takes pictures of the title and of all three mountains. `node smoke.js dist/linux-unpacked/fresh-paint` does that with the
finished program. On a computer without a screen, put `xvfb-run -a -s '-screen 0 1280x800x24'` in front. `npm run icon` draws
`build/icon.png` again after a change to `public/icon.svg`.

## Try it on a real computer

Nothing here has ever run on a real graphics card. On the PC with the RTX 3070, unpack the zip and start `Fresh Paint.exe`. Windows
warns that it does not know the maker. Choose More info, and Run anyway. Through Steam there is no such warning.

1. It fills the screen, there is sound, and both mountains start. No message says that the graphics card is not being used.
2. Look at the speed: ski for a few minutes in the village of Wengen and on the Lauberhorn. Is it smooth on your screen's full rate?
   Task Manager, Performance shows how busy the graphics card is.
3. F11 and Alt+Enter leave full screen and come back. Move the window, make it smaller, close it, and start it again: it is where it was.
4. A game pad works from the title on, also when it is plugged in later. The screen does not go dark while you only use the pad.
5. Ski together, once the server has been deployed (below). With a second computer: open a mountain on the network in the menu, under Ski
   together, and join it from the other one with the address that is shown.
6. Start it a second time: the first window comes to the front.
7. Start it once with `"Fresh Paint.exe" --overlay` through Steam (Library, Add a non-Steam game) and press Shift+Tab. Without `--overlay` the
   overlay most likely does not appear. If it works and nothing flickers or stops, tell us, and it can be on for everybody.

What the game has saved is in `%APPDATA%\Fresh Paint`: `save\player.json` goes to Steam's cloud, and `desktop.json` stays. Photos are
in `Pictures\Fresh Paint`. To start afresh, close the game and delete the first folder.

## What the owner has to do

**Now, for skiing together:** run `npm run deploy` in the folder above. Until then the server turns the desktop game away, and it says that
the others could not be reached.

**On <https://partner.steamgames.com>:**

1. Open an account, pay the fee for one game, and fill in the tax and bank pages. Steam then waits some weeks before a first release.
2. Create the game. Put its number in `steamApp` in `package.json`. 480 is Valve's test game, and nothing is unlocked while it stands there.
3. Download the Steamworks SDK. Copy `sdk/redistributable_bin` to `desktop/steamworks_sdk/redistributable_bin`. It may not go into this
   repository, and git ignores it. Build again: without it the game runs and knows nothing of Steam.
4. Make a depot for Windows. Under Installation, set the start option to `Fresh Paint.exe`.
5. Achievements: one for each line of `DEEDS` in `public/deeds.js`, with its name in capitals and `_` for `-`: `FIRST_RUN`,
   `SPEED_100`. Each needs two pictures of 256 pixels. Then publish the changes, or the game cannot see them.
6. Steam Auto-Cloud: root `WinAppDataRoaming`, folder `Fresh Paint/save`, pattern `player.json`. For Linux `LinuxXdgConfigHome` and the same folder.
7. Rich presence: upload `steam/presence.vdf`.
8. Make a second Steam account that may only upload builds. Never put a password in this repository.
9. Answer the questions about AI, because the songs were made with Suno, and check that your plan there allows selling them. The game also has to
   name swisstopo, BEV, IGN, Natural Resources Canada, OpenStreetMap, Overture Maps, Meta and WRI, and Copernicus, as `public/credits.js` does.

**To send a version,** raise `version` in `package.json`, build it, and:

```sh
STEAM_DEPOT_WINDOWS=<number> STEAM_USER=<build account> node steam/upload.js
```

It writes what Steam's upload program needs and prints the command that sends it. The program, `steamcmd`, is part of the SDK. The version goes to
the branch `beta`, which you make on the partner site. Only a click there gives it to everybody.

**Linux and the Steam Deck:** release Windows first, because Steam runs it on both. A Linux version of its own has not been tried inside
Steam. Its start option should have `--ozone-platform=x11`, or the overlay cannot find the window. **Mac:** Apple's own computers refuse
programs that are not signed, which needs a Mac and an Apple account.

## How it works

- `main.js` opens the window and does what a page may not. `preload.cjs` is all of it that the page can see, as `window.desktop`.
  On the web that does not exist, so the game asks with `globalThis.desktop?.`
- `files.js` hands out the game's files under `freshpaint://game`. What the browser saves belongs to that address, so it may never change.
- `save.js` keeps what a player has done in one file, and `photos.js` puts photos where pictures go.
- `lan.js` and `host.js` are for skiing together on one network. A page like this one may only talk to its own computer or to a secure server.
  So somebody else's mountain is reached through a small relay on this computer.
- `steam.js` is the only file that knows about Steam. `natives.cjs` fetches the library that it needs while the game is being packed.
- `steam/` has what the upload needs.

| `window.desktop` | |
| --- | --- |
| `version`, `platform` | |
| `server()` | where the others are: `wss://..`, or `ws://..` on this computer |
| `store.getItem(key)`, `store.setItem(key, text)` | like `localStorage`, 256 000 characters in all |
| `savePhoto(bytes)` | PNG or JPEG. Gives the path of the file. `showPhoto()` opens its folder |
| `fullscreen(on)` | gives whether it is on. `fullscreen()` only asks, and `onFullscreen(f)` hears of F11 |
| `flags({ uncapped, overlay })` | from the next start on. Gives all of them |
| `host.start()`, `host.stop()` | opens this computer for the network. Gives `{ addresses, why }`. Windows asks about the firewall once |
| `join(address)` | gives `''`, or a sentence that says why it did not work. `join('')` goes back |
| `deed(id)`, `presence(text)` | for Steam. Use `deed` from `public/deeds.js`, which also remembers it |
| `quit()` | |

Electron brings out a new version every eight weeks and looks after three of them. Raise it once for every release, and run the smoke test.
