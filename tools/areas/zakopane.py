"""Zakopane, Tatra Mountains, Poland."""

grid, source, canopy = 'utm34', 'overture', 'EPSG:32634'
middle = 424217, 5458031
columns, rows = 14, 20
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1550, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(49.23247, 19.98099),
    trees=1450,
    villages=[
        (49.29089, 19.96048, 40, 530),
        (49.29406, 19.94614, 40, 520),
        (49.30322, 19.95521, 40, 520),
        (49.30973, 19.96479, 40, 500),
        (49.30624, 19.93076, 40, 350),
        (49.28102, 19.91768, 40, 520),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Beskid / Beskyd': 'Beskid',
    'Goričkova kopa / Goryczkowa Czuba': 'Goryczkowa Czuba',
    'Goryczkowa Przełęcz Świńska / Horičkovo sedlo Svinické': 'Goryczkowa Przełęcz Świńska',
    'Kasprov vrch / Kasprowy Wierch': 'Kasprowy Wierch',
    'Kondratova kopa / Kopa Kondracka': 'Kopa Kondracka',
    'Liliowe / Ľaliové sedlo': 'Liliowe',
    'Litvorové sedlo / Litworowa Przełęcz': 'Litworowa Przełęcz',
    'Malolučniacke sedlo / Małołącka Przełęcz': 'Małołącka Przełęcz',
    'Malolučniak / Małołączniak': 'Małołączniak',
    'Nad Zakosy / Východné Goričkovo sedlo': 'Nad Zakosy',
    'Pośredni Goryczkowy Wierch / Prostredný Goričkový vrch': 'Pośredni Goryczkowy Wierch',
    'Przełęcz pod Kopą Kondracką / Kondracké sedlo': 'Przełęcz pod Kopą Kondracką',
    'Sucha Przełęcz / Suché sedlo': 'Sucha Przełęcz',
    'Suchy Wierch Kondracki / Suchá kopa': 'Suchy Wierch Kondracki',
    'Kolej linowa Kasprowy Wierch - odcinek I': 'Kasprowy Wierch I',
    'Kolej linowa Kasprowy Wierch - odcinek II': 'Kasprowy Wierch II',
    'Kolej krzesełkowa Goryczkowa': 'Goryczkowa',
    'Kolej krzesełkowa Gąsienicowa': 'Gąsienicowa',
    'Kolej krzesełkowa Polana Szymoszkowa': 'Polana Szymoszkowa',
    'Rozpadlé sedlo': 'Rozpadła Przełęcz',
    'Rozpadlá kopa': 'Rozpadła Kopa',
    'Suchá kopa': 'Sucha Kopa',
    'Javorová kopa': 'Jaworowa Kopa',
}
# end of names

# By hand
left_out = (*globals().get('left_out', ()), (2079.9, -3518.0, 1780.7, -3530.4), (1899.9, -1478.4, 1938.0, -1233.0), (662.2, -1006.4, 767.6, -828.0), (352.0, -1065.7, 361.6, -748.2), (-2565.0, -4017.1, -2550.3, -3821.1), (-2702.4, -2458.2, -2866.1, -2381.7), (-1658.3, -4365.9, -1585.5, -4203.0), (-1659.1, -3851.1, -1769.3, -4016.7), (-1001.5, -2463.4, -990.2, -2274.0))
