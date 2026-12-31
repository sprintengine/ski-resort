"""Whistler and Blackcomb, in the Coast Mountains of Canada."""

grid, source, canopy = 'utm10', 'overture', 'EPSG:32610'
# From Creekside to the Blackcomb Glacier, and from the villages to the Flute Bowl.
middle = 504897, 5547491
columns, rows = 20, 20
rim = 6400, 6400, 6400, 9472
tree_line, ice = 1900, 2050

# Its towers are 65 m tall, and nothing stands in the valley between them.
tallest = {'Peak 2 Peak Gondola': 90}
# Both halves of the gondola stop in one house. The game builds two, so the upper one begins a little further up.
moved = {'Blackcomb Gondola Upper': ((591.2, -3017.3), None)}
# This one begins in the middle station of the Excalibur Gondola and goes round it, right through the queue of the upper half.
begins = {(-875, -3492.5): 48}
no_pylon = (1322.7, -3055.9), (-937.7, 906.8)
# The woods of the coast are the thickest of all the areas.
grove = 3
# The chutes and the bowls are left as they are, and anybody may still ski there.
wild = ('expert',)
backcountry = False
not_groomed = 'CLOSED', 'Chairlift', 'Glades', 'Gondola', 'Gondolar', 'Adventure Zone', 'Halfpipe', 'Ski Areas', 'Wet Dreams', 'Come Chute', 'Hooker', 'Winky Pop'
forget = ' - Lower', ' - Middle', ' - Upper'
# Brands and people, whose names are not ours to use.
renamed = {
    'Olympic': 'Village Meadow',
    'Lower Olympic': 'Lower Village Meadow',
    'Upper Olympic': 'Upper Village Meadow',
    'Olympic Chair': 'Village Meadow Chair',
    'Peak 2 Peak Gondola': 'Summit Link Gondola',
    'Kadenwood Gondola': 'Creekside Woods Gondola',
    'Kadenwood': 'Creekside Woods',
    'Lower Kadenwood Trail': 'Lower Creekside Woods Trail',
    'Upper Kadenwood Trail': 'Upper Creekside Woods Trail',
    'Dakine': 'Windward',
    'Vaurnet Beach': 'Sunny Beach',
    'Hershey Highway': 'Cocoa Road',
    'Dave Murray Downhill': 'Creekside Downhill',
    "Ross's Gold": "Prospector's Gold",
    "Lower McConkey's": 'Lower Snowdrift',
    'Upper McConkeys': 'Upper Snowdrift',
    'Saudan Couloir Traverse': 'Couloir Traverse',
    'Davies Dervish': 'Dervish',
    'James Brown': 'Brown Bear',
}
relief = dict(
    top=(50.0593, -122.9576),
    trees=1750,
    villages=[
        (50.1150, -122.9545, 40, 600),  # Whistler Village
        (50.1150, -122.9455, 20, 350),  # Upper Village
        (50.0945, -122.9885, 18, 350),  # Creekside
    ],
)

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('', 'Secrect Bowl Traverse (High Side)'): ('', 'Secret Bowl Traverse (High Side)'),
    ('', 'Rendevous Drive'): ('', 'Rendezvous Drive'),
    ('', 'Buzz Cut Connecter'): ('', 'Buzz Cut Connector'),
    ('', 'Jersey Cream wall'): ('', 'Jersey Cream Wall'),
}
