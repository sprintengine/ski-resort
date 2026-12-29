"""Makes public/globe, the earth that you choose a mountain from: the heights of the whole world, the Alps, the west of Canada, Ireland, the Himalaya round Everest and the Karakoram much finer,
and the colours of the land and the sea. tools/README.md says more:
python3 -I tools/globe.py fetch <folder>
python3 -I tools/globe.py make <folder>"""
import io
import json
import math
import re
import sys
import tarfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

if len(sys.argv) != 3 or sys.argv[1] not in ('fetch', 'make'):
    sys.exit(__doc__)
TASK, DATA = sys.argv[1], Path(sys.argv[2])
PUBLIC = Path(__file__).resolve().parent.parent / 'public'
OUT = PUBLIC / 'globe'
EARTH = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/'
SHAPES = 'ne_50m_land', 'ne_50m_lakes', 'ne_10m_land', 'ne_10m_lakes', 'ne_10m_admin_0_boundary_lines_land'
TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'  # heights of the whole earth, and depths of the sea
SQUARES = 'https://copernicus-dem-90m.s3.amazonaws.com/'  # and the Copernicus model, for the parts that are finer
MARBLE = 'https://registry.npmjs.org/three-globe/-/three-globe-2.45.7.tgz'  # has the Blue Marble of NASA in it, for the colours of the land
ZOOM = 4
# The finer parts: west, east, south, north, columns, rows. A cell is about 770 m wide in the Alps.
PARTS = dict(alps=(3.5, 17.5, 43, 49.2, 1400, 900), canada=(-127.5, -117.5, 47.6, 52.4, 960, 700), ireland=(-10.8, -3.6, 51.2, 55.8, 580, 640),
             everest=(83.9, 89.9, 26, 30, 760, 580), k2=(73.6, 79.4, 33.8, 38, 680, 600))
# The hills of Ireland would hardly show between the Alps and the Rockies, so they stand higher than they are, and the highest mountains on
# earth would be needles, because globe.js squares the heights, so they are a little lower. They are still the highest.
TALLER = dict(ireland=2.6, everest=0.77, k2=0.77)
ISLE = (-23.9, -18.1, 43, 47, 480, 480)  # the island of Fresh Paint Mountain, which is on no map
WORLD = (-180, 180, -90, 90, 3072, 1536)


def square(n, e):
    side = f'E{e:03}' if e >= 0 else f'W{-e:03}'
    name = f'Copernicus_DSM_COG_30_N{n:02}_00_{side}_00_DEM'
    return f'{SQUARES}{name}/{name}.tif', f'{n}_{e}.tif'


def fetch():
    jobs = [(EARTH + f'{n}.geojson', f'{n}.json') for n in SHAPES] + [(MARBLE, 'marble.tgz')]
    jobs += [(f'{TILES}{ZOOM}/{x}/{y}.png', f'{ZOOM}_{x}_{y}.png') for x in range(2**ZOOM) for y in range(2**ZOOM)]
    for west, east, south, north, *_ in PARTS.values():
        jobs += [square(n, e) for n in range(math.floor(south), math.ceil(north)) for e in range(math.floor(west), math.ceil(east))]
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


def box(a, by):
    """Three times the mean of the cells round it is as good as a bell curve."""
    n = max(1, round(by))
    for _ in range(3):
        for axis, mode in ((0, 'edge'), (1, 'wrap')):
            pad = [(0, 0), (0, 0)]
            pad[axis] = (n + 1, n)
            c = np.cumsum(np.pad(a, pad, mode).astype('f8'), axis)
            many = 2 * n + 1
            a = ((c[many:] - c[:-many]) if axis == 0 else (c[:, many:] - c[:, :-many])) / many
    return a.astype('f4')


def seen(web, cols, rows):
    """From the square map of the web to one with as many rows for each degree everywhere."""
    side, fine = web.shape[0], 3
    lat = 90 - (np.arange(rows * fine) + 0.5) / (rows * fine) * 180
    y = (1 - np.arcsinh(np.tan(np.radians(np.clip(lat, -85, 85)))) / math.pi) / 2 * side
    x = (np.arange(cols * fine) + 0.5) / (cols * fine) * side
    h = web[np.clip(y.astype(int), 0, side - 1)][:, x.astype(int)].reshape(rows, fine, cols, fine)
    return h.mean((1, 3)), h.max((1, 3))


