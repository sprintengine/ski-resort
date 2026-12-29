"""Oukaïmeden, High Atlas, Morocco."""

grid, source, canopy = 'utm29x', 'overture', 'EPSG:32629'
middle = 608735, 3451245
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2300, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (31.21093, -7.87991): 2443,
    (31.20428, -7.8693): 2774,
    (31.16917, -7.84923): 3182,
}
relief = dict(
    top=(31.18245, -7.86212),
    trees=2200,
    villages=[
        (31.16634, -7.88927, 16, 140),
        (31.20426, -7.8637, 27, 370),
        (31.19455, -7.84991, 10, 120),
        (31.19697, -7.83105, 11, 220),
        (31.20802, -7.85636, 8, 160),
        (31.19863, -7.8893, 10, 550),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    "Adrar n' Oukaïmeden": "Adrar n'Oukaïmeden",
    "Tizi n'Oukaimeden": "Tizi n'Oukaïmeden",
}
# end of names
