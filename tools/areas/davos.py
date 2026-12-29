"""Davos and Klosters in Switzerland: the Parsenn, the Jakobshorn, the Rinerhorn, the Schatzalp and the Madrisa."""

# Davos has built with flat roofs for a hundred years, so that no snow falls on its streets. Klosters has not.
flat = (46.7985, 9.8255, 2300, 0.85), (46.8120, 9.8440, 1100, 0.75)
grid, source, canopy = 'utm32', 'overture', 'EPSG:25832'
# From the back of the Rinerhorn to the top of the Madrisa, and from Glaris to Klosters. The Pischa and the lifts above Fideris lie outside.
middle = 564161, 5185965
columns, rows = 20, 44
rim = 6400, 6400, 6400, 6400

railways = [
    dict(name='Rhätische Bahn', kind='rail', refs=('',), through=['Davos Glaris', 'Davos Frauenkirch', 'Davos Platz', 'Davos Dorf', 'Davos Wolfgang', 'Davos Laret', 'Cavadürli', 'Klosters Platz', 'Klosters Dorf']),
    dict(name='Parsennbahn', kind='funicular', part=0),
    dict(name='Parsennbahn', kind='funicular', part=1),
    dict(name='Schatzalp-Bahn', kind='funicular'),
]
stations = {
    'Davos Glaris': 'Glaris',
    'Davos Frauenkirch': 'Frauenkirch',
    'Davos Wolfgang': 'Wolfgang',
    'Davos Laret': 'Laret',
    'Klosters Platz': 'Klosters',
    'Davos Dorf (Parsennbahn)': 'Parsennbahn',
    'Höhenweg (2. Sekt. Talst.)': 'Höhenweg',
    'Schatzalpbahn (Talstation)': 'Schatzalpbahn',
    'Davos Kongress/Eisstadion': '',
    'Davos Monstein': '',
}
# What pulls people over the lake in summer, and the shortest ropes for children, which have no name.
# Two of the ropes on the Madrisa run beside each other from one place, and the queue of one would stand in the other.
left_out = '', 'Wakeboard-Lift Davos', 'Kinderlift', 'Albeina II'
# It begins behind the house of the cable car.
begins = {(-618.1, 4186.3): 34}
# One chair ends where the next one begins. The game builds a house for each.
moved = {'Carjöler Rank - Fuxägufer': ((-1368, 4494.8), None)}
renamed = {'(Rennpiste)': '', '3a': '', '3b': ''}
backcountry = False
more_lifts = {'drag_lift': 'drag'}
forget = 'Kinderland Schweizerische Schneesportschule Davos', ' (rot)', ' (schwarz/rot)'
nameless = 'Speed-Strecke', 'Davos Vertical', 'Rennstrecke'
relief = dict(
    top=(46.8343, 9.7962),
    trees=2000,
    villages=[
        (46.7950, 9.8210, 50, 800),  # Davos Platz
        (46.8090, 9.8400, 30, 600),  # Davos Dorf
        (46.8690, 9.8800, 34, 600),  # Klosters
        (46.8850, 9.8760, 14, 350),  # Klosters Dorf
        (46.7450, 9.7800, 6, 200),  # Glaris
    ],
)
