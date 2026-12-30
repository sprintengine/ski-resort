"""Niseko, Hokkaido, Japan."""

grid, source, canopy = 'utm54x', 'overture', 'EPSG:32654'
middle = 472601, 4746211
columns, rows = 16, 14
rim = 6400, 6400, 14080, 6400
tree_line, ice = 1100, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (42.88519, 140.618): 1080,
    (42.88499, 140.63025): 1039,
    (42.86429, 140.63301): 838.9,
    (42.875, 140.65884): 1308,
}
relief = dict(
    top=(42.87082, 140.6624),
    trees=1000,
    villages=[
        (42.85719, 140.70939, 40, 460),
        (42.84496, 140.70584, 28, 390),
        (42.84159, 140.67158, 17, 500),
        (42.85283, 140.70084, 12, 210),
        (42.86339, 140.70161, 18, 400),
        (42.89867, 140.7008, 11, 340),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Juicy Fruit': 'Juicy Melon',
    'Ritz Ski Run': 'Village Ski Run',
    "Don't Bliink": "Don't Blink",
    'King area access pass': 'King Area Access',
    'King Area Access Pass': 'King Area Access',
    'Utopia;Shirakaba': 'Utopia',
    '"S" ji': 'S-bend',
    'Quad Lift': 'Annupuri Quad',
    'Legend of Shinya': 'Legend',
    'Mt. Moiwa': 'Mount Moiwa',
    'Hinode Ski Run': 'Hinode',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(1215.1,-3.9): ((1185.1, -2.4), None)}
# end
