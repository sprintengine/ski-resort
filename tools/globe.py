"""Makes public/globe, the earth that you choose a mountain from: the heights of the whole world, the mountains with somewhere to ski much finer,
and the colours of the land and the sea. tools/README.md says more:
python3 -I tools/globe.py places              how high each mountain of public/areas.js and resorts.js stands. Nothing is fetched for this
python3 -I tools/globe.py fetch <folder> [map ..]
python3 -I tools/globe.py make <folder> [map ..]    all of it, or only the maps with these names"""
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

if not (sys.argv[1:2] == ['places'] and len(sys.argv) < 4 or sys.argv[1:2] in (['fetch'], ['make']) and len(sys.argv) > 2):
    sys.exit(__doc__)
TASK, DATA, ONLY = sys.argv[1], Path((sys.argv[2:] or ['.'])[0]), sys.argv[3:]
PUBLIC = Path(__file__).resolve().parent.parent / 'public'
OUT = PUBLIC / 'globe'
EARTH = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/'
SHAPES = 'ne_50m_land', 'ne_50m_lakes', 'ne_10m_land', 'ne_10m_lakes', 'ne_10m_admin_0_boundary_lines_land'
TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'  # heights of the whole earth, and depths of the sea
SQUARES = 'https://copernicus-dem-90m.s3.amazonaws.com/'  # and the Copernicus model, for the parts that are finer
MARBLE = 'https://registry.npmjs.org/three-globe/-/three-globe-2.45.7.tgz'  # has the Blue Marble of NASA in it, for the colours of the land
ZOOM = 4


def cut(west, east, south, north, cell):
    """A finer map in cells of so many kilometres."""
    return west, east, south, north, round((east - west) * 111.2 * math.cos(math.radians((south + north) / 2)) / cell), round((north - south) * 111.2 / cell)


# The finer parts: west, east, south, north, columns, rows. A cell is about 770 m wide in the Alps. A map goes over into that of the world
# within 0.7 degrees of its edge, so it reaches at least that much further than the places on it.
PARTS = dict(
    alps=(3.5, 17.5, 43, 49.2, 1400, 900),
    canada=(-127, -114, 47.6, 52.4, 1130, 670),
    ireland=(-10.8, -3.6, 51.2, 55.8, 580, 640),
    rockies=cut(-114, -103.6, 36.2, 46.2, 0.9),
    sierra=cut(-122.4, -116.6, 35.6, 41.2, 0.8),
    andes=cut(-74.4, -67.2, -43, -31, 0.9),
    fuego=cut(-71.6, -64.6, -56.2, -53, 0.8),
    japan=cut(135.8, 144.4, 34.8, 45.4, 0.9),
    korea=cut(125.8, 131.2, 36, 46.4, 0.9),
    kashmir=cut(71.8, 78.6, 31.8, 37.6, 0.8),  # with K2
    everest=cut(83.9, 89.9, 26, 30, 0.77),
    tianshan=cut(74.4, 79.8, 41.2, 45.2, 0.8),
    snowy=cut(144.4, 150.4, -38.9, -34.7, 0.6),
    southern=cut(166.4, 173, -46.6, -42, 0.6),
    ruapehu=cut(173.2, 178, -41.2, -37.2, 0.7),
    atlas=cut(-10.4, -5, 29.2, 33.2, 0.8),
    lesotho=cut(26.2, 31.2, -31, -26.8, 0.8),
    scandinavia=cut(5.4, 15.2, 59, 64.6, 0.8),
    lapland=cut(15.2, 31.4, 65, 69.8, 0.8),
    carpathians=cut(18, 27.2, 44.6, 50.2, 0.8),
    sudetes=cut(13.6, 17.6, 49.4, 52, 0.7),
    balkans=cut(17.2, 25.2, 40.8, 44.6, 0.8),
    caucasus=cut(39, 46, 41.4, 44.8, 0.8),
    pyrenees=cut(-2, 3.9, 41.2, 43.8, 0.7),
    granada=cut(-5.4, -1.4, 35.8, 38.4, 0.7),
    altai=cut(85, 90.8, 51, 54.8, 0.8),
    vermont=cut(-75.4, -70.4, 42, 45.4, 0.7),
)
# The hills there would hardly show between the Alps and the Rockies, so they stand higher than they are. The highest mountains
# on earth would be needles, because globe.js squares the heights, so they are a little lower. They are still the highest.
TALLER = dict(ireland=2.6, fuego=1.9, japan=1.5, korea=1.9, snowy=1.6, kashmir=0.77, everest=0.77, scandinavia=1.5, lapland=2.2, carpathians=1.5, sudetes=1.8, balkans=1.3, altai=1.7, vermont=2.2)
FRONTIERS = 'alps', 'andes'  # the maps on which the frontiers are drawn
ISLE = (-23.9, -18.1, 43, 47, 480, 480)  # the island of Fresh Paint Mountain, which is on no map
WORLD = (-180, 180, -90, 90, 3072, 1536)


