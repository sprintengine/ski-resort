# The ground of the Wengen valley

`wengen.py` makes everything in `public/wengen` from open data. `public/unpack.js` reads it, in a browser, in a worker or in Node.

```js
import { unpack, unpackFar } from './unpack.js'
const chunk = await unpack(await (await fetch('wengen/11_10.bin')).arrayBuffer(), 11, 10)
const { near, rim } = await unpackFar(await (await fetch('wengen/far.bin')).arrayBuffer())
```

## Where things are

The map is 17.4 km from west to east and 13.8 km from north to south, cut into 34 columns and 27 rows of chunks of 512 m. The columns
count from -9 to 24, because the map grew to the west after the first ones had their names. The columns before 0 have only the rows 0 to
23, because nobody can get to the corner that is left out.

- In the game x is east and z is south, in metres: x = E - 2640501 and z = 1158011 - N, where E and N are Swiss coordinates (LV95).
- Heights are metres above the sea, less 1200. The valley floor is therefore below zero.
- The chunk in column c and row r begins at x = -6400 + 512 c and z = -6912 + 512 r. Kleine Scheidegg is in chunk 11_10.
- Height i of a row stands 2 i metres from the west edge of its chunk, for i from 0 to 255. The next height belongs to the next chunk.

## `<column>_<row>.bin`

The file is one zlib stream, which is what `new DecompressionStream('deflate')` unpacks. All numbers are little-endian. After it is
unpacked, it holds these parts, one straight after the other.

| Bytes | What |
| --- | --- |
| 4 | the number 0x32434757 |
| 2 | heights along a side, with the edge: 264 |
| 2 | cover along a side: 256 |
| 4 | the lowest height, as a float |
| 4 | the size of a step of height in metres, as a float: 1/32 |
| 2 | how many trees there are (T) |
| 2 | how many houses there are (B) |
| 12 | zeros |
| 264 x 264 | the low byte of every height |
| 264 x 264 | the high byte of every height |
| 256 x 256 | the cover, one byte each |
| 2 T | x of every tree, in 1/128 m from the west edge |
| 2 T | z of every tree, in 1/128 m from the north edge |
| T | the height of every tree, in 1/4 m |
| T | the kind of every tree: 0 is a conifer, 1 is a tree that has lost its leaves |
| 16 B | the houses |

**Heights.** Rows go from north to south, and each row from west to east. There are 4 more heights on every side, which are the same as
those of the neighbours, so height (0, 0) of the chunk itself is at column 4 and row 4. The two bytes of a height make a number v. The
number d = (v >> 1) ^ -(v & 1) is how far the height is, in steps, from left + up - (left and up), where a neighbour outside the
grid counts as 0. The height is the lowest height plus the number of steps times the size of a step.

**Cover.** 0 open snow, 1 piste, 2 forest, 3 bare rock, 4 water, 5 building, 6 road, 7 railway, 8 scree, 9 glacier. Scree and glacier
usually lie under snow in winter.

**Trees** are in a random order. A game that draws only the first half of them still draws the whole wood, only thinner.

**Houses** are 8 numbers of 2 bytes each: x and z of the middle in 1/128 m from the west and north edges, width and depth in 1/64 m, the
turn (65536 is a full circle), the ground at the middle in steps above the lowest height, the height of the house in 1/16 m, and its
kind. The kinds are 0 a house, 1 a station of a railway or a lift, 2 a church, 3 a hotel, 4 a barn or a shed. The width lies along (cos a, -sin a) in x and
z, which is how three.js turns a box about y by the angle a. The heights of houses come from the number of floors where the map has
it, and are a guess from the size and the kind of the house where it does not.

## `far.bin`

One zlib stream again. It begins with the number 0x32464757 and 4 zeros. Then come the heads of two maps, 24 bytes each, and zeros up to
byte 64. A head is the number of columns and of rows (2 bytes each), and then five floats: x and z of the first height, the metres
between two heights, the lowest height, and the size of a step. After byte 64 each map has its heights and then its cover, written like
those of a chunk but without any edge.

