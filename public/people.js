// The people who are always there: where they stand, how they are dressed and what they say. They are in the same place all day and for
// everybody, so nothing about them is ever sent. The height of the ground comes from the world, and jobs.js has what they ask for.
// Another one is one more entry here, and a test looks whether they stand on snow, clear of the houses, the queues and the runs.

// Colours by their numbers in the palette of loadout.js: coat, trousers, hat, goggles, bag, gear, boots and gloves.
const dressed = (colours, skin, more = {}) => ({ kind: 0, goofy: false, bag: false, colours, skin, ...more })
// `yaw` is the way that they look when nobody is there. `stance` is how they stand, and `prop` what stands beside them, both in
// folk.js. Nothing knocks them over, and `splat` is what they say to whoever throws a snowball at them.
// Whoever has a `stove` lets you wait there for the light. Whoever has no woolly `hat` wears a
// helmet.
export const PEOPLE = {
  wengen: [
    {
      ...{ id: 'lotti', name: 'Lotti', at: 'Kleine Scheidegg', x: -434, z: -1446, yaw: 0.4, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([19, 10, 11, 20, 1, 2, 25, 13], 0, { hat: true }),
      hello: ['Mind the step, it is icy.', 'Soup is at twelve.'],
      splat: 'I have had worse from the roof.',
      hour: [15.9, 17.2, 'Look up. The Eiger does this every evening.'],
    },
    {
      ...{ id: 'ueli', name: 'Ueli', at: 'Wengernalp', x: -2121, z: -373, yaw: 0.9, stance: 'hips', prop: 'crate' },
      look: dressed([6, 18, 4, 20, 1, 2, 25, 22], 1, { hat: true }),
      hello: ['You can hear the ice fall on the Jungfrau, if you stand still.', 'The train is on time. It always is.'],
      splat: 'Missed the train, then.',
    },
    {
      ...{ id: 'vreni', name: 'Vreni', at: 'Wengen', x: -3420, z: -3812, yaw: 0.15, stance: 'wide', prop: 'cones' },
      look: dressed([11, 9, 31, 16, 1, 2, 20, 31], 2),
      hello: ['Bend your knees. Everybody forgets.', 'The little ones have no poles. They do not know that it is hard.'],
      splat: 'And now with bent knees.',
    },
    {
      ...{ id: 'beat', name: 'Beat', at: 'the Lauberhorn', x: -1413, z: -2050, yaw: 0, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 1, { bag: true }),
      hello: ['Wind from the west. It will turn.', 'Down there is the start house. They go off it at a run.'],
      splat: 'That one had the wind behind it.',
    },
    {
      ...{ id: 'sepp', name: 'Sepp', at: 'Männlichen', x: -1968, z: -4502, yaw: 1.55, stance: 'leaning', prop: 'shovel' },
      look: dressed([24, 22, 22, 20, 1, 2, 21, 25], 0, { hat: true }),
      hello: ['Hold on to the bar.', 'From here you see three valleys.'],
      splat: 'Now I have to shovel that as well.',
    },
    {
      ...{ id: 'nora', name: 'Nora', at: 'Birg', x: -8412, z: 1186, yaw: 1.5, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 3, { hat: true }),
      hello: ['White is never white. Look.', 'The shadows are blue until noon.'],
      splat: 'Good. A little more white, there.',
    },
    {
      ...{ id: 'kathi', name: 'Käthi', at: 'the Schilthorn', x: -10072, z: 1691, yaw: 1.08, stance: 'folded', prop: 'crate' },
      look: dressed([31, 10, 24, 20, 1, 2, 25, 11], 2, { hat: true }),
      hello: ['Two hundred tops, if you count them. I have counted them.', 'The first bit is the steepest. After that it is only steep.'],
      splat: 'It has come all this way up for that.',
    },
  ],
  stanton: [
    {
      ...{ id: 'resi', name: 'Resi', at: 'the Galzig', x: 1560, z: 572, yaw: 1.2, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([19, 10, 11, 20, 1, 2, 25, 13], 1, { hat: true }),
      hello: ['Dumplings until three. After that, only soup.', 'Everything goes down from here. You only have to pick a side.'],
      splat: 'That is what the stove is for.',
      hour: [15.9, 17.2, 'Now it is quiet. This is the hour that I stay up here for.'],
    },
    {
      ...{ id: 'toni', name: 'Toni', at: 'the Valluga', x: 594, z: -1653, yaw: 2.4, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 0, { bag: true }),
      hello: ['On a clear day you see five countries. I have counted them.', 'Stay between the poles. The rest of it has not been looked at today.'],
      splat: 'Loose snow. I shall write that down.',
    },
    {
      ...{ id: 'burgi', name: 'Burgi', at: 'Nasserein', x: 4990, z: 480, yaw: 0.6, stance: 'wide', prop: 'cones' },
      look: dressed([16, 9, 31, 16, 1, 2, 20, 31], 2),
      hello: ['People have learned to ski on this meadow for a hundred years.', 'Look where you want to go, and not at your feet.'],
      splat: 'Good arm. And now the legs.',
    },
    {
      ...{ id: 'alois', name: 'Alois', at: 'the Rendl', x: 4780, z: 3824, yaw: -0.8, stance: 'leaning', prop: 'shovel' },
      look: dressed([24, 22, 22, 20, 1, 2, 21, 25], 0, { hat: true }),
      hello: ['They all go to the other side. More snow for us.', 'From here you see the whole Arlberg, and it does not see you.'],
      splat: 'Now I have to shovel that as well.',
    },
    {
      ...{ id: 'magda', name: 'Magda', at: 'St. Christoph', x: 749, z: 1318, yaw: 0.3, stance: 'folded', prop: 'crate' },
      look: dressed([6, 18, 4, 20, 1, 2, 25, 22], 3, { hat: true }),
      hello: ['There has been a house for travellers up here for six hundred years.', 'The pass was no joke in those days. Tea?'],
      splat: 'Travellers. It was always the same with them.',
    },
    {
      ...{ id: 'jakob', name: 'Jakob', at: 'Zürs', x: -3225, z: -3423, yaw: 2.2, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 2, { hat: true }),
      hello: ['Not a single tree up here. You save a lot of green.', 'Snow is the hardest thing there is to paint. That is why I began with it.'],
      splat: 'It stays in the picture.',
    },
  ],
  whistler: [
    {
      ...{ id: 'joyce', name: 'Joyce', at: 'the Roundhouse', x: -1111, z: 1118, yaw: -2.3, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([4, 10, 11, 20, 1, 2, 25, 13], 1, { hat: true }),
      hello: ['The soup is split pea. It has been split pea since the first of December.', 'Two mountains, and one gondola between them. People come in here to argue about which.'],
      splat: 'This coat was going in the wash on Sunday anyway.',
      hour: [15.9, 17.2, 'The lifts have gone quiet, and nobody is in line for soup. Sit down a minute.'],
    },
    {
      ...{ id: 'gord', name: 'Gord', at: 'Whistler Peak', x: -1843, z: 2280, yaw: -1.3, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 0, { bag: true }),
      hello: ['It is raining in the village. It is always raining in the village, until you go and look.', 'Nobody grooms the bowls. If you are not sure about one, have a think first.'],
      splat: 'Sorry. I was standing right where you threw it.',
    },
    {
      ...{ id: 'priya', name: 'Priya', at: 'the Upper Village', x: -1173, z: -3902, yaw: 0.6, stance: 'wide', prop: 'cones' },
      look: dressed([31, 9, 16, 16, 1, 2, 20, 31], 4),
      hello: ['Pizza to stop, and chips to go. That is most of skiing.', 'The small ones fall over and laugh. The big ones fall over and look round first.'],
      splat: 'Lovely throw. Now the same thing, in a snowplough.',
    },
    {
      ...{ id: 'luc', name: 'Luc', at: '7th Heaven', x: 3410, z: -1345, yaw: -1.6, stance: 'leaning', prop: 'shovel' },
      look: dressed([6, 22, 24, 20, 1, 2, 21, 25], 2, { hat: true }),
      hello: ['I came out from Québec for one winter. That was nineteen winters ago.', 'It faces south up here. The sun comes to me first, and then to everybody else.'],
      splat: 'At home we pack them harder.',
    },
    {
      ...{ id: 'doug', name: 'Doug', at: 'Creekside', x: -4058, z: -1556, yaw: 1.3, stance: 'folded', prop: 'crate' },
      look: dressed([24, 18, 4, 20, 1, 2, 25, 22], 0, { hat: true }),
      hello: ['The first lifts were down here. The village came later, and it got the shops.', 'It is fifteen hundred metres down from the peak to this box. I have walked it once.'],
      splat: 'And that was the dry hat.',
    },
    {
      ...{ id: 'louise', name: 'Louise', at: 'Symphony', x: -587, z: 3731, yaw: 0.6, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 3, { hat: true }),
      hello: ['Everybody hurries through this bowl to get to the next one. So I have it to myself.', 'All of my blue has gone on the shadows. Tomorrow will have to be a grey day.'],
      splat: 'That corner did need something.',
    },
  ],
  valleys: [
    {
      ...{ id: 'odile', name: 'Odile', at: 'the Saulire', x: 1902, z: -4995, yaw: -0.6, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([19, 10, 11, 20, 1, 2, 25, 13], 2, { hat: true }),
      hello: ['The soup is onion. The cook cries first, so that nobody else has to.', 'One window looks at Courchevel and one at Méribel. I wash them on the same day.'],
      splat: 'It needs salt.',
      hour: [15.9, 17.2, 'Now the snow goes the colour of rosé. Nobody may order anything until it is over.'],
    },
    {
      ...{ id: 'etienne', name: 'Étienne', at: 'the Cime Caron', x: -2501, z: 8210, yaw: 2.2, stance: 'hips', prop: 'stretcher' },
      look: dressed([16, 21, 16, 2, 21, 2, 21, 21], 0, { bag: true }),
      hello: ['My dog can find anybody under two metres of snow. His own blanket he cannot find.', 'Up here the wind has the right of way.'],
      splat: 'A very small avalanche. No action needed.',
    },
    {
      ...{ id: 'fernand', name: 'Fernand', at: 'Val Thorens', x: -1120, z: 4676, yaw: -0.95, stance: 'leaning', prop: 'shovel' },
      look: dressed([24, 22, 22, 20, 1, 2, 21, 25], 1, { hat: true }),
      hello: ['People ask me where the village ends. It ends where I stop shovelling.', 'We live so high up that even the post arrives out of breath.'],
      splat: 'Good. And now put it back where you found it.',
    },
    {
      ...{ id: 'margaux', name: 'Margaux', at: 'Courchevel', x: 3740, z: -8614, yaw: 0.8, stance: 'wide', prop: 'cones' },
      look: dressed([16, 9, 31, 16, 1, 2, 20, 31], 3),
      hello: ['Forty children, and one whistle. We take turns.', 'The first word that they learn from me is “again”. The second one should be “stop”.'],
      splat: 'I have a class of six-year-olds who aim better.',
    },
    {
      ...{ id: 'colette', name: 'Colette', at: 'Saint-Martin', x: -6414, z: -4822, yaw: 2.7, stance: 'folded', prop: 'crate' },
      look: dressed([6, 18, 4, 20, 1, 2, 25, 22], 0, { hat: true }),
      hello: ['This cheese has been in my cellar for two years. It has never once complained.', 'My cows come up here in June. They walk, and they do not push in the queue.'],
      splat: 'The cows do that with their tails. It is worse.',
    },
    {
      ...{ id: 'basile', name: 'Basile', at: 'Mont Vallon', x: 1636, z: 1064, yaw: 0.2, stance: 'painting', prop: 'easel' },
      look: dressed([5, 6, 1, 20, 1, 2, 10, 13], 1, { hat: true }),
      hello: ['The mountains hold still for me. The clouds I have given up asking.', 'I thin my colours with melted snow. It seems only fair to the picture.'],
      splat: 'At last, a cloud that comes when it is called.',
    },
  ],
  davos: [
    {
      ...{ id: 'ursina', name: 'Ursina', at: 'the Parsennhütte', x: -1321, z: -2834, yaw: 0.84, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([24, 10, 14, 20, 1, 2, 25, 13], 2, { hat: true }),
      hello: ['A slice of nut cake weighs as much as a ski boot. I cut small ones.', 'There is room by the stove, if you do not mind the socks.'],
      splat: 'That will be a puddle by the stove in a minute.',
      hour: [15.9, 17.2, 'They have all gone down. The hills turn pink now, and my coffee stays hot until I have drunk it.'],
    },
    {
      ...{ id: 'reto', name: 'Reto', at: 'the Weissfluh', x: -3490, z: -1112, yaw: -2.81, stance: 'hips', prop: 'crate' },
      look: dressed([17, 12, 28, 2, 21, 2, 21, 21], 0, { bag: true }),
      hello: ['I measure the snow every morning. It has never once said thank you.', 'No two snowflakes are the same. I am up to four thousand, and so far it is true.'],
      splat: 'Wet, coarse and well aimed. I shall note all three.',
    },
    {
      ...{ id: 'menga', name: 'Menga', at: 'Davos Platz', x: -1316, z: 3791, yaw: -2.22, stance: 'leaning', prop: 'shovel' },
      look: dressed([28, 9, 11, 20, 1, 2, 20, 31], 1, { hat: true }),
      hello: ['I look after the ice in Davos. It needs cold nights and no advice.', 'Skaters go round in circles. You people only ever go down.'],
      splat: 'On my ice that would have been a penalty.',
    },
    {
      ...{ id: 'balz', name: 'Balz', at: 'the Schatzalp', x: -1953, z: 2554, yaw: -1.99, stance: 'folded', prop: 'crate' },
      look: dressed([7, 25, 24, 20, 1, 2, 25, 19], 0, { hat: true }),
      hello: ['I am the gardener. There are five thousand plants under here, and I know where each one sleeps.', 'Come back in June. I shall be in the same place, and you will not know it.'],
      splat: 'Not there, please. Those are the primroses.',
    },
    {
      ...{ id: 'flurina', name: 'Flurina', at: 'the Madrisa', x: 1669, z: -8689, yaw: 2.59, stance: 'wide', prop: 'cones' },
      look: dressed([16, 21, 8, 2, 1, 2, 21, 0], 3, { hat: true }),
      hello: ['I comb the snow all night. At nine you all come, and by ten nobody would know.', 'From my cab I have seen more sunrises than any cockerel in Klosters.'],
      splat: 'My machine throws further than that.',
    },
    {
      ...{ id: 'lieni', name: 'Lieni', at: 'the Rinerhorn', x: -1843, z: 10564, yaw: -0.48, stance: 'hips', prop: 'bench' },
      look: dressed([29, 22, 30, 20, 1, 2, 25, 25], 1, { hat: true }),
      hello: ['I practise the alphorn up here. It was the neighbours’ idea.', 'Four notes today. The fifth is still somewhere over Sertig.'],
      splat: 'Lucky. In the horn it would have come out as a low F.',
    },
  ],
  home: [
    {
      ...{ id: 'ida', name: 'Ida', at: 'the top', x: 33, z: -831, yaw: 0.2, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([1, 10, 11, 20, 1, 2, 25, 13], 2, { hat: true }),
      hello: ['The top is always colder than you packed for.', 'Watercolour is lovely before ten.'],
      splat: 'You will want that hand warm again for the soup.',
      hour: [15.9, 17.2, 'The last sun is on the mountains. It is worth standing still for.'],
    },
    {
      ...{ id: 'karl', name: 'Karl', at: 'the foot of the lift', x: -88, z: 848, yaw: 2.9, stance: 'leaning', prop: 'shovel' },
      look: dressed([0, 22, 22, 20, 1, 2, 21, 25], 0, { hat: true }),
      hello: ['One chair every few seconds, all day.', 'I have never been up. Somebody has to be down here.'],
      splat: 'One every few seconds, please. Not two.',
    },
  ],
  mayrhofen: [
    {
      ...{ id: 'zenzi', name: 'Zenzi', at: 'the Penken', x: 555, z: 321, yaw: 0, stance: 'folded', prop: 'bench', stove: true },
      look: dressed([12, 31, 14, 20, 1, 2, 25, 6], 1, { hat: true }),
      hello: ['The cheese is grey because it ought to be. Try it first, and ask me after that.', 'There is bread with cheese, and there is cheese with bread.'],
      splat: 'Keep it. I have a whole cellar full of cold things.',
      hour: [15.9, 17.2, 'The cows had this view all summer, and never said a word about it.'],
    },
    {
      ...{ id: 'wastl', name: 'Wastl', at: 'the Horberg', x: 1238, z: -1346, yaw: -0.75, stance: 'hips', prop: 'cones' },
      look: dressed([16, 27, 28, 2, 1, 2, 21, 27], 2, { hat: true }),
      hello: ['I comb the snow all night, and by noon you have it in curls again.', 'On the Plumb Line my machine hangs on a rope. You do not.'],
      splat: 'I will roll that one flat tonight.',
    },
    {
      ...{ id: 'rosina', name: 'Rosina', at: 'the Horbergjoch', x: -2286, z: -2267, yaw: 1.4, stance: 'leaning', prop: 'shovel' },
      look: dressed([29, 24, 11, 16, 1, 2, 25, 30], 3, { hat: true }),
      hello: ['Everybody comes up here for the view. I come for the stones.', 'There are garnets in this rock, as red as jam. You only have to look down.'],
      splat: 'No stone in it. What a pity.',
    },
    {
      ...{ id: 'nandl', name: 'Nandl', at: 'Lanersbach', x: -4872, z: 1929, yaw: 2.36, stance: 'wide', prop: 'crate' },
      look: dressed([2, 9, 9, 20, 1, 2, 21, 2], 0, { hat: true }),
      hello: ['Half the valley has the same surname. I go by the dogs.', 'Up with the letters and down with the empty bag. There are worse rounds.'],
      splat: 'That one needs a stamp.',
    },
    {
      ...{ id: 'hias', name: 'Hias', at: 'the station', x: 5228, z: 103, yaw: -0.75, stance: 'folded', prop: 'crate' },
      look: dressed([18, 20, 0, 20, 1, 2, 21, 27], 1, { hat: true }),
      hello: ['The rails are narrow, and so is the train. Only the tall ones have complained.', 'This is where the line ends. From here on it is all uphill.'],
      splat: 'Not on the platform. I have only just swept it.',
    },
    {
      ...{ id: 'luis', name: 'Luis', at: 'the Ahorn', x: 6208, z: 3865, yaw: -2.1, stance: 'wide', prop: 'bench' },
      look: dressed([24, 25, 19, 20, 1, 2, 25, 19], 2, { hat: true }),
      hello: ['My eagle is out. He never says when he will be back.', 'He can see a mouse two kilometres away. Me he has never noticed.'],
      splat: 'The eagle would have caught it.',
    },
  ],
}
export const peopleOf = (area) => PEOPLE[area] || []
// What they say to somebody who stops: whatever goes with the hour, or one line after the other.
export const greeting = (who, hour, n) => (who.hour && hour >= who.hour[0] && hour < who.hour[1] ? who.hour[2] : who.hello[n % who.hello.length])

/* ---------- the stove ---------- */
// The hours that are worth waiting for, a little after the first light and before the last.
const LIGHTS = [
  { hour: 8.08, text: 'Wait for first light' },
  { hour: 16.08, text: 'Wait for the evening light' },
]
// The next of them, with how many seconds of the game's clock it is away. `hourAt` is the one in clock.js.
export function nextLight(sec, hourAt) {
  const long = (light) => {
    // The day is one straight stretch and so is the night, so a coarse look finds the hour, and a finer one the second.
    const to = (from, step) => {
      for (let s = from, was = hourAt(from); ; s += step) {
        const h = hourAt(s + step)
        if (was < light.hour && h >= light.hour && h - was < 1) return s
        was = h
      }
    }
    return to(to(sec, 10), 0.25) + 0.25 - sec
  }
  // What is almost there already is not worth sitting down for.
  return LIGHTS.map((l) => ({ ...l, wait: long(l) })).sort((a, b) => a.wait - b.wait).find((l) => l.wait > 60)
}
