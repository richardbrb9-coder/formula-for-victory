#!/usr/bin/env python3
"""Formula for Victory: turn OpenStreetMap data into a circuit's centre line.

Usage: python3 tools/build_circuit.py monza
Reads ../research/osm/<file> (Overpass 'out geom' JSON, (c) OpenStreetMap contributors, ODbL) and writes
circuits/<id>.geo.js: the lap as one closed loop in racing direction, in metres (x east, z south), starting at the
start/finish line, evenly spaced and lightly smoothed, plus any extra lines (pit lane, old banking) on the same map.
Nothing is downloaded. Add a new circuit by adding an entry to CIRCUITS below.

Two kinds of map file work: a list of ways (Monza, Silverstone), or one 'circuit' relation whose members carry their
own geometry (Monaco: give 'relation'). Relation members have no node numbers, so they are joined by position, and a
few metres missing between two members (a junction that is not part of the relation) are bridged with a straight line.
"""
import json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OSM = os.path.join(HERE, '..', '..', 'research', 'osm')
OUT = os.path.join(HERE, '..', 'circuits')

CIRCUITS = {
    'monza': {
        'file': 'monza.json', 'real_length': 5793,
        # the Grand Prix lap, way by way, in racing order (each way is turned round if needed to join the one before)
        'lap': [19842206, 179968242, 179968264, 179968220, 179968262, 179968245, 179968263, 179968229, 179968251,
                179968230, 179968252, 179968228, 1443867792, 1443867793, 179968254, 179968226, 179968249, 179968239,
                179968257, 179968234],
        # the start/finish line: metres along the first way in the list (the line is about 620 m before the first chicane)
        'start': 300,
        'step': 4, 'smooth': 2.5,
        'extras': {
            'pitlane': [[38168747]],
            # the old high-speed oval (the 'Sopraelevata'), joined into runs
            'oval': [[1313097098, 19982933, 725687995, 725687994, 34404729, 34404730, 231256008, 231256009, 34404638, 19983025, 1313098146, 1313098145]],
            'bridges': [[725687995], [34404729], [34404638]],
        },
    },
    'silverstone': {
        'file': 'silverstone.json', 'real_length': 5891,
        # the Grand Prix layout (the 'Arena' circuit, as raced since 2011), clockwise from the Hamilton Straight in front
        # of the Wing. Not the International, National or Stowe circuits, whose ways are in the same file.
        'lap': [55224167, 169854842, 169800226, 169800223, 169800225, 169848882, 169800224, 169800222, 169618242,
                169618240, 169618241, 169618245, 169609611, 169730588, 3571477, 169730585, 169730587, 169733768,
                169730586, 430075118, 169733766, 169733769, 169733770, 169848880, 169848884, 169848881, 55224168],
        'start': 165,                 # the line is on the Hamilton Straight, about 270 m before Abbey
        'step': 4, 'smooth': 2.5,
        'extras': {'pitlane': [[227902927]]},
    },
    'monaco': {
        'file': 'monaco_rel.json', 'relation': 148194, 'real_length': 3337,
        # the members of the 'Circuit de Monaco' relation in racing order, clockwise from Boulevard Albert 1er (the pit
        # lane and the pit exit, which the relation also lists, are left out so the lap is traced once)
        'lap': [166399479, 1453878835, 1081401616, 157719644, 254596486, 1551240829, 161775592, 1082515450,
                161752645, 4229658, 4230009, 4230006, 434567309, 166399501, 568187257, 4230007, 1148675745, 1470365906,
                1470365907, 1148199871, 41929969, 4230891, 1230247123, 160004393, 4229536, 1451501763, 348019480,
                1081401613, 485746484, 503475642, 1081401614, 214636589, 1081401615, 39839529, 1081401617, 168681959,
                60767229, 4226740, 1019174508],
        'start_role': 'start-finish',  # the relation marks the line with a node
        'step': 3, 'smooth': 1.6,
        'extras': {'pitlane': [[850261588]]},
    },
    'suzuka': {
        'file': 'suzuka.json', 'real_length': 5807,
        # the Grand Prix lap (the full figure of eight), from the main straight: clockwise through the First Curve, the
        # S Curves, Degner and the Hairpin, then anticlockwise round Spoon and back along the West Straight, which crosses
        # OVER the stretch between Degner and the Hairpin on a bridge. (The East and West short circuits' link roads, the
        # kart tracks and the amusement park's rides, whose ways are in the same file, are left out.)
        'lap': [183391665, 183391643, 183391645, 183391644, 183391657, 183391636, 183391635, 183391628, 183391634,
                183391629, 183391633, 183391631, 183391632, 183391630, 183391642, 411295349, 183391641, 183391656,
                183391664, 183391655, 183391662, 183391658, 183391646, 183391659, 183391651, 411295347, 183391649,
                183391647, 411295351, 183391648, 411295348, 175231434, 183391652, 183391660, 411289989, 183391637,
                183391639, 183391638, 183391640, 183391661],
        'start': 330,                 # the line is on the main straight, about 450 m before the First Curve
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the map's corner names include sponsors' names, which this game never shows)
        'extras': {'pitlane': [[120917578]]},
    },
    'lasvegas': {
        'file': 'lasvegas_rel.json', 'relation': 16696508, 'real_length': 6201,
        # every 'forward' and 'backward' member of the 'Las Vegas Strip Circuit' relation, in the order the relation lists
        # them: anticlockwise from the start line (the pit lane and the alternative line it also lists are left out)
        'lap': 'members',
        'start_role': 'start',
        'step': 4, 'smooth': 4,
        'extras': {'pitlane': [[1223479152]]},
    },
    'jeddah': {
        'file': 'jeddah.json', 'real_length': 6174,
        # the Grand Prix lap of the Jeddah Corniche Circuit, anticlockwise: from the last hairpin (at the southern end)
        # north along the pit straight, through the first chicane, up the coast to the banked turn at the northern end,
        # and back south beside the sea. (The shorter layouts' link roads and chicanes, the pit lane and the kart track,
        # whose ways are in the same file, are left out. Every way has the circuit's name, so none is a corner's name.)
        'lap': [1359884761, 1359884760, 1359884759, 1359884758, 1359884756, 1359884762, 1007989410, 1359884757,
                1257884699],
        # the line: beside the pit building, about 230 m before the first chicane (the lap's first way starts at the
        # exit of the last hairpin, where the pit lane leaves the track)
        'start': 600,
        'step': 4, 'smooth': 3,
        'keep_names': False,
        'extras': {'pitlane': [[1121870473, 1257884704, 1257884703]]},
    },
    'singapore': {
        'file': 'singapore.json', 'relation': 421263, 'real_length': 4940,
        # every 'forward' and 'backward' member of the 'Marina Bay Street Circuit' relation (99 short pieces of city
        # street; the pit lane, which it also lists, is left out). The relation does not list them in order, so they
        # are joined end to end by position ('lap_joined': from this way, and on from its far end). They make one
        # closed loop with nothing left over: today's lap, without the old section under the grandstand by the bay.
        'lap': 'members', 'lap_joined': 686335807,
        'start_role': 'start',
        'step': 4, 'smooth': 3,
        'extras': {'pitlane': [[100484287]]},
    },
    'spa': {
        'file': 'spa.json', 'relation': 284560, 'real_length': 7004,
        # every member of the 'Circuit de Spa Francorchamps' relation except the pit lane (role ''), joined end to end
        # by position from the way that leads into the last chicane: clockwise, along the start straight, round La
        # Source, down to Eau Rouge and up the hill. (The kart track, the support pit lane and the 'Moto layout' link,
        # whose ways are in the same file, are not in the relation.)
        'lap': 'members', 'lap_roles': ('',), 'lap_joined': 178964809,
        'start_role': 'start',
        'step': 4, 'smooth': 3,
        'extras': {'pitlane': [[323851541]]},
    },
    'saopaulo': {
        'file': 'saopaulo.json', 'relation': 6781071, 'real_length': 4309,
        # every member of the Interlagos 'circuit' relation except the pit lane (role ''), joined end to end by position
        # from the start straight: anticlockwise, down through the S, along the back straight, down to the lake, round
        # the twisty infield and back up the long curving climb to the line. (The kart track, the drag strip and the
        # old outer circuit, whose ways are in the same file, are not in the relation.)
        'lap': 'members', 'lap_roles': ('',), 'lap_joined': 138567241,
        'start_role': 'start',
        'step': 4, 'smooth': 2.5,
        'extras': {'pitlane': [[33779109]]},
    },
    'australia': {
        'file': 'australia.json', 'relation': 280443, 'real_length': 5278,
        # every member of the 'Albert Park Circuit' relation except the pit lane (roles 'forward' and ''), joined end
        # to end by position from the way after the pit exit: clockwise round the lake. Today's layout (14 corners).
        'lap': 'members', 'lap_roles': ('forward', ''), 'lap_joined': 987030977,
        'start_role': 'start',
        'step': 4, 'smooth': 3,
        'extras': {'pitlane': [[28119448]]},
    },
    'austria': {
        'file': 'austria.json', 'real_length': 4318,
        # the Grand Prix lap of the circuit at Spielberg, way by way, clockwise: west along the start straight, uphill
        # to the tight first corner, on up to the hairpin at the top, back across the hillside and down through the
        # sweepers to the two fast right-handers before the straight. (The short southern loop, the motorbikes' chicane
        # and long-lap lane, the pit lane and the motocross tracks, whose ways are in the same file, are left out.)
        'lap': [822592410, 822592403, 822592404, 347958266, 822592398, 822592399, 822592400, 822592401, 822592402,
                822592405, 822592406, 822592407, 822592408, 822592409],
        # the line: in front of the pit building, about 300 m before the first corner
        'start': 320,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the map's corner names are sponsors' and drivers' names, which this game never shows)
        'extras': {'pitlane': [[289111668]]},
    },
    'bahrain': {
        'file': 'bahrain.json', 'real_length': 5412,
        # the Grand Prix lap of the circuit at Sakhir, in the desert: three ways, clockwise. Along the start straight to
        # the tight first corner, out round the back of the lap and up the gentle rise in the middle, down the back
        # straight and round the last two right-handers. (The inner, outer, endurance, paddock and oval layouts' link
        # roads, the pit lane, the kart track and the drag strip, whose ways are in the same file, are left out.)
        'lap': [4818385, 881756729, 881756728],
        # the line: in front of the pit building, about 500 m before the first corner (the lap's first way starts at
        # the far end of the lap, so the line is a long way along it)
        'start': 1460,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the map's ways carry the circuit's layouts' names, not corners': none is shown)
        'extras': {'pitlane': [[187123422]], 'dragstrip': [[1251965004, 1251965005, 1251965000, 271528411]]},
    },
    'qatar': {
        'file': 'qatar.json', 'real_length': 5419,
        # the Grand Prix lap of the circuit at Lusail, in the flat desert north of the city: two ways, clockwise. Round
        # the last corner and along the start straight, then the long way round through the sweeping curves. (The
        # motorbikes' long-lap lane and their pit entry, two older pieces of track, a second pit lane and the kart
        # track, whose ways are in the same file, are left out.)
        'lap': [1553605580, 152483595],
        # the line: in front of the pit building, about 450 m before the first corner (the lap's first way starts
        # before the last corner, so the line is a long way along it)
        'start': 800,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the map's ways carry the circuit's name and a series' name, not corners': none is shown)
        # the pit lane: the cars' own way in, which cuts inside the last corner, then the lane beside the straight
        'extras': {'pitlane': [[1037707300, 196193732]]},
    },
    'hungary': {
        'file': 'hungary.json', 'real_length': 4381,
        # the Grand Prix lap of the circuit near Mogyoród, in a valley among low hills: two ways, clockwise. Along the
        # start straight and down to the hairpin at Turn 1, up the far side of the valley, round the twisty middle of
        # the lap along the hillside, and back down to the long last corner. (The pit lane, the kart centre and its
        # own little pit lane, and the short service roads, whose ways are in the same file, are left out.)
        'lap': [1333262244, 231328650],
        # the line: in front of the pit building, about 480 m before the first corner
        'start': 300,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the map's ways carry the circuit's own name, not corners': none is shown)
        'extras': {'pitlane': [[231417580]]},
    },
    'canada': {
        'file': 'canada.json', 'real_length': 4361,
        # the Grand Prix lap of the circuit on Île Notre-Dame, a flat man-made island in the river at Montreal: one
        # closed way, clockwise. South along the start straight to the 'S' of Turns 1 and 2, north up the island's
        # western side through four chicanes to the hairpin at the far end, and back down the long straight beside
        # the rowing basin to the final chicane. (The only other way in the file is the pit lane.)
        'lap': [136717490],
        # the line: in front of the pit building, about 290 m after the final chicane and 360 m before Turn 1 (the
        # way starts just before the final chicane)
        'start': 400,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the map's way carries the circuit's name, which is a driver's name: this game never shows it)
        # the pit lane: it leaves the track before the final chicane and joins it again after Turn 2
        'extras': {'pitlane': [[413000959]]},
    },
    'barcelona': {
        'file': 'barcelona.json', 'real_length': 4657,
        # the Grand Prix lap of the circuit at Montmeló, on dry hillsides north of the city: seven ways, clockwise.
        # Round the last corner and down the long main straight to Turns 1 and 2, round the long right of Turn 3, up
        # and down through the middle of the lap, along the back straight to the slow left of Turn 10, and through the
        # twisty last part to the two fast right-handers. (Today's lap: the slow chicane before the last corner, the
        # tighter old Turn 10, the short layout's link, the motorbikes' long-lap lane, the kart track and the dirt
        # tracks, whose ways are in the same file, are left out.)
        'lap': [831804327, 1560896065, 1560896066, 1560896061, 893732520, 831804325, 990483278],
        # the line: in front of the pit building, about 690 m before Turn 1 (the lap's first way starts in the last
        # corner)
        'start': 560,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (some of the map's ways carry companies' names, which this game never shows)
        # the pit lane: the way in, which leaves the track before the last corner, the lane, and the way out
        'extras': {'pitlane': [[33742214, 178416729, 178416733]]},
    },
    'china': {
        'file': 'china.json', 'real_length': 5451,
        # the Grand Prix lap of the circuit on the flat, drained marshland north-west of Shanghai: one closed way,
        # clockwise. West along the main straight to Turns 1 and 2, a long right that winds in tighter and tighter,
        # out through the left of Turns 3 and 4, north to the hairpin at Turn 6, back through the fast esses and the
        # slow Turns 9 and 10, round the long Turns 11 to 13 on to the back straight, more than a kilometre of it, to
        # the hairpin at Turn 14, and left at Turn 16 on to the main straight. (The four link roads of the shorter
        # layouts, the pit lane, and the kart track with its own links, whose ways are in the same file, are left out.)
        'lap': [156328670],
        # the line: in front of the pit building, about 420 m before Turn 1 (the way starts part of the way along
        # the main straight)
        'start': 60,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (none of the map's ways has a name: the corners go by their numbers)
        # the pit lane: the way in, which leaves the track before the last corner, and the lane, which joins again
        # at Turn 1
        'extras': {'pitlane': [[107371147, 107371138]]},
    },
    'austin': {
        'file': 'austin.json', 'real_length': 5513,
        # the Grand Prix lap of the circuit in the rolling ranch country south-east of Austin, in Texas: thirty
        # ways, anticlockwise. Along the main straight and steeply up the hill to the tight left of Turn 1, down
        # through Turn 2 and the fast esses of Turns 3 to 6, on through Turns 7 to 10 to the hairpin at Turn 11, back
        # down the very long back straight to Turn 12, round the slow stadium section of Turns 12 to 15, round the
        # long right of Turns 16 to 18, and through Turns 19 and 20 on to the main straight. (The kart track, the
        # links of the shorter layouts, the motorbikes' long-lap lane and the pit lane, whose ways are in the same
        # file, are left out.)
        'lap': [118258939, 118258950, 118258954, 118258956, 514758200, 514820043, 514820041, 118258930, 118258958,
                118258962, 118258931, 118258929, 118258946, 118258935, 118258951, 118258940, 1571489343, 118258942,
                118258947, 118258943, 118258961, 118258928, 514836010, 118258933, 118258937, 118258952, 514836011,
                118256423, 118258957, 118258959],
        # the line: in front of the pit building, about 430 m before Turn 1 (the lap's first way starts at the exit
        # of the last corner)
        'start': 250,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (some of the map's ways carry a company's or a series' name, which this game never shows: the corners go by their numbers)
        # the pit lane: it leaves the track between Turns 19 and 20 and joins it again after Turn 1
        'extras': {'pitlane': [[514836373]]},
    },
    'mexico': {
        'file': 'mexico.json', 'relation': 16251935, 'real_length': 4304,
        # the Grand Prix lap of the circuit in a big city park, more than two kilometres above the sea: the nine
        # members of the 'circuit' relation with no role, in the order it lists them, clockwise. East along the very
        # long main straight to the tight right-left-right of Turns 1 to 3, round the far end of the park, back
        # through the fast esses, into the round stadium and out of it, and on to the main straight by the last part
        # of the big final right-hander. (The whole of the old final curve, the short layouts' links and the dirt
        # track, whose ways are in the same file, are not in the relation. Its two 'pit_lane' members are the pit
        # lane.)
        'lap': 'members', 'lap_roles': ('',),
        'start_role': 'start',        # the relation marks the grid with a node, in front of the pit building
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the map's ways carry people's names, which this game never shows: the corners go by their numbers)
        'extras': {'pitlane': [[638504647, 772763791]]},
    },
    'miami': {
        'file': 'miami.json', 'real_length': 5412,
        # the Grand Prix lap of the temporary circuit laid out round a big stadium and its car parks, on flat ground
        # in the north of Miami, in Florida: seven ways, anticlockwise. Along the main straight to the right of
        # Turn 1, round the stadium and the long loop of Turns 2 to 8 to the western end, back east along a curving
        # straight to the slow Turns 11 to 13, under the raised road, through the very slow chicane of Turns 14 and 15, along the back
        # straight, more than a kilometre of it, to the hairpin at Turn 17, and round Turns 18 and 19 on to the main
        # straight. (The three short links that cut parts of the lap off, whose ways are in the same file, are left
        # out, and so is the pit lane.)
        'lap': [1485453197, 1017340351, 1485453204, 1472684485, 1485453202, 1485453200, 1472686141],
        # the line: in front of the pit building, about 290 m before Turn 1 (the lap's first way starts where the
        # last corner opens on to the main straight)
        'start': 220,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (one of the map's ways carries the venue's name, which this game never shows: the corners go by their numbers)
        # the pit lane: it leaves the track on the way out of Turn 18 and joins it again at Turn 2
        'extras': {'pitlane': [[1017340352]]},
    },
    'abudhabi': {
        'file': 'abudhabi.json', 'real_length': 5281,
        # the Grand Prix lap of the circuit on a flat, sandy island beside Abu Dhabi: six ways, anticlockwise. Along
        # the main straight to the left of Turn 1, through the fast sweeps of Turns 2 to 4 to the hairpin at Turn 5,
        # down the back straight, more than a kilometre of it, to the hard stop for Turns 6 and 7, along a second
        # long straight to the long banked left of Turn 9, under the hotel and round the marina through the slow
        # Turns 10 to 15, and left at Turn 16 on to the main straight. (Today's lap: the old chicanes and hairpin,
        # the links of the shorter layouts, the two pit lanes and the kart track, whose ways are in the same file,
        # are left out.)
        'lap': [168477013, 1469184731, 1469184732, 188337196, 1255169703, 1255169704],
        # the line: in front of the pit building, about 250 m before Turn 1 (the lap's first way starts in the
        # marina section, so the line is a long way along it)
        'start': 860,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the map's ways carry the venue's name, which this game never shows: the corners go by their numbers)
        # the pit lane: the lane that runs beside the main straight (on the map it then dives under Turn 1 in a
        # tunnel, which is left out)
        'extras': {'pitlane': [[176695254]]},
    },
    'baku': {
        'file': 'baku.json', 'relation': 11266687, 'real_length': 6003,
        # the lap of the street circuit in Baku, on the shore of the Caspian Sea: every member of the 'circuit'
        # relation with no role (51 short pieces of city street), joined end to end by position from the seafront
        # straight, anticlockwise. East along the seafront to the square left of Turn 1, round the blocks of the
        # modern city, west to the old walled town, up the very narrow climb beside its walls, round the top of the
        # hill, down again and back along the seafront, about two kilometres flat out. (The relation's 'pit_lane'
        # member is the pit lane.)
        'lap': 'members', 'lap_roles': ('',), 'lap_joined': 766787796,
        'start_role': 'start',        # the relation marks the grid with a node, on the seafront straight
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the relation carries the venue's name, which this game never shows: the corners go by their numbers)
        'extras': {'pitlane': [[1513267145]]},
    },
    'netherlands': {
        'file': 'netherlands.json', 'real_length': 4259,
        # the Grand Prix lap in the sand dunes beside the North Sea, way by way, in racing order (clockwise): the main
        # straight, the wide right of Turn 1, the left and the banked hairpin of Turns 2 and 3 (flat in this game),
        # over the dunes and down through the fast bends to the far end, back by the long right of Turns 9 and 10
        # and the chicane, and the long final right on to the straight. (The file's other ways are the pit lane and
        # three short service links, which are left out.)
        'lap': [1311522211, 1311522212, 1313671989, 1311522213, 1313671990, 1311522214, 1311522215, 1311522216,
                1311522217, 1311522218, 1311566938, 1311566937, 1313671991, 1311566939, 1313671992, 1311566940,
                1311710253, 24626850, 1311765615, 1311802779, 1311822339, 1311822340, 1311822341, 1311879069],
        # the start/finish line: metres along the first way (the main straight, from the exit of the last corner)
        'start': 470,
        'step': 4, 'smooth': 2.5,
        'keep_names': False,          # (the ways carry the venue's own names, which this game never shows: the corners go by their numbers)
        'extras': {'pitlane': [[38144527]]},
    },
    'madrid': {
        # (this map file is every road in the district, not only the circuit: the lap is picked out of it way by way)
        'file': 'madrid-streets.json', 'real_length': 5470,
        # the lap of the new street circuit round the exhibition halls on the north-east edge of Madrid, way by way,
        # in racing order (clockwise). Only seven short stretches are mapped as race track (about three kilometres in
        # all); the roads between them are the public and service roads the lap uses, so every metre comes from the
        # map and nothing is made up. West along the main straight, on the service road south of the halls, to the
        # left and right of Turns 1 and 2; north-west up the avenue on the halls' western side, cutting across two
        # roundabouts, and under the motorway; up the valley and round The Banked Bowl at the northern end (flat in
        # this game); back down through the sweeps and the hairpin, under the motorway again in a short tunnel; east
        # along the halls' northern side, south between the car parks, round the outside of the eastern hall and
        # right on to the main straight.
        'lap': [517956353, 517956351, 140749278, 517956352, 518393514,            # the main straight (service roads)
                1366550171,                                                       # Turns 1 and 2 (race track)
                1366550169, 1366550168, 23289136, 1378267450, 335668169, 1378267451, 1378267452, 34049751, 1366550166, 87096580,   # the avenue, the two roundabouts and the way under the motorway
                1366550177,                                                       # the valley, The Banked Bowl and the way back (race track)
                827423914, 1366550176,                                            # the tunnel under the motorway, and the halls' northern side
                1552313288, 1366550173, 140749280],                               # south between the car parks, and round the eastern hall
        # the start/finish line: metres along the first way (the main straight, about 300 m after the last corner and
        # 260 m before Turn 1)
        'start': 150,
        'step': 4, 'smooth': 4,       # (street corners are mapped as sharp angles where two roads meet: rounded a little more, as at Las Vegas)
        'keep_names': False,          # (the ways carry street names and the venue's own name, which this game never shows: the corners go by their numbers)
        # the pit lane: it leaves the track on the halls' eastern side and joins it again after Turn 2
        'extras': {'pitlane': [[1552567031]]},
        # the outlines of the buildings near the lap (the exhibition halls, the blocks of the new district), for the
        # scenery to stand plain shapes on: every 'building' way within this many metres of the lap and at least this big
        'shapes': {'buildings': {'tag': 'building', 'within': 560, 'min_area': 110, 'simplify': 1.5}},
    },
}

