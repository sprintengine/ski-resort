"""Portillo, Valparaíso, Chile."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 393797, 6366155
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 100, 4500
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-32.8287, -70.15277): 4222,
}
relief = dict(
    top=(-32.83069, -70.12225),
    trees=50,
    villages=[
        (-32.83593, -70.12899, 11, 260),
        (-32.84581, -70.11854, 9, 370),
        (-32.84571, -70.12897, 6, 210),
    ],
)
