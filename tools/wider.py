"""Makes the land round the map of an area wider, so that a famous mountain beyond its edge stands there as well, such as the Grand Teton north of Jackson Hole:
python3 -I tools/wider.py <area> <folder> [<metres above the sea where the woods end>]
First write in `rim` of tools/areas/<area>.py how far the land should go: to the west, north, east and south of the map. It changes that part of far.bin
only, and what was there before stays as it is. The heights are those of the Copernicus model and the woods those of ESA WorldCover, as in area.py and
woods.py, and both are read from their public buckets. The few pieces that it needs are kept in the folder."""
import json
import math
import runpy
import struct
import sys
import zlib
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # python -I looks nowhere else
from tiles import window

if len(sys.argv) not in (3, 4):
    sys.exit(__doc__)
NAME, DATA, LINE = sys.argv[1], Path(sys.argv[2]), float(sys.argv[3]) if len(sys.argv) > 3 else math.inf  # birches do not hide the snow, so on Mount Yotei the woods end at 700 m
A = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))
MIDDLE = A['middle']
BASE = json.loads((HERE.parent / 'public' / NAME / 'area.json').read_text())['base']
CRS = 'EPSG:2056' if A['grid'] == 'swiss' else A['canopy']
MODEL = 'https://copernicus-dem-30m.s3.amazonaws.com/{0}/{0}.tif'
COVER = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{}_Map.tif'
SNOW, FOREST, ROCK, WATER, GLACIER, CELL = 0, 2, 3, 4, 9, 64


def places(x, z, wide, high):
    from rasterio.warp import transform_bounds

    west, south, east, north = transform_bounds(CRS, 'EPSG:4326', MIDDLE[0] + x, MIDDLE[1] - z - high, MIDDLE[0] + x + wide, MIDDLE[1] - z, densify_pts=21)
    return [(float(a), float(b)) for a in np.linspace(south, north, 9) for b in np.linspace(west, east, 9)]


def mosaic(name, url, squares, box, cell, **o):
    file = DATA / f'{NAME}-{name}.npy'
    if not file.exists():
        DATA.mkdir(parents=True, exist_ok=True)
        x, z, wide, high = box
        np.save(file, np.max([window(url.format(s), CRS, MIDDLE[0] + x, MIDDLE[1] - z, wide, high, cell, **o) for s in sorted(squares)], 0))
    return np.load(file)


def unplaned(b, at, w, h):
    v = np.frombuffer(b, 'u1', w * h, at).astype('i8') | np.frombuffer(b, 'u1', w * h, at + w * h).astype('i8') << 8
    return ((v >> 1) ^ -(v & 1)).reshape(h, w).cumsum(0).cumsum(1)


def planes(q):
    p = np.pad(q, ((1, 0), (1, 0)))
    d = p[1:, 1:] - p[:-1, 1:] - p[1:, :-1] + p[:-1, :-1]
    v = ((d << 1) ^ (d >> 63)).astype('u8')
    assert v.max() < 65536
    return (v & 255).astype('u1').tobytes() + (v >> 8).astype('u1').tobytes()


far = HERE.parent / 'public' / NAME / 'far.bin'
b = zlib.decompress(far.read_bytes())
near = struct.unpack_from('<HHfff', b, 8)  # the map itself, which has a height every 16 m
begins = 64 + 3 * near[0] * near[1]
w0, h0, x0, z0, cell, low, step = struct.unpack_from('<HHfffff', b, 32)
assert cell == CELL
rim = A['rim']
x, z = int(near[2]) - rim[0], int(near[3]) - rim[1]
w, h = (rim[0] + near[0] * 16 + rim[2]) // CELL, (rim[1] + near[1] * 16 + rim[3]) // CELL
i, j = int(z0 - z) // CELL, int(x0 - x) // CELL
if (w, h) == (w0, h0):
    sys.exit('It is as wide as that already')
assert i >= 0 and j >= 0 and i + h0 <= h and j + w0 <= w and (z0 - z) % CELL == (x0 - x) % CELL == 0, 'it can only grow, by whole cells'
# The heights stand at the corners of the cells, and `window` reads the middle of each.
box = x - CELL // 2, z - CELL // 2, w * CELL, h * CELL
all_ = places(*box)
degree = lambda lat, lon: f'Copernicus_DSM_COG_10_{"NS"[lat < 0]}{abs(math.floor(lat)):02}_00_{"EW"[lon < 0]}{abs(math.floor(lon)):03}_00_DEM'
three = lambda lat, lon: f'{"NS"[lat < 0]}{abs(math.floor(lat / 3) * 3):02}{"EW"[lon < 0]}{abs(math.floor(lon / 3) * 3):03}'
H = mosaic('land', MODEL, {degree(*p) for p in all_}, box, CELL).astype('f8')
kind = mosaic('cover', COVER, {three(*p) for p in all_}, box, 16, classes=True)
wood = (kind == 10).reshape(h, 4, w, 4).mean((1, 3)) > 0.5
wet = (kind == 80).reshape(h, 4, w, 4).mean((1, 3)) > 0.5
H = H - BASE
steep, up = np.degrees(np.arctan(np.hypot(*np.gradient(H, CELL)))), H + BASE
cover = np.where(steep > 42, ROCK, np.where(wood & (up < LINE), FOREST, np.where(wet & (steep < 6), WATER, np.where((up > A.get('ice', 2900)) & (steep < 28), GLACIER, SNOW)))).astype('u1')
old = unplaned(b, begins, w0, h0) * step + low
gap = old - H[i : i + h0, j : j + w0]
edge = np.concatenate([gap[0], gap[-1], gap[:, 0], gap[:, -1]])
print(f'{NAME}: from {w0} x {h0} to {w} x {h}, and at the old edge the heights differ by {np.median(edge):.1f} m in the middle and by {np.percentile(abs(edge), 95):.1f} m at the 95th percentile')
# What differs at the old edge is spread over the first kilometre beyond it.
ii, jj = np.mgrid[:h, :w]
ci, cj = np.clip(ii - i, 0, h0 - 1), np.clip(jj - j, 0, w0 - 1)
away = np.hypot(ii - i - ci, jj - j - cj) * CELL
t = np.clip(away / 900, 0, 1)
H += gaussian_filter(gap, 1)[ci, cj] * (1 - t * t * (3 - 2 * t))
H[i : i + h0, j : j + w0] = old
cover[i : i + h0, j : j + w0] = np.frombuffer(b, 'u1', w0 * h0, begins + 2 * w0 * h0).reshape(h0, w0)
# The same where the land was there already, but not close to the map, whose own woods go on as they are.
xx, zz = x + jj * CELL, z + ii * CELL
beyond = np.hypot(xx - np.clip(xx, near[2], near[2] + near[0] * 16), zz - np.clip(zz, near[3], near[3] + near[1] * 16)) > 3000
cover[beyond & (up > LINE) & (cover == FOREST)] = SNOW
low = math.floor(H.min())
head = bytearray(b[:64])
struct.pack_into('<HHfffff', head, 32, w, h, x, z, CELL, low, step)
q = np.round((H - low) / step).astype('i8')
far.write_bytes(zlib.compress(bytes(head) + b[64:begins] + planes(q) + cover.tobytes(), 9))
print('far.bin', far.stat().st_size)
