"""Mayrhofen in the Zillertal in Austria, with the Penken, the Ahorn, the Rastkogel and the Eggalm above Lanersbach."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:25832'
# From Lanersbach to Mayrhofen, and from Hippach to the back of the Ahorn. The lifts above Zell and Ramsau lie outside.
middle = 711669, 5228109
columns, rows = 28, 18
rim = 6400, 6400, 6400, 6400

railways = [dict(name='Zillertalbahn', kind='rail', refs=('',), through=['Ramsau-Hippach', 'Bichl im Zillertal', 'Mayrhofen im Zillertal'])]
stations = {'Ramsau-Hippach': 'Ramsau', 'Bichl im Zillertal': 'Bichl', 'Mayrhofen im Zillertal': 'Mayrhofen'}
# Two chairs on the Penken begin in one house, and the cabins from Hippach stop half way in one. The game builds two of each.
moved = {'4er Lärchwald-Express': ((1151.5, -1227.9), None), 'Möslbahn II': ((1644.4, -3388), None)}
# A rope of 120 m for children, from which nobody can ski anywhere.
left_out = ('Übungsland Penken',)
backcountry = False
# These begin under a wheel of the lift that brings people to them.
begins = {(490.6, -1147.1): 22, (-3642.7, -1590): 22, (2721.5, -436.5): 22}
# One of the lifts on the Penken has cabins and chairs on the same rope. It gets the cabins.
more_lifts = {'mixed_lift': 'gondola'}
nameless = 'Geschwindigkeits-Messstrecke', 'Riesenslalom-Messstrecke'
# Brands, mascots, and what the lift company calls its steepest runs.
renamed = {
    'Harakiri': 'Plumb Line',
    "Devil's Run": 'Lower Wall',
    'Black Attack': 'Upper Wall',
    'Vans Penken Park': 'Penken Snow Park',
    'Ahorn AlbertAdler Tour': 'Ahorn Adlertour',
    'AlbertAdler Tour': 'Ahorn Adlertour',
    'Penken KarlKraxler Tour': 'Penken Kraxlertour',
}
relief = dict(
    top=(47.1830, 11.7455),
    trees=1950,
    villages=[
        (47.1670, 11.8620, 40, 700),  # Mayrhofen
        (47.1905, 11.8560, 18, 450),  # Schwendau
        (47.1525, 11.8240, 14, 350),  # Finkenberg
        (47.1570, 11.7290, 16, 350),  # Lanersbach
        (47.1640, 11.7430, 10, 250),  # Vorderlanersbach
    ],
)
