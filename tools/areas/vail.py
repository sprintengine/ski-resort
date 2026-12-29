"""Vail, Colorado, USA."""

grid, source, canopy = 'utm13', 'overture', 'EPSG:32613'
middle = 384035, 4384563
columns, rows = 20, 20
rim = 6400, 6400, 6400, 6400
tree_line, ice = 3550, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(39.57305, -106.30792),
    trees=3450,
    villages=[
        (39.64505, -106.39506, 27, 510),
        (39.64189, -106.38191, 29, 460),
        (39.63707, -106.29948, 27, 480),
        (39.64199, -106.40644, 19, 530),
        (39.6394, -106.35753, 15, 430),
        (39.63219, -106.40919, 18, 470),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Red Zinger': 'Red Ginger',
    "Pepi's Face": 'Village Face',
    "Lindsey's": 'Lower International',
    'Slifer Express': 'Village Way',
    'Gondola One': 'Village Gondola',
    'Windisch Way': 'Windy Way',
    "Ruder's Run": 'Race Run',
    'Golden Peak Race': 'Golden Peak Course',
    'Black Forest Racing': 'Black Forest Course',
    'Genghis Kahn': 'Genghis Khan',
    'In The Wuides': 'In the Weeds',
    "Ranger Racoon's Escape": "Racoon's Escape",
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((1735, 4193),)
# end
