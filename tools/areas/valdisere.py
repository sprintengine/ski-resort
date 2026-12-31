"""Val d'Isère and Tignes, Savoie, France."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 339905, 5035925
columns, rows = 28, 24
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2250, 2950
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(45.41358, 6.87456),
    trees=2150,
    villages=[
        (45.44777, 6.98169, 40, 500),
        (45.45427, 6.97209, 33, 330),
        (45.47205, 6.9094, 40, 410),
        (45.50945, 6.92088, 29, 240),
        (45.44111, 6.97687, 24, 220),
        (45.45609, 6.90028, 27, 340),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Coupe du Monde': 'Grande Descente',
    'Johan Clarey': 'Piste Rapide',
    'Germain Mattis': 'Piste du Hameau',
    'Olympique': 'Grande Face',
    'Stade de Lognan-Compétitions': 'Stade de Lognan',
    'Criterium': 'Grande Pente',
    'Club des Sports': 'Petit Stade',
    'Lac/Parc à Moutons': 'Lac',
    'St.Jacques': 'Saint-Jacques',
    'Verte, Mont Blanc': 'Verte',
    'Loyes Express': 'Loyes',
    'Rhône-Alpes': 'Alpage',
    'G': 'Génépi',
    '3J': 'Trois Jours',
    'OK': 'Piste OK',
    'Village-I': 'Village I',
    'Village-II': 'Village II',
    'TSD6 Bollin': 'Bollin',
    'TKD1 Col du Palet': 'Col du Palet',
    'TSD6 Grattalu': 'Grattalu',
    'TSD6 Tichot': 'Tichot',
    'TSF3 Col des Vés': 'Col des Vés',
    'TKD1 Chardonnet': 'Chardonnet',
    'TSD6 Chaudannes': 'Chaudannes',
    'TCD10 des Boisses': 'Boisses',
    'TSD6 Aiguille Rouge': 'Aiguille Rouge',
    'TSD6 Marais': 'Marais',
    'TCD8 des Brévières': 'Brévières',
    'TS Fontaine': 'Fontaine Froide',
    'l’Ouillette': "L'Ouillette",
    'le Villaret du Nial': 'Le Villaret du Nial',
    'le Franchet': 'Le Franchet',
    'la Reculaz': 'La Reculaz',
    'les Combes': 'Les Combes',
    'les Boisses': 'Les Boisses',
    'le Chevril': 'Le Chevril',
    'les Maisonnettes': 'Les Maisonnettes',
    'le Villaret des Brévières': 'Le Villaret des Brévières',
    "Val-d'Isère": "Val d'Isère",
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-5961, -292), (4448, 2522), (-4513, -2086), (-6406, -476))
no_run = ((-5957.6, -296.4), (-5957.6, -296.4))
moved = {(5907.7,2835.9,6436.6,2791.0): ((5910.2, 2865.8), None), (5070.3,1902.4): ((5083.2, 1929.5), None)}
# end

renamed['3000'] = 'Lift 3000'  # the number alone says nothing
