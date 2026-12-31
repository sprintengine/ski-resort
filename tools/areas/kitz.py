"""Kitzbühel, Tyrol, Austria."""

grid, source, canopy = 'utm33', 'overture', 'EPSG:32633'
middle = 298897, 5252195
columns, rows = 28, 30
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1900, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(47.40226, 12.36743),
    trees=1800,
    villages=[
        (47.44691, 12.31632, 40, 460),
        (47.44592, 12.25933, 40, 510),
        (47.44542, 12.39499, 40, 530),
        (47.43004, 12.40449, 40, 560),
        (47.45995, 12.36264, 40, 420),
        (47.45157, 12.24621, 40, 500),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Streif-Rennstrecke (nur während Rennen präpariert)': 'Steilhang Hahnenkamm',
    'Streif-Rennstrecke': 'Steilhang Hahnenkamm',
    'Streif Familienabfahrt': 'Familienabfahrt',
    'Mini Streif': 'Kleiner Steilhang',
    'Skimovie Strecke': 'Gaisberghang',
    'Sun Kid Aschau': 'Übungshang Aschau',
    'SkiWeltbahn': 'Brixenbahn',
    'Wagstätt/Wurzhöhe': 'Wagstätt',
    'Schroll-Skirast': 'Schroll',
    'Bichlalm-Standard': 'Bichlalm',
    'Marchenwald': 'Märchenwald',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-1404, -2802), (4006, 5133))
moved = {(-6064.6,-2386.1): ((-6094.3, -2390.4), None)}
# end

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('32a', 'Skiroute 32a Hieslegg'): ('32a', 'Skiroute Hieslegg'),
    ('56', 'Skiroute 56 Schwarzkogel'): ('56', 'Skiroute Schwarzkogel'),
}