- The first map is the valley at 16 m, 1088 x 864. Its samples stand on the samples of the chunks. Named peaks keep their real height.
- The second is 32 by 26.6 km at 64 m, 500 x 416, with the valley in the middle. Its cover outside the valley is only a guess from
  how high and how steep the land is.

## `area.json`

- `base`, `chunk`, `cell`, `west`, `north` and `rows` are the numbers above. `first` is the first column, `columns` is the number after
  the last one, and `deep` is how many rows the columns before 0 have. `west` is where column 0 begins. `start` is a place to begin, with `yaw`, for which
  (sin yaw, cos yaw) in x and z is the way that a skier faces.
- `runs`: `number`, `name`, `colour` (blue, red or black) and `points`, each [x, z, half the width], in the direction of skiing and
  about 6 m apart. A run that has no number or name on the map has an empty one here.
- `lifts`: `kind` (chair, gondola, cable or drag), `name`, `seats` in a cabin or on a chair, and `points` from the bottom to the top, each
  [x, y, z, h]. The first and the last are the stations, the ones between them are pylons, y is the ground and h is how high the rope
  is above it. Where the pylons stand comes from the map. How tall they are is worked out, so that the rope clears the ground. A few
  drag lifts had no pylons on the map, and these have been added.
- `rail`: `stations` (`name`, `x`, `y`, `z`) and `lines` (`name`, `kind`, and `points`, each [x, y, z, t], where t is 1 in a tunnel).
- `lodges`: the houses on the tops that the game draws itself, a `lookout` or a `chalet`, with `x`, `y` and `z`.
- `places`: villages, hamlets, peaks, passes and churches, with `name`, `kind`, `x`, `y` and `z`.

## `ways.json`

`ways.js` makes this file from the chunks, `area.json` and `far.bin`. The game could work it out by itself, but it only has the coarse
map at the start, which is some metres wrong round a station, and everybody has to find a queue in the same place.

- `queues`: for each lift with chairs, cabins or bars that follow one another, by its kind and the place of its low end. `pts` are the
  middle of the queue from the seat outwards, `mouth` says at which of them you ski in, and past that they are the way that strangers
  come down. `pads` are the places where the snow has to be even: middle, size and turn, the height `y` there, how fast it rises
  towards x and z (`gx`, `gz`), and how wide the edge is (`rim`).
- `offs`: for each end where people get off, how they get to where they can choose. The way ends at `to` with the skis pointing along
  `yaw`. `gaze` is the way to look, from `look` metres on, and after `clear` metres they may turn off it. An end may be changed by hand
  here for a try, but a test compares the file with what the tool makes.

## `roads.bin`

`roads.js` makes this file from the cover of the chunks, `area.json` and `far.bin`. It is one zlib stream of JSON, which `readRoads` in
`public/roads.js` reads. The game lays the roads into the ground as it loads it, so the chunks themselves do not change.

- `roads`: half the width in 1/10 m, then three lists, x and z in 1/8 m and the height in 1/16 m, and a number that is the sum of 1 for a
  bridge, 2 for a link that is not on the map, and 4 for a road that is on a route. Each list has its first value and then how far each
  one is from the last. The points are about 6 m apart, and 2 m on a road that crosses rails. The heights are those of the survey without its bumps, never more than a metre off.
- `routes`: how to ski on from the end of a run, or from a station, to a station or a lift: its name in `to`, its `kind`, how `long` the way
  is in metres, and its `points`, a list of x and one of z like those of a road. No route climbs more than 15 m in all.

The roads in the cover are cells of 2 m. The script thins them to lines, joins them where a run, a railway or a house was drawn over them,
and joins them to the runs and the queues. It leaves out whatever is far from every village, lift and run, and what would have to be cut
into a steep slope. Two ways that the map does not show are written down in `LINKS`. It lists the places that it finds no way to.

## `village.bin`

`village.js` makes this file from the chunks, `area.json`, `ways.json` and `roads.bin`. It is one zlib stream of JSON, which `readVillage` in `public/houses.js`
reads. The game loads it at the start, so that every village can be seen from across the valley.

