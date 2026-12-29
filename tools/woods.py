"""Fills the woods of a finished map: more trees where a wood is closed, trees where the map of the canopy has a hole, and woods in the far map
wherever trees stand. Every tree that is there stays where it is. tools/README.md says more:
python3 -I tools/woods.py fetch <area> <folder>
python3 -I tools/woods.py make <area> <folder>"""
import json
import math
import re
import runpy
import struct
import subprocess
import sys
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, uniform_filter
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # python -I looks nowhere else
from tiles import Chunk, window

if len(sys.argv) != 4 or sys.argv[1] not in ('fetch', 'make'):
    sys.exit(__doc__)
TASK, NAME, DATA = sys.argv[1], sys.argv[2], Path(sys.argv[3])
OUT = HERE.parent / 'public' / NAME
AREA = json.loads((OUT / 'area.json').read_text())
SIZE, CELL, BASE = AREA['chunk'], AREA['cell'], AREA['base']
WEST, NORTH, FIRST, COLUMNS, ROWS, DEEP = (AREA[k] for k in ('west', 'north', 'first', 'columns', 'rows', 'deep'))
LEFT, WIDE, HIGH = WEST + FIRST * SIZE, (COLUMNS - FIRST) * SIZE, ROWS * SIZE
SETTINGS = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))
MIDDLE = SETTINGS['middle']
CRS = 'EPSG:2056' if SETTINGS['grid'] == 'swiss' else SETTINGS['canopy']
TREE_LINE = SETTINGS.get('tree_line', 2100)
SNOW, PISTE, FOREST, ROCK, WATER, BUILDING, ROAD, RAIL, SCREE, GLACIER = range(10)

CANOPY = 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/{}.tif'
COVER = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{}_Map.tif'
SENTINEL = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
PIXEL, RIM = 8, 64  # metres between two pixels of the pictures, and of the land round the map
FULL = 8  # how many trees to have at most in each 24 m square of a closed wood
SMALL = 14  # and where they are lower than 12 m, and hide less
APART = 4  # metres between a new tree and any other


# ---------- fetching ----------
def rim_box():
    b = zlib.decompress((OUT / 'far.bin').read_bytes())
    w, h = struct.unpack_from('<HH', b, 32)
    x, z, cell = struct.unpack_from('<fff', b, 36)
    assert cell == RIM
    return int(x), int(z), w * RIM, h * RIM


def places(x, z, wide, high):
    """Latitudes and longitudes all over a part of the map."""
    from rasterio.warp import transform_bounds

    e, n = MIDDLE[0] + x, MIDDLE[1] - z
    west, south, east, north = transform_bounds(CRS, 'EPSG:4326', e, n - high, e + wide, n, densify_pts=21)
    return [(a, b) for a in np.linspace(south, north, 9) for b in np.linspace(west, east, 9)]


def quad(lat, lon, zoom=10):
    x, y = (lon + 180) / 360, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2
    x, y = int(x * 2**zoom), int(y * 2**zoom)
    return ''.join(str((x >> i & 1) + 2 * (y >> i & 1)) for i in reversed(range(zoom)))


