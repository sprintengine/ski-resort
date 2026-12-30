"""Kranjska Gora, Upper Carniola, Slovenia."""

grid, source, canopy = 'utm33', 'overture', 'EPSG:32633'
middle = 403663, 5151305
columns, rows = 14, 18
rim = 6400, 6400, 6400, 6400
tree_line, ice = 1650, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(46.47543, 13.75854),
    trees=1550,
    villages=[
        (46.48554, 13.78798, 40, 440),
        (46.49426, 13.75619, 40, 420),
        (46.49741, 13.71489, 40, 380),
        (46.54771, 13.73656, 30, 350),
        (46.54836, 13.78713, 25, 510),
        (46.53872, 13.7044, 34, 340),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Arichspitz / Rihov vrh': 'Arichspitz',
    'Dreiländereck / Peč / Ofen / Monte Forno': 'Dreiländereck',
    'Jerebikovec / Rawikautz': 'Jerebikovec',
    'Monte Comizza / Homitsch': 'Monte Comizza',
    'Monte Coppa / Kopa': 'Monte Coppa',
    'Monte Larice / Kucerji': 'Monte Larice',
    'Petelinjek / Hahnenwipfel': 'Hahnenwipfel',
    'Steinberg / Kamnati vrh': 'Steinberg',
    'Valico di Fusine / Rateče': 'Valico di Fusine',
    'Visoka Bavha / Steinwipfel': 'Visoka Bavha',
    '3-Länder-Jet': 'Dreiländer-Jet',
    'Poligon FIS': 'Poligon',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
moved = {(2656.6,2716.9,2287.5,3067.6): ((2677.3, 2738.6), None)}
# end
