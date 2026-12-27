// What the people of a mountain ask you to do, and how far you have got with it. Nothing here draws anything or knows the page.
//
// Another job is one more entry. `from` asks for it. `kind` is one of
//   carry   something goes to a person, or to a place
//   find    something lies in one of the `spots` and goes to a person
//   tell    a person has to hear something before the lifts shut
//   guide   somebody follows you down, see guest.js
// `par` is how many seconds somebody takes who does not hang about. Nobody ever fails for being later than that, they only hear another
// line. The texts are `ask`, `yes` for the answer, `on` for a reminder, `thanks`, `late`, `fell` for whoever fell on the way, `found` and
// `lost`. What is kept goes by the `id`, so an id never changes.
export const JOBS = {
  wengen: [
    {
      ...{ id: 'bread', name: 'Bread for Wengernalp', kind: 'carry', from: 'lotti', to: { person: 'ueli' }, item: 'bread', par: 300 },
      ask: 'Ueli has run out of bread again. It is still warm. Would you take it down to Wengernalp?',
      on: 'Ueli is by the railway at Wengernalp. The blue run goes there.',
      thanks: 'Still warm. You did not stop for the view, then.',
      late: 'Cold bread keeps longer. Thank you.',
      fell: 'A little flat. We will call it a flatbread.',
    },
    {
      ...{ id: 'radio', name: 'The last chair', kind: 'tell', from: 'lotti', to: { person: 'beat' }, hours: [15.4, 16.2], gives: 'hat' },
      ask: 'Beat is still up on the Lauberhorn, and his radio is flat. The last chair goes at half past four. Would you tell him?',
      on: 'Beat is at the top of the Lauberhorn, and the last chair goes at half past four.',
      thanks: 'So late already? It is the light, one forgets. Here, a hat. It is colder than you think up here.',
      lost: 'The chair has stopped. Beat will see the lights go on and come down',
    },
    {
      ...{ id: 'glove', name: 'The small red glove', kind: 'find', from: 'vreni', to: { person: 'vreni' }, item: 'glove', what: 'the glove' },
      spots: [[-3234, -3866], [-3276, -3873], [-3275, -3824]], // prettier-ignore
      ask: 'One of the children has come back with one glove. It must be beside the practice slope.',
      on: 'It is red and very small. It must be beside the practice slope.',
      found: 'A very small red glove',
      thanks: 'She has been brave about it for an hour. Thank you. She wants to draw you something.',
    },
    {
      ...{ id: 'lostski', name: 'One ski', kind: 'find', from: 'beat', to: { person: 'lotti' }, item: 'ski', what: 'the ski' },
      spots: [[-1643, -1061], [-1603, -1057], [-1345, -562]], // prettier-ignore
      ask: 'Somebody walked in with one ski. The other went on alone, somewhere along the Engi. He is at Lotti’s, with wet socks.',
      on: 'It must be beside run 44, the Engi. Its owner is at Lotti’s, at Kleine Scheidegg.',
      found: 'One ski, a little ahead of its owner',
      thanks: 'He is on his third soup. I will tell him that it was found.',
    },
    {
      ...{ id: 'map', name: 'The map upside down', kind: 'guide', from: 'sepp', to: { x: -223, z: -5105, r: 40, name: 'The foot of run 2' }, par: 420 },
      ...{ guest: { name: 'Tim', x: -1691, z: -4159, yaw: 1.2 } },
      ask: 'A young man went down with his map upside down. He will be standing beside run 2, looking at it.',
      on: 'He is beside run 2, not far down. His name is Tim.',
      met: 'Is this the way to Grindelwald? No? May I ski behind you?',
      thanks: 'I could see where you went. That was all I needed',
      lost: 'Tim has found some other people to follow',
    },
    {
      ...{ id: 'wet', name: 'A wet painting', kind: 'carry', from: 'nora', to: { x: -7951, z: 382, r: 7, yaw: 2.04, name: 'The bench' }, item: 'parcel', par: 330 },
      ask: 'This one is still wet. Would you leave it on the bench at the foot of the Riggli? My sister comes past.',
      on: 'The bench is at the foot of the Riggli chair. Run 11 goes there.',
      note: 'A note lies on the bench',
      thanks: 'Thank you. I hold it by the edges',
      late: 'It is dry now, and I like it. Thank you',
      fell: 'Smudged. It looks more like snow now. Leave it like that',
    },
    {
      ...{ id: 'postcards', name: 'Post from the top', kind: 'carry', from: 'kathi', to: { x: -5870, z: 1641, r: 7, yaw: 1.6, name: 'The bench' }, item: 'letters', par: 900 },
      ask: 'Everybody writes a postcard up here, and nobody takes them down. Would you leave them on the bench in Mürren?',
      on: 'The bench is in Mürren, close to the cable car. The way there begins with the black run from the top.',
      note: 'A note lies on the bench',
      thanks: 'All twenty. The post goes at five. Thank you',
      late: 'They will go tomorrow. Nobody is in a hurry with a postcard. Thank you',
      fell: 'The ink has run a little. They will say that it snowed. Thank you',
    },
  ],
  stanton: [
    {
      ...{ id: 'dumplings', name: 'Dumplings for St. Christoph', kind: 'carry', from: 'resi', to: { person: 'magda' }, item: 'bread', par: 330 },
      ask: 'Magda has a full house, and I have made too many dumplings. Would you take her some, before they are cold?',
      on: 'Magda is in St. Christoph. Run 64 goes there from the Galzig.',
      thanks: 'Still hot. She always says that she has made too many.',
      late: 'I will put them in the pan. They are better on the second day in any case.',
      fell: 'Round they are not any more. In soup nobody will see it.',
    },
    {
      ...{ id: 'lastcabin', name: 'The last cabin', kind: 'tell', from: 'resi', to: { person: 'toni' }, hours: [15.2, 16.1], gives: 'hat' },
      ask: 'Toni is still up on the Valluga, and his radio is flat. The last cabin goes at half past four. Would you tell him?',
      on: 'Toni is at the top of the first Valluga cable car, and the last cabin goes at half past four.',
      thanks: 'So late? I was counting the countries again. Here, a hat. You came up without a warm one.',
      lost: 'The cabin has stopped. Toni will see the lights go on and come down',
    },
    {
      ...{ id: 'mitten', name: 'One yellow mitten', kind: 'find', from: 'burgi', to: { person: 'burgi' }, item: 'glove', what: 'the mitten' },
      spots: [[4760, 526], [4860, 540], [4700, 458]], // prettier-ignore
      ask: 'One of the little ones has come down with one mitten. It must be beside the practice slope at Nasserein.',
      on: 'It is very small. It must be beside the practice slope at Nasserein.',
      found: 'A very small mitten',
      thanks: 'There it is. He has kept his hand in my pocket since ten o’clock.',
    },
    {
      ...{ id: 'oneski', name: 'A ski without a skier', kind: 'find', from: 'toni', to: { person: 'resi' }, item: 'ski', what: 'the ski' },
      spots: [[1476, 30], [1500, 30], [1890, 236]], // prettier-ignore
      ask: 'A ski went down the Steißbachtal on its own. Whoever it belongs to is at Resi’s now, and walked all the way.',
      on: 'It must be beside run 55, high up in the Steißbachtal. Its owner is at Resi’s, on the Galzig.',
      found: 'One ski, a little ahead of its owner',
      thanks: 'He has told everybody here how fast it was. I will tell him that it was found.',
    },
    {
      ...{ id: 'rendlmap', name: 'The wrong side of the valley', kind: 'guide', from: 'alois', to: { x: 4688, z: 4587, r: 40, name: 'The foot of run 11' }, par: 300 },
      ...{ guest: { name: 'Tim', x: 4921, z: 3932, yaw: 0.4 } },
      ask: 'A young man went down run 11 with his map upside down. I think that he is looking for the Valluga over here.',
      on: 'He is beside run 11, not far down. His name is Tim.',
      met: 'So the Valluga is over there? All of it? May I ski behind you?',
      thanks: 'I could see where you went. That was all I needed',
      lost: 'Tim has found some other people to follow',
    },
    {
      ...{ id: 'colours', name: 'A box of colours', kind: 'carry', from: 'magda', to: { person: 'jakob' }, item: 'parcel', par: 1500 },
      ask: 'Jakob has left his colours here. He is in Zürs by now, on the far side of two passes. Is that too far for you?',
      on: 'Jakob is in Zürs. Go to Rauz, take the Flexenbahn, and ski down from the Ochsenboden.',
      thanks: 'From St. Christoph? With all of the blue still in it? Sit down, and I will paint you.',
      late: 'I have done the morning in pencil. The afternoon will have colours. Thank you.',
      fell: 'The red has got into the white. I have always wanted to try that.',
    },
  ],
  whistler: [
    {
      ...{ id: 'bananabread', name: 'Banana bread for Luc', kind: 'carry', from: 'joyce', to: { person: 'luc' }, item: 'bread', par: 660 },
      ask: 'Luc has been shovelling since six, and he never stops for lunch. Would you take him this, over on the other mountain?',
      on: 'Luc is at the top of 7th Heaven. Take the gondola across, ski down Expressway, and ride the chair up.',
      thanks: 'Banana bread, and it is warm! Do not tell Joyce, but I did have a sandwich.',
      late: 'It has seen more of Blackcomb than most people do in a day. Thank you.',
      fell: 'It is more of a banana pancake now. I have nothing against pancakes.',
    },
    {
      ...{ id: 'forgotten', name: 'The radio on the counter', kind: 'tell', from: 'joyce', to: { person: 'gord' }, hours: [15.2, 16.1], gives: 'hat' },
      ask: 'Gord has left his radio on my counter again. The lifts stop at half past four. Would you go up to the peak and tell him?',
      on: 'Gord is at the top of the Peak Express, and the lifts stop at half past four.',
      thanks: 'Half past four? I had better make a start, then. Here, have a toque. That is a hat, if you are not from here.',
      lost: 'The lifts have stopped. Gord will work it out when it gets dark',
    },
    {
      ...{ id: 'moose', name: 'The moose mitten', kind: 'find', from: 'priya', to: { person: 'priya' }, item: 'glove', what: 'the mitten' },
      spots: [[-1119, -3884], [-1150, -3883], [-1157, -3913]], // prettier-ignore
      ask: 'One of the children has come in with one mitten. The other one has a moose on it. It must be beside the practice slope.',
      on: 'It is very small, and there is a moose on it. It must be beside the practice slope in the Upper Village.',
      found: 'A very small mitten with a moose on it',
      thanks: 'There is the moose! She was much more worried about him than about her hand.',
    },
    {
      ...{ id: 'hopping', name: 'The ski that kept going', kind: 'find', from: 'gord', to: { person: 'doug' }, item: 'ski', what: 'the ski' },
      spots: [[-2602, 2387], [-2811, 2310], [-2939, 2209]], // prettier-ignore
      ask: 'Somebody stopped on Peak to Creek, and one of the skis did not. They have hopped the whole way down to Doug, in Creekside.',
      on: 'It must be beside Peak to Creek, high up. Its owner is with Doug, in Creekside.',
      found: 'One ski, with nobody on it',
      thanks: 'Five kilometres on one leg, and not one word of complaint. I will pass on the good news.',
    },
    {
      ...{ id: 'othermountain', name: 'The other mountain', kind: 'guide', from: 'luc', to: { x: 2603, z: 152, r: 40, name: 'The foot of Cloud Nine' }, par: 330 },
      ...{ guest: { name: 'Tim', x: 3487, z: -525, yaw: -2.2 } },
      ask: 'A young man is meeting his friends on Whistler. This is Blackcomb. He is beside Cloud Nine, waiting very patiently.',
      on: 'He is beside Cloud Nine, about a third of the way down. His name is Tim.',
      met: 'So that one over there is Whistler? That does explain it. May I ski behind you?',
      thanks: 'They say that they will wait. I have told them to have lunch first. Thank you',
      lost: 'Tim has joined a ski class. They were glad to have him',
    },
    {
      ...{ id: 'wall', name: 'A picture for the ski school', kind: 'carry', from: 'louise', to: { person: 'priya' }, item: 'parcel', par: 1500 },
      ask: 'This is for the wall of the ski school, and it is nearly dry. Would you take it to Priya, all the way down in the Upper Village?',
      on: 'Take Burnt Stew Trail, the Harmony chair and the gondola across, and ski down. Priya is in the Upper Village.',
      thanks: 'Is that the bowl behind Whistler? It looks so quiet. We will hang it where it is loudest.',
      late: 'The wall has been bare since October. It did not mind another hour. Thank you.',
      fell: 'There is a thumb in the sky. The children will say that it is a cloud.',
    },
  ],
  valleys: [
    {
      ...{ id: 'oldcheese', name: 'Two years in a cellar', kind: 'carry', from: 'colette', to: { person: 'basile' }, item: 'parcel', par: 1500 },
      ask: 'Basile is up on Mont Vallon, and lives on apples when he paints. Would you take him a proper piece of cheese?',
      on: 'Basile is at the top of Mont Vallon. Its gondola begins at the far end of the valley, behind Mottaret.',
      thanks: 'It has been longer in a cellar than I have been a painter. I am almost sorry to eat it. Almost.',
      late: 'So it has seen the whole valley on the way. For a cheese from a cellar, that is a big day.',
      fell: 'This kind of cheese has no holes. Now it has one. I shall paint it like that.',
    },
    {
      ...{ id: 'dogradio', name: 'What the dog has buried', kind: 'tell', from: 'fernand', to: { person: 'etienne' }, hours: [15.2, 16.1], gives: 'hat' },
      ask: 'Étienne’s dog has buried the radio again. The last cabin goes at half past four. Would you go up the Cime Caron and tell him?',
      on: 'Étienne is at the top of the Cime Caron, and the last cabin goes at half past four.',
      thanks: 'Half past four? The dog knew, and said nothing. Here, take this hat. He has only slept on it once.',
      lost: 'The cabin has stopped. Étienne will see the lights go on, and the dog knows the way down',
    },
    {
      ...{ id: 'thrown', name: 'The mitten that flew', kind: 'find', from: 'margaux', to: { person: 'margaux' }, item: 'glove', what: 'the mitten' },
      spots: [[3706, -8670], [3788, -8648], [3755, -8874]], // prettier-ignore
      ask: 'One of mine threw a snowball, and the mitten went with it. It must be beside the children’s slope, below here.',
      on: 'It is very small. It must be beside the children’s slope in Courchevel, the Jardin d’Enfants.',
      found: 'A very small mitten, with a snowball in it',
      thanks: 'And the snowball is still inside! He will want to throw it again. This time I shall tie the mitten on.',
    },
    {
      ...{ id: 'soloski', name: 'A ski with good balance', kind: 'find', from: 'etienne', to: { person: 'fernand' }, item: 'ski', what: 'the ski' },
      spots: [[-2579, 7921], [-2034, 8040], [-1990, 8012]], // prettier-ignore
      ask: 'A ski went past me on its own, in a very good tuck. Its owner is with Fernand in Val Thorens. It took the red run, the Cime.',
      on: 'It must be beside the run called Cime, high up. Its owner is with Fernand, in Val Thorens.',
      found: 'One ski, still pointing downhill',
      thanks: 'He has been clearing snow for me with the other one. What a pity. He was just getting good at it.',
    },
    {
      ...{ id: 'glasses', name: 'A pair of glasses', kind: 'guide', from: 'odile', to: { x: 263, z: -5572, r: 40, name: 'The foot of Biche' }, par: 240 },
      ...{ guest: { name: 'Tim', x: 1147, z: -5202, yaw: 1.7 } },
      ask: 'A young man has left his glasses in my soup. He is beside the blue run Biche now, asking a snow gun for the way.',
      on: 'He is beside Biche, on the Méribel side, some way down. His name is Tim.',
      met: 'Are you a person? The last three were not. May I ski behind you?',
      thanks: 'You were a dark spot that knew the way. I could not have wished for a better one',
      lost: 'Tim has followed another dark spot. It may have been a tree',
    },
    {
      ...{ id: 'fortyhats', name: 'Forty red hats', kind: 'carry', from: 'basile', to: { person: 'margaux' }, item: 'parcel', par: 1300 },
      ask: 'I have painted Margaux’s class: forty red hats on white. Would you take it to her in Courchevel? It is dry, I think.',
      on: 'Margaux is beside the children’s slope in Courchevel. Ski to Mottaret, and go over the Saulire.',
      thanks: 'All forty of them, and they are standing still! I have waited years to see that.',
      late: 'They have all gone home, and here they are again. Thank you. I shall have to count them once more.',
      fell: 'One of the hats has run. I know exactly which child that is.',
    },
  ],
  davos: [
    {
      ...{ id: 'nutcake', name: 'Nut cake for Wolfgang', kind: 'carry', from: 'ursina', to: { x: 985, z: -885, r: 7, yaw: 0.8, name: 'The bench at Wolfgang' }, item: 'bread', par: 640 },
      ask: 'The signalman at Wolfgang has had one apple since six o’clock. Would you leave this nut cake on the bench by the station?',
      on: 'The bench is by the station at Wolfgang. Take run 42 to the Gruobenalp, and run 16 down from there.',
      note: 'A note lies on the bench',
      thanks: 'Every train will be on time today. I have cake',
      late: 'I had begun to look at the pencil. The cake is better',
      fell: 'Crumbs, mostly. A signalman has a spoon for that',
    },
    {
      ...{ id: 'count', name: 'The man who counts snow', kind: 'tell', from: 'ursina', to: { person: 'reto' }, hours: [15.2, 16.1], gives: 'hat' },
      ask: 'Reto counts snowflakes on the Weissfluh, and has put his radio off for it. The last cabin goes at half past four. Tell him?',
      on: 'Reto is on the Weissfluh. Take the cable car, and then the next one to the summit. The last cabin goes at half past four.',
      thanks: 'Half past four? And now I have lost count. Never mind. This hat was for number five thousand, but you have earned it.',
      lost: 'The cabin has stopped. Reto will count his own steps on the way down',
    },
    {
      ...{ id: 'cabglove', name: 'A glove for the night shift', kind: 'find', from: 'flurina', to: { person: 'flurina' }, item: 'glove', what: 'the glove' },
      spots: [[2425, -9843], [2442, -9550], [2484, -8813]], // prettier-ignore
      ask: 'I waved to the moon last night, and it kept my glove. It flew out of the cab somewhere along run 4.',
      on: 'It is red, and it must be beside run 4. The Schaffürggli chair goes up to it.',
      found: 'A red glove that smells of engine oil',
      thanks: 'I had to steer all night with one hand in my pocket. Some of the lines on run 4 show it.',
    },
    {
      ...{ id: 'applause', name: 'Half a pair', kind: 'find', from: 'lieni', to: { person: 'menga' }, item: 'ski', what: 'the ski' },
      spots: [[-2135, 10186], [-2385, 9927], [-2750, 9350]], // prettier-ignore
      ask: 'A man took off a ski to clap for me, and it left along run 8. He is with Menga in Davos Platz now, trying skates.',
      on: 'It must be beside run 8. The man is with Menga in Davos Platz, and the train goes there from Glaris.',
      found: 'One ski that did not stay for the second tune',
      thanks: 'He will be glad. He can skate as far as the barrier. After that the barrier does the work.',
    },
    {
      ...{ id: 'fifth', name: 'The fifth mountain', kind: 'guide', from: 'flurina', to: { x: 1744, z: -8617, r: 40, name: 'The foot of run 4' }, par: 420 },
      ...{ guest: { name: 'Tim', x: 2278, z: -10099, yaw: 2.18 } },
      ask: 'A young man is standing beside run 4, inside a very big map. This morning he asked my machine the way. It was parked.',
      on: 'He is beside run 4, some way down from the Schaffürggli. His name is Tim.',
      met: 'Five mountains on one map, and I have been lost on four of them. May I ski behind you on this one?',
      thanks: 'That is all five. Your tracks were easier to read than the map, and they fold better',
      lost: 'Tim has found some other people to follow',
    },
    {
      ...{ id: 'flower', name: 'A flower in winter', kind: 'carry', from: 'balz', to: { person: 'menga' }, item: 'parcel', par: 780 },
      ask: 'This one has flowered in my window, months too early. Menga sees nothing but ice all day. Would you take it down to her?',
      on: 'Menga is in Davos Platz, by the Bolgen lift. The railway goes down from the Schatzalp, and the street does the rest.',
      thanks: 'A real one? It goes on the dashboard of the ice machine. Then it has the best view of the game.',
      late: 'It has shut for the night. A sensible plant. Thank you.',
      fell: 'One leaf fewer. Balz counts them, so we shall say nothing.',
    },
  ],
  home: [
    {
      ...{ id: 'post', name: 'The post for the valley', kind: 'carry', from: 'ida', to: { person: 'karl' }, item: 'letters', par: 240 },
      ask: 'This is the post for the valley. Karl reads the postcards first, so do not hurry.',
      on: 'Karl is beside the foot of the lift.',
      thanks: 'The sun is out in Italy, it says here.',
      late: 'You read the postcards as well, then.',
      fell: 'Snow on the stamps. They will think that it is from the North Pole.',
    },
    {
      ...{ id: 'home', name: 'The way home', kind: 'guide', from: 'ida', to: { x: -70, z: 780, r: 45, name: 'The foot of the lift' }, par: 330, gives: 'hat' },
      ...{ guest: { name: 'Tim', x: 344, z: -460, yaw: -0.8 } },
      ask: 'A young man went down Watercolour with his map upside down. I think that he is still standing there.',
      on: 'He is beside Watercolour, not far down. His name is Tim.',
      met: 'Is this the way to the lift? I have tried it both ways up. May I ski behind you?',
      thanks: 'I could see where you went. That was all I needed. I have two hats. Take one, please',
      lost: 'Tim has found some other people to follow',
    },
    {
      ...{ id: 'mitten', name: 'One mitten', kind: 'find', from: 'karl', to: { person: 'karl' }, item: 'glove', what: 'the mitten' },
      spots: [[272, -318], [204, -115], [173, 385]], // prettier-ignore
      ask: 'I found a child without a mitten. No, the other way round. It must be beside Watercolour.',
      on: 'It is red and very small. It must be beside Watercolour.',
      found: 'A very small red mitten',
      thanks: 'They were waiting right here. Such a cold hand, and such a big smile.',
    },
  ],
  mayrhofen: [
    {
      ...{ id: 'cheese', name: 'Supper for the night shift', kind: 'carry', from: 'zenzi', to: { person: 'wastl' }, item: 'bread', par: 330 },
      ask: 'Wastl drives his machine all night and forgets to eat. Would you take him bread and grey cheese, down to the Horberg?',
      on: 'Wastl is at the Horberg. Run 53 goes along the ridge, and run 31 goes down to him.',
      thanks: 'I could smell it before I could see you. That is how it should be.',
      late: 'It has grown stronger on the way. That happens to all of us.',
      fell: 'Now there is snow on it. At last somebody has salted it.',
    },
    {
      ...{ id: 'signal', name: 'The eagle on the signal', kind: 'tell', from: 'luis', to: { person: 'hias' }, hours: [14.6, 15.8], gives: 'hat' },
      ask: 'My eagle likes to sit on the signal, and then no train dares to leave. Would you warn Hias, before the lifts shut?',
      on: 'Hias is at the station in Mayrhofen. The cable car goes down, and so does run 5.',
      thanks: 'So that is why it has been red since lunch! Here, a hat. He only takes the ones with feathers.',
      lost: 'The lifts have stopped. Hias has seen for himself who sits up there',
    },
    {
      ...{ id: 'postbag', name: 'The post over the top', kind: 'carry', from: 'hias', to: { person: 'nandl' }, item: 'letters', par: 1800 },
      ask: 'This bag is for Nandl in Lanersbach. By road it gets there tomorrow. Over the top, somebody quick is there today.',
      on: 'Nandl is in Lanersbach. Go up the Penken, take the 150er Tux, and ski on by way of the Eggalm.',
      thanks: 'Over two mountains, with all of that? I shall have to run to keep up with my own post.',
      late: 'Still before the road. Put it down, and then yourself.',
      fell: 'A few of them are wet. Those are the bills, so nobody will mind.',
    },
    {
      ...{ id: 'plumbline', name: 'Not the Plumb Line', kind: 'guide', from: 'wastl', to: { x: 490, z: -727, r: 40, name: 'The foot of run 33' }, par: 240 },
      ...{ guest: { name: 'Tim', x: 1213, z: -559, yaw: -2.4 } },
      ask: 'A young man went up for the Plumb Line, looked over the edge, and walked away again. He is beside run 33 now.',
      on: 'He is near the top of run 33, on the way down from the Knorren chair. His name is Tim.',
      met: 'It is as steep as a roof! I have only ever been under one. May I ski behind you?',
      thanks: 'I only looked at your skis. The mountain I shall look at from the café',
      lost: 'Tim has found some other people to follow',
    },
    {
      ...{ id: 'leftglove', name: 'The left glove', kind: 'find', from: 'nandl', to: { person: 'nandl' }, item: 'glove', what: 'the glove' },
      spots: [[-4350, 1196], [-4484, 1338], [-4706, 1550]], // prettier-ignore
      ask: 'I took off a glove to ring a doorbell, and it has not come home with me. It must be beside run 77b.',
      on: 'It is red, and a left one. It must be beside run 77b, above the village.',
      found: 'One red glove, a left one',
      thanks: 'There it is. With one bare hand, every letter is urgent.',
    },
    {
      ...{ id: 'garnet', name: 'A garnet for the chapel', kind: 'carry', from: 'rosina', to: { x: 874, z: 154, r: 7, yaw: 0.6, name: 'The bench' }, item: 'letters', par: 700 },
      ask: 'The chapel on the Penken is built like a garnet, and has none. Would you leave this one on the bench beside it?',
      on: 'The bench is below the chapel, on the ridge of the Penken. Run 53 goes past it.',
      note: 'A note lies on the bench',
      thanks: 'So small, and it lights up the whole room. Thank you',
      late: 'It was in the rock for thirty million years. It did not mind the wait',
      fell: 'Not a scratch on it. I hope the same goes for you',
    },
  ],
}
export const jobsOf = (area) => JOBS[area] || []

