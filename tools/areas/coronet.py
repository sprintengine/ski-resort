"""Coronet Peak, Otago, New Zealand."""

grid, source, canopy = 'utm59s', 'overture', 'EPSG:32759'
middle = 321495, 5023193
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 900, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(-44.91656, 168.7391),
    trees=800,
    villages=[
        (-44.92737, 168.73554, 7, 340),
        (-44.9493, 168.77051, 7, 370),
    ],
)

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-165, 490),)
# end
