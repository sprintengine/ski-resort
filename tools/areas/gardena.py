"""Val Gardena, South Tyrol, Italy."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 710029, 5158305
columns, rows = 30, 28
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2150, 3000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(46.50028, 11.80775),
    trees=2050,
    villages=[
        (46.57706, 11.66571, 40, 500),
        (46.57075, 11.6793, 40, 480),
        (46.5558, 11.76059, 40, 520),
        (46.55766, 11.72388, 40, 530),
        (46.5607, 11.70612, 28, 510),
        (46.57446, 11.64699, 31, 520),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Furcela - Rosszahnscharte - Forcella Denti di Terrarossa': 'Forcella Denti di Terrarossa',
    'Mittlere Grasleitenspitze - Cima del Principe': 'Cima del Principe',
    'Nordöstliche Grasleitenspitze - Cima Nord-Est': 'Cima Nord-Est',
    'Molignonpass - Passo Molignon': 'Passo Molignon',
    'Nordwestlicher Molignon - Molignon di Fuori': 'Molignon di Fuori',
    'Jeuf de Fascia - Giogo di Fassa': 'Giogo di Fassa',
    'Palacia - Palatsch - La Palaccia': 'La Palaccia',
    'Sela Palacia - Christjoch': 'Christjoch',
    'Pas de Ciaréjoles - Passo Ciaregole': 'Passo Ciaregole',
    'Jëuf da Duron - Mahlknechtjoch - Passo Duron': 'Passo Duron',
    'Molignonspitze - Molignon di Mezzo': 'Molignon di Mezzo',
    'Piz Culac - Gulatschegge': 'Gulatschegge',
    'Piz Ridl - Col da la Dodesc': 'Col da la Dodesc',
    'Col dal Lëuf - Wolfsbühel - Col del Lupo': 'Col del Lupo',
    'Resciesa Dedora - Ausserraschötz - Rasciesa di Fuori': 'Rasciesa di Fuori',
    'Tschatterlin-Sattel - Sella Ciatterlin': 'Sella Ciatterlin',
    'Flitzer Scharte - Lacia da Fliz - Forcella di Valluzza': 'Forcella di Valluzza',
    'Piz da Ciastel - Schlosskofel': 'Schlosskofel',
    'Hochegge - Piza da Uridl': 'Piza da Uridl',
    'Sasplat - Plattkofel - Sasso Piatto': 'Sasso Piatto',
    'Ciampantl de Sassplat - Plattkofeltürme - Torri del Sassopiatto': 'Torri del Sassopiatto',
    'Ciampanil Wessely - Wesselyturm - Il Gran Campanile': 'Il Gran Campanile',
    'Piza de Dantersasc - Langkofelkarspitze - Punta Dantersasc': 'Punta Dantersasc',
    'Saslonch - Langkofel - Sassolungo': 'Sassolungo',
    'Furcela de Saslonch - Forcella del Sassolungo': 'Forcella del Sassolungo',
    'Pic - Monte Pic - Pitschberg': 'Pitschberg',
    'Secëda - Monte Seceda': 'Monte Seceda',
    'Jëuf de Pana - Panascharte - Forcella Pana': 'Forcella Pana',
    'Furcela dla Piza - Pizascharte': 'Pizascharte',
    'Furcela da Mesdì - Mittagsscharte - Forcella di Mesdi': 'Forcella di Mesdi',
    'Mittagsspitz - Sas de Mesdi': 'Sas de Mesdi',
    'Obere Fermeda - Ferméda di Sopra': 'Ferméda di Sopra',
    'Untere Fermeda - Ferméda di Sotto': 'Ferméda di Sotto',
    'Kleine Fermeda - Pitla Fermeda - Piccola Fermeda': 'Piccola Fermeda',
    'Große Fermeda - Gran Fermeda - Grande Fermeda': 'Grande Fermeda',
    'Villnößerturm - Ciampanil de Funes - Campanile di Fùnes': 'Campanile di Fùnes',
    'Villnößer Geisel - Odle de Cisles - Odla di Funes': 'Odla di Funes',
    'Geislerspitze - Gran Odla - Grande Odla': 'Grande Odla',
    'Langkofeleck - Spallone del Sassolungo': 'Spallone del Sassolungo',
    'Silvesterscharte - Furcella San Silvestro': 'Furcella San Silvestro',
    'Jouf de Sela - Passo Sella - Sellajoch': 'Sellajoch',
    'Pizes di Cin Dëic - Punta delle Cinque Dita': 'Punta delle Cinque Dita',
    'Furcela de Cin Dëic - Fünffingerscharte - Forcella Cinque Dita': 'Forcella Cinque Dita',
    'Punta Grohmann - Grohmannspitze': 'Grohmannspitze',
    'Piza Innerkofler - Innerkoflerturm - Plan de Sass': 'Plan de Sass',
    'L Dënt - Zahnkofel - Il Dente': 'Il Dente',
    'Furcela de Sasplat - Forcella del Sassopiatto': 'Forcella del Sassopiatto',
    'Jouf de Pordoi - Passo Pordoi - Pordoijoch': 'Pordoijoch',
    'Sas Becè - Sasso Beccé': 'Sasso Beccé',
    '4. Ciampanil dl Sela - 4. Sellaturm - IV° Torre del Sella': 'IV° Torre del Sella',
    '3. Ciampanil dl Sela - 3. Sellaturm - III° Torre del Sella': 'III° Torre del Sella',
    '2. Ciampanil dl Sela - 2. Sellaturm - II° Torre del Sella': 'II° Torre del Sella',
    '1. Ciampanil dl Sela - 1. Sellaturm - I° Torre del Sella': 'I° Torre del Sella',
    'Locomotiva - Lokomotive': 'Lokomotive',
    'Fiechtl-Turm - Torre Fiechtl': 'Torre Fiechtl',
    'Pitla Cir - Kleine Cirspitze - Cir V': 'Cir V',
    'Furcela dla Roa - Roa-Scharte - Forcella della Roa': 'Forcella della Roa',
    'Furcela Nives - Nives-Scharte - Forcella Nives': 'Forcella Nives',
    "Furcela dal'Ega - Wasserscharte - Forcella Mont dal'Ega": "Forcella Mont dal'Ega",
    'Sas dla Porta - Torkofel': 'Torkofel',
    'Puez Scharte - Forcela de Puez': 'Forcela de Puez',
    'Westliche Puezspitze - Piz de Puez': 'Piz de Puez',
    'Piza de Puez - Östliche Puezspitze - Piz de Puez': 'Piz de Puez',
    'Capuziner - Piz Somplunt': 'Piz Somplunt',
    'Gran Cir - Große Cirspitze - Grande Cir': 'Grande Cir',
    'Piz Pisciadù - Pisciadù-Spitze - Cima Pisciadù': 'Cima Pisciadù',
    'Tor Bornech - Brunecker Turm - Torre Brunico': 'Torre Brunico',
    'Piz Léch Dlacè - Eisseespitze': 'Eisseespitze',
    'Runcadic - Runggaditsch - Roncadizza': 'Roncadizza',
    'Sacun - St. Jakob - San Giacomo': 'San Giacomo',
    'Soplajes - Soplases': 'Soplases',
    'Hofer Alm - Malga dei Masi': 'Malga dei Masi',
    'Dialer Kirchl - Chiesetta Dialer': 'Chiesetta Dialer',
    "Dlieja de Santa Ana - St.-Anna-Kirche - Chiesa di Sant'Anna": "Chiesa di Sant'Anna",
    'Dlieja de San Durich - Pfarrkirche von St. Ulrich - Chiesa parrocchiale di Ortisei': 'Chiesa parrocchiale di Ortisei',
    "St. Antonius - Sant'Antonio": "Sant'Antonio",
    'Dlieja dla Madona - Maria Hilf': 'Maria Hilf',
    'Dlieja de Val - Sylvesterkapelle': 'Sylvesterkapelle',
    'Furcela de Saslonch - Langkofelschartenbahn - Forcella del Sassolungo': 'Forcella del Sassolungo',
    'Zur Sonne - Al Sole': 'Al Sole',
    'Mickey Mouse': 'Il Topolino',
    'Plran de Gralba': 'Plan de Gralba',
    'Piz Secteur - Gran Paradiso': 'Piz Seteur - Gran Paradiso',
    'Variante Super Red': 'Variante Rossa',
    'Rodella 3 / Tre': 'Rodella 3',
    'Spacca Ossi / Funtanes': 'Funtanes',
    'Punta d`Oro - Floralpina': "Punta d'Oro - Floralpina",
    'Floralpina - Punta d`Oro': "Floralpina - Punta d'Oro",
    'Funivia Ortisei - Mezdí': 'Ortisei - Mezdì',
    'Mezdì - Cabinovia Ortisei': 'Mezdì - Ortisei',
    'Mezdi': 'Mezdì',
    'Mezdí': 'Mezdì',
    'Mezdí - Sanon 1': 'Mezdì - Sanon 1',
    'Leo Demetz - Mezdí': 'Leo Demetz - Mezdì',
    'Al Sole - Mezdí': 'Al Sole - Mezdì',
    'Mezdí - Leo Demetz': 'Mezdì - Leo Demetz',
    'Verbindung Saslong-Sesselbahn Monte Pana': 'Saslong - Monte Pana',
    'Verbindung Monte Pana-Saslong': 'Monte Pana - Saslong',
    'Schiappen-Sella': 'Schiappen - Sella',
    'Collegamento Furdenan - Cabinovia Ortisei': 'Furdenan - Ortisei',
    'collegamento Col Rodella': 'Collegamento Col Rodella',
    'collegamento Gabia': 'Collegamento Gabia',
    'collegamento Col Rodella - Gabia': 'Col Rodella - Gabia',
    'Skiweg Skilift Nives - La Poza': 'Nives - La Poza',
    'Dantercepies Variante': 'Dantercëpies Variante',
    'Dantercepies - Selva': 'Dantercëpies - Sëlva',
    'Dantercepies - Risaccia': 'Dantercëpies - Risaccia',
    'Colraiser': 'Col Raiser',
    'Colraiser - Fermeda': 'Col Raiser - Fermeda',
    'Saletei (Maria)': 'Saletei',
    '3-Tre variante Agonistica': '3-Tre Variante',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-963, 756), (5507, -1362))
moved = {(1549.6,2051.8): ((1520.2, 2045.7), None), (-1841.5,-505.7,-967.4,752.5): ((-1866.1, -488.6), None)}
# end

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('3', 'Ciampinoi 3'): ('3', 'Ciampinoi'),
    ('4', 'Ciampinoi 4'): ('4', 'Ciampinoi'),
    ('5', 'Ciampinoi 5'): ('5', 'Ciampinoi'),
    ('6', 'Ciampinoi 6'): ('6', 'Ciampinoi'),
    ('526C', 'Città dei Sassi'): ('', 'Città dei Sassi'),
}

titles = {**globals().get('titles', {}), 'Piz': None}  # that is only the word for a peak
