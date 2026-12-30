"""Rosa Khutor, Krasnodar Krai, Russia."""

grid, source, canopy = 'utm37x', 'overture', 'EPSG:32637'
middle = 604207, 4834519
columns, rows = 22, 26
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1950, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (43.60799, 40.25832): 1520,
    (43.65045, 40.22859): 1971,
    (43.67853, 40.22887): 598,
    (43.67979, 40.24735): 815,
    (43.67386, 40.26224): 865,
    (43.64904, 40.24757): 2095,
    (43.64055, 40.25109): 2391,
    (43.63613, 40.26197): 2450,
    (43.64025, 40.24455): 2184,
    (43.62085, 40.23282): 1285,
    (43.62687, 40.25774): 1967,
    (43.61665, 40.25007): 1438,
    (43.616, 40.32125): 2331,
    (43.62418, 40.30471): 2282,
    (43.62997, 40.29777): 2278,
    (43.63483, 40.28398): 2228,
    (43.63337, 40.27022): 2462,
    (43.67201, 40.28758): 672,
    (43.66799, 40.2872): 719,
    (43.66428, 40.31384): 1120,
    (43.65248, 40.31382): 1326,
    (43.65295, 40.35687): 1184,
    (43.63761, 40.35208): 960,
    (43.61942, 40.33308): 2031,
    (43.61336, 40.33072): 2509,
    (43.60091, 40.35277): 2320,
    (43.60742, 40.34058): 2396,
    (43.60449, 40.30848): 1964,
    (43.60439, 40.29301): 1840,
    (43.61086, 40.27433): 1643,
    (43.69234, 40.34482): 1651,
}
relief = dict(
    top=(43.61217, 40.33147),
    trees=1850,
    villages=[
        (43.68639, 40.25648, 40, 510),
        (43.6897, 40.24791, 20, 220),
        (43.67151, 40.30747, 19, 350),
        (43.68385, 40.2688, 29, 340),
        (43.6865, 40.28133, 22, 500),
        (43.66806, 40.25956, 19, 470),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Хаф-пайп': 'Half-pipe',
    '3S-канатная дорога Псехако II-A3': 'Psekhako Ropeway',
    'Календула': 'Kalendula',
    'Склон G1': 'Slope G1',
    'Склон F1': 'Slope F1',
    'Склон G4': 'Slope G4',
    'Склон G3': 'Slope G3',
    'Склон D': 'Slope D',
    'Склон F5': 'Slope F5',
    'Склон B4': 'Slope B4',
    'Склон B1': 'Slope B1',
    'Склон F3': 'Slope F3',
    'Склон B2': 'Slope B2',
    'Склон H': 'Slope H',
    'Склон F6': 'Slope F6',
    'Склон F7': 'Slope F7',
    'Склон G2': 'Slope G2',
    'Склон F8': 'Slope F8',
    'Склон E1': 'Slope E1',
    'Траверс на B': 'Traverse to B',
    'Склон B3': 'Slope B3',
    'Склон H1': 'Slope H1',
    'Склон I': 'Slope I',
    'Черника': 'Chernika',
    'Склон F4': 'Slope F4',
    'Склон C1': 'Slope C1',
    'Бумеранг': 'Bumerang',
    'Аибга': 'Aibga',
    'Каскад': 'Kaskad',
    'Альпика': 'Alpika',
    'Склон G5': 'Slope G5',
    'Детский склон': 'Nursery Slope',
    'Тритон': 'Triton',
    'Аибга 1': 'Aibga 1',
    'Аибга 2': 'Aibga 2',
    'Седой': 'Sedoy',
    'Аибга-3 Седая': 'Aibga 3',
    "Men's olympic downhill": 'Long Downhill',
    "Women's olympic downhill": 'Upper Downhill',
    'Muzhskoy Olimpiyskiy Spusk': 'Long Downhill',
    'Мужской олимпийский спуск': 'Long Downhill',
    'Turin 06': 'Turin',
    'Vancouver 10': 'Vancouver',
    'Chamonix 24': 'Chamonix',
    'Olympia': 'Psekhako',
    'Start of champion': 'Upper Start',
    'Black Piramid': 'Black Pyramid',
    'F->G': 'F to G',
    'Yavor;Gorizont': 'Yavor',
    'Kids mountain skiing zone': 'Nursery',
    'Snow star': 'Snow Star',
    'Ost forest': 'East Forest',
    'Relic forest': 'Relic Forest',
    'mount Kamenny Stolb': 'Mount Kamenny Stolb',
    'Storogka': 'Storozhka',
    'Kavkazskiy Ekspress': 'Kavkaz Express',
    'Labyrint': 'Labyrinth',
    'Edelweis': 'Edelweiss',
    'A': 'Lift A',
    'B': 'Lift B',
    'C': 'Lift C',
    'D': 'Lift D',
    'E': 'Lift E',
    'F': 'Lift F',
    'G': 'Lift G',
    'H': 'Lift H',
    'I': 'Lift I',
    'A1': 'Lift A1',
    'A2': 'Lift A2',
    'B2': 'Lift B2',
    'F2': 'Lift F2',
    'K1': 'Lift K1',
    'K2': 'Lift K2',
    'K3': 'Lift K3',
    'K4': 'Lift K4',
    'K5': 'Lift K5',
    'K6': 'Lift K6',
    'K9': 'Lift K9',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((1395, -5094),)
no_run = ((1610.9, -4600.6),)
moved = {(-412.3,5061.7): ((-387.4, 5045.0), None), (-2211.6,-738.5): (None, (-2463.5, -56.1))}
# end

# By hand
left_out = (*globals().get('left_out', ()), (3135.5, 1475.4, 3098.3, 1638.4), (2526.4, -324.8, 2285.9, -218.3), (2941.3, 8.6, 2034.6, 178.3), (2628.1, 259.6, 2011.7, 193.8), (2632.9, 398.1, 2512.5, 690.9), (-674.9, -2154.1, -127.3, -952.5), (135.0, 143.1, 202.3, 1135.7), (4589.9, -4223.8, 4220.5, -4032.7), (1706.3, -4166.8, 4170.2, -4002.3), (-4729.1, -2942.7, -3972.3, -2229.5), (-915.5, -5199.8, 1579.1, -4217.0), (-1022.5, -3182.0, 1658.1, -4218.8), (432.9, -1720.9, 2158.2, -259.6))
