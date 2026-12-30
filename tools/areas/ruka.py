"""Ruka, Kuusamo, Finland."""

grid, source, canopy = 'utm35', 'overture', 'EPSG:32635'
middle = 597153, 7340265
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 460, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(66.16582, 29.15138),
    trees=360,
    villages=[
        (66.16354, 29.12749, 40, 570),
        (66.16559, 29.18198, 40, 550),
        (66.15695, 29.14247, 34, 560),
        (66.16965, 29.13653, 27, 530),
        (66.16854, 29.1971, 14, 550),
        (66.1598, 29.11242, 20, 560),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'FIS-rinne': 'Kilparinne',
    'Väirinne II': 'Välirinne II',
    'MastonAitio': 'Maston Aitio',
    'Rudolf seikkailureitti': 'Seikkailureitti',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(339.6,-502.7,-65.8,-148.0): ((319.8, -525.3), None)}
# end
