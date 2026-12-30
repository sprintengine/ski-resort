"""Geilo, Buskerud, Norway."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 456225, 6710799
columns, rows = 12, 14
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1080, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(60.55502, 8.18453),
    trees=980,
    villages=[
        (60.54195, 8.2365, 40, 510),
        (60.52916, 8.17985, 40, 440),
        (60.53882, 8.2184, 40, 490),
        (60.51967, 8.19396, 40, 480),
        (60.50405, 8.22517, 31, 510),
        (60.54809, 8.19893, 40, 480),
    ],
)

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(-225.8,1076.1,-41.3,2103.2): ((-255.3, 1081.4), None), (-219.6,1053.8,25.3,2190.3): ((-248.9, 1060.1), None)}
# end
