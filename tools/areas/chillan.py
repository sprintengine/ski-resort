"""Nevados de Chillán, Ñuble, Chile."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 285259, 5914115
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2050, 2900
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-36.89937, -71.44063): 1883,
    (-36.89831, -71.3865): 2560,
}
relief = dict(
    top=(-36.88086, -71.39981),
    trees=1950,
    villages=[
        (-36.9091, -71.42298, 12, 390),
        (-36.9048, -71.41272, 9, 400),
        (-36.91799, -71.42153, 6, 120),
        (-36.8899, -71.40345, 7, 440),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Golf': 'Campo',
    'Out Hotel Termas Chillan': 'Salida Termas',
    'In Hotel Termas Chillán': 'Entrada Termas',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(-91.5,309.6,470.1,-341.2): ((-68.8, 329.2), None), (-100.5,299.7): ((-81.4, 276.6), None)}
# end
