"""Sheregesh, Kemerovo Oblast, Russia."""

grid, source, canopy = 'utm45x', 'overture', 'EPSG:32645'
middle = 561709, 5867305
columns, rows = 16, 16
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1400, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (52.94839, 87.92876): 1275,
    (52.94689, 87.89077): 1082,
    (52.94709, 87.86316): 1144,
    (52.9191, 87.94694): 1023,
    (52.92334, 87.868): 870,
    (52.95894, 87.9081): 1280,
    (52.96218, 87.91023): 1320,
    (52.97828, 87.90935): 1559,
    (52.98016, 87.92842): 1530,
    (52.98356, 87.93523): 1560,
}
relief = dict(
    top=(52.97626, 87.93029),
    trees=1300,
    villages=[
        (52.93752, 87.97307, 38, 490),
        (52.95321, 87.95749, 25, 420),
        (52.94971, 87.97718, 26, 490),
        (52.93015, 87.97674, 15, 420),
        (52.94698, 87.96736, 10, 370),
        (52.9308, 87.88801, 6, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Асыр': 'Asyr',
    'Запад': 'Zapad',
    'Хлебница': 'Khlebnitsa',
    'Булочка': 'Bulochka',
    'БКД 39': 'BKD 39',
    'БКД 40': 'BKD 40',
    'Олимпия Экспресс': 'Utuya Express',
    'Каскад (Синяя)': 'Kaskad',
    'Учебная': 'Uchebnaya',
    'Ольга': 'Olga',
    'Панорама': 'Panorama',
    'Сектор Е': 'Sektor E',
    'QUIKSILVER парк': 'Snow Park',
    'Мустаг': 'Mustag',
    'Восток': 'Vostok',
    'Сектор Е № 8': 'Sektor E No. 8',
    'Сектор Е № 1': 'Sektor E No. 1',
    'Сектор Е № 2': 'Sektor E No. 2',
    'Нижняя снегоходка': 'Nizhnyaya Snegokhodka',
    'Верхняя снегоходка': 'Verkhnyaya Snegokhodka',
    'Сектор Е Утуя': 'Sektor E Utuya',
    'Асыр №1': 'Asyr No. 1',
    'Асыр №2': 'Asyr No. 2',
    'Фрирайд': 'Freeride',
    'Скайвей 2': 'Skyway 2',
    'Сектор Е № 4': 'Sektor E No. 4',
    'Скайвей 1': 'Skyway 1',
    'Скайвей 3': 'Skyway 3',
    'Лоб': 'Lob',
    'Елена': 'Elena',
    'Доллар': 'Dollar',
    'Асыр №3': 'Asyr No. 3',
    'Устье': 'Uste',
    'Верблюды': 'Verblyudy',
    'Большая поляна': 'Bolshaya Polyana',
    'Курган': 'Kurgan',
    'Комсомолка': 'Komsomolka',
    'Sektor E № 8': 'Sektor E No. 8',
    'Sektor E № 1': 'Sektor E No. 1',
    'Sektor E № 2': 'Sektor E No. 2',
    'Asyr №1': 'Asyr No. 1',
    'Asyr №2': 'Asyr No. 2',
    'Sektor E № 4': 'Sektor E No. 4',
    'Asyr №3': 'Asyr No. 3',
    'Mustag (southern peak)': 'Mustag South',
    'Kaskad (Sinyaya)': 'Kaskad',
    'QUIKSILVER Park': 'Snow Park',
    'Olimpiya Ekspress': 'Utuya Express',
    'Frirayd': 'Freeride',
    'Skayvey 1': 'Skyway 1',
    'Skayvey 2': 'Skyway 2',
    'Skayvey 3': 'Skyway 3',
    'SkyWay': 'Skyway',
    'Sky Way': 'Skyway',
    'Gesh Fly': 'Gesh',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-3232, 2766),)
# end
