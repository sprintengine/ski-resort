"""Verbier, Valais, Switzerland."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 366203, 5107271
columns, rows = 30, 28
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2200, 2900
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(46.08006, 7.31836),
    trees=2100,
    villages=[
        (46.06569, 7.21847, 40, 300),
        (46.08153, 7.21255, 40, 480),
        (46.06274, 7.25078, 40, 300),
        (46.05379, 7.26319, 39, 440),
        (46.15027, 7.18345, 40, 520),
        (46.16092, 7.24605, 40, 370),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'FIS': 'Piste des Bosses',
    'La Pasay-FIS': 'La Pasay Bosses',
    'La Pasay FIS': 'La Pasay Bosses',
    'TSCD6/10 Prarion Telemixt': 'Prarion',
    'TMX Savoleyres': 'Savoleyres',
    'Tsai': 'Tsaï',
    'Grand tsai': 'Grand Tsaï',
    'Greppon Blanc 1&2 inf.': 'Greppon Blanc bas',
    'Greppon Blanc 1&2 sup.': 'Greppon Blanc haut',
    'Les Chottes-La Meina-Greppon Blanc': 'Les Chottes',
    'Grand-Tsai': 'Grand-Tsaï',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((6494, -5814), (1389, -6039), (916, -4732))
moved = {(-2652.2,-1159.3): ((-2676.3, -1177.1), None), (-3415.0,-2924.2): (None, (-3827.6, -1973.8))}
# end
