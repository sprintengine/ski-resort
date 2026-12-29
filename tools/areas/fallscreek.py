"""Falls Creek, Victoria, Australia."""

grid, source, canopy = 'utm55sx', 'overture', 'EPSG:32755'
middle = 524385, 5919647
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1850, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-36.87473, 147.24335): 1840.889,
    (-36.88943, 147.27759): 1780,
    (-36.88838, 147.24699): 1740,
}
relief = dict(
    top=(-36.86547, 147.26524),
    trees=1750,
    villages=[
        (-36.86425, 147.2791, 20, 320),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    "Britt Cox's Cut Through": 'Cut Through',
    'Nastar Race Course': 'Gate Run',
    'Apres Vous': 'Après Run',
    'Grand Couer': 'Grand Coeur',
    'Race Course': 'Race Hill',
    'Le Plunge': 'The Plunge',
    "Rudi's": 'Lower Broadway',
    "Ory's": 'Upper Broadway',
}
# end of names
