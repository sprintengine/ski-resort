# Fresh Paint

A mountain made of brush strokes, and a day to ski it with your friends.

First you choose a mountain on a painted globe, where gold shimmers over every place that you can ski. Press the Alps to come near to them, and
then one of the places there. Drag to turn the globe, because Whistler is on the other side, and zoom with the wheel, two fingers or + and -.
A few mountains have no lifts, such as Everest. They are among the others, and a helicopter takes you up.
**All places** is a list of them, for whoever knows the name.
Fresh Paint Mountain is on no map, so it has an island in the Atlantic. Press a mountain and you come down to it, with the names of the places
where a day can begin. The runs that you can ski to from the chosen place light up in their colours. Press it again, or **Ski from
here**, to fly there. Escape goes back up to the globe, and B does so on a game pad. The game remembers the last place. On Fresh Paint Mountain you start at the top at 8:00. Pick a run: Watercolour is the easy one. Vermilion has the jumps, two steep pitches and some
tight turns. India Ink drops down four pitches of more than 30 degrees, one of them full of bumps. Palette Knife is a short
cut off Vermilion, along a narrow shelf over a cliff. Or leave them all behind and find your own way down. Take the lift back up as often as you like, but
the last chair goes at 21:00. After that you have one run left.

You can ski at night too. A few runs have floodlights, which come on at dusk, and their lifts go on until 21:00. All the other lifts
shut at 16:30. On Fresh Paint Mountain it is Watercolour. In Wengen it is Bodmi, a short slope with a drag lift above Grindelwald. In St. Anton the
Nassereinbahn stays open, and nearly four kilometres of easy runs are lit from its top down to Nasserein. Whistler, Courchevel,
Mayrhofen and Davos have a lit slope each as well.

Besides these, the best-known resorts of every continent are there as they really are, with their runs, lifts, villages, woods, timed runs, animals and hidden places. They have
no people to talk to, jobs, pubs or lit slopes yet.

At night the piste machines come out as well and comb the runs, and you can see their lamps from across the valley. They stop for
whoever stands in front of them.

You need not wait for the evening. **Take a break** in the menu lets the time pass in the dark until the hour that you choose, today or the next
day, and you ski on from where you were. It works when you ski alone, because everybody who skis together shares one clock.

## Play

```sh
npm install
npm start
```

Then open <http://localhost:8080>. **Ski alone** runs only on your own computer. **Ski together**
puts you on the one mountain that everyone else is on, at the same time of day. Every player has their name over
their head, and an arrow at the edge of the screen points to the ones you cannot see. There is room for 16.