def metres(lat0):
    p = math.radians(lat0)
    return (111412.84 * math.cos(p) - 93.5 * math.cos(3 * p) + 0.118 * math.cos(5 * p),
            111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p) - 0.0023 * math.cos(6 * p))

def length(pts, closed=False):
    n = len(pts); return sum(math.dist(pts[i], pts[(i + 1) % n]) for i in range(n if closed else n - 1))

def resample(pts, step, closed):
    """points every 'step' metres along a line (for a closed loop the spacing is adjusted to fit exactly)"""
    src = pts + [pts[0]] if closed else pts
    total = length(src); n = max(2, round(total / step)); out = []; seg = 0; acc = 0.0
    count = n if closed else n + 1
    for k in range(count):
        d = total * k / n
        while seg < len(src) - 2 and acc + math.dist(src[seg], src[seg + 1]) < d:
            acc += math.dist(src[seg], src[seg + 1]); seg += 1
        L = math.dist(src[seg], src[seg + 1]) or 1; t = min(1, max(0, (d - acc) / L))
        out.append((src[seg][0] + (src[seg + 1][0] - src[seg][0]) * t, src[seg][1] + (src[seg + 1][1] - src[seg][1]) * t))
    return out

def smooth(pts, sigma, spacing):
    """a gentle rounding of the mapped corners (closed loop)"""
    r = int(3 * sigma / spacing); w = [math.exp(-0.5 * (j * spacing / sigma) ** 2) for j in range(-r, r + 1)]; s = sum(w); n = len(pts)
    return [(sum(w[j + r] * pts[(i + j) % n][0] for j in range(-r, r + 1)) / s, sum(w[j + r] * pts[(i + j) % n][1] for j in range(-r, r + 1)) / s) for i in range(n)]

