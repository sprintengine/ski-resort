"""Rusutsu, Hokkaido, Japan."""

grid, source, canopy = 'utm54x', 'overture', 'EPSG:32654'
middle = 493017, 4730985
columns, rows = 12, 16
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1300, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (42.75204, 140.88792): 715,
    (42.71007, 140.92281): 993.5,
}
relief = dict(
    top=(42.71015, 140.92336),
    trees=1200,
    villages=[
        (42.73911, 140.87933, 30, 290),
        (42.74848, 140.89956, 19, 410),
        (42.75813, 140.93027, 10, 260),
        (42.73021, 140.88284, 11, 420),
        (42.71796, 140.87907, 6, 120),
        (42.75426, 140.91754, 7, 270),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'White Lover': 'White Birch',
    'Bambi': 'Fawn',
    'East No1 Pair Lift': 'East No.1 Pair Lift',
    'East No2 Pair Lift': 'East No.2 Pair Lift',
    '橇負山': 'Mt. Sorioi',
    '貫気別山': 'Mt. Nukibetsu',
}
# end of names
