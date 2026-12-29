"""Chapelco, Neuquén, Argentina."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 304121, 5546341
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1750, 3000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
relief = dict(
    top=(-40.22185, -71.30037),
    trees=1650,
    villages=[
        (-40.19604, -71.29885, 26, 440),
        (-40.19809, -71.32026, 12, 330),
        (-40.1862, -71.33122, 8, 300),
        (-40.2084, -71.30335, 6, 370),
        (-40.18981, -71.31919, 7, 320),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Travesia Baja': 'Travesía Baja',
    'Conexión Lift Puente Mallin': 'Conexión Lift Puente Mallín',
    'Silla Del Mocho': 'Silla del Mocho',
    'Poma del Filo': 'Lift del Filo',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-79, -1453),)
moved = {(-27.2,-826.7): ((-25.4, -796.8), None)}
# end