// How near is near enough, in metres, and how fast somebody may still be going, in metres a second.
const MEET = 6,
  SLOW = 3,
  TAKE = 2.5,
  LOOK = 40 // from here on they have to look for it themselves

/* ---------- one job at a time ---------- */
// `s` is what is kept of it: which one, how far it has got, when it began, how often they fell, and the place where the thing lies.
// `went` is true for somebody who has let the map take them, which is quick, but not what `par` is for.
export const start = (job, sec, pick = 0) => ({
  id: job.id,
  stage: job.kind === 'find' || job.kind === 'guide' ? 'go' : 'back',
  at: sec,
  falls: 0,
  went: false,
  spot: job.kind === 'find' ? pick % job.spots.length : undefined,
})
// Something that was kept in a file, or null when it is not a job that can go on. The world has gone on without them meanwhile, so nobody
// waits with a guest or with news.
export function resume(jobs, s, sec) {
  const job = s && typeof s === 'object' && jobs.find((j) => j.id === s.id)
  if (!job || job.kind === 'guide' || job.kind === 'tell' || !['go', 'back'].includes(s.stage)) return null
  const fresh = start(job, sec - (Number.isFinite(s.took) ? Math.max(0, s.took) : 0), Number.isInteger(s.spot) && s.spot >= 0 ? s.spot : 0)
  return { ...fresh, stage: job.kind === 'find' ? s.stage : 'back', falls: s.falls > 0 ? 1 : 0, went: !!s.went }
}
export const kept = (s, sec) => s && { id: s.id, stage: s.stage, falls: s.falls, spot: s.spot, went: s.went, took: Math.round(sec - s.at) }
// Where they have to go now, as { x, z, r, name, about }. `about` is true for a place that is not told exactly.
export function goal(job, s, people) {
  if (s.stage === 'go') {
    if (job.kind === 'guide') return { x: job.guest.x, z: job.guest.z, r: 9, name: job.guest.name }
    const [x, z] = job.spots[s.spot]
    // The middle of the circle is not where it lies, or the way to it would give it away.
    return { x: x + 9 * Math.sin(s.spot * 2 + 1), z: z + 9 * Math.cos(s.spot * 2 + 1), r: LOOK, name: `Look for ${job.what}`, about: true }
  }
  if (!job.to.person) return job.to
  const { x, z, name } = people.find((p) => p.id === job.to.person)
  return { x, z, r: MEET, name }
}
// Goes on with it. `now` is { x, z, sec, speed, busy, shut, riding, gap }: `busy` is somebody who lies in the snow or sits in a lift,
// `shut` is whether the lifts have stopped, and `gap` what guest.js says about whoever follows them. The answer is the word for what has
// happened, or nothing: found, met, there, lost.
export function step(job, s, now, people) {
  // Whoever was in the last chair has until the top to say it.
  if (job.kind === 'tell' && now.shut && !now.riding) {
    const to = goal(job, s, people)
    if (Math.hypot(now.x - to.x, now.z - to.z) > 500) return 'lost'
  }
  if (job.kind === 'guide' && s.stage === 'back' && now.gap === 'lost') return 'lost'
  if (now.busy) return ''
  if (s.stage === 'go') {
    if (job.kind === 'guide') {
      if (Math.hypot(now.x - job.guest.x, now.z - job.guest.z) > 9 || now.speed > SLOW) return ''
      s.stage = 'back'
      return 'met'
    }
    const [x, z] = job.spots[s.spot]
    if (Math.hypot(now.x - x, now.z - z) > TAKE || now.speed > 9) return ''
    s.stage = 'back'
    return 'found'
  }
  const { x, z, r } = goal(job, s, people)
  // Whoever has only just been asked stands beside the person it goes to as well, when that is the same one.
  return Math.hypot(now.x - x, now.z - z) < r && now.speed < (job.kind === 'guide' ? 6 : SLOW) && now.gap !== 'far' ? 'there' : ''
}
// What is said at the end, and whether that was quick.
export function outcome(job, s, sec) {
  const took = sec - s.at,
    star = !!job.par && took < job.par && !s.went && !s.falls
  return { took, star, text: (s.falls && job.fell) || (job.par && (took > job.par || s.went) && job.late) || job.thanks }
}

