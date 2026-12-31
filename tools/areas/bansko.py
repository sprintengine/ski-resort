"""Bansko, Pirin, Bulgaria."""

grid, source, canopy = 'utm34x', 'overture', 'EPSG:32634'
middle = 703205, 4629671
columns, rows = 14, 18
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2100, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (41.77769, 23.41008): 2618,
    (41.77703, 23.40841): 2626,
    (41.78183, 23.46356): 1668,
    (41.78822, 23.45536): 1691,
    (41.79188, 23.43834): 1740,
    (41.78681, 23.40738): 2687,
    (41.79673, 23.42937): 1976,
    (41.80174, 23.40731): 2481,
    (41.81054, 23.41071): 2189,
    (41.81029, 23.41713): 2115,
    (41.80511, 23.42901): 1964,
    (41.80379, 23.42281): 2033,
    (41.80725, 23.45398): 1340,
    (41.80061, 23.45005): 1567,
    (41.77045, 23.47254): 2135,
    (41.76769, 23.47442): 2192,
}
relief = dict(
    top=(41.75796, 23.43485),
    trees=2000,
    villages=[
        (41.83144, 23.4872, 40, 430),
        (41.82821, 23.47912, 28, 520),
        (41.82191, 23.47756, 12, 500),
        (41.81242, 23.45996, 7, 350),
        (41.82562, 23.46944, 7, 430),
        (41.8246, 23.48726, 6, 200),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Шилигарник 1': 'Shiligarnik 1',
    'Плато 1': 'Plato 1',
    'Балканиада': 'Balkaniada',
    'Старата писта': 'Starata Pista',
    'Юлен': 'Yulen',
    'Алберто Томба': 'Dalgata Pista',
    'Шилигарник 2': 'Shiligarnik 2',
    'Плато 2': 'Plato 2',
    'Стражите': 'Strazhite',
    'Чалин валог 2': 'Chalin Valog 2',
    'Градището': 'Gradishteto',
    'Шилигарника': 'Shiligarnika',
    'Дуниното куче': 'Duninoto Kuche',
    'Котечкото': 'Kotechkoto',
    'Калята': 'Kalyata',
    'Храм Св. св. Теодор Тирон и Теодор Стратилат': 'Hram Sv. Teodor',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-447, 1340),)
# end

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('1', 'Bansko Ski Road 1'): ('1', 'Bansko Ski Road'),
    ('1а', 'Ski Road 1a'): ('1a', 'Ski Road'),
    ('1а', 'Ski Road 1A'): ('1a', 'Ski Road'),
    ('2', 'Ski Road 2'): ('2', 'Ski Road'),
}
