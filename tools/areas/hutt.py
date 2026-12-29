"""Mount Hutt, Canterbury, New Zealand."""

grid, source, canopy = 'utm59s', 'overture', 'EPSG:32759'
middle = 543305, 5184391
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 900, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(-43.48456, 171.53215),
    trees=800,
    villages=[
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'International Express': 'Lower International',
    'Huirapa / Mount Hutt': 'Mount Hutt',
}
# end of names
