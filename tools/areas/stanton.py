"""St. Anton, Rendl, St. Christoph, Stuben and Zürs, on the Arlberg in Austria."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:25832'
# The pictures that the trees were found in lie a little too far south. With this, half as many of them stand on a road or a house.
canopy_off = 0, -4.5
# From above Langen to St. Jakob, and from the back of the Rendl to the lake above Zürs.
middle = 591401, 5221417
columns, rows = 29, 21
rim = 6400, 6400, 6400, 6400

railways = [dict(name='Arlbergbahn', kind='rail', refs=('',), through=['Langen am Arlberg', 'St. Anton am Arlberg'])]
stations = {'Langen am Arlberg': 'Langen', 'St. Anton am Arlberg': 'St. Anton'}

# Three lifts meet in one house on the crest of the Ochsenboden. Two small ones stand side by side on the Gampen. The cabins of the
# first cable car to the Valluga would brush against the house of the second one, and hang over the way into it.
moved = {'Trittkopfbahn I': (None, (-2016, -1503)), 'Trittkopfbahn II': ((-1918, -1505), None), 'Vallugabahn I': (None, (551, -1653.8))}
left_out = ('Übungslift Gampen II',)

backcountry = False
# The old lift to the Schindlergrat went higher than the new one. The other one begins in the house of the lift.
begins = {(1229, -1229): 130, (1232, -1132): 320, (4791, 3804): 24}
# The lifts of the Schüttboden and the Monzabonsee are beyond the edge of the map, so nobody would ever get to their runs.
# One route goes to Zug, which is not on it either.
not_groomed = 'Schüttboden', 'Monzabonsee', 'Madloch - Zug', 'Madloch-Zug'
forget = 'Skiroute - ', 'Piste ', 'Multifunktionsweg ', 'Aufschließungsweg ', ' Zufahrt', ' zufahrt'
# A hut that is somebody's business.
renamed = {'Ulmer Hütte': 'Old Hut Run'}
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
