"""Park City, Utah, USA."""

grid, source, canopy = 'utm12', 'overture', 'EPSG:32612'
middle = 454945, 4498909
columns, rows = 26, 28
rim = 6400, 6400, 6400, 6400
tree_line, ice = 3100, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(40.59261, -111.56162),
    trees=3000,
    villages=[
        (40.64815, -111.50152, 40, 470),
        (40.64161, -111.49408, 40, 420),
        (40.66654, -111.48974, 40, 470),
        (40.67298, -111.49402, 34, 530),
        (40.66993, -111.51004, 40, 560),
        (40.66398, -111.51854, 39, 500),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    "Stein's Way": 'Stone Way',
    'Ligity Split': 'Quick Split',
    "Picabo's Run": "Magpie's Run",
    'Trump': 'Trumpet',
    'Charlie Brown': 'Charlie',
    'X-Files': 'Files',
    'Serenity/F.I.S.': 'Serenity',
    "Men's SL": 'Slalom Hill',
    "Ladie's SL": 'Slalom Lane',
    "McDonald's Meadow": "Miner's Meadow",
    'Iron Man': 'Iron Miner',
    'Zip-A-Dee': 'Zipper',
    '10420': '',
    'Glory Hole': 'Glory Hollow',
    'Upper MAinline': 'Upper Mainline',
    'Assesment': 'Assessment',
    'Challanger': 'Challenger',
    'Portuguse Gap': 'Portuguese Gap',
    'Painted horse': 'Painted Horse',
    'South fork': 'South Fork',
    'Golden spruce': 'Golden Spruce',
    'turns': 'Turns',
    'Buckkeye': 'Buckeye',
    'Persistance': 'Persistence',
    "Abba's Alley": 'Alder Alley',
    'Thunder Rd': 'Thunder Road',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((5485, 2488), (-4171, -2471), (-4727, -4820), (2328, 2837))
no_run = ((4335.9, 3372.8), (2491.9, 3215.4))
moved = {(-3170,-1888.4): ((-3173.1, -1840.2), None)}
left_out = ((6619.7, 4892.0, 5150.7, 4262.2),)
# end

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('1166', 'Western Trail'): ('', 'Western Trail'),
    ('', 'Dutch Hallow'): ('', 'Dutch Hollow'),
    ('', 'Headwall Forrest'): ('', 'Headwall Forest'),
}