def square(lat, lon):
    """The name of a square of three degrees, as ESA writes it."""
    a, b = int(lat // 3 * 3), int(lon // 3 * 3)
    return f'{"NS"[a < 0]}{abs(a):02}{"EW"[b < 0]}{abs(b):03}'


def sentinel(lat, lon):
    """The folder of the pictures of a place: its zone, its band and its square of 100 km."""
    from rasterio.warp import transform

    zone = int((lon + 180) // 6) + 1
    (e,), (n,) = transform('EPSG:4326', f'EPSG:{32600 + zone if lat >= 0 else 32700 + zone}', [lon], [lat])
    column = ('ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ')[(zone - 1) % 3][int(e // 100000) - 1]
    row = 'ABCDEFGHJKLMNPQRSTUV'[(int(n // 100000) + 5 * (zone % 2 == 0)) % 20]
    return f'{zone}/{"CDEFGHJKLMNPQRSTUVWX"[int((lat + 80) // 8)]}/{column}{row}'


def listing(query):
    with urllib.request.urlopen(f'{SENTINEL}?list-type=2&{query}', timeout=60) as r:
        return r.read().decode()


def clearest(tile, south):
    """The picture of a tile at the end of winter that has the fewest clouds and holes. Then snow covers whatever has no needles."""
    found = []
    for year in (2025, 2024, 2023):
        for month in (8, 9) if south else (3, 4):
            found += re.findall(r'<CommonPrefixes><Prefix>([^<]+)', listing(f'delimiter=/&prefix=sentinel-s2-l2a-cogs/{tile}/{year}/{month}/'))

    def faults(folder):
        names = [k for k in re.findall(r'<Key>([^<]+)', listing(f'prefix={folder}')) if k.endswith('L2A.json')]
        if not names:
            return 999, folder
        with urllib.request.urlopen(SENTINEL + names[0], timeout=60) as r:
            p = json.load(r)['properties']
        return p.get('eo:cloud_cover', 100) + p.get('s2:nodata_pixel_percentage', 100), folder

    with ThreadPoolExecutor(8) as pool:
        return min(pool.map(faults, found), default=(999, None))


def fetch():
    DATA.mkdir(parents=True, exist_ok=True)
    part = lambda url, cell, box=(LEFT, NORTH, WIDE, HIGH), **o: window(url, CRS, MIDDLE[0] + box[0], MIDDLE[1] - box[1], *box[2:], cell, **o)
    here, round_ = places(LEFT, NORTH, WIDE, HIGH), places(*rim_box())
    if not (DATA / 'canopy-1m.npy').exists():
        tall = np.zeros((HIGH, WIDE), 'u1')
        for name in sorted({quad(*p) for p in here}):
            np.maximum(tall, part(CANOPY.format(name), 1).astype('u1'), out=tall)
        np.save(DATA / 'canopy-1m.npy', tall)
    if not (DATA / 'cover.npy').exists():
        np.save(DATA / 'cover.npy', np.max([part(COVER.format(n), PIXEL, classes=True) for n in sorted({square(*p) for p in here})], 0).astype('u1'))
        # A picture that is read at 16 m has 16 classes for each cell of the rim.
        fine = np.max([part(COVER.format(n), 16, rim_box(), classes=True) for n in sorted({square(*p) for p in round_})], 0) == 10
        np.save(DATA / 'rim-wood.npy', fine.reshape(fine.shape[0] // 4, 4, -1, 4).mean((1, 3)).astype('f4'))
    if not (DATA / 'winter.npy').exists():
        best = np.full((HIGH // PIXEL, WIDE // PIXEL), np.nan, 'f4')
        for tile in sorted({sentinel(*p) for p in here}):
            faults, folder = clearest(tile, here[0][0] < 0)
            print(tile, folder, f'{faults:.1f}% clouds and holes')
            if faults > 40:
                continue
            red, infra = (part(f'{SENTINEL}{folder}{b}.tif', PIXEL) for b in ('B04', 'B08'))
            green = np.where(red > 0, (infra - red) / np.maximum(infra + red, 1), np.nan)
            best = np.where(np.isnan(best), green, best)
        np.save(DATA / 'winter.npy', best)
    print('everything is in', DATA)


# ---------- where no tree may stand ----------
def corridor(out, a, b, metres):
    """Marks the cells within so many metres of a short straight line."""
    o = np.array([LEFT, NORTH])
    lo, hi = np.maximum(((np.minimum(a, b) - o - metres) / CELL).astype(int), 0), ((np.maximum(a, b) - o + metres) / CELL).astype(int) + 2
    zz, xx = np.mgrid[lo[1] : min(hi[1], out.shape[0]), lo[0] : min(hi[0], out.shape[1])] * CELL
    d = b - a
    t = np.clip(((xx + LEFT - a[0]) * d[0] + (zz + NORTH - a[1]) * d[1]) / max(d @ d, 1e-9), 0, 1)
    out[lo[1] : hi[1], lo[0] : hi[0]] |= np.hypot(xx + LEFT - a[0] - t * d[0], zz + NORTH - a[1] - t * d[1]) < metres


def taken(H, cover):
    near = lambda what, metres: distance_transform_edt(~np.isin(cover, what)) * CELL < metres
    out = near((PISTE, ROAD, RAIL, BUILDING), 5) | near((WATER,), 3) | (cover == GLACIER)
    along = lambda line, metres: [corridor(out, a, b, metres) for a, b in zip(line, line[1:])]
    for run in AREA['runs'] + AREA.get('downs', []):
        for (x0, z0, w), (x1, z1, _) in zip(run['points'], run['points'][1:]):
            corridor(out, np.array([x0, z0]), np.array([x1, z1]), w + 5)
    for lift in AREA['lifts']:
        p = np.array(lift['points'])
        for a, b in zip(p, p[1:]):
            n = max(2, int(np.linalg.norm(b - a) / 20))
            q = a + (b - a) * np.linspace(0, 1, n)[:, None]
            # A cable car that is high above a wood needs no gap in it.
            air = q[:, 1] + q[:, 3] - H[((q[:, 2] - NORTH) / CELL).astype(int), ((q[:, 0] - LEFT) / CELL).astype(int)]
            for u, v, y in zip(q, q[1:], air):
                if y < 45:
                    corridor(out, u[[0, 2]], v[[0, 2]], 9)
        for end in p[[0, -1]]:
            corridor(out, end[[0, 2]], end[[0, 2]], 40)
    if (OUT / 'ways.json').exists():
        ways = json.loads((OUT / 'ways.json').read_text())
        for q in ways['queues'].values():
            along(np.array(q['pts'])[:, :2], 12)
    if (OUT / 'roads.bin').exists():
        for route in json.loads(zlib.decompress((OUT / 'roads.bin').read_bytes()))['routes']:
            along(np.cumsum(np.array(route['points'][:2]).T / 8, 0), 7)
    # People, pubs and whatever is hidden are on no map.
    for x, z, metres in json.loads(subprocess.run(['node', str(HERE / 'spots.js'), NAME], check=True, capture_output=True).stdout):
        corridor(out, np.array([x, z]), np.array([x, z]), metres)
    gz, gx = np.gradient(gaussian_filter(H, 1), CELL)
    return out | (np.hypot(gx, gz) > 1.5)


# ---------- trees ----------
def shift(tall, trees, up):
    """The pictures behind the canopy were taken from the side, so it lies some metres off, and further off the higher the ground is. The trees
    of the map have been put right, so for every 200 m of height this finds where the canopy fits them best."""
    band, out = np.floor(up / 200).astype(int), {}
    for b in np.unique(band):
        t = trees[band == b][:20000]
        if len(t) < 300:
            continue
        x, z = (t[:, 0] - LEFT).astype(int), (t[:, 1] - NORTH).astype(int)
        fit = lambda d: tall[(z + d[1]).clip(0, HIGH - 1), (x + d[0]).clip(0, WIDE - 1)].mean()
        out[b] = max(((a, c) for a in range(-14, 15) for c in range(-14, 15)), key=fit)
    if not out:  # hardly a tree on the map, so there is nothing to go by
        out[0] = (0, 0)
    bands = np.array(sorted(out))
    print('the canopy lies off by', {int(b) * 200 + BASE: out[b] for b in bands})
    return lambda y: np.array([out[b] for b in bands])[np.abs(np.floor(y / 200)[..., None] - bands).argmin(-1)]


def holes(tall, cover, up):
    """Where a wood stands that the map of the canopy does not have, on squares of 8 m. ESA has to call it trees, and it has to have its needles at the
    end of winter. ESA also calls bushes trees, which lie under the snow by then. Without such a picture, OpenStreetMap has to say it as well."""
    k = PIXEL
    seen = np.stack([(tall[r : r + k] > 2.5).reshape(k, -1, k).mean((0, 2)) for r in range(0, HIGH, k)])
    esa, green = np.load(DATA / 'cover.npy') == 10, np.load(DATA / 'winter.npy')
    said = (cover == FOREST).reshape(HIGH // k, k // CELL, -1, k // CELL).mean((1, 3)) > 0.5
    y = up[k // CELL // 2 :: k // CELL, k // CELL // 2 :: k // CELL]
    good = np.isfinite(green) & (y + BASE > 1000)
    wood, open_ = (np.median(green[m]) if (m := good & c).sum() > 500 else np.nan for c in (esa & (seen > 0.9), ~esa & (seen < 0.05)))
    if wood - open_ > 0.2:
        proof = np.where(good, green > (wood + open_) / 2, said)
    else:
        proof = said
    print(f'needles at the end of winter: {wood:.2f} in woods and {open_:.2f} in the open')
    thick = uniform_filter((esa & proof).astype('f4'), 5) > 0.5
    around = uniform_filter(seen.astype('f4'), 3)
    return esa & proof & thick & (around < 0.35) & (y + BASE < TREE_LINE)


def plant(tall, H, cover, trees):
    dice = np.random.default_rng(7)
    ground = lambda x, z: H[((z - NORTH) / CELL).astype(int).clip(0, len(H) - 1), ((x - LEFT) / CELL).astype(int).clip(0, H.shape[1] - 1)]
    lean = shift(tall, trees, ground(*trees.T[:2]))
    hole = holes(tall, cover, H)
    no = taken(H, cover)
    # One place in each square of a grid, and only so many tries that a closed wood gets full.
    gap = 24 / 5.5
    n, m = int(HIGH / gap), int(WIDE / gap)
    x = LEFT + ((np.arange(m)[None] + dice.uniform(0.1, 0.9, (n, m))) * gap).ravel()
    z = NORTH + ((np.arange(n)[:, None] + dice.uniform(0.1, 0.9, (n, m))) * gap).ravel()
    y = ground(x, z)
    ok = (y + BASE < TREE_LINE) & ~no[((z - NORTH) / CELL).astype(int), ((x - LEFT) / CELL).astype(int)]
    ok &= np.isin(cover[((z - NORTH) / CELL).astype(int), ((x - LEFT) / CELL).astype(int)], (SNOW, FOREST, SCREE, ROCK))
    x, z, y = x[ok], z[ok], y[ok]
    off = lean(y)
    high = tall[(z - NORTH + off[:, 1]).astype(int).clip(0, HIGH - 1), (x - LEFT + off[:, 0]).astype(int).clip(0, WIDE - 1)].astype('f4')
    gone = hole[((z - NORTH) / PIXEL).astype(int), ((x - LEFT) / PIXEL).astype(int)] & (high < 4) & (dice.random(len(x)) < 0.8)
    old = cKDTree(trees[:, :2])
    # In a hole the trees are as high as others that are not far away and stand as high on the mountain.
    like = cKDTree(np.column_stack([trees[:, :2] / 1000, ground(*trees.T[:2]) / 100]))
    if gone.any():
        beside = like.query(np.column_stack([x[gone] / 1000, z[gone] / 1000, y[gone] / 100]), 12)[1]
        high[gone] = np.median(trees[beside, 2], 1)
    good = (high >= 3) & (old.query(np.column_stack([x, z]), distance_upper_bound=APART)[0] >= APART)
    x, z, high, gone = x[good], z[good], high[good], gone[good]
    # A square that has enough gets no more.
    key = lambda x, z: np.floor((z - NORTH) / 24).astype('i8') * 100000 + np.floor((x - LEFT) / 24).astype('i8')
    k, have = key(x, z), dict(zip(*np.unique(key(*trees.T[:2]), return_counts=True)))
    order = np.lexsort((dice.random(len(k)), k))
    first = np.diff(k[order], prepend=-1) != 0
    place = np.arange(len(k))
    place -= np.maximum.accumulate(np.where(first, place, 0))
    keep = order[place + np.array([have.get(int(v), 0) for v in k[order]]) < np.where(high[order] < 12, SMALL, FULL)]
    x, z, high, gone = x[keep], z[keep], high[keep], gone[keep]
    # It has leaves or needles as the trees round it do.
    bare = trees[old.query(np.column_stack([x, z]))[1], 3]
    high = np.clip(high * dice.uniform(0.75, 1.05, len(x)), 3.25, 29.5)
    print(f'{len(trees)} trees stay and {len(x)} are new, {gone.sum()} of them in holes of {hole.sum() * PIXEL**2 / 1e6:.1f} square kilometres')
    new = np.vstack([trees, np.column_stack([x, z, high, bare])])
    return dice.permutation(new)  # so that a game that draws only the first half still draws the whole wood


def thick(trees, shape):
    """Where it is a wood: at least a third as many trees as in a closed one, for some 12 m round."""
    k = PIXEL
    n = np.histogram2d(trees[:, 1], trees[:, 0], (HIGH // k, WIDE // k), ((NORTH, NORTH + HIGH), (LEFT, LEFT + WIDE)))[0]
    return np.kron(gaussian_filter(n, 1.5) > FULL / 3 * k**2 / 24**2, np.ones((k // CELL,) * 2, bool))


# ---------- the far map ----------
def write_far(wood):
    b = bytearray(zlib.decompress((OUT / 'far.bin').read_bytes()))
    x, z, *_ = rim_box()
    at_ = 64
    for head in (8, 32):
        w, h = struct.unpack_from('<HH', b, head)
        at_ += 2 * w * h
        cover = np.frombuffer(b, 'u1', w * h, at_).reshape(h, w).copy()
        if head == 8:
            k = 16 // CELL
            here = near = wood.reshape(h, k, w, k).mean((1, 3)) > 0.5
        else:
            here = np.load(DATA / 'rim-wood.npy') > 0.5
            i, j = (NORTH - z) // RIM, (LEFT - x) // RIM
            here[i : i + HIGH // RIM, j : j + WIDE // RIM] = near[::4, ::4]
        was = (cover == FOREST).sum()
        cover[(cover == FOREST) & ~here] = SNOW
        cover[np.isin(cover, (SNOW, SCREE)) & here] = FOREST
        print(f'the far map had {was * (16, 64)[head > 8] ** 2 / 1e6:.1f} square kilometres of wood, and has {(cover == FOREST).sum() * (16, 64)[head > 8] ** 2 / 1e6:.1f}')
        b[at_ : at_ + w * h] = cover.tobytes()
        at_ += w * h
    (OUT / 'far.bin').write_bytes(zlib.compress(bytes(b), 9))


def make():
    chunks = [Chunk(OUT, AREA, c, r) for r in range(ROWS) for c in range(FIRST, COLUMNS) if c >= 0 or r < DEEP]
    n = SIZE // CELL
    H, cover, there = np.zeros((HIGH // CELL, WIDE // CELL), 'f4'), np.zeros((HIGH // CELL, WIDE // CELL), 'u1'), np.zeros((HIGH // CELL, WIDE // CELL), bool)
    for c in chunks:
        at_ = slice(c.i, c.i + n), slice(c.j, c.j + n)
        H[at_], cover[at_], there[at_] = c.heights, c.cover, True
    cover[~there] = GLACIER  # nothing is planted where there is no chunk
    trees = plant(np.load(DATA / 'canopy-1m.npy'), H, cover, np.vstack([c.trees for c in chunks]))
    wood = thick(trees, cover.shape)
    cover[(cover == FOREST) & ~wood] = SNOW
    cover[np.isin(cover, (SNOW, SCREE)) & wood] = FOREST
    write_far(wood)
    key = np.floor((trees[:, 1] - NORTH) / SIZE).astype(int) * 1000 + np.floor((trees[:, 0] - LEFT) / SIZE).astype(int)
    order = np.argsort(key, kind='stable')
    trees, key = trees[order], key[order]

    def write(c):
        a, b = np.searchsorted(key, [(k := c.i // n * 1000 + c.j // n), k + 1])
        c.write(cover[c.i : c.i + n, c.j : c.j + n], trees[a:b])
        return b - a

    with ThreadPoolExecutor(4) as pool:
        many = list(pool.map(write, chunks))
    print(f'{NAME}: {sum(many)} trees, at most {max(many)} in one chunk; {sum(f.stat().st_size for f in OUT.iterdir()) / 1e6:.1f} MB in all')


if __name__ == '__main__':
    dict(fetch=fetch, make=make)[TASK]()