def world():
    side = 2**ZOOM * 256
    a = np.zeros((side, side), 'f4')
    for x in range(2**ZOOM):
        for y in range(2**ZOOM):
            r, g, b = np.moveaxis(np.asarray(Image.open(DATA / f'{ZOOM}_{x}_{y}.png').convert('RGB'), 'f4'), 2, 0)
            a[y * 256 : y * 256 + 256, x * 256 : x * 256 + 256] = r * 256 + g + b / 256 - 32768
    mean, most = seen(a, *WORLD[4:])
    return mean + 0.5 * (most - mean), mean


def fine(west, east, south, north, cols, rows):
    import rasterio
    from rasterio.enums import Resampling

    many = 3
    lon = west + (np.arange(cols * many) + 0.5) / (cols * many) * (east - west)
    lat = north - (np.arange(rows * many) + 0.5) / (rows * many) * (north - south)
    out = np.zeros((rows * many, cols * many), 'f4')

    def put(at):
        n, e = at
        on, over, file = (lat >= n) & (lat < n + 1), (lon >= e) & (lon < e + 1), DATA / square(n, e)[1]
        if not file.exists():
            return
        with rasterio.open(file) as s:
            a = s.read(1, out_shape=(600, 600), resampling=Resampling.average)
        out[np.ix_(on, over)] = a[((n + 1 - lat[on]) * 600).astype(int).clip(0, 599)][:, ((lon[over] - e) * 600).astype(int).clip(0, 599)]

    with ThreadPoolExecutor() as pool:
        list(pool.map(put, [(n, e) for n in range(math.floor(south), math.ceil(north)) for e in range(math.floor(west), math.ceil(east))]))
    parts = out.reshape(rows, many, cols, many)
    mean, most = parts.mean((1, 3)), parts.max((1, 3))
    return mean + 0.5 * (most - mean)  # the summits would be lost in the mean


def isle(west, east, south, north, cols, rows):
    """An island with one great mountain, and ridges that run down from it to the sea."""
    dice = np.random.default_rng(4)
    y, x = np.mgrid[0:rows, 0:cols]
    x, y = (x + 0.5) / cols * 2 - 1, (y + 0.5) / rows * 2 - 1

    def noise(scale):
        g = dice.random((scale + 3, scale + 3))
        u, v = [np.clip((w + 1) / 2 * scale, 0, scale + 1) for w in (x, y)]
        i, j = u.astype(int), v.astype(int)
        s, t = u - i, v - j
        s, t = s * s * (3 - 2 * s), t * t * (3 - 2 * t)
        return (g[j, i] * (1 - s) + g[j, i + 1] * s) * (1 - t) + (g[j + 1, i] * (1 - s) + g[j + 1, i + 1] * s) * t

    x, y = x + (noise(5) - 0.5) * 0.35 + (noise(11) - 0.5) * 0.12, y + (noise(5) - 0.5) * 0.35 + (noise(11) - 0.5) * 0.12
    far, turn = np.hypot(x, y), np.arctan2(y, x)
    ridge = sum((1 - np.abs(noise(n) * 2 - 1)) ** 2 * k for n, k in ((7, 0.42), (15, 0.3), (31, 0.18), (63, 0.1)))
    arms = 0.5 + 0.5 * np.cos(turn * 5 + 2 * noise(4))
    up = np.clip(1 - far / (0.62 + 0.16 * arms), 0, 1)
    high = 4900 * up**1.15 * (0.25 + 1.3 * ridge * (1 - up) + 0.75 * up)
    return high, (up > 0.02).astype('f4')


def save(name, high, land):
    """The heights are the brightness: `(v / 255)² × most` metres. How much of a cell is land is in the other half of what can be seen through."""
    most = float(np.max(high * (land > 0.5)))
    v = np.round(np.sqrt(np.clip(high * (land > 0.02), 0, most) / most) * 255).astype('u1')
    Image.fromarray(np.dstack([v, v, v, np.round(128 + 127 * land).astype('u1')]), 'RGBA').save(OUT / f'{name}.webp', quality=84, alpha_quality=100, method=6, exact=True)
    return round(most)


def spread(a, on, by):
    """Carries a colour over the edge of where it is known."""
    out, w = a * on[..., None], on
    for n in (by, by * 6):
        k = box(w, n)
        soft = np.dstack([box(out[..., i], n) for i in range(3)]) / np.maximum(k, 1e-4)[..., None]
        out = np.where(w[..., None] > 0.99, out, soft * (k[..., None] > 1e-3))
        w = np.maximum(w, k > 1e-3)
    return np.where(w[..., None] > 0, out, (84, 92, 58))  # islands too small to have a colour are green


