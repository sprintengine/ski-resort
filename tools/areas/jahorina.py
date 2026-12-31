"""Jahorina, Sarajevo, Bosnia and Herzegovina."""

grid, source, canopy = 'utm34x', 'overture', 'EPSG:32634'
middle = 304661, 4844443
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
    (43.74724, 18.57852): 1584,
    (43.74352, 18.57645): 1589,
    (43.71858, 18.55541): 1916,
    (43.72029, 18.56156): 1906,
    (43.71719, 18.57411): 1875,
    (43.73431, 18.57682): 1640,
}
relief = dict(
    top=(43.72076, 18.56177),
    trees=1750,
    villages=[
        (43.73148, 18.56269, 40, 480),
        (43.72557, 18.57579, 15, 500),
        (43.73796, 18.56314, 8, 330),
        (43.73325, 18.61039, 6, 290),
        (43.73175, 18.57562, 6, 230),
        (43.72191, 18.55977, 7, 490),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    '2а': '2a',
    '5а': '5a',
    '(13) Prača ski lift': 'Prača',
    '(6) Skočine (Prača) šestosjed': 'Skočine šestosjed',
    '(5) Olimpik ski lift': 'Stadion ski lift',
    '(4) Rajska šestosjed': 'Rajska',
    '(11) Javor sidro': 'Javor sidro',
    '(3) Ogorjelica II dvosjed': 'Ogorjelica II dvosjed',
    '(2) Ogorjelica I šestosjed': 'Ogorjelica I šestosjed',
    '(8) Gondola Partizan (Emir Kusturica)': 'Gondola Partizan',
    '(14)Trnovo I ski lift': 'Trnovo I ski lift',
    '(9) Trnovo šestosjed': 'Trnovo šestosjed',
    '(1) Poljice gondola (Boban Kusturić)': 'Poljice gondola',
    '(7) Poljice ski lift': 'Poljice II',
    'Poljice ski lift': 'Poljice II',
    'Prača ski lift': 'Prača',
    'Rajska šestosjed': 'Rajska',
    '[9] Ski put': 'Ski put',
    '[4a]': '4a',
    '[5a]': '5a',
    '[1b]': '1b',
    '[3]': '3',
    '[5]': '5',
    '[8b]': '8b',
    '[6b]': '6b',
    '[1]': '1',
    'Woman Olympic downhill': 'Ženski spust',
    'Ski staza Hotel Nebojša': 'Ski staza Nebojša',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-114, 69),)
moved = {(-1033.2,-82.1): ((-1056.6, -63.3), None), (44.9,390.9,-296.1,962.2): ((3.7, 366.3), None)}
# end

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('1,', '1b'): ('1/1b', ''),
    ('1a,', '1c'): ('1a/1c', ''),
    ('8,', '8b'): ('8/8b', ''),
}
