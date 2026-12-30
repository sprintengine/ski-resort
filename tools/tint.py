"""Finds what the rock of a famous mountain looks like, for the finer map of it that tools/fine.js makes: how much of it shows, how warm its colour is
and how light. It takes that from pictures of the Sentinel-2 satellites on the clear days in `DAYS`, which have a dot every 10 m.
python3 -I tools/tint.py fetch <area> <folder>    about 40 MB, from the copy that Element 84 keeps for everybody
python3 -I tools/tint.py make <area> <folder>     writes <folder>/tint.bin, which `node tools/fine.js <area> <folder>/tint.bin` reads"""
import os
import re
import runpy
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter

if len(sys.argv) != 4 or sys.argv[1] not in ('fetch', 'make'):
    sys.exit(__doc__)
TASK, NAME, DATA = sys.argv[1], sys.argv[2], Path(sys.argv[3])
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # python -I looks nowhere else
from tiles import window

# `rock` are the days that say where rock shows. The game is in winter, so on the Matterhorn they are days in winter. `tone` are days with little
# snow, which say what colour it has. The number after a day is which of the versions of that picture is taken.
DAYS = dict(
    zermatt=dict(
        tiles=('32TLR',),
        rock=['S2B_20230213_0', 'S2A_20241229_0', 'S2A_20210330_1', 'S2B_20210223_1', 'S2B_20220208_0'],
        tone=['S2B_20220708_0', 'S2A_20250709_2', 'S2A_20230926_0', 'S2B_20240915_0'],
    ),
    everest=dict(
        tiles=('45RVM', '45RVL'),
        rock=['S2A_20230417_0', 'S2B_20230412_0', 'S2A_20240501_0', 'S2B_20221024_0', 'S2A_20231113_0'],
        tone=['S2A_20230417_0', 'S2B_20230412_0', 'S2B_20230512_0', 'S2A_20240501_0', 'S2A_20231113_0'],
    ),
    k2=dict(
        tiles=('43SFV',),
        rock=['S2B_20250705_0', 'S2A_20210711_1', 'S2C_20250620_0', 'S2A_20230830_0', 'S2B_20250913_0'],
        tone=['S2B_20250705_0', 'S2A_20210711_1', 'S2A_20230830_0', 'S2B_20250913_0', 'S2A_20240923_0'],
    ),
    wengen=dict(
        tiles=('32TMS',),
        rock=['S2B_20230213_0', 'S2B_20220228_0', 'S2A_20210330_1', 'S2A_20220325_0', 'S2B_20220208_0'],
        tone=['S2B_20220718_1', 'S2A_20220713_0', 'S2A_20230906_0', 'S2B_20250920_0'],
    ),
    chamonix=dict(
        tiles=('32TLR',),
        rock=['S2B_20210223_1', 'S2B_20220208_0', 'S2A_20220223_0', 'S2B_20230305_0', 'S2B_20230213_0'],
        tone=['S2B_20220708_0', 'S2B_20220718_0', 'S2A_20230906_0', 'S2A_20220911_0'],
    ),
    whistler=dict(
        tiles=('10UDA', '10UEA',),
        rock=['S2A_20220212_0', 'S2B_20200218_1', 'S2B_20240318_0', 'S2B_20200316_1', 'S2A_20200321_1'],
        tone=['S2A_20230816_0', 'S2A_20230813_0', 'S2C_20250825_0', 'S2A_20230922_0'],
    ),
    cortina=dict(
        tiles=('32TQS',),
        rock=['S2A_20200208_1', 'S2B_20250206_0', 'S2C_20250303_0', 'S2A_20200319_1', 'S2A_20240128_0'],
        tone=['S2A_20230811_0', 'S2A_20230821_0', 'S2A_20230910_1', 'S2A_20200915_1'],
    ),
    gardena=dict(
        tiles=('32TQS',),
        rock=['S2A_20200208_1', 'S2B_20250206_0', 'S2C_20250303_0', 'S2A_20200319_1', 'S2A_20240128_0'],
        tone=['S2A_20230811_0', 'S2A_20190723_1', 'S2A_20230910_1', 'S2A_20200915_1'],
    ),
    stmoritz=dict(
        tiles=('32TNS',),
        rock=['S2A_20210225_1', 'S2A_20220210_0', 'S2A_20230215_0', 'S2B_20210302_1', 'S2C_20250306_0'],
        tone=['S2B_20220824_0', 'S2B_20250808_0', 'S2A_20190904_1', 'S2B_20230908_0'],
    ),
    zakopane=dict(
        tiles=('34UDV',),
        rock=['S2A_20210226_1', 'S2B_20250210_0', 'S2C_20250222_0', 'S2B_20210303_1', 'S2A_20250319_1'],
        tone=['S2A_20220721_0', 'S2A_20240730_0', 'S2B_20200822_0', 'S2A_20190915_1'],
    ),
    jackson=dict(
        tiles=('12TWP',),
        rock=['S2A_20200222_2', 'S2A_20240201_0', 'S2C_20250228_0', 'S2B_20210303_1', 'S2B_20250302_0'],
        tone=['S2A_20230815_0', 'S2B_20230830_0', 'S2B_20200904_1', 'S2B_20210909_1'],
    ),
    louise=dict(
        tiles=('11UNS',),
        rock=['S2B_20200219_1', 'S2B_20250219_0', 'S2B_20240215_0', 'S2A_20210317_1', 'S2A_20230320_0'],
        tone=['S2A_20230827_0', 'S2A_20230814_0', 'S2B_20230829_0', 'S2B_20220903_0'],
    ),
    bigsky=dict(
        tiles=('12TVR',),
        rock=['S2A_20220204_0', 'S2A_20230209_0', 'S2C_20250228_0', 'S2B_20200220_1', 'S2A_20210311_1'],
        tone=['S2B_20220808_0', 'S2B_20220818_0', 'S2B_20240817_0', 'S2A_20220902_0'],
    ),
    mammoth=dict(
        tiles=('11SLB',),
        rock=['S2B_20210101_1', 'S2B_20200206_1', 'S2B_20200226_1', 'S2A_20220210_0', 'S2B_20250110_0'],
        tone=['S2A_20200829_1', 'S2B_20210819_1', 'S2B_20200903_1', 'S2A_20240729_0'],
    ),
    elbrus=dict(
        tiles=('37TGJ',),
        rock=['S2B_20200217_1', 'S2B_20210221_1', 'S2B_20250210_0', 'S2C_20250212_0', 'S2A_20200303_1'],
        tone=['S2A_20210716_1', 'S2A_20250823_0', 'S2A_20190813_1', 'S2B_20230827_0'],
    ),
    niseko=dict(
        tiles=('54TVN',),
        rock=['S2B_20230502_0', 'S2B_20220510_0', 'S2B_20190513_1', 'S2B_20240406_0', 'S2B_20200417_0'],
        tone=['S2A_20190710_1', 'S2A_20210719_0', 'S2B_20190910_1', 'S2A_20220909_0'],
    ),
    ruapehu=dict(
        tiles=('60HUB',),
        rock=['S2B_20200709_1', 'S2A_20240713_0', 'S2A_20230828_0', 'S2B_20250822_0', 'S2A_20200803_1'],
        tone=['S2A_20210130_1', 'S2B_20210125_1', 'S2B_20200311_1', 'S2B_20200111_0'],
    ),
    remarkables=dict(
        tiles=('59GLL',),
        rock=['S2A_20240808_0', 'S2B_20200804_1', 'S2B_20190830_0', 'S2B_20230908_0', 'S2C_20250902_0'],
        tone=['S2A_20220220_0', 'S2A_20240220_0', 'S2A_20190328_1', 'S2B_20210322_1'],
    ),
    pucon=dict(
        tiles=('19HBS',),
        rock=['S2A_20200729_1', 'S2B_20210801_1', 'S2B_20210811_1', 'S2B_20210920_1', 'S2A_20200920_1'],
        tone=['S2B_20220207_0', 'S2B_20230222_0', 'S2B_20230403_0', 'S2B_20210413_1'],
    ),
)
SITE = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs'
# Towers that are too narrow for the satellites: where they stand, how wide they are, and how light their rock is. The Black Tusk is black.
TOWERS = dict(whistler=[(-8002, 11695, 330, 0.0)])
BANDS = 'B02', 'B03', 'B04', 'B08', 'B11'  # blue, green, red, the waves that leaves throw back, and the short ones that snow swallows and rock does not
# The square, as public/areas.js has it: x and z where it begins, how long its sides are and how far apart its dots stand.
listed = (HERE.parent / 'public/areas.js').read_text() + (HERE.parent / 'public/resorts.js').read_text()
X, Z, SIZE, CELL = map(int, re.search(rf"id: '{NAME}'.*?fine: \[(-?\d+), (-?\d+), (\d+), (\d+)\]", listed, re.S).groups())
A = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))
MIDDLE, CRS = A['middle'], 'EPSG:2056' if A['grid'] == 'swiss' else A['canopy'] if A.get('canopy') else f"EPSG:326{A['grid'][3:5]}"
PIXELS = SIZE // 10
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def one(day, band):
    craft, date, version = day.split('_')
    out = np.zeros((PIXELS, PIXELS), 'f4')
    for tile in DAYS[NAME]['tiles']:
        path = f'{SITE}/{tile[:2]}/{tile[2]}/{tile[3:]}/{date[:4]}/{int(date[4:6])}/{craft}_{tile}_{date}_{version}_L2A/{band}.tif'
        a = window(path, CRS, MIDDLE[0] + X, MIDDLE[1] - Z, SIZE, SIZE, 10)
        out = np.where(out > 0, out, a)
    if (out > 0).mean() < 0.99:
        print(day, band, f'{(out > 0).mean():.0%} of the land')
    return out


