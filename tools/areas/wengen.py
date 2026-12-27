"""Wengen, Männlichen, Grindelwald and Mürren."""

grid = 'swiss'
middle = 2640501, 1158011
# The map has grown to the west since it was first made. Nobody gets up the walls that are south of the rows there.
columns, rows, first, deep = 25, 27, -9, 24
rim = 8192, 6400, 6400, 6400

railways = [
    dict(name='Wengernalpbahn', kind='rack', refs=('316', '317'), through=['Lauterbrunnen', 'Wengen', 'Wengernalp', 'Kleine Scheidegg']),
    dict(name='Wengernalpbahn', kind='rack', refs=('316', '317'), through=['Kleine Scheidegg', 'Grindelwald Grund', 'Grindelwald']),
    dict(name='Jungfraubahn', kind='rack', refs=('318',), through=['Kleine Scheidegg', 'Eigergletscher']),
    dict(name='Bergbahn Lauterbrunnen-Mürren', kind='rail', refs=('313',), through=['Grütschalp', 'Winteregg', 'Mürren']),
    dict(name='Berner Oberland-Bahn', kind='rail', refs=('311', '312'), through=['Zweilütschinen', 'Lauterbrunnen']),
    dict(name='Berner Oberland-Bahn', kind='rail', refs=('311', '312'), through=['Zweilütschinen', 'Grindelwald']),
    # The map has no stations for it. The upper one is called after the hill, and the lower one after the railway.
    dict(name='Allmendhubelbahn', kind='funicular', ends=('Allmendhubelbahn', 'Allmendhubel')),
]
# A round one on the Schilthorn and a chalet at Birg. Each stands where the snow is most level, clear of the runs and of the ways
# out of the cable cars.
lodges = [('lookout', -10138, 1696), ('chalet', -8462, 1201)]

not_groomed = ('stillgelegt',)
forget = 'Weltcup-Abfahrt', 'Weltcup ', 'Variante Inferno', 'Fis'
nameless = ('Speedcheck',)
# The Lauberhorn stays a mountain and a lift, but the race on it has an owner. The others are called after a business or a film.
renamed = {
    'Lauberhorn Slalom': 'Village Slalom',
    'Palace-Run': 'Village Run',
    'Bond': 'Birg Run',
    'Eiger Express': 'Eigergletscher Gondola',
}
renamed_runs = {'Lauberhorn': 'Long Downhill'}
widths = {'36': 5.5, '37': 5.5}
# Only Mürren and Gimmelwald. The villages on the other side of the valley keep the houses that they have.
wings = -1e9, -4900
start = 'Kleine Scheidegg', '36'
relief = dict(
    top=(46.5907, 7.95),
    trees=1840,
    villages=[
        (46.6056, 7.9217, 46, 520),  # Wengen
        (46.6244, 8.0413, 60, 800),  # Grindelwald
        (46.5937, 7.908, 34, 520),  # Lauterbrunnen
        (46.559, 7.8925, 26, 330),  # Mürren
        (46.5465, 7.892, 8, 130),  # Gimmelwald
        (46.5853, 7.9611, 7, 130),  # Kleine Scheidegg
        (46.6129, 7.941, 3, 70),  # Männlichen
    ],
)
# The pictures that tell which trees lose their leaves: Sentinel-2 on 18 July 2022 and 8 April 2025.
pictures = 'sentinel-s2-l2a-cogs/32/T/MS/2022/7/S2B_32TMS_20220718_0_L2A', 'sentinel-s2-l2a-cogs/32/T/MS/2025/4/S2C_32TMS_20250408_0_L2A'
