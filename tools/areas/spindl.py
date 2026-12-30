"""Špindlerův Mlýn, Giant Mountains, Czechia."""

grid, source, canopy = 'utm33', 'overture', 'EPSG:32633'
middle = 542281, 5619131
columns, rows = 16, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1300, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(50.69884, 15.65406),
    trees=1200,
    villages=[
        (50.72423, 15.59754, 39, 480),
        (50.73029, 15.61148, 30, 500),
        (50.73676, 15.60742, 9, 120),
        (50.71469, 15.58103, 18, 470),
        (50.73424, 15.56694, 11, 310),
        (50.72594, 15.63596, 13, 530),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'innogy line Svatý Petr': 'Svatý Petr',
    'verva červená': 'Červená',
    'efecta turistická': 'Turistická',
    'Svatý Petr - FIS World Cup': 'Svatý Petr - Slalomová',
    'Svatý Petr - Červená FIS': 'Svatý Petr - Červená',
    'Ziegenrücken': 'Kozí hřbety',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((1253, 1714), (-1218, -2069))
# end
