"""Valle Nevado and La Parva, Santiago, Chile."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 381655, 6310723
columns, rows = 18, 14
rim = 6400, 6400, 6400, 6400
tree_line, ice = 100, 4800
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-33.34616, -70.26964): 3339,
    (-33.33775, -70.24867): 3300,
    (-33.33183, -70.25377): 3485,
}
relief = dict(
    top=(-33.32082, -70.2318),
    trees=50,
    villages=[
        (-33.35034, -70.31143, 40, 350),
        (-33.33447, -70.28868, 35, 340),
        (-33.34711, -70.29195, 22, 460),
        (-33.35692, -70.25127, 12, 400),
        (-33.34675, -70.25199, 6, 120),
        (-33.32719, -70.28396, 6, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    '3 - Flores': 'Flores',
    '2 - Alpha': 'Alpha',
    '10 - Parva Chica': 'Parva Chica',
    '9 - Enlace': 'Enlace',
    '13 - Osito': 'Osito',
    '11 - Manzanito': 'Manzanito',
    '12 - Paloma': 'Paloma',
    '15 - Fabres': 'Fabres',
    '7 - Franciscano': 'Franciscano',
    '5 - Nevada': 'Nevada',
    '8 - Las Vegas': 'Las Vegas',
    '1- Las Águilas': 'Las Águilas',
    '6 - Piuquenes': 'Piuquenes',
    '4 - Tórtolas': 'Tórtolas',
    'Las vegas': 'Las Vegas',
    'A Todo Pulmon': 'A Todo Pulmón',
    'Lomo flores': 'Lomo Flores',
    'La parva Chica': 'La Parva Chica',
    'Quebrada las Flores': 'Quebrada Las Flores',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((2134, 1378),)
moved = {(-1597.8,88.1,-1425.6,-88.7): ((-1576.3, 109.0), None)}
# end
