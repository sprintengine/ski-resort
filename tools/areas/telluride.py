"""Telluride, Colorado, USA."""

grid, source, canopy = 'utm13', 'overture', 'EPSG:32613'
middle = 250439, 4199971
columns, rows = 12, 14
rim = 6400, 6400, 6400, 6400
tree_line, ice = 3600, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(37.89914, -107.8226),
    trees=3500,
    villages=[
        (37.93747, -107.81397, 40, 420),
        (37.94234, -107.86191, 20, 510),
        (37.93678, -107.80601, 10, 150),
        (37.94002, -107.82135, 14, 300),
        (37.9397, -107.84638, 17, 530),
        (37.93358, -107.85366, 24, 500),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Allais Alley': 'Aspen Alley',
    'Hoot Brown Terrain Park': 'Terrain Park',
    'Chondola': 'Meadows Chondola',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((1757, -1299), (872, 140), (729, -2053), (804, 351))
# end

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('', "Wozzley's Way"): ('', "Woozley's Way"),
}
