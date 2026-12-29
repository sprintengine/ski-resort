"""Corralco, Araucanía, Chile."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 276029, 5746611
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1750, 2500
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
relief = dict(
    top=(-38.38334, -71.57686),
    trees=1650,
    villages=[
        (-38.40918, -71.55142, 6, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Cóndor oeste': 'Cóndor Oeste',
    'Aguilas': 'Águilas',
    'Escuelita Oeste Adultos': 'Escuelita Oeste',
    'Escuelita Este Niños': 'Escuelita Este',
}
# end of names
