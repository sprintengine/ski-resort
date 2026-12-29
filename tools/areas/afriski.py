"""Afriski, Maluti Mountains, Lesotho."""

grid, source, canopy = 'utm35sx', 'overture', 'EPSG:32735'
middle = 668121, 6810797
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 100, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
relief = dict(
    top=(-28.81654, 28.71983),
    trees=50,
    villages=[
        (-28.8298, 28.72976, 11, 510),
        (-28.82182, 28.72849, 11, 320),
    ],
)
