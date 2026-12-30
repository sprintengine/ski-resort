"""Narvik, Nordland, Norway."""

grid, source, canopy = 'utm33', 'overture', 'EPSG:32633'
middle = 599783, 7591519
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 480, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
sea = True
base = 0
relief = dict(
    top=(68.42147, 17.48154),
    trees=380,
    villages=[
        (68.43901, 17.43839, 40, 560),
        (68.4427, 17.42126, 40, 490),
        (68.43661, 17.40189, 40, 410),
        (68.42113, 17.3676, 40, 410),
        (68.41488, 17.39304, 40, 380),
        (68.44153, 17.45663, 40, 390),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Black Kid': 'Svartløypa',
    'Gondolen i Narvikfjellet': 'Narvikfjellet Gondol',
}
# end of names

# By hand
left_out = (*globals().get('left_out', ()), (-1669.1, 644.4, -1918.1, 1683.1), (-1838.4, 1578.3, -1916.1, 2195.9))
