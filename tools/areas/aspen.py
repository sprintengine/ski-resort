"""Aspen Snowmass, Colorado, USA."""

grid, source, canopy = 'utm13', 'overture', 'EPSG:32613'
middle = 334487, 4338017
columns, rows = 26, 20
rim = 6400, 6400, 6400, 6400
tree_line, ice = 3600, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(39.16003, -106.96467),
    trees=3500,
    villages=[
        (39.21883, -106.85901, 19, 410),
        (39.21413, -106.93517, 40, 550),
        (39.20961, -106.85951, 16, 480),
        (39.20496, -106.95124, 36, 510),
        (39.18777, -106.84934, 30, 550),
        (39.20511, -106.93953, 21, 490),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Lower Olympic': 'Lower Alpine Bowl',
    'Olymic Bowl Exit': 'Alpine Bowl Exit',
    'Upper Stein': 'Upper Steep',
    'Lower Stein': 'Lower Steep',
    "Reidar's": 'Ridge Bumps',
    "Friedl's": 'Founders Run',
    'Superpipe': 'The Pipe',
    'Grand Pr': 'Grand Way',
    'Exibition': 'Exhibition',
    'Riverside Dr.': 'Riverside Drive',
    'Midway Ave': 'Midway Avenue',
    'Suzi Q.': 'Suzi Q',
    'T-Lazy Catwalk': 'Lazy Catwalk',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((3849, 3814), (3663, 3739), (3603, -696), (4129, 3819))
moved = {(-2844.3,-3691.3): ((-2864.1, -3668.8), None), (5225.8,-492.3): ((5220.7, -462.7), None), (-2984.0,-3482.3): ((-3015.4, -3437.2), None)}
# end
