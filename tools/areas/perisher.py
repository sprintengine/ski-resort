"""Perisher, New South Wales, Australia."""

grid, source, canopy = 'utm55sx', 'overture', 'EPSG:32755'
middle = 625541, 5971323
columns, rows = 14, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1950, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-36.38727, 148.39455): 1905,
    (-36.38038, 148.3881): 1924,
    (-36.3781, 148.3939): 1994,
    (-36.40374, 148.36611): 1987,
    (-36.39898, 148.39169): 2014,
    (-36.3936, 148.39767): 1940,
    (-36.3912, 148.41803): 1830,
    (-36.41468, 148.42064): 1852,
    (-36.40923, 148.38642): 2054,
    (-36.40941, 148.37194): 1943,
}
relief = dict(
    top=(-36.40917, 148.38684),
    trees=1850,
    villages=[
        (-36.4063, 148.41323, 14, 480),
        (-36.39339, 148.4253, 9, 340),
        (-36.40001, 148.40915, 8, 370),
        (-36.41141, 148.40598, 7, 470),
        (-36.38146, 148.37315, 6, 480),
        (-36.38636, 148.39345, 6, 530),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Olympic T-Bar': 'Summit T-Bar',
    "Zali's": 'Sunny Side',
    'Lindner Run': 'Lower Link Run',
    'Leichhard Park': 'Leichhardt Park',
    'Bear flat': 'Bear Flat',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-383, 639), (416, 1013))
# end
