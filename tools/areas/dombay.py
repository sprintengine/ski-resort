"""Dombay, Karachay-Cherkessia, Russia."""

grid, source, canopy = 'utm37x', 'overture', 'EPSG:32637'
middle = 715177, 4796385
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2350, 3300
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (43.29399, 41.67204): 3020,
    (43.2707, 41.63061): 2863,
    (43.31039, 41.64826): 2121,
    (43.31264, 41.66306): 2186,
}
relief = dict(
    top=(43.29014, 41.68012),
    trees=2250,
    villages=[
        (43.28862, 41.62001, 24, 400),
        (43.29401, 41.65382, 12, 490),
        (43.29179, 41.62841, 14, 340),
        (43.28545, 41.63623, 6, 120),
        (43.29283, 41.67273, 6, 200),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'A2 2-я очередь': 'Dombay 2',
    'D2 6-ти креселка': 'Mussa-Achitara Six',
    'A3 3-я очередь': 'Dombay 3',
    'A1 1-я очередь': 'Dombay 1',
    'Югославка': 'Yugoslavka',
    'A5 5-я очередь': 'Dombay 5',
    'A4 4-я очередь': 'Dombay 4',
    'Нижний лягушатник': 'Lower Nursery',
    'Домбайская поляна': 'Dombayskaya Polyana',
    'Лесная': 'Lesnaya',
    'Сулахат': 'Sulakhat',
    'Домбай 2': 'Dombay 2',
    'Мусса-Ачитара': 'Mussa-Achitara',
    'Старый Домбай': 'Stary Dombay',
    'Солнечная': 'Solnechnaya',
    'Выезд на лесную': 'Lesnaya Link',
    'Лягушатник-01': 'Nursery',
    'Учебный склон': 'Training Slope',
    'Муса-Ачитара Кругозор': 'Krugozor',
    'Мусат-Чери': 'Mussat-Cheri',
    'пик Театральный': 'Teatralny Peak',
    'D1': 'Dombay Gondola',
    'D3': 'Upper Mussa-Achitara',
    'B1': 'Dombay Cable Car',
}
# end of names

# By hand
left_out = (*globals().get('left_out', ()), 'A1 1-я очередь', 'A5 5-я очередь')
