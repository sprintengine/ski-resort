"""Makes public/globe.json, the earth that you choose a mountain from: where the land is, the mountains all over the world, and the Alps
as they really are. tools/README.md says more:
python3 -I tools/globe.py fetch <folder>
python3 -I tools/globe.py make <folder>"""
import base64
import json
import math
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

if len(sys.argv) != 3 or sys.argv[1] not in ('fetch', 'make'):
    sys.exit(__doc__)
TASK, DATA = sys.argv[1], Path(sys.argv[2])
OUT = Path(__file__).resolve().parent.parent / 'public' / 'globe.json'
EARTH = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/'
SHAPES = 'ne_50m_land', 'ne_50m_lakes', 'ne_10m_land', 'ne_10m_lakes', 'ne_10m_admin_0_boundary_lines_land'
TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'  # heights of the whole earth, for the mountains of the world
SQUARES = 'https://copernicus-dem-90m.s3.amazonaws.com/'  # and the Copernicus model, for the Alps
ZOOM = 4
WEST, EAST, SOUTH, NORTH = 3.5, 17.5, 43, 49.2  # the part with the real Alps
COLS, ROWS = 467, 310  # a height about every 2.3 km
MOST = 6000  # metres that the biggest number stands for
# Mountains stand closer together where there is somewhere to ski: west, east, south, north
OURS = (5, 16.5, 43.8, 48), (-127, -114, 48.5, 54)


def fetch():
    jobs = [(EARTH + f'{n}.geojson', f'{n}.json') for n in SHAPES]
    jobs += [(f'{TILES}{ZOOM}/{x}/{y}.png', f'{ZOOM}_{x}_{y}.png') for x in range(2**ZOOM) for y in range(2**ZOOM)]
    for n in range(SOUTH, math.ceil(NORTH)):
        for e in range(int(WEST), math.ceil(EAST)):
            name = f'Copernicus_DSM_COG_30_N{n:02}_00_E{e:03}_00_DEM'
            jobs.append((f'{SQUARES}{name}/{name}.tif', f'{n}_{e}.tif'))
    DATA.mkdir(parents=True, exist_ok=True)

    def get(job):
        url, name = job
        if (DATA / name).exists():
            return
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                (DATA / name).write_bytes(r.read())
        except urllib.error.HTTPError as e:
            return None if name.endswith('.tif') and e.code == 404 else print(url, e)  # there is no square where there is only sea
        except OSError as e:
            print(url, e)

    with ThreadPoolExecutor(12) as pool:
        list(pool.map(get, jobs))


