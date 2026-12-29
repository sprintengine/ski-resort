"""Zermatt, Valais, Switzerland."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 401897, 5092601
columns, rows = 26, 26
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2350, 3000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(45.924, 7.735),
    trees=2250,
    villages=[
        (46.01972, 7.74834, 40, 480),
        (46.01323, 7.74417, 40, 330),
        (46.02587, 7.75328, 34, 320),
        (46.003, 7.73064, 27, 460),
        (46.01116, 7.76601, 17, 430),
        (46.00645, 7.7172, 11, 420),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Breithorn Orientale / Ostgipfel': 'Eastern Breithorn',
    'Breithorn Occidentale / Westgipfel': 'Western Breithorn',
    'Breithorn Centrale': 'Central Breithorn',
    'Gran Sometta 3/Gran Sometta 2': 'Gran Sometta 2',
    'P3824': 'Rollin Pass',
    'Findelbahn (Eja-Sunnegga)': 'Findeln - Sunnegga',
    'Findelbahn (Eja-Breitenboden)': 'Findeln - Breitboden',
    'Hublot-Express (Gant - Blauherd)': 'Gant - Blauherd',
    'Dorfkapelle Zmutt (Katharina von Alexandrien)': 'Dorfkapelle Zmutt',
    'Matterhorn Express 1': 'Matterhorn Gondola 1',
    'Matterhorn Express 2': 'Matterhorn Gondola 2',
    'Matterhorn Express 3': 'Matterhorn Gondola 3',
    'Matterhorn Express 4': 'Matterhorn Gondola 4',
    'Matterhorn Glacier Ride II': 'Theodul Glacier Gondola',
    'Trockener Steg - Klein Matterhorn Glacier Ride': 'Trockener Steg - Klein Matterhorn',
    'Trockener Steg - Matterhorn glacier paradise': 'Klein Matterhorn Cable Car',
    'Matterhorn Glacier Paradise': 'Klein Matterhorn',
    'Funivia del Plateau Rosa': 'Plateau Rosa',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-2043.2, 5028.8),)
moved = {(-1732.4,-877.1,-934.3,913.9): ((-1705.0, -889.3), None), (2867.6,-3286.9,3070.4,-2381.6): ((2896.9, -3293.5), None), (-55.5,-2377.1,1634.1,-1432.8): ((-70.1, -2350.9), None), (-1759.6,-864.5,-934.3,913.9): ((-1786.8, -851.9), None), (2838.6,-3279.4,3070.4,-2381.6): ((2809.6, -3271.9), None), (-3868.3,3857.1): ((-3840.1, 3846.7), None)}
left_out = ((-6573.4, 3463.4, -5045.3, 2496.5),)
# end

# By hand
moved['Matterhorn Express 3'] = (None, (-1855.6, -1357.8))
