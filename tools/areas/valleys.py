"""The Three Valleys in France: Courchevel, Méribel, Les Menuires, Saint-Martin and Val Thorens."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:25832'
# From Saint-Martin to Courchevel 1650, and from La Tania to the back of Val Thorens. Brides, Valmorel and Champagny lie outside.
middle = 311057, 5023299
columns, rows = 26, 43
# Les Menuires, Val Thorens and Mottaret were built as blocks of flats. The villages below them, and most of Courchevel, look like chalets.
flat = (45.3240, 6.5370, 1300, 0.85), (45.2975, 6.5810, 1000, 0.65), (45.3750, 6.5890, 700, 0.35)
rim = 6400, 6400, 6400, 6400

# The survey has some holes where its parts meet.
pits = 15
# Two short ones for beginners, whose queues have no room between the bigger lifts.
# The queue of the first goes right across a run, and the second begins in the house of the Cairn.
# The last four stand on a run where the map has them, and a few metres up their own rope their queues have snow beside it.
moved = {
    'Deux Lacs': ((-1480.1, 4577.5), None),
    'Caron': ((-2030, 4830.9), (-2209.9, 6208.3)),
    'Mont de la Chambre': ((-3050.2, 1887.4), None),
    ('chair', 'Altiport'): ((-514.8, -7458.2), None),
    'Dou des Lanches': ((1705.1, -8614.5), None),
    'Loze A': ((3600.2, -8361.9), None),
}
# It is being renewed, and the map calls it shut until then.
working = ('Cime Caron',)
no_pylon = ((2090.3, -8053.7),)
# These begin under a wheel of the lift that brings people to them.
begins = {(-4253.8, 1931.6): 32, (4111.2, -8795.7): 22, (-1889.2, 1441.2): 22, (2012.4, -8865.2): 22, (1788.2, -4781): 22, (-610.3, 2802.6): 22, (320, 5192): 22}
left_out = 'Ferme', 'Mickey'
more_lifts = {'drag_lift': 'drag'}
backcountry = False
# Brands, businesses and athletes, whose names are not ours to use. Those with a number show only that.
renamed = {
    '3 Vallées': 'High Valley',
    'Funitel 3 Vallées': 'High Valley Funitel',
    'Olympic': 'Summit Chair',
    'Chabichou': 'Goat Run',
    'Accès UCPA': 'Lower Access',
    'Access UCPA': 'Lower Access',
    'David Douillet Haut': '',
    'David Douillet Bas': '',
    'Léo Lacroix': '',
    'Fréderic Covili': '',
    'Adrien Théaux': 'Grand Virage',
    'Jean Blanc': 'Descente du Praz',
    'Stade Yannick Richard': 'Stade des Sapins',
    'Boix-Vives': 'Grand Sapin',
    'Skicross Jean-Fred Chapuis': 'Skicross',
    'Goitschel': 'Grande Pente',
    'Boulevard Goitschel': 'Boulevard de la Pente',
    'Rossignol': 'Nightingale',
    'Jantzen': 'Grand Mélèze',
    'Jean Pachod': 'Petit Mélèze',
}
relief = dict(
    top=(45.2639, 6.5603),
    trees=2000,
    villages=[
        (45.4150, 6.6345, 34, 550),  # Courchevel 1850
        (45.4170, 6.6510, 20, 400),  # Courchevel Moriond
        (45.4225, 6.6420, 14, 300),  # Courchevel Village
        (45.4310, 6.5960, 10, 220),  # La Tania
        (45.3965, 6.5660, 34, 600),  # Méribel
        (45.3720, 6.5800, 16, 300),  # Méribel-Mottaret
        (45.3790, 6.5040, 14, 300),  # Saint-Martin-de-Belleville
        (45.3240, 6.5380, 26, 500),  # Les Menuires
        (45.2975, 6.5800, 30, 420),  # Val Thorens
    ],
)