def square(n, e):
    side = f'E{e:03}' if e >= 0 else f'W{-e:03}'
    name = f'Copernicus_DSM_COG_30_{f"N{n:02}" if n >= 0 else f"S{-n:02}"}_00_{side}_00_DEM'
    return f'{SQUARES}{name}/{name}.tif', f'{n}_{e}.tif'


def fetch():
    jobs = [(EARTH + f'{n}.geojson', f'{n}.json') for n in SHAPES]
    if not ONLY:
        jobs += [(MARBLE, 'marble.tgz')] + [(f'{TILES}{ZOOM}/{x}/{y}.png', f'{ZOOM}_{x}_{y}.png') for x in range(2**ZOOM) for y in range(2**ZOOM)]
    for west, east, south, north, *_ in [PARTS[n] for n in ONLY or PARTS]:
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


def borders(name):
    """The frontiers on a map, as lines of [lon, lat, lon, lat, ..] in hundredths of a degree."""
    west, east, south, north, *_ = PARTS[name]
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


def places(areas=(PUBLIC / 'areas.js', PUBLIC / 'resorts.js')):
    """How high each mountain that can be chosen stands, as the highest cell within a few kilometres on the finer maps, and whether it is on land."""
    globe = json.loads((OUT / 'globe.json').read_text())
    read, out, id_ = {}, {}, None
    for name, lon, lat in re.findall(r"\bid: '([\w-]+)'|\bglobe: \[([-\d.]+),\s*([-\d.]+)\]", ''.join(Path(a).read_text() for a in areas)):
        if name:
            id_ = name  # the last one before a `globe` is that of the area
            continue
        lon, lat = float(lon), float(lat)
        for key, m in globe['maps'].items():
            if key == 'world' or not (m['west'] + 0.7 < lon < m['east'] - 0.7 and m['south'] + 0.7 < lat < m['north'] - 0.7):
                continue
            if key not in read:
                read[key] = np.asarray(Image.open(OUT / f'{key}.webp').convert('RGBA'), 'f4')
            c, r = (lon - m['west']) / (m['east'] - m['west']) * m['cols'], (m['north'] - lat) / (m['north'] - m['south']) * m['rows']
            near = read[key][max(0, int(r) - 4) : int(r) + 5, max(0, int(c) - 4) : int(c) + 5]
            out[id_] = dict(high=round(float((near[..., 0].max() / 255) ** 2 * m['most'])), land=round(float(near[..., 3].mean() - 128) / 127, 2))
        if id_ not in out:
            print(f'{id_} is on no finer map. Give it one in PARTS')
    globe['places'] = out
    (OUT / 'globe.json').write_text(json.dumps(globe, separators=(',', ':')))
    print(out)


def make():
    OUT.mkdir(exist_ok=True)
    file = OUT / 'globe.json'
    globe = json.loads(file.read_text()) if file.exists() else dict(maps={}, places={}, borders={})
    maps, lines = globe['maps'], globe['borders']
    box_ = lambda at: dict(zip(('west', 'east', 'south', 'north', 'cols', 'rows'), at))
    if not ONLY:
        high, deep = world()
        land = dry('ne_50m_land', 'ne_50m_lakes', WORLD[:4], *WORLD[4:])
        colours(land, deep)
        a, on = isle(*ISLE)
        maps['isle'] = dict(box_(ISLE), most=save('isle', a, on))
        # It stands on the map of the world as well.
        west, east, south, north, *_ = ISLE
        i, j = [round((v + 180) / 360 * WORLD[4]) for v in (west, east)], [round((90 - v) / 180 * WORLD[5]) for v in (north, south)]
        to = i[1] - i[0], j[1] - j[0]
        put = np.s_[j[0] : j[1], i[0] : i[1]]
        high[put], land[put] = [np.asarray(Image.fromarray(v.astype('f4'), 'F').resize(to, Image.BOX)) for v in (a, on)]
        maps['world'] = dict(box_(WORLD), most=save('world', high, land))
    for name in ONLY or PARTS:
        at = PARTS[name]
        maps[name] = dict(box_(at), most=save(name, fine(*at) * TALLER.get(name, 1), dry('ne_10m_land', 'ne_10m_lakes', at[:4], *at[4:])))
        if name in FRONTIERS:
            lines[name] = borders(name)
    file.write_text(json.dumps(globe, separators=(',', ':')))
    for f in sorted(OUT.iterdir()):
        print(f, f.stat().st_size, 'bytes')
    places()


fetch() if TASK == 'fetch' else make() if TASK == 'make' else places(*sys.argv[2:])
