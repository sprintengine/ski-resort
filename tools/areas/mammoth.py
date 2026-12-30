"""Mammoth Mountain, California, USA."""

grid, source, canopy = 'utm11', 'overture', 'EPSG:32611'
middle = 321727, 4167695
columns, rows = 16, 12
rim = 17408, 8960, 6400, 6400
tree_line, ice = 3250, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(37.63065, -119.03323),
    trees=3150,
    villages=[
        (37.64744, -118.99092, 40, 520),
        (37.62882, -118.98282, 40, 540),
        (37.65406, -118.98318, 40, 480),
        (37.64462, -118.97586, 40, 490),
        (37.64404, -118.99898, 29, 440),
        (37.63497, -118.98663, 40, 530),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'World Cup': 'Race Hill',
    'Sesame Street West': 'Easy Street West',
    'Sesame Street': 'Easy Street',
    'Big Bird': 'Great Bird',
    "Andy's Double Gold": 'Double Gold',
    'X-Course': 'Cross Course',
    'Havent The Foggiest': "Haven't the Foggiest",
    'Commin Through': 'Coming Through',
    'Jibs & More': 'Jib Park',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((1003, 415), (-1417, -843))
# end
