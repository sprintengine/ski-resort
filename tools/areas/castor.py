"""Cerro Castor, Tierra del Fuego, Argentina."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 564657, 3936517
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 650, 1300
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
relief = dict(
    top=(-54.70578, -67.9988),
    trees=550,
    villages=[
        (-54.71903, -68.02618, 8, 180),
        (-54.72524, -68.01904, 8, 240),
        (-54.71827, -68.00816, 6, 480),
    ],
)
