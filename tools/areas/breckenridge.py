"""Breckenridge, Colorado, USA."""

grid, source, canopy = 'utm13', 'overture', 'EPSG:32613'
middle = 407045, 4370089
columns, rows = 14, 14
rim = 6400, 6400, 6400, 6400
tree_line, ice = 3600, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(39.47273, -106.10133),
    trees=3500,
    villages=[
        (39.48054, -106.04228, 40, 500),
        (39.49265, -106.04193, 38, 580),
        (39.46744, -106.04567, 40, 450),
        (39.48314, -106.05841, 40, 560),
        (39.49932, -106.06302, 40, 490),
        (39.47732, -106.05085, 28, 470),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Devils Crotch': "Devil's Notch",
    "Devil's Crotch": "Devil's Notch",
    'Cucumber #2': 'Cucumber',
    'Freeway Terrain Park & Pipe': 'Freeway Terrain Park',
    'FIVE SuperChair': 'Five SuperChair',
    'Power line': 'Power Line',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((75, 973), (-667, 991))
no_run = ((-1126.4, 716.7),)
moved = {(1106.0,-582.0): ((1088.6, -606.4), None)}
# end
