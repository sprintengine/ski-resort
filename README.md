# Fresh Paint

A mountain made of brush strokes, and a day to ski it with your friends.

First you choose a mountain on a small model of them, which you can turn round. Press one and it comes close, with the names of the places
where a day can begin. The runs that you can ski to from the chosen place light up in their colours. Press it again, or **Ski from
here**, to fly there. Escape goes back to all of the mountains, and B does so on a game pad. The game remembers the last place. On Fresh Paint Mountain you start at the top at 8:00. Pick a run: Watercolour is the easy one. Vermilion has the jumps, two steep pitches and some
tight turns. India Ink drops down four pitches of more than 30 degrees, one of them full of bumps. Palette Knife is a short
cut off Vermilion, along a narrow shelf over a cliff. Or leave them all behind and find your own way down. Take the lift back up as often as you like, but
the last chair goes at 16:30. After that you have one run left.

## Play

```sh
npm install
npm start
```

Then open <http://localhost:8080>. **Ski alone** runs only on your own computer. **Ski together**
puts you on the one mountain that everyone else is on, at the same time of day. Every player has their name over
their head, and an arrow at the edge of the screen points to the ones you cannot see. There is room for 16.

In the desktop game, **Ski together** in the menu also opens your mountain to the others on your network, or joins theirs. The same
page is on the title, under **Whom to ski with**. In a browser one person has to run `npm run host` for that. It shows the address that everybody
opens in a browser. The others install nothing. If nobody else can open it, let Node through the firewall of that computer.
Any laptop is fast enough, and a network cable helps more than a fast computer does. On the internet, put the game behind a
web server that passes WebSockets through. `PORT` changes the port.

The game is on <https://freshpaint.gamedog.dev>. To put a copy on your own Cloudflare account, change `routes` in
`wrangler.jsonc` to your own domain or take it out, and run `npm run deploy`. One small server then joins up the people who
ski together, and sleeps when there are none. Anyone who has the address can join them.