def chain(ways, ids):
    out = []; nodes = []
    for k, wid in enumerate(ids):
        w = ways[wid]; g = [(p['lon'], p['lat']) for p in w['geometry']]; nd = list(w['nodes'])
        if nodes:
            if nd[0] != nodes[-1]:
                if nd[-1] == nodes[-1]: g.reverse(); nd.reverse()
                elif k == 1 and nd[0] == nodes[0]: out.reverse(); nodes.reverse()
                elif k == 1 and nd[-1] == nodes[0]: out.reverse(); nodes.reverse(); g.reverse(); nd.reverse()
                else: raise SystemExit(f'way {wid} does not join the one before it')
            g = g[1:]; nd = nd[1:]
        out += g; nodes += nd
    return out, nodes

def chain_by_position(ways, ids, closed=False):
    """join ways that have no node numbers: each is turned round if its far end is the nearer one; gaps are reported"""
    def gap(a, b): return math.hypot((a[0] - b[0]) * 80000, (a[1] - b[1]) * 111000)   # (roughly metres: only used to compare)
    out = []
    for k, wid in enumerate(ids):
        g = [(p['lon'], p['lat']) for p in ways[wid]['geometry']]
        if k == 0 and len(ids) > 1:
            nxt = [(p['lon'], p['lat']) for p in ways[ids[1]]['geometry']]
            if min(gap(g[0], nxt[0]), gap(g[0], nxt[-1])) < min(gap(g[-1], nxt[0]), gap(g[-1], nxt[-1])): g.reverse()
        elif out:
            if gap(out[-1], g[-1]) < gap(out[-1], g[0]): g.reverse()
            d = gap(out[-1], g[0])
            if d > 30: raise SystemExit(f'way {wid} is {d:.0f} m from the one before it')
            if d > 0.5: print(f'   (bridged {d:.1f} m before way {wid})')
            else: g = g[1:]
        out += g
    if closed:
        d = gap(out[-1], out[0])
        if d > 30: raise SystemExit(f'the lap does not close ({d:.0f} m apart)')
        if d <= 0.5: out = out[:-1]
    return out

