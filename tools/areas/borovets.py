"""Borovets, Rila, Bulgaria."""

grid, source, canopy = 'utm34x', 'overture', 'EPSG:32634'
middle = 714223, 4679295
columns, rows = 12, 16
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2100, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (42.21083, 23.59792): 2526,
    (42.20868, 23.59838): 2532,
    (42.22007, 23.59846): 2327,
    (42.21306, 23.61242): 2495,
    (42.22592, 23.62163): 2208,
    (42.22805, 23.59949): 2187,
    (42.22663, 23.58062): 2369,
    (42.24072, 23.57413): 2115,
    (42.2631, 23.5798): 1517,
}
relief = dict(
    top=(42.2075, 23.57656),
    trees=2000,
    villages=[
        (42.26623, 23.60444, 21, 450),
        (42.2603, 23.58301, 6, 170),
        (42.22573, 23.58028, 6, 120),
        (42.27102, 23.61648, 7, 280),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Гроба': 'Groba',
    'Бандерата': 'Banderata',
    'Popangelov': 'Malina',
    'Sitnyakovo Royal Residence Ski Way': 'Sitnyakovo Ski Way',
    'Surface Lift Sitnyakovo': 'Sitnyakovo Surface Lift',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((178, -2611), (262, -2828), (358, -3077))
# end
