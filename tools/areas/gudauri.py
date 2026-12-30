"""Gudauri, Greater Caucasus, Georgia."""

grid, source, canopy = 'utm38x', 'overture', 'EPSG:32638'
middle = 458453, 4705059
columns, rows = 12, 18
rim = 6400, 6400, 6400, 6400
tree_line, ice = 100, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (42.50466, 44.46995): 2808,
    (42.50282, 44.48134): 3011,
    (42.51322, 44.48694): 3174,
    (42.47697, 44.50799): 2504,
    (42.50965, 44.5034): 3258,
    (42.51458, 44.50498): 3268,
    (42.49753, 44.5092): 3006,
    (42.51247, 44.51255): 3307.3,
}
relief = dict(
    top=(42.50898, 44.50321),
    trees=2000,
    villages=[
        (42.46384, 44.47939, 17, 470),
        (42.45741, 44.48789, 11, 200),
        (42.47018, 44.4922, 10, 390),
        (42.47603, 44.47923, 12, 370),
        (42.4733, 44.52791, 6, 180),
        (42.46342, 44.52189, 6, 130),
    ],
)

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(-174.6,2817.5): ((-163.2, 2789.8), None), (119.2,792.3): (None, (1058.0, -6.3))}
# end
