"""Shymbulak, Almaty, Kazakhstan."""

grid, source, canopy = 'utm43x', 'overture', 'EPSG:32643'
middle = 669627, 4778135
columns, rows = 14, 14
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2850, 3800
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (43.15907, 77.07599): 2130,
    (43.14748, 77.10714): 3004,
    (43.14929, 77.09861): 2861,
    (43.1499, 77.11567): 3053.4,
    (43.14907, 77.05017): 2280,
    (43.14033, 77.1171): 3294.4,
    (43.13323, 77.11718): 3355.4,
    (43.13475, 77.05011): 2605,
    (43.12434, 77.11578): 3450,
    (43.10822, 77.04832): 3256,
    (43.10743, 77.10223): 3573,
}
relief = dict(
    top=(43.11208, 77.1108),
    trees=2750,
    villages=[
        (43.1293, 77.07962, 19, 300),
        (43.16457, 77.04914, 12, 290),
        (43.16118, 77.05906, 12, 320),
        (43.11087, 77.07483, 11, 280),
        (43.16618, 77.07192, 7, 160),
        (43.14187, 77.06549, 8, 380),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'KKD-4': 'Talgar Express',
    'Combi-2': 'Combi 2',
    'Combi-1': 'Combi 1',
    'T-Bar-1': 'T-Bar 1',
    'T-Bar-2': 'T-Bar 2',
    'Медеу - Шымбұлақ аспалы жолы': 'Medeu - Shymbulak',
    'Коркем Тау': 'Korkem Tau',
    'Asiada': 'Long Run',
    'Green glade': 'Green Glade',
    'Belyi Mishka': 'Bely Mishka',
    'Uncle Bogdanovich': 'Uncle Bear',
    'Perekhod Chimby': 'Chimby Link',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-271, 1069),)
moved = {(-378.6,1065.1): (None, (905, 1965))}
left_out = ((-91.4, 915.2, 183.7, 1145.6),)
# end
