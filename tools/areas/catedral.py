"""Cerro Catedral, Bariloche, Argentina."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 293245, 5439455
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1700, 2600
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-41.17957, -71.49082): 2092,
}
relief = dict(
    top=(-41.16936, -71.48643),
    trees=1600,
    villages=[
        (-41.16896, -71.43762, 40, 430),
        (-41.16211, -71.43824, 16, 360),
        (-41.16541, -71.46217, 6, 380),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'FIS': 'La Larga',
    'Copper Mountain': 'Cobre',
    'Dinko': 'El Pionero',
    'Princessa III': 'Princesa III',
    'Panoramica': 'Panorámica',
    'Circuito Bosque encantado': 'Bosque Encantado',
    'La hoya': 'La Hoya',
    'Cañadon': 'Cañadón',
    'Del Mallin': 'Del Mallín',
    'Condor Sud': 'Cóndor Sur',
    'Triple Park': 'Triple',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-517, -504),)
moved = {(230.3,-1213.6): ((202.8, -1225.6), None), (-681.1,648.8): ((-708.7, 660.7), None)}
# end

renamed['2000'] = 'Lift 2000'  # the number alone says nothing
