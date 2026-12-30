"""Kopaonik, Raška, Serbia."""

grid, source, canopy = 'utm34x', 'overture', 'EPSG:32634'
middle = 486977, 4793761
columns, rows = 18, 16
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1850, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (43.32842, 20.81542): 1845,
    (43.31782, 20.82345): 1934,
    (43.29687, 20.82955): 1936,
    (43.29279, 20.84056): 1870,
    (43.29957, 20.86655): 1469,
    (43.26925, 20.82366): 2017,
    (43.27211, 20.8195): 1976,
    (43.28575, 20.827): 1936,
    (43.29202, 20.82987): 1915,
    (43.28625, 20.82825): 1904,
    (43.29343, 20.88993): 1313,
}
relief = dict(
    top=(43.2696, 20.82584),
    trees=1750,
    villages=[
        (43.27362, 20.78577, 30, 460),
        (43.26972, 20.79371, 27, 340),
        (43.30139, 20.8847, 29, 390),
        (43.28547, 20.81219, 21, 320),
        (43.2918, 20.88022, 20, 370),
        (43.27839, 20.89223, 8, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Храм светих равноапостолних Методија и Кирила учитеља словенских': 'Hram svetih Metodija i Kirila',
    'Храм Светог Романа': 'Hram Svetog Romana',
    'Panchichev vrh': 'Pancicev vrh',
    'Velika gobelja': 'Velika Gobelja',
    'Mali karaman': 'Mali Karaman',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(-1041.1,-852.4): ((-1035.9, -822.9), None)}
# end
