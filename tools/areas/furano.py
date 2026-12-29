"""Furano, Hokkaido, Japan."""

grid, source, canopy = 'utm54x', 'overture', 'EPSG:32654'
middle = 608599, 4798689
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1500, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (43.30916, 142.31166): 1330.9,
    (43.33456, 142.37337): 290.3,
}
relief = dict(
    top=(43.32432, 142.31925),
    trees=1400,
    villages=[
        (43.34392, 142.36831, 40, 450),
        (43.35319, 142.37636, 31, 440),
        (43.31882, 142.36702, 24, 450),
        (43.35062, 142.36751, 18, 410),
        (43.33815, 142.36216, 20, 510),
        (43.3567, 142.36372, 8, 170),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Sailer': 'Upper Downhill',
    'Spies': 'Steep Lane',
    'Ladies Downhill': 'Long Downhill',
    'Azeria': 'Azalea',
    'ロマンス': 'Romance',
    'プリンス': 'Lower Prince',
    '連絡C': 'Link C',
    '富良野西岳': 'Mt. Furano-Nishi',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(456.7,-1013.0): ((427.2, -1007.6), None)}
# end