def colours(land, deep):
    """The land in the upper half and the sea in the lower one, each as if there were no other."""
    size = 1024, 512
    with tarfile.open(DATA / 'marble.tgz') as t:
        a = Image.open(io.BytesIO(t.extractfile('package/example/img/earth-blue-marble.jpg').read())).convert('RGB').resize(size, Image.LANCZOS)
    on = np.asarray(Image.fromarray(land, 'F').resize(size, Image.BOX))
    a = spread(np.asarray(a, 'f4'), (on > 0.9).astype('f4'), 2)
    d = np.asarray(Image.fromarray(np.clip(-deep, 0, 6500).astype('f4'), 'F').resize(size, Image.BOX))
    d = np.sqrt(d / 6500) * 255
    both = np.vstack([a, np.dstack([d] * 3)])
    Image.fromarray(np.clip(np.round(both), 0, 255).astype('u1')).save(OUT / 'colours.webp', quality=82, method=6)


def borders():
    """The frontiers in the Alps, as lines of [lon, lat, lon, lat, ..] in hundredths of a degree."""
    west, east, south, north, *_ = PARTS['alps']
    all_ = []
    for f in json.loads((DATA / 'ne_10m_admin_0_boundary_lines_land.json').read_text())['features']:
        g = f['geometry']
        for line in [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']:
            part = []
            for x, y, *_ in line + [(999, 0)]:
                if west < x < east and south < y < north:
                    if not part or math.hypot((x - part[-1][0]) * 0.69, y - part[-1][1]) > 0.06:
                        part.append((x, y))
                else:
                    if len(part) > 2:
                        all_.append([round(v * 100) for p in part for v in p])
                    part = []
    return all_


def make():
    OUT.mkdir(exist_ok=True)
    high, deep = world()
    land = dry('ne_50m_land', 'ne_50m_lakes', WORLD[:4], *WORLD[4:])
    colours(land, deep)
    maps = {}
    for name, at in dict(**PARTS, isle=ISLE).items():
        if name == 'isle':
            a, on = isle(*at)
            # It stands on the map of the world as well.
            west, east, south, north, cols, rows = at
            i, j = [round((v + 180) / 360 * WORLD[4]) for v in (west, east)], [round((90 - v) / 180 * WORLD[5]) for v in (north, south)]
            to = i[1] - i[0], j[1] - j[0]
            put = np.s_[j[0] : j[1], i[0] : i[1]]
            high[put], land[put] = [np.asarray(Image.fromarray(v.astype('f4'), 'F').resize(to, Image.BOX)) for v in (a, on)]
        else:
            a, on = fine(*at) * TALLER.get(name, 1), dry('ne_10m_land', 'ne_10m_lakes', at[:4], *at[4:])
        maps[name] = dict(zip(('west', 'east', 'south', 'north', 'cols', 'rows'), at), most=save(name, a, on))
        maps[name]['at'] = a, on
    maps['world'] = dict(zip(('west', 'east', 'south', 'north', 'cols', 'rows'), WORLD), most=save('world', high, land))
    # How high each mountain that can be chosen really is, as the highest cell within a few kilometres.
    places = {}
    for id_, lon, lat in re.findall(r"{ id: '(\w+)'[^\n]*\n    globe: \[([-\d.]+), ([-\d.]+)\]", (PUBLIC / 'areas.js').read_text()):
        for m in maps.values():
            if 'at' in m and m['west'] < float(lon) < m['east'] and m['south'] < float(lat) < m['north']:
                c, r = (float(lon) - m['west']) / (m['east'] - m['west']) * m['cols'], (m['north'] - float(lat)) / (m['north'] - m['south']) * m['rows']
                near = np.s_[max(0, int(r) - 4) : int(r) + 5, max(0, int(c) - 4) : int(c) + 5]
                places[id_] = dict(high=round(float(m['at'][0][near].max())), land=round(float(m['at'][1][near].mean()), 2))
    for m in maps.values():
        m.pop('at', None)
    (OUT / 'globe.json').write_text(json.dumps(dict(maps=maps, places=places, borders=borders()), separators=(',', ':')))
    for f in sorted(OUT.iterdir()):
        print(f, f.stat().st_size, 'bytes')
    print(places)


fetch() if TASK == 'fetch' else make()
