"""Mount Buller, Victoria, Australia."""

grid, source, canopy = 'utm55sx', 'overture', 'EPSG:32755'
middle = 450197, 5888515
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1780, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-37.16457, 146.43204): 1558,
    (-37.14463, 146.42586): 1805,
    (-37.14736, 146.43354): 1733,
    (-37.13974, 146.45517): 1490,
}
relief = dict(
    top=(-37.14451, 146.42791),
    trees=1680,
    villages=[
        (-37.1469, 146.45293, 24, 500),
        (-37.14653, 146.44438, 12, 390),
        (-37.14734, 146.43397, 7, 460),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Lydia Lassila': 'Cow Camp',
    'Lydia’s Access': 'Cow Camp Access',
    "Men's Downhill": 'Long Downhill',
    "Women's Downhill": 'Steep Downhill',
    'Lower Men’s': 'Lower Downhill',
    'Lower Men’s Traverse': 'Lower Downhill Traverse',
    'Rossignol Racecourse': 'Race Hill',
    "Fanny's Finish": 'Fast Finish',
    'Poma Line': 'Drag Line',
    'Mount Buller (Marnong)': 'Mount Buller',
    'Hangmans Drop': "Hangman's Drop",
    'Laycocks Lane': "Laycock's Lane",
    'Potters Lane': "Potter's Lane",
}
# end of names
