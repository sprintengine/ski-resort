"""Mount Ruapehu, Manawatū-Whanganui, New Zealand."""

grid, source, canopy = 'utm60s', 'overture', 'EPSG:32760'
middle = 374783, 5652185
columns, rows = 12, 20
rim = 6400, 12928, 8448, 6400
tree_line, ice = 1500, 2550
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(-39.29475, 175.55493),
    trees=1400,
    villages=[
        (-39.23744, 175.55557, 11, 370),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Movenpick Quad': 'Rockgarden Quad',
    'Sky Waka Gondola': 'Sky Gondola',
    'Bilbos': 'Barrel Run',
    'Gollum': 'Dark Gully',
    'Riveria Paradise': 'Riviera Paradise',
    'Yahoo': 'Hooray',
    'High Noon Express 6-Pack': 'High Noon Express',
    'Happy Valley Beginners Area': 'Happy Valley',
    'Hut Flat Beginners Area': 'Hut Flat',
    "Clarry's Track": 'Old Track',
    "Mckenzie's Mistake": 'Big Mistake',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(-1661.3,3809.5,-385.7,3495.3): ((-1654.1, 3838.6), None), (743.7,-3725.4,1334.9,-2063.3): ((715.4, -3715.3), None)}
# end
