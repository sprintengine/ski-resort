"""K2, on the border of Pakistan and China, with Broad Peak on the other side of the Godwin-Austen Glacier. It has no lifts and no runs.
A helicopter takes people up, and everything is off-piste."""

grid, source = 'utm43', 'overture'
middle = 638301, 3968501
columns, rows = 24, 28
rim = 12800, 12800, 12800, 12800
base = 5000
rough = True  # the only survey that can be had has a height every 30 m
streams = True
eased = 48
ice = 4600
__k2, __broad, __middle, __north = (35.88165, 76.51347), (35.81369, 76.56556), (35.81967, 76.56661), (35.83209, 76.55635)
summits = {
    __k2: (8611, 250, (60, 140, 235, 350)),
    __broad: (8051, 150, (20, 165, 260)),
    __middle: (8011, 120, (20, 180, 270)),
    __north: (7490, 120, (165, 300, 30)),
}
titles = {
    '布洛阿特前峰': None,
    '布洛阿特峰 بروڈ پیک': 'Broad Peak',
    '布洛阿特中央峰': 'Broad Peak Central',
    '舍拉山口': 'Sella Pass',
    'Sattel der Winde': 'Windy Gap',
    'Savoia saddle': 'Savoia Saddle',
    '乔戈里峰 کے ٹو': 'K2',
}
__shoulder, __base, __advanced = (35.87500, 76.52400), (35.83200, 76.51600), (35.85600, 76.53800)
more_places = [
    ('The Shoulder', 'saddle', *__shoulder),
    ('K2 Base Camp', 'hamlet', *__base),
    ('Broad Peak Base Camp', 'hamlet', 35.8180, 76.5260),
    ('Advanced Base Camp', 'hamlet', *__advanced),
]
downs = {
    'The Bottleneck': ('black', __k2, (35.87850, 76.51750), __shoulder),
    'Abruzzi Spur': ('black', __shoulder, (35.86500, 76.53000), __advanced),
    'Cesen Route': ('black', __shoulder, (35.86000, 76.51800), (35.84900, 76.51900), (35.84200, 76.52300)),
    'North Ridge': ('black', __k2, (35.88700, 76.51600), (35.89600, 76.51100), (35.90800, 76.50000)),
    'Godwin-Austen Glacier': ('blue', (35.90000, 76.57800), __advanced, __base),
    'Negrotto Pass': ('red', (35.86173, 76.50345), (35.85000, 76.47250)),
    'Savoia Glacier': ('blue', (35.89020, 76.47725), (35.86800, 76.46900), (35.84000, 76.47200), (35.82750, 76.49000)),
    'Broad Peak': ('black', __broad, (35.81700, 76.54500), (35.8180, 76.5260)),
    'Broad Peak North': ('black', __north, (35.84700, 76.55200)),
    'Sella Pass': ('red', (35.86954, 76.57338), (35.86000, 76.55500)),
}
relief = dict(top=__k2, trees=300, villages=[])
# The days on which the satellites had a clear view, with the sun low and with the sun high.
bare = dict(
    snow=4300,  # metres above which the mountains on the horizon are white
    tiles=('43SFV',),
    low=['S2B_20230914', 'S2A_20240923', 'S2B_20221009'],
    high=['S2B_20220701', 'S2A_20230522', 'S2B_20220502', 'S2A_20230830', 'S2A_20240516', 'S2B_20240521'],
)
