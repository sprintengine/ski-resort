"""Elbrus, Kabardino-Balkaria, Russia."""

grid, source, canopy = 'utm38x', 'overture', 'EPSG:32638'
middle = 295687, 4796497
columns, rows = 18, 28
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2450, 3800
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (43.2534, 42.46456): 3416,
    (43.24128, 42.48318): 3461,
    (43.25901, 42.46942): 3071,
    (43.24334, 42.44637): 3785,
    (43.25319, 42.43127): 3400.2,
    (43.31639, 42.51976): 3534,
    (43.31124, 42.51684): 3721,
    (43.33385, 42.52401): 3965.8,
    (43.29071, 42.53191): 3729,
    (43.29409, 42.52918): 3800,
    (43.30424, 42.52612): 3629,
}
relief = dict(
    top=(43.30423, 42.46021),
    trees=2350,
    villages=[
        (43.25744, 42.51511, 40, 440),
        (43.24538, 42.524, 16, 230),
        (43.26635, 42.48019, 16, 270),
        (43.30445, 42.46029, 12, 580),
        (43.27643, 42.49993, 9, 250),
        (43.29906, 42.46412, 6, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Чегет': 'Cheget 1',
    'Чегет-I': 'Cheget 1',
    'Чегет - II': 'Cheget 2',
    'Нева': 'Neva',
    'Ладога': 'Ladoga',
    'Академия': 'Akademiya',
    'Медвежий': 'Medvezhy',
    'Эхо Войны': 'Ekho Voyny',
    'Терскол': 'Terskol',
    'ЦСКА': 'TsSKA',
    'Скальник': 'Skalnik',
    'Терскол Скальный': 'Terskol Skalny',
    'Аскерколбаши-Терсак': 'Askerkolbashi-Tersak',
    'Союзмультфильм': 'Soyuzmultfilm',
    'Чат Зльбрусский': 'Chat Zlbrussky',
    'Рыжий бугор': 'Ryzhy Bugor',
    'Терсколак': 'Terskolak',
    'Armeiskovo Turizma': 'Armeysky Turizm',
    'Donguzorun Zapadni': 'Donguz-Orun West',
    'Azaugichechegetkara': 'Azau-Gitche-Cheget-Kara',
    'Chechenskovo Pedinstituta': 'Chechen Peak',
}
# end of names

# By hand
left_out = (*globals().get('left_out', ()), (3195.6, 5614.3, 1890.5, 5885.6), (1169.4, 5751.2, 951.4, 5941.9))
summits = {**globals().get('summits', {}), (43.35234, 42.43814): 5642, (43.34822, 42.45296): 5621}
more_places = [('Mount Elbrus', 'peak', 43.35234, 42.43814), ('Elbrus East', 'peak', 43.34822, 42.45296)]
titles = {**globals().get('titles', {}), 'Союзмультфильм': None, 'Чат Зльбрусский': None, 'Cheget': None, 'Терскол': None}
# The map has the lifts of both mountains, but hardly a run beside the upper ones.
more_runs = {
    'Summit of Elbrus': ('black', (43.35234, 42.43814), (43.3513, 42.4476), (43.304, 42.46022)),
    'Garabashi': ('red', (43.304, 42.46022), (43.29015, 42.46068)),
    'Cheget': ('black', (43.24128, 42.50693), (43.24512, 42.52192)),
}

# The map calls these lifts Elbrus-1 to Elbrus-3, so they get the names of the stations that they go to.
renamed.update({
    ('cable', 'Elbrus-1'): 'Azau - Krugozor',
    ('cable', 'Elbrus-2'): 'Krugozor - Mir',
    ('gondola', 'Elbrus-1'): 'Krugozor Gondola',
    ('gondola', 'Elbrus-2'): 'Mir Gondola',
    ('gondola', 'Elbrus-3'): 'Garabashi Gondola',
})
