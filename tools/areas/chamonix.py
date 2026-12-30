"""Chamonix, Haute-Savoie, France."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 338061, 5091849
columns, rows = 26, 30
rim = 6400, 6400, 6400, 9472
tree_line, ice = 2150, 2900
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(45.94805, 6.94505),
    trees=2050,
    villages=[
        (45.93998, 6.88574, 40, 480),
        (45.94335, 6.89535, 40, 380),
        (45.91763, 6.85952, 40, 550),
        (45.98462, 6.92958, 40, 300),
        (45.90482, 6.83768, 40, 520),
        (45.91129, 6.85105, 40, 410),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Charles Bozon': 'Grande Combe',
    'François Bonlieu': 'Belle Combe',
    'Samaran': 'Les Bosses',
    'Point de vue (sometimes groomed)': 'Point de vue',
    "TPH Plan de l'Aiguille": "Plan de l'Aiguille",
    'TK Grépon': 'Grépon',
    'TS Planards': 'Planards',
    'TC Mer de Glace': 'Mer de Glace',
    'TK Vormaine 2': 'Vormaine 2',
    'Accès TK Floria': 'Accès Floria',
    'Pylones': 'Pylônes',
    'Tabe': 'Tabé',
    'Chapelle du Tour 1865': 'Chapelle du Tour',
    'Notre-Dame du bon secours': 'Notre-Dame du Bon Secours',
    'Tré-le-Champ - le Bas': 'Tré-le-Champ-le-Bas',
    'Tré-le-Champ - le Haut': 'Tré-le-Champ-le-Haut',
    "Aiguillette d'Argentiere": "Aiguillette d'Argentière",
    'Ligne de service Aiguille du Midi 1': 'Aiguille du Midi',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((3241, -7497), (-1895, 3827))
moved = {(3035.6,-4499.6,3669.2,-4835.0): ((3058.1, -4457.2), None), (3040.2,-4493.3,3617.5,-4791.5): ((3026.4, -4520.0), None)}
left_out = ((3474.6, -6674.7, 4253.2, -7594.1),)
titles = {'Aiguille de Chamonix': None, 'Aiguille des Grands Charmoz': None, 'Aiguille du Fou': None, 'Aiguille du Grépon': None, 'Aiguille du Moine': None, 'Aiguille Sans Nom': None, 'Aiguille de Blaitière': None, 'Aiguille de Roc': None, 'Aiguille de la République': None, 'Aiguille des Ciseaux': None, 'Aiguille du Peigne': None, "L'Enfant de Chœur": None, "L'Évêque": None, 'Petite Aiguille Verte': None, 'Pointe Lépiney': None, 'only 51 of 75': None}
# end

# By hand
left_out = (*globals().get('left_out', ()), 'Ligne de service Aiguille du Midi 1', 'Poya 2')
titles = {**globals().get('titles', {}), 'Aiguille Carrée': None}
