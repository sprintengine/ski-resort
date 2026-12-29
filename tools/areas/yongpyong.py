"""Yongpyong, Gangwon, South Korea."""

grid, source, canopy = 'utm52x', 'overture', 'EPSG:32652'
middle = 471451, 4165271
columns, rows = 12, 14
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1600, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (37.64274, 128.64631): 1027.8,
    (37.60702, 128.67089): 1458,
}
relief = dict(
    top=(37.61191, 128.67188),
    trees=1500,
    villages=[
        (37.66354, 128.66306, 12, 360),
        (37.64841, 128.68207, 12, 490),
        (37.65746, 128.69775, 11, 520),
        (37.65726, 128.67445, 11, 430),
        (37.66394, 128.68317, 11, 430),
        (37.66434, 128.70991, 7, 450),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    '블루': 'Blue',
    '뉴레드': 'New Red',
    '용산': 'Yongsan',
}
# end of names
