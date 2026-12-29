"""Cardrona, Otago, New Zealand."""

grid, source, canopy = 'utm59s', 'overture', 'EPSG:32759'
middle = 337711, 5029969
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 900, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(-44.85665, 168.94479),
    trees=800,
    villages=[
        (-44.87298, 168.94881, 6, 340),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'WTC': 'Last Shot Gully',
    'Gin and Raspberry': 'Raspberry',
    'Exhibition Bowl': 'Exhibition',
    "Shaun's Way": 'Sunny Way',
    'Mr. Anderson': 'Anderson',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((5, -48),)
# end