def rings(name):
    """The outlines in a file of Natural Earth, and the holes in them."""
    for f in json.loads((DATA / f'{name}.json').read_text())['features']:
        g = f['geometry']
        for polygon in [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']:
            yield polygon[0], polygon[1:]


def dry(land, lakes, box, cols, rows):
    """How much of each cell is land, from 0 to 1."""
    west, east, south, north = box
    many = 4
    im = Image.new('L', (cols * many, rows * many))
    draw = ImageDraw.Draw(im)
    to = lambda l: [((p[0] - west) / (east - west) * cols * many, (north - p[1]) / (north - south) * rows * many) for p in l]
    for name, wet in ((land, 0), (lakes, 1)):
        for ring, holes in rings(name):
            draw.polygon(to(ring), fill=0 if wet else 1)
            for h in holes:
                draw.polygon(to(h), fill=1 if wet else 0)
    return np.asarray(im, 'f4').reshape(rows, many, cols, many).mean((1, 3))


def pack(high, land):
    """One byte for each cell: 0 is water, and the low land has the finer steps."""
    v = np.clip(np.round(np.sqrt(np.clip(high, 0, MOST) / MOST) * 255), 1, 255).astype('u1')
    return base64.b64encode(np.where(land > 0.5, v, 0).astype('u1').tobytes()).decode()


def world():
    side = 2**ZOOM * 256
    a = np.zeros((side, side), 'f4')
    for x in range(2**ZOOM):
        for y in range(2**ZOOM):
            r, g, b = np.moveaxis(np.asarray(Image.open(DATA / f'{ZOOM}_{x}_{y}.png').convert('RGB'), 'f4'), 2, 0)
            a[y * 256 : y * 256 + 256, x * 256 : x * 256 + 256] = r * 256 + g + b / 256 - 32768
    # From the square map of the web to one with as many rows for each degree everywhere.
    cols, rows, fine = 720, 360, 4
    lat = 90 - (np.arange(rows * fine) + 0.5) / fine / 2
    y = (1 - np.arcsinh(np.tan(np.radians(np.clip(lat, -85, 85)))) / math.pi) / 2 * side
    x = (np.arange(cols * fine) + 0.5) / (cols * fine) * side
    h = a[np.clip(y.astype(int), 0, side - 1)][:, x.astype(int)]
    parts = h.reshape(rows, fine, cols, fine)
    return np.maximum(parts.mean((1, 3)), 0), parts.max((1, 3)), np.maximum(parts.min((1, 3)), 0)


def peaks(top, low, land):
    """Where a mountain stands on the globe: the highest spots of rough country, with room round each of them."""
    rows, cols = top.shape
    # How far the ground falls within a degree or so.
    deep = low.copy()
    for d in range(-2, 3):
        for e in range(-3, 4):
            deep = np.minimum(deep, np.roll(low, (d, e), (0, 1)))
    rough = top - deep
    found, at = [], []
    for k in np.argsort(-top, axis=None):
        r, c = divmod(int(k), cols)
        if top[r, c] < 700:
            break
        if rough[r, c] < 900 or land[r, c] < 0.5:
            continue
        lon, lat = (c + 0.5) / 2 - 180, 90 - (r + 0.5) / 2
        ours = any(w < lon < e and s < lat < n for w, e, s, n in OURS)
        p, l = math.radians(lat), math.radians(lon)
        v = np.array([math.cos(p) * math.cos(l), math.cos(p) * math.sin(l), math.sin(p)])
        if at and np.max(np.array(at) @ v) > math.cos(0.0115 if ours else 0.027):
            continue
        at.append(v)
        found += [round(lon * 10), round(lat * 10), round(float(top[r, c]) / 10)]
    return found


def alps():
    import rasterio
    from rasterio.enums import Resampling

    fine = 6
    lon = WEST + (np.arange(COLS * fine) + 0.5) / (COLS * fine) * (EAST - WEST)
    lat = NORTH - (np.arange(ROWS * fine) + 0.5) / (ROWS * fine) * (NORTH - SOUTH)
    out = np.zeros((ROWS * fine, COLS * fine), 'f4')
    for file in DATA.glob('*_*.tif'):
        n, e = map(int, file.stem.split('_'))
        on, over = (lat >= n) & (lat < n + 1), (lon >= e) & (lon < e + 1)
        if not on.any() or not over.any():
            continue
        with rasterio.open(file) as s:
            a = s.read(1, out_shape=(400, 400), resampling=Resampling.average)
        out[np.ix_(on, over)] = a[((n + 1 - lat[on]) * 400).astype(int).clip(0, 399)][:, ((lon[over] - e) * 400).astype(int).clip(0, 399)]
    parts = out.reshape(ROWS, fine, COLS, fine)
    mean, most = parts.mean((1, 3)), parts.max((1, 3))
    return mean + 0.5 * (most - mean)  # the summits would be lost in the mean


def borders():
    """The frontiers in the part with the real Alps, as lines of [lon, lat, lon, lat, ..] in hundredths of a degree."""
    all_ = []
    for f in json.loads((DATA / 'ne_10m_admin_0_boundary_lines_land.json').read_text())['features']:
        g = f['geometry']
        for line in [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']:
            part = []
            for x, y, *_ in line + [(999, 0)]:
                if WEST < x < EAST and SOUTH < y < NORTH:
                    if not part or math.hypot((x - part[-1][0]) * 0.69, y - part[-1][1]) > 0.06:
                        part.append((x, y))
                else:
                    if len(part) > 2:
                        all_.append([round(v * 100) for p in part for v in p])
                    part = []
    return all_


def make():
    high, top, low = world()
    land = dry('ne_50m_land', 'ne_50m_lakes', (-180, 180, -90, 90), 720, 360)
    near = dry('ne_10m_land', 'ne_10m_lakes', (WEST, EAST, SOUTH, NORTH), COLS, ROWS)
    made = dict(
        world=dict(cols=720, rows=360, heights=pack(high, land)),
        peaks=peaks(top, low, land),
        alps=dict(west=WEST, east=EAST, south=SOUTH, north=NORTH, cols=COLS, rows=ROWS, heights=pack(alps(), near)),
        borders=borders(),
    )
    OUT.write_text(json.dumps(made, separators=(',', ':')))
    print(OUT, OUT.stat().st_size, 'bytes and', len(made['peaks']) // 3, 'mountains')


fetch() if TASK == 'fetch' else make()
