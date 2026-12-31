# How a ski area is made

An area is a real place that is made from open data: the heights of a national survey, and the runs, lifts, railways, woods and houses of
OpenStreetMap. `area.py` makes the ground in `public/<area>`, the tools in steps 7 to 9 add what stands on it, and one small file in `tools/areas` says what is special about each area.
This page is the way from an empty folder to a new area, and after that it describes the files.

## From start to finish

You need Python with numpy, scipy and Pillow, and for an area like St. Anton also pmtiles, pyarrow, shapely and rasterio. You need Node, 3 GB of memory and 5 GB of room on a disk. Keep the folder with the downloads
outside the repository. `<area>` is a short name in small letters, such as `wengen`.

1. **Choose the land.** Look at the runs and the lifts on a map, and choose a rectangle round them. Every chunk is a square of 512 m, and
   1000 chunks take about 45 MB. That is as much as an area should have. Leave out a hill that nobody can ski to, if it needs a lot of
   land. A lift, a station or a run that people use must be at least 60 m from the edge.
2. **Write the settings** in `tools/areas/<area>.py`. Begin with `grid`, `middle`, `columns` and `rows`. The top of `area.py` lists all of the
   settings and what they do, and `areas/wengen.py` is an example. The middle has to be two odd numbers, and the script says so if the
   rectangle comes too near to the edge of the squares of the survey.
3. **Download** with `python3 -I tools/area.py fetch <area> <folder>`. It fetches only what is not there yet, so you can run it again
   when a server was busy, and it says what is missing. To ask OpenStreetMap again, delete the answers in `<folder>/osm` first. Please
   do that seldom, because the servers belong to everybody.
4. **Add the railways** to the settings, with the stations in the order in which a train comes through them, as the map writes them.
   `<folder>/osm/nodes.json` has the names, and the tracks in `valley.json` have the numbers for `refs`.
5. **Make it** with `python3 -I tools/area.py make <area> <folder>`. It takes two minutes and says a lot. Read all of it, because it is
   where most mistakes can be seen. The next part says what to look for.
6. **Tell the game** in `tools/areas/<area>.json`, as in the next part, and run `node tools/resorts.js`. `west` and `north` are in `area.json`. Give
   it `hidden: true` until it is ready for everybody, so that only an address with `?area=<area>` finds it. The older areas are written down
   in `public/areas.js` itself.
7. **Put the trees and the streams where they are**, for an area in Switzerland, with `python3 -I tools/scenery.py fetch <area> <folder>` and then `make` in place of
   `fetch`. See below. It has to be done again after every time that the area has been made.
   For an area with a glacier in `tools/glacier.js`, run `node tools/glacier.js <area>` now. For Everest, run `node tools/ridge.js everest` and then `node tools/icefall.js everest`. See below.
   Run `node tools/facts.js` again after that.
8. **Fetch the real buildings** with `python3 -I tools/area.py buildings <area> <folder>`. It takes about a minute and needs pyarrow and shapely. It
   does not need what `make` has made, and only has to be done again to get a newer map. `flat` in the settings names the places where flat
   roofs are usual, such as a town of apartment blocks. See below.
9. **Fit what stands on the ground**, in this order, because each of them reads what the ones before have made. Do this after every time
   that the area has been made:
   `node tools/ways.js <area> && node tools/roads.js <area> && node tools/village.js <area> && node tools/cliffs.js <area>`
   Then run `node tools/marked.js <area>`, which marks a way down from every lift that ends where no run begins. It says where it found none.
   Then fill the woods with `python3 -I tools/woods.py fetch <area> <folder>` and `make` in place of `fetch`. It comes last, because it keeps
   trees out of the queues, the roads and the ways to the lifts. See below.
10. **Make the small copy** with `node tools/relief.js <area> <folder>`, which writes `public/relief/<area>.json`. It is the map that opens
   while you ski, and the mountain that you choose the area from. It needs `relief` in the settings and `model` in the small file.
   Say where it is on the globe with `globe` there, as its longitude and latitude, and then run `python3 -I tools/globe.py places`,
   which needs no downloads.
11. **Choose the places to start**, and the timed runs and speed traps if the ones that the tool finds are not good enough. Then run
   `node tools/courses.js <area> && node tools/drops.js <area> && node tools/facts.js <area>`.
12. **Give it things to find** in `public/<area>/extra.json`, as in the next part, and run `node tools/without.js <area>` and
   `node tools/resorts.js`. A plain resort needs none of it. People and jobs go into `people.js` and `jobs.js` in `public`, pubs into `pubs.js` and
   lit runs into `night.js`.
