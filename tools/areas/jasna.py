"""Jasná, Low Tatras, Slovakia."""

grid, source, canopy = 'utm34', 'overture', 'EPSG:32634'
middle = 395941, 5422951
columns, rows = 14, 16
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1500, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(48.9439, 19.59007),
    trees=1400,
    villages=[
        (48.97771, 19.59508, 19, 310),
        (48.96735, 19.57599, 15, 490),
        (48.97135, 19.59858, 8, 120),
        (48.92362, 19.6071, 9, 240),
        (48.96523, 19.58544, 10, 500),
        (48.92192, 19.59731, 6, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Petra Vlhová': 'Pretekárska',
    'FIS Rovná Hoľa - Záhradky': 'Rovná Hoľa - Záhradky',
    'FIS Konský Grúň - Rovná Hoľa': 'Konský Grúň - Rovná Hoľa',
    'Turistická - FIS': 'Turistická',
    'Von Roll': 'Stará lanovka',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((906, -1150),)
moved = {(1320.4,3135.0,1448.7,3038.9): ((1338.4, 3159.0), None), (1306.4,3131.4): ((1324.4, 3107.4), None)}
# end
