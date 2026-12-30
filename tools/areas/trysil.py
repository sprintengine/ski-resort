"""Trysil, Innlandet, Norway."""

grid, source, canopy = 'utm33', 'overture', 'EPSG:32633'
middle = 349791, 6800985
columns, rows = 14, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 950, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(61.30852, 12.16949),
    trees=850,
    villages=[
        (61.32379, 12.1508, 40, 530),
        (61.31301, 12.23715, 36, 390),
        (61.30728, 12.25131, 40, 480),
        (61.3338, 12.17639, 40, 510),
        (61.32706, 12.13762, 24, 290),
        (61.33022, 12.15713, 40, 380),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Self timer': '',
    '61,62': '',
    'S3 Valleheisen': 'S3 Barneheisen',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((517, -1),)
moved = {(-1677.1,-1422.5,-1579.1,-427.2): ((-1707.0, -1419.6), None)}
# end
