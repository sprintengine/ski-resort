"""Finds where a mountain is bare rock and where snow lies, from pictures of the Sentinel-2 satellites, for the areas whose settings have `bare`:
python3 -I tools/bare.py fetch <area> <folder>    about 60 MB, from the copy that Element 84 keeps for everybody
python3 -I tools/bare.py make <area> <folder>     writes <folder>/bare.npz, which area.py reads
tools/README.md says more."""
import runpy
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

if len(sys.argv) != 4 or sys.argv[1] not in ('fetch', 'make'):
    sys.exit(__doc__)
TASK, NAME, DATA = sys.argv[1], sys.argv[2], Path(sys.argv[3])
A = runpy.run_path(str(Path(__file__).resolve().parent / 'areas' / f'{NAME}.py'))
MIDDLE, COLUMNS, ROWS, RIM = A['middle'], A['columns'], A['rows'], A['rim']
WEST, NORTH, WIDE, HIGH = -COLUMNS * 256, -ROWS * 256, COLUMNS * 512, ROWS * 512
SITE = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs'
BANDS = 'B03', 'B04', 'B11'  # green, red, and the short waves that snow swallows and rock does not
# The map in pixels of 10 m, and all of the land round it in pixels of 60 m.
PLACES = dict(near=(WEST, NORTH, WIDE, HIGH, 10), rim=(WEST - RIM[0], NORTH - RIM[1], WIDE + RIM[0] + RIM[2], HIGH + RIM[1] + RIM[3], 60))
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def one(day, band, which):
    """One band of one day, put together from the squares that the satellite's pictures are cut into."""
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.windows import from_bounds

    x, z, wide, high, cell = PLACES[which]
    e, n = MIDDLE[0] + x, MIDDLE[1] - z
    shape = round(high / cell), round(wide / cell)
    out = np.zeros(shape, 'f4')
    craft, date = day.split('_')
    for tile in A['bare']['tiles']:
        for version in '01':
            name = f'{craft}_{tile}_{date}_{version}_L2A'
            try:
                with rasterio.open(f'/vsicurl/{SITE}/{tile[:2]}/{tile[2]}/{tile[3:]}/{date[:4]}/{int(date[4:6])}/{name}/{band}.tif') as f:
                    a = f.read(1, window=from_bounds(e, n - high, e + wide, n, f.transform), out_shape=shape, boundless=True, fill_value=0, resampling=Resampling.average if cell > 20 else Resampling.bilinear)
            except rasterio.errors.RasterioIOError:
                continue
            out = np.where(out > 0, out, a)
    if (out > 0).mean() < 0.97:
        print(day, band, which, f'has only {(out > 0).mean():.0%} of the land')
    return out


def fetch():
    import os

    os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
    jobs = [(day, band, which) for day in dict.fromkeys(A['bare']['low'] + A['bare']['high']) for band in BANDS for which in PLACES]
    with ThreadPoolExecutor(10) as pool:
        got = list(pool.map(lambda j: one(*j), jobs))
    np.savez_compressed(DATA / 'sentinel.npz', **{'_'.join(j): a for j, a in zip(jobs, got)})


def make():
    S = np.load(DATA / 'sentinel.npz')
    out = {}
    for which, (x, z, wide, high, cell) in PLACES.items():
        band = lambda day, b: S[f'{day}_{b}_{which}']
        # Snow swallows the short waves, in the sun and in the shade, and rock does not. That is seen every 20 m, and what the red of the
        # same picture does every 10 m makes it sharper.
        by_colour = []
        for day in A['bare']['low'] + A['bare']['high']:
            green, red, short = (band(day, b) for b in BANDS)
            snow = (green - short) / (green + short + 1)
            fine = np.log(red + 60)
            snow = snow + 0.35 * np.clip(fine - gaussian_filter(fine, 1.6), -1, 1) * (cell == 10)
            f = np.clip((0.80 - snow) / 0.5, 0, 1)
            f[green <= 0] = np.nan
            by_colour.append(f)
        # Rock with a little snow in its cracks passes for snow that way, but in the high sun of the summer it is still much darker.
        by_light = []
        for day in A['bare']['high']:
            red = band(day, 'B04') / 10000
            f = 1 - smooth(0.42, 0.72, red)
            f[red <= 0] = np.nan
            by_light.append(f)
        # A cloud or a shadow is only there on one of the days.
        rock = np.fmax(np.nanmedian(by_colour, 0), np.nanmedian(by_light, 0))
        to = 8 if which == 'near' else 64
        ii, jj = np.mgrid[: high // to, : wide // to]
        out[which] = map_coordinates(np.nan_to_num(rock), [(ii * to) / cell - 0.5, (jj * to) / cell - 0.5], order=1, mode='nearest').astype('f4')
        print(which, out[which].shape, f'{(out[which] > 0.5).mean():.0%} is rock')
    np.savez_compressed(DATA / 'bare.npz', **out)


{'fetch': fetch, 'make': make}[TASK]()
