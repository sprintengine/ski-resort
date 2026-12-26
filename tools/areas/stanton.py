"""St. Anton, Rendl, St. Christoph, Stuben and Zürs, on the Arlberg in Austria."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:25832'
# From above Langen to St. Jakob, and from the back of the Rendl to the lake above Zürs.
middle = 591401, 5221417
columns, rows = 29, 21
rim = 6400, 6400, 6400, 6400

railways = [dict(name='Arlbergbahn', kind='rail', refs=('',), through=['Langen am Arlberg', 'St. Anton am Arlberg'])]
stations = {'Langen am Arlberg': 'Langen', 'St. Anton am Arlberg': 'St. Anton'}

backcountry = False
not_groomed = ('Skiroute',)
relief = dict(
    top=(47.1576, 10.2127),
    trees=1900,
    villages=[
        (47.1290, 10.2690, 46, 700),  # St. Anton
        (47.1360, 10.2850, 26, 500),  # Nasserein
        (47.1281, 10.2130, 9, 200),  # St. Christoph
        (47.1437, 10.1590, 14, 260),  # Stuben
        (47.1680, 10.1640, 22, 380),  # Zürs
        (47.1317, 10.1200, 12, 300),  # Langen
    ],
)
