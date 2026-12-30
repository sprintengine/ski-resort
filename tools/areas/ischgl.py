"""Ischgl, Tyrol, Austria."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 601967, 5202519
columns, rows = 20, 24
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2150, 2900
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(46.97014, 10.33422),
    trees=2050,
    villages=[
        (46.95987, 10.39722, 34, 480),
        (47.0117, 10.29223, 40, 440),
        (47.02139, 10.30205, 16, 530),
        (46.94392, 10.36077, 17, 250),
        (47.00758, 10.28384, 15, 290),
        (46.95639, 10.38435, 9, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Fimbabahn I': 'Fimbabahn 1',
    'Fimbabahn II': 'Fimbabahn 2',
    'Silvrettabahn I': 'Silvrettabahn 1',
    'Silvrettabahn II': 'Silvrettabahn 2',
    'Idalp - Mittelstation Silvrettabahn A1': 'Idalp - Mittelstation',
    'Mittelstation Silvrettabahn A1 - Ischgl': 'Mittelstation - Ischgl',
    'Palinkopf - Palinkopfbahn valley': 'Palinkopf',
    'Samnaun valley – valley station Ravaisch': 'Ravaisch',
    'Samnaun Dorf – Talstation Ravaisch': 'Samnaun Dorf',
    'Idalp - Nachtweide Tal': 'Idalp - Nachtweide',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-3165, -2585), (-78, -1289))
moved = {(-1649.4,-1539.1): ((-1622.8, -1553.0), None), (-2242.4,-703.2): ((-2218.6, -721.4), None), (-3154.1,-2590.8): ((-3156.2, -2560.9), None), (-1673.6,-1544.1): ((-1647.1, -1558.2), None), (3564.7,-1637.7): ((3535.4, -1644.0), None)}
titles = {'Vesulspitze': None}
# end
