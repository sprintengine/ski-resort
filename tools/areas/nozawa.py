"""Nozawa Onsen, Nagano, Japan."""

grid, source, canopy = 'utm54x', 'overture', 'EPSG:32654'
middle = 274521, 4088623
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1900, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (36.93702, 138.46296): 1044,
    (36.89785, 138.48667): 1649.6,
}
relief = dict(
    top=(36.89799, 138.48616),
    trees=1800,
    villages=[
        (36.92106, 138.447, 40, 440),
        (36.91449, 138.43897, 26, 350),
        (36.92711, 138.4548, 8, 260),
        (36.94173, 138.43466, 6, 120),
        (36.92128, 138.47756, 7, 560),
        (36.92279, 138.43901, 7, 250),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Grand Prix': 'Grand Descent',
    'Nozawaonsen': 'Nozawa Onsen',
    'Hikage triple': 'Hikage Triple',
    'Jumping': 'Jumping Hill',
    '奥志賀公園栄線': 'Okushiga Park Road',
    '水尾山': 'Mt. Mizuo',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-1274, -672),)
# end
