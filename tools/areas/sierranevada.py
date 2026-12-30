"""Sierra Nevada, Granada, Spain."""

grid, source, canopy = 'utm30', 'overture', 'EPSG:32630'
middle = 465453, 4103041
columns, rows = 12, 14
rim = 6400, 6400, 6400, 6400
tree_line, ice = 100, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(37.05499, -3.36856),
    trees=2050,
    villages=[
        (37.09395, -3.39543, 27, 440),
        (37.09379, -3.38659, 7, 190),
        (37.09635, -3.40273, 6, 120),
        (37.07127, -3.38751, 7, 430),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'María José Rienda': 'Gran Pala',
    'Variante de Rienda': 'Variante de la Pala',
    'Paco Fernández Ochoa': 'Pala Larga',
    'Variante de Paco': 'Variante Larga',
    'Copa del Mundo': 'Gran Descenso',
    'Olímpica': 'Larga de Montebajo',
    'Telesilla Emile Allais': 'Telesilla San Juan',
    'Telesilla Emilio Reyes': 'Telesilla Los Bancos',
    'Henry': 'Hoya',
    'Descenso Damas': 'Descenso Alto',
    'Descenso Hombres': 'Descenso Bajo',
    'Universiada': 'Estadio',
    'Tajos de la Virgen SW (3213 m)': 'Tajos de la Virgen Suroeste',
}
# end of names
