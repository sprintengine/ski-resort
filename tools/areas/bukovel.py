"""Bukovel, Carpathians, Ukraine."""

grid, source, canopy = 'utm35x', 'overture', 'EPSG:32635'
middle = 307121, 5359743
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1650, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (48.3488, 24.41112): 1127,
    (48.36081, 24.38391): 1246,
    (48.36817, 24.36924): 1371,
}
relief = dict(
    top=(48.36813, 24.36914),
    trees=1550,
    villages=[
        (48.35384, 24.41301, 38, 460),
        (48.35134, 24.43573, 17, 360),
        (48.36309, 24.41741, 10, 390),
        (48.35406, 24.42308, 12, 390),
        (48.35664, 24.40361, 9, 450),
        (48.37256, 24.39695, 8, 420),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    '14*': '14',
    '1E/2A': '1E',
    '12A/12B': '12A',
    '14*/22A': '14A',
    '15A/15E': '15A',
    '1': 'Lift 1',
    '1R': 'Lift 1R',
    '2': 'Lift 2',
    '2R': 'Lift 2R',
    '3': 'Lift 3',
    '3R': 'Lift 3R',
    '4': 'Lift 4',
    '4R': 'Lift 4R',
    '5': 'Lift 5',
    '5R': 'Lift 5R',
    '6': 'Lift 6',
    '6R': 'Lift 6R',
    '7': 'Lift 7',
    '7R': 'Lift 7R',
    '8': 'Lift 8',
    '8R': 'Lift 8R',
    '9': 'Lift 9',
    '9R': 'Lift 9R',
    '10': 'Lift 10',
    '10R': 'Lift 10R',
    '11': 'Lift 11',
    '11R': 'Lift 11R',
    '12': 'Lift 12',
    '12R': 'Lift 12R',
    '13': 'Lift 13',
    '13R': 'Lift 13R',
    '14': 'Lift 14',
    '14R': 'Lift 14R',
    '15': 'Lift 15',
    '15R': 'Lift 15R',
    '16': 'Lift 16',
    '16R': 'Lift 16R',
    '17': 'Lift 17',
    '17R': 'Lift 17R',
    '18': 'Lift 18',
    '18R': 'Lift 18R',
    '19': 'Lift 19',
    '19R': 'Lift 19R',
    '20': 'Lift 20',
    '20R': 'Lift 20R',
    '21': 'Lift 21',
    '21R': 'Lift 21R',
    '22': 'Lift 22',
    '22R': 'Lift 22R',
    '23': 'Lift 23',
    '23R': 'Lift 23R',
    '24': 'Lift 24',
    '24R': 'Lift 24R',
    '25': 'Lift 25',
    '25R': 'Lift 25R',
    '26': 'Lift 26',
    '26R': 'Lift 26R',
    '27': 'Lift 27',
    '27R': 'Lift 27R',
    '28': 'Lift 28',
    '28R': 'Lift 28R',
    '29': 'Lift 29',
    '29R': 'Lift 29R',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((1603, -655),)
moved = {(1470.2,-532.5): ((1492.4, -552.7), None), (1142.6,-841.4): ((1170.8, -851.6), None)}
# end

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('1E/2A', '1E'): ('1E/2A', ''),
    ('14*', 'Lift 14'): ('14', ''),
    ('12A/12B', '12A'): ('12A/12B', ''),
    ('14*/22A', '14A'): ('14/22A', ''),
    ('15A/15E', '15A'): ('15A/15E', ''),
    ('2С', '2C'): ('2C', '2C'),
}
