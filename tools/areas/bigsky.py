"""Big Sky, Montana, USA."""

grid, source, canopy = 'utm12', 'overture', 'EPSG:32612'
middle = 467449, 5012343
columns, rows = 22, 28
rim = 6400, 6400, 6400, 6400
tree_line, ice = 2850, 9000
steepest, shortest = 44, 150
grove = 3
backcountry = False
more_lifts = {'mixed_lift': 'chair', 'drag_lift': 'drag', 'j-bar': 'drag', 'rope_tow': 'drag'}
streams = True
relief = dict(
    top=(45.27828, -111.45056),
    trees=2750,
    villages=[
        (45.2966, -111.42612, 25, 490),
        (45.28672, -111.39564, 24, 490),
        (45.29091, -111.40798, 25, 480),
        (45.24332, -111.43418, 13, 320),
        (45.25918, -111.3672, 17, 510),
        (45.30928, -111.42144, 11, 430),
    ],
)

# Names that are spelt out, or that belong to a brand, a business or an athlete.
renamed = {
    'Derringer 4': 'Derringer',
    'Madison 8': 'Madison',
    'Cascade 3': 'Cascade',
    'Little Thunder 2': 'Little Thunder',
    'Cabin 3': 'Cabin',
    'Lone Moose Triple': 'Lone Moose',
    'Bear Back Poma': 'Bear Back',
    'Ramcharger 8 - High Speed': 'Ramcharger',
    'Sacajawea 3': 'Sacajawea',
    'Lewis and Clark 4 - High Speed': 'Lewis and Clark',
    'Swift Current 6': 'Swift Current',
    'White Otter 2': 'White Otter',
    'Pony Express 3': 'Pony Express',
    'Iron Horse 4': 'Iron Horse',
    'Headwaters 2': 'Headwaters',
    'Challenger 3': 'Challenger',
    'Powder Seeker 6': 'Powder Seeker',
    'Lone Tree 4': 'Lone Tree',
    'Dakota 3': 'Dakota',
    'Shedhorn 4 - High Speed': 'Shedhorn',
    'Lodge (High-Speed Bubble Quad)': 'Lodge',
    'Silver Tip - High SPeed': 'Silver Tip',
    'Little Dipper Triple': 'Little Dipper',
    'Eglise Gondola Stage 1': 'Eglise Gondola Lower',
    'Eglise Gondola Stage 2': 'Eglise Gondola Upper',
    'Marlboro Country': 'Big Country',
    'Skittles Road': 'Rainbow Road',
    'Snabp Crajle Pop': 'Snap and Crackle',
    'Jockstrap': 'Short Strap',
    'Crazy Horse': 'Wild Horse',
    'War Dance': 'Snow Dance',
    'Middle Ching': 'Middle Gully',
    'Ching Forest': 'Hidden Forest',
    'Rice Bowl': 'Snow Bowl',
    'dolanator': 'The Hammer',
    'Yellow Jackat': 'Yellow Jacket',
    'Broken promise': 'Broken Promise',
    'Ancient Marriner': 'Ancient Mariner',
    'Meriwether Cuttoff': 'Meriwether Cutoff',
    'Dogwood/Lost Frontier': 'Dogwood',
    'Ski time': 'Ski Time',
    "Freemont's Forest": "Fremont's Forest",
    'Bitteroot': 'Bitterroot',
    'Dude Park': 'Snow Park',
    'Swifty Park': 'Swift Park',
}
# end of names

# Found by the tests: where a run cannot be passed or skied, and lifts whose queue had no room at the foot.
broken = ((1547, -884),)
moved = {(1271.7,-4279.5): ((1293.2, -4258.6), None), (-1690.0,-5381.0): ((-1671.8, -5357.1), None), (-1368.6,1297.9): ((-1384.4, 1323.4), None)}
# end
