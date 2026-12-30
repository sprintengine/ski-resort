"""Lake Louise, Alberta, Canada."""

grid, source, canopy = 'utm11', 'overture', 'EPSG:32611'
middle = 560271, 5700841
columns, rows = 12, 12
rim = 12032, 6400, 6400, 15616
tree_line, ice = 2250, 2900
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(51.46682, -116.14072),
    trees=2150,
    villages=[
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    "Men's Downhill": 'Long Downhill',
    "Ladies' Downhill": 'Upper Downhill',
    '"007" Ptarmigan Cat Track': 'Ptarmigan Cat Track',
    'Wounded Knee': 'Stiff Knee',
    'Forth Gate': 'Fourth Gate',
    'Marmot to Lookout connector': 'Marmot to Lookout',
}
# end of names
