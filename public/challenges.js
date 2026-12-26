// The pages of the sketchbook: what there is to take a photo of on each mountain. `need` is what subjects.js looks for, and `draw` names
// the pencil drawing that holds the place until there is a photo. What is kept of a page goes by its `id`, so an id never changes.
import { DAWN, EVENING, NIGHT } from './subjects.js'

const see = (kind, more = {}) => ({ see: { kind, ...more } })
export const CHALLENGES = {
  wengen: [
    { id: 'eiger', text: 'The Eiger', need: { peak: 'Eiger' }, draw: 'eiger' },
    { id: 'eiger-evening', text: 'The Eiger in the last sun', need: { peak: 'Eiger', hour: EVENING }, hint: 'The last light is on it from about four until the sun has gone.', draw: 'eiger dusk' },
    // From there the sun comes out from behind it soon after half past eight.
    { id: 'eiger-sun', text: 'The sun beside the Eiger. Männlichen, early', need: { peak: 'Eiger', sun: true, hour: [8.4, 10.5] }, draw: 'eiger sun' },
    { id: 'three', text: 'Eiger, Mönch and Jungfrau together', need: { peak: ['Eiger', 'Mönch', 'Jungfrau'] }, draw: 'three' },
    { id: 'silver', text: 'The Silberhorn, from Wengernalp', need: { peak: 'Silberhorn', from: { x: -2125, z: -373, r: 900 } }, hint: 'The white pyramid beside the Jungfrau. Look up from Wengernalp.', draw: 'silver' },
    { id: 'wetterhorn', text: 'The Wetterhorn, far off', need: { peak: 'Wetterhorn' }, hint: 'To the left of the Eiger, on the far side of Grindelwald. Zoom in.', draw: 'wetterhorn' },
    { id: 'schilthorn', text: 'The Schilthorn, from across the valley', need: { peak: 'Schilthorn', from: { x: -1900, z: -3400, r: 4000 } }, draw: 'schilthorn' },
    { id: 'tschuggen', text: 'The Tschuggen, from Männlichen', need: { peak: 'Tschuggen', from: { x: -1894, z: -4507, r: 700 } }, draw: 'tschuggen' },
    { id: 'row', text: 'The whole row, from the Schilthorn', need: { peak: ['Eiger', 'Mönch', 'Jungfrau'], from: { x: -10069, z: 1700, r: 400 } }, draw: 'three far' },
    { id: 'ibex', text: 'An ibex', need: see('animal', { id: 'ibex' }), hint: 'They live on the steep ground beside runs 5, 15 and 25, and under the Riggli. Zoom in, because they do not let you come near.', draw: 'ibex' },
    { id: 'ibex-dawn', text: 'An ibex at dawn', need: { ...see('animal', { id: 'ibex' }), hour: DAWN }, hint: 'Before a quarter past nine, on the steep ground beside runs 5, 15 and 25.', draw: 'ibex sun' },
    { id: 'chamois', text: 'Two chamois in one picture', need: see('animal', { id: 'chamois', n: 2 }), hint: 'They live beside runs 12, 24, 36 and 44, and are off before you are near. Zoom in.', draw: 'chamois' },
    { id: 'lastchair', text: 'The last chairs of the day', need: { ...see('chair', { moving: true }), hour: [16.25, 17.1] }, hint: 'The lifts shut at half past four.', draw: 'chair dusk' },
    { id: 'cable', text: 'A cable car in the air', need: see('cable', { moving: true }), draw: 'cable' },
    { id: 'train', text: 'The train at Kleine Scheidegg', need: { ...see('train'), from: { x: -480, z: -1445, r: 450 } }, draw: 'train' },
    { id: 'close', text: 'Somebody going past, close enough to feel', need: see(['skier', 'friend'], { near: 9, speed: 6 }), draw: 'skier' },
    { id: 'six', text: 'Six people in one picture', need: see(['skier', 'friend', 'person'], { n: 6 }), draw: 'six' },
    { id: 'lotti', text: 'Lotti, who keeps the hut', need: see('person', { id: 'lotti' }), hint: 'She is at Kleine Scheidegg, beside a pole with an orange pennant.', draw: 'person bench' },
    { id: 'lights', text: 'Wengen with its lights on', need: { ...see('village', { id: 'wengen' }), hour: [17.3, 6] }, hint: 'The lamps come on when the sun has gone.', draw: 'lights' },
    { id: 'friend', text: 'A friend in the air', need: see('friend', { air: true }), draw: 'jump', together: true },
  ],
  stanton: [
    { id: 'valluga', text: 'The Valluga', need: { peak: 'Valluga' }, hint: 'The highest of them, with a cable car on top.', draw: 'schilthorn' },
    { id: 'valluga-evening', text: 'The Valluga in the last sun', need: { peak: 'Valluga', hour: EVENING }, draw: 'schilthorn dusk' },
    { id: 'patteriol', text: 'The Patteriol, from the Galzig', need: { peak: 'Patteriol', from: { x: 1485, z: 606, r: 900 } }, hint: 'The steep tooth in the south, at the end of the next valley. Zoom in.', draw: 'wetterhorn' },
    { id: 'riffler', text: 'The Hoher Riffler, far off', need: { peak: 'Hoher Riffler' }, hint: 'Down the valley from St. Anton, and higher than everything round it. Zoom in.', draw: 'silver' },
    { id: 'rogg', text: 'The Roggspitze', need: { peak: 'Roggspitze' }, hint: 'Behind the Valluga. Go up there, or look from the Trittkopf.', draw: 'tschuggen' },
    { id: 'weiss', text: 'The Weißschrofenspitze, from the Kapall', need: { peak: 'Weißschrofenspitze', from: { x: 3263, z: -980, r: 900 } }, draw: 'eiger' },
    { id: 'pair', text: 'The Valluga and the Schindlerspitze', need: { peak: ['Valluga', 'Schindlerspitze'] }, draw: 'three' },
    { id: 'ibex', text: 'An ibex', need: see('animal', { id: 'ibex' }), hint: 'They live on the steep ground beside runs 14, 85, 134 and 145. Zoom in, because they do not let you come near.', draw: 'ibex' },
    { id: 'ibex-dawn', text: 'An ibex at dawn', need: { ...see('animal', { id: 'ibex' }), hour: DAWN }, hint: 'Before a quarter past nine, on the steep ground beside runs 14, 85, 134 and 145.', draw: 'ibex sun' },
    { id: 'chamois', text: 'Two chamois in one picture', need: see('animal', { id: 'chamois', n: 2 }), hint: 'They live beside runs 1, 43, 105 and 144, and are off before you are near. Zoom in.', draw: 'chamois' },
    { id: 'lastchair', text: 'The last chairs of the day', need: { ...see('chair', { moving: true }), hour: [16.25, 17.1] }, hint: 'The lifts shut at half past four.', draw: 'chair dusk' },
    { id: 'cable', text: 'A cable car in the air', need: see('cable', { moving: true }), hint: 'Two of them go up to the Valluga, one after the other.', draw: 'cable' },
    { id: 'train', text: 'The train at St. Anton', need: { ...see('train'), from: { x: 4698, z: 1329, r: 450 } }, draw: 'train' },
    { id: 'close', text: 'Somebody going past, close enough to feel', need: see(['skier', 'friend'], { near: 9, speed: 6 }), draw: 'skier' },
    { id: 'six', text: 'Six people in one picture', need: see(['skier', 'friend', 'person'], { n: 6 }), draw: 'six' },
    { id: 'resi', text: 'Resi, who keeps the hut', need: see('person', { id: 'resi' }), hint: 'She is on the Galzig, beside a pole with an orange pennant.', draw: 'person bench' },
    { id: 'lights', text: 'St. Anton with its lights on', need: { ...see('village', { id: 'st-anton' }), hour: [17.3, 6] }, hint: 'The lamps come on when the sun has gone.', draw: 'lights' },
    { id: 'friend', text: 'A friend in the air', need: see('friend', { air: true }), draw: 'jump', together: true },
  ],
  home: [
    { id: 'range', text: 'The mountains down the valley', need: { range: true }, draw: 'three' },
    { id: 'range-dawn', text: 'The mountains at dawn', need: { range: true, hour: DAWN }, draw: 'three sun' },
    { id: 'range-evening', text: 'The mountains in the last sun', need: { range: true, hour: EVENING }, draw: 'three dusk' },
    { id: 'range-stars', text: 'The mountains under the stars', need: { range: true, hour: NIGHT }, draw: 'three stars' },
    { id: 'deer', text: 'A deer', need: see('animal', { id: ['deer', 'stag'] }), hint: 'They live in the woods beside the runs. Zoom in, because they do not let you come near.', draw: 'deer' },
    { id: 'deer-3', text: 'Three deer together', need: see('animal', { id: ['deer', 'stag'], n: 3 }), hint: 'They keep together in threes, in the woods beside the runs.', draw: 'deer three' },
    { id: 'stag', text: 'The stag, with his antlers', need: see('animal', { id: 'stag' }), draw: 'stag' },
    { id: 'deer-dawn', text: 'A deer at dawn', need: { ...see('animal', { id: ['deer', 'stag'] }), hour: DAWN }, draw: 'deer sun' },
    { id: 'lastchair', text: 'The last chairs of the day', need: { ...see('chair', { moving: true }), hour: [20.4, 21.4] }, hint: 'The lift shuts at nine in the evening.', draw: 'chair dusk' },
    { id: 'chair-full', text: 'A chair with two people on it', need: see('chair', { taken: 2 }), draw: 'chair two' },
    { id: 'sign', text: 'The signpost at the top', need: see('spot', { id: 'sign' }), draw: 'sign' },
    { id: 'hut', text: 'The hut at the top', need: see('spot', { id: 'hut' }), draw: 'hut' },
    { id: 'ida', text: 'Ida, who keeps the hut', need: see('person', { id: 'ida' }), hint: 'She stands beside the hut at the top.', draw: 'person bench' },
    { id: 'karl', text: 'Karl, who has never been up', need: see('person', { id: 'karl' }), hint: 'He stands beside the foot of the lift.', draw: 'person shovel' },
    { id: 'shelf', text: 'Palette Knife, from below', need: { ...see('spot', { id: 'shelf' }), from: { x: 40, z: 420, r: 300 } }, hint: 'From the slope under it, where the shelf stands out over the cliff.', draw: 'shelf' },
    { id: 'close', text: 'Somebody going past, close enough to feel', need: see(['skier', 'friend'], { near: 9, speed: 6 }), draw: 'skier' },
    { id: 'six', text: 'Six people in one picture', need: see(['skier', 'friend', 'person'], { n: 6 }), draw: 'six' },
    { id: 'lights', text: 'The houses at night', need: { ...see('village', { id: 'houses' }), hour: [17.3, 6] }, hint: 'The lamps come on when the sun has gone.', draw: 'lights' },
    { id: 'moon', text: 'The moon', need: { moon: true }, draw: 'moon' },
    { id: 'friend', text: 'A friend in the air', need: see('friend', { air: true }), draw: 'jump', together: true },
  ],
}
// The places that a page is about. `y` is how high over the ground the middle of it is, and `most` how near you have to be, in metres. A village is
// `wide` metres to either side of its middle.
export const SPOTS = {
  wengen: [{ kind: 'village', id: 'wengen', name: 'Wengen', x: -3489, z: -3678, y: 14, tall: 25, wide: 80, most: 3500 }],
  stanton: [{ kind: 'village', id: 'st-anton', name: 'St. Anton', x: 4640, z: 1080, y: 14, tall: 25, wide: 90, most: 3500 }],
  home: [
    { kind: 'spot', id: 'sign', name: 'The signpost', x: 21, z: -781, y: 2.4, tall: 3.4 },
    { kind: 'spot', id: 'hut', name: 'The hut', x: 42, z: -838, y: 4, tall: 9, most: 400 },
    { kind: 'spot', id: 'shelf', name: 'Palette Knife', x: 80, z: 150, y: 2, tall: 36, most: 600 },
    { kind: 'village', id: 'houses', name: 'The houses', x: 85, z: 850, y: 5, tall: 10, wide: 30, most: 1500 },
  ],
}
// The mountains that have a name in a photo, how much of each one you know it by in metres, and where the survey does not say it, where
// it is and which area has it.
export const PEAKS = [
  { id: 'Eiger', name: 'The Eiger', tall: 1500 },
  { id: 'Mönch', name: 'The Mönch', tall: 1200 },
  { id: 'Jungfrau', name: 'The Jungfrau', tall: 1300 },
  { id: 'Silberhorn', name: 'The Silberhorn', tall: 600 },
  { id: 'Wetterhorn', name: 'The Wetterhorn', tall: 1300, x: 12350, z: -1590, area: 'wengen' },
  { id: 'Schilthorn', name: 'The Schilthorn', tall: 900 },
  { id: 'Tschuggen', name: 'The Tschuggen', tall: 420 },
  { id: 'Lauberhorn', name: 'The Lauberhorn', tall: 300 },
  { id: 'Männlichen', name: 'The Männlichen', tall: 300 },
  { id: 'Bietenhorn', name: 'The Bietenhorn', tall: 500 },
  { id: 'Lobhörner', name: 'The Lobhörner', tall: 400 },
  { id: 'Valluga', name: 'The Valluga', tall: 400 },
  { id: 'Schindlerspitze', name: 'The Schindlerspitze', tall: 300 },
  { id: 'Roggspitze', name: 'The Roggspitze', tall: 400 },
  { id: 'Weißschrofenspitze', name: 'The Weißschrofenspitze', tall: 500 },
  { id: 'Trittkopf', name: 'The Trittkopf', tall: 400 },
  { id: 'Omeshorn', name: 'The Omeshorn', tall: 500 },
  { id: 'Patteriol', name: 'The Patteriol', tall: 1000, x: -1216, z: 10752, area: 'stanton' },
  { id: 'Hoher Riffler', name: 'The Hoher Riffler', tall: 1000, x: 12544, z: 2496, area: 'stanton' },
]
// Every page that has to be filled for the book to be full. One that needs somebody else does not hold it back.
export const pagesOf = (area) => CHALLENGES[area] || []
export const needed = (area) => pagesOf(area).filter((c) => !c.together)
