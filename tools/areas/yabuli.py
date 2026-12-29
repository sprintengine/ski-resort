"""Yabuli, Heilongjiang, China."""

grid, source, canopy = 'utm52x', 'overture', 'EPSG:32652'
middle = 455685, 4956513
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1450, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
relief = dict(
    top=(44.74221, 128.42747),
    trees=1350,
    villages=[
        (44.77911, 128.44205, 9, 320),
        (44.77214, 128.45492, 10, 480),
        (44.78186, 128.47344, 11, 470),
        (44.7496, 128.43037, 6, 540),
        (44.76894, 128.44285, 6, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'A索 亚布力阳光 对客开放区': 'Lift A',
    'training only. Not open to the public.': 'Training Lift',
    '亚布力新体委对客开放索道': 'Village Lift',
    'B索 亚布力阳光 对客开放': 'Lift B',
    '非亚布力阳光': 'Nursery Lift',
    '亚布力新濠州阳光度假村': 'Sun Village',
    '亚布力新体委滑雪场': 'Yabuli Village',
    '风车山庄': 'Windmill Village',
    'Mountain over': 'Mountain Over',
    'Happy Ave': 'Happy Avenue',
    'Stars Ave': 'Stars Avenue',
    'Mekka Road': 'Long Road',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((-72, -925),)
left_out = ((1432.9, -988.8, 1557.1, -811.6),)
# end

# By hand
left_out = (*globals().get('left_out', ()), 'training only. Not open to the public.')
