"""Thredbo, New South Wales, Australia."""

grid, source, canopy = 'utm55sx', 'overture', 'EPSG:32755'
middle = 615789, 5960651
columns, rows = 12, 12
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1950, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
rough = True  # the only survey that can be had has a height every 30 m
streams = True
summits = {
    (-36.48231, 148.27039): 2178,
}
relief = dict(
    top=(-36.49314, 148.27929),
    trees=1850,
    villages=[
        (-36.50657, 148.30255, 30, 380),
        (-36.50052, 148.31016, 17, 230),
        (-36.49715, 148.31845, 6, 120),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'World Cup': 'Crackenback Race',
    'Nastar': 'Gate Run',
    'Conrod Straight': 'The Straight',
    'Unnamed Access To Village Trail From Karels T-Bar': '',
    'Unnamed Acces To Village Trail': '',
    'Unnamed Access From Karels T-Bar': '',
    'Old Funnel Web Access From Basin': 'Old Funnel Web Access',
    'Upper Giddy Up (Gondola Access Run)': 'Upper Giddy Up',
    'The Schuss (Gondola Exit Run)': 'The Schuss',
    'The Traverse (To Cruiser)': 'The Traverse',
    'Pope St John Paul II Ecumenical Centre': 'Ecumenical Centre',
    'Thredbo Bobsled Lift': 'Merritts Tow',
}
# end of names

# Runs whose number and name say the same thing twice, or are misspelt on the map: the number and the name there, and those to show.
renumbered = {
    ('', 'Upper Village Trail, Supertrail'): ('', 'Upper Village Trail'),
}
