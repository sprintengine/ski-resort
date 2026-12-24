# Fresh Paint

A mountain made of brush strokes, and a day to ski it with your friends.

You start at the top at 8:00. Pick a run: Watercolour is the easy one, Vermilion has the jumps, and India Ink
is steep. Or leave them all behind and find your own way down. Take the lift back up as often as you like, but
the last chair goes at 16:30. After that you have one run left.

## Play

```sh
npm install
npm start
```

Then open <http://localhost:8080>. **Start a group** gives you a code. Friends type it in on the first screen, or
open your link. Everyone in a group skis the same mountain at the same time of day. If you set off alone, **Play
with friends** starts a group at any time.

To let other computers reach the game, start it with `HOST=0.0.0.0 npm start`, or put it behind a web
server that passes WebSockets through. `PORT` changes the port.

To put it on Cloudflare, run `npm run deploy`. Each group then gets a small server of its own, and the free plan
is enough for a circle of friends. People who ski alone are not connected to anything.

| Do this | With |
| --- | --- |
| Carve on your edges | hold W, and turn with A or D |
| Slide the turn | A or D |
| Slow down in a snowplough | hold S |
| Stop hard, sideways | hold S and turn |
| Push with your poles on the flat, or climb | hold W |
| Crouch to soak up bumps, or tuck your knees in the air | hold space |
| Speed up on the far side of a bump, or hop | let go of space |
| Move the camera | the arrow keys, or drag |
| Take the lift | ski into the queue, and hold W to move up |
| Skip to the top, once you are on it | E |
| Turn the sound and music off and on | M |

On a tablet or a phone, a stick on the left steers and buttons on the right crouch and stop. Push the stick up and to
the side to carve, only to the side to slide, and down to slow down. Drag on the right to move the camera.

The camera looks down the hill by itself. If you turn it to the side, it comes back once you are moving.

A carve keeps its speed but needs room. Hold it too long or go too fast, and the edges let go. Groomed
runs are quick and quiet. Powder is slower and flies everywhere. There are cliffs out there, and deer.

## How it is painted

There is no filter over the picture. Every stroke belongs to something in the world: a patch of snow, a
branch, a sleeve or a part of the sky. The paint therefore stays where it is as you ski past it.

- `public/world.js` makes the mountain, the runs and the trees.
- `public/paint.js` draws everything as strokes, and moves the sun and the shadows.
- `public/ski.js` is how a skier moves. It draws nothing, so it can be tested by itself.
- `public/camera.js` keeps the camera uphill of you, looking down the mountain.
- `public/lines.js` finds ways down through the trees, and draws the tracks that people leave there.
- `public/skier.js` is the skier's body, and what happens when it falls.
- `public/queue.js` is the queue for the lift, and who gets on which chair.
- `public/signs.js` puts up signposts where the ways part.
- `public/village.js` builds the chalets and the lift, and `public/wildlife.js` looks after the deer.
- `public/clock.js` is the day that everyone shares.
- `public/music.js` chooses the song for the time of day.
- `public/net.js` lets friends ski together. `group.js` holds the rules of a group, `server.js` runs them on your own
  computer, and `worker.js` runs them on Cloudflare.

There is no build step. Run the tests with `npm test`.

## Credits

The sounds are public domain recordings, listed in [`public/sounds`](public/sounds/README.md).
The songs in `public/music` were made with Suno.
[three.js](https://threejs.org) draws the scene, under the licence in `public/vendor`.
