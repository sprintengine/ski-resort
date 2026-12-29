"""Hakuba, Nagano, Japan."""

grid, source, canopy = 'utm53x', 'overture', 'EPSG:32653'
middle = 753681, 4067241
columns, rows = 18, 28
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2100, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (36.77282, 137.83532): 1923,
    (36.68395, 137.83273): 935.4,
    (36.65984, 137.8105): 1673,
}
relief = dict(
    top=(36.69697, 137.79927),
    trees=2000,
    villages=[
        (36.69596, 137.86137, 40, 510),
        (36.69016, 137.8415, 40, 540),
        (36.69997, 137.8418, 40, 470),
        (36.65828, 137.84802, 40, 480),
        (36.74932, 137.87093, 40, 430),
        (36.68086, 137.84094, 40, 490),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'パノラマ林道': 'Panorama Trail',
    'Kurobishi Rindō': 'Kurobishi Trail',
    'リーゼンスラロームコース': 'Riesen Slalom',
    '黒菱林道': 'Kurobishi Forest Road',
    'スカイラインコース': 'Skyline',
    'ウスバ迂回路': 'Usuba Bypass',
    'オリンピックコースI': 'Alpen Course I',
    'オリンピックコースII': 'Alpen Course II',
    'セントラルコース': 'Central Course',
    'ホワイトリボン': 'White Ribbon',
    'パブリックコース': 'Public Course',
    '北尾根コース': 'Kita-One Course',
    'ノース': 'North',
    'リーゼングラートコース': 'Riesen Grat',
    '兎平ゲレンデ': 'Usagidaira Slope',
    'パノラマコース': 'Panorama Course',
    '咲花ゲレンデ南': 'Sakka South',
    '咲花ゲレンデ北': 'Sakka North',
    '咲花ウェーブ': 'Sakka Wave',
    'うさぎ新コース': 'New Rabbit Course',
    '白樺ゲレンデ南': 'Shirakaba South',
    '白樺ゲレンデ北': 'Shirakaba North',
    'イースト': 'East',
    '国際下部': 'Lower Kokusai',
    '名木山ゲレンデ': 'Nakiyama Slope',
    'Olympic DH women': 'Long Descent',
    'ウスバ下部': 'Lower Usuba',
    'HAPPO PARKS': 'Happo Park',
    '小日向山': 'Mt. Obinata',
    '地蔵の頭': 'Jizo-no-Atama',
    'どんぐり': 'Donguri',
    '森山': 'Moriyama',
    '北城': 'Hokujo',
    '新田': 'Shinden',
    '幸田': 'Koda',
    '堀之内': 'Horinouchi',
    '田頭': 'Tagashira',
    '倉': 'Kura',
    '堀田': 'Hotta',
    '峰方': 'Minekata',
    '花園': 'Hanazono',
    'Panarama Course Alps 1st Chair Lift': 'Panorama Course Chair',
    'UsagiDaira': 'Usagidaira',
    'ViewA': 'View A',
    'ViewB': 'View B',
    'ViewC': 'View C',
    'ViewD': 'View D',
    'Chuou Kousoku': 'Chuo Express',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-1771, 1638), (-1450, 4214))
moved = {(-1750.2,6264.8,-2422.1,6495.4): ((-1759.9, 6236.4), None), (3115.2,-5498.8,2562.0,-6042.5): ((3136.2, -5520.2), None)}
# end