In the desktop game, **Ski together** in the menu also opens your mountain to the others on your network, or joins theirs. The same
page is on the title, under **Who to ski with**. In a browser one person has to run `npm run host` for that. It shows the address that everybody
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
| Turn right round, until you go across the hill | keep holding A or D |
| Turn back up the hill and climb | hold S, or pull the stick back. Or drag the view round to look up it, and hold W |
| Flick the tails round to one side | tap A or D twice |
| Turn very sharply, also among moguls | tap A or D three times |
| Whip the skis round in a tight turn, and lose a little speed | hold S for a moment while you turn |
| Slow down in a snowplough, and turn round and come back towards the camera once you stand | hold S |
| Stop hard, sideways | hold S and turn, hold S for longer in a turn, or tap S twice |
| Push with your poles, kick off from your skis, or climb | hold W when you are slow |
| Skate off fast when you are slow | hold shift |
| Press forward and go faster | hold W when you are fast |
| Crouch to soak up bumps, or tuck your knees in the air | hold space |
| Jump, wherever you are, and speed up as well on the far side of a bump | let go of space |
| Spread your skis in the air to fly further, or tuck to land sooner | hold W or S, once you are off the snow |
| Turn round in the air to ski backwards, or to the front again | tap W twice |
| Do a trick in the air | press space again, see [Tricks](#tricks) |
| Move the camera | the mouse, or the arrow keys. Escape gives you the pointer back |
| Look up at the summits, on any slope | move the mouse up, or hold the down arrow. The view comes down again once you ski on |
| See yourself from near, from far or from a drone | C |
| Take out the camera, and put it away | P. Then drag or steer to look, + and - to zoom, and space to take a photo |
| Take a lift, a cable car or a train | E, when you are near it. The rest happens by itself |
| Skip the rest of a fall from a cliff | X, on the keys as on a pad, or Skip on a phone |
| Leave the queue again | E, or hold S for a moment. E on the way out takes you back in |
| Skip to the top, once you are on the lift | E |
| Get off at the top | nothing. Turn as soon as you want to go your own way |
| Talk to somebody, or use what is in front of you, such as the sign of a timed run | E |
| Take your skis off to walk, and put them on again | X, once you have stopped. It is in the menu as well |
| Walk, with your skis off | W A S D, the way that you look, and hold shift to hurry |
| Go down a wall of rock on a rope | E, at the edge of it. S goes down and W back up, A and D go to the side, and space kicks off from the rock |
| Pick up a snowball, and throw it at whatever the dot is on | F, and F again or a click |
| Fire your rockets, once you have found them | hold Z |
| See the records | Tab, or Records in the menu and on the map |
| Open the map, to see where you are or to go somewhere else | M |
| Drop a marker where you stand, to try a bit again | B |
| Go back to a marker, from a list of them | G |
| Go back to the nearest slope, when you are stuck | R, or the menu. E does it too once you have tried to get away for a while |
| Turn the sound and music off and on | N |
| Stop, change the settings, or go back to where you started | Escape, or the Menu button |

The snow in the villages and round the lifts and the stations is trodden down or combed, and so are the gentle ways from one lift to the next, so
it is as firm as a run. So is the track under a drag lift, where everybody's
skis have worn grooves. Everywhere else beside the runs it has settled: skis go in to the ankles there, and whoever walks sinks in deeper.

The keys, the stick of a game pad and a thumb all steer in the same way: the way that you push is the way that you go on the screen, whichever way you or the
hill face. Up is where the camera looks, and left is the left as you see it, even when that is up a bank. Pulling back brakes while you are moving. Once you
have stopped for half a second you turn round and come back towards the camera, up the hill if need be, and the view stays where it is. Set **Steering**
to **The skier’s left**, under Controls in the settings, to turn to your own left and right with the keys and the stick instead. There, pulling back once you
stand pushes you backwards.

On skis you plant a pole as a turn begins: the hand on the inside reaches forward and down the hill, the tip touches the snow, and your weight comes
forward over the skis with it. It shows the most on steep runs, among moguls and when you tap two or three times. On gentle runs and in long carves there
is little of it or none. It is only how you move, and changes nothing about how the skis turn.

Uphill you go from one ski to the other: you fall forward onto it, slide on it for as long as it lasts, and push off from its edge onto the next one, while
your poles push as well. So you are faster after each push and slower at the end of each slide, and on average as fast as if you were pushed all the time.
The steeper it is, the shorter the slide and the further out the tips, until you only step up in a herringbone.

Your upper body faces wherever you look, as far round as a back can turn, while the skis go their own way under it. With the drone it
faces down the run.

On a tablet or a phone, a stick on the left steers and a button on the right crouches. Push the stick
where you want to go on the screen, and you turn that way and push on. Pull it down to stop, and hold it there to turn round and come back. In the air it turns you and flips you. Drag on the right to move the camera.
The button says what it does now, such as Leave in the queue for a lift and Skip on the lift. Others come beside it when there is
something for them to do, such as Get on near a lift, Snowball on the snow, or Rockets once you have found them, Grab in the air, or Start run at the sign of a timed run. The small button in the corner opens the menu, which has
everything else: the map, the camera, where two fingers zoom, and the other views.

Hold a phone or a tablet on its side. The game waits while it is upright, and when you go away to another page. It begins with a plain
picture, and paints more once it knows how much the device can do. It remembers that for the next time. If the picture was ever zoomed
in and does not go back, the game offers to put it right.

A game pad works from the title onwards, on a computer as on a phone or a tablet. Press any of its buttons to begin. You can go from the
pad to the keys or the screen and back at any time. To ski with others or to turn the sound off, use the menu.

| Do this | With a game pad |
| --- | --- |
| Steer, push with your poles and stop | the left stick, the way that you want to go on the screen. Back brakes, and then brings you back towards the camera |
| Push on, or slow down | the right trigger, or the left one |
| Skate off fast | press the left stick while you push on. It lasts until you stop pushing |
| Crouch, and let go to jump | the lowest button (A on many pads) |
| Get up | the lowest button |
| Skip to the top of a lift | the lowest button or the left one |
| Take a lift, talk to somebody, or use what is in front of you, such as the sign of a timed run | the left button (X on many pads). In the air it does the same as the lowest one |
| Leave the queue for a lift | the right button (B on many pads), or hold the stick down for a moment |
| Take your skis off to walk | the cross (D-pad) to the right, or the left button beside rock. Then the left stick walks, and the cross to the right or the lowest button puts them on again |
| Go down a wall of rock on a rope | the left button, at the edge of it. Then the left stick down, and the lowest button to kick off |
| Pick up a snowball, and throw it | the button over the right trigger (RB on many pads), twice |
| Fire your rockets, once you have found them | hold the button over the left trigger (LB on many pads) |
| See the records | Records in the menu. The buttons over the triggers change between today and all time |
| Flick the tails round | the right button (B on many pads). With the stick in the middle it swaps sides each time |
| Spread your skis in the air to fly further, or tuck to land sooner | the right trigger or the left one |
| Turn round in the air to ski backwards, or to the front again | the right trigger twice |
| Do a trick in the air | pull the left stick to flip or spin, or hold a bumper or the right button, see [Tricks](#tricks) |
| Turn the globe | the right stick, and the earth goes the way that you push it. The triggers bring it nearer |
| Choose a place on the globe | the left stick or the cross goes to the next name on that side, and the globe comes round to it. Then the lowest button |
| Move the camera, or turn the model of a mountain | the right stick, and the triggers bring them nearer |
| Choose from a list | the left stick or the cross, and then the lowest button. The right one goes back |
| See yourself from near, from far or from a drone | the highest button (Y on many pads) |
| Take out the camera | the cross up. The triggers zoom, the lowest button takes the photo and the right one puts it away |
| Drop a marker, and choose one to go back to | the cross down, and the cross to the left |
| Open the map | View, Share or minus |
| Choose a place on the map, and go there | the left stick or the cross, and then the lowest button. The triggers bring it nearer |
| Go back to the last lift top from the map | the highest button |
| Open and close the menu | Menu, Options or plus |
| Go to the next page of the settings | the buttons over the triggers |

On the map, a triangle is the top of a lift, a square is a station and a dot is a place to start. Click or tap one, or go from one to the
next with the arrow keys, and **Ski from here** takes you there. Your friends are on it as well. Drag to turn the map, and zoom with
the wheel, two fingers or + and -. The model of a mountain turns and zooms in the same way.
The compass on the map points north, because many mountains open with another side at the top. Press it to turn north to the top.

Where a lift or a train sets you down and no run begins, as on the Jungfraujoch or on Mont-Gelé, an orange signpost says where a way down leads and how far that is, and
small orange flags stand along it. Nobody grooms it, apart from the glacier, and you can go any other way.

The way back to the top of the last lift that you took is on the map and in the menu.

**Back to the slope**, in the menu, gets you out of a hole, a wood or a gully. It is the first choice after a cliff as well. The picture
goes dark for a moment and you stand on the nearest run. On a mountain without runs it is a way down or open snow near by.

**Drop a marker**, in the menu too, puts a red flag in the snow that only you can see. You can have eight, and one more takes the place of the oldest. **Go back to a
marker** shows a list of them, the last one first, so nothing happens until you choose one, and B, Escape or **Stay here** leaves you where you are. On a
phone **Try again** opens the list for as long as there is a marker, and on a game pad it is the cross to the left, or the left button after a fall. You start from a standstill.

When you ski alone, the menu stops the world. When you ski together, the others ski on. The settings are in it and on the title:
how the picture is drawn, how loud everything is, how the camera turns, and which key does what. They are kept in the browser.
**Invert vertical** and **Invert horizontal**, under Camera, turn the camera the other way round, for the mouse, the arrow keys, a thumb and a game pad.
**Maximum frames per second** goes as high as your screen does, because a browser draws no more often than that.
It begins at 60, because more than that is a lot more work and hardly anybody sees it.
**Custom**, under Graphics, lists every effect by its usual name, from anti-aliasing to vignette, and each can be switched on or off.
**Field of view** is under Camera.
**Reduce camera movement**, under Camera, is for whoever feels sick. The camera goes along with you, and nothing but you turns, tilts or zooms it,
on the snow, on a lift and in the helicopter. The view from the drone then only looks on from further away.
**Other skiers**, under Game, says how many people are on the runs and at the lifts: none, a few, some or a crowd. When you ski together, the
lifts are equally busy for everybody, and only the runs follow your own choice.
**Show frames per second**, under Graphics, puts the frames a second that you really get in the top right corner while you ski.

A browser holds the sound back until you click or press a key once.

Before you ski for the first time, a few pages show the controls that you are using, and the mountain waits until you have read them. **Skip**
or Escape leaves them out, and the lessons after them too. Where a day begins at the top of a chairlift, such as on the Lauberhorn, you
come up on the chair for its last seconds and get off.

After that, short lessons show these moves one at a time, with the control that you are using. Each one goes once
you have made the move. The cross on them puts them away, and so does Menu, Options or plus on a game pad. **Replay the tutorial** in the settings
shows the pages and the lessons again, and so does an address with `?lessons` in it.

The camera looks along the run, and along the road in a village, but it does not turn at every bend. It comes round by itself only when the
way on is more than 60 degrees away from where it looks. Otherwise it stays where you point it, and pushing on takes you there. Trees that
hide you give way, and behind a house it comes closer, or swings round, so that you always see yourself. The drone keeps a mountain
behind you, and turning it chooses another one. When you talk to somebody or take a lift, the view glides there if it looks the same way, and
otherwise the picture goes dark for a moment instead of swinging round.

You stand still behind the camera in your hand, and everybody else goes on. On a lift you can take it out as well. It tells you what it
sees, and the menu has a sketchbook that asks for about twenty photos on each mountain: a peak in the last sun, somebody going past, an ibex
at dawn. A photo that fits takes the place of the pencil drawing. The camera gets a longer lens when you have ten of them.
The book keeps small copies in the browser, and you can save or share one from there. A setting also saves every photo as a file, as sharp
as a 4K screen. The desktop game does that by itself. Deer live in the woods, and in the Wengen valley there are ibex and
chamois on the steep ground.

A few people are always in the same place, each beside a pole with an orange pennant: at the hut at the top and at the foot of the lift,
or at six places round Wengen. Stop beside one and press E, or the button that says Talk. They have something for you to do: take
bread to somebody while it is warm, look for a glove, tell somebody that the last chair is about to go, or show Tim the way down, who skis
where you have skied and calls when you are too far ahead. An orange name in the picture says where to go. Nobody is ever cross. If
you do not stop on the way and do not fall, you get a star. The menu has a page with your jobs, where you can also leave one for today, and
the sketchbook has a stamp for some of them. One job on each mountain earns you a woolly hat, which you can then wear instead of the
helmet. When you ski alone, Ida and Lotti let you wait by the stove for the first light or the last. Your friends see your hat, but not what
you carry, nor Tim.

Turning moves only your skis, and the snow does the rest. Hold a key and you curve round until you go across the hill, or up the bank beside a road, but you need room, and more
of it the faster you go. For a tight bend, brake for a moment while you turn, and the skis whip round. In a crouch you go faster and turn less. When you are slow, you lean forward and swing the tails round. Groomed
runs are quick and quiet. Beside them the snow is firm as well. You sink in to your ankles, glide on top as you pick up speed, and are only a little slower than on
a run. There are cliffs out there, and deer.

Powder is another snow, and it only lies where an area in `public/areas.js` has some, and on the test slope. Stand still in it and you sink in to your thighs. As you pick up speed you come up and glide
on top, and every turn presses you down into the snow and throws you up out of it again, so swing from side to side and let it carry you. Hold the key for a
rounder turn, which does not skid there. A jump goes highest on the way up. It is slower than a run, and the snow flies.

Whatever is painted as bare rock is rock: skis do not hold on it, and you fall. The railway is no place to ski either. You fall on the
rails, a train knocks down whoever is in front of it, and where the track stands over the snow there is a wall under it. Cross it where a run or a road does:
over the boards between the crosses, or under a bridge.

Whoever goes over a high cliff tumbles on down for as long as the mountain is steep, which on Everest can be two kilometres of it. You can watch all of it, or skip it with X. Once they
lie still, or you have skipped it, you choose where to go on.

Where rock lies in the way, stop above it, take your skis off and walk down. You carry them on your shoulder, a board or a sledge under your arm, until
you stand on snow again and put them back on. On foot you do not slide or fall off anything: you go slowly where it is steep, down as much as 60 degrees and
up as much as 50, and stop at the edge of whatever is steeper, or go along it. The view stays the way that you point it all the while. On a phone **Walk** is a button beside
rock. Walking a run in a resort does not count as skiing it. Your friends see you walk, and `public/foot.js` is how it goes.

Where the rock is too steep to walk you can go down it on a rope. Stand near the edge, on foot or on your skis, and the game offers it wherever
there is a wall of 6 metres or more. You tie the rope to a stake, turn to the wall and lean back into it. Then you walk down, or kick off and drop a few
metres at a time, which is much faster. The rope is 60 metres long, and on a higher wall you tie another one. You cannot fall off it, and you let go of it by yourself
where you can stand again. Your friends see you and your rope. `public/abseil.js` is how it goes, and `public/ropework.js` draws the rope.

Everybody leaves tracks: faint thin lines on a groomed run, a wide wedge in a snowplough, a smear in a skid and in powder one deep trough with crumbled edges.
The snow that they throw in a big turn or with the brake lies beside the track as strokes of the brush, which point the way that it flew.
The faster and the harder the turn, the more of it there is and the further it goes. Skis that are only tipped over a little throw none.
Powder flies off the skis to both sides, and in a turn high and wide to the outside of it. The graphics card works out where each bit of it goes.
Whoever sprints on skis, or skates up a hill, leaves a line for each push, now to the left and now to the right. A snowboarder who pushes leaves footprints beside the
board, and whoever runs with a sledge leaves them behind it.
Your own stay longest.

The runs are smooth in the morning and get more tracks all day, most of all where people come to a lift and set off from it. New ones only come
where you are not looking. Your own tracks stay until the night, when machines comb the runs and it snows.

The others on the runs are beginners, who wander from side to side, people who ski well, and a few experts who make short, quick
turns. Beginners keep to the easy runs. They have no eyes for you, so leave them room. Nobody skis through a queue, though: the queues lie
beside the runs, and where one has to begin on a run, everybody goes round it and whoever stands in it.

Whoever you ski into feels it as much as you do. A slow bump is only a brush, a faster one makes you stagger, and a fast one puts you both
down in a burst of snow, with the skis flying. The people of the mountain get up again and ski on.

For a snowball, come within 32 m of somebody. With a mouse you aim yourself: put the dot in the middle of the picture on them and throw. The
throw allows for how fast you both go. With a thumb or a pad, in the view from the drone, or when the mouse does not look round, a ring
closes round the nearest one in front of you, and the ball finds its own way to them.
Your hits are counted.
It works on everybody who is on the snow: on a run, on the way to a lift or from it, in a queue or in front of a pub. Whoever has not only
just got up goes down and tumbles, gets up, and carries on. Those who stood in a queue or at a table walk back to it, and whoever misses
their chair that way takes a later one. The people who are always there, such as Lotti and Karl, fall as well, and have something to say
about it.

The others ski down to a lift, wait in its queue and ride up again, and at the top they set off down the next run.

Friends can run into you and hit you with a snowball too, but never at the start, in a queue, on a lift, in a timed run or when you have
only just got up, and not again and again. If you want none of it, set **Who you can crash into** to **No one**, or turn off **Other players can hit you with
snowballs** in the settings. They count for you alone, and nobody can knock you down against them.

Skis do not hold on bare rock, and nobody can climb a wall. You scrape along the front of a house, fall if you ski into it, and slide off
its roof if you land there.

In the Wengen valley the runs do not end where the village begins. Its roads are cleared, and skis hardly slow down on them, so ski on
between the houses. Blue signs with a train, a cabin or a chair on them say which way it is to the next station or lift and how far,
and orange stakes stand beside the way.

Where there is a real bar, there is a pub. The names are made up, but the noise is not. You hear it as you ski past, and the guests raise
their mugs to you.

A few metres of rock only throw you, but nobody lives through a fall down more than 22 m of it. You then choose between the top of the last
lift and any other place on the map. Yellow and black ropes hang where a run goes close by such a wall. They stop you when you are slow, and
at speed you go through them. Further out there is only a sign, and a red edge at the top of the screen when you are heading for a cliff.

On the steep pitches, flick from side to side and hold the second tap to brake, or hold one long skid after another. The
smooth, shiny patches of a colder white are ice, and skis hardly leave a track on them. Stay upright or lean over only a little, and your skis hold on them. Lean hard on your edges, and they slip away to
the side until you straighten up. If you go on forcing a hard turn or a hard stop there, you fall.

Ice is snow that has melted and frozen again. It lies on the steepest parts of the runs, and at the bottom, on the roads and between the houses
of the villages. The menu says what the snow is like, beside the time of day:

- **Good snow** is as you know it.
- **Slush** is a mild day around noon. The runs are wet, and grey slush lies where ice lies on a cold day. It is heavy: it slows you down, and turns
  take longer to begin.
- **Icy** is after such a day: from late in the afternoon through the evening, and most of all first thing in the morning, until the sun has been on
  it. Runs are faster and edges and brakes hold less. A day that stays cold melts nothing, so it hardly gets icy.
- **Fresh snow** lies on everything after a snowfall, and covers the ice. It is a little slower. By noon it is skied in.

**Snow conditions** in the settings, under **Game**, keeps it one way. A timed run is always on good snow.

## Explore a mountain

After **Ski alone** or **Ski together** the game asks whether you want to explore or to start anywhere. Choose **Explore**, and you begin at the
very top of a mountain with a blank map. It paints itself in wherever you go, and shows a run in its colour once you have skied most of it and come out at its end, however many days that takes.

Ski wherever you like. Nothing on the screen tells you where to go, but the first lift is on the map if you want one. Whoever explores alone does not wait long for a cable car, because the
clock goes on in the dark until the next cabin comes in.

Go up with a lift, and you have discovered its top. From then on you can start there. A map to explore only takes you to places that you
know, a train only tells you the names of stations that you know, and after a cliff you go back to the nearest slope or to the last place that a lift or a train
took you to. A dotted ring on the map is a lift that you have seen and not taken, and a question mark is where it goes.

Some huts and lookouts are on no map. An easel stands at each of them, and a pencil cross appears on yours when you have been near one.
**Black runs** in the menu lists the black runs of the mountain. Each one is completed once you have skied it to its end, and gets a star when you do it
without falling. After a fall you have to begin again at the top. A run that forks needs every branch, one at a time if you like. It counts in every kind
of game, and what you had completed before counts too. Runs without a name or a number are left out. `public/black.js` goes by the runs of each mountain.

**Map progress** in the menu says how much there is left, and can begin with a blank map again. All of it can be found with lifts,
trains and skis. Some of them are at a landmark, and tell you a line about it. Every mountain has a map of its own, which stays in the browser, and so has every friend that you ski with.

Every mountain also has discoveries: small things that stand on a patch of combed snow and tell a true story, a legend or a mystery of that place.
Press E at one to read it, or read it again on the Discoveries page of the menu. Whoever skis into a real village gets to know its name. Most of the bigger ones have a painted board with their
real history, and somebody beside it who has heard rumours of what is still hidden, and roughly where. A finish stands where a valley leaves the map.

A mountain is at 100% when you have skied its runs, ridden its lifts, found its starting points and hidden spots, and seen 85% of the land round them.
**The whole game** has a percentage as well, in which every mountain counts the same. It is on the home screen once you have skied somewhere, over the globe,
and in **Map progress**, and the name of each mountain that you have been to says how far you are there. A new mountain in the game makes it go down a little.
`total` in `public/mode.js` adds it up.

With **Start anywhere** the whole map is there and you can start at any place. **Unlock the whole map**
in the settings, under **Game**, changes between the two in the middle of the game, and your map goes on painting itself.

### Landmarks

What people come to see on a mountain stands where it really does. The Mourne Wall goes 21 km over the mountains round Slieve Donard, past three
towers, two old graves and an ice house. There are Piz Gloria, the Sphinx on the Jungfraujoch and the Staubbach Falls near Wengen, the twisted spire
of Davos, the garnet chapel above Mayrhofen, the ski jumps of Le Praz, a bridge that hangs from the peak of Whistler Mountain, and more. A jump
takes you over the Mourne Wall, and where people ski a lot the snow has drifted over it. There are prayer flags on
the summit of Everest and tents at its camps, climbers go up and down K2 as well, and the Gilkey Memorial stands above K2 Base Camp. On Fresh Paint Mountain somebody has left their things.

## The glacier

Above Wengen the train goes on from Eigergletscher through the Eiger to the **Jungfraujoch**, at 3,460 m. From there the **Aletsch Glacier** goes
down for five and a half kilometres. A trodden track shows the safe way, and it is on the map. Beside it are crevasses, blue and up to 15 m deep. You can
jump over a narrow one if you are fast enough. Whoever falls in lives, and **R** or **E** brings them out onto the snow below it. No lift goes back up, so call the
helicopter with **E** on the way down or at the end.

## The helicopter

**Helicopter** in the menu opens the model of the mountains with a helicopter on it. Click anywhere, drag it, or move it with **W A S D** or the
left stick, and **Drop in here** takes you there: onto any summit, ridge or open slope that is on the map. Drag the mountains to turn and tilt
them, and scroll to come nearer. White triangles are the summits, and yellow diamonds are places that are known to be good for landing, which are
also on the map. Where the ground is too steep or full of trees it lands as near as it can, see `public/land.js`. It flies in from behind, looking
the way that you are going to ski, and the view does not swing round. **E** also skips a
flight.

**Fly it yourself**, on the same card, puts you at the controls a little way before the spot. **W** and **S** go forwards and back, **A** and **D** turn, **Space**
goes up and **Shift** comes down. On a gamepad that is the left stick and the triggers, and on a phone the stick and two buttons. It climbs over
whatever is in front of it by itself. Come down onto the snow anywhere to get out, or press **E** and it lands on the best snow below. When you stop
well below the place that it brought you to, **E** calls it, and you fly from there. It needs open snow to land on. **M** in the air opens the model again.

Some mountains have no lifts and no runs at all, so the helicopter is the only way up. They are a group of their own on the globe.
**Slieve Donard** is the Mourne Mountains in Northern Ireland under more
snow than they have ever had, from Slieve Meelmore down to Newcastle and the Irish Sea. The coloured lines on its map are ways down that were
worked out for the game between real places. Nobody grooms them, and nothing on the mountain marks them.

**Mount Everest** has its summit, the South Col, Lhotse, the Western Cwm and the glaciers on both sides, and **K2** has Broad Peak across the glacier.
The real faces are steeper in places than anybody could ski, so more snow lies on the ways down than there ever is. The rest is as steep as it is.

## Skis, a snowboard or a sledge

**Your character** on the title, or **Character** in the menu, is where you choose what you ride and what you look like: the colour of your coat, trousers,
helmet, goggles, bag, boots, gloves and whatever is under your feet, your skin, and whether you have a bag at all. On a board you also
choose which foot is in front. Drag the picture to turn it round. **Random outfit** puts something together for you. Everything is open from the
start, it is kept in the browser, and your friends see you as you are. An older version of the game shows them the nearest of eight looks.

The keys are the same for all three, but they do not do the same:

| | Skis | Snowboard | Sledge |
| --- | --- | --- | --- |
| Turning | quick from edge to edge | a little wider, and slower over to the other edge | wide, with a foot in the snow |
| Holding a turn | curves round until you go across the hill | skids | slides a little, but never goes across the hill |
| S | a snowplough | goes across the hill and slides down on its edge, over the heels unless you steer | both heels in the snow |
| Twice to one side | flicks the tails round | flicks the board round | nothing |
| W when slow | poles and kicks | one foot out, as on a scooter | the feet |
| A sprint | skates | the same foot, harder | runs behind and jumps on |
| Powder | slow | floats, and is faster | slowest |
| Hops and landings | | hops a little higher | hops low, and takes less of a drop |
| Ice | | you fall sooner | you stay up for longer |

### Which skis

On skis you also choose a pair, under **Skis** in the same place. You can change them at any time, from the menu too. The numbers on that page are
the ones that the game goes by.

| | Width | Turn radius | On the runs | On ice | In deep snow |
| --- | --- | --- | --- | --- | --- |
| All-mountain | 82 mm | 13 m | a bit of everything | hold a little | sink a little |
| Slalom | 66 mm | 10 m | the quickest from edge to edge | sharp | sink deeper |
| Racing | 68 mm | 21 m | the fastest, and they hold best at speed | the sharpest | sink the deepest |
| Freeride | 98 mm | 16 m | a little slower over to the other edge | blunter | float |
| Powder | 116 mm | 19 m | slow, and lazy from edge to edge | slip early | float the most |

Friends see that you have wide skis, but not which ones. A timed run may be skied on any of them.

About three in ten of the others are on boards, and a few are on sledges, where it is not too steep for them.

## Rocket skis

A pair of rocket skis is hidden on every mountain, in the same place for everybody. They glow in neon orange and red, far from the runs and from everything
else that there is to find, and no map shows them. If you come across them, go up to them and press E, and you take your own skis off and put them on.

From then on you have them anywhere on that mountain. Hold Z, the button over the left trigger or Rockets on a phone, and they fire: about twice as fast
down the hill as other skis, and straight up it as well. Braking puts them out. Behind you burns a trail of fire in red, orange and yellow, all
the way down the mountain, and it glows for 20 minutes. Friends see your rockets and your trail too.

The menu takes them off and puts them on again, once you stand still, and the browser remembers that you have found them. Timed runs are skied on your own skis, and
nothing that you do on the rockets counts for a record.

## Tricks

Crouch, let go two to four metres before the lip of a jump, and press again in the air. Then steer. On a game pad you only pull the stick in the air.
A short press jumps high enough for a half spin or a grab. A flip needs a longer crouch, or a real jump.

| In the air | Keys | Game pad | Touch |
| --- | --- | --- | --- |
| Flip or spin | hold space, and steer | pull the left stick, or hold A and steer | hold Trick, and steer |
| Grab a ski | hold shift, and steer | hold a bumper, and steer | hold Grab, and steer |
| Strike a shape | hold Q, and steer | hold B, and steer | tap Grab, hold it, and steer |

| Steer | Flip or spin | Grab | Shape |
| --- | --- | --- | --- |
| nowhere | Safety | Safety | Spread eagle |
| back | Back flip | Tail | Backscratcher |
| forward | Front flip | Nose | Daffy |
| left | Left 180, 360, 540, 720 | Mute | Spread eagle |
| right | Right 180, 360, 540, 720 | Japan | Spread eagle |
| back and to the side | Rodeo 540, cork 720 | Stalefish | Backscratcher |
| forward and to the side | Misty 540 or 720 | Truck driver | Daffy |

Without a button, forward and back choose how far you go. Hold forward and you spread out on the air and fly about a fifth further. Hold back and
you tuck in and land about a fifth sooner, for a landing that you would have jumped over. A key that you have held since the snow does nothing until you
press it again, so a jump that you leave alone is the same as ever. On a game pad the right trigger takes you further and the left one brings you
down sooner, because the stick is for flips and spins. A stick that you have pushed since the snow does nothing until you let it go once. The trick button,
space or A, also takes the way that you have been steering since the snow, if you press it in the first half second of the jump.

A turn goes on for as long as you hold the button, so let go of it once you are round, or it takes you over again if there is air
for it. If you let go of a flip early you still come round, but more slowly, so begin early. A spin that you let go of may stop half way. While you hold a
grab, the turn that you are in goes on until it is round. Every flip, a spin, and each different grab or shape in one jump counts as
a trick, and two of them make the jump worth twice as much, three of them three times, up to five times. The points are yours once
you have landed. If you come down a little crooked you only keep half of them. More than about 40 degrees off, or with your skis across the way
that you fly, you catch an edge and fall, and they are all gone.

If you land backwards, you ski on backwards. You steer as you always do, and look over your shoulder. Push forward twice in the air (the right trigger on a game pad), without the
trick button, to turn round to the front again, or from the front to the back. You cannot push yourself along backwards, and when you get slow
you come round to the front by yourself.

### Snow parks

Davos, St. Anton, Mayrhofen, Whistler, the Three Valleys and Mürren have snow parks where the real ones are. They are on the map under their names, and a sign at the top of each says what is in it.

- **Jumps**: ski straight at the red flags. They throw you up by themselves, and a hop at the blue line takes you higher. Land beyond the second blue line.
- **Rails and boxes**: ski up the little ramp, or land on one from the air. Steer to lay your skis across it, and steer back to straighten them. Let go of space to hop off.
- **Halfpipes**: ski up a wall at an angle, and you come down onto it again facing back into the pipe. Let go of space on the way up to go higher.

Skiing into the side of a rail at speed is a fall.

The menu has the whole list, with the keys that you have chosen. A board and a sledge have grabs and shapes of their own, on the same
keys, and the menu shows those of what you ride.

## Timed runs and records

Beside the top of many runs stands a sign that says Timed run. Stop at it, or ski past it slowly, and press E. A card shows the goals of the run and
asks whether you want a timed run or a trick run. You are brought to the start, and after three, two, one the clock runs. E goes past the countdown. Ski between the two flags of every gate until you are under the banner. The time is
shown on the way at some of the gates, with how far you are ahead of your best run or behind it. The run is over if you miss a gate, leave
the run, stand still for too long, or take a lift. A fall only costs time. For a few seconds after the end E starts the same run again,
and the menu can give one up.

Every timed run has three goals, each with a star: two times to beat, and to finish without a fall. You need not reach them all at once. The first
time is for whoever skis well, and the second for whoever hardly brakes. `public/goals.js` works them out from the length of the run and how steep
it is. The stars are on the sign as well, once you have a time.

On a trick run the points count and not the time. Whatever you land waits until you ski through the next gate, and then it is yours. If you fall
before that, it is lost. The same trick again is worth half as much each time, so do different ones. A trick that you begin before the finish still counts.

A pale skier shows your best run while you race. The settings can put them away.

Red eyes on two poles are a speed trap. It measures you over 30 metres, takes a picture, and shows your speed on the board behind it.
You have to be on your skis for at least half of the way. The longest jump, the best trick and the highest speed that you hold for a second count anywhere.

Tab shows the records of today and of all time. Alone they are your own, and the browser keeps them. When you ski together, the best ones go on a
board that everybody on the mountain shares, with your name, and a day ends at midnight in Switzerland. The settings can stop
that, and Delete my records on the board takes yours away again. It is a friendly board. The server only takes what fits with where it saw you ski, but that does not
stop a program that skis in a believable way.

## The race from the top to the bottom

Every mountain with timed runs has one race against everybody at once, such as the Wengen Stampede. It begins under the orange arch at the top, where 39 racers
wait in rows. Press E there and choose how good they are: Easy, Medium or Hard. You are put behind them, and after three, two, one all forty set off at the same time. The first one to the bottom wins.

Nothing is written on the screen on the way down but your speed. Flags stand along both sides, boards with arrows on the outside of every bend,
and arches halfway and a kilometre before the finish. They are only there for the race. Nobody else skis on the run then, and people stand beside it and watch. If you miss a gate or
lose your way you are put back on the course, which costs time but does not end the race. You can run into the others and throw snowballs at them, and whoever
falls loses the time. A small stroke of paint at the finish says your place and your time. Your best place and your fastest time are kept for each mountain and each level.

The racers are the same on every mountain, each with a name, clothes and a way of skiing of their own. Max wears all black or all red and never brakes, Hans is only there for lunch,
and Piet has brought a sledge.

They ski by the same physics as you, so none of them can turn, brake or speed up in a way that you could not. How to ski each race they have learned by skiing it thousands of times:
`tools/practise.js` changes a little of where they go and how fast, and keeps what was quicker. On Hard the best of them come close to that, and on Easy they are much more careful.
Shoulder to shoulder you lean on each other and slide apart. It takes a real crash, at 27 km/h or more, to knock somebody over.

With friends the card also has **Wait for others**. Everybody on the mountain is told, and can join with E from wherever they are. The card with the time shows how many people and how
many racers there are. It begins after 45 seconds, or when whoever opened it presses E. The same 39 racers are there for all of you.

## Running the shared mountain

`npm start` keeps the shared records in `records.json`, and `RECORDS` names another file. On Cloudflare they are in a Durable Object of their
own, called Book, with one for each mountain.

### Deploying

Every merge into `main` goes live by itself. GitHub runs the tests, and when they pass it sends the game and its server together to
Cloudflare, as `.github/workflows/deploy.yml` says. Pull requests are only tested. How it went is under Actions on GitHub, and "Run workflow"
there, on `main`, sends it again.

It needs two secrets in the repository, under Settings, Secrets and variables, Actions. Until both are there the deploy fails and nothing goes out.

- `CLOUDFLARE_API_TOKEN` is a token made from Cloudflare's template "Edit Cloudflare Workers", for your account and the zone of your domain.
- `CLOUDFLARE_ACCOUNT_ID` is the number of the account, on the page Workers & Pages.

Everybody who skis together is cut off for a second or two and comes back by themselves, at the same time of day. Whoever is in the middle of
a day keeps the old version until they load the page again, and what they open for the first time after that, such as the map, may not work
until they do. The game and the server also work when one of them is older than the other: records, crashes and snowballs between friends then
stay off, and everything else goes on. Only the desktop game needs the new server to join at all.

If something is wrong, revert the merge on GitHub and merge that, and the version before goes live again when its tests pass. `npx wrangler@4
rollback` is quicker and does the same until the next merge. The records and the time of day stay.

Cloudflare never rolls back past a deployment that adds a line to `migrations` in `wrangler.jsonc`, and Book is such a line. The older game can
still be sent again as a new deployment, if it keeps what that line needs. For Book, add `{ "name": "BOOKS", "class_name": "Book" }` to
`bindings`, `{ "tag": "v2", "new_sqlite_classes": ["Book"] }` to `migrations` and `export class Book extends DurableObject {}` at the end of
`worker.js`. Never change or take out a line of `migrations` that has been deployed.

To send it by hand, run `npm ci`, `npm test` and `npm run deploy`. That sends the files in this folder and not those on GitHub, so check out what
you mean to send. The next merge into `main` replaces it.

`public/_headers` says what the page may load, on Cloudflare and with `npm start`. A new script in `index.html` itself, or anything from
another address, has to be named there, and a test looks after the first of these. It also lets the browser keep the fonts, the music and the
sounds for a week without asking. Everything else is asked for each time and mostly answered with "not changed", so that nobody ever plays with
files of two versions. A new recording therefore needs a new name.

### Taking a name off the board

If a name on the board has to go, set the secret `ADMIN`, in the environment or with `npx wrangler secret put ADMIN`, and ask for it:

```sh
curl -X DELETE -H "Authorization: Bearer $ADMIN" 'https://<your address>/play?area=wengen&name=<the name>'
```

Without that secret nobody can. The gates, the signs and the speed traps are in `public/courses`, a file for each mountain, which `node tools/courses.js <area>`
makes. When a gate moves, `VERSION` in `public/courses.js` has to grow, and the times of all runs start afresh. A new mountain does not need that.

## The test slope

A hill for trying how skiing feels on different slopes and snow. It only works on your own computer, and the public site doesn't have it. In this
folder, run

```sh
npm install
npm start
```

and open <http://localhost:8080/?area=test>. **T** opens the panel and **R** starts again from the top. On a touch screen both are buttons.

- **Controls**: how the skis answer you. The third style is the one that the live game has, and the panel begins with it. The first is how the game was before, two are quicker ones of our own, four imitate what people write about
  Snow Riders, SSX, Steep and Grand Mountain Adventure. They are not copies, because nobody outside those studios knows the numbers. You steer with all of them as in
  the game. **1** to **7** choose one while you ski. On a game
  pad a touch of L1 (LB) is the next one, and holding it starts again from the top. A slider makes the turns sharper or softer, and **Last turn, 45°** is how long it took from
  when you pushed the stick until you went 45° further round. The styles are in `public/feels.js`, the live one is `TURNS` in `public/ski.js`, and `me.feel` there is what they change. They are only for skis.
- **Slope**: how steep it is (0 to 45°), its shape, moguls, rollers, jumps or a half-pipe, and how far it tilts to one side.
- **Snow**: groomed, deep, slush, ice, or all of them side by side, on any day that `public/conditions.js` knows or anything between them. A day or
  a number that is added there appears in the panel by itself. Give it a name in `TEST` of `public/testbed.js`.
- **Run**: how fast you set off, and the time of day.

The panel shows the slope, the speed, how far the skis are on edge and how far they slide while you ski. The address always has what is chosen, so
`?area=test&slope=34&surface=ice&bumps=moguls` opens the same hill again.

`node tools/turns.js` does the same moves with every style on a plain slope and prints how long each takes: a turn with the stick held, half held and in a crouch, from side to
side, with a dab of the brake, and stopping, leaning forward and crouching. `--slope`, `--snow` and `--speeds` change the slope, the snow and how fast they go.

`public/.assetsignore` keeps its files off the public site, and `areaOf` in `public/areas.js` knows it only on your own computer or network.

## How it is painted

There is no filter over the picture. Every stroke belongs to something in the world: a patch of snow, a
branch, a sleeve or a part of the sky. The paint therefore stays where it is as you ski past it.

- `public/start.js` shows the title and then the globe, and loads the game once you have chosen a mountain from
  `public/areas.js`. `public/earth.js` reads the heights of the
  real earth and squares them, so that the great mountains tower over the rest, and `public/globe.js` paints it and turns it. Its strokes come
  from `public/dabs.js`, as those of the ground do. The earth is only painted afresh when it moves. While it stands still, only the gold is
  drawn over a picture of it, 24 times a second. The maps are in `public/globe`, see `tools/globe.py`. `public/regions.js` says which
  mountains share a name from far away, and `public/spread.js` finds room for the names. Then comes the model of one mountain. `public/carve.js` works out the shape of the model, `public/relief.js` paints it, and `public/model.js` turns it
  and flies into it. An address that ends in `?area=wengen` skips all of it, and `&from=murren` says where to start. The game shows the
  same model as its map. `public/picker.js` has the words round it, and `public/facts.json` the numbers under each name. What is
  said of the starts of a mountain is in `public/facts/<id>.json`. Run `node tools/facts.js <id>` when the runs, the lifts or the places to start have changed. `public/loading.js` tells the bar how far the game is.
- `public/ahead.js` fetches the files of the game while you look at the globe, and the land of a mountain while you look at its model. It
  names every file that the game starts with, and `test/ahead.test.js` says when one is missing. Nothing is worked out or sent to the
  graphics card while the globe is on its way to a mountain, see `rest` in `public/globe.js`.
- `public/areas.js` has the mountains. Those that are made from one small file each, `tools/areas/<id>.json`, are in `public/resorts.js`, which
  `node tools/resorts.js` writes. That list is all that the game loads of a mountain that nobody has chosen. `public/local.js` brings what only one of
  them needs: its timed runs, the places where its helicopter lands, and `extra.json`, if it has one, with its herds, its easels and its pages
  of the sketchbook. A mountain may have none of these, and no pubs, jobs or lit runs either. Nothing that is loaded for one mountain may grow with
  the number of mountains.
- `public/text.js` has all the words that a player reads, and is the only file to change to improve them. How to do that is written at the top
  of it. The names of real mountains, runs and lifts come from the map data. `public/words.js` puts the words into `index.html`.
- `public/credits.js` names whoever has to be named, and `public/company.js` is the page of the desktop game for skiing on one network.
- `public/world.js` makes the mountain, the runs and the trees.
- `public/maker.js` runs all of that in a worker, so that the page never stands still, and `public/maps.js` makes the pictures that
  the painter needs.
- `public/input.js` has the one table of what a player can do, and which key, thumb button and button of a pad does it. Something new
  needs one call of `input.add`, which is explained at the top of it. `public/touch.js` has the stick and the buttons for the thumbs, and
  `public/pads.js` reads a game pad and moves through everything that lies in front of the game, which has to say so with `pad.screen`.
- `public/glass.js` keeps a browser from zooming and scrolling under the fingers. Only what has the class `scrolls` can be scrolled.
- `public/glyphs.js` has the pictures on the buttons, all drawn with one pen. Names and big numbers are in Federo, whose letters flare like
  those of the logo, and everything that has to be read is in Inter. The colours of the page are at the top of `public/index.html`.
- `public/buttons.js` draws the buttons and sticks of a game pad, as they look on a PlayStation, an Xbox or a Nintendo one. Wherever a text
  tells somebody with a pad what to press it has one of these pictures, such as `{a}` or `{lsUp}` in `public/text.js`, and never the name.
- `public/settings.js` keeps what a player has chosen. Any part of the game adds its own options with `settings.add` and listens with
  `settings.on`, and `public/menu.js` shows them. `public/options.js` has those that are there from the start. `public/full.js`
  fills the screen, on a phone or a tablet from the first touch on.
- `public/keys.js` turns the key that was pressed into the one that the game was made with, so only it knows that a key has moved.
  A new key is added with `action`.
- `public/pace.js` decides when a picture is drawn, counts them, and says how sharp each one is.
- `public/lessons.js` knows the first lessons and when each one has been done, and `public/teacher.js` draws them.
- `public/stream.js` keeps 4 km of ground ready round you in a place that is too big to load at once. `public/chunks.js` is the
  worker that fetches it in pieces from a folder such as `public/wengen`, and `public/unpack.js` reads them.
- `public/paint.js` draws everything as strokes, and moves the sun and the shadows.
- `public/daylight.js` has what the richest pictures do with the sun: paint that stands up from the canvas, beams in the haze, and shadows
  with the shape of what throws them. An address with `?area=home&sandbox` opens `public/sandbox.js`, where each of them can be switched on
  and off, and measured.
- `public/testbed.js` is the panel of the test slope, `public/slope.js` makes its ground and `public/slopemaker.js` is the worker that does so.
- `public/fresco.js` paints the ground and the sky as one coat. The colours of the snow are worked out once,
  into pictures round you, and used again until you have moved on, and the strokes come from a small picture that says for every spot
  where the middle of its stroke is. That is a small part of the work of loose strokes, and as sharp as the screen. `relief` in
  `quality.js` makes the paint thick, so that it catches the sun.
- `public/steady.js` keeps thin strokes far away from glittering from High up: every picture is drawn a part of a dot to the
  side of the last one, and mixed with those before it. A photo is drawn without it.
- `public/ice.js` gives ice its hard shine and the fine scratches of the edges, from Medium up. Its colour comes from `snow` in `paint.js`.
  `fresco.js` keeps how icy each place is in the last number of its pictures.
- `public/film.js` is what a camera and its film do to the finished picture: vignette, bloom, depth of field, motion blur, lens flare,
  chromatic aberration, colour grading, film grain and sharpening. It also has the ambient occlusion. `quality.js` says which quality has
  which, and whatever is off is left out of the shaders.
- `public/quality.js` lists how rich the picture can be, and decides when it gets less sharp because frames come late. The menu
  chooses one, and an address with `&quality=ultra` or `&strokes=coarse` does so for one visit. On a phone or a tablet
  `public/headroom.js` finds out while you ski what it can do. `public/blocks.js` knows where loose rocks lie.
- `public/ski.js` is how a skier moves. It draws nothing, so it can be tested by itself. `RIDE` has one column for
  each kind of rider, with everything that makes them handle differently.
- `public/tricks.js` knows the tricks: how the body holds each one, what it is called and what it is worth. `moves()` gives them as a
  list. `public/score.js` shows them and adds them up, and `onTrick` and `onJump` in it tell whoever wants to know about each one.
  `gather` says what the body does while it turns over, from how far the flip has gone: a reach up, a ball, and opening out to land. `turnsOver` and
  `tossed` in `public/riders.js` draw that on skis and on a board.
- `public/camera.js` keeps the camera behind you, and `public/along.js` finds the way that the run goes, which is where it looks.
  `public/views.js` chooses between the near view, the far one and the drone, which is in `public/drone.js`. `public/cuts.js` goes from one
  camera to another, such as onto a lift: it never swings the view round, because that makes people feel sick.
- `public/photo.js` is the camera in your hand. `onPhoto` in it tells whoever wants to know about each photo.
- `public/subjects.js` works out what is in a photo, and `public/challenges.js` has the pages of the sketchbook that ask for it. Another page
  is one more line there. `public/journal.js` keeps which are done, `public/album.js` the pictures, which stay in the browser, and
  `public/sketchbook.js` draws the book, with the pencil drawings from `public/pencil.js`.
- `public/people.js` has the people who are always there: their places, clothes and words. `public/jobs.js` has what they ask for. Another
  person or job is one more entry in its list, and the tests look whether everybody stands clear on the real ground.
  `public/guest.js` is how Tim follows you, `public/folk.js` draws the people and what is carried or lost, `public/talk.js`
  is the card that somebody speaks on, and `public/errands.js` joins all of that with the game.
- `public/goeson.js` makes the next picture come also when one goes wrong, and gets a player out of whatever keeps going wrong.
- `public/night.js` says which runs have floodlights and which lifts stay open for them, and finds room for the masts. Another lit run is one more
  line there. `public/floodlights.js` draws the masts and their lamps, and the light on the snow is in the shaders of `public/paint.js`.
- `public/pubs.js` has the pubs, and `public/bars.js` draws them. Another one is one more line there, and a test looks for room.
- `public/groomers.js` knows where the piste machines are at any second of the night, and `public/nightshift.js` draws them, their lamps and
  the snow that they have combed. `lit` in both says which runs have floodlights, and nobody works on those before 21:20.
- `public/lines.js` finds ways down through the trees, and draws the old tracks that are there already.
- `public/crowd.js` is everybody else on the mountain: beginners in a snowplough, those who have done it for years, and experts. Where
  each of them is follows from the shared clock alone, so friends see the same people without a word about them. Nobody comes or goes
  while you look. `knock` puts one of them down for some seconds, and they catch up afterwards. A change that puts anybody
  elsewhere needs a new `VERSION`.
- `public/throng.js` says how much of that crowd is there for each choice of **Other skiers**. Whoever sees fewer people sees some of those that the others see.
- `public/contact.js` knows when two people touch, how hard, and when somebody has to be left in peace. `public/clash.js` lets that happen to
  you, the crowd and your friends. Everybody decides for themselves whether they fall, and says so with `OPEN` in `public/flags.js`, so
  nothing happens with an older version of the game or of the server. `public/dolls.js` throws everybody else about, also those who only stand there.
- `public/ball.js` is how a snowball is aimed and flies, and `public/snowballs.js` puts it in your hand and draws it, the ring and the dot.
- `public/tow.js` makes the track under a drag lift firm and level, with ramps where it would be too steep, and `grooves` in `paint.js` draws what skis have worn into it.
- `public/yards.js` says where the snow is combed besides the runs: round the lifts and stations, and on the ways between lifts that `tools/links.js` finds.
- `public/parks.js` knows the snow parks: how their jumps and halfpipes are built into the snow, where the lips and rails are, and who is on them. `tools/parks.js` lays them out from the list in `tools/parks.json`, and `public/parkland.js` draws the rails, boxes, flags and signs. `onRail` in `public/ski.js` is how a slide goes.
- `public/tracks.js` works out what skis, a board or a sledge leave in the snow, and `tracks` in `paint.js` draws it.
- `public/thrown.js` paints where the snow lands that skis throw, as strokes that point the way it flew, and `public/bank.js` works out how much of it there is and how far it goes.
- `public/worn.js` lists the tracks that the whole day leaves on the runs and round the lifts, and `public/wear.js` draws them into three small pictures of the ground, which `fresco.js` looks at.
- `public/skier.js` stands you and your friends on the snow, and knows what happens in a fall. The body itself is not made of strokes:
  `public/body.js` has its shape, `public/riders.js` its poses, `public/cloth.js` how it is lit, and `public/loadout.js` its colours.
  Everybody else on the mountain is that same body, drawn in one go by `riders` in `paint.js`.
- `public/queue.js` is the queue for the lift, and who gets on which chair.
- `public/homing.js` finds a lift near the end of a way down, and the way from there into its queue.
- `public/arrivals.js` has the people who ski down to that queue. They set off up the slope just early enough, so that nobody appears
  behind a lift. Whoever of the crowd is down asks for a place there with `claim`, and gets that of somebody who has not set out yet. `who`
  of a lift says who has which place, so that the same person stands in the queue and rides up.
- `public/departures.js` has the people who get off a lift. They ski on down a run that begins there, to the next lift where there is one, and
  otherwise go only once nobody can see them.
- `public/ways.js` is how you get into that queue and away from the top, at every lift. It also finds the places for the queues and the
  ways off. `onLift` in it tells whoever wants to know when you board a lift or get off, and `tops.last` is the top where you got off last.
- `public/signs.js` puts up signposts where the ways part, and `public/boards.js` letters them. The boards are the only things that
  are not strokes, because they have to be read.
- `public/signage.js` says what the signposts of each mountain look like, after photos of the real ones: the posts, the colours of the boards,
  and how they show how hard a run is. In North America that is a green circle, a blue square or a black diamond. A mountain without an entry
  has our own signs of wood, and a comment says where no photo was found and the signs follow those of the neighbours.
- `public/roads.js` lays the roads of a valley into its snow. `tools/roads.js` has found them on the map, and also how to get from the
  end of every run to a station or a lift.
- `public/solids.js` knows what is solid of a building: its walls, its roof and its balconies. Skiers are pushed out of them, and the
  camera comes closer rather than look through them.
- `public/facade.js` paints what a wall is made of, dot by dot: planks, stones, shutters and the rooms behind the windows. A wall is only
  one flat piece, and `mark()` writes on it what to paint. `public/trim.js` has what every house shares, such as lanterns and icicles.
  `public/homes.js` has the shapes of the houses in a valley, and `public/hamlet.js` draws them all.
- `public/village.js` builds the chalets and the lift, and `public/wildlife.js` looks after the deer, the ibex and the
  chamois.
- `public/rides.js` runs the lifts, cable cars and trains of an area. `public/ropeway.js` and `public/railway.js` work out where they are
  at any time, and `public/machines.js` builds them.
- `public/places.js` lists the places on the map that you can go to, and `public/journey.js` has the card for the one that you chose and
  the choice after a cliff. `map.knows` in `public/model.js` can hide a place.
- `public/explore.js` knows what somebody has seen of a mountain, and draws nothing. `public/explorer.js` follows the skier with it,
  `public/found.js` paints the moment when something is discovered, `public/sheet.js` is the paper that the map is painted on, and
  `public/mode.js` keeps the choice and the maps. The spots that no map shows are in `public/hidden.js`, with an easel from
  `public/easel.js` at each. `tools/explore.js` searches a mountain the way that a skier can, and a test proves with it that nothing is out
  of reach. An address with `?area=wengen&explore` begins like that at once.
- `public/crevasse.js` knows the crevasses of a glacier. `chunks.js` takes them out of the ground, so they are real gaps, and `paint.js` paints their walls blue. `tools/glacier.js` says where they are.
- `public/seracs.js` draws the ice towers of the Khumbu Icefall. `tools/icefall.js` says where they and the crevasses are, and keeps a way free between them.
- `public/marker.js` has the flags that somebody drops to come back to, and the page that asks which one.
- `public/waymarks.js` draws the orange flags along the ski route from the summit to Base Camp on Everest and K2, and the boards with the names of the famous places. `climb.js` says where they are.
- `public/marked.js` has the signposts and the flags of the ways down from where no run begins. They are `marked` in `area.json`, and `tools/marked.js` finds them:
  somebody made of numbers skis down each one, see `test/guided.js`, and a way that they do not get down is not marked.
- `public/climb.js` knows the path that people climb Everest by, and the one up the Abruzzi Spur of K2, where its ropes are, and who is on it at any time, from the clock that everyone shares. `public/climbers.js`
  draws them. `public/cornice.js` draws the snow that hangs over the edges of Everest and K2, with the colours and the strokes of the ground beside it. `public/lip.js` has its shape, and `tools/ridge.js` says where it is. The signposts of the way down are in `public/landmarks.js`, and
  their words are `SIGNPOSTS` in `public/text.js`. Whoever comes to the sign at the top has done a deed, see `TOPS` in `public/deeds.js`.
- `public/foot.js` is how somebody walks who has taken their skis off, and where they can. `public/abseil.js` is how they go down a wall on a rope, and
  `public/ropework.js` draws it.
- `public/rescue.js` finds the nearest part of a run for whoever is stuck, or open snow on a mountain without runs. Whatever makes holes in the
  ground gives the world a `lip(x, z)`: the firm edge for somebody who is in one, or else nothing.
- The famous mountains, such as the Matterhorn, the Eiger, Mont Blanc, Black Tusk, the Grand Teton and Everest, have a finer map, `fine.bin`, for how they look from far away, wherever `fine` is in the settings of an area. `peak` in `public/fresco.js` draws it in place of the rings of the ground from 1 km on. The colours of the rock
  in it come from satellite pictures, see `tools/fine.js` and `tools/tint.py`. How fine it is depends on `peak` in `public/quality.js`.
- `public/finds.js` puts the discoveries of a mountain among its hidden spots and its landmarks. They are in `public/finds/<area>.json`, and whoever
  opens one of those files knows them before they have been found. `public/keepsakes.js` draws them, `public/apron.js` lays the combed snow round
  them, `public/tale.js` shows a story, and `tools/finds.js` looks for a place for new ones. `public/towns.js` has the villages. `public/hosts.js` has who lives there,
  `public/ends.js` the ends of the map and `public/tiny.js` one more thing far from the runs. `tools/hosts.js`, `tools/ends.js` and `tools/tiny.js` look for their places.
- `public/landmarks.js` lists the landmarks of every mountain and says what is solid of them, and `public/monuments.js` draws them. A new
  one is a line in that list, with a `kind` that has a shape already or gets one there. What is said about it when it is found is in `FACTS` in
  `public/text.js`. Piz Gloria is in `public/machines.js`, because a cable car ends in it.
- `public/rocketry.js` draws the rocket skis: the pair that is hidden, the flames, their light and the trail of fire. How they go is `blastOff` in `public/ski.js`. Where
  they are is in `public/rockets/<area>.json`, and `tools/rockets.js` looks for the places. Do not open those files if you want to find them yourself.
- `public/ropes.js` hangs the ropes and the warning signs in front of the cliffs. `tools/cliffs.js` finds where they are needed.
- `public/clock.js` is the day that everyone shares. `public/break.js` is the page where you choose until when to take a break.
- `public/conditions.js` says from that clock how fresh and how frozen the snow is, how much the runs have been skied and how deep a ski sinks into them, `public/glaze.js` where it can freeze, and
  `public/frost.js` whether a place is ice now. The painter and `public/ski.js` go by the same map, so what looks like ice is ice.
- `public/music.js` chooses the songs for the time of day, which take turns. `tools/song.js` gets a new one ready for it.
- `public/wardrobe.js` is the screen where you choose your rider, and `public/mirror.js` draws the picture on it. They also work on the
  title, where no mountain has been chosen, so they must not load `public/paint.js`. A test makes sure of that. A saved look only
  holds the numbers of its colours, so `PALETTE` in `public/loadout.js` may never change its order. `SHAPES_OF` in `public/tricks.js` has
  the grabs and shapes of each kind, by the same numbers.
- `public/flags.js` names the bits in which friends tell each other what they are doing.
- `public/use.js` knows what E does here: the nearest thing that somebody has offered with `use.offer`.
- `public/progress.js` keeps what a player has done, in a drawer for each part of the game.
- `public/courses/<area>.js` lists the timed runs and the speed traps, `public/courses.js` holds those that have been loaded, and `courses.js`
  beside `server.js` loads all of them for the servers.  `public/course.js` knows their rules. `public/gates.js` puts up what stands on the
  snow for them, `public/race.js` is a run as you meet it, with the ghost from `public/ghost.js`, and `public/feats.js` watches the traps, the
  jumps and the speed.
- `public/racecards.js` is the page at its start, where you choose the level. `LEVELS` in `public/stampede.js` has them, and `STAMPEDE.levels` in `public/text.js` their names.
- `public/stampede.js` is the race from the top to the bottom as you meet it, with the count, the places and what friends tell each other about it.
  `public/field.js` works out where each of the racers is, `public/rivals.js` says who they are and how they ski, and `public/banners.js` puts up
  what stands beside the way, `public/watchers.js` the people there. Every game skis the racers by itself, and with friends one of the games says once a second
  where they are, so that they stay together. What they have learned about each race is in `public/lines/<area>.js`. Run `node tools/practise.js <area>` after the
  race of a mountain has moved, and `node tools/practise.js --all` after the way that people ski has changed in `public/ski.js`. `tools/courses.js` finds the way down for each mountain.
- `public/book.js` is the book of records, which the browser and the servers use alike. `public/records.js` keeps your own and talks to the
  shared one, and `public/ledger.js` shows them.
- `public/net.js` lets friends ski together. `group.js` holds the rules of a group, `server.js` runs them on your own
  computer, and `worker.js` runs them on Cloudflare. `witness.js` decides whether a record fits with what the server has seen, and
  `names.js` which names can be shown to others.

- `public/deeds.js` remembers what somebody has done for the first time, for Steam's achievements.
- [`desktop`](desktop/README.md) makes a program of its own out of the game, for Steam.

There is no build step on the web. Run the tests with `npm test`. `test/run.js` does that, with a process for each file, and one for each
area where a test goes through the areas. `AREAS=wengen npm test` only does what belongs to one area, and `npm test -- rides past` only the files
with these names. On GitHub the same work is shared out over as many machines as it needs, and `npm test -- --plan` shows how. `docs/phone-check.md` is what to try on a real phone before a release.

## Credits

The sounds are public domain recordings, listed in [`public/sounds`](public/sounds/README.md).
The songs in `public/music` were made with Suno.
The ground of the Wengen valley comes from [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d) (© swisstopo).
Its runs, lifts, railways, roads, woods and houses come from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap
contributors, ODbL), its trees from the [Canopy Height Maps v2](https://registry.opendata.aws/dataforgood-fb-forestsv2/) by Meta and World
Resources Institute (CC BY 4.0, source imagery © 2016 Vantor) and modified Copernicus Sentinel data 2022 and 2025, and the land round it
from Copernicus GLO-30. [`tools`](tools/README.md) says how it is made.
The ground of St. Anton comes from the survey of Austria (© [BEV](https://www.bev.gv.at), CC BY 4.0) by way of
[Mapterhorn](https://mapterhorn.com/attribution), its map from OpenStreetMap by way of [Overture Maps](https://overturemaps.org), and its trees
from the [canopy height maps](https://registry.opendata.aws/dataforgood-fb-forests/) of Meta and WRI (CC BY 4.0, source imagery © 2016 Vantor).
Mayrhofen is made in the same way from the same survey, and Davos from swissALTI3D (© swisstopo). So are Whistler and the Three Valleys, with the heights of Natural Resources Canada (Contains information licensed under
the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada)) and of
[IGN](https://www.data.gouv.fr/datasets/mnt-lidar-hd) in France (Licence Ouverte 2.0).
The other resorts are made by the same tools. Their heights come by way of Mapterhorn from the U.S. Geological Survey (3D Elevation Program), swisstopo, the Regione Autonoma Valle d'Aosta (CC BY 4.0),
BEV and Land Salzburg (CC BY 4.0), IGN, INGV (TINITALY 1.1, CC BY 4.0), Autonome Provinz Bozen, Provincia Autonoma di Trento (CC BY 2.5), Natural Resources Canada,
Kartverket (CC BY 4.0), Lantmäteriet, the National Land Survey of Finland (CC BY 4.0), GUGiK, ÚGKK SR (CC BY 4.0), ČÚZK (CC BY 4.0), ARSO (CC BY 4.0), scne.es (CC BY 4.0) and Toitū Te Whenua Land Information New Zealand (CC BY 4.0). In South America, Asia,
Australia and Africa, and in Russia, Georgia, Ukraine, Romania, Bulgaria, Serbia and Bosnia, they are from Copernicus GLO-30. The survey of Japan may only be used with the leave of its office, so the resorts there have those of Copernicus too.
The heights of the Mourne Mountains are from Copernicus GLO-30, which has one every 30 metres, so the small bumps and crags there are made up.
So are those of Everest and K2. Where rock is bare on the famous mountains, and what colour it has comes from modified Copernicus Sentinel data 2019 to 2025.
`tools/relief.js` makes the small model of it from the same survey and map.
The globe is made with [Natural Earth](https://www.naturalearthdata.com) (public domain), Copernicus GLO-90 for the mountains with places to
ski, ETOPO1 by NOAA and GMTED2010 by USGS for everything else, by way of [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), and
the Blue Marble of NASA for the colours of the land.
The letters are [Federo](https://fonts.google.com/specimen/Federo) by Cyreal and [Inter](https://rsms.me/inter) by the Inter Project Authors, both under the SIL Open
Font License in `public/fonts`.
[three.js](https://threejs.org) draws the scene, under the licence in `public/vendor`.
On all real mountains, woods that these maps miss come from [ESA WorldCover](https://esa-worldcover.org) 2021 (CC BY 4.0), checked against modified
Copernicus Sentinel data 2023 to 2025.