/* ---------- what has been done ---------- */
// `book` is what is kept: { done: { bread: { n, best, star } }, hat }.
export function finish(book, job, { took, star }) {
  const was = book.done?.[job.id] || { n: 0 },
    clean = Number.isFinite(was.best) ? was.best : Infinity
  return {
    ...book,
    hat: !!book.hat || job.gives === 'hat',
    done: { ...book.done, [job.id]: { n: was.n + 1, best: Math.round(Math.min(clean, took)), star: !!was.star || star } },
  }
}
export const isDone = (book, id) => !!book.done?.[id]
// What a person would like to ask for at this hour: what has never been done comes first. `again` is whether it has been done before.
export function wants(jobs, book, who, hour, shut = false) {
  const open = jobs.filter((j) => j.from === who && (!j.hours || (hour >= j.hours[0] && hour < j.hours[1] && !shut)))
  const urgent = (j) => (isDone(book, j.id) ? 2 : j.hours ? 0 : 1),
    job = open.sort((a, b) => urgent(a) - urgent(b))[0]
  return job ? { job, again: isDone(book, job.id) } : null
}
// The stamps that go into the sketchbook for it.
export function stamps(jobs, book) {
  const done = (list) => list.filter((j) => isDone(book, j.id)).length,
    carries = jobs.filter((j) => j.kind === 'carry'),
    hat = jobs.find((j) => j.gives === 'hat')
  return [
    { id: 'carry', picture: 'carry', name: 'Still warm', text: carries.length > 1 ? `Carry ${carries.length} things for somebody` : 'Carry something for somebody', has: done(carries) === carries.length },
    { id: 'hat', picture: 'hat', name: 'The woolly hat', text: `Somebody would give you theirs: ${hat?.name || ''}`, has: !!book.hat },
    { id: 'heart', picture: 'heart', name: 'Known up here', text: `Help everybody with all ${jobs.length} things`, has: done(jobs) === jobs.length },
  ]
}