def joined(ways, ids, first, backwards=False):
    """put ways in order by position: from 'first', each next one is the unused way with an end nearest the far end so far"""
    ll = lambda wid: [(p['lon'], p['lat']) for p in ways[wid]['geometry']]
    gap = lambda a, b: math.hypot((a[0] - b[0]) * 80000, (a[1] - b[1]) * 111000)
    order = [first]; g = ll(first); cur = g[0] if backwards else g[-1]; left = [w for w in ids if w != first]
    while left:
        d, wid, far = min((gap(cur, e), w, o) for w in left for e, o in ((ll(w)[0], ll(w)[-1]), (ll(w)[-1], ll(w)[0])))
        if d > 30: raise SystemExit(f'{len(left)} ways are left over: the nearest is {d:.0f} m away')
        order.append(wid); left.remove(wid); cur = far
    return order

def simplify(pts, tol):
    """fewer corners on an outline: a corner is dropped if it is less than 'tol' metres off the line between its neighbours' ends"""
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; L = math.dist(a, b) or 1e-9; worst = 0; at = 0
    for i in range(1, len(pts) - 1):
        d = abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / L if L > 1e-6 else math.dist(pts[i], a)
        if d > worst: worst = d; at = i
    return [a, b] if worst <= tol else simplify(pts[:at + 1], tol)[:-1] + simplify(pts[at:], tol)

