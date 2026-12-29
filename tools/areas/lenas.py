"""Las Leñas, Mendoza, Argentina."""

grid, source, canopy = 'utm19sx', 'overture', 'EPSG:32719'
middle = 399521, 6111237
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 100, 4300
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
relief = dict(
    top=(-35.12843, -70.11532),
    trees=50,
    villages=[
        (-35.14725, -70.08215, 16, 510),
        (-35.14206, -70.07717, 8, 430),
        (-35.13497, -70.07848, 6, 130),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Vulcano -Minerva': 'Vulcano - Minerva',
}
# end of names
