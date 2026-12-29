"""Cortina d'Ampezzo, Veneto, Italy."""

grid, source, canopy = 'utm33', 'overture', 'EPSG:32633'
middle = 278067, 5156791
columns, rows = 30, 22
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2250, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(46.55175, 12.06764),
    trees=2150,
    villages=[
        (46.53951, 12.13524, 40, 510),
        (46.53347, 12.14053, 40, 420),
        (46.54651, 12.13946, 40, 510),
        (46.51471, 12.14452, 27, 460),
        (46.54406, 12.15226, 27, 450),
        (46.53384, 12.12192, 33, 550),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Stratofana (Olimpia delle Tofane)': 'Stratofana',
    'Olympia Pocol': 'Pocol',
    'Olympia': 'Pocol',
    'Cortina Skyline (Son dei Prade - Cianzopè)': 'Son dei Prade - Cianzopè',
    'Cortina Skyline (Cianzopè - Bai de Dones)': 'Cianzopè - Bai de Dones',
    'Roncato - Festis (Tofana Express)': 'Roncato - Festis',
    'Monti/Zardini': 'Monti',
    'Faloriai Normale': 'Faloria Normale',
    'Raccordo Pié Tofana': 'Raccordo Piè Tofana',
    '5 Torri': 'Cinque Torri',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-200, -931), (-1459, -926), (-1141, -1275))
no_run = ((-2030.6, -1021.7), (-2266.8, -1011.1))
moved = {(713.1,-1791.7): (None, (-76.5, -1731.2)), (-108.2,-1743.8): (None, (-1437.4, -2217.5))}
# end
