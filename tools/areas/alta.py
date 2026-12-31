"""Alta and Snowbird, Utah, USA."""

grid, source, canopy = 'utm12', 'overture', 'EPSG:32612'
middle = 445987, 4491463
columns, rows = 16, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 3200, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(40.56105, -111.64522),
    trees=3100,
    villages=[
        (40.58638, -111.64868, 16, 460),
        (40.58976, -111.63676, 7, 310),
        (40.59316, -111.62408, 7, 420),
        (40.57335, -111.6121, 7, 490),
        (40.58069, -111.66101, 8, 510),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Taint': 'Tint',
    'Hubba Bubba': 'Hubbub',
    'Dick Bass Highway': 'Bass Highway',
    'Condo & Bypass Rd. Parking Access': 'Bypass Road Access',
    'Twin Peaks (west)': 'West Twin Peak',
    'Twin Peaks (east)': 'East Twin Peak',
    'Rasta Chutes': 'Rustler Chutes',
    'Organ Grinder': 'Barrel Organ',
    'Niagra': 'Niagara',
    'High Traverse (Upper Level)': 'Upper High Traverse',
    'S.T.H.': 'Steep Traverse',
    'Our Lady of the Snows Center Station Church': 'Our Lady of the Snows',
    'Luckey Boy': 'Lucky Boy',
    'Santa Clause': 'Santa Claus',
    'Get Serious Chute #1': 'Get Serious Chute',
    'Get Serious Chute #3': 'Get Serious Chute',
    'Hot Lips Gully': 'Hot Rocks Gully',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((2971, -108),)
moved = {(1483.0,-820.4): ((1470.0, -793.4), None), (-1534.7,-990.3): (None, (-619.1, 1208.2))}
# end

# By hand
moved = {**globals().get('moved', {}), 'Mineral Basin': (None, (-574.6, 1318.5))}

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('1005', 'Upper Big Emma'): ('', 'Upper Big Emma'),
    ('1005', 'Lautrenoe'): ('', 'Lautrenoe'),
    ('1019', 'Cirque Trail'): ('', 'Cirque Trail'),
    ('1025', 'Regulator Johnson'): ('', 'Regulator Johnson'),
    ('1025', "Miner's Road"): ('', "Miner's Road"),
}
