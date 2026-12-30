"""Killington, Vermont, USA."""

grid, source, canopy = 'utm18', 'overture', 'EPSG:32618'
middle = 677471, 4832791
columns, rows = 18, 18
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1250, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(43.60474, -72.81869),
    trees=1150,
    villages=[
        (43.66005, -72.79254, 22, 560),
        (43.5967, -72.78209, 13, 400),
        (43.64379, -72.77571, 13, 530),
        (43.64726, -72.78836, 20, 480),
        (43.63469, -72.78081, 15, 450),
        (43.66578, -72.78354, 8, 420),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'The Stash': 'The Hideout',
    "Lil' Stash": 'Little Hideout',
    'Stash Way': 'Hideout Way',
    'Skyewalker': 'Skye Walk',
    'FIS': 'Race Pitch',
    'Edgemont/Whiffletree': 'Edgemont',
    'Chop Chop': 'Chopper',
    'Bushwacker': 'Bushwhacker',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-842, 163), (-1443, 193), (-3401, -3093), (1348, 2694), (-139, 2856), (-1024, 1682), (-730, 2593), (-1359, 190))
# end
