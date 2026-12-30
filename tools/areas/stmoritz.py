"""St. Moritz, Graubünden, Switzerland."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 562855, 5146845
columns, rows = 18, 30
rim = 6400, 6400, 9472, 8448
tree_line, ice = 2250, 3050
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(46.41803, 9.82139),
    trees=2150,
    villages=[
        (46.53338, 9.86824, 40, 460),
        (46.49888, 9.83952, 40, 450),
        (46.51434, 9.85815, 40, 470),
        (46.47733, 9.81166, 31, 290),
        (46.48938, 9.83491, 40, 530),
        (46.45847, 9.79425, 33, 330),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'FIS': 'Rennpiste',
    'Mountys Abenteuerpiste': 'Abenteuerpiste',
    'Akademikar': 'Akademiker',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-2424, -4759), (281.8, 6058.1))
moved = {(2680.6,-4575.5,2408.8,-4729.3): ((2695.4, -4601.6), None)}
# end
