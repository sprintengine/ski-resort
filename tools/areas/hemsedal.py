"""Hemsedal, Buskerud, Norway."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 473403, 6746321
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1050, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(60.83823, 8.53191),
    trees=950,
    villages=[
        (60.8656, 8.55221, 40, 430),
        (60.86229, 8.52662, 40, 420),
        (60.85641, 8.55953, 29, 370),
        (60.85886, 8.49527, 31, 450),
        (60.86856, 8.53933, 21, 460),
        (60.87723, 8.48716, 18, 470),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Valles snarvei': 'Snarveien',
    'Transport run downhill': 'Transport',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-1042, -1163),)
moved = {(-21.9,343.7,-106.3,1046.4): ((7.9, 347.3), None), (-30.8,350.7): ((-34.3, 380.5), None)}
# end
