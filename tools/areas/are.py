"""Åre, Jämtland, Sweden."""

grid, source, canopy = 'utm33', 'overture', 'EPSG:32633'
middle = 402605, 7032745
columns, rows = 28, 18
rim = 6400, 6400, 6400, 6400
tree_line, ice = 850, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(63.42775, 13.09348),
    trees=750,
    villages=[
        (63.39588, 13.0827, 40, 540),
        (63.38471, 13.15982, 40, 560),
        (63.4008, 12.9703, 40, 490),
        (63.39394, 12.92091, 40, 540),
        (63.39039, 13.10345, 31, 360),
        (63.39375, 13.13118, 30, 470),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Å32 - Hummelliften': 'Hummelliften',
    'Å34 - Fjällgårdsexpressen': 'Fjällgårdsexpressen',
    'Å35 - Tottliften': 'Tottliften',
    'Å31 - VM6:an': 'Sexan',
    'Å30 - Stjärnliften': 'Stjärnliften',
    'Å29 - Kabinbanan': 'Kabinbanan',
    'H27 - Övre Tväråvalvsliften': 'Övre Tväråvalvsliften',
    'H23 - Gondolen': 'Gondolen',
    'H25 - Nedre Tväråvalvsliften 1': 'Nedre Tväråvalvsliften 1',
    'H24 - Stendalsliften': 'Stendalsliften',
    'Å21 - Bräckeliften': 'Bräckeliften',
    'Å19 - Rödkulleliften 2': 'Rödkulleliften 2',
    'Å22 - VM 8:an': 'Åttan',
    'Å14 - Ullådalsliften 2': 'Ullådalsliften 2',
    'Å17 - Ripanliften 1': 'Ripanliften 1',
    'Å14 - Ullådalsliften 1': 'Ullådalsliften 1',
    'D8 - Mini Tege': 'Mini Tege',
    'D9 - Tegeliften': 'Tegeliften',
    'D10 - Fjällvallsliften': 'Fjällvallsliften',
    'D6 - Englandsliften': 'Englandsliften',
    'D7 - Gunnilliften': 'Gunnilliften',
    'D5 - Leråliften': 'Leråliften',
    'D4 - Torpliften': 'Torpliften',
    'D3 - Duveds Linbana': 'Duveds Linbana',
    'D1 - Byliften': 'Byliften',
    'D2 - Hamreliften': 'Hamreliften',
    'B44 - Järvenliften': 'Järvenliften',
    'B46 - Copperhill-liften': 'Förbergsliften',
    'B45 - Nalleliften': 'Nalleliften',
    'B43 - Mårdenliften': 'Mårdenliften',
    'B41 - Lokattsliften': 'Lokattsliften',
    'B40 - Björnenliften': 'Björnenliften',
    'B42 - Vargenliften': 'Vargenliften',
    'B47 - Vikliften': 'Vikliften',
    'B48 - Getvalsliften': 'Getvalsliften',
    'B36 - Högåsliften': 'Högåsliften',
    'B37 - Sadelexpressen': 'Sadelexpressen',
    'B38 - Hermelinenliften': 'Hermelinenliften',
    'VM6:an': 'Sexan',
    'VM 8:an': 'Åttan',
    'Worldcupbacken': 'Slalombranten',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((5998, 3033), (-666, -2251), (4935, 2581))
moved = {(-1587.8,-2329.8,-376.3,-2218.3): ((-1590.5, -2299.9), None), (3678.7,2299.7,3138.8,708.6): ((3707.1, 2290.1), None), (-537.6,-557.4): ((-530.8, -586.6), None)}
# end
