"""Slieve Donard in the Mourne Mountains of Northern Ireland, from the summit down to Newcastle and the Irish Sea. It has no lifts and no
runs, so a helicopter takes people up, and everything is off-piste."""

grid, source, canopy = 'utm30', 'overture', 'EPSG:25830'
# From Slieve Meelmore to the shore, and from Newcastle to Slieve Binnian.
middle = 308001, 6006801
columns, rows = 20, 20
rim = 12800, 12800, 12800, 12800
base = 0
sea = True
rough = True  # the only survey that can be had has a height every 30 m
streams = True
# There are hardly any trees above the wall of the Donard Wood.
tree_line = 420
summits = {
    (54.18022, -5.92096): 850,
    (54.18885, -5.93858): 767,
    (54.18406, -5.98892): 739,
    (54.14198, -5.98006): 747,
    (54.16637, -5.96591): 704,
    (54.16240, -5.91235): 656,
    (54.17532, -5.95380): 655,
}
__donard, __commedagh, __saddle = (54.18022, -5.92096), (54.18885, -5.93858), (54.18383, -5.93260)
downs = {
    'Glen River': ('red', __donard, __saddle, (54.1905, -5.9290), (54.2010, -5.9075)),
    'Black Stairs': ('black', __donard, (54.18560, -5.91480), (54.19150, -5.92000), (54.2010, -5.9075)),
    'Bloody Bridge': ('blue', __donard, (54.17100, -5.91700), (54.17180, -5.89300), (54.17430, -5.87650)),
    "Thomas's Mountain": ('red', __donard, (54.18991, -5.90741), (54.19850, -5.90200)),
    'Crossone': ('red', __donard, (54.17736, -5.90600), (54.17900, -5.88150)),
    'Annalong Valley': ('blue', __donard, (54.17500, -5.93150), (54.15500, -5.92300)),
    'Pot of Pulgarve': ('black', __commedagh, (54.19197, -5.93351), (54.2010, -5.9075)),
    'Chimney Rock': ('blue', (54.16236, -5.91215), (54.15747, -5.89002), (54.15503, -5.87913)),
    'Annalong Face': ('red', (54.16601, -5.96576), (54.15520, -5.94655)),
    'Binnian East': ('red', (54.14253, -5.97980), (54.13807, -5.94839)),
    'Hares Gap': ('black', (54.18458, -5.98948), (54.19021, -5.97406), (54.20473, -5.97998)),
    'Happy Valley': ('red', (54.18364, -6.00813), (54.20106, -6.01882)),
    'Trassey': ('red', (54.18958, -6.00035), (54.20605, -5.99925)),
    'Commedagh Saddle': ('red', __commedagh, __saddle, (54.1905, -5.9290), (54.2010, -5.9075)),
}
relief = dict(top=__donard, trees=300, villages=[(54.2085, -5.8935, 60, 900)])
