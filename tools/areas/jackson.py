"""Jackson Hole, Wyoming, USA."""

grid, source, canopy = 'utm12', 'overture', 'EPSG:32612'
middle = 512179, 4827137
columns, rows = 14, 12
rim = 6400, 17920, 6400, 6400
tree_line, ice = 3150, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(43.59718, -110.87037),
    trees=3050,
    villages=[
        (43.5919, -110.82548, 24, 480),
        (43.58295, -110.83391, 37, 530),
        (43.57978, -110.82634, 8, 310),
        (43.58636, -110.82214, 6, 310),
        (43.57643, -110.81084, 6, 160),
        (43.58942, -110.80669, 6, 190),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'The Stash': 'The Hideout',
    'Pooh Bear': 'Honey Bear',
    'F.I.S. Cut': 'Race Cut',
    'U.P. Connection': 'Union Pass Link',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((807, 1596), (1734, 865))
# end
