"""Poiana Brașov, Brașov, Romania."""

grid, source, canopy = 'utm35x', 'overture', 'EPSG:32635'
middle = 387247, 5048435
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1800, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (45.59135, 25.58129): 1428,
    (45.58011, 25.53771): 1126,
    (45.57016, 25.55985): 1750,
    (45.56896, 25.56786): 1799,
}
relief = dict(
    top=(45.56789, 25.56522),
    trees=1700,
    villages=[
        (45.59736, 25.5566, 38, 430),
        (45.58838, 25.5517, 16, 380),
        (45.59103, 25.52537, 9, 220),
        (45.60409, 25.55227, 8, 260),
        (45.60431, 25.54251, 6, 140),
        (45.5949, 25.5482, 6, 140),
    ],
)

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((429, 1174),)
# end

# By hand
moved = {**globals().get('moved', {}), (-220.5, -741.1, 616.6, 1435.7): (None, (640.0, 1440.0))}
