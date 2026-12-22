# Formula for Victory

A Grand Prix racing game for ages 9 to 12: single-seater racing cars on real circuits. A spin-off of the racing in
Supercar Legends. Plain JavaScript and three.js, installable (a PWA), and it works with no internet: nothing is loaded
from other websites.

## ▶️ Play it

**[Open Formula for Victory in your browser](https://richardbrb9-coder.github.io/formula-for-victory/)**

It plays straight away in Chrome, Safari or Edge. To keep it on the home screen like an app (it then opens full screen and
works with no internet):

- **Android tablet or phone (Chrome):** open the link, tap **📲 Install** at the top of the game (or Chrome's ⋮ menu →
  **Add to Home screen** → **Install**).
- **iPhone or iPad (Safari):** open the link, tap the **Share** button ⬆️ → **Add to Home Screen** → **Add**. (Tapping
  **📲 Install** in the game shows the same hint.)
- **Laptop (Chrome or Edge):** click **📲 Install** at the top of the game, or the install icon at the right of the
  address bar.
- **A TV with a game controller:** open the link in the TV's browser. See "Playing on a TV with controllers" below.
  (Making it into a TV app of its own is a separate, later step.)

Once it's installed, open the game while online now and then to pick up new versions.

**Three changes (this version, v59):**

- **The world maps are easier to read.** The sea is now blue and the land a light grey-green with a pale coastline
  (they were two dark greys that were hard to tell apart). The same on every map: "Where in the world" on the set-up
  screen, the "Welcome to" card at the start of a race and the season's trip map (normal and Extreme). The red pin,
  the trip's lines and the numbered stops all still stand out. Looks only.
- **A team's second car is easier to spot from behind (22-car races).** Its bright camera now stands on a taller
  mast, above the rear wing, and the top edge and end plates of its rear wing are the same bright colour (yellow, or
  pink on a yellow, orange or very light car, as before). It shows from far away too. Looks only: nothing about how
  the cars drive or bump has changed.
- **Hard is harder.** The Hard rivals are now about as quick round a lap as a good driver who brakes for the corners.
  They cover the inside when you come up to pass, and keep a boost to fight back with. **Easy and Medium are exactly as
  they were**, and so are your own car and the driving help. See "Tougher Hard" below.

**Three small fixes (v58):**

- **A stopped car no longer holds the others up.** If you stop on a narrow street circuit, the computer's drivers used
  to queue behind you, sometimes for the rest of the race. Now they steer round you where there is room, and where
  there is not they drive through your car once it has stood still for about three seconds. The cars queuing behind
  them follow. Nobody is moved by magic and nobody spins. It works wherever you stop: against a wall, sideways across
  the road, in the pit-lane exit, with 11 cars or 22. (Not in a Wi-Fi race, where it is as before.)
- **No more stutter at the chequered flag.** The game used to work out everybody else's finishing place in one go as
  you crossed the line, and the picture froze for a moment. Now it does a little of that in each frame. The results
  are exactly the same and come up a moment later (a fraction of a second on most devices, a second or two on a slow
  tablet with 22 cars, when a small "Finished! Here come the results…" note shows).
- **Second drivers in `teams.csv`.** Two new columns you can leave out, `driver2` and `number2`, name each team's
  second car for 22-car races. The My teams screen has boxes for them too, and "Export my teams" writes them. An old
  `teams.csv` still works exactly as before. See "`teams.csv`" below.

**Wi-Fi racing for up to four (v57):** **Race a friend (Wi-Fi)** now takes two, three or four devices in
one race.

- **How it works.** One of you hosts and gets the room code, as before. Up to three friends put in that code on their
  own devices. The host is asked about each one in turn, **"A friend wants to join… Let them in?"**, and nobody gets in
  without the host's **Yes**. If several ask at once they wait their turn. The host's screen lists who is in (up to four
  driver cards in their team colours) and **Start the race** works with two, three or four of you.
- **The grid is still eleven cars.** The computer's drivers fill the rest: nine with two of you, eight with three,
  seven with four. All of you start at the back, in the last boxes, shared out by the luck of the draw.
- **Everyone has a team of their own.** A team somebody else has is greyed out. If the host takes a friend's team,
  the friend moves along to the next free one.
- **A fifth device** is told **"That room is full"**.
- **In the race** every device shows every car. The other people's cars are tagged **FRIEND** in the tower, the
  results and on the podium, and are the blue dots on the little map. Pit stops, DRS, bumps and damage work for
  everyone as they did for two.
- **If someone leaves.** A friend who leaves (or loses the Wi-Fi) has their car taken over by the computer, and the
  race carries on for everyone else, who are told "A friend has left the race". If the **host** leaves, the race
  ends for everyone with "The host left the race". Someone who leaves the room before the race starts frees their place.
- **At the flag** the race waits up to 45 seconds, counted from the first of you home, for the rest.
- **Every device must have this version.** An older game that tries the code is told "One game needs updating".
- **A race between two devices is as it was.** The same messages are sent, in the same sizes.
- Tested with two, three and four browsers on one laptop. **Three or four real devices on real Wi-Fi are still to be
  tried.** See "Racing a friend over Wi-Fi" below.

**Eleven cars on the grid, or twenty-two (v56):** a new choice, **Cars on the grid: 11 or 22**.

- **Where it is.** On the race set-up screen, under **More options** (and its one-line summary says "11 cars" or
  "22 cars"), and in **Settings**. The game remembers it. It starts on 11, so nothing changes until you pick 22.
- **With 22, every team runs two cars.** The eleven teams each have a second driver with their own made-up name and
  number. Team-mates are in the same colours. You tell them apart by the number, by the helmet (its colours the other
  way round) and by a **bright camera** on top of the second car, just behind the driver's head, with the top edge
  of its rear wing in the same bright colour (bigger since v59, so it shows from behind): yellow, or pink
  on a car that is yellow, orange or very light, where yellow would not show. Your own team-mate is a rival like the
  others, in your colours: its row is tinted in the tables.
- **The championship.** You choose 11 or 22 when you start a season and it stays that way all season (it is saved
  with the season). A season saved before this version carries on with 11. With 22 the drivers' table has all
  twenty-two, and the **Teams** tab adds each team's two cars together. Points are as before: the first ten home.
- **Everything that lists the cars** works with 22: the qualifying table, the grid, the fly-past before the lights
  (two seconds longer, as the grid is twice as long), your place ("P22/22"), the dots on the little map, the results,
  the podium, the replay, damage and pit stops. There are six pit bays instead of three, shared out by time as
  before, so two team-mates are never sent to the same bay at once.
- **The grid.** Twenty-two cars are 8 m apart like eleven, so the last box is 180 m behind the line. Every one of the
  24 circuits was checked from above: every box on the road, between the lines, clear of the pit lane, bridges and
  scenery. Three circuits have a shorter straight before the line, so their boxes are a little closer with 22 cars
  only: Las Vegas 6 m, Miami 6.8 m, Silverstone 7.6 m (`gridGap22` in the circuit's file).
- **How quick the rivals are.** The quickest and slowest rivals are as far apart as before, so with 22 there are
  simply more cars in between; the slowest is no slower than today's slowest.
- **Split screen** can have 22 cars too (the two of you and twenty rivals). **A Wi-Fi race always has 11**: keeping
  22 cars in step between the devices would be too much, and the lobby says so.
- **What 22 cars cost.** Far-away cars were already drawn as a plain shape, and only the nearest few in full, so the
  picture is hardly heavier (`drawn.mjs` with `PERF=1`, the first 85 seconds from the back of the grid, the processor
  slowed four times, Singapore, Baku, Madrid and Monaco): the work in each frame goes from about 5.0 to 6.6 ms on
  Medium, 8.4 to 9.7 ms on High and (Monaco and Singapore) 2.6 to 3.4 ms on Low, and things drawn from about 184 to 199 (Medium) and 346 to
  382 (High). Most of the extra is the ten more rivals' driving, not the drawing. So 22 is allowed on every graphics
  setting, Low included.
- **An 11-car race is exactly as it was.** The same seeded races were run before and after and came out the same to
  the hundredth of a second.

**Two small fixes (v55):** nothing new to see, two things that went wrong now and then put right.

- **Rivals no longer get wedged in the tightest hairpins.** Now and then two rivals touched while braking for a very
  tight hairpin (the last hairpin at Madrid was the worst), both stopped dead, slid across to the wall on the inside
  and sat there against each other for about four seconds before driving off. The game was working out their bump
  from the way their noses pointed, and round a hairpin two cars nose to tail point very different ways, so a light
  touch counted as a crash into the side of a car. Now a bump between two rivals is worked out along the road they are
  both following, so a touch in a hairpin is just a touch. Nothing about your own car, its grip or its bumps has
  changed, and the rivals lap exactly as fast as before. And a rival that is stopped against another car (yours,
  parked across a hairpin, say) now edges away from it sideways at walking pace until it can drive on: it used to
  push, be stopped again, and sit there. See "Bumps between cars" below.
- **A rival no longer waits for ever behind your stopped car.** If your car stops on the road at a street circuit's
  hairpin, a rival that has been waiting nearly still behind it for half a second now edges sideways, at the same
  walking pace, to the side it would go round you on, then drives on. And if your car has stood still for three seconds
  with a rival pinned against it and the wall (it can't edge away: the wall is in the way), that rival passes through
  your car after two and a half seconds, as a stuck rival already passes through other rivals. Not in a Wi-Fi race.
- **The replay's cameras stay on the track side of the walls.** The low "on-board" camera that follows your car in a
  replay (and the front and tracking cameras, which work the same way) could swing out through the wall on a tight
  corner and show the back of it, or the inside of a grandstand. They are now kept between the walls on every circuit,
  as the driving camera already was on the street circuits. The tracking camera, which runs beside the car, now
  picks the side with more room as its shot begins, and where the wall is close it comes in and rises to look down
  on the car, so it is never inside the car either. The cameras on poles beside the track and the helicopter
  are as they were. And when a replay starts again from the beginning the camera now cuts back to the start with the
  cars: it used to fly back across the scenery.

**A new circuit, Madrid (v54):** the twenty-fourth circuit is a brand-new lap round a set of giant
exhibition halls on the edge of Spain's capital city, on a hot, bright, clear day under a deep blue sky: 5.4 km,
twenty-two corners, raced clockwise. Half of it is city streets between concrete walls and catch fences, and half
is new race track. It goes twice under a motorway on concrete legs, climbs a hill beside a new park with young
trees, green lawns and a lake, and comes back between the long, low, pale halls with their big glass doors. All
around is a dry, golden-brown plain; blue-grey mountains stand on the northern horizon and four very tall towers
on the western one; and plain white aeroplanes cross the sky on their way to the airport next door. The
grandstands are in Spain's red and yellow. Its famous corner, Turn 12 (The Banked Bowl), a huge long right-hander
more than half a circle round, keeps its real shape and its real climb, but in the game the road is flat from side
to side: the cars do not tip over on their sides. A tall red and yellow wall and a great curved bank of
grandstands, three storeys high, go round the outside of it instead. It joins every new Extreme championship, and
has its own trophy, records and place on the world map. See "Madrid: the halls, the park and the flat bowl" below.

**A new circuit, the Netherlands (v53):** the twenty-third circuit is a short, narrow, twisty lap up
and down the sand dunes beside the North Sea, on a bright, breezy day with big white clouds: 4.3 km, fourteen
corners, raced clockwise. Pale marram grass and low scrub grow on the dunes, a wide beach with rows of little
coloured huts and a grey-green sea with lines of surf lie to the west, and a small seaside town with a red and
white lighthouse is to the south. Everything is orange: huge crowds dressed in orange fill the grandstands built
up the sides of the dunes. Its two famous steep corners, Turn 3 (The Banked Hairpin) and Turn 14 (The Final Bend),
keep their real shape and their real ups and downs, but in the game the road is flat from side to side: the cars
do not tip over on their sides. A tall orange and white wall goes round the outside of each instead. It joins
every new Extreme championship, and has its own trophy, records and place on the world map. See "The Netherlands:
the dunes, the beach and the orange grandstands" below.

**A new circuit, Baku (v52):** the twenty-second circuit is a race through the streets of the capital
of Azerbaijan, on the shore of a sea so big it looks like an ocean, in warm, golden late-afternoon sun: 6.0 km,
twenty corners, raced anticlockwise. There are concrete walls and tall fences right at the edge of the road all the
way round. The Boulevard runs between grand old stone buildings; then comes The Castle Section, where the road
squeezes between the tall stone wall of an old castle town (with square towers and battlements) and the houses
opposite, only about eight metres wide, and climbs the hill. Three giant glass towers shaped like flames stand on
the hill above the city. Then it is down to the seafront, past a big round stone tower, for the longest flat-out
run in the game: about two kilometres past a park, a promenade and rows of palm trees to the hard stop at Turn 1.
It joins every new Extreme championship, and has its own trophy, records and place on the world map. See "Baku:
the old town, The Castle Section and the seafront" below.

**The world map (v50):** the race set-up screen has a small "Where in the world" map of the country
round the circuit, with a sentence on where it is; the championship's season screen has a "Season map", the races
joined up in order like a trip round the world, with your place at each stop and the kilometres travelled; and while
the camera sweeps over the grid at the start of a race, a "Welcome to ..." card slides in with a little map that zooms
in on the country. Everything is in worldmap.js: the continents come from the Deadly Animals app's world map, and each
circuit has a line there with its latitude, longitude and where it is (a new circuit needs one, or it has no map).

**Simpler menus (v48):** the track picker's cards are smaller (each circuit's shape, country, name,
your best lap and the medals you have won there), so all twenty-one fit on a tablet with little scrolling; what a circuit
is like is on its set-up screen. On the set-up screen, pit stops, qualifying, time of day, weather and graphics fold
away under "More options" (a line on the button says what is chosen), and the Race button sits in a bar at the foot of
the screen while the options scroll, so it can always be reached.

**A new circuit, Abu Dhabi (v51):** the twenty-first circuit is on a flat, sandy island beside the sea, and
is always raced as night falls: the sky is deep blue overhead and orange along the horizon, and the whole lap is
lit by tall floodlights. 5.3 km, sixteen corners, raced anticlockwise. After the first few bends comes a hairpin and
then the Back Straight, more than a kilometre long, with a very big stop at the end of it. The last part of the lap
is slow and twisty: past The Marina, a real harbour of dark water full of white yachts with a lamp-lit walkway
round it, and then right underneath The Hotel, a long building that stands over the track like a bridge, with a
flowing roof of glowing diamonds that slowly changes colour. There are palm trees everywhere, grandstands under
white canopy roofs, a huge low dome far off to the north, and towers full of lights and a long bridge across the
water to the south. It joins every new Extreme championship, and has its own trophy and records. See "Abu Dhabi:
The Hotel over the track and The Marina" below.

**A new circuit, Miami (v47):** the twentieth circuit is laid out round a giant stadium and its
enormous car parks in Florida, under a hot, bright sun and a vivid blue sky with a few puffy white clouds: 5.4 km,
nineteen corners, raced anticlockwise. There are concrete walls with tall fences all the way round and palm trees
everywhere. The stadium is a big oval bowl with a white canopy roof, right beside the pits. Past it is The Marina:
the "water" is only blue paint on the ground, but white motor yachts stand on it, with a boardwalk all round. At
the far end are a beach club (sand, a swimming pool, bright beach huts and striped sunshades), stands with roofs in
aqua, coral and yellow, and a motorway up on concrete legs which the lap drives underneath, twice. Then comes The
Chicane, the slowest, twistiest bit of the lap, and a back straight more than a kilometre long, down to a
hairpin. All round are car parks with painted bays and rows of parked cars, and beyond them a low, flat city
with tall towers far off. It joins every new Extreme championship, and has its own trophy and records. See "Miami:
the stadium, The Marina and the raised road" below.

**A new circuit, Mexico City (v46):** the nineteenth circuit is the highest in the game, in a big,
leafy park in a giant city more than two kilometres above the sea, under a deep blue sky: 4.3 km, seventeen corners,
raced clockwise. The lap starts with a main straight well over a kilometre long, with two snowy volcanoes far away
in front of you, and a hard stop for Turns 1, 2 and 3. A long, dead straight rowing lake lies beside the next
straight, with lines of buoys and racing boats on it. After the fast Esses the road drives right into The Stadium, a
huge round bowl of grandstands packed with people in blocks of bright colours, twists about on the floor of it, and
comes out for one long right-hander back on to the main straight. All round are lawns, football pitches, tall gum
trees and trees covered in purple blossom, and beyond the park's edge the city: street after street of flat-roofed
houses in warm colours. The winners' cars stand on their steps inside The Stadium. It joins every new Extreme
championship, and has its own trophy and records. See "Mexico City: the park, the lake and The Stadium" below.

**A new circuit, Austin (v45):** the eighteenth circuit is a big, wide one on rolling ranch land in
Texas, on a bright, warm autumn day: 5.5 km, twenty corners, raced anticlockwise. The main straight ends in a very
steep climb to Turn 1, a tight left-hander right at the top of the hill, with a view for miles. Then the road
plunges down into The Esses, there is a hairpin, a back straight more than a kilometre long, The Stadium (slow and
twisty, with grandstands close all round), and one long right-hander that wraps round a tall white tower with a red
canopy. The wide asphalt run-off is painted in bold red, white and blue stripes. All round are golden grass, pale
limestone, oak trees, cactus, cattle fences, big car parks full of cars and, far off, a red barn. It joins every new
Extreme championship, and has its own trophy and records. See "Austin: the hill, the stripes and the tower" below.

**A new circuit, China (v44):** the seventeenth circuit is a big, modern one built on flat marshland,
on a mild, hazy spring day: 5.5 km, sixteen corners, raced clockwise. The lap starts with The Snail, a right-hander
that goes round and round and gets tighter all the way, then flicks left. Later comes a back straight well over a
kilometre long that ends in a tight right hairpin. A very tall grandstand with round, leaf-shaped roofs runs along
the main straight, and two great wing-shaped roofs cross high over the track, one at each end of it. Behind the pits
little pavilions stand on stilts in a lake, and all round are lawns, long straight canals, ponds, reeds, rows of young
trees, fields and far-off tower blocks. It joins every new Extreme championship, and has its own trophy and records.
See "China: the marsh, the lake and the two wings" below.

**A new circuit, Barcelona (v43):** the sixteenth circuit is a lap with a bit of everything, on dry,
gently rolling hillsides on a hot, sunny spring day: 4.7 km, fourteen corners, raced clockwise. A main straight nearly
a kilometre long runs gently downhill to Turns 1 and 2; Turn 3 is a fast right that goes on and on, uphill; the lap
climbs to the top of the hill, drops through a hairpin, and goes up The Climb to Turn 9, a fast right over a crest.
After the back straight it turns slow and twisty, and ends with two quick right-handers. Umbrella pines, olive groves
and vineyards in neat rows grow all round, a small town with a church stands on a hilltop, and far to the south there
is a line of sea in the haze. It joins every new Extreme championship, and has its own trophy and records. See
"Barcelona: dry hillsides near the sea" below.

**A new circuit, Canada (v42):** the fifteenth circuit is a stop-and-go lap round a flat, man-made island
laid out as a park in the middle of a wide river, on a sunny day in early summer: 4.4 km, fourteen corners, raced
clockwise. Long straights, slow chicanes and a very slow hairpin at the far end, with concrete walls close beside the
road nearly all the way round. A long, straight rowing basin lies beside the back straight, with rowing boats on it;
a big see-through dome stands among the trees on the next island; a large building with sloping glass roofs stands in
the middle of the lap; there are bridges over the water, and the towers of a city with a long wooded hill behind them
across the river. The last corner is a chicane with a wall right at the edge of the road on the way out: The Wall. It
joins every new Extreme championship, and has its own trophy and records. See "Canada: the island in the river" below.

**A new circuit, Hungary (v41):** the fourteenth circuit is a tight, twisty lap in a natural bowl among
low, dry hills on a hot summer day: 4.4 km, fourteen corners, raced clockwise. Gently downhill along the start
straight to the hairpin at Turn 1, down to the floor of the valley, up the far side, one bend after another along the
hillside with hardly a straight between them, then back down across the valley and up through the long last corner.
It is very hard to pass here. Dry yellow-green grass, grass terraces for the crowd all round, oak and acacia woods,
fields of sunflowers and maize on the farmland beyond, a village of red-roofed houses on a hill of its own, and a big
city far off in the haze to the west. It joins every new Extreme championship, and has its own trophy and records.
See "Hungary: the bowl in the hills" below.

**A new circuit, Qatar (v40):** the thirteenth circuit is the game's second desert track and its fifth
night race, and it is made to feel like a different place from Bahrain: 5.4 km, sixteen corners, raced clockwise under
lights so bright and so even that the road looks as it does by day. A start straight a kilometre long, then one
sweeping curve after another with only one slow corner (the hairpin at Turn 6), wide traps of sand outside every
bend, and strips of watered green grass beside the road. Flat, pale, smooth sand all round; a long, low pit building
under a white roof that rises and falls like a wave, with the main grandstand opposite under another; floodlight
masts in facing pairs; rows of flags; and to the south the towers of a new city, full of lights, which the City
Straight points straight at. It joins every new Extreme championship, and has its own trophy and records. See
"Qatar: the bright desert" below.

**A new circuit, Bahrain (v39):** the twelfth circuit is the game's first desert track, and its fourth
night race: 5.4 km, fifteen corners, raced clockwise under rows of bright floodlights. A long start straight into a
tight first corner, a climb to a tricky downhill hairpin (Turn 10), a fast sweep up over the highest ground, then two
long straights back to the pits. Sand, stones, low rocks, scrub and palm groves all round, tent-roofed grandstands, a
tall tower beside the start, and the lights of a far-off town on the horizon. It joins every new Extreme championship,
and has its own trophy and records. See "Bahrain: the desert at night" below.

**A new circuit, Austria (v38):** the eleventh circuit is a short, fast lap on a steep green hillside in
the mountains: 4.3 km, ten corners, raced clockwise. Uphill from the start to the tight first corner, on up to the
hairpin at the very top (65 m above the start line), then downhill nearly all the way, through sweeping bends across
the meadows. Pine forest above it, a ring of mountains all round, grass terraces for the crowd cut into the hill, and
a village with its church in the valley below. It joins every new Extreme championship, and has its own trophy and
records. See "Austria: the hillside" below.

**The pit stop, put right (v37):** **one tap changes a wheel**, and the fourth wheel ends the stop.
Before, each wheel took two taps and there was a "Drive on: no new wheels" button: tap each wheel once, press Drive
on, and the stop had not counted, so the worn-tyres warning came up straight afterwards. That button is gone: a stop
that is due is made. **The pit crew are always seen:** the stop is watched from behind and above whatever view you
chose (from the bonnet or the driver's seat the crew were out of sight), and your own view comes back as you drive
off. **The panel never covers the car:** it sits at the side of a wide screen or along the bottom of a tall one, on a
phone, a tablet and in each half of a split screen. See "Pit stops" below.

**Stage 18:** the view from the driver's seat is new, made in Blender to match the car: a modern racing
steering wheel with buttons, dials and gear paddles, smooth gloves and arms in your team's colour that follow the wheel
as it turns, and the cockpit's raised surround and headrest in the car's paint. The little screen has a DRS lamp. It
draws in half as many pieces as the old cockpit, and the cars drive exactly as they did. See "The view from the
driver's seat" below.
**Stage 17:** the cars feel more physical, and drive exactly as they did. The body dips its nose and
lifts its tail under braking and squats when it pulls away; a kerb gives it a kick, a thump and a light shake of the
picture; a hard bump throws a few bits of carbon and paint and a puff of smoke; a front tyre now and then smokes under
very hard braking; and a wheel that takes a hard knock wobbles until the pit crew change it. Settings has **Camera
shake: On / Off**. See "The cars feel physical" below.
**Stage 15:** a new racing car, made in Blender: a slim low nose, sweeping wings, big sculpted
sidepods, a shark fin, three team colours you can see from behind, and a front wing flap that opens with DRS. It is
used everywhere a car is shown. It draws in fewer pieces than the old car, so it costs a tablet no more. See "The
racing car" below.
**Wi-Fi racing, step 1:** **Race a friend (Wi-Fi)** on the main menu: two devices on the same Wi-Fi in
one race, one hosting with a room code such as TIGER 427 and one joining (up to four devices since v57). See "Racing a friend over Wi-Fi" below.
**Stage 14 (this version):** pit stops you must make, and no pit strategy. With **Pit stops: On** a 5-lap race has
one pit stop, on lap 3, and a 10-lap race has two, on laps 3 and 7, for you and for every rival; the team only call
you in when it is time. Miss a stop and your tyres wear out: your top speed drops until you do stop. **Pit stops: Off**
takes them away altogether. A quick race can now be 3, 5 or 10 laps. See "Pit stops" below.
**Stage 12:** the overtake boost is now **DRS**, and much stronger: the flap on the rear wing opens for
seven seconds and takes you past the car in front on a straight. A **thumb stick** steers on phones and tablets (slide
a little to steer a little). And every circuit is dressed like a race on television, with banners, boards and painted
logos for twelve **made-up** sponsors, a different title partner at each race.
**Stage 11:** game controllers, a TV, and two players. Drive with a controller's triggers and stick
(half a squeeze is half the push), get round every menu with the D-pad and a big yellow ring, and race a friend on a
split screen: two cars, two cameras, two sets of dials, nine rivals.
**Stage 10:** pit stops made easy to see and easy to do. The pit box is four times as long, a yellow
lane of arrows leads up to it with boards counting down the metres, and the pit crew slow the car and steer it in as
soon as you let go of GO. The PIT message moved from the middle of the screen to a small banner under the buttons
along the top, so it never covers the road or your car.
**Stage 9:** four more circuits, which join every new Extreme championship: Singapore (a night race
through the city, beside the bay), Spa (the longest lap, up and down the pine-covered hills), São Paulo (a hilly bowl
on the edge of a giant city, with lakes in the middle) and Australia (park roads round a big lake); and a far more
detailed view from the driver's seat: a proper racing steering wheel, gloves and sleeves.
**Stage 8:** an Extreme championship (ten laps on every circuit in the game, saved apart from the
normal one), the little tower of names moved under the map with cards that slide past each other when places change,
and a little more jeopardy on Medium and Hard: lead the race and the driver in second stays closer.
**Stage 7:** a sixth circuit, Jeddah (a very fast street circuit by the Red Sea, always raced at
night), deep glossy paint on the cars, and proper racing helmets for the drivers.
**Stage 6:** pit stops with a wheel-changing game in 5-lap races, three overtake boosts a race (now DRS), a
trophy cabinet, a records board for every circuit, and a marshal waving the chequered flag at the finish.
**Stage 5:** every driver is shown by name (yours with a small YOU tag), every helmet is painted in
its team's colours, a race can begin with optional qualifying, and there is a new card game, Driver Cards.
**Phase 4:** a championship season across all the circuits, a main menu with Championship, Quick
race and Time trial, a How to play screen, Settings (with a volume control), and a crowd, countdown and fanfare made in
code. The twenty-four circuits: Monza, Silverstone, Monaco, Suzuka (a figure of eight: the track crosses over itself on a
bridge), Las Vegas (a street circuit, always raced at night), Jeddah (the fastest street circuit, by the sea, also
always at night), Singapore (a night race through the city), Spa (seven kilometres through the hills), São Paulo (a
short, hilly lap in a bowl, raced anticlockwise), Australia (flat and fast round a lake in a park), Austria (a
short, fast lap up and down a steep green hillside in the mountains), Bahrain (a floodlit night race in the stony
desert), Qatar (a fast, flowing night race on pale sand at the edge of a new city), Hungary (a tight, twisty lap
in a sunny bowl among the hills, with sunflower fields all round), Canada (long straights and slow chicanes
between concrete walls, round an island park in a wide river), Barcelona (a bit of everything on dry, sunny
hillsides, among umbrella pines, olive groves and vineyards), China (a big modern circuit on flat marshland,
with a lake, canals and two wing-shaped roofs over the track), Austin (a wide circuit over the hills of Texas
ranch land, with a very steep climb to Turn 1, striped run-off and a tall tower), Mexico City (high up in a big
city park, with a very long straight, a rowing lake and a round stadium the road drives through), Miami (round a
giant stadium and its car parks in the hot sun, with palm trees, a pretend harbour, a motorway to drive under and a
very slow chicane), Baku (city streets by a huge sea, with a very narrow climb beside the walls of an old
castle town and a flat-out run two kilometres long), the Netherlands (a narrow, twisty lap over sand dunes beside
the sea, with crowds in orange), Madrid (round giant exhibition halls on the edge of a city, with one enormous long
corner inside a bowl of red and yellow grandstands) and Abu Dhabi (as night falls on a sandy island, under floodlights, past a harbour of yachts
and underneath a hotel with a glowing roof). The normal championship is still six races; the Extreme championship
has all twenty-four.

## How it fits together

| File | What it does |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app: title and main menu, choose a circuit, set up a race, How to play, Settings, credits, Install button |
| `gamepad.js` | Game controllers (from the browser, or from the TV app itself: finding them, reading their sticks, triggers and buttons, the gentle shake) and getting round the menus without touch: the yellow ring, the button hints, the TV layout |
| `teams.js` | **The one place** for every team name, driver name, team colour and car number |
| `myteams.js` | My teams: a family's own names, colours and logos, kept on their device only |
| `teamdesign.js` | Turns a team into a car for the car builder (paint, pattern, logo, helmet colours): used by the racing and by the cards' pictures |
| `cards.js` | Driver Cards: the card game against the computer (rules, screens, the saved pictures) |
| `cardart.js` | Draws each card's car and helmet from the 3D models into two small pictures (only loaded when the cards are opened) |
| `records.js` | The records board: your best lap, race and qualifying lap on every circuit, and the Records screen |
| `trophies.js` | The trophy cabinet: the list of trophies, giving one, the "Trophy won!" message, and the Trophies screen |
| `pitstop.js` | The pit stop: the long PIT box painted on the road, the yellow lane leading up to it, the countdown boards, the PIT sign and the STOP board, the rivals' bays, and the wheel-changing game's panel |
| `flag.js` | The chequered flag: the marshal on a stand by the finish line, the waving cloth, and the little flags beside "You win!" |
| `season.js` | The championship's rules, for the normal season and the Extreme one: the races, the points, the tables, saving and mending a season |
| `championship.js` | The championship's screens: the first screen with both championships, a new season, the season so far, after each race, the champion |
| `sound.js` | The volume control and the limiter every sound goes through; the short sounds: menu taps, the start lights' beeps, the team radio, the pit stop, bumps and scrapes, the chequered flag, the crowd and the fanfare |
| `soundfx.js` | What one driver hears while racing (`RaceSound`): engine, turbo and electric whine, gear changes, tyres, kerbs, gravel, wind, the rivals near by, the crowd, the cockpit's own mix |
| `race.js` | The racing: driving, rivals, cameras, HUD, minimap, the position tower, results, podium, replay, sound; one driver's "seat" or two on a split screen |
| `track.js` | Turns a circuit's data into the road: samples every 2 m, road, kerbs, run-off, barriers, grid, the start gantry (set out from Blender-made sections: see The trackside buildings) |
| `circuits/index.js` | The list of circuits |
| `circuits/monza.geo.js` | Monza's centre line, made from OpenStreetMap by `tools/build_circuit.py` (do not edit by hand) |
| `circuits/monza.js` | Monza's widths, run-off areas, walls, fences and corner names (set by hand) |
| `circuits/monza-scenery.js` | Monza's surroundings: park trees, pits and podium, grandstands, the old banking, boards |
| `circuits/silverstone*.js` | Silverstone: the same three files. An old airfield: runways, the Wing, big run-offs, grass banks, hedges |
| `circuits/monaco*.js` | Monaco: the same three files. A hilly street circuit: the town, the casino, the tunnel, the harbour |
| `circuits/suzuka*.js` | Suzuka: the same three files. A figure of eight in wooded hills: the bridge, gravel traps, the amusement park and its big wheel |
| `circuits/lasvegas*.js` | Las Vegas: the same three files. A night street circuit: floodlights, glowing towers and made-up neon signs, the giant globe |
| `circuits/jeddah*.js` | Jeddah: the same three files. A night street circuit by the sea: floodlights, sand, palm trees, a lagoon with a marina, the giant fountain on the skyline |
| `circuits/singapore*.js` | Singapore: the same three files. A night street circuit: a river and a bay, two bridges, towers full of lights, rain trees and palms, a giant wheel by the pits, three towers with a deck across their tops |
| `circuits/spa*.js` | Spa: the same three files. Seven kilometres through steep wooded hills: real climbs and drops, thick spruce forest, the pits inside the La Source hairpin |
| `circuits/saopaulo*.js` | São Paulo: the same three files. A hilly bowl on the edge of a giant city: real climbs and drops, lakes in the infield, tower blocks, hillsides of little painted houses, palms |
| `circuits/australia*.js` | Australia: the same three files. Flat park roads round a big lake: sailing boats, rows of palms, gum trees, a wall of glass towers across the park |
| `circuits/bahrain*.js` | Bahrain: the same three files. A floodlit night race in a flat, stony desert: rows of floodlight masts, tent-roofed grandstands, a tall tower by the start, palm groves, a drag strip, a far-off town's lights |
| `circuits/qatar*.js` | Qatar: the same three files. A fast night race on flat, pale sand at the edge of a new city: floodlight masts in facing pairs, strips of watered grass, wave roofs over the pits and the main grandstand, rows of flags, a city of lit towers and cranes to the south |
| `circuits/desert.js` | The desert, made to be used again by any later desert circuit (Qatar is the second to use it): the sandy, stony land with its dunes, the dusty edge of the road, rocks, scrub and palm groves round pools, rows of floodlight masts, and tent-roofed grandstands (see "Bahrain: the desert at night") |
| `circuits/austria*.js` | Austria: the same three files. A steep green hillside in the mountains: real climbs and drops, meadows, pine forest, grass terraces for the crowd, a village and farms in the valley, a ring of mountains on the horizon |
| `circuits/hungary*.js` | Hungary: the same three files. A natural bowl among low, dry hills in high summer: real climbs and drops, grass terraces for the crowd, oak and acacia woods, fields of sunflowers and maize, a village of red-roofed houses on its own hill, a far-off city in the haze |
| `circuits/barcelona*.js` | Barcelona: the same three files. Dry, gently rolling hillsides on a hot spring day: real climbs and drops, umbrella pines, olive groves and vineyards in neat straight-edged plots, grass terraces for the crowd, a town with a church on a hilltop, far hills and a line of sea in the haze |
| `circuits/china*.js` | China: the same three files. A big modern circuit on flat marshland on a hazy spring day: a very tall main grandstand with leaf-shaped roofs, two wing-shaped roofs across the track, pavilions on stilts in a lake, straight canals, ponds, reed beds, rows of young trees, tower blocks and farmland |
| `circuits/austin*.js` | Austin: the same three files. Rolling Texas ranch land on a bright autumn day: a real hill with a very steep climb to Turn 1, dry golden grass, limestone, live oaks, mesquite and cactus, cattle fences, a red barn, grandstands, a tall white observation tower with a red canopy over an open-air theatre, big car parks in clean rectangles, and asphalt run-off painted in red, white and blue stripes |
| `circuits/mexico*.js` | Mexico City: the same three files. A leafy city park high in a mountain valley on a bright, clear day: a very long main straight, a long straight rowing lake with buoys and racing boats, football pitches, gum trees and trees in purple blossom, The Stadium (a round bowl of grandstands in two tiers, its crowd in blocks of bright colours, which the road drives through), a winners' stage, grandstands, the pit building, and all round the park a city of flat-roofed houses in warm colours in square blocks; two snowy volcanoes on the horizon |
| `circuits/miami*.js` | Miami: the same three files. A temporary circuit round a giant stadium on flat ground in the hot Florida sun: concrete walls and catch fences all the way round, palm trees everywhere, the stadium (an oval bowl in two tiers with a white canopy roof ring hung from four masts), The Marina (two basins of painted blue "water" with white motor yachts, jetties and a boardwalk), a beach club (sand, a swimming pool, beach huts, sunshades), a motorway on concrete legs with traffic on it, which the lap passes under twice, big car parks in clean rectangles with painted bays and parked cars, grandstands with aqua, coral and yellow roofs, the pit building, and all round the site a low, flat town; a skyline of towers on the horizon |
| `circuits/abudhabi*.js` | Abu Dhabi: the same three files. A modern circuit on a flat, sandy island at nightfall, lit by floodlight masts in facing pairs (the desert, the masts and the palms come from `desert.js`): The Hotel (two long rounded halves joined by a bridge over the road, under one flowing roof of glowing diamonds whose colour slowly goes round), The Marina (a harbour cut into the island, with a walkway, lamps, pontoons and white motor yachts), the sea to the east and the south, grandstands under white canopies, the pit building under a white wave roof, a huge low dome to the north, towers with lit windows and a long bridge across the water to the south |
| `circuits/baku*.js` | Baku: the same three files. City streets by a huge inland sea in late-afternoon sun: concrete walls and catch fences all the way round, grand stone buildings, an old walled town on a hill (a tall stone wall with square towers and battlements, a round corner tower and a big round keep), three glass towers shaped like flames on a hill, a seafront park and promenade with palms, and the sea |
| `circuits/netherlands*.js` | The Netherlands: the same three files. A narrow, twisty lap over rolling sand dunes on a bright, breezy day: one grid of land with marram grass, bare sand and scrub, a straight beach with huts and a grey-green sea with lines of surf, a seaside town of brick houses, flats and hotels with a red and white lighthouse, grandstands full of people in orange built up the dunes (some of them two stands, one above the other), and a tall orange and white wall round the outside of Turn 3 and Turn 14 (which are flat from side to side in the game) |
| `circuits/madrid*.js` | Madrid: the same three files. A lap round giant exhibition halls on a hot, clear day: one grid of land (a dry golden plain, grey yards round the halls, green lawns in the park), every building pushed up from its real outline on the map (the outlines are in `madrid.geo.js`), a motorway on legs that the lap passes under twice, a park with young trees and a lake, two white aeroplanes that slide across the sky, four far-off towers, grandstands in red and yellow, and a tall red and yellow wall with three storeys of stands round the outside of Turn 12, The Banked Bowl (which is flat from side to side in the game) |
| `circuits/common.js` | Scenery parts the newer circuits share: grandstand lists, boards, a pit lane ribbon, the podium stand, what each block of a row of pit buildings is given (`pitRowOptions`) |
| `sponsors.js`, `circuits/dressing.js` | The twelve made-up trackside sponsors (names, colours, marks, who sponsors which race, the one picture they share), and where their banners, boards and painted logos go round a circuit |
| `backdrop.js` | The far distance: each circuit's photographed sky, painted horizon, haze, light and colour grade |
| `tools/bake_sky.py` | Turns a Poly Haven sky photo (.hdr) into the two small pictures the game uses |
| `formula.js` | The car's measurements as the game drives it, the paint picture's layout and designs, the DRS flaps' swing, the little steering wheel (the body itself is no longer built here) |
| `carmodel.js`, `suspension.js`, `damage.js`, `effects.js`, `post.js`, `reflections.js`, `weather.js`, `scenery.js`, `trackdetail.js` | Carried over from Supercar Legends (some trimmed; `scenery.js` now sets the buildings out from the Blender-made sections) |
| `physfx.js` | The small things that fly about (new in Stage 17): bits of carbon and paint from a bump, and tyre smoke. Two fixed pools, each one thing to draw (see "The cars feel physical") |
| `cockpit.js`, `models/cockpit.bin` | The view from the driver's seat: its shapes (a file made in Blender: the steering wheel, gloves, arms, the cockpit's surround) and the code that puts them together, turns the wheel and bends the arms. The plain code-made cockpit is kept there as the fallback |
| `newcar.js`, `meshpack.js`, `models/racer.bin` | The racing car: its shapes (a file made in Blender), the little reader for that file, and the code that puts the car together for the race and the Driver Cards |
| `trackside.js`, `models/trackside.bin` | The trackside buildings: their shapes (a file made in Blender: grandstands, the pit building and race-control tower, the pit wall's stands, the podium, the start gantry, the footbridge) and the code that hands out their sections, their three shared materials and their lights at night |
| `tools/blender/` | The Blender scripts that ARE the buildings: `kit.py` (boxes, bars and tubes from numbers), `trackside_shapes.py` (every building's sections, at three levels of detail), `build_trackside.py` (welds them, works out shading and soft shadows, writes `models/trackside.bin`), `render_trackside.py` (pictures of each building). And the scripts that ARE the car: `carshape.py` (its shape, in numbers), `build_car.py` (mirrors it, rounds edges, works out shading and corner shadows, writes `models/racer.bin`), `render_car.py` (pictures of the clean model). And the scripts that ARE the driver's-seat view: `cockpit_shapes.py` (the wheel, gloves, arms and surround, in numbers), `build_cockpit.py` (fills and rounds the wheel, grows the smooth gloves and arms, works out the soft shadows, writes `models/cockpit.bin`), `render_cockpit.py` (pictures) |
| `tools/carview.html` | A workshop page: the car from set cameras, with its triangles and pieces (and an earlier version's file beside it, if you have one) |
| `netlobby.js`, `netsignal.js`, `netlink.js`, `netrace.js` | Racing a friend over Wi-Fi: the lobby and its room codes, the online meeting point, the direct link between the host's device and each joiner's, and the race itself (see "Racing a friend over Wi-Fi") |
| `sw.js`, `manifest.json`, `icon-*.png` | Installing and working offline |

## Teams and drivers (`teams.js`)

- Every team name, driver name, colour and car number is in the table at the top of `teams.js`, and nowhere else. To
  change one, change it there. Never change a team's `id`: saved seasons remember teams by it.
- All of them are made up, and must stay made up: no real teams, drivers, sponsors or brands, and never the name of a
  real racing series. Drivers are only ever shown in a helmet.
- **Your driver's name, not "You".** Wherever you appear (the racing screen's little tower, results, podium,
  qualifying, every championship table) it is by your team's driver's name with a small YOU tag (`FFV.youTag`), and
  your row is lit. Headlines still talk to you ("You win!").
- **Helmets.** Every driver's helmet is in the team's three colours: the shell in `paint`, a broad stripe over the top
  in `stripe`, a ring round the crown in `paint2`, and always a dark visor (`helmetedDriver` in `carmodel.js`; the
  colours come from `helmet` in `teamdesign.js`). A family's own colours are used the same way. See "The helmets" below.
- Each team also has made-up card numbers (`top`, and `stats`: wins, poles, podiums, titles, debut) for Driver Cards,
  and `LEGENDS` lists five more made-up cards that only exist in that game.
- There are eleven teams, so eleven cars on the grid. Add a team to the table and the grid, the results, the points
  tables and the championship all follow (points still go to the top ten only).
- Since v56 the grid can have 22 cars: each team's second car comes from `driver2` and `number2` in the same table
  (`FFV.entry(e)`: entries 0 to 10 are the teams' first cars, as ever; 11 to 21 are their second cars, with the id
  `team~2` in a saved season). `teamDesign(e)` gives a second car its helmet and camera pod.

## The helmets (`helmetedDriver` in `carmodel.js`)

- A proper racing helmet: a rounded shell that is longer front to back and deeper at the back, with a chin bar; a wide
  visor opening, tallest in the middle and narrowing to a hinge pod on each side; a small air intake on the forehead,
  a vent in the chin bar and a little spoiler across the back; and the head-and-neck collar on the shoulders.
- **Never a face.** The visor is solid: dark, with a blue and violet tint across the middle, glossy, and only a
  little of a mirror in it, so it stays dark even under a bright sky.
- The design (shell, stripe, ring, the dark seal round the visor) is painted on one small picture, laid out like a map
  of the world (`helmetTextures`). A twin picture says how smooth and how mirror-like each part is.
- Cost: the whole helmet and collar is ONE glossy material, baked into one piece: one more thing to draw for a car
  that is drawn in full (your own and the nearest few), and about 1,000 triangles, fewer than the old helmet, whose
  stripe and ring were separate shapes. Far-off cars are still one simple shape each.
- It is hidden with the rest of the driver in the driver's-seat view (`cabinPart`) and is never bent by a crash.
- The Driver Cards' pictures are drawn from the same helmet (`helmetModel`), a little more from the front than before.
  `ART_V` in `cards.js` went up, so every device draws its cards afresh once.

## The paint's deep gloss (`paintMaterial` and `setPaintGloss` in `carmodel.js`)

- The cars have the deep, wet-look gloss of the 60s GT in Supercar Legends: smoother paint (`gtRough`) under a
  mirror-smooth clear coat, and the bright line along the flanks with rich colour under it (`horizonShine`: what the
  paint reflects from below the horizon is dimmed, and a slim band just above it is brightened). The reflections
  themselves are the same live ones as before (`reflections.js`).
- **Only the paint is glossy.** Tyres, carbon parts, the floor and the halo are other materials and are untouched.
  Stickers, race numbers, a family's own logo and the panel gaps are part of the livery picture, so they are drawn a
  second time, as plain shapes, on a small marker picture (`glossMarker`, `onBoth` in `carmodel.js`; `decals` in
  `formulaTeam`): the marker tells the paint where it is satin vinyl instead. A loaded logo is stamped on the marker
  as its own shape, so a logo with see-through corners keeps glossy paint round it.
- **What it costs.** The clear coat is a second layer of shine worked out for every painted pixel.
  - High graphics: the full effect on all eleven cars.
  - Medium and Low: the full effect on your own car only. The rivals keep the smoother paint, the satin stickers and
    the bright line, but not the clear coat's own layer (`setPaintGloss(model, false)`). Before this stage every car
    had a (duller) clear coat at every level, so on a tablet the rivals' paint now costs a little less than it did.
  - `applyQuality` in `race.js` sets it again when the graphics level changes.

## My teams (`myteams.js`): a family's own names and logos, on their own device only

- Settings → My teams lets a family rename the eleven teams and drivers, change car numbers and colours, and load a
  logo picture for each team from the tablet's own files (several at once, or one zip of them).
- **Nothing a family types or loads is ever part of this app.** Names, numbers and colours are kept in the browser's
  storage (`ffv_names`); logos in the browser's own database (`ffv_teams`). They are never uploaded, never in this
  repository, never in the service worker's saved files. The game everyone downloads has the made-up names in
  `teams.js` and no logos. **Never put a real team's name or logo in the code, the tests, the pictures or a commit.**
- Safety: a loaded file is never put into the page as markup. It is opened only as a picture (an `<img>` from a blob
  address, where a script inside an SVG cannot run), drawn onto a canvas no bigger than 256 pixels, and only that PNG
  is kept. Limits: 2 MB a file, 30 files, zips opened in the browser with `DecompressionStream` (no library).
- Logos show beside names in every table (`FFV.badge`) and are painted into each car's livery picture once, as the
  race is built (`formulaTeam` in `formula.js`): no extra things to draw while racing.
- "Clear my teams" (tap twice) wipes the names, colours and logos. `FFV.resetNames()` does the names alone.
- Test with your own plain shapes (a coloured square with "T1" on it), never with real logos.

### `teams.csv`: the whole set-up in one file (still on the device only)

Put a file called `teams.csv` in the zip with the logos (or pick it along with them). Any spreadsheet or notes app can
make it. First line: the column names. Then one line a team, for the eleven cars in order; the first team becomes the
one you drive for (you can still choose another on the set-up screens).

```
team,driver,number,driver2,number2,colour1,colour2,colour3,pattern,logo,wins,poles,podiums,titles,debut
Purple Parrots,Sam Test,12,Alex Test,34,#6A1B9A,#FFD600,#FFFFFF,lightning,parrots.svg,88,45,200,9,1975
```

- Only `team` is needed. A missing column changes nothing; an empty or unreadable box goes back to that team's usual.
- `driver2` and `number2` (since v58; `driver 2`, `second driver`, `number 2` and `second number` are read too) are
  the team's second car, for 22-car races. They are optional: a file without them works exactly as before, and the
  second drivers keep their made-up names. An empty box goes back to the usual one. No two cars ever wear the same
  number: if a second car's number is already on another car, it takes the next number nobody has (`secondNumbers`
  in `teams.js`), and that is the number shown on the My teams screen and written by "Export my teams". The My teams
  screen has a box for each team's second driver and number too.
- `number` 1 to 99. Colours are `#RRGGBB` (the `#` may be left off; `color1` is accepted too): `colour1` the main
  paint, `colour2` the stripes, `colour3` the second colour. `logo` is the name of a picture loaded with it; with no
  `logo` column the pictures go to the teams in A to Z order.
- `pattern` is one of: `plain`, `stripe`, `twin-stripe`, `side-stripes`, `two-tone`, `chequer`, `lightning`, `racing`,
  `bands`, `chevrons` (the car painter's own styles: `PATTERNS` in `teams.js`). Left out, a team keeps its usual one.
- The last five columns are optional, and are the numbers on that team's Driver Card: `wins`, `poles`, `podiums` and
  `titles` are whole numbers from 0 to 999, and `debut` is a year from 1950 to 2100. Anything else in those boxes
  (words, sums, minus numbers, decimals) is ignored and the made-up number is used. They are kept with the names in
  `ffv_names`, on the device only, and "Export my teams" writes them out again. (Top speed is the game's own.)
- Read forgivingly: quoted boxes, spare spaces, Windows line endings, blank lines, unknown columns. At most 50 lines,
  names cut to 30 letters. Everything is plain text: nothing in the file is ever worked out or run, and a name such as
  `=1+1` is just a name. On the My teams screen names are put on the page as text, never as markup; the tables
  elsewhere escape them.
- "Export my teams" saves the current set-up as `teams.csv` (without the logos), to change and load back. A name
  starting with `=`, `+`, `-` or `@` is saved with a `'` in front, so a spreadsheet does not treat it as a sum.

## The championship

- Six races in the order set by `ROUNDS` in `season.js` (Monza, Silverstone, Suzuka, Jeddah, Monaco, Las Vegas), each
  with its own weather (looks only). Points for the top ten: 25, 18, 15, 12, 10, 8, 6, 4, 2, 1 (`POINTS`).
- **A season keeps the races it was begun with.** One saved when there were five circuits is still five races long: it
  carries on, finishes and crowns its champion exactly as before, and Jeddah is not slipped into it. Every new season
  has six. (`check()` keeps a save's own `rounds`; before, it added any missing circuit to the end, which would have
  turned a finished season back into an unfinished one.) Nothing on the screens says "five": they count the season's
  own races.
- The season is saved under `ffv_champ` the moment you cross the line (`onFinish` in `championship.js`). Only the
  finishing orders are saved; points and tables are always worked out again from them, so they can't disagree.
- A race you leave part-way was never saved, so it starts again from the grid. Recording a race only ever fills in the
  next race of the season, so nothing can be counted twice. `check()` mends old or damaged saves.
- The rivals' places on the grid come from each driver's `pace` in `teams.js` plus some luck (`grid()`); the cars
  themselves are as quick as in a single race. With eleven teams of one car each, the teams' table follows the drivers'.
  In a 22-car season (`cars: 22` in the save) the teams' table adds each team's two cars (`teamStandings`).
- With qualifying on, the grid comes from qualifying instead (see below) and `grid()` is not used.
- Testing: `window.__autopilot = true` (or `__kidbot`), `__noGridCam = true` and `__timeScale = 4` play a race quickly.
  `__autopilot = 'steer'` only steers and holds GO down, like a child relying on the driving help. `__pitBot = true`
  makes the test driver come in for every pit stop that is due (a number instead: only from that lap on, so `4` in a
  5-lap race is a stop made one lap late; left out, it never stops. `__pitBot2` is the second driver's own; `__pitHow`
  says how: `'lift'`, the usual, lets go of GO as the crew's help begins; `'late'` keeps GO down until 25 m before the
  box, then brakes; `'skip'` never lifts);
  `__pits = true` gives a shorter race a pit stop on lap 2 (or a list of laps, such as `[2, 3]`).
  `__race.simForTest(seconds)` races on without drawing anything, in the same hundredth-of-a-second steps, so a whole
  race takes a second or two: the test driver changes its own wheels, and it can keep a list of every stop made.
  Keep `__timeScale` at 4 or less: higher than that the cars' springs go wrong and the bodies vanish from the podium.

## The Extreme championship (`season.js`, `championship.js`)

- A second, longer season with its own rules: **a race on every circuit in the game, ten laps each** (`X_LAPS`).
  **Pit stops are always on**, whatever "Pit stops: On / Off" says: two in every race, on laps 3 and 7, for you and
  for every rival (its new-season screen says so). The level of the rivals is still your choice. Qualifying,
  points, tables, the podium and the champion's party all work exactly as in the normal championship: it is the same
  code, told `extreme: true`.
- **Its circuits come from `circuits/index.js`**, not from a list of its own (`extremeRounds()`: the normal season's
  six in their usual order, then every other circuit in the list). `app.js` hands the list over with
  `FFV.season.setCircuits`. Add a circuit and every NEW extreme season has it; **a saved extreme season keeps the
  races it was begun with**, the same rule as the normal season. (A normal season is still the six in `ROUNDS`.)
- **Saved apart**, under `ffv_champX`, so a normal season and an extreme one can both be in progress. It is saved after
  every race, at the chequered flag; a race you leave part-way starts again from the grid. `load()`, `clear()` and
  `check()` take the kind (`'normal'` if left out, or `'extreme'`); `save(s)` puts a season back under its own key.
  **A normal season's record and its key are exactly as they were**: an old `ffv_champ` loads, scores and saves byte
  for byte as before (checked against the Stage 7 code with ten sample saves, old five-race and damaged ones included).
- **The Championship button now opens a first screen with both** (`renderChampPick`): each card says where its season
  has got to, with a big **Carry on** (or Start, or See the final table). **Start again** asks "Start again? Your
  season so far will be wiped", with "No, keep my season" as the big button; and even after "Yes" the old season is
  only wiped when the new one is actually started on the set-up screen. The same question replaces the old "tap
  again" on the season's own screen (two quick taps in the same place could wipe a season by accident). The Back
  button on a season's screens goes to the first screen ("‹ Championships"), and from there to the menu.
- **Ten races on a tablet.** The season's table has a column for every race. From nine races up its screens are marked
  `long` (`longSeason` in `championship.js`): on a screen up to 1180 px wide the table gets more of the width, so the
  driver's name and the YOU tag always fit, and under 900 px the list of races goes above the table. The circuit
  picker (`.circuit-grid` in `style.css`) has small cards (since v48): six across on a tablet, four on a phone on its
  side, two on a phone held upright. A last row that is not full lines up from the left.
- It looks different so nobody mixes the two up: a purple-to-pink 🔥 EXTREME badge on its screens, on the racing
  screen (under the lap count) and on the results; its own gold trophy in the cabinet, **Extreme champion**
  (`extreme_champion`; winning it also gives **Champion** if you have not got it); your best finish at each level
  (`ffv_champXBest`, shown on the first screen beside the normal one's); and a records line for every circuit, "Best
  race: 10 laps" (`race10s` in `records.js`).
- A ten-lap race takes 15 to 20 minutes (the test driver's ten laps of Monza, with its two pit stops: 16 minutes 45 seconds). The replay
  of a ten-lap race is twice as long as a five-lap one and holds about twice as much.

## Qualifying (optional)

- "Qualifying: On / Off" is on the quick race set-up (`ffv_quali`) and on the new-season screen (kept in the season as
  `quali`). Off is how it always was: you start at the back. A time trial has none.
- On: before the race you are alone on the track (`mode === 'quali'` in `race.js`). You set off 220 m before the line,
  the clock starts as you cross it, and one flying lap is timed. You may have one more go; the quicker lap counts. Your
  time-trial ghost shows if you have one.
- The rivals' laps are worked out, not driven (`simLap`): the same sums that drive a rival in a race, run round two
  laps with nobody in the way, for the quickest and slowest car at this level of rivals. Each driver's time sits
  between the two by their `pace`, with some luck. So the grid is honest: a rival who qualifies ahead is quicker in the
  race too, and a good lap can win pole.
- On Easy the rivals race gently, and at that pace their qualifying laps were 10 to 15 seconds slower than a child's.
  So in qualifying only, the Easy rivals push harder than they race (`QUALI_PACE` in `race.js`): the table looks like a
  real one, a decent lap still wins pole, and a scruffy one does not. Medium and Hard push a little harder in qualifying
  too (0.905 and 0.975, against 0.88 and 0.96 in the race): with the driving help on, a tidy lap had beaten their poles
  by eight and three seconds.
- **Skip qualifying** (on its first panel and on the pause box) puts you at the back, exactly like qualifying off, so
  skipping can never beat driving a lap.
- The grid flyover and the race then start from those places. "Race again" keeps the same grid.
- In the championship the grid is saved in the season the moment it is set (`grid: { round, order }`, see `season.js`).
  Leave after qualifying, or part-way through the race, and next time the race starts straight from that grid. The grid
  is dropped once the race is recorded. A season saved before qualifying existed has `quali` off.

## Driver Cards (`cards.js`, `cardart.js`)

- 16 cards: the eleven drivers and five legends. Six numbers each: wins, poles, podiums, championships, top speed
  (km/h) and debut year. The higher number wins both cards; for **debut year the earlier year wins**. A tie puts both
  cards in the middle for the next winner.
- You and the computer take turns to pick, you first. (Winner-keeps-the-pick let whoever got ahead run away with the
  game, because picking your own card's best number wins most rounds.) Easy: the computer picks any number. Normal: it
  picks the number its card is best at, compared with the whole pack.
- A short game is 10 rounds (most cards wins); a full game goes on until one side has every card (50 rounds at most).
- The pictures are drawn from the real 3D car and helmet, once, and kept in the browser's own database `ffv_cards`
  (they may show a family's logo, so they never leave the device; "Clear my teams" wipes them). They are drawn again
  only when a team's name, colours, pattern, number or logo changes. No photographs, no faces.
- Your own team's card also shows what you have done in this game (`ffv_stats`: races, wins, podiums, poles, titles).
- `window.__cardRand` (testing) makes the shuffle repeatable.

## DRS (`race.js`)

DRS is what the overtake boost of Stage 6 became in Stage 12 (in the code its numbers are still called `BOOST_...`,
and a car's `boosts` are its goes of DRS). Nothing a player sees says "boost" any more.

- Three a race (`BOOSTS`), and a pit stop gives all three back (so with pit stops on, three for each part of the race;
  with them off, three for the whole race). Each opens the flap on the rear wing for **seven
  seconds** (`BOOST_TIME`; it was three). While it is open the car has less air drag (`DRS_DRAG`: 60% of it is left), a
  higher top speed (`BOOST_TOP`) and a stronger push (`BOOST_PUSH`). **Speed only: DRS never changes grip, steering or
  braking**, the driving help still slows the car for corners, and off the road it does nothing.
- **The tow:** with DRS open, a car close in front helps more. Within 25 m (`DRS_TOW_NEAR`) it is worth another 4% of
  top speed and takes 30% off the drag that is left (`DRS_TOW_TOP`, `DRS_TOW_DRAG`), fading to nothing at 45 m
  (`DRS_TOW_FAR`). The ordinary slipstream (within 22 m, DRS or not) is as it always was.
- **Why seven seconds, and why this strong:** the old boost only raised the limit the engine pushes towards, and the
  air drag still held the car at about 306 km/h flat out, so pressing it at speed behind a rival gained 12 to 24 m:
  never a pass. Measured on the start straight at Monza, a 700 m straight at Las Vegas and the Kemmel straight at Spa,
  starting 0.4, 0.5 and 0.6 seconds behind a rival with the same top speed and pressing as the straight begins: the old
  boost completed **0 of 9** passes before the braking point (ending 12 to 33 m behind at Monza, level at best
  elsewhere); DRS completes **9 of 9** (ending 5 to 29 m ahead), reaching about 340 km/h on a long straight, 320 to
  335 on a shorter one. Pressed late, already near top speed, it still completes the pass at Monza from 0.5 s back, but a
  700 m straight is too short for that: press it as the straight begins.
- The big ⚡ DRS button sits above BRAKE, under the right thumb, and shows how many are left. On a laptop it is **B**
  (Space is already the brake); on a controller ✕ or □. Races only: not in qualifying or a time trial. While it is
  open, **DRS OPEN** (or **DRS OPEN + TOW**) shows above the speed, the flap on your own car's rear wing swings open
  (`setDrsFlap` in `formula.js`: the one part of your car kept apart for it) and the car trails a glowing streak.
  The sound (`'drs'` in `sound.js`: the flap's click and clunk, then the rush of air) is made in code.
- **The rivals** have two on Medium and three on Hard (none on Easy), used now and then on a straight with a car
  close ahead. **Theirs is exactly what it was** (`RIVAL_BOOST_TIME` 3 s, +6% top speed, +35% push): a rival's top
  speed has no air drag to fight, so your numbers would do far more for it. Even one second more was too much: with 4 s,
  a test driver who leans on the driving help (holds GO, lets the help brake, presses DRS when close behind a car at
  speed) finished last at Monza on Medium in 4 races of 7, stuck in the pack; with 3 s it won 4 of 4, as it did before.
- **Whole races, before and after** (the same test driver and the same seed, three laps, from the back of the grid;
  place and the gap to the next car, or to the winner): Monza Easy 1st by 14.9 s, now 1st by 26.5 s; Medium 1st by 5.0 s,
  now 1st by 5.0 s; Hard last, 8.1 s behind, now last, 8.3 s behind. Silverstone Easy 1st by 48.4 s, now 47.2 s; Medium
  1st by 35.0 s, now 31.2 s; Hard 1st by 8.2 s, now 16.8 s. (This driver follows the racing line and never steers round
  a car, so it gets the least out of DRS that anyone could.) Without DRS nothing moved: a seeded time-trial lap and a
  seeded Easy race with DRS never pressed came out the same as before to a hundredth of a second (Monza 98.05 s and
  215.9 s, Spa 130.7 s and 275.35 s).

## Jeopardy when you lead (`driveRival` in `race.js`)

- **Medium and Hard only; Easy is untouched.** While you are leading, the driver in second place (only that one car)
  tries a little harder the further ahead you get: nothing while your lead is under 1.5 seconds (`CHASE_FROM`), rising
  smoothly to all of it at 4 seconds (`CHASE_FULL`). All of it is +3% top speed on Medium and +5% on Hard (`CHASE`),
  and a stronger push out of the corners (`CHASE_PUSH`: up to +15% on Medium, +25% on Hard; its own DRS is +35%).
- **Top speed and push only, never grip.** Its corner speeds and its braking are worked out from the same grip as
  before, so it corners, brakes and crashes exactly as it always did. Weather and DRS do not change grip, and
  neither does this.
- It eases in and out over a second or two (`CHASE_EASE`), so there is no surge and nothing jumps. If the chasing car
  opens its own DRS, the bigger of the two counts: they do not add up, so its top speed never goes past the
  cap. It stops the moment you are no longer leading, or either of you has finished.
- Who is second is looked at ten times a second, with the position tower (`orderTick`). Testing:
  `window.__noJeopardy = true` switches it off, `__autoPace` (say 1.05) makes the test driver quicker or slower through
  the corners, and `__race.towerForTest()` gives your lead in seconds and how hard each rival is chasing (0 to 1).

## Tougher Hard (v59, `RIVAL` and `HARD_CORNER` in `race.js`)

Before v59 a good driver won most Hard races from anywhere on the grid, and a driver who simply held GO with the
driving help on won every one by about ten seconds. Now Hard is a close race for a good driver:

- **Corner speed.** On Hard a rival uses a different share of its grip through the corners at each circuit
  (`HARD_CORNER`, 0.87 to 1.08; it was 0.92 everywhere). Each number was found by racing: it is the one at which the
  test driver that brakes for the corners itself, starting on pole, wins about half its races, by a second or less
  either way. So Hard is about as hard at every circuit. A circuit that is not in the list uses 0.98 (0.9 between a
  street circuit's close walls); **a new circuit should be given its own number**, found the same way (`__autopilot
  = true`, pole, three seeds, and `__hardTune = { corner, tight }` to try numbers).
- **Push.** Their push out of the corners is about the same as yours (it was 4% less).
- **They defend.** Down a straight, a rival with you close behind and a little to one side moves over (at most
  1.4 m) to cover that side. Not between the close walls of a street circuit. It can also use a boost to stay ahead
  when you are right on its tail, and each rival has four boosts, not three.
- **Breakaway.** In the first minute, while the leader is a rival and the car behind it is another rival (not you),
  the leader finds 1% more top speed and push (`away`, `awayFor`), eased in and out like the jeopardy chase. It stops
  the moment you are second. So a start from the back costs a second or so.
- **Qualifying.** `QUALI_PACE.hard` is 0.958 (was 0.975): a good lap by a driver who brakes for the corners is on the
  front row at most circuits, and a lap with GO held and the driving help on takes pole.
- **What has not changed:** Easy and Medium (the same seeded races give the same results to the hundredth), your
  car's speed, grip and brakes, what the driving help does, the weather, pit stops, bumps, and the gap in pace from
  the first rival to the last. The Extreme championship uses the difficulty you choose for the season, so an Extreme
  season on Hard has the new Hard rivals.
- **Saved progress is untouched.** Records are your own lap and race times, so they stand. A "Tough cookie" trophy
  or a Hard medal already won stays won; winning them now takes more.
- **How hard is it?** Three laps, 11 cars, 8 circuits, 3 races each, wins before v59 and now:
  - the driver that brakes for the corners (driving help on): from pole 87% and now 62%; from the back 70% and now
    20%, usually second or third within three seconds of the winner;
  - the same driver 4% slower through the corners: from pole 50% and now 12%, on the podium a quarter of the time;
  - GO held with the driving help on (the fastest way round): from pole 100% and still 100%, by 7 seconds and no
    longer 11; from the back 100% and now 91%. Holding GO and letting the help brake is still much the quickest way
    to drive, so Hard cannot be made close for both kinds of driver at once: it is set for the one that brakes.
- Testing: `window.__hardTune = { corner, tight, push, spread, guard, defend, away, awayFor, pace, chase, boosts,
  quali }` (any of them) before a race overrides the Hard numbers.

## The position tower (`buildTower`, `orderTick` in `race.js`)

- The three cards that show the car ahead, you and the car behind (when you lead: the top three) sit **directly under
  the little map**: bottom right on a tablet or a laptop, above the DRS button; top left on a phone on its side,
  above the thumb stick (or the steering buttons). On an upright phone there is no room under the map, so they keep to the left edge. The
  map moves up by exactly the height of the cards (`--tw-n`, `--tw-rh` and `--tw-at` in `style.css`).
- **Each driver has one card, made once for the race and never rebuilt.** A card is moved with a transform and faded
  with opacity, so two drivers swapping places slide past each other in 0.3 seconds; one coming into the three slides
  in from the edge, one leaving slides out. With "reduce motion" switched on they change at once.
- **No flicker when two cars are side by side:** the order is looked at ten times a second, and a change of place only
  counts once it has held for a quarter of a second (`TOWER_HOLD`). Your big "P2" follows the same steadied order.
- It is hidden with the rest of the dials during the grid flyover, a replay and the podium, and stays up for the
  winner's trackside shot, exactly as before.

## Pit stops (`pitstop.js`, `race.js`)

- **Pit stops you must make, and no strategy (Stage 14).** With **Pit stops: On** a race of 5 laps or more has pit
  stops that every car must make: **5 laps, one, on lap 3; 10 laps, two, on laps 3 and 7** (`FFV.pitLaps` in
  `season.js`: one small table, with a rule for any other length, so another race length is one line). A race of 2 or 3
  laps never has any. There is nothing to choose and no extra stop: **the box is only open, and the crew only help,
  when a stop is due or overdue**. Before Stage 14 a stop was a choice, from lap 2 on, and driving on cost nothing.
- **Pit stops: On / Off** (`ffv_pits`, on unless switched off) is beside the laps on the quick race's set-up screen,
  on the new-season screen of the normal championship, on the host's screen of a Wi-Fi race, and in Settings: one
  choice, wherever it is changed. It covers quick races, the normal championship (whatever it says when a race
  starts), two players on a split screen and Wi-Fi races (the host's choice). **The Extreme championship always has
  its pit stops**, and says so. Time trials and qualifying never have any. **With Off:** no painted box, lane or
  boards, no banner, no call on the radio, the rivals drive on, nobody's tyres wear, and the three goes of DRS are
  for the whole race.
- **The laps are counted as the screen counts them.** The box is just past the start line, so "pit on lap 3" is the
  stop you make as lap 3 begins: the team call you in during lap 2. In the code `PITS` holds each stop as the lap that
  begins at the line before the box, counted from 0 (so 2 for lap 3), and every car has `pitDone`, how many of the
  race's stops it has dealt with. Its next stop is **due** once the box ahead belongs to that lap (`pitOwed`) and
  **overdue** once the car has driven past the last bay without making it.
- The circuits have no pit lane you can drive down (the pit lanes in the scenery are pictures beyond the wall). So the
  **PIT box is painted on the road itself**, at the edge on the pit wall's side, from 10.5 m to 62.5 m past the start
  line: clear of the grid (behind the line) and the gantry (on the line). It is **52 m long and 4 m wide** (`BOX_LEN`,
  `BOX_W`; it was 13 m by 3.5 m until Stage 10, which a child could not stop in): bright yellow edges, PIT written
  twice, arrows all along it and a white line across the far end. Three plain bays for the rivals follow it, exactly
  where they always were.
- **Finding it from a long way back:** a yellow lane of arrows runs along the same edge of the road for up to 260 m
  before the box (`LANE`: shorter, but never under 120 m, where a real corner comes sooner; it crosses the start line
  and passes beside the grid); boards on posts behind the barrier count
  down 100, 50 and 25 m (`BOARDS`); a big PIT sign with an arrow hangs right over the start of the box; and a round
  STOP board stands at its far end. The sign and the STOP board wear your team's colour. Four small things to draw:
  the box, the lane, the white lines with the posts, and every board on one picture.
- **A new circuit** only needs `pit: { side, at }` in its data file (`side`: 1 the driver's left, -1 the right; `at`:
  metres past the start line to the middle of the box). Left out, the box goes on the right, its middle 36.5 m past
  the line.
- **The crew are there when you stop** (`showCrew` in `race.js`). While your car stands in the box, six of your team
  are round it in your team's colour: one kneeling at each wheel with a wheel gun, one at the nose holding the
  lollipop out, one at the back with the jack. They are the smooth figures made in Blender (see The trackside
  buildings), baked into ONE shape the first time you stop, so a stop draws one more thing and the rest of the race
  nothing more. They are only for show: they appear when the car has stopped and go when it leaves, and nothing about
  the stop itself has changed. They are in every driver's own picture: one player, each half of a split screen, and
  the joiner's device in a Wi-Fi race, whatever camera was chosen (see "The pit camera" below). The rivals' stops have no crew (ten more shapes would be too many on a tablet).
- **The crew help you in** (`pitGuide` in `race.js`). Anywhere in the painted lane or the box, with GO let
  go, the crew have the car: they slow it (up to 1.4 times as hard as the brake pedal, `PIT_HARD`, like a pit limiter),
  nudge the steering towards the middle of the lane, and stop it in the box. Until it is time to slow, they keep
  the car coming at racing speed, so letting go early costs no time. Braking yourself is fine too, and if
  you stop short they bring the car on to the box when you let go of the brake. **The rule is simple: let go of GO in the
  lane and you stop in the box; hold GO down and you drive straight through.** Press GO again before the box and you
  are racing again. (Only at a crawl, under about 18 mph in the box, `PIT_CATCH`, is a car caught with GO held.) The
  help changes speed and steering only, never the grip. From full speed, letting go 60 m before the box still stops
  inside it; later than that the car runs through, and the stop is overdue. **The crew only step in when a stop is due
  or overdue:** on any other lap, lifting off in the lane is just lifting off, and a car that stops in the box anyway
  is told "Not yet! Your pit stop is on lap 3" (or "No more pit stops. Go, go, go!"). Nor do they grab a car that is
  already in the box going too fast to stop in it (that is braking for the first corner, not pitting).
- **The PIT banner** (`pitHint` in `race.js`, `.race-pit-hint` in `style.css`) is a small strip just under the buttons
  along the top of the screen, never in the middle where you are looking at the road. **It only comes up when a stop
  is due or overdue.** The team call you in over the last three tenths of the lap before (`PIT_CALL`: from about 70%
  of the way round lap 2 for a stop on lap 3), with the radio's click and two notes: **"Box this lap! New tyres at the
  start line"**. From 430 m before the box it says what to do at each moment: "Box, box! Yellow lane on the right",
  "Steer right into the lane", "Let go of GO!", "Nice! We'll stop you" with the metres to the box and a bar that
  fills, then a green "Hold still…" in the box. On an upright phone it sits under the place, the times and the tower
  of names. A corner's name, which has the same place, stands aside while it is up.
- **Missed it.** Drive past the last bay with a stop still to make and the banner turns red: **"You missed your pit
  stop! Pit next lap: your tyres are worn out"** for six seconds, then **"Worn tyres! Pit at the start line"** all the
  way round, until you stop. The box is open again every lap, the last lap's too. A stop, however late, puts
  everything right from then on: one stop deals with every stop due so far (and in a 10-lap race the second is still
  due on lap 7, whenever the first was made). The time already lost stays lost. Miss the box as the last lap begins
  and there is no next time: "Worn tyres: your top speed is down" to the flag.
- **One tap changes a wheel** (`pitTap` in `race.js`): a finger on each of the four wheels, or keys 1 to 4, or a
  controller's ✕ on each. The wheel counts as changed the moment it is tapped; only to look at, the old wheel is off
  for a third of a second (`SWAP` in `pitstop.js`: a dashed ring on the panel, and the wheel missing from the real
  car) before the new one is on, with the wheel gun's rattle. **The fourth wheel ends the stop by itself.** The clock
  runs from the moment you stop to the last wheel; the race clock never stops, so the rivals keep racing. Half a second
  after the last wheel the car is let go, and the stop time stays up as you drive off (`PIT_SHOW`).
- **There is no "Drive on" button** (until v36 there was, and each wheel took two taps: a child who tapped each wheel
  once and then pressed it left with the stop not made). Once the car has stopped in the box the only way out is four
  new wheels. **So that nothing can be left standing there for good**, if the wheels are not all changed after 15
  seconds the crew change the rest themselves, one every 0.6 s (`PIT_WAIT`, `PIT_EACH`): a slow stop, but a stop.
  Pause, and leaving the race from the pause box, work during a stop as always.
- **The pit camera** (`startPit`, `placeCamera`, `pitOver` in `race.js`). A stop is always seen from outside: from
  behind, a little above, and out towards the road, so the whole crew shows past the man with the jack. From the
  bonnet or the driver's seat the crew at the wheels were out of sight, so those views (and the close chase) change
  to it for the stop; the driver's own choice is kept in the stop (`saveCam`) and given back the moment the car
  leaves, however the stop ends (wheels on, the race finishing, leaving the race, or the host of a Wi-Fi race saying
  the car is not at a stop). The Camera button does nothing during a stop. The camera also turns a little so the car
  is in the middle of the part of the picture the panel leaves clear (`aim`), and eases back as you drive off.
- **The panel never covers the car** (`PitPanel.fit` in `pitstop.js`, `.pit-panel.dock-side`, `.dock-bottom` and
  `.cols` in `style.css`). It is placed and sized from the driver's own part of the screen, not the window: **a wide
  view** (a tablet or phone on its side, a laptop, a TV, a split screen's strip): a column at the pit wall's side, at
  most 42% of the width; **a tall or square view** (an upright phone or tablet, a split screen's half): a strip along
  the bottom, at most 46% of the height, the words beside the car (above it on an upright phone). The wheel buttons
  are as big as that leaves room for (58 px on the smallest phone on its side, 70 on an upright one, about 90 on a
  tablet). There is no dark veil over the picture any more, and the list of names and the little map stand aside for
  the stop. On a phone on its side only Pause stays along the top during a stop. It is placed again if the screen is turned or the window changes size.
- The reward: all three goes of DRS back, fresh tyres, and a car that looks like new (crash damage only ever changed
  its looks).
- **Worn tyres: what a missed stop costs** (`wearOf`, `wearK` in `race.js`). **Top speed only: never the grip, the
  steering or the braking**, the same rule as the weather, DRS, jeopardy, the crew's help and the bumps. The car
  corners, brakes and slides exactly as always; it just runs out of speed on the straights, and then everywhere.
  - `w` is how far the car has driven since the stop it missed, in laps (0 as it passes the last bay, 1 a lap later).
    It grows with every metre, so nothing ever changes in a step.
  - The share of its top speed the car has left: **`1 − 0.15 × w`** over the first lap overdue (`WEAR_FIRST`), then
    **`0.85 − 0.65 × (w − 1)`** (`WEAR_THEN`), **never less than 0.2** (`WEAR_FLOOR`, reached two laps overdue). So:
    half a lap overdue, 92%; one lap, 85%; a lap and a half, 52%; two laps or more, 20% (about 38 mph, 61 km/h).
  - The limit multiplies the car's top speed (after the slipstream and DRS, which still work); a car going faster
    than its tyres now allow gets no push and is eased down to the limit, never jolted. The same rule slows a rival
    whose stop is overdue (a rival's top speed is simply multiplied).
  - **Why this shape.** Missing the stop once is a small mistake with a small price: stopping one lap late cost the
    test driver 0.4 to 1.9 seconds more than stopping on time (Easy, every circuit), and it kept its place in 27
    races of 30 over the three levels. Ignoring it is not
    a way to win: from the second lap overdue the car is far slower than any rival, at every level. A plain 15% a
    lap, which was the first idea, is not enough at Monaco: nearly all of that lap is slower than 85% of top speed
    already, and the test driver on Easy stayed in front.
  - On the screen: above the speed, a tyre that has turned red and **"WORN TYRES: TOP SPEED DOWN 35%"** (the place
    where SLIPSTREAM and DRS OPEN show), the red banner, and a little smoke from the rear tyres. Looks only.
  - In the results every car that finished with a stop never made is marked **Missed pit stop**, and your own sheet
    says "You missed a pit stop: worn tyres slowed you down". Nobody is disqualified: the slow laps were the price.
- **Every rival makes every stop**, on the lap it is due, for 2.6 to 4.4 seconds as before. They are all due in on the
  same lap now, and there are three bays, so the bays are shared out by time: as a rival comes up to the line it works
  out when it would reach each bay and takes the furthest one that will be empty by then (`race.bays`). If none will
  be, it takes the one that empties soonest and comes in more slowly, to arrive as the car before it pulls out. If
  that would mean more than ten seconds' wait (`PIT_QUEUE`) it stays out and stops next time round, on tyres that
  are wearing, like anyone else whose stop is overdue (in 180 measured races that never happened). Cars still racing
  go round a car standing in the pits (or your car, while your crew are slowing it into its box), and on an open
  circuit a car close behind one slowing into the pits (or pulling out) waits until it can get round, instead of
  driving through it.
- **Balance: a stop still costs about what it always did.** With the wheels changed in four seconds, the test
  driver's stop costs it 8.2 to 10.0 seconds on the ten circuits (a 5-lap race with stops against the same race with
  Pit stops off), and a rival's costs it about the same, so stopping keeps your place among the rivals. Everyone
  stops on the same lap now, so there is no lap or two when the order is muddled by who has stopped.
- **Measured (Stage 14): ignoring the stops never pays.** Whole races raced without drawing them
  (`__race.simForTest`), from seeded starts, with the game's flat-out test driver: once making its stops, once never
  stopping. Every circuit, Easy, Medium and Hard, from pole and from the back: 120 pairs of 5-lap races (two seeds)
  and 60 pairs of 10-lap races.
  - **The driver who never stops finished last (11th) in all 180 races.** In a 5-lap race it was never closer than
    40 seconds to third place (Monaco on Easy, from pole); in a 10-lap race, never closer than 7 minutes.
  - **Every rival made every stop on the lap it was due**, in all 180 races (3,000 stops): none had to stay out.
  - **The driver who stops** won 107 of the 120 5-lap races and 52 of the 60 10-lap ones; the rest, all on Hard, were
    2nd to 4th (and one 10th: see below). With Pit stops off the same driver, in the same races, did the same: 55
    wins in 60, the rest 2nd or 3rd on Hard.
  - In each cell: where the driver who stops finished, then where the one who never stops did and the least it was
    behind third place. The last three columns are 5-lap races on Easy from the back.

| Circuit | Easy, 5 laps | Easy, 10 laps | Medium, 5 laps | Medium, 10 laps | Hard, 5 laps | Hard, 10 laps | A stop on time costs | One lap late, more by | Two laps late, more by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Monza | P1 · P11, 178 s | P1 · P11, 18 min | P1 · P11, 216 s | P1 · P11, 20 min | P1 to P4 · P11, 237 s | P1, P3 · P11, 21 min | 10.0 s | 1.8 s | 51 s |
| Silverstone | P1 · P11, 131 s | P1 · P11, 17 min | P1 · P11, 161 s | P1 · P11, 18 min | P1 · P11, 200 s | P1 · P11, 19 min | 8.6 s | 1.1 s | 39 s |
| Suzuka | P1 · P11, 144 s | P1 · P11, 17 min | P1 · P11, 164 s | P1 · P11, 17 min | P1 · P11, 204 s | P1 · P11, 19 min | 9.6 s | 1.2 s | 41 s |
| Jeddah | P1 · P11, 183 s | P1 · P11, 19 min | P1 · P11, 218 s | P1 · P11, 21 min | P1 to P3 · P11, 239 s | P2, P3 · P11, 21 min | 8.9 s | 1.4 s | 49 s |
| Monaco | P1 · P11, 40 s | P1 · P11, 7 min | P1 · P11, 62 s | P1 · P11, 8 min | P1 to P4 · P11, 84 s | P2, P3 · P11, 9 min | 8.3 s | 0.4 s | 15 s |
| Las Vegas | P1 · P11, 189 s | P1 · P11, 20 min | P1 · P11, 224 s | P1 · P11, 20 min | P2 to P4 · P11, 253 s | P2, P4 · P11, 22 min | 8.2 s | 1.9 s | 53 s |
| Singapore | P1 · P11, 111 s | P1 · P11, 13 min | P1 · P11, 142 s | P1 · P11, 14 min | P1, P2 (P10 once) · P11, 161 s | P1, P2 · P11, 15 min | 8.6 s | 0.8 s | 29 s |
| Spa | P1 · P11, 172 s | P1 · P11, 21 min | P1 · P11, 221 s | P1 · P11, 22 min | P1 · P11, 252 s | P1 · P11, 23 min | 8.7 s | 1.2 s | 49 s |
| São Paulo | P1 · P11, 90 s | P1 · P11, 12 min | P1 · P11, 114 s | P1 · P11, 12 min | P1 · P11, 126 s | P1 · P11, 13 min | 9.2 s | 0.6 s | 27 s |
| Australia | P1 · P11, 132 s | P1 · P11, 15 min | P1 · P11, 155 s | P1 · P11, 16 min | P1 · P11, 181 s | P1 · P11, 17 min | 9.3 s | 0.9 s | 35 s |
| Austria | P1 · P11, 118 s | P1 · P11, 13 min | P1 · P11, 141 s | P1 · P11, 14 min | P1 · P11, 158 s | P1 · P11, 15 min | 8.0 s | not measured | not measured |

  - Austria's row was added with the circuit (v38): the same kind of races, from the back only, one of each (twelve
    races, and two more for the cost of a stop). They are not among the 180 counted above. Every rival made every
    stop on the lap it was due.
  - **A stop made one lap late** (the box on lap 4 of 5) cost 0.4 to 1.9 seconds more than stopping on time on Easy
    (on Hard, where the traffic decides more, between 6 seconds less and 5 more), and the same place in 27 races of
    30. **Two laps late** (as the last lap begins) cost 15 to 53 seconds on Easy: still a win there at most
    circuits, last or nearly last on Hard.
  - **Ignoring the stops makes a long race very long:** worn right out, the car laps at about 38 mph, so ten laps of
    Monza without stopping took the test driver 38 minutes instead of 17. The banner says "Pit at the start line" all
    the way round, and one stop ends it.
  - The one 10th place (Singapore, Hard, from the back, one seed) was not the pit stops: on the first lap the test
    driver, which never steers round anything, stood nose to tail with two rivals at the same corner for six minutes.
    It happened before any stop was due, and with Pit stops off as well; a person steers round.
- A stop is part of the race like any other moment: positions, lap counting, the little map, the replay (the car is
  cleaned at the same moment in the replay) and the working-out of the finishing order all carry on as usual.

## The chequered flag (`flag.js`, `race.js`)

- A marshal in orange overalls and a white helmet with a dark visor (no face) stands on a small raised stand just
  behind the barrier, holding a big chequered flag on a pole. The marshal is one of the smooth, rounded figures made
  in Blender (see The trackside buildings); the stand, the pole and the cloth are made in code. No pictures are loaded.
- **The arms follow the pole.** The pole swings as it always has (the same place, speed and timing). Each frame it
  waves, each arm is laid from its shoulder to its hand on the pole and bends at the elbow to suit (`reach` in
  `flag.js`: two bones and one sum), so the arms reach out, fold and follow the swing instead of turning as one stiff
  block. The cloth has a second, finer ripple that grows towards its free edge.
- **Where it stands** is worked out from the start line (`flagLayout`): 6 m before the line, on the pit wall's side,
  0.95 m behind that side's barrier. That is clear of the gantry (on the line), the grid (on the road), the pit box
  (from 10.5 m past the line; its nearest countdown board is 14.5 m before the line, held high over the barrier) and
  the podium (12 m past it, in the middle of the road). If that side has a tall catch fence
  there and the other side has none, it stands on the other side.
- **A new circuit** needs nothing: it follows `pit: { side }`. To move it, add `marshal: { side, at }` to the circuit's
  data file (`side`: 1 the driver's left, -1 the right; `at`: metres past the start line, a minus number is before
  it). (Not `flag`: that is already the country's flag.)
- **When it waves:** from the moment the leader starts the last lap until the cars go up on the podium, with a
  livelier wave for a second as each car takes the flag. Before that the pole is held upright and the cloth hangs
  still. In qualifying it waves as you come to the end of your flying lap. A time trial has no flag. In a 1-lap race
  the first lap is the last, so it waves from the start.
- **The replay** waves it at the same moments: the race keeps the time the flag came out (`race.flagFrom`) and the
  time each car took it (`race.flagFor`), and the replay reads the same two.
- **If you win,** the picture cuts for about two seconds to a low camera across the road from the marshal, to show
  your car flashing past the flag (`winCut`, `cutCamera`). It begins just under a second before the line, when you
  are leading on the last lap, and for that moment the car is steered straight on to the line for you. Then your own
  camera comes back and the results come up. Any other place gets no cut. Nor does qualifying. If a rival gets by
  in that last second, the cut ends at the line.
- **The others' finishing places, a little in each frame (since v58).** When you cross the line the rest of the race
  is run on in a hurry to see where everybody else finishes (`ffRun` in `race.js`: the same steps the race itself
  takes, a hundred for every second the last car is behind). That used to be done in one go, in the frame you crossed
  the line: 25 to 60 ms with 11 cars and 70 to 220 ms with 22 on a laptop, four times that on a slow tablet, which
  showed as a freeze. Now it is shared out, about 4 ms a frame (`FF_BUDGET`; up to 8 where frames are slow anyway).
  The hurried race keeps its own copy of every car's numbers and swaps them in and out around each slice
  (`carState`, `putState`), so the cars you see carry on untouched. The finishing order is the same to the last
  digit (`__ffCheck` runs both ways on the same throws of the dice and compares them). The results come up when it
  is done: 0.1 to 0.8 s later on a laptop, up to 2 or 3 s on a slow tablet with 22 cars, when a small note says
  "Finished! Here come the results…". Leaving, or putting the game away, in that moment finishes it at once, so a
  championship race is never lost. A Wi-Fi joiner is sent the host's results as before.
- "You win!" on the results and on the podium has a small waving chequered flag on each side (`winFlag`): twelve
  thin strips of one picture, moved by CSS `transform` only, and still for anyone who has asked for less motion.
- Cost: three things to draw, as before (the stand and the marshal's body; the pole and both arms, as one shape whose
  arm points are moved; the cloth). The cloth is 104 points and the arms about 300, moved by a few sums a frame, only
  while it waves and only within 450 m. At night the cloth's white squares glow a little.
- Testing: `__race.flagForTest()` says where it is and whether it is waving; `__noCut = true` switches the cut off.

## Trophies (`trophies.js`)

- Kept under `ffv_trophies` as `{ id: when it was won }`. Once won, a trophy is never taken away. Never change a
  trophy's `id`.
- **Nothing is hard-wired to the number of circuits.** Each circuit in `circuits/index.js` gets a "win at ..." trophy
  (`win_` and the circuit's id), and "World tour" means a win on every circuit in that list. Add a circuit and the
  cabinet grows by itself.
- `FFV.trophies.award(id)` gives one (once): it saves it, slides a message in over whatever is on screen, and plays a
  short fanfare. `race.js` gives the racing ones, `championship.js` the champion's, `cards.js` the card game's.
- The pictures are drawn in code (a cup, a medal, a shield or a star, in gold, silver or bronze). No downloads.
- A "clean race" is one with no barrier hit and no hard bump with another car while you were racing.

## Records (`records.js`)

- For every circuit: best lap, best race time over 3 laps, over 5 laps and over the Extreme championship's 10 laps
  (kept apart), and best qualifying lap, each with its date. Kept under `ffv_records`. Shown on the Records screen, on each circuit's card, on the set-up screen,
  and as "New record!" on the results. A quick race can be 10 laps too now, and shares the 10-lap line with the
  Extreme championship. **A 5- or 10-lap race with "Pit stops: Off" is not put on the board** (with no stops to make
  it would always beat a race that has them); its best lap still counts.
- **Races from before the pit stops you must make** (Stage 14) were kept as `race5` and `race10`, when a stop could be
  left out, so they could be faster than any race with its stops. They are not lost, but they are not chased either: the
  5- and 10-lap lines are now `race5s` and `race10s`, and the old times show underneath as "Best race: 5 laps (earlier
  rules)", only where there is one, and are never added to.
- **The best lap is the lap your ghost drives.** Only a proper flying lap counts for it: from the line to the line (a
  race's first lap starts from the grid, so it does not), with no DRS and no pit stop in it. That keeps the time
  trial fair: a lap you could only do with DRS would be a ghost you could never catch.
- Every lap you drive is recorded, twenty times a second. When a lap is a new best, in a time trial, in qualifying or
  in a race, its recording becomes the ghost (`ffv_ghost_<circuit>`), exactly as the time trial always kept it.
- Best laps from before the records board (`ffv_raceBest_<circuit>`) are carried over without a date, and that key is
  still kept up to date for the racing screen's "Best".

## Playing on a TV with controllers (`gamepad.js`, `race.js`)

Made for an Android TV box with two game controllers, and it works the same in any Chrome-like browser: plug a
controller into a laptop to try it. Any controller the browser describes with the "standard" layout works. No
maker's name or logo is shown anywhere: the buttons are drawn as plain shapes (✕ ○ △ □).

| Button | Driving | In the menus |
| --- | --- | --- |
| Right trigger (R2), or R1 above it | GO: the trigger works by how far you squeeze it | |
| Left trigger (L2), or L1 above it | BRAKE: the same | |
| Left stick, or the D-pad | Steer (the stick by how far you push it) | Move the yellow ring |
| ✕ cross (or □ square while driving) | DRS | Choose |
| △ triangle | Change the camera | |
| ☰ options | Pause, and carry on | |
| ○ circle | Carry on (when paused); close a replay | Back |
| Right stick | | Scroll a long page |

- **How far, not just on or off.** A key or a touch button is all or nothing. A trigger says how far it is squeezed,
  so half a squeeze is half the push or half the braking (`gasK`, `brakeK` in `drivePlayer`). **Only the push and the
  braking change: never the grip, the steering limit or the top speed.** Weather and DRS never change grip either.
  The stick has a small dead zone in the middle (`DEAD`, 0.12) and is gentle at first, so a nudge is a small turn.
- **Controller 1 and controller 2.** The first controller to be used is number 1 and the next is number 2; a little
  message says "Controller 1 connected". On your own, either one drives. Unplug one that was driving (or let its
  battery run out) and the race pauses, with a message saying which one, until you carry on.
- **The yellow ring** (`#pad-ring`) shows which button you are on: thick, bright and edged in black, so it can be seen
  from a sofa. The D-pad or stick moves it to the nearest button in that direction (straight ahead beats off to the
  side); where there is none, a long page scrolls instead. It is one box drawn over the page, because many of this
  game's buttons have cut-off corners that would clip an ordinary outline. **The arrow keys, Enter and Escape do the
  same** (that is what a TV remote sends), except while typing in a box and while driving.
- **Every screen works with the ring:** the menus, the circuits, setting up a race, the championship (the "Start
  again?" question too), Driver Cards, the trophies, the records, Settings, My teams, the pause box, the results, the
  podium and the replay. A test walks the ring over every screen and checks that it can reach every button
  (`FFVPad.targets()` lists them). Nothing needs a hover or a long press. A box for words (My teams) gets the TV's own
  on-screen keyboard; a drop-down list steps to its next choice each time it is pressed.
- **A panel that has only just appeared in a race can't be pressed for half a second**, so the thumb that was on the
  DRS button at the flag cannot choose "Race again" by accident.
- **The pit stop:** the ring starts on the front left wheel. ✕ once on each wheel changes it; the ring steps to the
  next wheel still to do by itself, so four wheels are four presses of the one button. The D-pad moves it by hand
  round the four wheels (there is nothing else to choose).
- **Hints.** While a controller is in use (`pad-on` on `<html>`): How to play puts the controller's card first, the
  pause box shows what each button does, a small bar in the corner of the menus says ✕ Choose and ○ Back, and the
  pit banner says "Let go of R2!" instead of "Let go of GO!". **The touch buttons step aside** (the DRS button stays
  in the corner as the count of how many are left); one touch of the screen brings them back.
- **A gentle shake** (`rumble`, "dual-rumble") on barriers, on bumps with another car and, very lightly, on kerbs:
  short and mild, only on controllers that can, and Settings has "Controller shake" to turn it off (`ffv_rumble`).
- **The TV layout** (`tv` on `<html>`): on a big screen on its side with no touch, words grow with the height of the
  screen (half as big again at 1080 lines) and everything keeps 5% away from the edges, which a TV may cut off (the
  racing screen's dials too: `--sl`, `--sr`, `--st`, `--sb` in `style.css`). It switches itself on when the device says it
  is a TV (Android TV, a SHIELD and so on), or on a big screen with no touch and no mouse. Not on a laptop with a
  controller plugged in (its mouse says it is not a TV). Settings has "TV layout": Auto, On
  or Off (`ffv_tv`); adding `?tv` to the address forces it, for testing.
- **Sound may need one real press first.** Browsers only start sound after a key, a click or a tap, and some do not
  count a game controller's buttons. In a plain browser on a TV, press OK on the remote once if the game is silent.
  (The same rule is why the Install button, pressed with a controller, only says how to install.)

### Inside a TV app (an Android WebView wrapped round the game)

The game is wrapped for the TV box as an app (a Capacitor Android WebView, in `android-tv-formula`). Three things the
wrapper does, and what the game does about each:

- **The app reads the game controllers itself** (new in v29). The WebView's own reading of some controllers is
  scrambled: a PlayStation-style pad arrived with ○ doing what ✕ should and with no triggers at all, so nothing made
  the car go. So the app takes every controller button, stick and trigger before the WebView sees it and hands it to
  the game already in the standard order:
  - `window.__nativePadBridge = true`: "the app is doing the controllers". The app adds `FFVPadBridge/1` to the
    browser's name (`navigator.userAgent`), so `gamepad.js` sets the flag itself as it loads, before the app has said
    anything; the app also sets it with every message. While it is set, `gamepad.js` does not look at the browser's own pads
    (`navigator.getGamepads()`) at all; a pad it had already taken from the browser is let go, quietly.
  - `window.__nativePads.set(index, name, buttons, axes)`: controller `index` (0 for the first to be used, 1 for the
    second) as it is now. `buttons` is 17 numbers from 0 to 1 in the standard order (0 ✕, 1 ○, 2 □, 3 △, 4 L1, 5 R1,
    6 L2 and 7 R2 by how far they are squeezed, 8 create, 9 options, 10 and 11 the sticks pressed in, 12 to 15 the
    D-pad up, down, left, right, 16 the middle button); `axes` is the 4 stick numbers. `__nativePads.drop(index)`: it
    has gone. `gamepad.js` makes `__nativePads` itself; a message that arrives before it has loaded waits in
    `window.__nativePadQ`. A press that begins and ends between two looks by the game (a very quick tap, or a busy
    moment) is kept down until the game has seen it once, so no press is lost.
  - After each page load the app asks the page whether it has `__nativePads`. An older game (v28 or before, say one
    still kept by the browser) says no, and the app then leaves the controllers to the WebView as it used to.
    The middle (home) button is always left to the TV.
  - Each one is kept in the same shape as a browser's pad (`mapping: 'standard'`), so the driving, the ring, the
    hints, two players and "Controller 2 has come unplugged" all work exactly as in a browser. **An ordinary browser
    never sets the flag and uses the Gamepad API as before.**
  - The controller does not shake inside the TV app (the app has no shake of its own yet), so there How to play does
    not mention the shake and Settings does not offer "Controller shake" (`FFVPad.shakes`). Nothing else differs.

- **The remote's Back button** arrives as a made-up key press, `keydown` then `keyup` with the key `GoBack`, sent to
  the window. The game treats it like ○: in the menus it goes back one screen (out of a pop-up first; on the title
  screen it does nothing); in a race it pauses, and pressed again it carries on; after the flag it closes a replay,
  then leaves the results. While typing in a box it just leaves the box.
- **One unseen tap to wake the sound.** On the first controller button the wrapper sets `window.__nativeTap = true`
  and sends one tap at the top left corner, (2, 2). `gamepad.js` (`helpingTap`) catches that tap before anything else
  hears of it: it wakes the sound system and stops there. So the tap presses no button, does not skip the grid
  flyover, does not close a pop-up, does not hide the yellow ring and does not bring the touch buttons back. Only a
  tap within 8 pixels of that corner while the flag is set is treated this way, and the flag is cleared afterwards.
  Nothing that can be pressed sits in that corner anyway.
- **Nothing else is needed from the wrapper.** The game does not use the full-screen API, and the Install button
  only appears if the browser offers an install (a WebView never does). The TV layout switches itself on from the
  device's name (it says it is a TV) or from having no touch and no mouse, and "TV layout: On" in Settings forces it. Offline
  saving (`sw.js`) is skipped where the WebView has no service workers; the app's own files are inside it anyway.

## The thumb stick (`bindStick` in `race.js`)

- **Settings: Steering: Buttons or Stick** (`ffv_steer2`). Everyone starts on the two arrow buttons (the family tried
  the stick and preferred the arrows); the stick is only used if it is picked in Settings. The old `ffv_steer` key is
  ignored on purpose, so devices that had the stick by default went back to the arrows.
- **Touch anywhere in the bottom left of the picture** (`.stick-zone`: 46% of the width, 68% of the height) and the
  stick's base appears under your thumb; the knob follows it. Until then the base waits, faint, where the arrow buttons
  used to be, clear of the edges of a phone with a notch (the safe-area insets).
- **How far the thumb is to the left or right of where it landed is how much steering you get**: nothing in a small
  dead zone (`STICK_DEAD`, a tenth of the way), then gently at first (`STICK_CURVE`) up to full lock at the rim. Up and
  down do nothing. Slide past the rim and the base comes along, so full lock the other way is never far. Let go and it
  centres over about a tenth of a second (`STICK_BACK`).
- It goes into the driving exactly where a controller's stick does (`input.stick` beside `input.steer`: a number from
  -1 to 1), so the same driving help, the same steering limit and the same grip apply.
- **Each finger is its own:** the stick holds on to the finger that touched it, and GO, BRAKE and DRS each hold their
  own, so all of them work at once. The zone refuses scrolling, zooming and the long-press menu like the buttons do.
  It steps aside with the buttons when a controller is driving, in a two-player race, at a pit stop and in a replay.
- Tested with real touches from the test browser at 844 x 390 (a phone on its side) and 1280 x 800 (a tablet): a
  slide of 20 px gives 39% of the steering on the phone and 23% on the tablet; the stick, GO and DRS together; and the
  page never scrolls or zooms.

## Trackside sponsors (`sponsors.js`, `circuits/dressing.js`)

**Every sponsor is made up for this game.** The names, colours and little marks were invented here, drawn with the
canvas's own shapes and the three fonts the app already carries. Nothing is downloaded and no real company's name,
lettering, colours or logo is copied or imitated. (There is no way to load your own sponsor pictures: My teams is the
only place for a family's own names and logos.)

| Sponsor | What it "sells" | Board, lettering, mark colours | Its mark |
| --- | --- | --- | --- |
| QUILLON | watches | `#0E1B3D` `#F3EBDD` `#8FD3FF` | a six-sided watch face with two hands |
| DASHADOO | express parcels | `#00897B` `#FFFFFF` `#D4FF3A` | three arrow-heads |
| TREADNAUT | racing tyres | `#15171B` `#C6FF00` `#F4F6F8` | a tyre with tread blocks |
| SKYWHISK | airways | `#1B2A6B` `#FFE14D` `#FF8FA3` | a yellow paper aeroplane on deep indigo |
| CUMULOO | cloud computers | `#5B3DF5` `#FFFFFF` `#7CF5C8` | three stacked slabs |
| OTTERLINE | shipping | `#F4F1EA` `#14275A` `#FF5A4E` | a ship with three boxes |
| ZOOMANE | race fuel | `#FF7A1A` `#1A1440` `#FFF3C4` | a flame, a smaller one inside |
| FROSKA | sparkling water | `#E8F6FF` `#1247C4` `#19B8D0` | three bubbles |
| MOLEHILL | bank | `#4A1942` `#FFC9A8` `#FFFFFF` | a coin with a little hill on it |
| KAZOOBA | orange fizz | `#FFD21F` `#3A1466` `#FF7A1A` | half an orange |
| BOUNDA | sportswear | `#111111` `#FF2E88` `#FFFFFF` | a ball above its bounce |
| PIXLARK | cameras | `#20242C` `#19D3E0` `#F4F6F8` | a camera's iris |

- **To change one**, change its line in `SPONSORS` at the top of `sponsors.js` (name, the small line under it, three
  colours, one of three lettering styles, one of the marks). **Who sponsors which race** is `CIRCUIT_SPONSORS` just
  below: each circuit has a title partner, which names the race on the start gantry and the footbridges ("QUILLON
  MONZA GRAND PRIX") and has the most boards, and three partners seen next most; everyone else fills the gaps.
  Monza: Quillon. Silverstone: Molehill. Monaco: Otterline. Suzuka: Dashadoo. Las Vegas: Zoomane. Jeddah: Skywhisk.
  Singapore: Pixlark. Spa: Cumuloo. São Paulo: Kazooba. Australia: Treadnaut. Austria: Bounda. Bahrain: Froska. Qatar: Otterline
  again. Hungary: Kazooba again. Canada: Dashadoo again. Barcelona: Zoomane again. China: Skywhisk again. Austin: Quillon again. Mexico City: Pixlark again. Miami: Froska again. Abu Dhabi: Cumuloo again. Baku: Treadnaut again. The Netherlands: Bounda again. Madrid: Molehill again (there are twelve sponsors and twenty-four races, so every one of them
  has two).
- **One picture for all of it:** `atlasFor` draws sixteen boards (the twelve sponsors, the game's own, and three for
  the circuit's title partner) into one canvas, 2048 px square on High and 1024 on Medium and Low, with mipmaps and
  anisotropic filtering so they read from far off. It is drawn once and kept; only the title partner's three boards
  are drawn again for each circuit.
- **Where they go** (`dress` in `circuits/dressing.js`, called by `boards` in `circuits/common.js`):
  - **banners on the track side of the barriers** in runs of five of one sponsor: the whole start straight, every
    braking zone (from 330 m before the corner), in front of every grandstand, along the pit wall and other concrete
    walls, and on a street circuit three runs in four all the way round. They hang a few centimetres in front of the
    wall, inside it, so nothing behind can clash with them, and they are never on the road, the kerbs or the apex of a
    tight corner. **Tyre walls get covers**: a run of covers, then a run of bare tyres.
  - **taller boards behind the barrier** in runs of three, at the spots each circuit had already cleared for boards
    (its `skip` rule: not at the pits, a grandstand, a bridge or a building), on both sides. Their dark backs reach
    well down into the ground, so a board still stands on the ground where it falls away behind the barrier.
  - **big logos painted on the asphalt run-off** of the corners that have one (never on grass, gravel or the road),
    written to be read from the track side, the title partner's among them.
  - **hoardings on posts** a little way past the end of a few grandstands (clear of the roof; not on the street
    circuits, where buildings stand right behind the stands), and the race's name on the **start gantry** and on
    the **footbridges** (Monza, Silverstone).
- **Night races** (Las Vegas, Jeddah, Singapore, Bahrain, Qatar): the boards are lit from inside. Their picture is also their glow,
  which the race turns up in the dark as it does for lit windows.
- **It is five things to draw**, however many boards there are (about 1,500 to 3,100 a circuit, some 3,000 to 6,400
  triangles): the lit faces, their dark backs and posts, the painted logos, and the 300/200/100 boards with their
  backs. The old boards were three, so a circuit costs two more (one more where no corner has an asphalt run-off). **Low graphics** has the smaller atlas, banners only on the start straight
  and in the braking zones (every other run), boards on one side only, half the painted logos and no hoardings.
- Not done: banners on the pit buildings themselves (the pit wall has them).

## Two players (`race.js`, `app.js`)

- Choose **2 players** when setting up a **Quick race** or a **Time trial**. Each player picks a team; player 2 cannot
  have player 1's (it is greyed out, and if player 1 takes player 2's team, player 2 moves along to the next one).
  **The championship stays a one-player game.** There is no qualifying with two.
- **The grid is the two of you and nine rivals**, eleven cars as ever. You both start at the back, in the last two
  boxes, and take turns at who has the one in front. In a time trial you start side by side with no rivals.
- **The screen splits in two, side by side:** each half has its own camera (and choice of the four views), place,
  lap, clock, speed, DRS, little map, three position cards, cockpit steering wheel and pit banner. "Two-player
  screen" in Settings (or on the set-up screen) changes it to top and bottom (`ffv_split`).
  Measured on a 16:9 screen: side by side, each view is 8:9 and sees about 65 degrees across (the whole screen sees
  about 90); top and bottom, each is 32:9 and sees about 104 degrees across, but is only half as tall, so less of the
  road ahead fits in. Both are comfortable to race in. Side by side is the usual one because each player's half is
  on their own side of the sofa. The angle of view is adjusted for each shape (`viewFov`).
- **Player 1 has controller 1 and player 2 has controller 2.** Sharing a laptop's keyboard instead: player 1 has the
  arrow keys (Space to brake, B for DRS, C for the camera) and player 2 has W A S D (Shift for DRS, Q for the
  camera; at a pit stop Shift changes the wheel the ring is on, four presses for four wheels, and W A S D moves the
  ring by hand). Player 1 has keys 1 to 4. Either player can pause; it pauses both.
- **One picture, drawn twice.** There is one renderer and one scene. Each frame the cars are driven once (in the same
  small steps as always), then the scene is drawn twice, once from each camera into its own part of the screen (two
  "scissor" views). Drawing twice never moves anything twice. Each driver has a "seat" (`seats` in `race.js`): the
  car, camera, controls, dials and engine sound; `use(seat)` points the one-driver code at it.
- **Keeping it affordable** (the TV box's graphics chip is about as strong as a mid-range tablet's): a two-player
  race runs one Graphics level lower than the setting (High becomes Medium, Medium becomes Low) and a tenth less
  sharp; there are no live reflections on the paint and no pictures in the cockpit mirrors; the sun's shadows are
  worked out once for both views while the two of you are close together (and once each when far apart, as one shadow
  picture cannot cover two places); only the few cars nearest either camera are drawn in full; far-off scenery is
  kept if it is near either camera. There is no grid flyover.
  Measured at 1920 by 1080 on Medium with the processor slowed four times (first chicane at Monza, the whole field in
  view): one player 3.9 ms of work a frame; two players 5.9 ms (1.5 times); two players without the lower level about
  7.2 ms (1.85 times), which is why the level drops. The graphics chip's own time, on the test laptop: one player
  5.5 ms, two players 3.9 ms (less than one player, with no film effects and fewer pixels), two players without the
  lower level 7.7 ms.
- **The finish.** When the first of you takes the flag, that car is driven gently on and the other has 45 seconds to
  finish (`WAIT_FOR`); the seconds count down in their view. Then the results show the whole field with **P1** and
  **P2** tags, and the podium and the replay fill the whole screen. The replay follows whichever of you did better.
  **The chequered-flag shot** by the marshal is for whichever of you wins, in that player's half; if a rival wins,
  nobody gets it.
- **Pit stops, DRS and damage are each player's own:** three goes of DRS each; the pit stops the race asks for (one
  in a 5-lap race, two in a 10-lap one, with "Pit stops: On"), each player called in by their own banner, with their own
  wheel-changing panel in their own half, and their own worn tyres if they miss one; and the rivals steer round either
  of you standing in the box.
  You can slipstream each other. Straight nose to tail, the one behind is slowed to the speed of the one in front, who
  gets a small shove, so the one behind steers round (as behind a rival). Only as much as they are nose to tail:
  side by side they just rub, and the quicker car goes by (before the review, two cars alongside were held at one
  speed and neither could pass).
- **Jeopardy with two** (Medium and Hard): it follows whoever is **leading**. If one of you leads and the car in
  second is a rival, that rival chases as usual. If the other player is second, nobody chases: you are already
  racing each other.
- **Records and trophies: none in a two-player race.** No lap or race records, no ghost, no medals, no trophies and
  nothing added to your Driver Card. The records board, the ghost and the cabinet belong to one driver, and with two
  people on one screen the game cannot tell whose lap it was (player 2's best lap would otherwise become player 1's
  ghost). Two-player races are for fun, and the results say so.

## Racing a friend over Wi-Fi (`netlobby.js`, `netsignal.js`, `netlink.js`, `netrace.js`, `race.js`)

**Two, three or four devices in one race** (two since step 1; three and four since v57). A rematch button is still
to come.

### For a parent

- **What it is.** Two, three or four children race each other, each on their own tablet, phone, laptop or TV, all on
  your home Wi-Fi. The computer's drivers fill the rest of the grid, so it is still a race of eleven: nine of them
  with two children, eight with three, seven with four.
- **How they start.** On the main menu everyone chooses **Race a friend (Wi-Fi)**. One taps **Host a race** and is given a
  room code: an animal and a three-figure number, such as **TIGER 427**. The others tap **Join a race** and pick the same
  animal and number from buttons. The host chooses the circuit, the laps, the weather and how quick the computer's
  drivers are, and is asked about each friend in turn: **"A friend wants to join, driving for the … team. Let them
  in?"** Only **Yes** lets them in (the buttons wake up a moment after the question appears, so a press meant for
  something else can't answer it). Each friend then appears on the grid, on every device, and the host presses
  **Start the race** when everyone who is coming is in: it works with one friend, two or three. All start at the back.
- **A team each.** Everyone picks their own team. A team somebody else has is greyed out for a joiner. The host may
  pick any team: a friend who had it is moved along to the next free one. (Somebody who joins already wearing a team
  that is taken gets the next free one too.)
- **What it needs.** The internet for a few seconds, so the devices can find each other. After that they talk
  straight to each other across your Wi-Fi, and the rest of the race does not use the internet at all. Everything
  else in the game still works with no internet, exactly as before.
- **Child safety.**
  - **No chat, and nothing to type.** The code is chosen from buttons. Nothing a child writes can reach another
    device, because there is nowhere to write it.
  - **A driver is shown only by the team they picked in the game.** The one thing sent about a player is a small
    number: that team's place in the list. Each device shows it by its own name for that team, so names a family has
    typed on the My teams screen never leave their own device.
  - **Nothing is stored online.** There are no accounts, nothing to sign in to, and nothing saved anywhere but the
    device (and this feature saves nothing new there either).
  - **Nobody gets in without the host's Yes.** A device that puts in the code waits ("Asking the host to let you
    in…") until the host answers. No: it is told "The host said not this time" (and any more knocks from that same
    attempt are refused at once). No answer for a minute: it is told the host didn't answer. **One request is shown
    at a time**; if two or three friends put in the code together, the others wait their turn and come up one after
    another (more than three waiting are told the room is busy). Nothing about the direct link to a device starts
    until the host has said Yes to it.
  - **Room codes are random and short-lived.** An animal and three figures (21,600 codes). A room holds four: a
    fifth device, and anyone still waiting when the fourth is let in, is told **"That room is full"**. The room
    closes when the race starts or the host leaves the screen, and the code means nothing afterwards.
- **Who is in charge.** The host's device runs the race. **Only the host can pause**, and it pauses for everyone, with
  "Paused by the host" on the other screens. A joiner's Pause button brings up a box with **Leave the race** in it
  while the race carries on (the box says so).
- **If someone drops out.**
  - **In the room, before the race:** their card goes, their place is free again (for them or anyone with the code),
    and the others see the list change. If the host leaves, everyone is told "The host closed the room".
  - **A joiner, in the race:** if they leave, lose the Wi-Fi or shut the tablet, the computer takes over their car
    and the race carries on for everyone else, with "A friend has left the race" on the other screens ("Your friend
    has left the race" when there were only two). Their car stays in the results: with its time if the computer got it
    home before the race ended, or "not home" if not (a friend who has left is not waited for).
  - **The host, in the race:** every joiner sees "The host left the race" and goes back to the menu.
  - A joiner whose screen only switches off for a moment (up to a minute) is let back in: the computer keeps the car
    on the road meanwhile.
- **The finish.** When the first of you takes the flag, the others have 45 seconds to finish (counted from the first
  one home, however many of you there are). A friend who has left is not waited for.
- **Just for fun.** Like a two-player race on one screen, a Wi-Fi race gives no records, trophies, medals or
  championship points, and the results say so. Each device's results tell its own driver's story ("You win!" on one,
  "You finished 2nd" on another), with all of you named underneath and tagged **YOU** and **FRIEND** in the table,
  the tower and on the podium. On the little map the other people's cars are the blue dots.
- **When it doesn't connect**, the game says which of these it was, with a Back button: no internet just now; that
  room can't be found (a wrong code, or the room has gone); the room is full; this device and the host's found each
  other but couldn't link up directly (usually one is on mobile data, or a guest Wi-Fi that keeps devices apart); the
  host closed the room; one of the games needs updating.

### What goes where (the technical notes)

| File | What it does |
| --- | --- |
| `netlobby.js` | The screens: Host or Join, the room code, the host's choices, who is on the grid, every message when something goes wrong. Loaded with the page (it is small); the three files below only when the lobby is opened |
| `netsignal.js` | The **meeting point**: a tiny client for Supabase Realtime, written here so no library is needed. One WebSocket, one "broadcast" channel named after the room (`ffv-room-TIGER-427`), a heartbeat every 25 seconds |
| `netlink.js` | The **direct link**: one WebRTC connection with two data channels. `fast`: not ordered and never re-sent, for controls and car positions. `sure`: ordered and reliable, for the lobby, the start, pit stops, bumps, marks on the cars and the results |
| `netrace.js` | The **race**: what the devices say to each other while racing, the host's side and a joiner's side |
| `race.js` | A few hooks, all behind `net` (which is `null` in every other race): each friend's seat, the puppets, the main loop's two branches, and `netApi`, the short list of things `netrace.js` may see and do |

**The meeting point.** It is the owner's existing Supabase project (the one behind the football predictions site),
used for one thing only: **Realtime broadcast**. No tables, no functions, no REST calls, no sign-in, no storage; nothing
in that project's database is read or written, and no other project is touched. The game carries that project's
*publishable* key, which is public by design (its own website gives it to every visitor). What passes through the
channel: "is a host here?", "hello" from a joiner (with the one number of the team they picked, so the host can be
asked about them), "wait" while the host decides, then "welcome", "no", "busy", "full", "no answer" or "wrong
version" back ("cancel" or "gone" if either stops waiting), and, only after Yes, the WebRTC connection details (an
offer, an answer and the addresses to try), each marked with the one device it is for. Nothing else, ever: no names,
no settings, no game data. A joiner leaves the channel the moment its direct link to the host is up; the host stays in
it until the race starts, to let the next friend in, and so that a fifth device trying the code is told "That room is
full" (once the race has started it is told the room can't be found). If the meeting point drops out while friends
are already in the room, they stay, and the host's game opens the same room again (three tries, three seconds apart)
so that the others can still get in. Both leave on cancel, on error and on leaving the screen. Anyone who
knows the project's public key can send into a channel, so every message is checked before it is read: only small
objects and only the events above; a stray second offer or answer is ignored instead of spoiling the link. A host
picking a code first asks the channel whether a host is already there, and picks another if one answers. Codes: 24
animals by 900 numbers (100 to 999): 21,600 rooms.

**A star, with the host in the middle (v57).** Every joiner has one direct link, to the host, and none to the other
joiners. Three friends are three links from the host's device. Everything a joiner needs to know about the other
joiners comes from the host, in the very packets and messages that already told it about the host's car and the
rivals (see below): no new kind of fast packet was needed, and what a device sends does not grow with the number of
people in the race.

**The direct link.** WebRTC with one public STUN address (`stun:stun.l.google.com:19302`), which only helps a device
learn its own address. There is **no relay (TURN) server**, so two devices that cannot reach each other directly
(different networks behind strict routers, a guest Wi-Fi with "client isolation") get the "couldn't connect" message
after 15 seconds instead of a race.

**The host runs the race** (`netrace.js`, the host's side). Each friend's car is one more driver's seat on the host's
device with no part of the screen (`seat.remote`; the second, third and fourth seats): the same machinery as a
split-screen second player, driven by `drivePlayer` like any driver's car, so DRS, pit stops, the slipstream, barriers
and bumps all work on it as they do for anyone. The host shows one full-screen view of its own driver. What follows
is said of one joiner and "the friend's car"; with two or three joiners it is the same for each of them, each with its
own queue of controls, its own count of frames and its own packets.

- **Three and four players (v57): who is told what.**
  - **Where the cars are.** The host sends each joiner the same 215-byte packet as before, about 30 times a second:
    all eleven cars. The cars are listed with the host's own first, then each friend's in the order they were let
    in, then the rivals; a joiner's device lists its own car first and the others after it in that same order. The 28
    bytes at the front are that joiner's own (the last of its frames the host has driven, and what only the host
    decides about its car), so the block is filled in once and its front written again for each link. On a joiner's
    device every car but its own is a "puppet", another person's or the computer's alike, glided in the same way.
  - **A friend's car, as the other friends are told of it.** The host drives a friend's car through that friend's own
    frames, whole ones, so at any moment the car is up to one frame ahead of the host's clock or a touch behind it, and
    that changes from frame to frame. Sampled 30 times a second it would seem to hop, by up to a metre at speed (seen
    in testing: the car moved 1.2 m in one frame and 0.4 m in the next on a third device). So the other joiners
    are told where the car is at the host's own moment (moved along its heading by its speed for that fraction of a
    frame); the car's own driver is told where it really is, to set against their own driving. The host's own screen
    DRAWS each friend's car at that same moment too (only the picture: the car itself is where the driving put it), so
    it does not shimmer there either. Without this, measured on a host whose frames came at uneven times, a friend's
    car hopped (no step one frame, a double step the next) in 5 to 37 frames in 100; with it, in about 1 in 100, the
    same as the other cars.
  - **Pit stops, DRS, laps, the flag.** Each joiner's taps on its wheels go to the host, which changes the same wheel
    on its copy of that car. The other joiners see that car standing in the box because the packet says so (one bit),
    and its marks cleaned because the host's "as good as new" mark goes to everyone.
  - **Marks on the cars and the results** go to every joiner. **A bump to hear and feel** goes only to the driver
    whose car was in it. **Pause** goes to everyone.
  - **Someone leaving.** The host notices each joiner separately (their link closing, their goodbye, or three seconds
    of silence). It gives that car to the computer, tells the others (`{ t: 'left', k }`, which only brings up the
    words "A friend has left the race"), and carries on. Only when the last friend has gone before the lights is the
    race called off ("Your friends left"). A friend who leaves while the circuits are still being built: the others
    are told as the lights begin. A joiner only ever watches the host: if the host goes, the race ends there.
  - **Getting ready.** The lights begin when every device still in the race has built the circuit. If one has not
    after 45 seconds and another has, the race begins without the slow one, which is told "This game took too long".
  - **The grid.** The host shuffles the rivals and shares the last boxes out among the drivers by the luck of the
    draw (the last two for two drivers, as before; the last three or four for more), and sends everyone the same list.
  - **The flag.** The 45 seconds are counted from the first driver home. (With two that is what it always was; with
    more, the second one home no longer starts the count again.)
  - **`PROTO` is now 4.** The lobby's and the start's messages changed shape (a list of two to four teams, a grid box
    for each, and which driver each device is), so a v56 game and a v57 game are kept apart in the lobby ("One game
    needs updating"), whichever of them is hosting.

- **The joiner sends its controls** about 60 times a second: steering, GO and BRAKE (one byte each), a count of DRS
  presses, whether driving help is on, a packet number, and **how long that frame lasted** (in quarter milliseconds).
  Each packet repeats the two frames before it, so a lost packet costs nothing. 22 bytes.
- **The host drives the friend's car through those very frames**: the same controls, the same frame lengths, the same
  small steps of the same code. So the two devices work out the same car, to the last digit, until something only
  the host knows about happens to it. If a frame is late the car carries on with what it was doing and the time is
  taken off when the frame arrives (`debt`), so the two never drift apart; with nothing for a quarter of a second the
  computer drives the car (the game's own test driver, at the rivals' pace) until the controls come back.
- **The host sends where every car is** about 30 times a second: for each of the eleven, its place (two 32-bit
  numbers), heading, speed, steering, brake light, DRS, lap and place on the lap: 17 bytes a car, 215 bytes in all,
  with the race clocks, the lights' phase and the number of the last frame of the friend's that it has driven.
- **The joiner's own car is not waited for.** It is driven on the joiner's device at once, by the same code, from the
  very numbers that were sent. When the host's answer for a frame comes back, it is set against where this device had
  the car after that same frame. They nearly always agree. A difference is eased away over about a tenth of a second
  (`EASE`); a big one (6 m, or after the computer has had the car) is put right at once.
- **The other cars are drawn a tenth of a second behind the newest news** (`BEHIND`), gliding between the two packets
  either side of that moment, and then moved on along each car's own heading, by its own speed, to where it will be
  when this driver's controls reach the host. So they glide instead of jumping, and the gap to the car in front is
  the true one. A packet that was overtaken on the way still fills its gap.
- **Bumps.** The host decides them all. The joiner's device also works out its own car's bumps for itself, with the
  same code, so the car stops against the back of another one at once instead of driving into it and being pulled
  out again; the host's answer is nearly always the same. Marks and lost parts (looks only) are made by the host and
  sent, so both screens show the same damage. **A Wi-Fi race always uses Shunt bumps**, whatever Settings says.
- **The start.** Each device builds the circuit, then says it is ready; the lights begin when both are. The joiner's
  clock is kept to the host's from the packets (the quickest packet of the last second and a half tells the time
  most truly), so both see each light, and GO, together.
- **The finish.** The host's device times every car and works out the results exactly as in any race, and sends them:
  every results screen shows the same order and the same times. As with two players on one screen, the first of you
  home waits up to 45 seconds for the others; a friend who has left is not waited for.
- **Pit stops.** "Pit stops: On / Off" is the **host's** choice, on the host's screen beside the laps (3, 5 or 10);
  it goes to the joiner with the laps in the lobby's messages (`p`: true or false, and nothing else is accepted), and
  the joiner's waiting screen says "pit stops" or "no pit stops". Each driver is called in by the banner on their own
  device. The joiner changes its wheels on its own screen; each tap is sent, and the host changes the same wheel on
  its copy of the car. The host's count of DRS, the pit stop and the lap are the ones that stand.
- **Worn tyres over the link.** A car's worn tyres are worked out from three things both devices already have: its
  lap, its place on the lap and how many of its pit stops it has made (`pitDone`). So the joiner's device slows its own
  car at once, by the same rule as the host, and nothing new is sent sixty times a second. The host's count of the
  stops is the one that stands: it rides in two spare bits of a byte the packet already had (the one with the DRS
  count), read as a number from 0 to 3, and after two thirds of a second of disagreement the joiner takes the host's.
  The results carry one more small number for each car (`m`: 1 if it finished with a stop never made; anything else
  counts as 0). The packets are the same size as before (215 bytes). Both devices must have this version: `PROTO`
  is now 2, and an older game is told "One game needs updating".
- **One tap a wheel (v37): `PROTO` is now 3.** The joiner changes its wheels on its own screen and tells the host
  which wheel (`{ t: 'pit', i }`); the host changes the same wheel on its copy of that car. The message is the same,
  but it now means a whole wheel where it used to mean one of two taps, so a v36 game and a v37 game would disagree
  about when a stop is finished: they are kept apart in the lobby ("One game needs updating"). The old "drive on"
  message (`pitgo`) is no longer sent, and one that arrives is ignored. A friend who is away or has left still has
  their wheels changed by the host's computer after four seconds; and the 15-second rule above covers a friend who
  is there but not tapping.
- **A friend who is away or has left** has their car driven by the computer, as before; it now makes their pit stops
  too, and changes the wheels after four seconds (nobody else could).
- **Not in a Wi-Fi race:** the grid flyover and the winner's trackside shot (each takes the car or the clock out of a
  driver's hands for a moment), qualifying, and "Race again" (the results have **Finish**; hosting again takes a few
  taps: a rematch button is step 2).
- **Dropping out** is noticed three ways: the data channel closing (at once, when a page is closed), a goodbye
  message, and three seconds with no packets (the watch is off while the host has paused, and for a minute after a
  joiner's screen has switched off).

**Measured with three and four players (v57).** Two, three and four headless browsers on one laptop, joined through the
real meeting point, each racing 5 laps of Austria with a pit stop apiece (the laptop was busy with other work at the
time, so the frame times are a guide only):

| | 2 players | 3 players | 4 players |
|---|---|---|---|
| Host sends, to each joiner | 6.4 kB/s (215 bytes, 30 a second) | the same | the same |
| Host sends, in all | 6.4 kB/s | 12.9 kB/s | 19.3 kB/s |
| Each joiner sends | 1.3 kB/s (22 bytes, 60 a second) | the same | the same |
| Host's work per frame: middle / 95 in 100 / 99 in 100 | 1.4 / 1.8 / 1.9 ms | 1.5 / 2.2 / 3.1 ms | 1.4 / 1.9 / 2.1 ms |
| A joiner's own car against the host's copy (middle) | 1.2 cm | 1.6 to 1.7 cm | 1.6 to 1.9 cm |
| Hard corrections in the race | 0 | 0 | 0 |

So a fourth player costs the host two more small packets 30 times a second and one more car to drive, which did not
show in its frame time; nothing needed sending less often. With 5 packets in 100 lost and up to 50 ms of random
delay on every link (4 players, 3 laps): the race finished, the same results on all four, no hard corrections, own
car within 11 cm (middle). Every race gave the same order and times on every device, and the consoles stayed clean.

**Still to try on real devices:** three and four real devices on home Wi-Fi (only two have been raced for real); an
older tablet as the host of three friends; devices with different screen speeds (60 and 120 pictures a second) in one
race; a friend walking out of Wi-Fi range mid-race. One thing to look at: on the HOST's screen, whether the friends'
cars look as smooth as the computer's cars at full speed (they are drawn at a steadied position since v57).

**Measured** on one laptop with two muted headless Chromes, at 1280 by 720, Monza, Easy, both cars on the test driver
unless it says otherwise. So the link itself is as good as a link gets: **two real devices on real Wi-Fi are still to
be tried** (see below).

| What | Measured |
| --- | --- |
| A whole 2-lap race, host and joiner | Both finished; the two results screens showed the same order and the same times for all eleven cars |
| Where the cars are (host to joiner) | 30.0 packets a second, 215 bytes each (6.5 kB a second) |
| Controls (joiner to host) | 60.0 packets a second, 22 bytes each (1.3 kB a second) |
| The start | GO came 0.03 s apart on the two screens (which includes the test's own delay in asking) |
| Pressing GO or steering, to your own car answering on the joiner's screen | The same frame or the next: 6 to 16 ms. It is driven on the device itself, so the link's delay does not come into it |
| ... and to the host's copy of that car answering | 9 to 49 ms (the link, and the one frame the host keeps in hand) |
| How far the joiner's own car is from the host's copy of it, running on its own | Middle value 1.7 cm, 19 in 20 under 2.5 cm, worst 15 cm (the last 30 seconds of the race) |
| ... and in the pack at the start, with cars bumping | Middle value 14 cm, 19 in 20 under 66 cm, worst 1.7 m; never far enough to be put right in one go |
| Driving by hand through the whole field (GO held, tenth to first) | Middle value 11 cm or less, worst 44 cm, nothing put right in one go. Before the joiner worked out its own bumps: 55 cm all the time while touching a car, and two jumps |
| The other cars on the joiner's screen: change of drawn speed from one frame to the next | Middle value 0.12 m/s (2 mm a frame), 19 in 20 under 0.94 m/s (1.6 cm), 99 in 100 under 2.7 m/s (4 cm) |
| The same with 1 packet in 20 thrown away and up to 50 ms of random delay on each | Middle value 0.14 m/s, 19 in 20 under 1.9 m/s (3 cm), 99 in 100 under 3.6 m/s (6 cm); own car 5 cm, 19 in 20 under 38 cm. Gaps between packets up to 110 ms. Nothing jumped, nobody was dropped |
| A frame's work with the processor slowed four times (Medium graphics) | Hosting 5.4 ms, joining 5.3 ms, against 4.8 ms for a race on your own with a second race running beside it as here (3.9 ms with the laptop to itself). About an eighth more |
| The joiner's page closed mid-race | The host noticed at once (the data channel closes) and carried on, the computer driving the friend's car |
| The host's page closed mid-race | The joiner was back at "The host left the race" within a second |
| Silence instead (every packet thrown away) | Each side gave the other up after 3.0 s; the computer had the friend's car after a quarter of a second |
| The joiner's game stopped for 5 s with its screen "off", then back | Not dropped; the computer drove meanwhile; one correction in one go on coming back, then as before |
| Pit stop by the joiner (wheels changed on its own screen) | Both copies of the car stopped in the box, each tap arrived, DRS back to 3 on both |
| Stage 14: the host chooses Pit stops On, then Off | The joiner's waiting screen said "pit stops", then "no pit stops"; its race had the box and the banner, then neither |
| Stage 14: a joiner who never makes its stop (the host's driver does) | The joiner's own banner called it in, then "You missed your pit stop!"; its tyres wore on both devices together (1.85 laps' wear on each when looked at near the flag); both results screens had the same order and times, with the joiner marked Missed pit stop |
| Stage 14: a friend who leaves before their stop | The computer drove their car into the box on the lap it was due and changed the wheels after four seconds |
| Wrong code | "We couldn't find that room" after 6 s |
| No internet (the browser says so) / the meeting point can't be reached | "No internet just now" at once / after 0.2 s |
| The two can't reach each other directly | "The two devices couldn't connect" after 15 s; the host's room stays open |
| A race on your own, two players on a split screen, a time trial, qualifying | As before (the same test as always: to the flag, the results, Race again, medals and trophies still given on your own) |

**Still to be tried on real devices:** two tablets or phones on the same Wi-Fi (how long connecting takes, how the
cars glide with real Wi-Fi's hiccups); an iPhone or iPad in Safari and installed on the home screen (WebRTC data
channels, and what happens when the screen locks); the TV box, hosting and joining, with its controllers; a router
with "client isolation" or a guest network (it should give the "couldn't connect" message); and a slow tablet joined
to a fast one.

**Testing hooks** (all off unless set by a test): `window.__netLoss` (the share of fast packets thrown away) and
`window.__netJitter` (milliseconds of random delay on each) in `netlink.js`; `__netNoIce` (two devices that cannot
reach each other) and `__netNoStun`; `__netSignalUrl` (another address for the meeting point, to pretend it cannot be
reached); `window.__net.stats` (packets, sizes, corrections, the clock) while a Wi-Fi race is on, and on the host
`window.__net.links()` (each friend's link: packets and bytes each way, whether they have gone);
`FFVNetLobby.debug()` (the lobby: who is in, how many are asking).

## What is saved on the device

Everything starts with `ffv_`. Every one is read carefully: anything missing or damaged is simply left out.

| Key | What it holds |
| --- | --- |
| `ffv_champ`, `ffv_champSetup`, `ffv_champBest` | The season, the choices for a new one, your best finish at each level |
| `ffv_champX`, `ffv_champXBest` | The Extreme championship's season, and your best finish in it at each level (new in Stage 8) |
| `ffv_records` | The records board (new in Stage 6) |
| `ffv_trophies` | The trophies you have won (new in Stage 6) |
| `ffv_raceBest_<circuit>`, `ffv_ghost_<circuit>` | Your best lap there, and its ghost |
| `ffv_medals`, `ffv_stats`, `ffv_cardWins`, `ffv_cardsSetup` | Medals for each circuit and level, what you have done (for your Driver Card), card games |
| `ffv_names`, and the databases `ffv_teams` and `ffv_cards` | My teams: names and colours, logos, and the cards' pictures |
| `ffv_laps`, `ffv_difficulty`, `ffv_quali`, `ffv_team`, `ffv_units`, `ffv_raceCam`, `ffv_raceHelp`, `ffv_raceSound`, `ffv_raceEngine`, `ffv_volume`, `ffv_raceQuality`, `ffv_autoLevel` | Your choices on the menus and the racing screen |
| `ffv_team2`, `ffv_raceCam2`, `ffv_split`, `ffv_rumble`, `ffv_tv` | Player 2's team and camera, how the screen splits, the controller's shake, the TV layout (new in Stage 11) |
| `ffv_steer` | Touch steering: `stick` or `buttons` (new in Stage 12) |
| `ffv_bumps` | Bumps between cars: `shunt` (the usual) or `classic` (new in Stage 13) |
| `ffv_pits` | Pit stops everyone must make, in races of 5 laps or more: `true` (the usual) or `false` (new in Stage 14) |
| `ffv_camShake` | Camera shake: `true` (the usual) or `false`, which keeps the picture steady (new in Stage 17) |

Racing a friend over Wi-Fi saves nothing new, on the device or anywhere else (it uses your saved team, laps and rivals, like any race).

## Sound

Every sound in the game is made in code with the Web Audio API, from tones and noise, except the four engine
recordings in `sounds/` that the race has always had (see Credits). Stage 13 added no recordings and nothing to
download: the whole upgrade is code. There are no voices, no theme tunes and nothing taken from any broadcast.

**The path every sound takes.** A sound goes to `window.audioOut()` (never straight to the speakers): the volume knob
(`ffv_volume`: 1, 2 or 3) and the mute (`ffv_raceSound`). After the knob comes a **limiter** (`limiter` in `sound.js`:
a fast compressor, threshold -6 dB, ratio 14, with the browser's own make-up gain taken off again), so however many
sounds pile up nothing is ever harsh or clipped: ordinary sounds are as loud as they always were, and the very loudest
come out about 5 dB under full scale. The
racing sounds first share one gentler compressor of their own (`raceBus` in `soundfx.js`), so a pack of cars never
drowns your own engine.

**What one driver hears (`RaceSound` in `soundfx.js`).** `race.js` tells it about thirty times a second what the car
is doing (`updateEngine`), and it turns that into sound:

| Sound | How it is made | What drives it |
|---|---|---|
| Engine | One oscillator playing a wave built from 18 harmonics (a `PeriodicWave`), through a filter that opens as GO is pressed, layered with the two recordings once they have loaded | Revs follow the car's speed through the six gears the dials show |
| Gear changes | Up: the engine is cut for 85 ms, then a pop. Down: a 130 ms blip of revs and a bark. Lifting off at high revs: pops and crackles, and the turbo letting go | The gear changing; GO let go |
| Turbo and electric motor | A sine that spools up slowly with GO held; a triangle wave that follows the car's speed and is loudest on the brakes (harvesting) | Revs, speed, the brake pedal |
| Tyres | Narrow-band noise: a squeal that grows with how far past their grip the tyres are, and a chirp at the first bite of hard braking at speed | `latK` and `brakeK` on the car (set for the sounds only) |
| Kerbs, grass, gravel | A buzz at the rate the wheels cross the kerb's ridges, and (Stage 17) a soft low thump the moment a wheel climbs one; a rumble on grass; a brighter one with crunching stones on gravel | The suspension's bumps; the surface under the car |
| Wind, air intake | Low-passed noise that rises with speed; band-passed noise that follows the revs (loud in the cockpit) | Speed; revs and GO |
| Rivals | The nearest three (two each with two players), each from its own side, quieter and duller with distance, with a Doppler shift, and a whoosh as one goes by or is passed. A car keeps its own voice while it is near | Where the other cars are |
| Crowd | A wobbling murmur within about a hundred metres of a grandstand (`crowdNear` in `race.js`, from the circuit's own list of stands) | Where you are on the lap |
| The view | In the cockpit: the engine and intake up, everything outside through a 1.5 kHz low-pass. A tunnel or a street circuit adds an echo | The camera |

**The short sounds (`playSound(name, how)` in `sound.js`).** The start: `light` as each of the five red lights comes
on (0.7 s apart, all on by 3.5 s) and `lightsout` at 4 s. The team radio: `radio` (a click, a crackle, two notes
through a small speaker, never a voice) just before a message from the team: the pit call ("Box, box!"), the lap
board, "Final lap!", DRS all used up. The pit stop: `jackup`, `gun` (the wheel gun's rattle, at each tap), `jackdown`,
`pitgo`. Bumps: `thud` and `scrape`, with `how = { vol, pan }` for how hard and from which side. The flag: `chequer`,
then the crowd's cheer as before.

**Two players** share one mix: an engine each (a little quieter), two rivals' voices each, and, side by side, each
driver's sounds lean towards that driver's half of the screen.

**Keeping it light and tidy.**
- One loop of noise feeds wind, ground, tyres, intake and crowd; one oscillator makes the engine's whole tone.
- The sounds are told the news thirty times a second, not every frame, and each setting is replaced, never queued.
- `RaceSound.stop()` (the end of a race, a pause, the Sound button) fades out and then stops every source and
  unplugs every part, so nothing is left behind from race to race. Short sounds unplug themselves when they end.
- When the app is hidden the whole sound system is put to sleep; cheers and the fanfare are cut off on leaving a screen.
- Sounds are only made while the sound system is running (after the first tap, key or button: on the TV app,
  `window.__nativeTap`).
- The racing screen's own listeners on the window (keys, losing focus, the app being hidden) are added as a race
  starts and all taken away together on leaving it (`listen` and `unlisten` in `race.js`, one AbortController).

**Hearing them without the game.** `FFVSound.render(seconds, build)` plays the very same code into a recording
(an `OfflineAudioContext`) instead of the speakers. The previews in `Stage 13/sounds/` were made that way.

## Bumps between cars: Shunt and Classic (`race.js`)

Settings has **Bumps: Shunt / Classic** (kept as `ffv_bumps`; Shunt unless you choose otherwise). In the code,
`FFV.SHUNT_BUILT = false` (in `app.js`, read by `race.js` as `SHUNT_BUILT`) puts every race on Classic whatever
Settings says, and takes the Bumps line out of Settings.

**Shunt** (`shuntBumps`). Cars push each other about:

- Each car is a box (two cars' middles can come within 4.7 m nose to tail, 1.95 m side by side). When two touch, the
  speed they are closing at is shared between them along the line of the bump: equal weights, with a little bounce
  (0.3).
- **Hit from behind**, you lurch forward, and the car that hit you loses that speed. **Run into the back** of a car
  and you are slowed to about its speed while it is shoved on. **From the side** you are pushed across the road, and
  the nose twitches and straightens itself (under 1 degree on Easy, about 4 on Hard): never a spin.
- Stopping a car that is driving into a bump is never capped (that is what keeps cars out of each other). The speed a
  bump can *give* a car is: at most 9 m/s (20 mph) forwards and 3.4 m/s sideways, and the allowance takes about a
  second and a half to come back. So it is a shove, never a launch, and leaning on a car does not bulldoze it along.
- Any overlap is taken out at once (twice a step, for three cars in a heap): the car that drove into the other is the
  one put back; half each if neither did. Driving into the side of a car also scrubs a little off your own speed.
  Cars stay on the ground; a pushed rival is kept inside the walls, and your own car meets the barrier as it always has.
- A car standing at its pit stop is not moved. On a street circuit (`tightWalls`) a rival passes through a rival
  slowing for its bay, standing in it or pulling out, as with Classic (your own car never does).
- **Two rivals** (since v55): a rival runs on its own line round the lap, and where its nose points is only how it is
  drawn. So for a bump between two rivals the closing speed is worked out along and across the road the pair is
  following (from each one's speed along the lap and its sideways speed), not from where the noses point, and the bump
  changes those two speeds and nothing else. Going by the noses went wrong round a very tight hairpin, where two cars
  nose to tail point very different ways: a light touch counted as a crash into the side of a car, both stopped dead
  and were thrown to the inside wall, and they sat wedged for about four seconds. A bump with your own car is worked
  out exactly as before.
- **Held** (since v55): a rival can only move across the road as fast as it is going along it, so one stopped against
  a car could not steer round it. A rival that has been nearly still against a car for half a second edges away from
  it sideways, at walking pace, as far as the road allows, until it is clear. It never happens to a moving car. The
  same goes for a rival waiting nearly still behind your car stopped on a street circuit (`waitYouT`): after half a
  second it edges to the side it would go round you on.
- **Through your stopped car** (since v55): a rival held still against your car for 2.5 seconds (`held`), while your
  car has stood nearly still on the road for 3 (`parked`), passes through your car until it is going again (`thru`),
  so a car stopped across a hairpin cannot pin a rival against the wall for good. Never in a Wi-Fi race.
- **Past your parked car, touching it or not** (since v58, `PARKED`). The v55 rule needed a rival to be pressed
  against your car. On a street circuit most of a queue never touched it: one rival waited 8 m behind you and wanted
  to edge to the side where another rival sat, leaving it room, while that one waited its turn behind the first. Each
  waited for the other, for good (Monaco: 6 to 9 of 10 rivals still there after five minutes). Now, never in a Wi-Fi
  race and only while your car has stood nearly still (under 1.5 m/s, not at its pit stop):
  - a rival that sees there is no room either side of your car (your car's width as it stands, so a car sideways
    across the road counts as wider: `clearOf`) drives through it without stopping first;
  - a rival that has waited nearly still for 3 seconds behind you drives through you too. Once one has, the ones
    behind need only wait 0.6 s;
  - a rival waiting 3 seconds in the queue behind (`free`) stops waiting its turn, stops leaving room, and passes
    through the other rivals until it is back up to speed;
  - where there is room on one side only, a rival goes to that side;
  - two rivals pushed together at a wall and getting nowhere pass through each other (`SHUNT.stuck`, by how far they
    have got and not only by speed).
  All of it switches off 20 seconds after your car last stood still (`jamNow`), so a race where nobody parks is the
  same as before to the last digit. Measured over 198 parking places on the three tightest circuits: before, 10 never
  cleared and the worst that did took 147 s; after, all clear, the worst 19 s with 11 cars and 40 s with 22 (a clear
  run past for the whole field is about 7 s and 13 s).
- A rival held nearly still against other cars for 2.5 seconds (`SHUNT.stuck`) passes through the other rivals until
  it is going again, so a knot of cars at a square corner can never hold each other still for good. (A last resort:
  since v55 the tests only find it used in a pile of cars behind a car that has stopped across the road.)
- The rivals look where they are going (`driveRival`): on every circuit they go round a slower car ahead (between a street circuit's walls they queue instead, and
  only look out from further off for a car 15 m/s or more slower) (or lift
  until they can, but never for more than a few seconds: a car parked on the road cannot hold the field up), leave a
  car alongside its room, and drift back to their line after a push.
- The numbers are all in one place (`SHUNT` in `race.js`): the box, the bounce, the two caps, how soon they come
  back, the scrub, and the twitch of the nose for each level of rivals.
- A bump you are in shakes the camera a little (not with "Camera shake: Off"), shakes the controller (not on the TV app, which has no shake) and
  makes a thud, with a scrape for a side bump, from the side it came from.
- A harder bump throws a few bits of carbon and paint and a puff of smoke, and a harder one still can bend a wheel
  (Stage 17: see "The cars feel physical"). Looks only.
- **Grip, steering and braking are never touched.** Only speed and place change, and only at the moment of a bump.

**Classic** (`classicBumps`) is the game exactly as it was before Stage 13, not a line changed: cars are round
(2.6 m), you are pushed out of a rival's way and lose a little speed, and on open circuits the rivals pass through
each other.

## The cars feel physical: dip, kerbs, bits, smoke and a bent wheel (Stage 17)

**Everything in this section changes only what you see and hear.** Grip, top speed, braking, steering, lap times, the
rivals, the bumps themselves, pit stops, DRS, weather, worn tyres and Wi-Fi racing are as they were. How that was
checked is at the end.

**The body on its springs** (`suspension.js`). The cars already leant in corners and bobbed over kerbs; the racing
car hardly dipped at all (a third of a degree, lost in the picture). It now has numbers of its own (`RACER`):

- **Braking:** the nose dips and, more than that, the tail comes up: about one degree at full braking (the nose down
  3 cm, the rear wing up 6 cm). **Pulling away:** the tail squats, about half as much. Both follow how hard the car is
  really slowing or speeding up, through the same damped spring as before, so they come and go smoothly.
- **Corners:** the lean is as it was (under two degrees).
- The car's floor is only three to four centimetres off the road, so its two lowest corners are held clear of the
  road whatever the dip and the lean add up to (`STOPS`), as a real car's bump stops and plank would hold them.
- The wheels never move from the road: only the body, the driver's-seat camera that rides on it, and the wishbones
  between them.

**Kerbs** (`suspension.js`, `race.js`, `soundfx.js`). The wheels already rode the kerb's ridges and the tyres buzzed.
Now, the moment a wheel climbs a kerb the body gets a short kick up and away from it, which the springs settle, and
there is a soft low thump. While a wheel is on a kerb at speed the car "rattles" (`susp.rattle`, 0 to 1) and that
driver's own camera shakes by it: two centimetres at most from the chase cameras, less from the driver's seat (which
already rides on the body). Two players: each view shakes only for its own car.

**Camera shake: On / Off** (Settings, kept as `ffv_camShake`; On unless you choose otherwise). Off stills every shake
of the picture: kerbs, bumps, barriers and the buzz at top speed. In the bonnet and cockpit views it also fixes the
camera to the car itself rather than its springs, so kerbs, bumps and braking never tip the view. Nothing else changes.

**Bits and smoke** (`physfx.js`, thrown by `damage.js` and `race.js`).

- A bump hard enough (`BITS_FROM`: about 8 mph of closing speed between cars, or a barrier at 40 mph) throws a handful
  of thin chips: half carbon, the rest the car's own paint and a few of the other car's. They fly on with the cars,
  tumble, bounce, slide to a stop and shrink away in about three seconds, with a puff or two of grey smoke where the
  cars met. (The bigger parts a car can lose, an end plate or a mirror, are as before.)
- **A locked wheel:** when a car brakes very hard from speed, now and then one front tyre (the inside one, if the car
  is turning) smokes for a third of a second (`lockSmoke` in `race.js`). It is worked out from how the car is seen to
  slow, so it is the same for you, the rivals, a friend's car and a replay. Not in rain or snow, not on grass.
- Each kind is ONE thing to draw however many there are (an instanced shape; the smoke's squares are turned to face
  each camera just before it draws, so two players each see it properly), and nothing is drawn while none is in the
  air. The pools are fixed (40 bits, 48 puffs) and made once: nothing is created while racing.
- **Low graphics has none of it; Medium throws fewer bits than High.** A two-player race runs one level lower, as ever.
- They are thrown from a bump's own record (`damage.js`), so a replay throws the same bits at the same moment, and in
  a Wi-Fi race each device throws its own from the marks the host already sends: **no new messages, `PROTO` is still 2.**

**A bent wheel** (`damage.js`, `suspension.js`). A hard knock (`WOBBLE_FROM`: about 16 mph of closing speed, or a
barrier at 80 mph) that lands within reach of a wheel bends it: its rim leans a few degrees off true and the lean goes
round with the wheel, so it wobbles (shown turning no faster than the eye can follow). It stays bent until the pit
crew change the wheels (`freshen` calls `dmg.reset`, which straightens them), and comes back at the right moment in a
replay. Only the part that spins is leant: the wheel's place on the road, and the grip, are never touched. A bent
wheel does not slow the car.

**Its own dice.** The new effects never roll `Math.random`, which the rivals and the bumps use: they have a small
random-number maker of their own (`fxRandom` in `physfx.js`), seeded from each bump's record. So a seeded test race
gives exactly the same result with or without them.

**How "it drives the same" was checked** (the scripts are in `tools/test/stage17`, which is not in git):

- `ab.mjs`: seven whole races run without drawing (`simForTest`), with seeded dice, on the game before and after:
  Monza twice, Spa in rain, Monaco, Singapore, Silverstone on Classic bumps, Suzuka in snow without pit stops. Every
  car's every lap time, the finishing order, every pit stop and where every car ended are the same to the last digit.
  The one number that differs is how many marks were recorded: a car that has already had its share of scuffs now
  still records a hard bump, so that it can throw bits and bend a wheel (a record is a list of looks, nothing else).
- `drawn.mjs`: six DRAWN races stepped a sixtieth of a second at a time with the page's clock replaced, so the game
  before and after are given exactly the same frames (everything runs: suspension, effects, cameras, the picture):
  Monza, Spa in rain on High, Monaco, Singapore on Classic bumps, two players on a split screen, and Silverstone in
  snow on Low. Every car's lap times, place, speed and heading, the bumps, the barrier touches and the dice match
  exactly, digit for digit (as the old game matches itself run twice); again only the count of marks differs.
  (three.js names each new object with random letters; in this test those rolls come from dice of their own, so that
  making two more objects does not shift the race's.)
- `checks.mjs`: Low graphics throws nothing; a pit stop straightens a bent wheel (your own and a rival's); a replay
  throws the same bits and bends the same wheel; a night race; two players; Settings keeps "Camera shake".
  `wifi.mjs`: a Wi-Fi race between two tabs: the bits fly and the same wheels bend on both, the marks and the results
  agree. `sw.mjs`: the new file is saved for playing offline, and a race starts and throws bits with the network off.

**What it costs** (`drawn.mjs` with `PERF=1`: the first 60 seconds of a race, the pack away from the grid, bumps,
kerbs and locked wheels, 11 cars; the game before and after are given exactly the same 3,600 frames, with the
processor slowed four times; three runs each, turn and turn about, started only when nothing else on the Mac was
using more than 45% of a core):

| Circuit, graphics | | Work each frame, ms (the three runs) | 95th | 99th | Things drawn each frame, average | Most in any frame |
| --- | --- | --- | --- | --- | --- | --- |
| Monza, Medium | before | 2.71 (2.71, 2.72, 2.68) | 5.2 | 6.8 | 143.3 | 255 |
| Monza, Medium | after | 2.74 (2.73, 2.80, 2.74) | 5.2 | 7.0 | 144.0 | 255 |
| Spa, Medium | before | 3.04 (3.06, 3.04, 3.00) | 5.6 | 7.1 | 168.5 | 266 |
| Spa, Medium | after | 3.14 (3.14, 3.16, 3.11) | 5.8 | 7.3 | 169.4 | 266 |
| Monza, High | before | 4.81 (4.83, 4.81, 4.74) | 8.8 | 10.9 | 271.2 | 545 |
| Monza, High | after | 4.92 (4.90, 5.01, 4.92) | 8.9 | 10.8 | 271.8 | 545 |
| Spa, High | before | 5.09 (5.05, 5.09, 6.37) | 8.3 | 9.8 | 291.5 | 603 |
| Spa, High | after | 5.13 (5.10, 5.13, 6.08) | 8.3 | 9.8 | 292.4 | 605 |

- **Work:** 0.03 to 0.11 ms more a frame (the middle of the twelve before-and-after pairs is 0.07 ms, about 2%).
  (This is the game's own work for a frame with the processor slowed four times, not the time between frames.)
- **Things drawn:** frame by frame, a little under half the frames draw exactly what they drew before and nearly all
  the rest one or two more (the bits, the smoke, or both): on average less than one more a frame. The two pools never
  add more than two. In 32 of the 14,400 frames the count differs by something else (from 2 fewer to 5 more), most
  likely because the kerb shake moves the camera a centimetre or two, which now and then puts something at the very
  edge of the picture in or out of view. The bits and smoke are left out of the car's reflections, and they cast no
  shadows.
- Low graphics draws nothing new at all.
- Not measured on the tablet itself: that is for the tablet test.

**Not done:** a bent wheel does not slow the car or pull it to one side (that would change the driving); the smoke is
not lit by the track's lamps at night (it is simply drawn darker); the new effects have not been tried on the Shield
TV or a phone, only in the test browser (the code they run is the same).

## Adding a circuit

1. Put the OpenStreetMap data (Overpass `out geom` JSON) in `../research/osm/`.
2. Add the circuit to `CIRCUITS` in `tools/build_circuit.py` (the ways that make up the lap, in racing order, and where
   the start line is) and run `python3 tools/build_circuit.py <id>`. It prints the lap length next to the real one,
   and which way round the lap runs (clockwise or anticlockwise), to check against the real circuit.
   (The map file can be a list of ways, like Monza and Silverstone, or one 'circuit' relation, like Monaco. If the
   relation does not list its ways in order, `lap_joined` joins them end to end by position from the way you name:
   Singapore is 99 short pieces of street, Spa 30, São Paulo 25, Australia 30. It stops if any way is left over.
   Austria is a list of 14 ways, like Monza: the same map file also holds a short loop, a motorbikes' chicane and the
   pit lane, which are simply not in the list. Bahrain is three ways: its map file also holds three shorter layouts,
   a karting track and a drag strip; the pit lane and the drag strip are kept as `extras` for the scenery. Qatar is
   two ways: its map file also holds the motorbikes' long-lap lane and pit entry, two older pieces of track, a second
   pit lane and a kart track; the cars' own pit entry and the pit lane are joined into one `extras` line. Hungary is
   two ways as well: its map file also holds a kart centre with a little pit lane of its own and a few short service
   roads, which are not in the list; the pit lane is kept as an `extra`. Canada is one closed way, with its pit lane
   kept as an `extra`. Barcelona's map file holds many layouts (shorter laps, an old chicane, a kart track and more):
   its lap is seven ways joined end to end, and the pit lane is three more, kept as an `extra`. China is one closed
   way; its map file also holds a kart track and the links of the shorter layouts, which are not in the list; the pit
   entry and the pit lane are two ways joined into one `extra`. Austin's lap is thirty ways joined end to end (the map
   has one for each corner); its map file also holds a kart track, the links of the shorter layouts and a long-lap
   lane, which are not in the list, and the pit lane is one more way, kept as an `extra`. Mexico City's lap is the
   nine members of the map's 'circuit' relation that have no role, joined in the order the relation lists them
   (`'lap': 'members'`); the old full final curve, the short layouts' links and a dirt track are in
   the same file and are left out, and the relation's two pit lane members are joined into one `extra`.
   Madrid's lap is twenty-two ways joined end to end: seven are mapped as race track and the rest are the public
   streets between them, so its `file` is the map file that holds every road; the pit lane is one more way, kept
   as an `extra`. A circuit can also ask for `shapes`: outlines from the same map file, such as
   `'shapes': {'buildings': {'tag': 'building', 'within': 560, 'min_area': 110, 'simplify': 1.5}}` (every building
   within 560 m of the lap and bigger than 110 square metres, its outline tidied to within 1.5 m). They are saved in
   the `.geo.js` file as `shapes.buildings`: each is `[floors (0 if the map does not say), x, z, x, z, ...]`, the
   biggest first, with no names. Only a circuit that asks gets them; every other circuit's file is unchanged.)
3. Write `circuits/<id>.js` (copy `monza.js`): widths, run-off zones, corner names, and `elevation` if the circuit has
   hills or crosses itself on a bridge (see `monaco.js`: heights in metres at points round the lap, joined by slopes and
   rounded off). A street circuit also sets `tightWalls` (keeps the camera between the walls) and lists its `tunnels`.
4. Write its scenery file, switch it on in `circuits/index.js` (with `time: 'night'` if it is a night race), and add its files to `sw.js` (both lists). That
   is enough for it to join every NEW Extreme championship. (The normal season stays the six in `ROUNDS` in `season.js`:
   Singapore, Spa, São Paulo, Australia, Austria, Bahrain, Qatar, Hungary, Canada, Barcelona, China, Austin, Mexico City, Miami, Abu Dhabi, Baku, the Netherlands and Madrid were added without touching it.) Its trophy, its place in "World tour" and its records come by themselves from
   the list. Say where its pit box goes with `pit: { side, at }` (see Pit stops), and check it is on a straight.
   The marshal with the chequered flag places itself from the start line and the pit's side (see The chequered flag).
5. Give it a `backdrop` (see `monaco.js` and the notes at the top of `backdrop.js`): which sky photo, the colour of the
   haze, its light and colour grade, and the layers of its painted horizon (ridges, woods, fields, a town, the sea,
   by compass bearing). A new sky photo is made with `tools/bake_sky.py` and listed in `SKIES` in `backdrop.js`, in
   `sw.js` and in the credits. A circuit with no `backdrop` gets the plain day sky and haze.
6. Give it a number in `HARD_CORNER` in `race.js`, so that Hard is as hard there as everywhere else (see Tougher
   Hard). Without one it still works, with the usual number.

## The far distance and baked shading

- The sky photo and the painted horizon are drawn together as one thing, last of all, so they only fill the part of the
  screen where sky shows. The bottom of the sky, the foot of the painted hills and the fog are one colour, so the scenery
  has no visible end. Ground must reach past the end of the fog (the grass and sea sheets do).
- Colours in a `backdrop` are written as they should look on screen. Low graphics draws without the film effects, so its
  fog colour is worked out differently (`fogColour` in `backdrop.js`); the sky photos have half-size copies for Low.
- Soft shading is baked into colours, never worked out while racing: walls darken towards the pavement and under roofs
  (`Quads.box` takes a `shade`), the crowd's back rows are darker, and every tree darkens towards the ground.

## Hills, tunnels and street circuits

- Every sample of the track carries its own height and slope. Cars, the camera, the ghost, the podium, replays, sparks and
  smoke all sit at the road's height, so nothing assumes the ground is at zero.
- The scenery must follow the road too. Monaco's ground is worked out from the road's heights (`land()` in
  `monaco-scenery.js`) and is always kept a little below the road near it; pavements and retaining walls cover the join.
- In a tunnel the daylight is faded out while you are inside (`tunnelLight` in `race.js`), the tunnel's walls and lamps
  are drawn at their own brightness, and a sheet of white light covers each mouth from the inside.
- Where the wall is closer than a kerb's width to the road, no kerb is drawn or felt.

## A track that crosses over itself (Suzuka)

- `crossover` in the circuit's data says which part of the lap is the bridge's deck (`over`), which part passes beneath
  it (`under`) and the headroom (`clear`). The heights of both roads are in `elevation`, like any hill.
- Nothing finds a car's place on the lap by looking for "the nearest bit of road": that would jump between the two
  levels where they cross. Your car searches only near where it was a moment ago; rivals keep their own distance round
  the lap; replays remember each car's place on the tape; cars only bump or slipstream each other when they are at the
  same height.
- The camera is kept below the deck while you pass under it; trackside TV cameras are not put on or under the bridge;
  the little map and the menu outlines draw the bridge on top of the road beneath.
- The scenery's ground must follow both roads. Suzuka's is level with each road beside it, and where two roads are
  close the lower one wins, so it runs in a cutting and the upper one crosses it between concrete walls.

## A night circuit (Las Vegas, Jeddah, Singapore, Bahrain, Qatar)

- `time: 'night'` in the circuit's data makes it a night race, always (the set-up screen shows Day and Sunset greyed
  out). Its `backdrop.looks` are then `night`, `cloudy`, `rain` and `snow`: the same floodlit street under each sky.
  Say `time: 'night'` in `circuits/index.js` too: the championship's list of races shows a moon for it.
- No extra lights are used. The two lights every circuit has become a soft white glow from above; the pools of light
  under the floodlights are one see-through layer over the road; buildings are dark with glowing windows (one picture
  for the walls, one for the light they give out); signs and lamps simply glow, and the film effects add the bloom.
- The horizon's `skyline` layer paints a city of lit towers; `haze` is the glow where the sky meets the city.
- Every name on every sign is made up (`SIGNS` in `lasvegas-scenery.js`). Never add a real hotel's or company's name.

## Jeddah: the sea, the lagoon and the fountain (`jeddah-scenery.js`)

- **The lap** is nine OpenStreetMap ways joined end to end (`jeddah` in `tools/build_circuit.py`): the full Grand Prix
  layout, anticlockwise, 6164 m in the game against 6174 m in real life. The file also holds shorter layouts' link
  roads and chicanes, the pit lane and a kart track, which are left out. The start line is beside the pits, about
  230 m before the first chicane.
- **The two halves of the lap run very close together** (35 m apart in places), with the infield always on the
  driver's left. The lit sand beside each wall never reaches past the middle of the gap (`gapL`).
- **The land** is laid in strips 12 m wide from the shore inland, broken where the lagoon is, with the water one big
  sheet underneath. (One big flat shape with a hole in it made long thin slivers, which showed through the road from
  high above.) The shore follows the most westerly piece of road; the lagoon lies inside the southern loop.
- **Sand in the dark:** the sand is bright beside the road and fades to the dark land a few metres out. That is
  painted into its corners' colours, so it costs nothing. Buildings are brightest at street level and darker
  towards the roof, the same way.
- **The fountain** is one upright picture, far out at sea, that turns to face you. Its shape is one small picture and
  the water streaming up it is another, sliding upwards. It is further away than the game draws, so it is drawn
  nearer and smaller along the same line of sight (`update` at the end of the file). It is a landmark, not a brand.
- The boats, pontoons, palms, lamps and quay walls are baked into four pieces for the whole circuit. No names
  anywhere except the made-up boards every circuit shares.

## Singapore: the river, the bay and the bridges (`singapore-scenery.js`)

- **The lap** is 99 short OpenStreetMap ways joined by position: today's layout (19 corners, without the old section
  by the bay), anticlockwise, 4936 m in the game against 4940 m in real life.
- **The water** is one outline on the map (`SHORE`, set by hand round the track): the river coming in from the west,
  out under both bridges into the bay, and on to the open sea. The land is laid in strips running north to south and
  broken where the water is, one strip edge through every corner of the outline (the same reason as Jeddah's strips).
  Wherever the mapped road is over the water it gets a deck, a parapet with a line of light, and piers
  (`overWater`, `bridgeNear`); nothing needs to be told where the bridges are. The first one also gets white arches.
- **The landmarks are plain shapes, with no names:** a big wheel that turns (its rim and cabins simply glow), three
  towers with a long deck across their tops on the far side of the bay, two low spiky domes. Buildings are cut from
  one painted picture, as at Jeddah, with its own eight kinds of wall (glass towers, offices, old white buildings).
- **Trees:** rain trees (a trunk and a wide flat crown, lit from below) along the streets and palms along the bay,
  built from a few flat faces each and baked into the same pieces as the lamps and boats. The scenery's small parts
  are cut up by area (`chunked`), so far-off ones are not drawn.

## Spa: the hills and the forest (`spa-scenery.js`)

- **The lap** is 30 OpenStreetMap ways joined by position, clockwise, 6999 m in the game against 7004 m in real life.
- **The heights are set by hand** (`elevation` in `spa.js`): the map has none. They follow the circuit's well-known
  profile (about 100 m from Stavelot at the bottom to Les Combes at the top; Raidillon climbs 40 m in 270 m). They are
  close, not surveyed. The ground is made the same way as Suzuka's (`land()`), level with each road beside it.
- **The forest** is spruce painted in code (`paintPines` in `scenery.js`: eight trees on one picture, one for each
  direction you look from, drawn as flat pictures that turn to face you, like the photographed trees). Two rows stand
  right behind the barriers nearly all the way round; the woods behind thin out away from the road.
- **Grandstands only stand where the road is nearly level** (a stand is built level). Weather is offered as usual;
  it never changes grip.
- **Corner names** are the real ones, except the right-hander after Campus, which is really named after a racing
  driver: here it goes by the old name of that part of the lap, Stavelot.

## São Paulo: the bowl, the lakes and the city (`saopaulo-scenery.js`)

- **The lap** is 25 OpenStreetMap ways joined by position, **anticlockwise**, 4298 m in the game against 4309 m in
  real life. The pits are on the driver's left.
- **The heights are set by hand** (`elevation` in `saopaulo.js`): the map has none. They follow the circuit's
  well-known profile, about 43 m from top to bottom: the start straight is at the top, the S drops away downhill, the
  road keeps falling to the lake, and from Junção it climbs for a whole kilometre, curving left, back to the line.
  They are close, not surveyed. The ground is made the same way as Spa's (`land()`).
- **The lakes** (`LAKES`: three ovals in the infield, set by hand) are hollows in the ground's mesh with a sheet of
  water in each. The water stands just below the lowest point of its own shore, so a lake on sloping ground never
  spills. Trees are kept back from them so the water shows from the road.
- **The city** stands only outside the whole circuit (`beyond`: outside the smallest dent-free outline round the lap),
  never in the pockets between two parts of the track. Tower blocks (one repeating picture of a window) and three
  hillsides of little houses (`SLOPES`), each house a box in brick or bright paint with a tin roof, many with a second
  built on top. Both kinds are cut up by area (`chunked`) so far-off ones are not drawn. Nothing is named.
- **Names:** the corners keep their real names, except the S after the start, which is really named after a racing
  driver: here it is 'The S'. The circuit goes by its other real name, Autódromo de Interlagos, for the same reason.
- Weather is offered as usual (the real place is famous for sudden rain); it never changes grip.

## Australia: the park and the lake (`australia-scenery.js`)

- **The lap** is 30 OpenStreetMap ways joined by position, clockwise, 5300 m in the game against 5278 m in real life
  (today's layout, 14 corners). It is flat: no `elevation`.
- **The lake** fills the middle of the lap. Its shore is not drawn by hand: `SHORE` says how far the water lies from
  each part of the road (36 m along Lakeside Drive, further everywhere else), and the ground's mesh dips wherever a
  spot is inside the lap and further than that from the road (`lakeGrid`). One sheet of water lies under the whole
  park and shows only in the hollow.
- **The boats** are sailing boats (a hull, a cabin, a mast and two sails each), all baked into one piece with the boat
  sheds and the teams' trucks. They do not move.
- **Trees:** rows of palms along the park's roads and gum trees over the grass, both painted in code (`paintPalms`,
  `paintGums` in `scenery.js`, made the same way as Spa's spruce). **The city:** two rows of glass towers along the far
  side of Lakeside Drive, lower ones beyond the park's other edges, and the tall towers of the middle of town painted
  on the horizon to the north.
- **Names:** nearly every corner is really named after a racing driver, so the corners go by their numbers (as they
  also do in real life); only Aughtie Drive, Lakeside Drive and Marina, which belong to the park, are named.

## The view from the driver's seat (`cockpit.js`, `models/cockpit.bin`, `tools/blender/`)

- **Made in Blender, by scripts only** (Stage 18), the same way as the car and the buildings. The shapes are in
  `models/cockpit.bin` (136 KB), read by `meshpack.js`; `packCockpit` in `cockpit.js` puts them together.
- **What is the car's own and what is added.** The cockpit is open, so the nose, the wheels, the halo with its pillar
  straight ahead and the mirrors on their stalks are the ordinary car model, seen close up. Drawn over it in a second
  pass is what sits in front of you and round you: the steering wheel with your gloves on it, your arms, the cockpit's
  raised surround and the two sides of the headrest in the car's paint, a roll of dark padding along the inside of the
  edge, the tub's dark walls, and the mirrors' glass.
- **The wheel** is an invented modern racing wheel: a squared-off plate with a finger hole and a moulded grip each
  side, a face panel, a raised surround and hood for the little screen, eight buttons in dark seats, three ridged dials
  with marks round them, gear paddles and the hub behind. Every label is made up; there is no maker's name. It turns
  with the steering (about 80 degrees at a crawl, 30 in a quick corner).
- **Its screen** is the only picture redrawn while racing (about 12 times a second, and only when something on it
  changes): fifteen rev lights, gear, speed, your place and the lap, and a **DRS lamp** that goes green while the flap is
  open. It shines by itself, so the dash glows at night. The printing beside the buttons is one small picture made once.
- **Gloves and arms are smooth:** Blender grows one skin round each hand's and arm's skeleton (the Skin modifier, as
  for the trackside figures). A glove is in the team's colour over the back of the hand and the first joint of each
  finger, dark along the fingers, with a moulded pad across the knuckles. The sleeves are the team's colour with twin
  pale stripes, a ribbed cuff and the glove's long cuff.
- **The arms follow the wheel.** Each arm is two bones (shoulder to elbow, elbow to wrist). When the wheel turns, each
  elbow is worked out from where its shoulder and its glove are (`reach`, the same sum as the marshal's arms in
  `flag.js`): it bends down and a little out, and lifts and swings out as the hand climbs towards the top of the wheel.
  The arm's points are then laid along the two bones (`lay`), its top kept uppermost so the stripes never roll over.
  Nothing is worked out while the wheel is still, and only the arms' part of the shape is sent to the graphics chip.
  Every steering angle has been tried in steps of a tenth of a degree: no "not a number", and no point jumps.
- **Cheap, because it is on screen all the time.** SIX things to draw (the code-made cockpit before it was twelve):
  the wheel with both gloves (one shape), its screen, the printing, both arms with the tub's walls (one shape), the
  painted surround, the mirrors' glass. Every colour is painted on the points, with the soft shadows Blender worked
  out where things touch, so the weave, rubber, stitching and sleeve pictures of the old cockpit are gone: 109,000
  picture points instead of 708,000. About 10,500 triangles in all (the old one was 11,800).
- **Measured from the driver's seat** (the same 3,600 frames of the same race before and after, the processor slowed
  four times, Monza and Spa, three runs each turn and turn about): six fewer things drawn in every frame (seven on
  Low), about 1,300 fewer triangles, and the work each frame the same or a little less (Monza Medium 4.28 ms before,
  4.13 after; Spa Medium 4.60 and 4.60; Monza High 6.53 and 6.32; Spa High 7.05 and 6.93; Monza Low 1.95 and 1.88).
- **The cars drive exactly as before.** Seven whole seeded races not drawn, and eight drawn races stepped a sixtieth of
  a second at a time (six from the driver's seat, one from the chase camera, one from the bonnet), give every car the
  same lap times, places, pit stops and bumps before and after. (Building a model draws random numbers; the tests give
  those dice of their own, so that a different cockpit cannot move the race's dice.)
- **Low graphics** uses the file's lighter level: plainer shapes, no upper arms, no printing: five things to draw and
  about 3,900 triangles. If the quality changes in the middle of a race the level changes with it (`setDetail`).
- **Mirrors** show the view behind on Medium and High (a small picture refreshed every third frame, in `race.js`,
  unchanged); on Low, with two players and in a replay they keep a dark, glassy stand-in. The glass now sits exactly in
  the car's own mirror shells, and a mirror that is knocked off takes its glass with it (`setMirrors`).
- **Two players:** each view shows only its own driver's wheel and hands, in that team's colours.
- **If the file is missing or damaged** the race still starts. `meshpack.js` turns away a file that is cut short or
  whose shapes do not fit inside it, `checkCockpit` one whose list does not hold what the code needs, and
  `buildCockpit` then uses the plain cockpit made in code (`formulaCockpit`, kept in `cockpit.js` for this). The file is
  in the service worker's core list, so an installed game has it with no internet.
- **To rebuild it** (Blender 5.2, never in a window):
  `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender/build_cockpit.py`
  (add `-- --render "/some/folder"` for Blender's own pictures; `--no-save` makes pictures without touching the file).
  It takes a few seconds and rewrites `models/cockpit.bin`. Bump `CACHE_NAME` in `sw.js` afterwards.
- **Stage 18 also put the bonnet and cockpit cameras right.** The change before it had put a note in the middle of two
  lines of `race.js`, which switched off the end of each line: the point those two cameras look at was no longer moved
  with the car, so both views looked off to one side. (Looks only. See "Rules for this game" for the rule this made.)
- **Measurements** the shapes and the code share are in the file (`meta`): where the screen and every button is, the
  wrist, the shoulder, the two bones' lengths, the mirrors' glass. The wheel's place and the driver's eye are still
  `formulaFrame`'s (`formula.js`).

## The racing car (`newcar.js`, `models/racer.bin`, `tools/blender/`)

- **Made in Blender, by scripts only.** The car's shapes are in `models/racer.bin`. `createCar` in `carmodel.js` hands
  every Formula design to `createPackCar` in `newcar.js`, which puts the car together. The old code that built the body
  in `formula.js` has been taken out; `formula.js` keeps the measurements, the paint and the cockpit helpers.
- **The file must be loaded before a car is asked for.** `loadCarPack()` (three tries) is called by `app.js` before any
  race is built (quick race, championship, time trial and its ghost, two players, both sides of a Wi-Fi race) and by
  `cardart.js` before the Driver Cards' pictures are drawn. It is in the service worker's core list, so the app cannot
  be installed without it and it is there with no internet. If it still cannot be fetched (a first visit on a patchy
  connection), the race says "The race could not load. Check your connection and try again", the cards keep their
  plain coloured panels, and the next try fetches it again. There is no second car to fall back on, and no switch in
  the address any more.
- **Other designs.** This game only ever makes the standard Formula design (`teamdesign.js`), and the file holds that
  one size, so every open-cockpit design gets this car. The other kinds of car carried over in `carmodel.js` from
  Supercar Legends (and `offroad.js`) are untouched; no screen in this game makes one.
- **To look at it:** open `tools/carview.html` from a local web server (`?view=front|side|rear|top|back|wheel|low|cockpit|rearwing|frontwing|drs`,
  `&team=0..10`, `&lod=0|1|2`, `&drs=1`). It shows the car's triangles and pieces.
- **An invented car.** A modern open-wheel single-seater of our own: no real car's shape was copied or traced, nothing
  was downloaded, and it carries no maker's marks. It is made from numbers in `tools/blender/carshape.py`.
- **To rebuild it** (Blender 5.2, never in a window):
  `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender/build_car.py`
  (add `-- --render "/some/folder"` for Blender's own pictures of the clean model). It takes a couple of seconds and
  rewrites `models/racer.bin`. Bump `CACHE_NAME` in `sw.js` afterwards.
- **What is new in the shape** (the second, bolder version: the owner asked for a change you can see from the race
  camera): a slim, long, low nose; a sweeping four-element front wing whose flaps arch up and curl down into end plates
  that curl outwards, with a notch cut out, a foot and a dive plane; big sidepods with a wide, shallow intake you can
  see into, a deep undercut, a flat top that ramps down to the floor and a narrow waist at the back; a slim engine
  cover with a shark fin on its back half (it carries the number) and a little T-wing; a wider, taller rear wing that dips in the middle, on two
  swan-neck pylons, with big swept end plates and a two-element beam wing; a steeper, wider diffuser with fences;
  boards and curved fences at the front corner of the floor and a long edge wing; deep-dish wheel covers with five
  broad blades, a bright rim and a big centre nut. Plates have their edges rounded off in Blender, and every point
  carries a soft corner shadow worked out in Blender, which costs nothing to draw.
- **Bold colour panels.** Plain painted parts are given one of the team's three colours by name in the car's file
  (`paint`, `paint2`, `accent`: see `colour` in `newcar.js`), all in ONE material with the colour on the points: the
  rear wing's flap, the beam wing, the front end plates, the mirrors, the T-wing and a strip down each rear end plate
  are in the stripe colour; the rear wing's main plane, the front wing's top flap (but not its middle length, which
  opens with DRS: that is in the lightest of the three, see below), the halo and the floor boards are in the second
  colour. So every car shows three colours from behind, whatever its paint pattern.
- **Newer proportions, to look at only.** The wheels are 10 cm nearer the cockpit at each end (3.4 m between the
  axles, was 3.6), the car is 1.9 m wide (was 2.0), the nose overhang is 5 cm shorter and the tail 7 cm longer, and
  the tyres are 3 cm narrower and 1 cm smaller across. **The game's own car has not changed**: driving, grip, bumps and
  cameras still use the design's 5.5 m by 2.0 m and 0.36 m wheels (`formula.js` is untouched for this). Where this
  car's wheels, links, hinges and lamps are is written in its file (`meta` in `models/racer.bin`: `axles`, `track`,
  `tyreR`, `links`, `flap`, `flapF`, `rainLight`) and `newcar.js` reads them from there. Two places in shared code now
  ask the model first: `suspension.js` keeps the tyres on the road by `model.wheelR`, and `race.js` turns the wheels
  by it. In `carshape.py` the whole shape is slid along the car by one smooth curve (`STRETCH`).
- **What is the same, on purpose:** the cockpit opening and the body round it, the helmet's place, the halo and the
  mirrors are where the old code-built car had them, so the driver's-seat view needed no changes.
- **The paint picture follows the new proportions.** It is still laid out on the old code-built car's layout; the file
  lists where each 10 cm of this car is on that layout (`paintAt`), so numbers, stickers and stripes stay on the parts
  they belong to (`layoutM` in `newcar.js`).
- **Wings that show their colour from behind.** A wing's underside is saved facing the same way as its top (`lit` in
  `carshape.py`), so it is shaded like the top instead of going dark. It costs nothing to draw.
- **DRS opens a front flap too.** The middle length of the front wing's top flap is a part of its own on your own car
  and swings flat with the rear flap (`also` in `setDrsFlap`, `formula.js`). It only looks the part: the boost is the
  same. It follows the same on/off signal as the rear flap, which a Wi-Fi race already sends to the other device.
- **Liveries need nothing new.** The paint picture is the same one (`liveryTexture`): each point's place on it is
  worked out in `newcar.js` by the same rule `formula.js` uses (`paintUV`: from above like a sheet, or from the side for
  the engine cover, fin and rear end plates). Team colours, numbers, made-up sponsors, a family's own logo, the deep
  gloss and its sticker marker all work as before. The front wing's middle flaps now take the livery too.
- **The file** (`models/racer.bin`, read by `meshpack.js`): a short list, then whole numbers: each point's place in tenths
  of a millimetre, the way its surface faces, its corner shadow, and the triangles. Only the right-hand half of the car
  is stored and the reader mirrors it. Tyres are stored as an outline and spun round the axle in the game.
- **Three levels of detail** in the one file: your own car (about 27,800 triangles; the old code-built car was 21,300), a
  rival close by (about 10,600; was 7,700) and a rival far away (about 2,200, drawn as one piece; the old far
  car is its 7,700-triangle rival build in one piece).
- **Fewer pieces to draw.** Carbon, rubber, metal and the dark insides are ONE material with each part's colour on its
  points (`mats.trim`), and a rival's suspension links are part of its body. Your own car is 25 pieces (was 35), a rival
  close by 19 (was 34), a rival far away 1 (as before).
- **Driver Cards.** `ART_V` in `cards.js` went up to 4, so every device draws its cards afresh from the new car.
- **DRS's front flap** is in the team's lightest colour (`bright` in `newcar.js`), so it shows against the carbon wing
  on every team. On a Wi-Fi race each device shows both flaps opening on its own car, and the host shows them on the
  friend's car too; the joiner sees the host's car in the lighter build, which has no moving flaps (as before).

## Austria: the hillside (`austria-scenery.js`)

- **The lap** is 14 OpenStreetMap ways in racing order, clockwise, 4306 m in the game against 4318 m in real life: ten
  corners. The start line is in front of the pits, about 300 m before the first corner; the pits are on the right.
- **The hills** are set by hand from the circuit's well-known profile (`elevation` in `austria.js`): 65 m from the
  start straight, the lowest part, to the hairpin at Turn 3, the highest. The steepest part is the climb to Turn 1
  (about 12 m up in 100 m). They are close, not surveyed.
- **The land** is one mesh made like Spa's, with one difference: away from the roads it becomes a single big slope
  (`slope` in the scenery file) that rises to the north-west, from a flat valley floor below the last two corners to
  the forest above the hairpin, with more rolling hills the higher it goes. Beyond the mesh's edge the country carries
  on at the height and colour it has along that edge (a strip for each piece of the edge), so the valley stays low and
  the hill stays high out into the haze. Measured: the land is below the road at every one of 5,000 spots checked
  across the road and its run-off, all the way round.
- **Meadows and forest:** the ground is bright meadow grass in two greens, in long strips; pine forest (Spa's spruce,
  painted in code) covers the upper slopes and stands in patches lower down. The infield is kept open, so the hill
  and the valley can be seen across it.
- **The grass terraces** (`TERRACES`): broad steps cut into the bank outside Turn 1, beside the climb and above the top
  straight, each end sloping up out of the ground, with the crowd standing along every step. The crowd is one small
  picture painted in code (legs, a coat, a head, now and then a cap), repeated: all the terraces' people are one thing
  to draw. Grandstands stand only where the road is close to level, as at Spa.
- **The paddock:** the usual four blocks of garages with the race-control tower, and past them a paddock building of
  dark glass between white floors under a wide flat roof. **The valley:** a village of about thirty houses round a
  church with a spire, below Turns 9 and 10, and six farms (a white farmhouse and a long timber barn each) out in the
  meadows. Every house stands on the ground where it is drawn, with its walls carried down into the slope. All of
  them, the footings and the teams' trucks are baked into one piece. Plain shapes: nothing is named.
- **The horizon** is a ring of mountains all the way round: high grey peaks to the north, blue mountains round the
  valley, darker wooded ones nearer by, and two bands of pine woods.
- **Names:** every corner is really named after a company or a racing driver, so the corners go by their numbers (as
  they also do in real life), with plain words for the rest: The Hill, Top Straight, Start Straight. The circuit goes
  by its village's name, and the map's own names for its ways are left out of the game's file (`keep_names: False`).
  A large sculpture that stands by the real track is not in the game.
- **Cost:** in line with the other day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11 cars,
  the processor slowed four times, one run each, all on the same day). No circuit's cars or grip were touched.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Austria, Medium | 2.83 | 5.2 | 6.9 | 160.0 | 297 | 337,000 |
  | Australia, Medium | 2.83 | 5.3 | 6.9 | 161.3 | 258 | 310,000 |
  | Spa, Medium | 3.02 | 5.5 | 7.0 | 174.1 | 283 | 358,000 |
  | São Paulo, Medium | 3.06 | 5.6 | 7.4 | 175.3 | 321 | 307,000 |
  | Suzuka, Medium | 3.02 | 5.7 | 7.5 | 170.7 | 340 | 402,000 |
  | Silverstone, Medium | 2.79 | 5.3 | 7.0 | 163.3 | 284 | 279,000 |
  | Monza, Medium | 2.90 | 5.3 | 7.1 | 152.5 | 255 | 257,000 |
  | Austria, High | 4.91 | 8.2 | 9.9 | 291.4 | 624 | 607,000 |
  | Australia, High | 4.74 | 8.6 | 10.6 | 277.7 | 539 | 508,000 |
  | Spa, High | 4.91 | 8.0 | 9.5 | 283.4 | 605 | 590,000 |
  | São Paulo, High | 5.00 | 8.4 | 10.2 | 298.6 | 627 | 521,000 |
  | Suzuka, High | 5.14 | 8.9 | 10.6 | 311.6 | 538 | 749,000 |

## Bahrain: the desert at night (`bahrain-scenery.js`, `desert.js`)

- **The lap** is three OpenStreetMap ways in racing order, clockwise, 5408 m in the game against 5412 m in real life:
  fifteen corners. The same map file holds three shorter layouts, a karting track and a drag strip, which are not in
  the list. The start line is on the main straight in front of the pits, about 500 m before the tight first corner;
  the pits are on the right.
- **The hills** are gentle and set by hand (`elevation` in `bahrain.js`): nearly flat, with a rise of about 8 m to
  Turns 9 and 10 and about 11 m over Turns 11 to 13, the highest ground. They are close, not surveyed.
- **A night race, always,** lit the way the other night circuits are (see "A night circuit"): no extra lights. Rows of
  tall floodlight masts stand all the way round, about every 78 m, and the pools of light under them are one
  see-through layer over the road. The sand is bright beside the road and fades into the dark beyond the lights.
- **The desert is made to be used again.** Everything that makes the place a desert is in `circuits/desert.js`, not in
  Bahrain's own file, and none of it knows which circuit it is on. A later desert circuit only has to call it from its
  own scenery file:
  - `desertLand(ctx, options)`: the ground. One mesh that follows the road's heights (the same way as Spa's and
    Austria's, so it is never above the road beside it), stony flats in two colours, fields of low dunes away from the
    road, hollows for pools of water, and a skirt that carries the desert on out into the haze. On a day circuit
    (or with `night: false`) the same land is painted in full daylight colours: that is written but has not been
    seen in a race yet, as the only desert circuit so far is a night race. It hands back `ground(x, z)`, `light(x, z)` and
    `beside(x, z)`, which everything else uses to stand on the land and to keep off the road.
  - `desertVerge(ctx, options)`: the strip of dusty sand along both sides of the road.
  - `new DesertBits(ctx, land, { solid, glow })`: `rocks()`, `outcrop()`, `scrub()`, `oasis()` (a pool with palms
    round it) and `palm()`, then `build(ctx)`. Give it the circuit's own `Quads` (`solid`, `glow`) and the rocks, the
    pools and the little lamps are baked in with the circuit's other plain shapes, at no extra cost; leave them out
    and it makes its own. The scrub is one more thing to draw, and the palms are the game's own painted palm
    (`SC.plantTrees`, now with a `tint` for trees standing under floodlights).
  - `floodMasts(ctx, options)`: the masts and their light, for any floodlit circuit, desert or not.
  - `sailStands(ctx, list, props)`: small grandstands under white tent roofs, peaked like sails.
  - `DESERT`: the colours, in one place. `THEMES.desert` in `scenery.js` is the matching daytime sky and fog.
- **Around the lap:** a large grandstand opposite the pits; eight tent-roofed stands at the main corners; a tall
  square tower beside the start straight with a curved roof over its top floors (a plain shape, with no name on it);
  the usual pit building and paddock, on a wide paved apron; wide paved run-off at the big braking places, with gravel
  at Turns 5 to 7; a drag strip beside the back straight, as plain tarmac (nothing races on it); five oases; and on
  the horizon low ridges, the lights of a far-off town, and the lamps of a road out in the desert.
- **Names:** the corners go by their numbers, with plain words for the straights (Start Straight, Back Straight,
  Desert Straight). The map's own names for its ways are left out of the game's file (`keep_names: False`).
- **Measured:** the land is below the road at every one of 102,000 spots checked across the road and its run-off, all
  the way round (the closest is 14 cm below).
- **Cost:** no more than the other night circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11 cars,
  the processor slowed four times, one run each, all on the same day). No circuit's cars or grip were touched.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Bahrain, Medium | 3.12 | 5.7 | 7.2 | 174.3 | 309 | 404,000 |
  | Jeddah, Medium | 3.38 | 6.0 | 7.6 | 187.0 | 302 | 274,000 |
  | Singapore, Medium | 3.35 | 6.0 | 7.4 | 187.3 | 332 | 252,000 |
  | Las Vegas, Medium | 3.01 | 5.5 | 7.1 | 159.1 | 280 | 211,000 |
  | Bahrain, High | 5.53 | 9.4 | 11.4 | 321.9 | 582 | 750,000 |
  | Jeddah, High | 5.84 | 9.6 | 11.6 | 342.7 | 635 | 467,000 |
  | Singapore, High | 5.57 | 9.3 | 11.0 | 340.2 | 628 | 444,000 |
  | Las Vegas, High | 5.17 | 8.6 | 10.5 | 306.1 | 569 | 372,000 |

  Bahrain draws fewer things a frame than Jeddah and Singapore, and takes no longer. It has more triangles than the
  street circuits (open land all round instead of walls of buildings, and a longer lap with wide run-off), about as
  many as Suzuka on High. To keep the count of things down, the rocks, the pools, the tower, the masts and the tent
  roofs are one piece; the light on the road is one piece for the whole lap; the dusty verge is one piece; and the
  paddock's apron, the pit lane and the drag strip are one piece of tarmac, each painted its own shade.

## Qatar: the bright desert (`qatar-scenery.js`, `desert.js`)

- **The lap** is two OpenStreetMap ways in racing order, clockwise, 5417 m in the game against 5419 m in real life:
  sixteen corners. The same map file holds the motorbikes' long-lap lane and their pit entry, two older pieces of
  track, a second pit lane and a kart track, which are not in the list. The start line is on the main straight in
  front of the pits, about 540 m before Turn 1 (the straight is a little over a kilometre long); the pits are on the
  right. The pit lane is the cars' own way in, which leaves the track before the last corner and cuts inside it, and
  the lane beside the straight, joined into one line.
- **Flat:** `elevation` in `qatar.js` rises and falls by under a metre and a half all the way round (1.65 m to 3.07 m).
- **The second desert, made to look like a different place from Bahrain** with the same parts from `desert.js`:

  | | Bahrain | Qatar |
  | --- | --- | --- |
  | Sand | orange-brown, stony flats in two colours, dunes in fields | pale and smooth, low dunes nearly everywhere (`colours`, `cover`, `tile`) |
  | Rocks, scrub, palms | 300 rocks and outcrops, 1500 bushes, five oases, rows of palms | 36 rocks, 520 bushes, one neat row of palms behind the paddock, no oases |
  | Beside the road | pale asphalt everywhere | watered green grass (`runoff: { surface: 'grass' }`), sand traps outside every corner |
  | Floodlights | one tall mast every 78 m, on alternate sides, three rows of lamps | a pair of masts facing each other every 58 m, lower, one long bar of lamps (`both`, `wide`, `rows`); whiter, stronger light, and the sand lit much further out (`reach`) |
  | Pits and main grandstand | the usual buildings, with a tall square tower | both under long white roofs that rise and fall like waves |
  | Corner grandstands | white tent roofs | the usual steel roofs, in maroon |
  | Horizon | rocky ridges, a far-off town | flat, with a city of lit towers close by to the south, cranes, and the lamps of the road there |

- **What `desert.js` gained for it** (each with a default that leaves Bahrain exactly as it was: its pictures before
  and after are the same, pixel for pixel): `desertLand` takes `colours` (another desert's own shades), `cover` (how
  much more of the land is dune field) and `tile` (how big the sand picture is laid: bigger looks smoother);
  `floodMasts` takes `both` (a mast on each side at every place, lighting the road evenly from both), and `wide` and
  `rows` for the shape of the rack of lamps.
- **The grass** is the game's ordinary `grass` run-off (so the cars behave on it as on any other circuit's grass), laid
  over the sand as one piece for the whole lap in `qatar-scenery.js`. The sand traps are the ordinary `gravel`.
- **The wave roofs** (`waveRoof` in `qatar-scenery.js`) are plain shapes in the circuit's two shared pieces (one lit,
  one glowing): two folded strips whose height follows a sine wave along the road, a line of light along the edge
  nearest the track, lamps underneath, slim columns, and each end sweeping down. The pit building carries no
  race-control tower here. The main grandstand is eight ordinary stands without their own roofs, drawn as one.
- **The city** is fifteen towers, three cranes and a road's two lines of lamps, 900 to 1300 m south of the last corner,
  all in the same two shared pieces, so they cost nothing more to draw. The same towers stand there in every race
  (they have a number generator of their own). The painted horizon carries on the skyline behind them.
- **Names:** the corners go by their numbers, as they do in real life, with plain words for the straights (Start
  Straight, Desert Straight, Back Straight, City Straight). The map's own names for its ways are left out of the
  game's file (`keep_names: False`). The flags on the poles are the country's own flag.
- **Measured:** the land, the verge and the grass are below the road at every one of 62,000 spots checked across the
  road and its run-off, all the way round (the closest, the grass, is 3.5 cm below).
- **Cost:** less than the other night circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11 cars,
  the processor slowed four times, all on the same day; Bahrain's two rows are from an earlier, busier batch of runs).

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Qatar, Medium | 2.93 | 5.5 | 6.9 | 160.0 | 286 | 369,000 |
  | Jeddah, Medium | 3.46 | 6.1 | 7.7 | 187.0 | 302 | 274,000 |
  | Bahrain, Medium | 3.23 | 6.0 | 7.8 | 174.3 | 309 | 404,000 |
  | Qatar, High | 5.21 | 9.5 | 11.0 | 291.8 | 536 | 621,000 |
  | Jeddah, High | 6.65 | 11.1 | 13.6 | 342.7 | 635 | 467,000 |
  | Bahrain, High | 6.51 | 11.3 | 13.3 | 321.9 | 582 | 750,000 |

  Over the first 115 seconds, which takes in the whole lap and the view of the city: Qatar draws
  155.2 things a frame on Medium (3.23 ms) against Jeddah's 183.5 (4.03 ms), and 265.2 on High (5.23 ms) against
  Jeddah's 324.8 (6.38 ms). A second pair of High runs gave 5.38 ms against 5.93 ms. (The times move by half a
  millisecond from one run to the next; the counts of things drawn are the same every time.) Qatar has fewer things
  to draw than Bahrain because it has no oases, far fewer rocks and palms, and no tent roofs or tower; its wave roofs,
  masts, flags and the whole city are in the two shared pieces. The grass is one piece more.

## Hungary: the bowl in the hills (`hungary-scenery.js`)

- **The lap** is two OpenStreetMap ways in racing order, clockwise, 4369 m in the game against 4381 m in real life:
  fourteen corners. The same map file holds the pit lane, a kart centre with a little pit lane of its own and a few
  short service roads, which are not in the list. The start line is on the main straight in front of the pits, about
  480 m before Turn 1; the pits are on the right, and the pit lane beside the straight is the map's own.
- **The hills** are set by hand (`elevation` in `hungary.js`): about 34 m from the floor of the valley (just before
  Turn 2, and again at Turn 13) to the top of the far hillside at Turn 5. The start straight runs gently downhill to
  the Turn 1 hairpin; the road climbs through Turns 2 and 3 and up to Turn 4, winds along the hillside to Turn 11,
  drops across the valley to Turns 12 and 13, and climbs through Turn 14. They are close, not surveyed.
- **The land** is one mesh made like Austria's. Between the roads it slopes from one road's height to the next, so
  the middle of the lap is the bowl it really is; away from them it becomes low rolling country (`country`), with a
  hill of its own for the village (`knoll`). Measured: the land is below the road at every one of 85,000 spots
  checked across the road and its run-off, all the way round (`tools/test/hungary/land.mjs`).
- **Dry grass, woods and farmland:** the ground is summer grass in two yellow-greens, darker under the woods (the
  shared oak-like and slim trees, in patches, with single trees out in the grass). The middle of the lap is kept
  open, so the far side can be seen across it. Outside the lap, well clear of the road, the land is farmland in
  blocks (13 by 9 squares of the ground's grid, a grassy track between them): sunflowers, maize, golden stubble or
  plain grass, chosen by a sum, so the fields are the same every time.
- **The sunflowers and the maize** are one thing to draw. Each field is a low block standing on the ground (1.8 m
  for sunflowers, 2.4 m for maize): its top is the crop seen from above, its sides the plants seen from the side.
  Their one picture (`paintCrops`) is painted in code in four bands. No crop stands nearer than 56 m to a barrier.
- **The grass terraces** (`TERRACES`): broad steps with the crowd standing along them, on both sides of the run down
  to Turn 2, of The Climb and of Valley Straight, as on Austria's hillside, with summer shirts and sun hats.
  Grandstands at eight corners, and a long main grandstand (six stands of twelve rows) opposite the pits.
- **The paddock** is as at Austria: four blocks of garages with the race-control tower, and a paddock building of
  dark glass. **The village:** about fifty small houses with red tiled roofs round a church with a square tower, on a
  hill north-west of the circuit, and six farms out in the fields. All baked into one piece. Plain shapes: nothing is
  named.
- **The horizon:** pale hills, nearer hills of dry grass, strips of farmland and woods, and to the west the towers
  of a big city nearly lost in the haze (the far hills fall away there so that it shows). The sky is the clear one
  Monaco and São Paulo use.
- **Names:** the corners go by their numbers, with plain words for the rest (The Climb, Valley Straight, Start
  Straight). The circuit goes by its village's name, and the map's own names for its ways are left out of the game's
  file (`keep_names: False`).
- **Cost:** no more than the heaviest day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, one run each, all on the same day). No circuit's cars or grip were touched,
  and no shared file was changed.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Hungary, Medium | 2.99 | 5.5 | 7.5 | 160.7 | 295 | 367,000 |
  | Suzuka, Medium | 3.03 | 5.7 | 7.2 | 170.7 | 340 | 402,000 |
  | São Paulo, Medium | 2.97 | 5.5 | 7.1 | 175.3 | 321 | 307,000 |
  | Austria, Medium | 3.00 | 5.6 | 7.3 | 160.0 | 297 | 337,000 |
  | Hungary, High | 4.77 | 8.3 | 9.9 | 270.3 | 582 | 631,000 |
  | Suzuka, High | 5.05 | 8.6 | 10.3 | 311.6 | 538 | 749,000 |
  | São Paulo, High | 4.89 | 8.2 | 9.8 | 298.6 | 627 | 521,000 |
  | Austria, High | 5.02 | 8.3 | 10.1 | 291.4 | 624 | 607,000 |

## Canada: the island in the river (`canada-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py canada`): one closed way, 4,359 m in the game against
  4,361 m for the real lap, clockwise, fourteen corners. The same map file holds the pit lane, kept as an `extra`. The
  island is flat, so the circuit has no `elevation`.
- **Walls all round:** the usual run-off is three metres of grass and then a concrete wall with a fence, on both sides
  (`runoff` in `canada.js`), and the circuit sets `tightWalls`, as a street circuit does. Only the big stops have
  asphalt run-off: Turns 1 and 2, Turn 3, Turn 6, Turn 8, the hairpin and the final chicane. On the way out of the final
  chicane the wall on the right stands 1.7 m from the road, with a welcome sign painted along it: The Wall. No
  circuit's cars or grip were touched, and the surfaces are the ones every circuit has.
- **Land and water** are made the way Australia's lake is: one table of how far each spot is from a shore (the island
  follows the road at a distance; the rowing basin and the narrow bank beyond it, the lagoon in the middle of the
  park, the next island, and the two far banks are plain shapes), one ground mesh that slopes steadily down under one
  flat sheet of water, so the water's edge is a clean line, dead straight along the basin. The ground is always below
  the road (`land.mjs`: highest spot 0.14 m under it), and the water lies 0.75 m down.
- **The rowing basin** runs beside the back straight and behind the pits: lines of buoys, a few rowing boats with their
  crews, a judges' tower and two boathouses. The trees are kept thin along that bank so that it shows from the road.
- **Plain shapes, nothing named:** a see-through dome of triangles among thick woods on the next island (one mesh with
  one small picture of a triangle's edges), a large building with sloping glass roofs inside the lap between the
  hairpin and the back straight, a road bridge on to the island beyond the hairpin, a long girder bridge across the
  river to the south, glass towers on the west bank (tallest in the middle of town) and low blocks on the east bank.
  The towers and the building are one mesh; the boats, bridges and huts another.
- **The horizon:** a long wooded hill behind the towers to the west, a low skyline all round, and trees. The sky is the
  clear one Monaco, São Paulo and Hungary use.
- **Trees:** maples and birches (two of the game's tree pictures, tinted), in a loose row behind the walls, in clumps
  across the park, along the bank beyond the basin and thick on the next island.
- **Names:** the corners go by their numbers, with plain words for the rest (River Straight, The Hairpin, Back
  Straight, Final Chicane, The Wall). The circuit goes by its island's name, and the map's own name for the way is
  left out of the game's file (`keep_names: False`).
- **Cost:** no more than the heaviest day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, one run each, all on the same day). The cars stay closer together here than
  at Suzuka, so more of them are in view; the scenery is drawn in fewer pieces to make up for it. No shared file's
  code was changed.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Canada, Medium | 2.92 | 5.4 | 6.7 | 158.9 | 276 | 348,000 |
  | Suzuka, Medium | 2.98 | 5.7 | 7.3 | 170.7 | 340 | 402,000 |
  | São Paulo, Medium | 3.07 | 5.8 | 7.5 | 175.3 | 321 | 307,000 |
  | Canada, High | 5.23 | 8.8 | 10.2 | 309.0 | 582 | 613,000 |
  | Suzuka, High | 5.28 | 8.8 | 10.4 | 311.6 | 538 | 749,000 |
  | São Paulo, High | 5.05 | 8.6 | 10.2 | 298.6 | 627 | 521,000 |

## Barcelona: dry hillsides near the sea (`barcelona-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py barcelona`): 4,661 m in the game against 4,657 m for
  the real lap, clockwise, fourteen corners. The map file holds many layouts that share the same asphalt: the lap is
  seven ways joined end to end (the current one, with the two fast right-handers at the end and no slow chicane), and
  the shorter laps, the old chicane, the bikes' long-lap loop and the kart, junior and dirt tracks are left out. The
  pit lane is three more ways, kept as an `extra`. The start line is on the main straight in front of the pits, about
  690 m before Turn 1.
- **Hills:** `elevation` in `barcelona.js` gives about 28 m between the lowest point (the foot of The Climb) and the highest
  (the crest at Turn 9): gently down the main straight, up through Turn 3 to Turn 4, down to the hairpin, up The Climb,
  and down again through the last part of the lap. No circuit's cars or grip were touched, and the surfaces are the
  ones every circuit has (gravel at the slower corners, asphalt outside the last one).
- **The land** is made the way Hungary's is: one grid that follows the road's height near the road and becomes rolling
  country further out, falling away to the south. It is two meshes that share their points: dry grass (the grass
  picture, tinted ochre, with paler and redder patches painted on the points) and the bare soil of the plots (the sand
  picture, tinted red-brown under vines, paler under olives, red where ploughed, straw where cut). The ground is always
  below the road (`land.mjs`: highest spot 0.14 m under it).
- **Vineyards and olive groves** are whole straight-edged plots: each is the biggest clean rectangle of grid squares
  that fits its block, as Hungary's fields are, so no edge is stepped. A vineyard is rows of upright strips of leaves
  3.5 m apart, standing on the ground and following it, all of them ONE mesh with one small picture painted in code
  (each row has two faces so both sides are lit alike, and the picture's see-through parts are leaf-coloured so far
  rows stay green). An olive grove is the bush picture on a 10 m grid. The nearest crop is 70 m from a wall.
- **Umbrella pines** are a new painted tree picture (`umbrella` in `TREE_TYPES`, `paintUmbrellas` in `scenery.js`):
  a tall bare trunk under a wide, flat-bottomed crown. This is the only change to a shared file, and it only adds:
  pictures of Hungary, Australia and Spa taken before and after it are the same in every pixel. A few slim trees
  stand among the pines, and the olives and the low scrub are one set of instances.
- **Plain shapes, nothing named:** the main grandstand opposite the pits (eight stands in a row) and ten more round
  the lap, two grass terraces with a crowd, the pit building with its long roof and the race-control tower on it, a
  tall control tower of boxes at the far end of the pits, a town of red-roofed houses with a church tower on a hill
  beyond The Climb, and a few farms.
- **The horizon:** far blue hills, nearer dry ones, and a flat band of sea in the haze to the south. The sky is the
  clear one Monaco, São Paulo, Hungary and Canada use.
- **Names:** the corners go by their numbers, with plain words for the rest (Main Straight, The Climb, Back Straight).
  Several of the map's ways carry companies' names; none is kept (`keep_names: False`) and none is anywhere in the game.
- **Cost:** no more than the heaviest day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, one run each, all on the same day). The lap folds back on itself, so the
  circuit sets `roadFar: 1000` as Suzuka and Spa do; only the main straight, Turn 14 and the pit wall have a catch
  fence, and only the three big stops have tyre walls.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Barcelona, Medium | 2.91 | 5.4 | 7.2 | 163.5 | 296 | 414,000 |
  | Suzuka, Medium | 3.07 | 5.8 | 7.3 | 170.7 | 340 | 402,000 |
  | Barcelona, High | 5.15 | 8.9 | 10.6 | 301.5 | 564 | 755,000 |
  | Suzuka, High | 5.22 | 8.9 | 10.4 | 311.6 | 538 | 749,000 |
  | Canada, High | 5.33 | 9.0 | 10.3 | 309.0 | 582 | 613,000 |

## China: the marsh, the lake and the two wings (`china-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py china`): 5,451 m in the game against 5,451 m for the
  real lap, clockwise, sixteen corners. It is one closed way. The map file also holds a kart track and the short links
  that make the shorter layouts, which are left out; the pit entry and the pit lane are two more ways, joined and kept
  as an `extra`. The start line is on the main straight in front of the pits, about 400 m before Turn 1.
- **The shape:** Turns 1 and 2 are The Snail, a right-hander that goes round for nearly three quarters of a circle and
  gets tighter all the way, then flicks left through Turns 3 and 4. Turn 6 is a hairpin, Turns 7 and 8 are fast, and
  Turns 11 to 13 are a second, smaller snail that opens out on to the Back Straight, about 1.2 km long, which ends in
  the Turn 14 hairpin. `window.__mapView = true` in a race lays the OpenStreetMap outline over the game's track from
  above: they agree all the way round.
- **Flat:** the place is drained marshland. `elevation` in `china.js` gives a rise of 5 m round The Snail and two
  rises of about 2 m; the rest is level. No circuit's cars or grip were touched, and the surfaces are the ones every
  circuit has: wide asphalt run-off at the fast corners and the hairpins, gravel at the slow ones.
- **The land** is one grid of 12 m squares, level with the road beside it (never above it: `land.mjs` checks every
  point) and a little lower further out. It is two meshes that share their points: the lawn, and the soil of the
  fields, which are the largest clean rectangles that fit, as in Hungary and Barcelona, so no field has a stepped edge.
- **Water** is one flat sheet lying under the land, which dips below it. Where the land dips is worked out as a
  distance to the nearest bank (as Canada's river is), so the banks are smooth, straight slopes at any angle:
  - **the lake** behind the pits, with three rows of small **pavilions on stilts** joined by walkways;
  - **two long straight waters** beside the Back Straight and the short straight before Turn 11, 40 m wide;
  - **canals** that run along the grid's own lines, north to south and east to west, with little footbridges;
  - **ponds**, and **reed beds** along some stretches of bank (one set of crossed cards, one thing to draw).
  The ground stays level for 18 m beyond every wall and the water's edge is at least 19 m beyond that, so no car
  can reach it.
- **The main grandstand** stands along the left of the main straight: a lower tier, a hall behind it and a much
  taller upper tier with a crowd, under ten round, leaf-shaped roofs on masts. Its seats, glass and crowd are three
  things to draw.
- **The two wings** are roofs with a lens-shaped section, 34 m front to back, that cross the track on glass towers at
  each end of the main straight. Their undersides are 26.5 m above the road. The chase, bonnet and cockpit cameras
  pass far below; the helicopter's camera flies at 21 m here (`heliHeight`) so that it passes under them too.
- **Plain shapes, nothing named:** the pit building (five blocks) with its tower, grandstands at The Snail, Turns 6,
  8, 11 and 13 and four round the Turn 14 hairpin, estates of apartment towers and rows of low houses beyond the
  canals, and lorries in the paddock.
- **Trees:** rows of young trees along the straights, the canals and the far banks, and a few older clumps. They are
  the round and slim trees other circuits use, set small. None stands between the road and the water beside it.
- **The horizon:** a skyline of tower blocks in the haze, flat fields and lines of trees. The sky is the clear one
  Monaco uses, made paler, with more haze than at any other day circuit.
- **Names:** the corners go by their numbers, with plain words for the rest (Main Straight, Back Straight, The
  Snail). No name from the map is kept (`keep_names: False`).
- **No shared file's drawing code was changed.** China is only added to the lists (`circuits/index.js`, `sponsors.js`,
  `sw.js`, `tools/build_circuit.py`).
- **Cost:** no more than the heaviest day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, one run each, all on the same day). The lap folds back on itself, so the
  circuit sets `roadFar: 1000` as Suzuka, Spa and Barcelona do.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | China, Medium | 2.83 | 5.3 | 7.0 | 163.6 | 299 | 349,000 |
  | Canada, Medium | 2.85 | 5.3 | 6.7 | 158.9 | 276 | 348,000 |
  | Suzuka, Medium | 2.94 | 5.5 | 7.1 | 170.7 | 340 | 402,000 |
  | China, High | 4.96 | 8.7 | 10.1 | 302.9 | 535 | 577,000 |
  | Barcelona, High | 4.79 | 8.3 | 10.0 | 301.5 | 564 | 755,000 |
  | Suzuka, High | 4.96 | 8.5 | 10.0 | 311.6 | 538 | 749,000 |
  | Canada, High | 5.04 | 8.6 | 9.8 | 309.0 | 582 | 613,000 |

  (A second run of China on High gave 4.94, 8.6 and 10.2 ms: the last tenth of a millisecond is noise.)

## Austin: the hill, the stripes and the tower (`austin-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py austin`): 5,498 m in the game against 5,513 m for the
  real lap, **anticlockwise**, twenty corners. The map has a way for each corner and for the straights between them:
  thirty ways joined end to end. The map file also holds a kart track, the links of the shorter layouts and a
  long-lap lane, which are left out; the pit lane is one more way, kept as an `extra`. The start line is on the main
  straight in front of the pits, about 430 m before Turn 1. The pits are on the driver's left.
- **The shape:** the main straight, the tight left of Turn 1, the fast right of Turn 2, The Esses (Turns 3 to 6), Turns
  7 to 10, the hairpin at Turn 11, the Back Straight (over a kilometre), the slow left of Turn 12, The Stadium (Turns 12
  to 15), the long right of Turns 16 to 18, and Turns 19 and 20. `window.__mapView = true` in a race lays the
  OpenStreetMap outline over the game's track from above: they agree all the way round.
- **The hill:** `elevation` in `austin.js` gives about 40 m between the lowest point (Turn 20) and the highest (Turn
  1). The main straight rises gently past the pits and then climbs about 30 m in its last 300 m to Turn 1 at the
  very top. From there the road falls through Turn 2 and The Esses, rises
  to a crest at Turn 9, dips along the Back Straight and is nearly level through The Stadium. The heights only
  change what you see: a car's speed and grip take no notice of a slope (they never have, on any circuit), so the
  rivals and a child holding GO climb the hill as they would a flat road. No circuit's cars or grip were touched,
  and the surfaces are the ones every circuit has.
- **The land** is one grid of 12 m squares that takes its heights from the road, so the hill at Turn 1 is a real hill
  with the country falling away on every side. Beside the road it is level with it (never above it: `land.mjs` checks
  every point). It is two meshes that share their points: the dry grass, and the pale gravel of the car parks.
- **The striped run-off:** every asphalt apron (Turns 1, 2, 3, 5, 7, 9, 11, 12, 14, 15, 16 to 18, 19 and 20) is painted
  in bands of red, white and blue that run along beside the road. It is paint only: one mesh, a hair above the
  asphalt that `track.js` lays there as at every circuit, so it drives exactly as plain asphalt run-off does. The
  rights of The Esses, Turn 8 and Turn 13 have gravel.
- **The tower** stands inside the long right of Turns 16 to 18, about 100 m from the road: a slim lift shaft in a
  ring of eight white tubes, 75 m tall, with a glass look-out room near the top. A canopy of nine red ribs sweeps
  down its back and flares out into a roof over the stage of an **open-air theatre**, a fan of ten lawn terraces
  with pale stone walls. The tower, the canopy, the stage and the terraces are one thing to draw. It is a plain
  shape and carries no name or sign. No camera goes near it, so `heliHeight` is the usual 34 m.
- **The car parks** are three fields well away from the track. Each is cut into blocks, and each block is the largest clean rectangle that fits, as the
  fields are in Hungary, Barcelona and China, so no car park has a stepped edge. Cars and pick-up trucks stand in
  facing rows with lanes between; each field's cars are one thing to draw, and are not drawn from far away.
- **The ranch** stands in open country away from the road: a red barn with a tin roof, a silo, a white house, two sheds, a wind
  pump, and a fenced paddock with long-horned cattle (boxes). Smaller farmsteads stand further out. **Cattle fences**
  (two rails on posts) run in long straight lines over the open country outside the lap, and **limestone** shows as
  pale patches in the grass and low ledges. The ranch, the fences and the rocks are one thing to draw.
- **Plain shapes, nothing named:** the pit building (on the left) with its control tower, the main
  grandstand along the right of the straight, three stands on the hilltop round Turn 1, seven round The Stadium, and
  others at Turns 2, 5, 11, 16 to 18, 19 and 20, with red or blue roofs.
- **Trees and cactus:** live oaks alone and in clumps (the round tree other circuits use, tinted olive), mesquite and
  low scrub (the two bushes), and clumps of prickly pear (upright pads with gaps between them), column cactus with two arms, and yucca: crossed cards cut from one small picture painted
  in code, all one thing to draw. No tree picture or other shared file was added to.
- **The horizon:** low golden rises dotted with oaks, flat to the edge of the sky, under the clear sky Monaco uses,
  made bluer, with a few small clouds.
- **Names:** the corners go by their numbers, with plain words for the rest (Main Straight, Back Straight, The Esses,
  The Stadium). No name from the map is kept (`keep_names: False`): some of the map's ways carry a company's or a
  series' name. The circuit's id is `austin`, so that other circuits in the same country can have ids of their own.
- **No shared file's drawing code was changed.** Austin is only added to the lists (`circuits/index.js`,
  `sponsors.js`, `sw.js`, `tools/build_circuit.py`).
- **Cost:** no more than the heaviest day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, one run each, all on the same day). The lap folds back on itself, so the
  circuit sets `roadFar: 1000` as Suzuka, Spa, Barcelona and China do.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Austin, Medium | 2.65 | 5.1 | 6.8 | 152.2 | 271 | 399,000 |
  | China, Medium | 2.80 | 5.2 | 6.9 | 163.6 | 299 | 349,000 |
  | Canada, Medium | 2.83 | 5.2 | 6.4 | 158.9 | 276 | 348,000 |
  | Suzuka, Medium | 2.92 | 5.5 | 7.1 | 170.7 | 340 | 402,000 |
  | Austin, High | 4.47 | 7.6 | 9.4 | 262.5 | 601 | 691,000 |
  | China, High | 4.84 | 8.4 | 9.8 | 302.9 | 535 | 577,000 |
  | Suzuka, High | 4.94 | 8.4 | 9.9 | 311.6 | 538 | 749,000 |
  | Canada, High | 5.08 | 8.6 | 10.3 | 309.0 | 582 | 613,000 |

  (The most in any one frame on High, 601, is a little above Canada's 582. It is eight frames at the first corner of
  the race, when all eleven cars are close together on the hilltop and each is drawn in full, in the picture and in
  the reflections: the cars are about 340 of those 601, and the scenery about 80. A second run later the same day,
  with the computer busier, gave Austin 3.29 ms on Medium against Suzuka's 3.45, and 5.22 ms on High against
  Canada's 5.94.)

## Mexico City: the park, the lake and The Stadium (`mexico-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py mexico`): 4,303 m in the game against 4,304 m for the
  real lap, **clockwise**, seventeen corners. The map's 'circuit' relation lists the ways of the lap in order; the
  old full final curve, the short layouts' links and a dirt track are in the same map file and are left out; the two
  pit lane ways are joined and kept as an `extra`. The start line is on the main straight in front of the pits,
  about 1,050 m before Turn 1. The pits are on the driver's right.
- **The shape:** the very long Main Straight, the tight right, left, right of Turns 1 to 3, the Lake Straight, Turns
  4 and 5, the hairpin at Turn 6, Turn 7, The Esses (Turns 8 to 11), the Back Straight, the right of Turn 12 into The
  Stadium, the slow twists of Turns 13 to 16 on its floor, and the long right of Turn 17 back on to the Main
  Straight. `window.__mapView = true` in a race lays the OpenStreetMap outline over the game's track from above:
  they agree all the way round.
- **Flat.** `elevation` gives under two metres between the lowest and highest points. The last corner is level: the
  game has no banked road. The height above the sea is only something to see and to read about: the cars, their
  grip and the surfaces are exactly as at every other circuit.
- **The land** is one grid of 12 m squares, level with the road beside it (never above it: `land.mjs` checks every
  point). It is two meshes that share their points: the park's grass, and the city's pale ground. The **park** is
  one rectangle of whole squares, so its edge is dead straight; it is also a whole number of the city's street
  blocks each way (84 m by 60 m, which are 7 by 5 squares), so the streets meet the park's edge squarely.
- **The rowing lake** lies along the left of the Lake Straight, from before Turn 1 to just short of Turn 6: about 800 m
  long and 70 m wide. It is a hollow in the grid whose banks are one steady slope from a distance-to-the-shore
  table (as Canada's basin and China's lake are), with one sheet of water in it, so the water's edge is four
  straight lines. On it are six lanes marked by lines of white buoys (every fifth one red), racing boats with their
  crews and oars, a judges' tower at the finish and a boathouse with a jetty at each end: plain boxes, in the same
  mesh as everything else that is built.
- **The Stadium** is a round bowl about 290 m across, in two tiers, 29 m tall. The ring is made in 72 pieces; a piece
  is left out wherever the road, its run-off or the pit lane comes within a metre or so of where it would stand
  (worked out from the track itself), which opens the gaps the road drives in and out through. Each piece has a
  front wall, the lower tier, a walkway, the upper tier and a tall wall round the back with a band of colour along
  its top (and, on its outside, a dark plinth, two dark bands of openings and a pale pillar at every piece's edge),
  and a flag on every third. All of that is in the one mesh of built things. **The crowd** is one more
  mesh for the whole bowl: a block of people on each tier of each piece, all showing parts of one small picture of
  rows of heads and shoulders drawn in code, each block tinted its own bright colour. That is two things to draw
  for a bowl of about a hundred blocks of crowd. On the lawn inside are a football pitch and a winners' stage.
- **The podium** is in The Stadium: `podiumAt: 3628` in `mexico.js` puts the three steps on the road there, with the
  tiers of crowd behind them. This is the one change to a shared file's code: in `race.js`, `podiumScene` reads
  `TRACK.podiumAt ?? PODIUM_D`. No other circuit sets it, so every other circuit's ceremony is where it always was
  (pictures of Austin's, China's and Suzuka's from before and after are the same).
- **The city** begins at the park's edge and goes on to 260 m beyond the edge of the grid: flat-roofed houses in
  terracotta, ochre, cream, pink, turquoise and other warm colours, two rows back to back in each street block,
  each its own width, depth and height, some with a water tank on the roof; further out, six bigger blocks to a
  street block. Each side of the park's houses is one thing to draw. A few taller slabs of flats with rows of
  windows stand among them. Beyond that the city carries on in the painted horizon.
- **Plain shapes, nothing named:** the pit building (on the right) with its control tower, the main grandstand in
  six parts along the left of the straight, more stands beside the run down to Turn 1 and round the outside of
  it, and others at Turns 3, 5, 6, The Esses, the way in to The Stadium and the last corner, with green, red or
  pink roofs.
- **Trees:** tall gum trees, round leafy trees and darker slim ones, in rows behind the barriers, in clumps across
  the lawns and thick along the park's edge; about one in six is the round tree tinted purple, for the trees in
  blossom. Football pitches (one picture, drawn in code, laid on the ground) stand in the open parts of the park.
  No tree picture or other shared file was added to.
- **The horizon:** two volcanoes with snow on their tops, one long and jagged, one a tall cone, to the east and
  south-east, straight ahead as you drive down the Main Straight; lower blue mountains all the way round the
  valley; dry brown hills; and the city. The sky is the clear one Monaco uses, made a deeper blue, with only a thin
  pale haze low down. The sun is in the south-west (the `park` theme), so the sky over the volcanoes is at its bluest.
- **Names:** the corners go by their numbers, with plain words for the rest (Main Straight, Lake Straight, The
  Esses, Back Straight, The Stadium). No name from the map is kept (`keep_names: False`): the map's ways carry
  people's names. The circuit's id is `mexico`.
- **Shared files:** besides the lists (`circuits/index.js`, `sponsors.js`, `sw.js`, `tools/build_circuit.py`) only
  the `podiumAt` line in `race.js` described above.
- **Cost:** no more than the heaviest day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, all on the same day; Mexico City's two rows measured again after the last
  changes to its sky, lake and Stadium). The lap folds back on itself, so the circuit sets
  `roadFar: 1000` as Suzuka, Spa, Barcelona, China and Austin do.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Mexico City, Medium | 2.70 | 5.1 | 6.6 | 153.2 | 249 | 417,000 |
  | Canada, Medium | 2.77 | 5.2 | 6.5 | 154.3 | 275 | 345,000 |
  | Suzuka, Medium | 2.85 | 5.4 | 6.9 | 168.8 | 348 | 400,000 |
  | Mexico City, High | 4.48 | 8.4 | 10.0 | 265.9 | 539 | 755,000 |
  | Suzuka, High | 5.07 | 8.7 | 10.4 | 311.7 | 556 | 749,000 |
  | Canada, High | 5.12 | 8.9 | 10.2 | 305.7 | 578 | 611,000 |

## Miami: the stadium, The Marina and the raised road (`miami-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py miami`): 5,408 m in the game against 5,412 m for the
  real lap, **anticlockwise**, nineteen corners. The map file has eleven ways: seven make the lap, in the order the
  cars drive them; three short links that cut parts of the lap off are left out; the pit lane is kept as an
  `extra`. The start line is on the main straight in front of the pits, about 290 m before Turn 1. The pits are on
  the driver's right, on the stadium's side.
- **The shape:** the Main Straight; the right of Turn 1; Turns 2 and 3 and the long Stadium Curve; Turns 4, 5 and
  6; the long left of Turns 7 and 8 round The Marina at the western end; Palm Straight; Turn 9 and the long, gentle
  Turn 10; the hard stop for the left of Turn 11 at the eastern end; Turns 12 and 13; The Chicane (Turns 14 and 15,
  each only about 14 m in radius, the slowest corners of the lap) and Turn 16; the Back Straight, about 1.3 km of
  it; the hairpin at Turn 17; and Turns 18 and 19 back on to the Main Straight. `window.__mapView = true` in a
  race lays the OpenStreetMap outline over the game's track from above: they agree all the way round.
- **Flat.** `elevation` gives a rise of a metre and a half through Turns 13 to 15 and nothing else. The road goes
  UNDER the raised motorway; nothing in the game is driven over.
- **A street circuit's edges, without the squeeze.** `runoff` gives four metres of asphalt, then concrete blocks
  with a catch fence on top, all the way round (wider asphalt at the big stops for Turns 1, 11 and 17 and outside
  the other corners). It does not set `tightWalls`, so the sponsors' banners are on the walls of the straights as
  at any circuit, and the rivals drive it as they drive any wide circuit. There are no tyre stacks. On the inside
  of each corner of The Chicane the wall comes in to under three metres from the road: the corners are so tight that
  a wall four metres back would fold over itself. Nothing about the cars, their grip or the surfaces is new:
  asphalt, kerbs and concrete only.
- **The land** is one grid of 12 m squares, level with the road beside it (never above it: `land.mjs` checks every
  point). It is three meshes that share their points: the site's lawn, the car parks, and the town's pale ground.
  The **site** is one rectangle of whole squares, and a whole number of the town's street blocks each way, so its
  edge is dead straight and the streets meet it squarely.
- **The car parks.** The site is cut into blocks of squares with a strip of lawn left between them. In each block
  the car park is the biggest clean rectangle of squares that keeps clear of the road, the stadium, The Marina, the
  beach club and the motorway (Austin's method), and is a whole number of double rows of bays deep, so no car park
  has a stepped edge and the painted bays (one small picture drawn in code, repeated) start and finish at its
  edges. The parked cars are low boxes in the bays, fuller near the stadium; all of them, with the town, are ONE
  thing to draw.
- **The stadium** stands inside the lap beside the pits: an oval bowl about 240 m long and 200 m wide, in 64
  pieces, with two tiers of seats in blocks of bright colours, an outside wall with pillars, dark bands of openings
  and a band of colour, a paved plaza with a ring of palms, and a white canopy roof ring 40 m up, hung from four
  tall masts by cables. Inside is a field of mown stripes with white lines and a coloured zone at each end.
  Nothing on it is lettered or badged.
- **The Marina** is two rectangles of flat blue paint beside Turns 6 to 8 (each made a little smaller if a wall
  turns out to be too close), with pale streaks for ripples, a boardwalk all round, jetties, and white motor
  yachts in rows: a hull with a band of colour and a pointed bow, a cabin with dark windows, a second cabin on the
  bigger ones, a mast and a little flag. It is only paint: the cars never drive on it and it is not a surface.
  Beach huts stand beside the boardwalk only where the road is a good way off, and no palms are planted between
  the road and the boats, so you see them as you drive past.
- **The beach club** is inside the eastern end of the lap: a rectangle of sand with a swimming pool, rows of beach
  huts with striped roofs, and sunshades with sunbeds. The two big stands at the stop for Turn 11 look over it.
- **The raised motorway** runs north to south across the eastern end: a concrete deck 17 m wide with a dark top,
  a low wall along each edge, cars and lorries on it, and a leg every 34 m. Its underside is 10.4 m above the
  ground, well above every camera (`heliHeight: 34` keeps the helicopter view above its top). It was 8.4 m at
  first, but a replay's trackside camera at the start of the Back Straight stands 8.2 m up, right under the deck,
  and looked out from inside it; now it is 2.2 m below. The lap passes
  under it twice, between Turns 13 and 14 and at the start of the Back Straight; a leg is left out wherever the
  road, its run-off or the pit lane is close, worked out from the track itself.
- **Palms** are the game's own painted palm (`SC.plantTrees`, type `palm`, as Bahrain and Qatar use): about 3,400 of
  them, all one thing to draw, in rows behind the barriers, in a ring round the stadium, round the beach club and
  the car parks, and in the town's streets.
- **Everything built** (the bowl, the yachts, the huts, the motorway and its traffic) is plain boxes and flat
  pieces in one mesh; everything painted flat on the ground (the field, the water, the sand, the pool) is one
  more. The grandstands are all baked into one group (`buildStands` with a reach of 2,800 m), because on this
  small, flat site most of them are in view from everywhere.
- **The sky** is the clear one Monaco uses, made more vivid (`skySat`), with the sun high, a few puffy clouds, a low
  skyline all round and a group of tall towers to the south.
- **Names:** the corners go by their numbers, with plain words for the rest (Main Straight, Stadium Curve, The
  Marina, Palm Straight, The Chicane, Back Straight). No name from the map is kept (`keep_names: False`): one of
  the map's ways carries the venue's name. The circuit's id is `miami`; its title is "Miami Stadium Circuit".
- **Shared files:** only the lists (`circuits/index.js`, `sponsors.js`, `sw.js`, `tools/build_circuit.py`), two
  lines of the Credits screen in `app.js` and a comment in `season.js`. No shared scenery, track or race code was
  touched, so every other circuit is drawn exactly as before. The podium is the usual one by the pits.
- **Cost:** no more than the heaviest day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, all measured one after another on the same day, after the last change to
  how Miami looks). Most of what is drawn in Miami's busiest frame is the pack of cars seen in the reflections
  just after the start, not the scenery. Miami draws fewer things than the others but more triangles (the parked
  cars, the town and the palms are big single meshes that are always drawn): the work each frame is still less.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Miami, Medium | 2.59 | 5.2 | 6.8 | 140.1 | 283 | 560,000 |
  | Canada, Medium | 2.94 | 5.5 | 6.9 | 155.0 | 275 | 346,000 |
  | Suzuka, Medium | 3.06 | 5.9 | 7.4 | 169.3 | 343 | 400,000 |
  | Miami, High | 4.55 | 8.2 | 10.2 | 245.8 | 579 | 1,146,000 |
  | Mexico City, High | 4.88 | 9.1 | 11.0 | 278.8 | 539 | 763,000 |
  | Suzuka, High | 5.18 | 9.0 | 10.5 | 312.1 | 556 | 749,000 |
  | Canada, High | 5.29 | 9.0 | 10.7 | 307.8 | 578 | 612,000 |

## Abu Dhabi: The Hotel over the track and The Marina (`abudhabi-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py abudhabi`): 5,285 m in the game against 5,281 m for
  the real lap, sixteen corners, raced anticlockwise. Only today's lap is used: the map also holds older pieces of
  road, a second pit lane and a kart track, which are left out. The pit lane is the one beside the Main Straight (the
  map's goes on into a tunnel under Turn 1: here it simply rejoins before the corner). The island is flat: the lap
  rises 2.5 m to the hairpin and comes down again along the Back Straight.
- **Nightfall.** The circuit is always raced at night (`time: 'night'`), with the night sky the other night circuits
  use, tinted deep blue, and an orange haze low on the horizon all round (`haze`, `hazeTop`). The lighting is the
  cheap kind (see Jeddah): no extra lights, the floodlight "sun" high overhead, and windows and lamps that simply
  glow. The desert, the floodlight masts (in facing pairs every 60 m) and the palms are `desert.js`'s, as at Bahrain
  and Qatar; the sand is lit near the road and fades to dusk away from it.
- **The sea and The Marina** are made by lowering whole squares of the desert's 12 m grid to the seabed, so every
  shore is a dead straight line (no stair-steps), and laying one big sheet of dark, glassy water over it all (the
  same material as Jeddah's sea). The sea is open to the east; to the south is a strait with the mainland beyond.
  The Marina is a basin with an arm, beside the last part of the lap: a paved walkway (five flat slabs, which also
  cover the sloping squares at the water's edge), a lamp every 15 m with its light lying on the water, pontoons,
  and about two hundred white motor yachts (plain boxes with a pointed bow, a band of colour and lit cabin windows).
  The cars never drive on or near the water: the surfaces are the usual ones.
- **The Hotel** stands across the short straight between Turns 13 and 14: two long halves with rounded ends, nine
  floors of dark glass with lit windows, joined by a bridge of three floors whose underside is 15 m above the road
  (the replay's trackside cameras stand 8 m up; the helicopter camera flies at 58 m here, `heliHeight`, above the
  roof's 39 m crest). Over it all is one curved sheet with a picture of diamonds drawn on a canvas, cut out where
  the picture is clear; its material glows, and `update()` turns its colour once round every 34 seconds. That is
  one thing to draw, and no lights.
- **Everything else built** (the yachts, the walkway, the hotel's walls, the canopies over the grandstands, the wave
  roof over the pits, the paddock, the dome, the far towers, the bridge over the strait, the masts) is plain boxes and
  flat pieces in two meshes: one lit like everything else, one that glows. A third small one is the lamps' light on
  the water. The grandstands are the shared ones without their steel roofs, baked together in groups.
- **Names:** the corners go by their numbers, with plain words for the rest (Main Straight, Back Straight, The
  Marina, The Hotel). No name from the map is kept (`keep_names: False`). The circuit's id is `abudhabi`; its title
  is "Abu Dhabi Marina Circuit". Nothing is written on any building and there are no real logos.
- **Shared files:** only the lists (`circuits/index.js`, `sponsors.js`, `worldmap.js`, `sw.js`,
  `tools/build_circuit.py`), one line of the Credits screen in `app.js` and comments in `season.js` and
  `style.css`. No shared scenery, track or race code was touched, so every other circuit is drawn exactly as before.
- **Cost:** no more than the heaviest night circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, all measured one after another in the same sitting, after the last change
  to how Abu Dhabi looks). It draws fewer things each frame than Jeddah or Singapore, in less time, on average and
  at the peaks; it has more triangles than they do (the palms, the yachts and the desert are big single meshes),
  about as many as Bahrain and Qatar.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Abu Dhabi, Medium | 3.08 | 5.7 | 7.2 | 157.4 | 297 | 378,000 |
  | Jeddah, Medium | 3.42 | 6.1 | 7.5 | 193.1 | 303 | 277,000 |
  | Singapore, Medium | 3.50 | 6.2 | 7.8 | 188.5 | 332 | 253,000 |
  | Abu Dhabi, High | 5.22 | 9.2 | 10.7 | 285.0 | 524 | 654,000 |
  | Singapore, High | 5.87 | 9.5 | 11.1 | 352.2 | 629 | 453,000 |
  | Jeddah, High | 5.97 | 9.9 | 11.6 | 339.7 | 635 | 465,000 |

## Baku: the old town, The Castle Section and the seafront (`baku-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py baku`): 5,968 m in the game against 6,003 m for the
  real lap, **anticlockwise**, twenty corners. The map file has the circuit as a relation; its ways are joined up
  in the order the cars drive them and the mapped pit lane is kept as an `extra`. The start line is on the long
  seafront straight, about 190 m before Turn 1. `window.__mapView = true` in a race lays the OpenStreetMap outline
  over the game's track from above: they agree all the way round.
- **The shape:** the hard stop for the left of Turn 1; Turn 2 on to The Boulevard, about 800 m between grand stone
  buildings; Turns 3 and 4; Turns 5 and 6; a wide avenue to the tight right of Turn 7; The Castle Section, Turns 8
  to 11, left, right, left, right between the old town's wall and the houses, climbing all the way; Turn 12 and
  the long run up the hill beside the wall; Turns 13 and 14 at the top; down through Turn 15 and the left of Turn
  16 on to the seafront; the kinks of Turns 17 to 20, taken flat out; and the Seafront Straight back to the line.
  From Turn 16 to Turn 1 is about 2.1 km with no braking.
- **The avenue used twice.** Between Turn 6 and Turn 7 the lap goes up one side of a wide avenue, and the flat-out
  run after Turn 19 comes back down the other side, only ten to twelve metres away. The two roads share the wall
  down the middle, so both are narrower there (7.8 m and 9.2 m against 13 m elsewhere) and there is no escape road
  on the outside of Turn 7. The pavement, the trees and the buildings all keep out of the gap (`room()` in the
  scenery file measures it).
- **The Castle Section** is 8.4 m wide at its narrowest (the real road is about 7.5 m), with the walls 0.6 m from
  the edge of the road. `tightWalls` is on, so the chase camera stays between the walls and the rivals queue
  instead of barging. The old town's wall is real geometry on the driver's left from Turn 7 to Turn 14: straight
  lengths of stone with battlements, a square tower every so often, and a round tower at the apex of Turn 8.
- **Heights** are set by hand in `elevation` (the map carries none): the seafront and the modern city are level at
  4 m above the sea; the road climbs to 26 m at the top of the old town and comes down again to Turn 16. The land
  is a grid of 12 m squares that slopes between the roads' heights, rises a little more inside the old town and
  climbs to 56 m in the west for the hill of the three glass towers. It is always at least 0.35 m below the road
  (`tools/test`'s land check: no spot above the road anywhere).
- **The sea** is one flat sheet to the horizon, with the haze's colour at the far edge. The shore is two straight
  lines that meet at a corner (no steps): a promenade 24 m wide with a sea wall and a row of palms, then the
  park's lawns and plane trees up to the road. Cars never drive on water: the nearest water is more than 40 m
  from any wall.
- **The buildings** are all drawn in code from one painted sheet of fronts (arcades, arched windows, tall windows,
  attics, glass, plain stone): grand stone blocks along the streets in pieces of 500 m of lap, the old town's
  houses, a paler city behind them, and a long palace-like block behind the paddock. The three glass towers are
  lofted rings of glass, each a different height and leaning a different way. Nothing has a name or a logo on it.
  Everything is merged: the old town's stone is one mesh, its houses another, the towers one, the trees a few
  instanced meshes.
- **The pits** are on the driver's left on the Seafront Straight, with the paddock and the podium behind them;
  the pit box for 5-lap and 10-lap races is 36 m past the line. The mapped pit lane lies inside the game's road
  width, so it is drawn as paddock apron.
- **Names:** the corners go by their numbers, with plain words for the rest (The Boulevard, The Castle Section,
  The Old Town, Seafront Straight). No name from the map is kept (`keep_names: False`). The circuit's id is
  `baku`; its title is "Baku City Streets".
- **Shared files:** only the lists (`circuits/index.js`, `sponsors.js`, `sw.js`, `worldmap.js`,
  `tools/build_circuit.py`), two lines of the Credits screen in `app.js` and a comment in `season.js`. No shared
  scenery, track or race code was touched, so every other circuit is drawn exactly as before (`build_circuit.py`
  gives byte-for-byte the same files for Monaco, Singapore and Miami as before). The podium is the usual one by
  the pits.
- **Cost:** no more than the heaviest street circuit, Singapore (`drawn.mjs` with `PERF=1`: the first 85 seconds
  of a race, 11 cars, the processor slowed four times, all measured one after another in the same run, after the
  last change to how Baku looks). Baku has more triangles than the other street circuits (the city is a few big
  meshes) but fewer things to draw than Singapore, and the work each frame is less.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Baku, Medium | 2.98 | 5.5 | 6.8 | 162.2 | 282 | 362,000 |
  | Las Vegas, Medium | 2.93 | 5.5 | 6.9 | 160.2 | 280 | 212,000 |
  | Monaco, Medium | 2.90 | 5.5 | 7.0 | 170.5 | 289 | 347,000 |
  | Singapore, Medium | 3.29 | 5.9 | 7.3 | 184.7 | 338 | 250,000 |
  | Baku, High | 5.40 | 8.9 | 10.2 | 326.4 | 546 | 704,000 |
  | Las Vegas, High | 5.33 | 8.9 | 10.8 | 306.9 | 569 | 373,000 |
  | Monaco, High | 5.21 | 8.8 | 10.8 | 323.1 | 582 | 590,000 |
  | Singapore, High | 5.67 | 9.5 | 11.1 | 336.9 | 628 | 443,000 |

  Over a whole lap of Baku (the first 130 seconds, so that the seafront is counted too) against the same 130
  seconds at Singapore: High 5.20 ms and 305 things a frame against 5.20 ms and 300; Medium 2.93 ms and 164
  against 3.18 ms and 176. The busiest frame is the same as above.
- **Checked:** a race, a time trial, qualifying and a 5-lap race with a pit stop all finish; in seeded races of 3,
  5 and 10 laps every rival finishes and nobody is left behind in The Castle Section; a driver who only steers
  (with the driving help) and one who never lifts both lap without getting stuck; memory is flat over twelve
  races alternating Baku and Monaco; it plays offline.

## The Netherlands: the dunes, the beach and the orange grandstands (`netherlands-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py netherlands`): 4,259 m in the game against 4,259 m
  for the real lap, **clockwise**, fourteen corners. The map file has the lap as twenty-four short ways, joined up
  in the order the cars drive them; the kart track, the old layouts and the service roads are left out, and the
  mapped pit lane is kept as an `extra`. The start line is on the main straight, about 190 m before Turn 1 (far
  enough along that the pit building is clear of Turn 3, which comes back to within 43 m of the straight).
  `window.__mapView = true` in a race lays the OpenStreetMap outline over the game's track from above: they agree
  all the way round.
- **The shape:** the right-hand hairpin of Turn 1; a quick right at Turn 2; Turn 3, The Banked Hairpin, a
  left-hander that climbs round a dune; over the top of the dunes at Turn 4 and down through Turns 5 and 6 to the
  fast right of Turn 7; Turn 8 at the lowest part of the lap; the tight Turns 9 and 10 back up the hill; a curving
  back straight down to the chicane, Turns 11 and 12; Turn 13; and Turn 14, The Final Bend, a long right on to the
  main straight.
- **The two banked corners are flat in the game.** At the real place Turn 3 and Turn 14 are steeply banked. Here
  they keep their real shape and their real climb, but the road is level from side to side like every other road
  in the game: no road-building, grip or physics code was changed. Scenery marks them out instead: a tall concrete
  wall with an orange band and a white top goes round the outside of each, just behind the barrier, with
  grandstands behind it. Rivals and child-like drivers (steering only with the driving help, flat out all the way)
  take both without leaving the road.
- **Heights** are set by hand in `elevation` (the map carries none): from 3 m above the sea at Turn 8 to 15.5 m at
  the top of the dunes after Turn 3, and 14.5 m at Turn 10. The land is ONE grid of 12 m squares
  (`land()` in the scenery file): between the roads it slopes from one road's height to the next with the dunes
  heaped on top (long crossing ridges; lower inside the lap, in the town, along the two sandy ways to the beach and
  between the main straight and the sea, so that the sea shows from the high parts; higher inland, beyond the far
  end of the lap, where nothing stands between the track and the sea, settling again towards the edge of the grid).
  The crests and wind-blown patches are bare pale sand, with marram grass between them. Beside a road it is level
  with that road and 0.2 m below it; and where two roads run close together the lower one wins. Beyond the grid
  long flat strips of the same mesh carry the land out into the haze. The land is never above the road
  (`tools/test`'s land check: no spot above the road anywhere; the helicopter camera, 44 m up here, is never less
  than 43 m above the land).
- **The sea and the beach.** The shore is one dead straight line parallel to the main straight, 265 m to its left
  (no steps): a wide, pale beach that slopes into the water, three lines of surf that slide in and out, rows of
  little coloured beach huts, and one flat sheet of grey-green sea that fades into its own darker haze at the
  horizon. Cars never drive on water: it is more than 200 m from any wall.
- **The orange crowd.** The grandstands are the usual ones (`SC.grandstand`), with orange roofs and seats; their
  crowd is this circuit's own copy of the crowd picture, washed over with orange (a few people in every row keep
  their own colours). Some stands are two, one behind and above the other with a concrete block under it, as if
  built up the side of the dune. All the stands are baked into two lots (the main straight, Turn 1, Turn 3 and
  Turn 14, which lie side by side; and the rest), three or four things to draw each. No faces, no names.
- **The town, the lighthouse and the huts** are drawn in code and merged into one mesh: a row of hotels along the
  seafront, blocks of flats, up to 420 brick houses with pitched roofs, a red and white lighthouse, and the beach
  huts. Marram grass and scrub are one instanced mesh of tinted bushes (thousands of tufts); a few round trees
  stand in the town and inland. Nothing has a name or a logo on it.
- **The pits** are on the driver's right on the main straight, four blocks under an orange canopy with the podium
  beside them (baked in with the building); the main grandstand is opposite, with its back to the sea and a gap in
  it where a sandy way runs down to the beach. The pit box for 5-lap and 10-lap races is 36.5 m past the line. The
  pit lane is drawn beside the game's road, a little further out than the mapped one, to leave room for the pit wall.
- **Names:** the corners go by their numbers, with plain words for the rest (Main Straight, The Banked Hairpin,
  The Dunes, Back Straight, The Final Bend). No name from the map is kept (`keep_names: False`). The circuit's id
  is `netherlands`; its title is "Dutch Dunes Circuit".
- **Shared files:** only the lists (`circuits/index.js`, `sponsors.js`, `sw.js`, `worldmap.js`,
  `tools/build_circuit.py`), two lines of the Credits screen in `app.js` and a comment in `season.js`. No shared
  scenery, track or race code was touched, so every other circuit is drawn exactly as before (`build_circuit.py`
  gives byte-for-byte the same files for Baku, Monaco, Austria and Miami as before).
- **Cost:** no more than the heaviest day circuits with big grandstands (`drawn.mjs` with `PERF=1`: the first 85
  seconds of a race, 11 cars, the processor slowed four times, measured one after another, after the last change
  to how the Netherlands looks: the Netherlands, Monaco and Barcelona twice over, averaged, then Miami). The
  things drawn are exactly the same every time; the times move by about 0.3 ms from one run to the next.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | The Netherlands, Medium | 2.62 | 5.2 | 6.6 | 150.5 | 288 | 531,000 |
  | Monaco, Medium | 2.86 | 5.4 | 7.0 | 170.5 | 289 | 347,000 |
  | Barcelona, Medium | 2.78 | 5.4 | 7.0 | 162.6 | 287 | 414,000 |
  | Miami, Medium | 2.48 | 4.9 | 6.5 | 140.0 | 285 | 561,000 |
  | The Netherlands, High | 4.54 | 8.6 | 10.5 | 258.7 | 533 | 1,041,000 |
  | Monaco, High | 5.23 | 8.8 | 10.9 | 323.1 | 582 | 590,000 |
  | Barcelona, High | 5.13 | 8.7 | 10.3 | 321.4 | 573 | 769,000 |
  | Miami, High | 4.40 | 8.0 | 9.8 | 246.2 | 581 | 1,146,000 |

  The busiest frame at the Netherlands is in the Turn 1 hairpin on the first lap, with three cars close to the
  camera; Monaco's is on the grid.
- **Checked:** a race, a time trial, qualifying and a 5-lap race with a pit stop all finish; in seeded races of 3,
  5 and 10 laps every rival finishes and nobody is left behind at Turn 1, Turn 3, the chicane or Turn 14; a driver
  who only steers (with the driving help) and one who never lifts both lap without touching a wall or the grass;
  geometries and textures stay the same over twelve races alternating the Netherlands and Monaco; it plays offline.

## Madrid: the halls, the park and the flat bowl (`madrid-scenery.js`)

- **The lap** comes from OpenStreetMap (`tools/build_circuit.py madrid`): 5,428 m in the game against 5,470 m for
  the real lap (the mapped centre line is 5,443 m: the rest is the smoothing), **clockwise**, twenty-two corners.
  The circuit is new, and the map has it in pieces: seven ways mapped as race track (about 3.0 km) and the public
  streets and service roads that join them (about 2.4 km). All twenty-two ways meet end to end, so nothing had to
  be bridged by hand (0 m). The mapped pit lane is kept as an `extra`. The direction was worked out from the data:
  every piece of race track is drawn the same way round (clockwise); the pit lane leaves the track before the last
  corners and rejoins after Turn 2, which only works clockwise; and the one-way streets agree, all but one short
  piece of avenue. The start line is on the main straight beside the pits, about 285 m before Turn 1.
  `window.__mapView = true` in a race lays the OpenStreetMap outline over the game's track from above: they agree
  all the way round.
- **The shape:** a left and a right at Turns 1 and 2 and the long right of Turn 3; The Avenue, flat out for the
  best part of a kilometre; left, right, left round a roundabout at Turns 4, 5 and 6 and under the motorway through
  the kinks of Turn 7; the tight right of Turn 8 and the climb through Turns 9, 10 and 11; Turn 12, The Banked
  Bowl, 235 degrees round to the right at the top of the hill; down beside The Park to the tight left of Turn 13,
  then Turns 14, 15, 16 and 17 and under the motorway again; Turns 18 and 19 between The Halls; the hairpin, Turn
  20; and Turns 21 and 22 on to the Main Straight.
- **The banked corner is flat in the game.** At the real place Turn 12 is steeply banked. Here it keeps its real
  shape and its real climb, but the road is level from side to side like every other road in the game: no
  road-building, grip or physics code was changed. Scenery marks it out instead: a tall concrete wall with Spain's
  red, yellow and red along its top goes right round the outside, just behind the barrier, and ten grandstands
  stand above it shoulder to shoulder, each three stands deep, one behind and above the other, in red and yellow
  turn by turn. Rivals and child-like drivers (steering only with the driving help, flat out all the way) take it
  without leaving the road.
- **Heights** are set by hand in `elevation` (the map carries none): about 5 m at the two dips under the motorway,
  6 m on the Main Straight and 23 m at the top of the bowl. The land is ONE grid of 12 m squares (`land()` in the
  scenery file): between the roads it slopes from one road's height to the next; far from them it becomes a gently
  rolling plain; under the motorway it is kept low; round the lake it is level. Beside a road it is level with
  that road and 0.2 m below it; and where two roads run close together the lower one wins. The colours are painted
  on the grid's corners and fade over several squares, so no edge shows steps: dry golden grass with paler and
  redder patches, grey tarmac round the halls, pale paving between the blocks of flats, and watered green lawns in
  The Park and beside the new race track. Beyond the grid long flat strips of the same mesh carry the plain out
  into the haze. The land is never above the road (`tools/test`'s land check: no spot above the road anywhere).
- **The buildings are the real outlines.** `madrid.geo.js` carries 204 outlines from the map (see "Adding a
  circuit"), and each is pushed straight up into a plain shape with a flat roof, all in one mesh. An outline bigger
  than 2,500 square metres is an exhibition hall: 13 to 18 m high, pale, with a dark band along the top, a dark
  plinth, joints between its panels and a wide glass entrance under a flat canopy on every long wall. A smaller one
  is a block of flats or offices: as many floors as the map says (or a likely number), with a band of windows along
  each. Any outline that would touch the road, its run-off, the pits, a grandstand, the motorway or the lake is
  left out (none had to be). Nothing is written on any of them.
- **The motorway** is a concrete deck on pairs of legs, traced from the map, with low walls, and cars and lorries
  standing on it. It runs right across the place and out into the haze. A pair of legs is left out wherever the
  road or its run-off is within 3.5 m, so the lap passes cleanly underneath, twice; the helicopter camera flies
  46 m up, well above the deck.
- **The Park and its lake.** East of the run down from the bowl: lawns, some 500 young trees, and a lake. The lake
  is one flat sheet of water with a smooth curved edge of sixty-four pieces, a pale stone kerb and a sandy path
  round it, and a ring of trees. Cars never drive on water: it is more than 30 m from any wall.
- **The aeroplanes** are two plain white airliners, 3.4 km apart, made of boxes in ONE mesh with nothing written
  on them. They slide along a straight, gently sinking line over the halls (`update` moves the one mesh), and when
  the first has gone into the haze the pair jump back so the second is where the first was.
- **Far away:** the four towers are plain tall boxes 2.4 km to the west, drawn in the colour of the haze (a little
  bluer and darker) whatever the weather; the mountains, their foothills, the plain and the low pale city are
  painted on the horizon (`backdrop` in `madrid.js`).
- **The grandstands** are the usual ones (`SC.grandstand`), every seat taken, with roofs and seats in red and in
  yellow turn by turn. They are baked into three lots (the halls' side of the lap, the bowl and the climb to it,
  and the rest). No faces, no names.
- **The pits** are on the driver's right on the main straight, in front of the halls: four blocks under a red
  canopy with the podium beside them (baked in with the building); the main grandstand, six stands long, is
  opposite. The pit box for 5-lap and 10-lap races is 36.5 m past the line. The pit lane is drawn beside the
  game's road.
- **Names:** the corners go by their numbers, with plain words for the rest (Main Straight, The Avenue, The Banked
  Bowl, The Park, The Halls). No name from the map is kept (`keep_names: False`). The circuit's id is `madrid`; its
  title is "Madrid Expo Circuit".
- **Shared files:** only the lists (`circuits/index.js`, `sponsors.js`, `sw.js`, `worldmap.js`), one line of the
  Credits screen in `app.js`, a comment in `season.js`, and `tools/build_circuit.py` (the new entry, and `shapes`,
  which only a circuit that asks for it gets). No shared scenery, track or race code was touched, so every other
  circuit is drawn exactly as before (`build_circuit.py` gives byte-for-byte the same files for Baku, the
  Netherlands, Monaco, Miami, Singapore and Monza as before).
- **Cost:** no more than the heaviest day circuits (`drawn.mjs` with `PERF=1`: the first 85 seconds of a race, 11
  cars, the processor slowed four times, measured one after another in the same run, after the last change to how
  Madrid looks). The things drawn are exactly the same every time; the times move by about 0.3 ms from one run to
  the next.

  | Circuit, graphics | Work each frame, ms | 95th | 99th | Things drawn each frame, average | Most in any frame | Triangles, average |
  | --- | --- | --- | --- | --- | --- | --- |
  | Madrid, Medium | 3.39 | 6.0 | 7.8 | 160.1 | 261 | 610,000 |
  | Singapore, Medium | 3.64 | 6.4 | 8.1 | 184.7 | 338 | 250,000 |
  | Baku, Medium | 3.41 | 6.0 | 7.7 | 162.2 | 282 | 362,000 |
  | Barcelona, Medium | 3.24 | 6.0 | 8.1 | 162.6 | 287 | 414,000 |
  | Madrid, High | 5.65 | 9.4 | 10.9 | 286.1 | 486 | 1,097,000 |
  | Singapore, High | 6.71 | 11.1 | 12.8 | 336.9 | 628 | 443,000 |
  | Baku, High | 6.40 | 10.4 | 12.0 | 326.4 | 546 | 704,000 |
  | Barcelona, High | 5.98 | 9.9 | 11.5 | 321.4 | 573 | 769,000 |

  Madrid draws the fewest things of the four, and the most triangles (the halls, the stands round the bowl and the
  parked cars are a few big meshes).
- **Checked:** a race, a time trial, qualifying and a 5-lap race with a pit stop all finish; in seeded races of 3,
  5 and 10 laps every rival finishes, stops in the pits when it should and touches no wall; a driver who only steers
  (with the driving help) laps without touching a wall or the grass, and one who never lifts (with the driving help)
  brushes the wall at Turn 8 and nowhere else, never leaves the road and is never stuck; the land is never above
  the road; no stand or building overlaps another or the road; geometries and textures stay the same over twelve
  races alternating Madrid and Monaco; it plays offline.

## The trackside buildings (`trackside.js`, `models/trackside.bin`, `tools/blender/`)

- **Made in Blender, by scripts only**, the same way as the car: the grandstands, the pit building with its
  race-control tower, the pit wall's little stands, the podium by the pits, the start gantry and the footbridge. Their
  shapes are in `models/trackside.bin`, read by `trackside.js` (through `meshpack.js`, the reader the car's file uses).
- **Invented buildings.** Plain modern circuit buildings of our own: no real circuit's building was copied or traced,
  nothing was downloaded, and nothing carries a real name or badge. They are made from numbers in
  `tools/blender/trackside_shapes.py` (with a small kit for boxes, bars and tubes in `kit.py`).
- **Sections, so one small file fits every circuit.** The file holds 10 m lengths, and `scenery.js` sets them side by
  side where each circuit's own lists already said (the places, lengths, rows, sides and colours have not moved):
  - a **grandstand** (`SC.grandstand`) is rows of concrete steps with seats and a stair in each aisle, a front wall
    with a rail, a back wall, a steel frame holding a roof out over the crowd, floodlights and a flag, section after
    section, with an end wall at each end. Seven rows, or ten (three more rows, and the same top stood further up the
    slope). The crowd is still the pictures of seated spectators, one strip a row; its three pictures are now ONE
    picture, so a stand's crowd is one thing to draw.
  - a **pit building** (`SC.pitBuilding`) is sections of two garages (inside each: a car under its cover, tyres, tool
    chests, spare wings or a wall of screens, in a team's colour; now and then the door is rolled down), a band in the
    team's colour over the doors, a balcony and a floor of glass, a roof terrace with sunshades under a canopy in the
    circuit's own colour, an end wall at each end, and stairs up the outside of a row's free ends.
  - the **race-control tower** stands on the pit building's roof, on the section just past the start line
    (`pitRowOptions` in `circuits/common.js` picks it), so it needs no ground of its own on any circuit.
  - the **pit wall's stands** (`SC.pitWallStands`): five little roofed platforms with a row of screens, each in a
    team's colour, behind the pit wall before the start line (clear of the marshal, the pit box and its boards).
  - the **podium** by the pits (`podiumStand` in `circuits/common.js`), the **start gantry** (`track.js`: two legs, a
    truss in sections stretched to fit the road, the board the lights hang on, with a hood over each lamp; the five
    columns of lamps and the name board are as before), and the **footbridge** (`SC.footbridge`: Monza and
    Silverstone; two stair towers and a walkway in sections stretched to fit).
  - Silverstone's and Monaco's pit buildings are their own (the Wing; a block of the town) and were left alone; those
    two circuits have no tower. Nor have Qatar and Abu Dhabi: a long wave roof goes over the whole pit building at each. Everything else
    above is on all twenty-four circuits.
- **To rebuild them** (Blender 5.2, never in a window):
  `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender/build_trackside.py`
  (add `-- --render "/some/folder"` for Blender's own pictures of each building). It takes a few seconds, prints
  every section's triangles at each level, and rewrites `models/trackside.bin`. Bump `CACHE_NAME` in `sw.js` afterwards.
- **The file must be loaded before a race is built.** `loadTrackside()` (three tries) is called by `app.js` with the
  car's file, and it is in the service worker's core list. If it cannot be fetched the race says "The race could not
  load", as for the car's file.
- **Keeping it affordable** (tablets, phones, the TV box):
  - **Three materials for every building on every circuit** (`tracksideMaterials`): `matte` (concrete, paint, seats,
    tyres), `shell` (the same, for the big parts that cast a shadow: roofs and outer walls) and `gloss` (glass and
    bright steel), plus one for the garages' lamps. Each part's own colour is painted on its points, with the soft
    shadows Blender worked out for corners and under roofs (a section's neighbours standing beside it, as they do in
    the game). `SC.mergeStatic` then bakes each building into one shape per material. A whole pit building with its
    tower and the pit wall's stands is 4 things to draw (the old building was 10); the podium is 3 (was 6); a group
    of grandstands is 3 (was 4, and more where a group's roofs were of several colours).
  - **Lights at night cost nothing.** What shines (windows, floodlights, screens, the garages' insides, the tower's
    red lamp) is picked by each point from a strip of eight colours (`PALETTE` in `trackside.js`), which `race.js`
    turns up at night with every other lit window (and off by day). No light sources are added.
  - **Three levels of detail in the one file**, chosen by the quality setting when the circuit is built
    (`setTracksideLevel`): High has the finest details (rails, small fittings, the finest figures), Medium the full
    buildings with plainer figures, Low a plainer build with no figures standing about. A part that is exactly the
    same at two levels is saved once. On Low nothing casts a shadow, so `shell`
    is folded into `matte` and each building is one thing fewer to draw. A circuit built at one setting is built
    again when a race starts at another (`loadCircuit` in `race.js`); changing the setting in the middle of a race
    keeps the buildings it has until then.
  - **A roof's underside is its roof's own colour, darker, and is shaded as if it faced the track** (`sky` and `dim`
    in `kit.py`), so it reads as a shaded, coloured roof (as the first buildings' did) instead of going green from
    the grass below. It costs nothing.
  - **Light and shade that cost nothing** (the polish round: the first Blender-made buildings looked flat):
    - *Glass that shines.* `gloss` is nearly a mirror and shows the sky the race already keeps for the cars' paint
      (`scene.environment`). In Blender each pane is tipped a degree or two its own way (`tilt` in
      `build_trackside.py`), so a wall of glass glints pane by pane instead of going one flat colour.
    - *Deeper soft shadows.* The corner shadows go much darker than before and are deepened (`DARKEST`, `DEPTH`):
      under the stands' roofs and the canopies, in the depths of the garages (whose walls now really face into the
      room), where walls meet the ground. Pillars and walls have a dark foot.
    - *Fewer flat whites.* Garage walls are grey panels with joints, a darker foot and a rail; outside walls are
      off-white panels of two tones; and every plain wall's shade wanders a few per cent from place to place
      (`MOTTLE`: the same every build), as concrete and paint do.
    - *Night.* Windows and garages glow warmer. Outside each open garage door is a pale apron with the team's lines,
      and at night the room's light lies on it and fades away over 3.4 m (`fade`: each point of the apron picks its
      place between "light" and "none" on the strip of colours, which is why the strip is smoothed). What stands in a
      garage does not glow, so cars, tool chests and people show dark against the lit walls.
- **People** are smooth, rounded, stylised figures, with no faces (a helmet with a dark visor, a cap with a peak, or
  plain hair). Each is a skeleton of joints in `trackside_shapes.py` (`body`, and a pose for each: standing, an arm in
  the air, sitting at the pit wall's screens, kneeling with a wheel gun, holding the lollipop, holding the jack);
  `build_trackside.py` has Blender grow one skin round it (the Skin modifier), round it off (one level of
  subdivision) and thin it out to a set number of triangles (about 750 for the pit stop's crew on High, 210 for a
  guest on a terrace), and each triangle wears what its nearest bone wears (overalls in the copy's own colour,
  gloves, boots). A figure is saved once however many stand about: a building's section only lists where its figures
  stand (`people` in the file), and `Sections.add` sets copies there, which are baked into the building's own shapes.
  One mechanic stands in each open garage and two guests on each section's terrace (High and Medium).
  - **Snow** settles on the roofs: each roof point says how bright its snow is, `mergeStatic` keeps both sets of
    colours, and `applyWeatherToGround` in `race.js` swaps them (the way it already did for other scenery).
- **What it costs** (measured in headless Chrome, 11 cars on the grid, 1280 by 720, old buildings -> new. "Things
  drawn" and "triangles drawn" are everything in one frame from a set camera, cars and shadows included; the work per
  frame is with the processor slowed four times, like a tablet's):

  | Circuit | Quality | Things drawn: from the grid | past the main stand | past the pits | Triangles drawn: from the grid | Triangles in the whole circuit | Work per frame (ms), the pack leaving the grid |
  |---|---|---|---|---|---|---|---|
  | Monza | Low | 174 -> 140 | 78 -> 61 | 172 -> 138 | 348k -> 214k | 494k -> 282k | 3.7 -> 3.7 |
  | Monza | Medium | 227 -> 192 | 112 -> 91 | 203 -> 168 | 420k -> 386k | 508k -> 446k | 5.6 -> 4.5 |
  | Monza | High | 366 -> 320 | 160 -> 128 | 252 -> 206 | 710k -> 778k | 516k -> 530k | 6.3 -> 6.1 |
  | Spa | Low | 132 -> 117 | 108 -> 94 | 135 -> 120 | 348k -> 255k | 532k -> 386k | 3.6 -> 3.1 |
  | Spa | Medium | 186 -> 168 | 162 -> 145 | 167 -> 149 | 484k -> 388k | 547k -> 506k | 4.6 -> 6.1 |
  | Spa | High | 339 -> 314 | 279 -> 264 | 230 -> 205 | 847k -> 823k | 557k -> 571k | 7.4 -> 7.0 |
  | Monaco | Low | 147 -> 145 | 138 -> 135 | 159 -> 157 | 329k -> 263k | 314k -> 248k | 3.6 -> 3.2 |
  | Monaco | Medium | 193 -> 192 | 162 -> 161 | 183 -> 182 | 422k -> 354k | 342k -> 307k | 4.9 -> 5.5 |
  | Monaco | High | 326 -> 324 | 205 -> 203 | 297 -> 296 | 662k -> 604k | 347k -> 333k | 6.4 -> 6.2 |
  | Singapore (night) | Low | 160 -> 143 | 66 -> 57 | 148 -> 133 | 287k -> 198k | 453k -> 298k | 3.1 -> 3.2 |
  | Singapore (night) | Medium | 202 -> 189 | 91 -> 81 | 192 -> 178 | 406k -> 328k | 462k -> 426k | 4.9 -> 4.7 |
  | Singapore (night) | High | 343 -> 318 | 143 -> 122 | 262 -> 237 | 622k -> 631k | 468k -> 490k | 7.4 -> 9.4 |

  Fewer things are drawn in every view at every level, and the polish round added none. Fewer triangles on Low and
  Medium everywhere. On High the figures and the garages' fittings cost some: 10% more from the grid at Monza (its pit
  building is thirty sections long), 1% at Singapore, fewer at Spa and Monaco; the whole circuit holds 3 to 5% more
  (Monaco fewer). The work per frame is about the same (these timings wander by a millisecond or more from run to
  run). The other six circuits were not measured one by one: they use the same sections.
- **The file** is 520 kB (the list, then whole numbers: each point's place in millimetres, the way its surface
  faces, its soft shadow, and the triangles). `standdata.js` (356 kB), which held the old grandstand, pit and bridge
  sections, is gone.
- **Not done:** Silverstone's and Monaco's own pit buildings (see above); banners on the pit buildings themselves;
  the buildings do not swap to a plainer build with distance (they are switched off in the haze as before).

## Rules for this game

- Made-up teams, drivers and sponsors only (the teams and drivers in `teams.js`, the trackside sponsors in `sponsors.js`). No real series, team, sponsor, hotel or company names or logos. Real place
  names are fine. A real corner that is named after a sponsor gets a plain name here instead (see `suzuka.js`).
- Crash damage changes how a car looks, never how it drives. Weather never changes grip.
- Everything saved on the device starts with `ffv_` (the owner's other apps share the same web address), and so does
  the logos' database.
- `sw.js`: bump `CACHE_NAME` on every change; it only ever deletes caches starting `formula-for-victory-`. Each time
  the app is opened it fetches any saved picture or sound that is missing (a patchy connection while installing could
  leave one out), and a road picture that fails to load is asked for again (`photoTex` in `scenery.js`).
- Touch targets are at least 44 px each way, the buttons along the top of the racing screen included.
- A note goes at the END of a line of code, never in the middle: everything after `//` on a line is the note, so code
  written after it is switched off without any warning. (This once pointed the bonnet and cockpit cameras the wrong way.)
- Racing a friend over Wi-Fi: no chat and no free text between devices, ever (a player is a team's number in the list,
  a room code is picked from buttons); nothing stored online; the meeting point is used for Realtime broadcast only (no
  tables, functions or sign-in) and left by a joiner as soon as it is connected to the host (by the host when the race starts); no library and nothing loaded from
  another website. Every other kind of race must stay exactly as it is when `net` is `null`.
- Every screen must work with a game controller alone: anything new that can be pressed must be a real button (so the
  ring can find it), and nothing may need a hover or a long press. No controller maker's name or logo, ever.
- Keep the number of separate things drawn low (tablets): build scenery, then bake it with `SC.mergeStatic` (one mesh per
  material), share materials between copies (`shareMaterials` in `circuits/common.js` does it for buildings made one at a time; the
  Blender-made buildings all share the same few materials already: see The trackside buildings), and plant all of a circuit's trees in one `SC.plantTrees` call. Rivals are drawn
  in full only when they are among the nearest few; each car's shadow comes from one simple shape on layer 1.

## Credits

Circuit maps © OpenStreetMap contributors (ODbL). three.js (MIT). Fonts under the SIL Open Font Licence. Textures, skies
and tree models from Poly Haven (CC0). Skies: Kloofendal 43d Clear, Farm Field, Qwantani Late Afternoon and Kloofendal
Overcast (all Pure Sky versions) by Greg Zaal, Jarod Guest and Dimitrios Savva (Suzuka, Spa, Australia, Austria and the Netherlands share Farm Field; São Paulo, Hungary, Canada, Barcelona, China, Austin, Mexico City, Miami and Madrid share Monaco's Kloofendal; Baku shares Monza's Qwantani Late Afternoon; Las Vegas, Jeddah, Singapore, Bahrain, Qatar and Abu Dhabi use the older night sky). Spa's spruce trees, Singapore's trees and buildings, São Paulo's city and houses, Australia's towers and boats, Austria's village, farms and terraces, Bahrain's desert, tower and tent-roofed stands, Qatar's wave roofs, flags and city, Hungary's village, terraces, sunflowers and maize, Canada's river, rowing boats, dome and city, Barcelona's umbrella pines, vines, olive groves and hilltop town, the palms and gum trees, and the steering wheel and gloves are drawn in code. Engine recordings from Wikimedia Commons (see the Credits screen for each one). Every other sound is made in code: Stage 13's sound upgrade added no recordings, samples or downloads of any kind.
