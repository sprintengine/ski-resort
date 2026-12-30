"""Hafjell, Innlandet, Norway."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 579785, 6789681
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1020, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(61.23185, 10.52188),
    trees=920,
    villages=[
        (61.24769, 10.44425, 40, 520),
        (61.23892, 10.44398, 40, 330),
        (61.25714, 10.50349, 39, 490),
        (61.23167, 10.45141, 40, 340),
        (61.225, 10.50841, 40, 540),
        (61.2437, 10.48316, 40, 510),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'AUDI Ski Run': 'Nedre løype',
    'Olympialøypa': 'Storløypa',
    'KIDS Gaia': 'Gaia',
    'Hafjellhoppene': 'Hoppene',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(-634.1,-652.0): ((-608.0, -666.7), None)}
# end
