"""Gulmarg, Jammu and Kashmir, India."""

grid, source, canopy = 'utm43x', 'overture', 'EPSG:32643'
middle = 441629, 3765479
columns, rows = 16, 14
rim = 6400, 6400, 6400, 6400
tree_line, ice = 3500, 4400
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (34.02044, 74.33699): 4143,
    (34.01589, 74.33106): 4218,
}
relief = dict(
    top=(34.01828, 74.34596),
    trees=3400,
    villages=[
        (34.05476, 74.39965, 17, 450),
        (34.05865, 74.37718, 14, 510),
        (34.0483, 74.38105, 19, 500),
        (34.05699, 74.34598, 7, 120),
        (34.03712, 74.4108, 8, 300),
        (34.0551, 74.38516, 8, 490),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Gulmarg Gondola G1-G2': 'Gulmarg Gondola',
    'Gulmarg Gondola G3-G4': 'Apharwat Gondola',
    'Kongdoori - Marry Shoulder': 'Kongdoori - Mary Shoulder',
    'T-Lift-1': 'T-Bar 1',
    'T-Lift- 2': 'T-Bar 2',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
left_out = ((2063.6, -2457.5, 1841.4, -2359), (1803, -2561.1, 1795.1, -2332.7))
moved = {(-61.2,-486.4,-2015.6,1103.5): ((-80.6, -470.6), None)}
# end

# By hand
no_pylon = ((-206.1, -365.3),)