def outlines(data, rule, proj, lap):
    """closed ways with a tag (buildings) near the lap: each [floors (0 if the map does not say), x, z, x, z, ...], biggest first"""
    out = []
    for e in data['elements']:
        t = e.get('tags', {}); g = e.get('geometry')
        if e['type'] != 'way' or rule['tag'] not in t or not g or len(g) < 4 or e['nodes'][0] != e['nodes'][-1]: continue
        q = [proj((p['lon'], p['lat'])) for p in g[:-1]]
        area = abs(sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))) / 2
        if area < rule['min_area'] or min(math.dist(v, p) for v in q for p in lap[::3]) > rule['within']: continue
        k = max(range(len(q)), key=lambda i: math.dist(q[i], q[0]))   # (cut the ring in two at its far corner, so both halves can be thinned)
        q = simplify(q[:k + 1], rule['simplify'])[:-1] + simplify(q[k:] + [q[0]], rule['simplify'])[:-1]
        if len(q) < 3: continue
        try: floors = int(float(t.get('building:levels', 0)))
        except ValueError: floors = 0
        out.append((area, [floors] + [round(v, 1) for p in q for v in p]))
    out.sort(key=lambda o: -o[0])
    return [o[1] for o in out]

def main(cid):
    C = CIRCUITS[cid]
    data = json.load(open(os.path.join(OSM, C['file'])))
    start_ll = None
    if 'relation' in C:
        rel = next(e for e in data['elements'] if e['type'] == 'relation' and e['id'] == C['relation'])
        ways = {m['ref']: {'id': m['ref'], 'geometry': m['geometry'], 'tags': {}} for m in rel['members'] if m['type'] == 'way'}
        for m in rel['members']:
            if m['type'] == 'node' and m.get('role') == C.get('start_role'): start_ll = (m['lon'], m['lat'])
        if C['lap'] == 'members':
            C['lap'] = [m['ref'] for m in rel['members'] if m['type'] == 'way' and (m.get('role') or '') in C.get('lap_roles', ('forward', 'backward'))]
            if C.get('lap_joined'): C['lap'] = joined(ways, C['lap'], C['lap_joined'], C.get('lap_reversed', False))
        ll = chain_by_position(ways, C['lap'], True)
        join = lambda ids: (chain_by_position(ways, ids), None)
    else:
        ways = {e['id']: e for e in data['elements'] if e['type'] == 'way'}
        ll, nodes = chain(ways, C['lap'])
        if nodes[0] != nodes[-1]: raise SystemExit('the lap does not close')
        ll = ll[:-1]
        join = lambda ids: chain(ways, ids)
    lon0 = (min(p[0] for p in ll) + max(p[0] for p in ll)) / 2; lat0 = (min(p[1] for p in ll) + max(p[1] for p in ll)) / 2
    mx, my = metres(lat0)
    proj = lambda p: ((p[0] - lon0) * mx, -(p[1] - lat0) * my)
    raw = [proj(p) for p in ll]
    raw_len = length(raw, True)
    if start_ll:   # the start line is a point on the map: how far round the mapped lap is it?
        sx, sy = proj(start_ll); best = 1e9; d = 0
        for i in range(len(raw)):
            a, b = raw[i], raw[(i + 1) % len(raw)]; L = math.dist(a, b) or 1
            t = max(0, min(1, ((sx - a[0]) * (b[0] - a[0]) + (sy - a[1]) * (b[1] - a[1])) / L / L))
            dd = math.hypot(a[0] + (b[0] - a[0]) * t - sx, a[1] + (b[1] - a[1]) * t - sy)
            if dd < best: best = dd; C['start'] = d + L * t
            d += L
        print(f'   start line {C["start"]:.0f} m along the first way ({best:.1f} m from the mapped lap)')
    # where each named way sits along the mapped lap (for corner names)
    names = []; d = 0; i = 0
    for wid in C['lap']:
        if 'relation' in C: break   # (a relation's members carry no names)
        w = ways[wid]; n = len(w['geometry']) - 1; seg = sum(math.dist(raw[(i + j) % len(raw)], raw[(i + j + 1) % len(raw)]) for j in range(n))
        if w.get('tags', {}).get('name'): names.append([w['tags']['name'], d, d + seg])
        d += seg; i += n
    fine = resample(raw, 1.0, True)
    sp = length(fine, True) / len(fine)
    fine = smooth(fine, C['smooth'], sp)
    # start the loop at the start/finish line
    k0 = round(C['start'] / sp) % len(fine); fine = fine[k0:] + fine[:k0]
    pts = resample(fine, C['step'], True)
    final_len = length(pts, True)
    scale = final_len / raw_len
    names = [[nm, round(((a - C['start']) * scale) % final_len), round(((b - C['start']) * scale) % final_len)] for nm, a, b in names]
    extras = {}
    for key, runs in C.get('extras', {}).items():
        extras[key] = []
        for ids in runs:
            g, _ = join(ids)
            line = resample([proj(p) for p in g], 6.0, False) if len(g) > 2 or key != 'bridges' else [proj(p) for p in g]
            extras[key].append([round(v, 1) for p in line for v in p])
    for n in names: print('  ', n)
    if C.get('keep_names') is False: names = []
    flat = [round(v, 2) for p in pts for v in p]
    # the raw mapped outline too, for checking the game's track against the map (not used when racing)
    outline = [round(v, 1) for p in raw for v in p]
    geo = {'id': cid, 'source': 'OpenStreetMap contributors (ODbL), ' + data.get('osm3s', {}).get('timestamp_osm_base', ''),
           'realLength': C['real_length'], 'mappedLength': round(raw_len, 1), 'length': round(final_len, 1), 'step': C['step'],
           'origin': [round(lon0, 6), round(lat0, 6)], 'pts': flat, 'names': names, 'extras': extras, 'outline': outline}
    for key, rule in C.get('shapes', {}).items():   # (only a circuit that asks for them has any: the others' files are unchanged)
        geo.setdefault('shapes', {})[key] = outlines(data, rule, proj, pts); print(f'   {key}: {len(geo["shapes"][key])} outlines')
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, cid + '.geo.js'), 'w') as f:
        f.write(f'// Made by tools/build_circuit.py from OpenStreetMap data. (c) OpenStreetMap contributors, Open Database Licence (ODbL).\n')
        f.write('// pts: the centre line as x, z pairs in metres (x east, z south), a closed loop in racing direction from the start line.\n')
        f.write('export const GEO = ' + json.dumps(geo, separators=(',', ':'), ensure_ascii=False) + ';\n')
    area = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts))) / 2   # (z runs south, so a positive area is clockwise on the map)
    print(f'   raced {"clockwise" if area > 0 else "anticlockwise"}')
    print(f'{cid}: mapped {raw_len:.1f} m, in game {final_len:.1f} m, real {C["real_length"]} m ({(final_len / C["real_length"] - 1) * 100:+.2f}%), {len(pts)} points')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'monza')
