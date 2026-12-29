"""The Remarkables, Otago, New Zealand."""

grid, source, canopy = 'utm59s', 'overture', 'EPSG:32759'
middle = 327997, 5008589
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 900, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(-45.06003, 168.80661),
    trees=800,
    villages=[
        (-45.05353, 168.8141, 6, 320),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Gotham City': 'The City',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((512, -292),)
# end
