"""Palisades Tahoe, California, USA."""

grid, source, canopy = 'utm10', 'overture', 'EPSG:32610'
middle = 737379, 4339695
columns, rows = 16, 18
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2750, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(39.19242, -120.2761),
    trees=2650,
    villages=[
        (39.2034, -120.22432, 31, 470),
        (39.18092, -120.21295, 26, 430),
        (39.20883, -120.20816, 30, 410),
        (39.20065, -120.23311, 20, 540),
        (39.17826, -120.22545, 25, 440),
        (39.17516, -120.234, 16, 440),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Squaw Creek Traverse': 'Washeshu Creek Traverse',
    'Pygmy Forest': 'Dwarf Forest',
    "Killy's": 'Kestrel',
    "Marillac's - 5th": 'Fifth Face',
    "Hill's - 2nd": 'Second Face',
    "Atkinson's - 3rd": 'Third Face',
    "Tomlinson's - 1st": 'First Face',
    "Reuter's 6th": 'Sixth Face',
    "Standteiner's - 4th": 'Fourth Face',
    "Moseley's (aka West Face)": 'West Face Bumps',
    "Women's Downhill": 'Long Downhill',
    'Olympic High': 'High Ridge',
    "Ladies' Slalom": 'Slalom Slope',
    'Racers': 'Fast Lane',
    "Werner's Schuss": 'Long Schuss',
    "Julia's Gold": 'Gold Face',
    "Tamara's": 'Tamarack',
    'Hot Wheels Gully': 'Hot Wax Gully',
    'Olympic Lady': 'Lady of the Valley',
    'Olympic Valley': 'Palisades Village',
    'Charity (Red-Green)': 'Charity',
    'D8': 'Deep Eight',
    "Idiot's Delight": 'Delight',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((836, -1004), (927, -1342))
moved = {(1302.7,1030.8,1524.2,1304.8): ((1279.4, 1049.7), None), (1318.8,-2562.4): (None, (-828.7, -2341.3))}
# end