13. **Give it its landmarks**, as `landmarks` in the same `extra.json` or in `public/landmarks.js`. `python3 -I tools/landmarks.py list <area>`
   prints what the map knows, see below.
14. **Build its snow parks**, if the real place has any, with `node tools/parks.js <area>`. See [Snow parks](#snow-parks). It has to be done again after every time that
   the area has been made.
15. **Check the area**, as below.

## The small file of a resort

`tools/areas/<area>.json` is all that has to be written by hand for a plain resort. Only the tools read it. The name of the area is made of small letters and
digits.

```json
{
  "area": {
    "name": "Vail", "where": "Colorado, USA", "globe": [-106.36, 39.62], "west": -5120, "north": -5120,
    "model": { "x": -5120, "z": -5120, "size": 10240, "turned": true },
    "summit": "top", "peaks": [{ "name": "Vail Mountain", "x": 0, "z": 0 }],
    "starts": [{ "id": "top", "name": "Eagle's Nest", "x": 10, "z": 20, "yaw": 0.5 }]
  },
  "known": { "name": "Vail Mountain", "height": 3527 },
  "courses": [{ "id": "born-free", "name": "Born Free", "runs": [12, 14] }],
  "traps": [{ "id": "born-free", "name": "Born Free", "runs": [12], "at": 560 }]
}
```

- `area` is an entry of `public/areas.js`, without `size`, `cell` and `data`. `summit` is one of the `starts`.
- `known` is a station or a place of `area.json` and how high it really is. A test holds the map against it. It has to be right to 4 m, or to `within` metres. A spot
  that is not on the map has its `x` and `z` here.
- `treeless` is for a resort above the last trees, or where none grow.
- `courses` and `traps` have the shape of the lists in `tools/courses.js`, where `runs` are places in the list of `area.json`. Leave them out, and the
  tool lays out up to 8 runs and 4 traps by itself. An empty list means none.

`public/<area>/extra.json` is for whoever skis there. All of it may be left out, and so may the file.

- `herds`: `kind` (ibex, chamois or deer), `x` and `z`, on open ground 40 to 200 m from a run.
- `hidden`: `spots`, the easels to find, each with `id`, `name`, `x` and `z`, and `without`, what nobody can get to, which `tools/without.js` writes.
  A `fact` is a short line that is said when somebody finds it.
- `landmarks`: what stands there to be seen, as in `public/landmarks.js`: `id`, `kind`, `x`, `z` and, for most of them, `yaw`.
  A `guide` is a post whose `arms` point `to` a place, with the words for it in `SIGNPOSTS` of `public/text.js`. A `hotel` is one that is seen from across
  the valley, such as the Chateau at Lake Louise: `reach` is how many metres away it is still drawn, and each of its `wings` is a line down the middle
  of its roof in metres from `x` and `z`, then how wide and how high it is. Its outline is that of the map, and its heights are estimates.
- `challenges`: the pages of the sketchbook, in the shape of those in `public/challenges.js`, with the `spots` and `peaks` that they are about.

`tools/resorts.js` writes `public/resorts.js`, and `courses.js` beside `server.js`. Never change these two by hand. After a conflict in one of them,
run the tool again.

## Snow parks

`parks.json` in this folder lists the parks of every area, and `node tools/parks.js <area>` makes `public/<area>/parks.json` from it. An area without a park has no entry and no file. To add one:

1. Find out where the real park is and what is in it. OpenStreetMap often has its outline, as `piste:type=snow_park`, and the page of the resort says the rest.
   Jumps that are built of earth show in the heights as mounds of 1 to 4 m in a row.
2. Add it to the list with its `name`, without any sponsor, and its `lines`. A line goes straight down the hill `from` one place `to` another, in the metres of the game: x to the
   east and z to the south. `hard` is its colour, and `put` names what stands on it, from the top: `S`, `M`, `L` and `XL` are jumps, and `box`, `floor`, `kink`, `rail`,
   `down` and `rainbow` are things to slide on. With a `+` between them they stand side by side. `L@118` puts the lip of a jump 118 m down the line, where the real mound is. For a
   halfpipe there is `pipe` instead, which is the height of its walls in metres.
3. Run the tool. It says how steep each line is and what is in the way: a house or a pylon, a run, or too little room. 10 to 18 degrees are good. Move the line until nothing stands on it.
4. `AREAS=<area> npm test -- parks` skis down every line, over every jump, along every rail and through every halfpipe. Nothing has to be added to the tests.

## What usually needs a hand

The map was not made for a game, so every area has some of these. The settings are the place to put them right.

- **Railways that do not join up**, or a station that is not found. The script says so. Compare the name with `nodes.json`.
- **Names of races and sponsors.** Look through `name` in the runs, the lifts and the places of `area.json`, and add what must not be shown
  to `forget` or `nameless`.
- **Names that say nothing.** A lift that is only a number, or a run that has its number twice. `renamed` gives a lift another name, by its name or by
  `(kind, name)` where two have the same, and `renumbered` gives a run another number and name. When a run is called something else, add its old
  name to `WERE` in `public/explore.js`, so that nobody loses what they have skied.
- **Runs that nobody grooms or that are closed.** They often say so in their name. Add the word to `not_groomed`.
- **Hollows in runs.** The script lists where a run drops and climbs again. Up to 3 m is a roll in the ground. More than that is often
  a stream or a road that the survey saw, or a line on the map that is some metres beside the real run.
- **Runs that are too steep.** `test/pistes.test.js` finds every place on a run that is steeper than 45 degrees over 8 m. Off the runs,
  people fall where it is steeper than 50 degrees.
- **Lifts with too few pylons.** The script says how many it added and how tall the tallest is. A gondola with a pylon of 26 m
  has probably lost some on the map.
- **Lifts that end too near to each other**, so that their queues cross, and lifts that stand twice in the map. `test/rides.test.js` finds
  them. Leave one of them out with `left_out`.
- **Big buildings on steep ground**, which stand on a high wall of stone. Set `wings` to cut them into parts.
- **Lifts that share a house.** The game builds one for each, so `moved` puts their ends beside each other.
- **Runs that no lift goes to any more**, because a new lift ends lower than the old one. `begins` leaves out what is above.
- **Groomed runs that are called ski routes.** They are often the only link between two parts of a resort, so look at them before you leave
  them out with `not_groomed`.
- **Trees on roads and houses.** The satellite pictures may lie some metres off. Try which `canopy_off` puts the fewest trees there.
- **A gondola with a stop half way**, which is two lifts that meet in one house. `tools/ways.js` lists the lifts whose queue has no room. `moved`
  sets the end of one 40 to 60 m up its rope.
- **A pylon in the middle of a run.** `no_pylon` takes it away, and a lift that crosses a whole valley may need taller ones with `tallest`.
- **Runs that begin under the wheel of a lift**, where people get stuck. `begins` leaves out the first 20 m or so.
- **Holes in the survey**, which `make` shows as a deep hollow in a run. `pits` fills them.
- **A funicular that people change on half way.** Give it to the settings twice, with `part` 0 and 1.
- **Chutes that nobody grooms.** Whistler has a hundred. `wild` leaves them as open snow.
- **Woods that never end.** `grove` thins them, so that the game can draw them.
- **Tops without a house.** Add one to `lodges`, where the snow is level and clear of the runs and lifts.

## Checks before it goes live

- `AREAS=<area> npm test` rides every lift and every train of the area and skis every run. Nothing has to be added to the tests: `test/run.js` finds
  the area on the list and starts each test that goes through the areas once more. `npm test` does it for all of them.
- Look at it in a browser: each village, each top and the valley, by day and at night. Stand at every place to start, and make sure that
  nothing is in the way and that you face down a run.
- Ski the main runs, and ride a lift of each kind and a train.
- Measure how long a frame takes on the runs and in the biggest village. It has to be 16.7 ms.
- Read all names once more.
- Add the sources of a new country to the end of this page, to the README and to the credit on the map in `public/main.js` and
  `public/index.html`.

## Another country

The formulas and the survey of a country are in one class in `area.py`, and `grid` names it. `Swiss` is for Switzerland. `Utm` is for
all others: `utm32` for places near 9 degrees east, such as the Arlberg and the French Alps, and `utm10` for the west of Canada. Another zone is one more line in `GRIDS`. It takes the heights from Mapterhorn, which has the surveys of many countries, also the Swiss one. Another survey needs
the same four functions: `to` and `back` between latitude and longitude and metres east and north, `files` for where a square kilometre
can be downloaded, and `tile` for reading it. `tile` has to answer with 500 x 500 heights that stand 2 m apart, on the odd metres of the
grid. A survey with another distance between its points, or with bigger files, is brought to that in `tile`. Heights are of the bare
ground, without woods and houses. The land round the area comes from Copernicus GLO-30, which covers the whole world, and is fetched and read
for any place.

`source = 'overture'` takes the map from Overture Maps, a copy of OpenStreetMap in a public bucket, for when the servers of
OpenStreetMap are busy or cannot be reached. `overture.py` does that. `canopy` plants the trees where satellites have seen them, with `canopy.py`, and
such an area says `wood: 1` in its `area.json`, so that the game draws all of them.

| Area | Heights | Trees |
| --- | --- | --- |
| Wengen | swissALTI3D, © swisstopo | from the woods on the map |
| St. Anton | © BEV, by way of Mapterhorn, CC BY 4.0 | canopy height maps by Meta and WRI, CC BY 4.0, source imagery © 2016 Vantor |
| Mayrhofen | the same | the same |
| Davos | swissALTI3D, © swisstopo, by way of Mapterhorn | the same |
| Whistler | Natural Resources Canada, by way of Mapterhorn, Open Government Licence – Canada | the same |
| The Three Valleys | LiDAR HD © IGN, by way of Mapterhorn, Licence Ouverte 2.0 | the same |
| Slieve Donard, Everest, K2 | Copernicus GLO-30, one height every 30 m | the same, but nothing grows on Everest and K2 |

The maps of all of them are © OpenStreetMap contributors, ODbL. All of these may be used in a game that is sold, as long as they are named.

## A mountain without lifts

`wild: true` in `public/areas.js` says that only the helicopter goes up. The places to start are where it lands. Such an area has no runs, and
its settings name some ways down instead, in `downs`: how hard each is and which places it goes by. `area.py` looks for the easiest line
between them, and says how steep it is and how far it climbs. The map and the model show them, and nothing on the snow does.

These settings are for a place like the Mourne Mountains:

- `more_runs` draws runs that the map has not got, where everybody skis all the same, as on Elbrus: the name of each, its colour and the places that it goes by.
  They take the easiest line between those, and are groomed like the others.
- `sea = True` makes everything at or below 0 m the sea, on the map and round it. `sea` in `public/areas.js` is what the game calls it.
- `rough = True` adds small knolls and crags to a survey that is too coarse to have them. They are made up.
- `summits` puts the height of a summit right where a coarse survey has cut it off.
  A second number says how many metres round it are lifted with it, for the tops of which this survey has lost a hundred metres.
- `streams = True` writes `water.bin` without `scenery.py`.

And these are for the highest mountains on earth:

- `eased` is how steep a way down may be, in degrees. Where the ground is steeper, snow fills it from below and covers the crags beside it.
  People fall where it is steeper than 50, or than 60 on a mountain that is `seen`.
- `bare` names the satellite pictures that show where rock is bare, and `seen: true` in `public/areas.js` says that the area has them. See
  [Bare rock and the horizon](#bare-rock-and-the-horizon).
- `titles` gives places on the map their English names, or `None` to leave one out, and `more_places` adds what the map does not have.

A mountain has at most ten places to start, because the model has one bit for each of them.

### Bare rock and the horizon

Snow does not lie where a slope is steep but where the wind has left it, so on Everest and K2 the game asks satellites.
`python3 -I tools/bare.py fetch <area> <folder>` gets the pictures of Sentinel-2 for the days in the settings, with a dot every 10 m, and `make`
in place of `fetch` works out how much rock every place shows. Choose days without clouds and with some fresh snow, and several of them, because
the shade of a mountain looks like rock. Do both before `area.py make`, which does four things with it:

- `rock.bin` has it for the game, which paints the rock there and lets the skis slip on it.
- Ledges, ribs and short walls come up out of the smooth survey where the rock is. Their shape is made up, and where they are is not.
- The ways down go round the rock wherever they can.
- Where they cannot, up to three stretches of it stay on each way, none longer than 95 m, to be walked down without skis. They are `walks`
  in `area.json`. The rest lies under snow.

`python3 -I tools/horizon.py <area> <folder> <squares>` writes `horizon.bin`, the mountains round the highest summit as somebody on top of it sees
them, out to 260 km and with the bend of the earth. The land up to where that begins is in `far.bin`. Run it after `area.py make`.

`node tools/drops.js` finds where the helicopter lands on all the other mountains, and writes `public/drops/<area>.js` for each. It takes level snow near a
named top or pass, away from the lifts and the runs, and only if there is a way down from there beside the runs that is not too steep.
Run it again after the map of a place has changed.

A place that people ask for although no level snow lies near it, such as the top of the Matterhorn, is in `ASKED` there.

## A famous mountain

A mountain that everybody knows from far away has a finer map of its own. `far.bin` has a height every 16 m, and the game draws the ground coarser the further away it is, so
the Matterhorn was a plain pyramid from Zermatt. `fine` in the settings, or in `public/areas.js`, is the square that has the mountain in it: `[west, north, size, cell]`, with a height every 4 to 10 m.
It can be up to some 15 km wide and may go beyond the edge of the map, as it does for Black Tusk, Mont Blanc and the Grand Teton. What is there has two more steps:

- `python3 -I tools/wider.py <area> <folder>` makes the land round the map wider, up to the new `rim` in `tools/areas/<area>.py`, or there would be only sky behind the mountain. It leaves what was there before as it is.
- `python3 -I tools/beyond.py <area> <folder>` fetches the heights there, from the same surveys as those of the map. It writes `land.bin`. It needs pmtiles as well.

1. `python3 -I tools/tint.py fetch <area> <folder>` and then `make` in place of `fetch` finds out from satellite pictures where rock shows, and what colour it has.
   Choose clear days for `DAYS` in it: days with snow for `rock`, and days with as little as there is for `tone`. It needs scipy and rasterio.
2. `node tools/fine.js <area> <folder>` writes `fine.bin`. Run `node tools/fine.js <area>` again whenever the chunks have changed, also after `ridge.js` and `icefall.js`. A test says when it is needed.

## A sharp ridge

`node tools/ridge.js everest` makes the last 1,200 m of the ridge of Everest as sharp as it is. The survey has a height every 30 m, and a ridge that is a few metres wide becomes a
round hill in it. The tool cuts the Kangshung side into a wall with flutes, makes the other side a steep slope that can be skied, and writes the edges with overhanging
snow into `area.json`, as `cornices`. It fills up the dip before the South Summit, which the survey makes 26 m deep, and takes
the bare rock off the way down to Base Camp, so that all of it can be skied. `test/climb.test.js` skis it. It changes the chunks, `far.bin` and `rock.bin`, and refuses to do it twice. To change its numbers, take the files of an area that has just been
made, or the ones from before the ridge, and give their folder: `node tools/ridge.js everest <folder>`.

`node tools/ridge.js k2` does less: the way along the top of K2 stays as it is. The tool cuts a wall on the west side of the summit and another to the left of the way down to the
Bottleneck, and fills up the snow behind the first one, because the survey makes a dome of the summit. Run `node tools/fine.js k2` after it. Then run `node tools/clear.js k2`, see below.

## A way without rock

`node tools/clear.js k2` takes the bare rock off the way down from K2, about 13 m to each side, because the satellites saw a few patches right on it and nobody can ski over one. It
changes only `rock.bin`, and doing it twice does no harm. `test/spur.test.js` skis the way from the summit to the base camp. Run it after the area has been made again.

## An icefall

`node tools/icefall.js everest` breaks up the Khumbu Icefall: crevasses across the way that the ice flows, as `crevasses` of `area.json`, and ice towers, as `seracs`. Every one of
them is made up, because the real ones move and fall within weeks. The way down stays free, about 22 m wide. Run it again after `tools/ridge.js`.

## A glacier

`node tools/glacier.js <area>` adds to `area.json` what the map does not have: the last stage of the railway that goes up to the glacier, the way
down in `downs`, and `crevasses`. The way down is the easiest line over the ice, round whatever the survey shows as broken, and it is drawn on the small copy of
the mountain as well. Each crevasse is a list: how wide and how deep it is in metres, x and z of its first point, and then how far each further point is from
the one before. They lie where the survey shows the ice broken or bent over a step, across the way that it flows, but each single one is made up. None is
within 24 m of the way down. Run it again after `make`, and before the tools of step 8.

The Jungfrau railway runs in a tunnel all the way, so the bends in the tool are only roughly where the real ones are. The real station is inside the rock, and
the one in the game stands outside on the snow.

## Making an area again

An area has to come out as it was, or friends who are on different versions would not agree about the ground. Run `make` into a copy of
`public/<area>` and compare the two folders. The script keeps the trees of the chunks that are already in the folder that it writes to,
except those that a run has reached. A small change to a run therefore changes only the chunks that it goes through. To plant every wood
again, empty that folder first.

A map can grow to the west without changing the names of its chunks, with `first` below 0. New lifts come after the old ones in the list,
because players tell each other which lift they are on by its place there.

What the script does to the ground, apart from levelling the runs:

- Where a run drops into a ditch and climbs out again within 60 m, snow fills the ditch if there is a stream in it or if it is more than
  4 m deep. The script lists the hollows that it leaves.
- Where the railway crosses a run on a bridge or in a tunnel, the run passes at least 4 m under or over the rails. On the level, the rails
  meet the snow.
- A run that comes down under the rope of a cable car, into the house at its foot, ends in front of that house.
- Each house is one box round its outline. Where the settings ask for `wings`, a big building is cut into parts of at most 16 m, so that each
  part follows the slope and has its own roof.
- A house is left out if it stands on a run or where a lift ends, because the game builds its own stations. A house under a rope is made
  lower, or left out, so that there are 7 m from the rope to the roof.

## The real buildings

`tools/buildings/<area>.bin` has every building of the area as one or more boxes, from which `village.js` builds the villages. Without that
file it takes the houses in the chunks, which are one box each. `ways.js` goes by the houses in the chunks either way.

- **The outlines** are those of OpenStreetMap, by way of Overture Maps. A plain house is one box. A house with wings gets one for each,
  up to ten, so that together they cover about 96 % of the outline.
- **The storeys** come from the map where it has them. For about half of the houses in the Alps Overture has a height that Microsoft measured in satellite
  pictures. Those are about half of what they should be, so `storeys` puts them right with the 468 houses of which both are known.
  That is right to within one storey for most. The rest go by the size of the house.
- **Flat roofs** are on the map for very few houses. A garage, a shop or a hall always has one. Others only get one in the
  places that `flat` in the settings names, and there by how big and how tall they are, so a single house may well have the wrong roof.
- `village.js` still moves a house that is in the way of a road, a run or a lift by up to 3 m, and leaves it out if that does not help.
- `tools/landmarks.js` names the buildings that are drawn in their own shape. No house is built there.

## Where things are

```js
import { unpack, unpackFar } from './unpack.js'
const area = await (await fetch('wengen/area.json')).json()
const chunk = await unpack(await (await fetch('wengen/11_10.bin')).arrayBuffer(), 11, 10, area)
const { near, rim } = await unpackFar(await (await fetch('wengen/far.bin')).arrayBuffer())
```

- In the game x is east and z is south, in metres. For Wengen x = E - 2640501 and z = 1158011 - N, where E and N are Swiss coordinates
  (LV95) and the two numbers are the `middle` in its settings.
- Heights are metres above the sea, less `base`, which is 1200. A valley can therefore be below zero.
- The chunk in column c and row r begins at x = `west` + 512 c and z = `north` + 512 r. Kleine Scheidegg is in chunk 11_10 of Wengen.
- Height i of a row stands 2 i metres from the west edge of its chunk, for i from 0 to 255. The next height belongs to the next chunk.
- Wengen has 34 columns, which count from -9 to 24, because the map grew to the west after the first ones had their names. The columns
  before 0 have only the rows 0 to 23, because nobody can get to the corner that is left out.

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

- The first map is the area at 16 m. Its samples stand on the samples of the chunks. Named peaks keep their real height.
- The second is the area and some kilometres of land round it at 64 m. Its cover outside the area is only a guess from how high and how
  steep the land is.

## `fine.bin`

It is there for a famous mountain. One zlib stream with one map, written like those of `far.bin`, but it begins with the number 0x454e4946. In place of the cover there are three numbers from 0 to 15 for
each height, one byte each: how much rock shows there, how warm its colour is and how light. The game fetches it when it draws far mountains in detail, so not on a phone.

## `area.json`

- `base`, `chunk`, `cell`, `west`, `north` and `rows` are the numbers above. `first` is the first column, `columns` is the number after
  the last one, and `deep` is how many rows the columns before 0 have. `west` is where column 0 begins. Wengen also has a `start`, which
  the game no longer uses, because `public/areas.js` says where a day can begin.
- `runs`: `number`, `name`, `colour` (blue, red or black) and `points`, each [x, z, half the width], in the direction of skiing and
  about 6 m apart. A run that has no number or name on the map has an empty one here.
- `lifts`: `kind` (chair, gondola, cable or drag), `name`, `seats` in a cabin or on a chair, and `points` from the bottom to the top, each
  [x, y, z, h]. The first and the last are the stations, the ones between them are pylons, y is the ground and h is how high the rope
  is above it. Where the pylons stand comes from the map. How tall they are is worked out, so that the rope clears the ground. A few
  drag lifts had no pylons on the map, and these have been added.
- `rail`: `stations` (`name`, `x`, `y`, `z`) and `lines` (`name`, `kind`, and `points`, each [x, y, z, t], where t is 1 in a tunnel).
- `lodges`: the houses on the tops that the game draws itself, a `lookout` or a `chalet`, with `x`, `y` and `z`.
- `downs`: ways down that nobody grooms, in the shape of `runs`. Only an area without lifts has them, and
  `sea` is how high the sea is, above `base`, where a part of the map lies under it.
- `places`: villages, hamlets, peaks, passes and churches, with `name`, `kind`, `x`, `y` and `z`.

## `ways.json`

`ways.js` makes this file from the chunks, `area.json` and `far.bin`. The game could work it out by itself, but it only has the coarse
map at the start, which is some metres wrong round a station, and everybody has to find a queue in the same place.

- `queues`: for each lift with chairs, cabins or bars that follow one another, by its kind and the place of its low end. `pts` are the
  middle of the queue from the seat outwards, `mouth` says at which of them you ski in, and past that they are the way that strangers
  come down. A queue lies beside the runs. Only where a station stands on a run itself does a part of its queue lie there too, and
  `ways.js` says for each queue how much. `test/past.test.js` looks at that, and whether anybody skis through one. `pads` are the places where the snow has to be even: middle, size and turn, the height `y` there, how fast it rises
  towards x and z (`gx`, `gz`), and how wide the edge is (`rim`).
- `offs`: for each end where people get off, how they get to where they can choose. The way ends at `to` with the skis pointing along
  `yaw`. `gaze` is the way to look, from `look` metres on, and after `clear` metres they may turn off it. An end may be changed by hand
  here for a try, but a test compares the file with what the tool makes.
- `snow`: for each lift whose chairs or cabins would touch the snow, or nearly, where the rope has to be higher. The rope is planned on
  the coarse map, which may be more than 20 metres too low at the edge of a cliff. Each entry is how far along the line a place is, and
  how high the rope has to be there at least. `route` in `public/ropeway.js` makes the pylons taller until it is.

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

    node tools/ways.js <area> && node tools/roads.js <area> && node tools/village.js <area> && node tools/cliffs.js <area>
    node tools/courses.js && node tools/facts.js

With `--dry` the first one only says what it would do. The last two do all the areas, unless `courses.js` is given the names of some.

## Trees and streams

`tools/scenery.py` changes a map that is there already: the trees and the cover of the chunks, the woods in `far.bin`, and `wood` in
`area.json`, which says what part of the trees the game draws. It also writes `water.bin`. It needs numpy, scipy, rasterio and
pyarrow, takes about a minute, and only knows the Swiss grid so far.

- The trees come from a map of the height of all canopies, 1 m to a pixel, that was made from pictures of satellites. `canopy.py` finds
  the tops in it. Around Wengen the pictures are from October 2018.
- The canopy stands some metres beside the ground, and more the higher it is. The script finds out how far by moving it about until the
  fewest trees stand on roads, rails and houses. Near Wengen that is 7 m at 1200 m, and 2 or 3 m of error are left.
- `pictures` in the settings are two scenes of Sentinel-2 without a cloud, one of summer and one before the leaves come. They tell which trees
  are bare. Few woods on the map say what grows in them, so nothing has tested this well.
- No tree stands within 3.5 m of a run, on a road, in a house, in a river or under a rope. In a thick wood only the 6 best of each 24 m
  square are kept.

`water.bin` is one zlib stream of JSON, which `readStreams` in `public/streams.js` reads. `streams` has a list for each: half the width in
1/10 m, and x and z in 1/8 m, each value as how far it is from the last. The lines come from OpenStreetMap and are moved to the bottom of the bed
that the survey has. What runs only after rain, or in a pipe, is left out. The water is only painted, and skis go over it as over snow.

## Fuller woods

`tools/woods.py` works on any real area that is made, and does not need the survey. It needs numpy, scipy, rasterio and Node, and takes less than a
minute. Every tree that is there stays where it is. Run it once after the area has been made, because it adds a few more each time.

- **Closed woods** get up to 8 trees in each 24 m square, or 14 where the trees are low. From above, crowns that touch look like one tree.
- **Holes** in the map of the canopy, mostly in the shade of a mountain, get trees where ESA WorldCover has a wood and Sentinel-2 still sees green at
  the end of winter. WorldCover alone also counts bushes that lie under the snow. It takes the clearest picture of March or April, or of August
  or September in the south. Without one, or below 1000 m, OpenStreetMap has to show a wood there as well.
- **The far map** has woods wherever there are enough trees, so that a slope looks the same from across the valley as from near by. Round the area
  they come from WorldCover.
- The canopy lies some metres off in places. The tool finds out how far from the trees that are there.
- `node tools/finds.js <area>` finds a place for each discovery in `public/finds/<area>.json` that has `at` instead of one, and works out the snow round it.
- `node tools/hosts.js <area>` does the same for whoever lives beside the board of a village, and `node tools/ends.js <area>` and `node tools/tiny.js <area>` print a line
  for the list in `public/ends.js` or `public/tiny.js`.
- `node tools/rockets.js <area>` hides the rocket skis of a mountain, and writes `public/rockets/<area>.json`. It never says where, so that whoever runs it can still look for
  them. With `--keep` it leaves a place alone that is still good. Run it for a new mountain, and when `test/hideout.test.js` fails because something was built beside them.
- `node tools/spots.js <area>` lists the places that stay clear although no map shows them: people, pubs, animals, hidden things, places to start and
  walks. If any of those moves into a wood, start from the chunks without the new trees and run it again.

`wood` in `public/quality.js` says how many of the trees far away a weak card draws, and `plainer` in `public/paint.js` gives more than half of all trees fewer strokes from 40 m on.

## `cliffs.json`

`node tools/cliffs.js <area>` makes this file in a few seconds. It lets somebody slide down the hill from every 6 m of the edge of every run, and
notes where they come to a wall that kills. `public/ropes.js` puts it up. Without the file there are no ropes.

- `ropes` are lists `[x, z, x, z, ..]`, one pole at each place. The cliff is on the side of (-dz, dx).
- `signs` are `[x, z, yaw]`, where yaw is the way towards the cliff.

Run it again, after `village.js`, whenever the chunks, the runs, the lifts, the houses or the signs have changed. A test fails until you do.

## Landmarks

`python3 -I tools/landmarks.py list <area>` prints the statues, crosses, towers, chapels, caves and waterfalls that the map has in an area, with
x and z as `public/landmarks.js` wants them. It asks [Overture Maps](https://overturemaps.org), which has them from OpenStreetMap. The map does not say
which of them are worth a look, or what they look like, so read about each one before you draw it. A landmark that has a house in
`village.bin` needs that house to go, or it stands inside the other.

`python3 -I tools/landmarks.py walls <area> "<name>"` writes `walls.json`, the line of a long wall, for an area with `walls: true` in
`public/areas.js`. Run it again when a run or a way down has changed, because the wall is open where they cross it.

- `walls` are lists with a `name` and the `points` `[x, z, x, z, ..]`, one every 6 m at the most.
- `drifts` are the places `[x, z, x, z, ..]` where the snow lies over the wall, for `open` metres to each side.
- `stiles` are the places of the ladders over it.

## Sources

- Heights: [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d), © swisstopo.
- Runs, lifts, railways, woods, rock, water, buildings, roads and names: © [OpenStreetMap](https://www.openstreetmap.org/copyright)
  contributors, under the Open Database Licence.
- Trees: Meta and World Resources Institute, 2026,
  [Canopy Height Maps v2](https://registry.opendata.aws/dataforgood-fb-forestsv2/), CC BY 4.0. Source imagery © 2016 Vantor. Which of them
  are bare: contains modified Copernicus Sentinel data 2022 and 2025.
- Where a wood is that the canopy maps miss: © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA
  WorldCover consortium, CC BY 4.0, and modified Copernicus Sentinel data 2023 to 2025.
- Where rock is bare on the famous mountains, and its colours: contains modified Copernicus Sentinel data 2019 to 2025.
- The land round the map: Copernicus GLO-30. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under
  COPERNICUS by the European Union and ESA; all rights reserved.

## The globe

`public/globe` is the earth that you choose a mountain from. A new place to ski usually needs one command, which reads the maps that are there
and fetches nothing:

    python3 -I tools/globe.py places

It says in `globe.json` how high each mountain in `public/areas.js` stands. If it says that a place is on no finer map, give it one in `PARTS`,
which is one line with its box and the size of its cells in kilometres, and make that map alone. It needs rasterio, and some 4 MB of room for
each square degree. With no names both of them do everything, which takes 3 GB:

    python3 -I tools/globe.py fetch <folder> <map>
    python3 -I tools/globe.py make <folder> <map>

There are heights of the whole world in cells of 13 km, and of the mountains with somewhere to ski in cells of 600 to 900 m. The island of Fresh
Paint Mountain is made up by the tool. They are pictures: a cell is `(brightness / 255)² × most` metres high, and the upper half of its alpha
says how much of it is land. `colours.webp` has the colours of the land above and the depth of the sea below. `globe.json` also says where each
map lies, and where the frontiers run on those in `FRONTIERS`. Low mountains are made higher in `TALLER`. `public/earth.js` squares the heights,
and `FAR_TALL` and `NEAR_TALL` in `public/globe.js` say how high they stand.

The globe begins with the map of the world and the one of the Alps. The others come when you look at them, and the graphics card keeps the last
`HELD` of them. The shader finds out by itself how many there are.

`public/regions.js` says which mountains share a name from far away, such as the Alps. A region is one line there and a name in `public/text.js`.
One with a single place in it is not shown, and the place stands alone. `public/spread.js` finds room for the names.

## Timed runs

`node tools/courses.js` lays out the gates, the signs and the speed traps of every mountain and writes `public/courses/<area>.js`. It reads the runs in
`area.json`, the heights, the woods and the houses. Run it again after the map of a place has changed. It takes the names of areas, to do no
more than those, and so does `tools/drops.js`.
It also finds the way down for the race of the crowd. `event` in `tools/areas/<area>.json` can say where that begins and ends, as `{ from, to, place }`,
and `false` leaves it out, as in Caviahue, whose way down is too flat.
