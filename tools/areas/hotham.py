"""Mount Hotham, Victoria, Australia."""

grid, source, canopy = 'utm55sx', 'overture', 'EPSG:32755'
middle = 513121, 5907669
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1850, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-36.98461, 147.11815): 1728,
    (-36.98579, 147.14446): 1814,
    (-36.99413, 147.15818): 1762,
    (-36.9753, 147.12809): 1860.687,
    (-36.96613, 147.12108): 1761,
}
relief = dict(
    top=(-36.97684, 147.13184),
    trees=1750,
    villages=[
        (-36.99438, 147.15321, 12, 340),
        (-36.9828, 147.1443, 13, 290),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    "Rambo's Revenge": "Ram's Revenge",
    'Twilight Zone': 'Twilight',
    'Road Runner': 'Road Chair',
    'Upper Brockoff': 'Upper Brockhoff',
    'Bushwacker': 'Bushwhacker',
    'Snake Gulley': 'Snake Gully',
    'Roaring Fourties': 'Roaring Forties',
    'The basin': 'The Basin',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((81, -14), (-314, 245), (-201, -125), (120, -1376))
moved = {(-152.2,297.5): ((-180.7, 288.1), None), (-537.6,418.8): ((-560.2, 399.1), None), (148.4,-1347.2,-146.4,-1160.7): ((132.4, -1372.6), None)}
# end