- `houses`: the houses of the chunks, turned so that the front looks down into the valley, with a base that reaches the ground on every
  side. The stations are left out, because the lifts and the railway build them. A house that stands on a run, on a road, in another
  house or where people queue is moved by up to 3 m or made a little smaller, and left out if that does not help. There are ten lists, one for each number of a house: x, z, the ground at the middle, how much higher `far.bin` is there,
  how far down the base goes, width, depth, the height of the walls, the turn and the kind.
- `poles`: x and z in 1/8 m, and the colour (0 is blue, 1 is red, 2 is black, 3 is a stake beside a road). They stand every 33 m
  down both edges of the runs. Where runs lie side by side, only the outer edges have any. The stakes stand every 25 m along the routes.
- `signs`: a signpost for every top of a lift and for every place where one run leaves another. Each has a place, a turn, and a row for
  each run with its number, its name and the way that its arrow points (-1 is left, 0 is ahead, 1 is right). A run that has neither a
  number nor a name on the map is not on any sign. The signs in the villages have a row for each station or lift instead, with its name, its
  `kind` (rail, cable, gondola, chair or drag) and how `long` the way to it is.

Whenever the chunks, `area.json`, `ways.js` or anything that stands at a lift have changed, run all of them in this order, because each one
reads what the ones before it have written:

    node tools/ways.js && node tools/roads.js && node tools/village.js && node tools/cliffs.js && node tools/courses.js

With `--dry` the first one only says what it would do.

## `cliffs.json`

`node tools/cliffs.js` makes this file in a few seconds. It lets somebody slide down the hill from every 6 m of the edge of every run, and
notes where they come to a wall that kills. `public/ropes.js` puts it up. Without the file there are no ropes.

- `ropes` are lists `[x, z, x, z, ..]`, one pole at each place. The cliff is on the side of (-dz, dx).
- `signs` are `[x, z, yaw]`, where yaw is the way towards the cliff.

Run it again, after `village.js`, whenever the chunks, the runs, the lifts, the houses or the signs have changed. A test fails until you do.

## Making it again

Run `python3 -I tools/wengen.py <folder> [where to put it]`. It needs numpy, scipy and Pillow, about 3 GB of memory and two minutes. The folder holds

- `tiles/<E>-<N>.tif`: swissALTI3D at 2 m, one for each square kilometre from E 2629 to 2646 and N 1151 to 1164,
- `rim/E007.tif` and `rim/E008.tif`: the Copernicus GLO-30 squares that begin at 46° N, 7° E and 8° E,
- `osm/`: answers of the Overpass API with `out geom` (`valley.json` has the runs, lifts, railways and villages, `pistes.json` the
  relations of runs, `land.json` woods, rock, scree, ice and water, `build.json` buildings, `ways.json` roads), and with `out body`
  (`pylons.json` the nodes of the lifts, `nodes.json` stations, peaks and passes).

The script keeps the trees of the chunks that are already in the folder that it writes to, except those that a run has reached. A small
change to a run therefore changes only the chunks that it goes through. To plant every wood again, empty that folder first.

What it does to the ground, apart from levelling the runs:

- Where a run drops into a ditch and climbs out again within 60 m, snow fills the ditch if there is a stream in it or if it is more than
  4 m deep. The script lists the hollows that it leaves.
- Where the railway crosses a run on a bridge or in a tunnel, the run passes at least 4 m under or over the rails. On the level, the rails
  meet the snow.
- A run that comes down under the rope of a cable car, into the house at its foot, ends in front of that house.
- Each house is one box round its outline. A big building with wings at Mürren is cut into parts of at most 16 m, so that each part follows
  the slope and has its own roof.
- A house is left out if it stands on a run or where a lift ends, because the game builds its own stations. A house under a rope is made
  lower, or left out, so that there are 7 m from the rope to the roof.

## Sources

- Heights: [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d), © swisstopo.
- Runs, lifts, railways, woods, rock, water, buildings, roads and names: © [OpenStreetMap](https://www.openstreetmap.org/copyright)
  contributors, under the Open Database Licence.
- The land round the map: Copernicus GLO-30. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under
  COPERNICUS by the European Union and ESA; all rights reserved.

## Timed runs

`node tools/courses.js` lays out the gates, the signs and the speed traps of every mountain and writes `public/courses.js`. It reads the runs in
`area.json`, the heights, the woods and the houses. Run it again after the map of a place has changed.
