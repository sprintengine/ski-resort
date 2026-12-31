"""Grandvalira, Andorra."""

grid, source, canopy = 'utm31', 'overture', 'EPSG:32631'
middle = 390229, 4711613
columns, rows = 28, 16
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2300, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(42.52549, 1.7238),
    trees=2200,
    villages=[
        (42.53405, 1.58421, 40, 490),
        (42.54207, 1.73318, 36, 340),
        (42.56641, 1.60008, 40, 410),
        (42.57951, 1.65177, 27, 330),
        (42.58159, 1.63833, 20, 400),
        (42.57625, 1.66835, 20, 490),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'TC Funicamp 1': 'Funicamp 1',
    'TC Funicamp 2': 'Funicamp 2',
    'TK Cortals II': 'Cortals II',
    'TSF4 Colibrí': 'Colibrí',
    'TK Cortals III': 'Cortals III',
    'TSF4 Solanelles': 'Solanelles',
    'TSF4 Júnior': 'Júnior',
    'TSD4 Portella': 'Portella',
    'TK Llosada': 'Llosada',
    'TSF4 Assaladors': 'Assaladors',
    'TK Encampadana': 'Encampadana',
    'TSF4 Seig': 'Seig',
    'TC8 Canillo': 'Canillo',
    'TC10 Tarter': 'Tarter',
    'TSF4 Pi de Migdia': 'Pi de Migdia',
    'TK Riba': 'Riba',
    'TSF2 Riba': 'Riba',
    'TSD4 Tarter': 'Tarter',
    'TSD6 Tosa Espiolets': 'Tosa Espiolets',
    'TK Fonts Roges': 'Fonts Roges',
    'TLC Gall de Bosc': 'Gall de Bosc',
    'TK Escola': 'Escola',
    'TSF4 Planell de la Font': 'Planell de la Font',
    'TK Bosc': 'Bosc',
    'TC8 Soldeu': 'Soldeu',
    'TSD6 Soldeu': 'Soldeu',
    'TK El Peretol': 'El Peretol',
    'TK Espiolets': 'Espiolets',
    'TSD6 Solana': 'Solana',
    'TK Bordes': 'Bordes',
    'TSD6 Pla de les Pedres Soldeu': 'Pla de les Pedres Soldeu',
    'TSD6 Pla de les Pedres Encamp': 'Pla de les Pedres Encamp',
    'TK Valira': 'Valira',
    'TSF2 Coll dels Isards': 'Coll dels Isards',
    'TSD6 Font Negre': 'Font Negre',
    'TSD4 Pas de la Casa': 'Pas de la Casa',
    'TSF4 La Solana': 'La Solana',
    'TC10 Els Pioners': 'Els Pioners',
    'TSF4 Enradort': 'Enradort',
    'TSF4 Llac del Cubil': 'Llac del Cubil',
    'TSD4 Cubil': 'Cubil',
    'TK Pessons II': 'Pessons II',
    'TK Pessons I': 'Pessons I',
    'TSD4 Les Antenes': 'Les Antenes',
    'TSF4 Costa Rodona': 'Costa Rodona',
    'TSD6 Pic Blanc': 'Pic Blanc',
    'TK Coma Blanca III': 'Coma Blanca III',
    'TK Clot': 'Clot',
    'TSD Coma Blanca': 'Coma Blanca',
    'TSF4 Xavi': 'Xavi',
    'TK Montmalús': 'Montmalús',
    'TK Pic Negre 1': 'Pic Negre 1',
    'TSF4 els Clots': 'Els Clots',
    'TSD6 Llosada': 'Llosada Express',
    'TK Gall de Bosc': 'Gall de Bosc',
    'TK2 Llac del Cubil': 'Llac del Cubil',
    'Cami de Pessons': 'Camí de Pessons',
    'Pi di Migdia': 'Pi de Migdia',
    'Fis': 'Pista de Carreres',
    'Estadi Francesc Vialdomat': 'Estadi',
    'Jordi Angles': 'La Llarga',
    'Circuit Infantil Bababoom Circus': 'Circuit Infantil',
    'Mon(t) Magic': 'Mont Màgic',
    'Colibri': 'Colibrí',
    'Falco': 'Falcó',
    'Acces Miquel': 'Accés Miquel',
    'Access Avet': 'Accés Avet',
    'Access Eslalom': 'Accés Eslalom',
    'Acces PDP': 'Accés Pla de les Pedres',
    'Yokai': 'El Follet',
    'el Tarter': 'El Tarter',
    'Tamarro (El Tarter)': 'Tamarro del Tarter',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((3812, 2544), (2891, 2643))
moved = {(-595.5,578.9,-220.7,424.3): ((-584.1, 606.6), None), (-4075.1,-561.8,-2861.4,-439.1): ((-4072.1, -591.6), None), (-1656.1,-2019.3,-935.5,-1511.7): ((-1673.4, -1994.8), None), (-1841.9,-2397.3): ((-1821.4, -2375.4), None), (2737.5,2118.9): ((2710.4, 2106.0), None), (3085.5,1927.5): ((3115.5, 1928.4), None)}
# end

titles = {**globals().get('titles', {}), 'Pic': None}  # that is only the word for a peak
