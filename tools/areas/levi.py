"""Levi, Lapland, Finland."""

grid, source, canopy = 'utm35', 'overture', 'EPSG:32635'
middle = 409575, 7520509
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 430, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(67.78443, 24.85546),
    trees=330,
    villages=[
        (67.80548, 24.80871, 40, 520),
        (67.80617, 24.88334, 40, 510),
        (67.79264, 24.80175, 40, 460),
        (67.80928, 24.86694, 33, 470),
        (67.78703, 24.89251, 26, 560),
        (67.8018, 24.79333, 24, 460),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'North tuolihissi': 'North',
    'South tuolihissi': 'South',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(-1331.9,-788.2): ((-1305.2, -802.0), None)}
# end
