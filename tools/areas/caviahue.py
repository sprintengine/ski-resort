"""Caviahue, Neuquén, Argentina."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 315757, 5808213
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1850, 2800
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-37.83434, -71.07329): 2043,
}
relief = dict(
    top=(-37.84728, -71.113),
    trees=1750,
    villages=[
        (-37.83547, -71.08683, 6, 150),
        (-37.86065, -71.06838, 7, 570),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Aguila': 'Águila',
    'Mallin': 'Mallín',
    'Nandu': 'Ñandú',
    'Buho': 'Búho',
    'T-bar Caviahue': 'T-Bar Caviahue',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
left_out = ((-228.4, 170.1, 23.6, 566.5),)
# end
