"""Finds what the rock of a famous mountain looks like, for the finer map of it that tools/fine.js makes: how much of it shows, how warm its colour is
and how light. It takes that from pictures of the Sentinel-2 satellites on the clear days in `DAYS`, which have a dot every 10 m.
python3 -I tools/tint.py fetch <area> <folder>    about 20 MB, from the copy that Element 84 keeps for everybody
python3 -I tools/tint.py make <area> <folder>     writes <folder>/tint.bin, which `node tools/fine.js <area> <folder>/tint.bin` reads"""
import os
import re
import runpy
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

if len(sys.argv) != 4 or sys.argv[1] not in ('fetch', 'make'):
    sys.exit(__doc__)
TASK, NAME, DATA = sys.argv[1], sys.argv[2], Path(sys.argv[3])
HERE = Path(__file__).resolve().parent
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
)
SITE = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs'
BANDS = 'B02', 'B03', 'B04', 'B11'  # blue, green, red, and the short waves that snow swallows and rock does not
# The square, as public/areas.js has it: x and z where it begins, how long its sides are and how far apart its dots stand.
listed = (HERE.parent / 'public/areas.js').read_text() + (HERE.parent / 'public/resorts.js').read_text()
X, Z, SIZE, CELL = map(int, re.search(rf"id: '{NAME}'.*?fine: \[(-?\d+), (-?\d+), (\d+), (\d+)\]", listed, re.S).groups())
MIDDLE = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))['middle']
PIXELS = SIZE // 10
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def one(day, band):
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.windows import from_bounds

    e, n = MIDDLE[0] + X, MIDDLE[1] - Z
    craft, date, version = day.split('_')
    out = np.zeros((PIXELS, PIXELS), 'f4')
    for tile in DAYS[NAME]['tiles']:
        path = f'{SITE}/{tile[:2]}/{tile[2]}/{tile[3:]}/{date[:4]}/{int(date[4:6])}/{craft}_{tile}_{date}_{version}_L2A/{band}.tif'
        with rasterio.open('/vsicurl/' + path) as f:
            a = f.read(1, window=from_bounds(e, n - SIZE, e + SIZE, n, f.transform), out_shape=out.shape, boundless=True, fill_value=0, resampling=Resampling.bilinear)
        out = np.where(out > 0, out, a)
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
        blue, green, red, short = bands(day)
        fine = np.log(red + 60)
        f = np.clip((0.80 - index(green, short) - 0.5 * np.clip(fine - gaussian_filter(fine, 2), -1, 1)) / 0.55, 0, 1)
        shows.append(np.where(green > 0, f, np.nan))
    rock = np.nan_to_num(np.nanmedian(shows, 0))
    # The colour of the places that are rock and lie in the sun. The light of a slope is not its own, so most of what is lighter over some hundreds of metres is
    # taken away. What lies under snow takes the colour of the rock round it.
    warm, light = [], []
    for day in DAYS[NAME]['tone']:
        blue, green, red, short = bands(day)
        ok = (index(green, short) < 0.35) & (green > 350)
        warm.append(np.where(ok, np.log((red + 50) / (blue + 50)), np.nan))
        light.append(np.where(ok, np.log(green + red + 1), np.nan))
    import warnings

    warnings.simplefilter('ignore')
    warm, light = np.nanmedian(warm, 0), np.nanmedian(light, 0)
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
    n = SIZE // CELL
    ii, jj = np.mgrid[:n, :n] * CELL / 10 - 0.5
    print(f'{(rock > 0.5).mean():.0%} is rock, and the colour of {known.mean():.0%} is known')
    (DATA / 'tint.bin').write_bytes(b''.join(np.round(map_coordinates(a, [ii, jj], order=1, mode='nearest') * 15).astype('u1').tobytes() for a in parts))


{'fetch': fetch, 'make': make}[TASK]()