| Do this | With |
| --- | --- |
| Carve on your edges | tap A or D |
| Make a long carve | hold W, and turn with A or D |
| Skid | keep holding A or D |
| Flick the tails round to one side | tap A or D twice |
| Slow down in a snowplough | hold S |
| Stop hard, sideways | hold S and turn, or tap S twice |
| Push with your poles, kick off from your skis, or climb | hold W when you are slow |
| Press forward and go faster | hold W when you are fast |
| Crouch to soak up bumps, or tuck your knees in the air | hold space |
| Speed up on the far side of a bump, or hop | let go of space |
| Do a trick in the air | press space again, see [Tricks](#tricks) |
| Move the camera | the arrow keys, or drag |
| Take the lift | ski into the queue, and hold W to move up |
| Skip to the top, once you are on it | E |
| Open the map, to see where you are or to go somewhere else | M |
| Turn the sound and music off and on | N |
| Stop, change the settings, or go back to where you started | Escape, or the Menu button |

On a tablet or a phone, a stick on the left steers and a button on the right crouches. Push the stick a
little to the side to carve, further to skid, up to use your poles, and down to stop. Two quick
pushes to the same side flick the tails round, and two quick pulls down stop you sideways. Drag on the right to move the camera.

A game pad works from the title onwards. Press any of its buttons to begin.

| Do this | With a game pad |
| --- | --- |
| Steer, push with your poles and stop | the left stick, as on a tablet, or the cross |
| Push on, or slow down | the right trigger, or the left one |
| Crouch, and let go to jump | the lowest button or the left one (A or X on many pads) |
| Get up, or skip to the top of a lift | the same buttons |
| Flick the tails round | the right button (B on many pads). With the stick in the middle it swaps sides each time |
| Do a trick in the air | the lowest button again, the right button or a bumper, see [Tricks](#tricks) |
| Move the camera, or turn the model | the right stick |
| Choose from a list | the left stick or the cross, and then the lowest button |
| Ski with the others | the highest button (Y on many pads) |
| Open the map | View, Share or minus |
| Choose a place on the map, and go there | the left stick or the cross, and then the lowest button. The triggers bring it nearer |
| Go back to the last lift top from the map | the highest button |
| Turn the sound and music off and on | press the right stick |
| Open and close the menu | Menu, Options or plus |
| Go to the next page of the settings | the buttons over the triggers |

On the map, a triangle is the top of a lift, a square is a station and a dot is a place to start. Click or tap one, or go from one to the
next with the arrow keys, and **Ski from here** takes you there. Your friends are on it as well. Zoom with the wheel, two fingers or + and -.
The way back to the top of the last lift that you took is on the map and in the menu.

When you ski alone, the menu stops the world. When you ski together, the others ski on. The settings are in it and on the title:
how the picture is drawn, how loud everything is, how the camera turns, and which key does what. They are kept in the browser.
The frame limit goes as high as your screen does, because a browser draws no more often than that.

A browser holds the sound back until you click or press a key once.

The first time that you ski, short lessons show these moves one at a time, with the control that you are using. Each one goes once
you have made the move. The cross on them puts them away, and so does Menu, Options or plus on a game pad. The settings can
show them again, and so does an address with `?lessons` in it.

The camera looks along the run by itself, and down the hill beside it. If you turn it to the side, it comes back once you are moving.

Turning moves only your skis, and the snow does the rest. On your edges you curve cleanly, but you need room, and more
of it the faster you go. Turn further than that and the edges let go: the skis swing across, and you skid on the way
you were going. When you are slow, you lean forward and swing the tails round. Groomed
runs are quick and quiet. Beside them the snow is deep: you sink in to your knees, float up as you go faster, and swing round in long soft
turns, because there is nothing for an edge to hold on to. There are cliffs out there, and deer.
Skis do not hold on bare rock, and nobody can climb a wall.

A few metres of rock only throw you, but nobody lives through a fall down more than 22 m of it. You then choose between the top of the last
lift and any other place on the map. Yellow and black ropes hang where a run goes close by such a wall. They stop you when you are slow, and
at speed you go through them. Further out there is only a sign, and a red edge at the top of the screen when you are heading for a cliff.

On the steep pitches, flick from side to side and hold the second tap to brake, or hold one long skid after another. The
blue-grey patches are ice. Go straight over them. If you turn or brake there your skis slip away, and you have a second to
straighten up before you fall.

## Tricks

Crouch, let go two to four metres before the lip of a jump, and press again in the air. Then steer.

| In the air | Keys | Game pad | Touch |
| --- | --- | --- | --- |
| Flip or spin | hold space, and steer | hold A, and steer | hold Trick, and steer |
| Grab a ski | hold shift, and steer | hold B, and steer | hold Grab, and steer |
| Strike a shape | hold Q, and steer | hold a bumper, and steer | tap Grab, hold it, and steer |

| Steer | Flip or spin | Grab | Shape |
| --- | --- | --- | --- |
| nowhere | Safety | Safety | Spread eagle |
| back | Back flip | Tail | Backscratcher |
| forward | Front flip | Nose | Daffy |
| left | Left 180, 360, 540, 720 | Mute | Spread eagle |
| right | Right 180, 360, 540, 720 | Japan | Spread eagle |
| back and to the side | Rodeo 540, cork 720 | Stalefish | Backscratcher |
| forward and to the side | Misty 540 or 720 | Truck driver | Daffy |

A turn goes on for as long as you hold the button, so let go of it once you are round, or it takes you over again if there is air
for it. If you let go early you still come round, but more slowly, so begin early. While you hold a
grab, the turn that you are in goes on until it is round. Every flip, a spin, and each different grab or shape in one jump counts as
a trick, and two of them make the jump worth twice as much, three of them three times, up to five times. The points are yours once
you have landed. If you come down crooked you only keep half of them, and if you fall they are all gone.
The menu has the whole list, with the keys that you have chosen.

## How it is painted

There is no filter over the picture. Every stroke belongs to something in the world: a patch of snow, a
branch, a sleeve or a part of the sky. The paint therefore stays where it is as you ski past it.

- `public/start.js` shows the title and then the model of the mountains, and loads the game once you have chosen one from
  `public/areas.js`. `public/carve.js` works out the shape of the model, `public/relief.js` paints it, and `public/model.js` turns it
  and flies into it. An address that ends in `?area=wengen` skips the model, and `&from=murren` says where to start. The game shows the
  same model as its map. `public/picker.js` has the words round the model, and `public/facts.json` the numbers in them. Run
  `node tools/facts.js` when the runs, the lifts or the places to start have changed. `public/loading.js` tells the bar how far the game is.
- `public/credits.js` names whoever has to be named, and `public/company.js` is the page of the desktop game for skiing on one network.
- `public/world.js` makes the mountain, the runs and the trees.
- `public/maker.js` runs all of that in a worker, so that the page never stands still, and `public/maps.js` makes the pictures that
  the painter needs.
- `public/touch.js` is the stick for a thumb, and `public/pads.js` does the same for a game pad and moves through the menus with it.
- `public/settings.js` keeps what a player has chosen. Any part of the game adds its own options with `settings.add` and listens with
  `settings.on`, and `public/menu.js` shows them. `public/options.js` has those that are there from the start.
- `public/keys.js` turns the key that was pressed into the one that the game was made with, so only it knows that a key has moved.
  A new key is added with `action`.
- `public/pace.js` decides when a picture is drawn, and how sharp it is.
- `public/lessons.js` knows the first lessons and when each one has been done, and `public/teacher.js` draws them.
- `public/stream.js` keeps 4 km of ground ready round you in a place that is too big to load at once. `public/chunks.js` is the
  worker that fetches it in pieces from `public/wengen`, and `public/unpack.js` reads them.
- `public/paint.js` draws everything as strokes, and moves the sun and the shadows.
- `public/quality.js` lists how rich the picture can be, and decides when it gets less sharp because frames come late. The menu
  chooses one, and an address with `&quality=ultra` or `&strokes=coarse` does so for one visit. `public/blocks.js` knows where loose rocks lie.
- `public/ski.js` is how a skier moves. It draws nothing, so it can be tested by itself.
- `public/tricks.js` knows the tricks: how the body holds each one, what it is called and what it is worth. `moves()` gives them as a
  list. `public/score.js` shows them and adds them up, and `onTrick` and `onJump` in it tell whoever wants to know about each one.
- `public/camera.js` keeps the camera behind you, and `public/along.js` finds the way that the run goes, which is where it looks.
- `public/lines.js` finds ways down through the trees, and draws the tracks that people leave there.
- `public/skier.js` stands you and your friends on the snow, and knows what happens in a fall. The body itself is not made of strokes:
  `public/body.js` has its shape, `public/riders.js` its poses, `public/cloth.js` how it is lit, and `public/loadout.js` its colours.
  Everybody else on the mountain is that same body, drawn in one go by `riders` in `paint.js`.
- `public/queue.js` is the queue for the lift, and who gets on which chair.
- `public/signs.js` puts up signposts where the ways part.
- `public/village.js` builds the chalets and the lift, and `public/wildlife.js` looks after the deer.
- `public/rides.js` runs the lifts, cable cars and trains of an area. `public/ropeway.js` and `public/railway.js` work out where they are
  at any time, and `public/machines.js` builds them.
- `public/places.js` lists the places on the map that you can go to, and `public/journey.js` has the card for the one that you chose and
  the choice after a cliff. `map.knows` in `public/model.js` can hide a place.
- `public/ropes.js` hangs the ropes and the warning signs in front of the cliffs. `tools/cliffs.js` finds where they are needed.
- `public/clock.js` is the day that everyone shares.
- `public/music.js` chooses the song for the time of day.
- `public/flags.js` names the bits in which friends tell each other what they are doing.
- `public/net.js` lets friends ski together. `group.js` holds the rules of a group, `server.js` runs them on your own
  computer, and `worker.js` runs them on Cloudflare.

- `public/deeds.js` remembers what somebody has done for the first time, for Steam's achievements.
- [`desktop`](desktop/README.md) makes a program of its own out of the game, for Steam.

There is no build step on the web. Run the tests with `npm test`.

## Credits

The sounds are public domain recordings, listed in [`public/sounds`](public/sounds/README.md).
The songs in `public/music` were made with Suno.
The ground of the Wengen valley comes from [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d) (© swisstopo).
Its runs, lifts, railways, woods and houses come from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap
contributors, ODbL), and the land round it from Copernicus GLO-30. [`tools`](tools/README.md) says how it is made.
`tools/relief.js` makes the small model of Wengen from the same survey and map.
[three.js](https://threejs.org) draws the scene, under the licence in `public/vendor`.
