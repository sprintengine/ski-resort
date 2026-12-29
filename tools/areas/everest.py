"""Mount Everest, on the border of Nepal and Tibet, with Lhotse, Nuptse and Changtse, from Kala Patthar to the Kangshung Face. It has no
lifts and no runs. A helicopter takes people up, and everything is off-piste."""

grid, source = 'utm45', 'overture'
middle = 488501, 3095501
columns, rows = 28, 26
rim = 12800, 12800, 16000, 12800  # as far as Makalu in the east
base = 5000
rough = True  # the only survey that can be had has a height every 30 m
streams = True
eased = 50
ice = 5200
# The survey from space has the top of Everest 110 m too low, and those of the others by less.
__everest, __lhotse, __changtse, __pumori, __nuptse = (27.98806, 86.92521), (27.96198, 86.93265), (28.02433, 86.91519), (28.01490, 86.82805), (27.96737, 86.88696)
summits = {
    __everest: (8849, 380, (55, 183, 262)),
    (27.98498, 86.92540): (8749, 90, (3, 150, 265)),
    __lhotse: (8516, 250, (105, 300, 350)),
    (27.95875, 86.94376): (8382, 150),
    __nuptse: (7864, 120, (100, 285)),
    __changtse: (7543, 120, (60, 175, 300)),
    __pumori: (7161, 100, (60, 170, 290)),
    (27.99580, 86.82844): 5644,
}
titles = {
    'नुप्त्से १': 'Nuptse',
    'नुप्त्से २': None,
    'नुप्त्से शार १': None,
    'नुप्त्से शार २': None,
    'नुप्त्से शार ३': 'Nuptse Shar',
    'नुप्त्से नुप १': None,
    'नुप्त्से नुप २': 'Nuptse Nup',
    'ल्होत्से नुप १': None,
    'ल्होत्से नुप २': None,
    'Westschulter': 'West Shoulder',
    '普莫里峰 पुमोरी': 'Pumori',
    '康里东峰': None,
    '林禅峰 लिंगट्रेन': 'Lingtren',
    '孔布则峰 ཁུམ་བུ།་རྩེ खुम्बुत्से': 'Khumbutse',
    '莫哈冷古尔康日': None,
    '向阳峰': None,
    '罗拉 ལྷོ་ལ ल्हो ला': 'Lho La',
    '北坳': 'North Col',
    '章子峰': 'Changtse',
    '章子西峰': None,
    '珠穆朗玛峰 ཇོ་མོ་གླང་མ། सगरमाथा': 'Mount Everest',
    '珠穆朗玛南峰': 'South Summit',
    '洛子北二峰 ལྷོ་རྩེ་བྱང་༢': None,
    '洛子北一峰 ལྷོ་རྩེ་བྱང་༡': None,
    '南坳 - दक्षिण स्तम्भ': 'South Col',
    '洛子中二峰 ལྷོ་རྩེ་ཀྱི་༢': None,
    '洛子中一峰 ལྷོ་རྩེ་ཀྱི་༡ ल्होत्से मध्य १': None,
    '洛子峰 ལྷོ་རྩེ ल्होत्से': 'Lhotse',
    '洛子东峰 ལྷོ་རྩེ་ཤར ल्होत्से शार': 'Lhotse Shar',
    'Kongma La Pass': 'Kongma La',
    'गोरक शेप': 'Gorak Shep',
}
__base, __camp1, __camp2 = (28.0043, 86.8571), (27.9872, 86.8765), (27.9795, 86.9010)
__south, __north, __abc = (27.97420, 86.93060), (28.01616, 86.92336), (28.0225, 86.9400)
more_places = [
    ('Everest Base Camp', 'hamlet', *__base),
    ('Camp I', 'hamlet', *__camp1),
    ('Camp II', 'hamlet', *__camp2),
    ('Advanced Base Camp', 'hamlet', *__abc),
]
downs = {
    'South Col Route': ('black', __everest, (27.98498, 86.92540), (27.98260, 86.92990), __south, (27.97300, 86.92100), __camp2),
    'Western Cwm': ('blue', (27.97380, 86.91350), __camp2, __camp1),
    'Khumbu Icefall': ('red', __camp1, __base),
    'North Col Route': ('black', __everest, (28.00200, 86.93000), __north, __abc),
    'Norton Couloir': ('black', __everest, (27.99900, 86.91960), (28.00530, 86.91710), (28.01170, 86.91360)),
    'Hornbein Couloir': ('black', __everest, (27.99050, 86.91850), (28.00000, 86.91250), (28.00620, 86.90640), (28.01260, 86.90340)),
    'Lhotse Face': ('black', __lhotse, (27.96700, 86.92300), (27.97450, 86.91600)),
    'Kangshung Face': ('black', __south, (27.97700, 86.95300)),
    'West Shoulder': ('black', (27.99606, 86.89419), (28.01200, 86.89850)),
    'Rongbuk Glacier': ('blue', (28.01007, 86.87643), (28.02000, 86.88700), (28.04000, 86.88400)),
    'East Rongbuk Glacier': ('blue', __abc, (28.04400, 86.94800)),
    'Changtse': ('black', __changtse, (28.03000, 86.92500), (28.02700, 86.94200)),
    'Pumori': ('black', __pumori, (28.00900, 86.84400), __base),
    'Kala Patthar': ('blue', (27.99580, 86.82844), (27.98100, 86.82950)),
    'Kongma La': ('red', (27.92970, 86.83622), (27.94000, 86.82200)),
    'Chukhung Tse': ('red', (27.93917, 86.87500), (27.92600, 86.86500)),
}
relief = dict(top=__everest, trees=300, villages=[])
# The days on which the satellites had a clear view, with the sun low and with the sun high.
bare = dict(
    snow=5300,  # metres above which the mountains on the horizon are white
    tiles=('45RVM', '45RVL'),
    low=['S2B_20221024', 'S2A_20241107', 'S2A_20231113', 'S2A_20231203'],
    high=['S2A_20230417', 'S2B_20230412', 'S2A_20230407', 'S2B_20230512', 'S2A_20240501'],
)
