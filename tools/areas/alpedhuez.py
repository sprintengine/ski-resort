"""Alpe d'Huez, Isère, France."""

grid, source, canopy = 'utm32', 'overture', 'EPSG:32632'
middle = 270499, 4999415
columns, rows = 20, 26
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2000, 2900
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(45.12505, 6.12728),
    trees=1900,
    villages=[
        (45.05437, 6.02983, 40, 470),
        (45.09237, 6.03231, 34, 250),
        (45.06394, 6.0382, 40, 530),
        (45.12652, 6.03514, 40, 530),
        (45.08308, 6.05944, 37, 260),
        (45.159, 6.07826, 40, 290),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'TC Alpette': 'Alpette',
    'TK Alpette': 'Alpette 2',
    'Stade Désiré Lacroix': 'Stade du Signal',
    'Club Med': 'Le Village',
    'Retour Club Med': 'Retour du Village',
    'Marcel’s Farm': 'La Ferme',
    'Snowpark de Marcel': 'Snowpark',
    'Tunnel de Marcel': 'Petit Tunnel',
    'Halfpipe de Marcel': 'Halfpipe',
    'Cristalliere': 'Cristallière',
    'Ecureuils': 'Écureuils',
    'Erables': 'Érables',
    'Eteaux': 'Éteaux',
    'stade': 'Stade',
    'Cannetons': 'Canetons',
    'Retour TC Alpette': "Retour de l'Alpette",
    'Pré-rond': 'Pré Rond',
    'Chez Roger': 'La Combe',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((772, -3007), (78, 592))
moved = {(-996.0,1155.2,-751.5,959.1): ((-977.2, 1178.6), None), (-3722.4,1498.7,-3557.2,1513.6): ((-3725.1, 1528.6), None)}
# end
