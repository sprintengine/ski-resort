"""Fetches the heights of a famous mountain that stands beyond the edge of a map, or partly, for the finer map of it that tools/fine.js makes:
python3 -I tools/beyond.py <area> <folder>
It writes <folder>/land.bin, a height above the sea every so many metres (4 bytes each) all over the square that `fine` in public/areas.js or in
public/resorts.js says. They are those of Mapterhorn, as in area.py, which has the surveys that countries give away, or those of the Copernicus model
where the grid of the area has an x at its end. That is so in Japan as well, whose survey is in Mapterhorn but may only be used with leave. It needs pmtiles, numpy, Pillow, scipy and rasterio."""
import io
import math
import re
import runpy
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image
from pmtiles.reader import Reader
from rasterio.warp import transform
from scipy.ndimage import gaussian_filter, map_coordinates

if len(sys.argv) != 3:
    sys.exit(__doc__)
NAME, DATA = sys.argv[1], Path(sys.argv[2])
HERE = Path(__file__).resolve().parent
SOURCE = 'https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/mapterhorn/mapterhorn/6-{}-{}.pmtiles'
WHOLE = 'https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/mapterhorn/mapterhorn/planet.pmtiles'  # everything up to zoom 12
SEAMS = ('whistler',)  # where the survey has seams every 150 m, so that whatever is lower than some metres has to be smoothed
ZOOM = 14  # pictures of 512 x 512 heights that stand about 3 m apart in the Alps
listed = (HERE.parent / 'public/areas.js').read_text() + (HERE.parent / 'public/resorts.js').read_text()
X, Z, SIZE, CELL = map(int, re.search(rf"id: '{NAME}'.*?fine: \[(-?\d+), (-?\d+), (\d+), (\d+)\]", listed, re.S).groups())
A = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))
CRS = 'EPSG:2056' if A['grid'] == 'swiss' else A['canopy']


@lru_cache(None)
def archive(url):
    @lru_cache(256)
    def get(start, size):
        ask = urllib.request.Request(url, headers={'Range': f'bytes={start}-{start + size - 1}'})
        for last in (False, False, True):
            try:
                with urllib.request.urlopen(ask, timeout=60) as r:
                    return r.read()
            except OSError:
                if last:
                    raise

    return Reader(get)


@lru_cache(None)
def picture(x, y, zoom=ZOOM):
    """The heights of one picture, or that part of a coarser one."""
    try:
        data = archive(WHOLE if zoom < 13 else SOURCE.format(x >> zoom - 6, y >> zoom - 6)).get(zoom, x, y)
    except urllib.error.HTTPError as error:
        if error.code != 404:
            raise
        data = None  # there is no survey anywhere round it
    if data:
        found[zoom] = found.get(zoom, 0) + 1
        r, g, b = np.asarray(Image.open(io.BytesIO(data)).convert('RGB'), 'f4').transpose(2, 0, 1)
        return r * 256 + g + b / 256 - 32768
    whole = picture(x >> 1, y >> 1, zoom - 1)
    i, j = np.mgrid[:512, :512] / 2 - 0.25
    return map_coordinates(whole, [i + 256 * (y & 1), j + 256 * (x & 1)], order=1, mode='nearest')


found = {}
n = SIZE // CELL
e, s = np.meshgrid(A['middle'][0] + X + np.arange(n) * CELL, A['middle'][1] - Z - np.arange(n) * CELL)
lon, lat = (np.reshape(v, e.shape) for v in transform(CRS, 'EPSG:4326', e.ravel(), s.ravel()))


def from_space():
    """The Copernicus model has a height every 30 m, so there is a smooth curve between them."""
    import rasterio
    from rasterio.windows import from_bounds

    out = np.full(e.shape, np.nan)
    for a in range(math.floor(lat.min()), math.floor(lat.max()) + 1):
        for b in range(math.floor(lon.min()), math.floor(lon.max()) + 1):
            name = f'Copernicus_DSM_COG_10_{"NS"[a < 0]}{abs(a):02}_00_{"EW"[b < 0]}{abs(b):03}_00_DEM'
            with rasterio.open(f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif') as f:
                on = (lat >= a) & (lat < a + 1) & (lon >= b) & (lon < b + 1)
                w = from_bounds(lon[on].min() - 0.005, lat[on].min() - 0.005, lon[on].max() + 0.005, lat[on].max() + 0.005, f.transform).round_offsets().round_lengths()
                land = gaussian_filter(f.read(1, window=w, boundless=True).astype('f8'), 0.6)
                col, row = ~f.window_transform(w) * (lon[on], lat[on])
                out[on] = map_coordinates(land, [row - 0.5, col - 0.5], order=3, mode='nearest')
    return out


def write(h):
    DATA.mkdir(parents=True, exist_ok=True)
    (DATA / 'land.bin').write_bytes(h.astype('<f4').tobytes())


if A['grid'].endswith('x'):
    write(from_space())
    sys.exit(f'{NAME}: from the Copernicus model')
side = 512 << ZOOM
u, v = (lon + 180) / 360 * side - 0.5, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * side - 0.5
x0, x1, y0, y1 = int(u.min() - 4) >> 9, int(u.max() + 4) >> 9, int(v.min() - 4) >> 9, int(v.max() + 4) >> 9
with ThreadPoolExecutor(12) as pool:
    all_ = list(pool.map(lambda j: picture(*j), [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]))
wide = x1 - x0 + 1
h = np.vstack([np.hstack(all_[k : k + wide]) for k in range(0, len(all_), wide)])
# Each height is the mean of those round it, as far as half way to the next, but a summit keeps most of its own.
metres = 40075017 * math.cos(math.radians(float(lat.mean()))) / side
h = map_coordinates(gaussian_filter(h, CELL / metres / 4), [v - y0 * 512, u - x0 * 512], order=1)
if NAME in SEAMS:
    broad = gaussian_filter(h, 4)
    h = broad + (h - broad) * np.clip((gaussian_filter(np.abs(h - broad), 1) - 4) / 8, 0, 1)
print(NAME, 'pictures by zoom', found, f'heights from {h.min():.0f} to {h.max():.0f}')
write(h)
