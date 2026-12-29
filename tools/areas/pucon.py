"""Pucón, Araucanía, Chile."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 245193, 5635505
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1500, 2300
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
relief = dict(
    top=(-39.40251, -71.94751),
    trees=1400,
    villages=[
        (-39.37184, -71.96853, 6, 290),
        (-39.37464, -71.94264, 6, 200),
        (-39.3918, -71.95974, 6, 320),
    ],
)