def fetch():
    os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
    jobs = [(day, band) for day in dict.fromkeys(DAYS[NAME]['rock'] + DAYS[NAME]['tone']) for band in BANDS]
    with ThreadPoolExecutor(10) as pool:
        got = list(pool.map(lambda j: one(*j), jobs))
    np.savez_compressed(DATA / 'tint.npz', **{'_'.join(j): a for j, a in zip(jobs, got)})


def make():
    S = np.load(DATA / 'tint.npz')
    bands = lambda day: [S[f'{day}_{b}'] for b in BANDS]
    index = lambda green, short: (green - short) / (green + short + 1)
    # As in bare.py: the short waves tell rock from snow every 20 m, and the red of the same picture makes that sharper.
    shows = []
    for day in DAYS[NAME]['rock']:
        blue, green, red, leaves, short = bands(day)
        fine = np.log(red + 60)
        f = np.clip((0.80 - index(green, short) - 0.5 * np.clip(fine - gaussian_filter(fine, 2), -1, 1)) / 0.55, 0, 1)
        # In the shade, such as all day long on the north face of the Eiger, rock is as blue as snow. But the snow there is still much lighter.
        bluer = gaussian_filter(blue, 2) / (gaussian_filter(red, 2) + 1)
        shade = smooth(1.08, 1.2, bluer)
        snow = gaussian_filter(maximum_filter(np.where(bluer > 1.12, gaussian_filter(blue, 1), 0), 41), 8)
        f = np.maximum(f, shade * np.clip((np.log((snow + 60) / (blue + 60)) - 0.45) / 0.8, 0, 1))
        shows.append(np.where(green > 0, f, np.nan))
    rock = np.nan_to_num(np.nanmedian(shows, 0))
    # The colour of the places that are rock and lie in the sun. The light of a slope is not its own, so most of what is lighter over some hundreds of metres is
    # taken away. What lies under snow takes the colour of the rock round it.
    warm, light, grows = [], [], []
    for day in DAYS[NAME]['tone']:
        blue, green, red, leaves, short = bands(day)
        grows.append(np.where(green > 0, index(leaves, red), np.nan))
        ok = (index(green, short) < 0.35) & (green > 350) & (grows[-1] < 0.35) & (gaussian_filter(blue, 2) < 1.1 * gaussian_filter(red, 2) + 1)
        warm.append(np.where(ok, np.log((red + 50) / (blue + 50)), np.nan))
        light.append(np.where(ok, np.log(green + red + 1), np.nan))
    import warnings

    warnings.simplefilter('ignore')
    warm, light = np.nanmedian(warm, 0), np.nanmedian(light, 0)
    # What is green in summer is a wood or a meadow, and no rock, although it is not white in winter either.
    rock *= 1 - smooth(0.35, 0.6, np.nan_to_num(np.nanmedian(grows, 0)))
    known = np.isfinite(warm).astype('f4')

    def filled(a, sigma):
        a = np.where(known > 0, np.nan_to_num(a), 0)
        return gaussian_filter(a, sigma) / np.maximum(gaussian_filter(known, sigma), 1e-6)

    def all_over(a):
        out, sure = np.zeros_like(a), np.zeros_like(a)
        for sigma in (0.6, 2, 6, 20, 80):
            k = np.clip(gaussian_filter(known, sigma) * 3, 0, 1) * (1 - sure)
            out += k * filled(a, sigma)
            sure += k
        return out / np.maximum(sure, 1e-6)

    light = np.where(known > 0, light - 0.65 * filled(light, 35), np.nan)
    parts = [rock]
    for name, a, wide in ('warm', warm, 0.45), ('light', light, 0.8):
        a = all_over(a)
        mid = np.median(a[known > 0])
        print(name, f'middle {mid:.2f}, from {np.percentile(a - mid, 2):.2f} to {np.percentile(a - mid, 98):.2f}')
        parts.append(np.clip(0.5 + (a - mid) / (2 * wide), 0, 1))
    for x, z, wide, much in TOWERS.get(NAME, []):
        i, j = np.mgrid[:PIXELS, :PIXELS] * 10
        near = 1 - smooth(wide * 0.7, wide, np.hypot(j + X - x, i + Z - z))
        land = np.fromfile(DATA / 'land.bin', '<f4').reshape(SIZE // CELL, -1)
        steep = map_coordinates(np.hypot(*np.gradient(land, CELL)), [i / CELL, j / CELL], order=1, mode='nearest')
        parts[0] = np.maximum(parts[0], near * smooth(0.5, 0.75, steep))
        parts[2] = parts[2] * (1 - near) + much * near
    n = SIZE // CELL
    ii, jj = np.mgrid[:n, :n] * CELL / 10 - 0.5
    print(f'{(rock > 0.5).mean():.0%} is rock, and the colour of {known.mean():.0%} is known')
    (DATA / 'tint.bin').write_bytes(b''.join(np.round(map_coordinates(a, [ii, jj], order=1, mode='nearest') * 15).astype('u1').tobytes() for a in parts))


{'fetch': fetch, 'make': make}[TASK]()
