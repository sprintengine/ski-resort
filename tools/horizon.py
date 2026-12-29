"""Works out the mountains on the horizon of an area, as they stand round its highest summit, beyond the land that far.bin has:
python3 -I tools/horizon.py <area> <folder> <squares>
It writes horizon.bin to public/<area>, for an area that is `seen` in public/areas.js. <squares> is the folder of tools/globe.py, or an
empty one. The squares of the Copernicus model that it needs and that are not there yet are fetched into it."""
import json
import math
import runpy
import struct
import sys
import urllib.error
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

if len(sys.argv) != 4:
    sys.exit(__doc__)
NAME, SQUARES = sys.argv[1], Path(sys.argv[3])
HERE = Path(__file__).resolve().parent
A = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))
Image.MAX_IMAGE_PIXELS = None
(LAT, LON), high = next(iter(A['summits'].items()))
EYE = (high[0] if isinstance(high, tuple) else high) + 3
R, FAR = 6371000, 260000  # metres: the radius of the earth, and how far there is anything to see
W, ROWS, LOW, TOP = 4096, 512, -0.27, 0.05  # the picture goes all the way round, and from so far below the eye to so far above it, as the sine of the angle


def square(n, e):
    f = SQUARES / f'{n}_{e}.tif'
    if not f.exists():
        name = f'Copernicus_DSM_COG_30_N{n:02}_00_E{e:03}_00_DEM'
        try:
            with urllib.request.urlopen(f'https://copernicus-dem-90m.s3.amazonaws.com/{name}/{name}.tif', timeout=120) as r:
                f.write_bytes(r.read())
        except urllib.error.HTTPError as error:
            print(name, error)
            return np.zeros((1200, 1200), 'f4')
    a = np.asarray(Image.open(f), 'f4')
    return a if a.shape == (1200, 1200) else np.asarray(Image.fromarray(a).resize((1200, 1200)), 'f4')


reach = FAR / 111200
west, east = math.floor(LON - reach / math.cos(math.radians(LAT))), math.floor(LON + reach / math.cos(math.radians(LAT)))
south, north = math.floor(LAT - reach), math.floor(LAT + reach)
with ThreadPoolExecutor(8) as pool:
    all_ = list(pool.map(lambda j: square(*j), [(n, e) for n in range(north, south - 1, -1) for e in range(west, east + 1)]))
wide = east - west + 1
land = np.vstack([np.hstack(all_[i : i + wide]) for i in range(0, len(all_), wide)])
print(NAME, land.shape, land.max())
land = gaussian_filter(land, 0.6)

# The columns go round like the sky of the game: the first and the last look north, and the middle one south. The grid of the map is turned a little.
turn = (np.arange(W) / W - 0.5) * 2 * math.pi
middle = 6 * math.floor((LON + 180) / 6) - 177
true = np.pi - turn + math.radians((LON - middle) * math.sin(math.radians(LAT)))  # from the north to the east
out = np.zeros((ROWS, W, 4), 'u1')
half = [v * 256 for v in (A['columns'], A['rows'])]


def at(d):
    """How high the land stands at so many metres in each direction."""
    lat = LAT + np.degrees(d * np.cos(true) / R)
    lon = LON + np.degrees(d * np.sin(true) / (R * np.cos(np.radians((lat + LAT) / 2))))
    return map_coordinates(land, [(north + 1 - lat) * 1200 - 0.5, (lon - west) * 1200 - 0.5], order=1, mode='nearest')


def border(x, z):
    """How far it is from a place to the end of far.bin in each direction, less a little, so that nothing is missing in between."""
    dx, dz = np.sin(turn), np.cos(turn)
    rim = A['rim']
    u = np.where(dx > 0, (half[0] + rim[2] - x), (half[0] + rim[0] + x)) / np.maximum(np.abs(dx), 1e-6)
    v = np.where(dz > 0, (half[1] + rim[3] - z), (half[1] + rim[1] + z)) / np.maximum(np.abs(dz), 1e-6)
    return np.minimum(u, v) - 1500


place = next(p for p in json.loads((HERE.parent / 'public' / NAME / 'area.json').read_text())['places'] if abs(p['y'] + A['base'] - EYE) < 25 and p['kind'] == 'peak')
begin = border(place['x'], place['z'])
seen, d = np.zeros(W, int), 6000.0
before = at(d)
while d < FAR:
    step = max(90, d * 0.0022)
    d += step
    h = at(d)
    # The earth bends away, and the air bends the light after it a little.
    e = (h - EYE - d * d / (2 * R) * 0.87) / d
    row = np.where(d > begin, np.clip(np.ceil((e / np.hypot(1, e) - LOW) / (TOP - LOW) * ROWS), 0, ROWS), 0).astype(int)
    new = np.flatnonzero(row > seen)
    if len(new):
        out_, side = (before - h) / step, (h - np.roll(h, -1)) / (2 * np.pi * d / W)
        # Each column is much wider than what the land does within it, so the slope across it is that of the whole ridge.
        l = 1 / np.sqrt(out_**2 + side**2 + 1)
        nx, nz = (out_ * np.sin(turn) + side * np.cos(turn)) * l, (out_ * np.cos(turn) - side * np.sin(turn)) * l
        for c in new:
            out[seen[c] : row[c], c] = 128 + 127 * nx[c], 128 + 127 * nz[c], 1 + 254 * min(1, d / 160000), 255 if h[c] > A['bare']['snow'] else 200
        seen[new] = row[new]
    before = h
print('the highest rows', seen.min(), seen.max())
Image.fromarray(out[::-1]).convert('RGB').save(Path(sys.argv[2]) / 'horizon.png')
high = int(seen.max()) + 1
out = out[:high]
# Eight ways to slope are enough on each side, and the distance in 32 steps. Each spot is told as what is different from the one before it.
kept = np.stack([out[..., 0] >> 5 | (out[..., 1] >> 5) << 3, (out[..., 2] >> 3) | np.where(out[..., 3] == 255, 128, np.where(out[..., 3] > 0, 64, 0)).astype('u1')])
apart = kept.copy()
apart[:, :, 1:] ^= kept[:, :, :-1]
data = zlib.compress(struct.pack('<IHHff', 0x5A524F48, W, high, LOW, LOW + (TOP - LOW) * high / ROWS) + apart.tobytes(), 9)
(HERE.parent / 'public' / NAME / 'horizon.bin').write_bytes(data)
print('horizon.bin', len(data), high, 'rows')
