"""Puts the trees and the streams of a ski area where they really are. It changes a map that tools/area.py has made, and needs none of
the survey for that. tools/README.md says more:
python3 -I tools/scenery.py fetch <area> <folder>
python3 -I tools/scenery.py make <area> <folder>"""
import json
import math
import os
import runpy
import struct
import sys
import urllib.parse
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates, uniform_filter

HERE = Path(__file__).resolve().parent
if len(sys.argv) != 4 or sys.argv[1] not in ('fetch', 'make'):
    sys.exit(__doc__)
TASK, NAME, DATA = sys.argv[1], sys.argv[2], Path(sys.argv[3])
OUT = HERE.parent / 'public' / NAME
AREA = json.loads((OUT / 'area.json').read_text())
SIZE, CELL, EDGE, BASE = AREA['chunk'], AREA['cell'], 4, AREA['base']
WEST, NORTH, FIRST, COLUMNS, ROWS, DEEP = (AREA[k] for k in ('west', 'north', 'first', 'columns', 'rows', 'deep'))
LEFT, WIDE, HIGH = WEST + FIRST * SIZE, (COLUMNS - FIRST) * SIZE, ROWS * SIZE
SETTINGS = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))
MIDDLE = SETTINGS['middle']
CRS = dict(swiss='EPSG:2056')[SETTINGS['grid']]
SNOW, PISTE, FOREST, ROCK, WATER, BUILDING, ROAD, RAIL, SCREE, GLACIER = range(10)
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
clear_of = lambda mask, metres: distance_transform_edt(~mask) * CELL < metres

# ---------- fetching ----------
CANOPY = 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/'
SENTINEL = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
OVERTURE = 'overturemaps-us-west-2/release/2026-12-16.0/theme=base/type=water/'
# Pictures without a cloud over the area: one from the middle of summer, and one from spring, before the leaves.
SUMMER, SPRING = SETTINGS.get('pictures', (None, None))
PIXEL = 8  # metres between two pixels of the colours
RIM = 64  # and between two of the land round the map


def window(url, x0, z0, wide, high, cell):
    """A part of a big picture on the web, on the grid of the game."""
    import rasterio
    from rasterio.transform import from_origin
    from rasterio.warp import Resampling, reproject, transform_bounds
    from rasterio.windows import Window, from_bounds

    e, n = MIDDLE[0] + x0, MIDDLE[1] - z0
    out = np.zeros((high // cell, wide // cell), 'f4')
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open('/vsicurl/' + url) as s:
        w = from_bounds(*transform_bounds(CRS, s.crs, e, n - high, e + wide, n, densify_pts=21), s.transform)
        w = w.round_offsets().round_lengths().intersection(Window(0, 0, s.width, s.height))
        k = max(1, int(cell / s.res[0] / 2))  # a coarse map needs only one of the small copies in the file
        a = s.read(1, window=w, out_shape=(int(w.height) // k, int(w.width) // k), resampling=Resampling.average).astype('f4')
        t = s.window_transform(w) * rasterio.Affine.scale(w.width / a.shape[1], w.height / a.shape[0])
        how = Resampling.average if cell > 2 * s.res[0] else Resampling.bilinear
        reproject(a, out, src_transform=t, src_crs=s.crs, dst_transform=from_origin(e, n, cell, cell), dst_crs=CRS, resampling=how)
    return out


def rim_box():
    b = zlib.decompress((OUT / 'far.bin').read_bytes())
    w, h = struct.unpack_from('<HH', b, 32)
    x, z, cell = struct.unpack_from('<fff', b, 36)
    assert cell == RIM
    return int(x), int(z), w * RIM, h * RIM


def fetch():
    import pyarrow.compute as pc
    import pyarrow.dataset as ds
    import pyarrow.fs as fs
    from rasterio.warp import transform_bounds

    DATA.mkdir(parents=True, exist_ok=True)
    x, z, wide, high = rim_box()
    big = transform_bounds(CRS, 'EPSG:4326', MIDDLE[0] + x, MIDDLE[1] - z - high, MIDDLE[0] + x + wide, MIDDLE[1] - z)
    small = transform_bounds(CRS, 'EPSG:4326', MIDDLE[0] + LEFT, MIDDLE[1] - NORTH - HIGH, MIDDLE[0] + LEFT + WIDE, MIDDLE[1] - NORTH)
    ways = pc.field
    if not (DATA / 'water.json').exists():
        by = urllib.parse.urlparse(os.environ.get('HTTPS_PROXY', ''))
        proxy = dict(proxy_options=dict(scheme=by.scheme, host=by.hostname, port=by.port)) if by.hostname else {}
        ca = os.environ.get('SSL_CERT_FILE')
        s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **proxy, **(dict(tls_ca_file_path=ca) if ca else {}))
        box = (ways('bbox', 'xmin') < small[2]) & (ways('bbox', 'xmax') > small[0]) & (ways('bbox', 'ymin') < small[3]) & (ways('bbox', 'ymax') > small[1])
        found = ds.dataset(OVERTURE, filesystem=s3).to_table(filter=box, columns=['class', 'source_tags', 'geometry']).to_pylist()
        lines = [dict(kind=r['class'], tags=dict(r['source_tags'] or []), line=wkb_line(r['geometry'])) for r in found]
        (DATA / 'water.json').write_text(json.dumps([r for r in lines if r['line']]))
    if not (DATA / 'canopy.npy').exists():
        # The files are squares of the web's own map, with names that say where they are.
        names = {tile(lat, lon) for lat in np.linspace(big[1], big[3], 9) for lon in np.linspace(big[0], big[2], 9)}
        urls = [f'{CANOPY}chm/{n}.tif' for n in sorted(names)]
        near = {f'{CANOPY}chm/{tile(lat, lon)}.tif' for lat in np.linspace(small[1], small[3], 9) for lon in np.linspace(small[0], small[2], 9)}
        np.save(DATA / 'rim.npy', np.max([window(u, x, z, wide, high, RIM) for u in urls], 0).astype('f4'))
        np.save(DATA / 'canopy.npy', np.max([window(u, LEFT, NORTH, WIDE, HIGH, 1) for u in sorted(near)], 0).astype('f4'))
    for when, scene in (('summer', SUMMER), ('spring', SPRING)):
        if scene and not (DATA / f'{when}.npy').exists():
            np.save(DATA / f'{when}.npy', [window(f'{SENTINEL}{scene}/{b}.tif', LEFT, NORTH, WIDE, HIGH, PIXEL) for b in ('B03', 'B04', 'B08')])
    print('everything is in', DATA)


def tile(lat, lon, zoom=10):
    x, s = (lon + 180) / 360, math.sin(math.radians(lat))
    y = 0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)
    x, y = int(x * 2**zoom), int(y * 2**zoom)
    return ''.join(str((x >> i & 1) + 2 * (y >> i & 1)) for i in reversed(range(zoom)))


def wkb_line(b):
    """The longitudes and latitudes of a line, or nothing if it is something else."""
    order = '<' if b[0] else '>'
    kind, n = struct.unpack_from(order + 'II', b, 1)
    return np.frombuffer(b, order + 'f8', 2 * n, 9).reshape(n, 2).tolist() if kind == 2 else None


# ---------- the map as it is ----------
class Chunk:
    """One file of the map. Only the cover and the trees can change, and all the other bytes stay as they were."""

    def __init__(self, column, row):
        self.file, self.i, self.j = OUT / f'{column}_{row}.bin', row * SIZE // CELL, (column - FIRST) * SIZE // CELL
        self.x, self.z = WEST + column * SIZE, NORTH + row * SIZE
        b = self.bytes = zlib.decompress(self.file.read_bytes())
        self.side, self.wide, self.low, self.step, self.many, built = struct.unpack_from('<HHffHH', b, 4)
        self.at = 32 + 2 * self.side**2  # where the cover begins
        self.end = self.at + self.wide**2 + 6 * self.many  # and the houses
        self.houses = np.frombuffer(b, '<u2', 8 * built, self.end).reshape(-1, 8)

    @property
    def cover(self):
        return np.frombuffer(self.bytes, 'u1', self.wide**2, self.at).reshape(self.wide, -1)

    @property
    def heights(self):
        n = self.side**2
        v = np.frombuffer(self.bytes, 'u1', 2 * n, 32).astype('i8')
        v = v[:n] | v[n:] << 8
        q = np.cumsum(np.cumsum((v >> 1 ^ -(v & 1)).reshape(self.side, -1), 0), 1)
        return (q * self.step + self.low)[EDGE:-EDGE, EDGE:-EDGE]

    def write(self, cover, trees):
        u16 = lambda v: np.clip(np.round(v), 0, 65535).astype('<u2').tobytes()
        x, z, high, bare = trees.T
        body = cover.tobytes() + u16((x - self.x) * 128) + u16((z - self.z) * 128) + np.round(high * 4).astype('u1').tobytes() + bare.astype('u1').tobytes()
        head = self.bytes[:16] + struct.pack('<H', len(trees)) + self.bytes[18 : self.at]
        self.file.write_bytes(zlib.compress(head + body + self.bytes[self.end :], 9))


def beside(shape, line, metres):
    """Which cells of the map lie within so many metres of a line."""
    out = np.zeros(shape, bool)
    for (x, z), (u, v) in zip(line, line[1:]):
        n = max(2, math.ceil(math.hypot(u - x, v - z) / CELL) + 1)
        j, i = ((np.linspace(a, b, n) - o) / CELL for a, b, o in ((x, u, LEFT), (z, v, NORTH)))
        i, j = np.round(i).astype(int), np.round(j).astype(int)
        on = (i >= 0) & (j >= 0) & (i < shape[0]) & (j < shape[1])
        out[i[on], j[on]] = True
    return out


# ---------- trees ----------
def lean(canopy, H, cover):
    """The pictures behind the canopy map were taken from the side, so everything on it stands some metres off, and further off the
    higher the ground is. Roads, rails and houses have no trees on them: in each square kilometre the map is moved about until
    the fewest trees stand there. The answer is how far off it is to the east and to the south, at the zero of the game and for each metre above."""
    free, tall, found = np.isin(cover, (BUILDING, ROAD, RAIL)), canopy > 2.5, []
    for i in range(0, len(H) - 511, 256):
        for j in range(0, H.shape[1] - 511, 256):
            f = free[i : i + 512, j : j + 512]
            t = tall[i * 2 : i * 2 + 1024, j * 2 : j * 2 + 1024].astype('f4')
            if f.sum() < 2000 or not 0.05 < t.mean() < 0.9:
                continue
            mask = np.repeat(np.repeat(f, 2, 0), 2, 1).astype('f4')
            hits = np.fft.irfft2(np.fft.rfft2(t) * np.conj(np.fft.rfft2(mask)), s=t.shape) / mask.sum()
            hits = np.roll(hits, (20, 20), (0, 1))[:41, :41]
            a, b = np.unravel_index(hits.argmin(), hits.shape)
            gain = (hits[20, 20] - hits.min()) * mask.sum()
            if 0 < a < 40 and 0 < b < 40 and gain > 200 and hits.min() < 0.2:
                found.append((b - 20, a - 20, H[i : i + 512, j : j + 512][f].mean(), gain**0.5))
    east, south, up, sure = np.array(found).T
    A, out = np.column_stack([np.ones(len(up)), up]), []
    for off in (east, south):
        w = sure
        for _ in range(20):  # few squares are far wrong, and they count for less each time
            fit = np.linalg.lstsq(A * w[:, None], off * w, rcond=None)[0]
            w = sure / np.maximum(np.abs(off - A @ fit), 1)
        out.append(fit)
    print(f'{len(up)} squares say that the canopy is {out[0][0]:.1f} m east and {out[1][0]:.1f} m south, and {out[0][1] * 1000:.1f} and {out[1][1] * 1000:.1f} m more for each km up')
    return out


def leafless(x, z, up):
    """Which trees have lost their leaves. In summer leaves shine more in the near infrared, for the green that they have, than needles
    do, and before spring there is less green where they were. The higher a tree stands, the surer the pictures have to be."""
    if not SUMMER:
        return np.random.default_rng(3).random(len(x)) < 0.45 * (1 - smooth(900, 1350, up))
    at = [(z - NORTH) / PIXEL - 0.5, (x - LEFT) / PIXEL - 0.5]
    (g, _, n), (_, r, m) = (([map_coordinates(b, at, order=1, mode='nearest') for b in np.load(DATA / f'{when}.npy')]) for when in ('summer', 'spring'))
    return (n / np.maximum(g, 1) > 8.2 + 4 * smooth(900, 1500, up)) & ((m - r) / np.maximum(m + r, 1) < 0.72) & (up < 1600)


def plant(H, cover, houses, streams):
    sys.path.insert(0, str(HERE))
    import canopy

    tall = np.load(DATA / 'canopy.npy')
    off = lean(tall, H, cover)
    found = canopy.tops(tall)
    x, z, high, full = found.T
    # Where a tree is on the ground depends on how high the ground is, and that is close enough to the height under where it seems to be.
    up = H[(z // CELL).astype(int), (x // CELL).astype(int)]
    x, z = x + 0.5 - off[0][0] - off[0][1] * up, z + 0.5 - off[1][0] - off[1][1] * up
    on = (x > 0) & (z > 0) & (x < WIDE - 1) & (z < HIGH - 1)
    i, j = (z[on] / CELL).round().astype(int).clip(0, len(H) - 1), (x[on] / CELL).round().astype(int).clip(0, H.shape[1] - 1)
    # Nothing grows on a run, a road or a railway, in a house, in a river or under a rope.
    taken = clear_of(cover == PISTE, 3.5) | clear_of(cover == ROAD, 3) | clear_of(np.isin(cover, (RAIL, BUILDING)), 4) | (cover == GLACIER) | houses
    for run in AREA['runs']:
        for (x0, z0, w), (x1, z1, _) in zip(run['points'], run['points'][1:]):
            corridor(taken, np.array([x0, z0]), np.array([x1, z1]), w + 3.5)
    for lift in AREA['lifts']:
        p = np.array(lift['points'])
        for a, b in zip(p, p[1:]):
            # A cable car that is high above a wood needs no gap in it.
            n = max(2, int(np.linalg.norm(b - a) / 20))
            q = a + (b - a) * np.linspace(0, 1, n)[:, None]
            air = q[:, 1] + q[:, 3] - H[((q[:, 2] - NORTH) / CELL).astype(int), ((q[:, 0] - LEFT) / CELL).astype(int)]
            for u, v, y in zip(q, q[1:], air):
                if y < 45:
                    corridor(taken, u[[0, 2]], v[[0, 2]], 7)
    for w, line in streams:
        if w > 2:
            taken |= clear_of(beside(cover.shape, line, w), w)
    gz, gx = np.gradient(gaussian_filter(H, 1), CELL)
    taken |= np.hypot(gx, gz) > math.tan(math.radians(60))
    trees = np.column_stack([x[on], z[on], high[on], full[on]])[~taken[i, j]]
    trees = trees[canopy.thin(trees)]
    x, z, high, full = trees.T
    up = H[(z / CELL).astype(int), (x / CELL).astype(int)] + BASE
    bare = leafless(x + LEFT, z + NORTH, up)
    print(f'{len(found)} trees found, {len(trees)} kept, {bare.mean():.0%} of them without leaves')
    # The map says how high the crowns are on average. A top is a little higher.
    trees = np.column_stack([x + LEFT, z + NORTH, np.clip(high * 1.1, 3.25, 40), bare])
    np.random.default_rng(7).shuffle(trees)  # so that a game that draws only the first half still draws the whole wood
    # What is a wood: ground of which a good part is under trees, for 10 m round. The pictures lean here too.
    zz, xx = (np.arange(n) * CELL for n in H.shape)
    thick = uniform_filter((tall > 2.5).astype('f4'), 21)
    wood = np.stack([map_coordinates(thick, [z + off[1][0] + off[1][1] * h, xx + off[0][0] + off[0][1] * h], order=1, mode='nearest') for z, h in zip(zz, H)]) > 0.45
    return trees, wood


def corridor(out, a, b, metres):
    """Marks the cells within so many metres of a short straight line."""
    o = np.array([LEFT, NORTH])
    lo, hi = np.maximum(((np.minimum(a, b) - o - metres) / CELL).astype(int), 0), ((np.maximum(a, b) - o + metres) / CELL).astype(int) + 2
    zz, xx = np.mgrid[lo[1] : min(hi[1], out.shape[0]), lo[0] : min(hi[0], out.shape[1])] * CELL
    p, d = np.stack([xx, zz], -1) + o - a, b - a
    t = np.clip(p @ d / max(d @ d, 1e-9), 0, 1)
    out[lo[1] : hi[1], lo[0] : hi[0]] |= np.hypot(*np.moveaxis(p - t[..., None] * d, -1, 0)) < metres


def footprints(shape, chunks):
    """Where the houses stand, with 2.5 m round them."""
    out = np.zeros(shape, bool)
    for c in chunks:
        for x, z, w, d, a, *_ in c.houses:
            a, x, z = a / 65536 * 2 * math.pi, c.x + x / 128, c.z + z / 128
            w, d, r = w / 128 + 2.5, d / 128 + 2.5, math.hypot(w, d) / 128 + 4
            i0, i1 = (int(np.clip((z - NORTH + s * r) / CELL, 0, shape[0])) for s in (-1, 1))
            j0, j1 = (int(np.clip((x - LEFT + s * r) / CELL, 0, shape[1])) for s in (-1, 1))
            v, u = np.mgrid[i0:i1, j0:j1] * CELL
            u, v = u + LEFT - x, v + NORTH - z
            out[i0:i1, j0:j1] |= (np.abs(u * math.cos(a) - v * math.sin(a)) < w) & (np.abs(u * math.sin(a) + v * math.cos(a)) < d)
    return out


# ---------- streams ----------
def find_streams(H):
    """The rivers and the streams, each as half its width and its points, 4 m apart. The map draws them by hand, so each point
    moves by up to 8 m to the bottom of the bed that the survey has there. Those that only run after rain and those in pipes are left out."""
    streams = []
    for r in json.loads((DATA / 'water.json').read_text()):
        t = r['tags']
        if r['kind'] not in ('river', 'stream', 'canal') or t.get('intermittent') == 'yes' or t.get('tunnel', 'no') != 'no':
            continue
        q = np.column_stack(place(*np.array(r['line']).T))
        far = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
        if far[-1] < 8:
            continue
        n = max(3, round(far[-1] / 4) + 1)
        q = np.column_stack([np.interp(np.linspace(0, far[-1], n), far, q[:, k]) for k in (0, 1)])
        t_ = np.gradient(q, axis=0)
        side = np.column_stack([-t_[:, 1], t_[:, 0]]) / np.maximum(np.hypot(*t_.T), 1e-9)[:, None]
        moves = np.arange(-8, 9)
        high = np.stack([at(H, q + side * m) for m in moves]) + 0.02 * moves[:, None] ** 2
        q += side * gaussian_filter1d(moves[high.argmin(0)].astype('f8'), 2, mode='nearest')[:, None]
        try:
            half = float(t['width'].split()[0]) / 2
        except (KeyError, ValueError):
            half = 4.5 if r['kind'] == 'river' else 1.1
        # Only the parts that are on the map.
        on = (q[:, 0] > LEFT) & (q[:, 0] < LEFT + WIDE) & (np.abs(q[:, 1]) < HIGH / 2)
        cuts = np.flatnonzero(np.diff(np.concatenate([[0], on, [0]]).astype(int)))
        streams += [(max(half, 0.8), q[a:b]) for a, b in zip(cuts[::2], cuts[1::2]) if b - a > 2]
    return sorted(streams, key=lambda s: -s[0])


def place(lon, lat):
    from rasterio.warp import transform

    e, n = transform('EPSG:4326', CRS, lon, lat)
    return np.array(e) - MIDDLE[0], MIDDLE[1] - np.array(n)


at = lambda H, q: map_coordinates(H, [(q[:, 1] - NORTH) / CELL, (q[:, 0] - LEFT) / CELL], order=1, mode='nearest')


def write_streams(streams):
    """Every number but the first of a list is how far it is from the one before, as in roads.bin."""
    steps = lambda v: np.diff(np.round(v * 8).astype(int), prepend=0).tolist()
    data = dict(v=1, streams=[[round(w * 10), steps(q[:, 0]), steps(q[:, 1])] for w, q in streams])
    (OUT / 'water.bin').write_bytes(zlib.compress(json.dumps(data, separators=(',', ':')).encode(), 9))
    print(len(streams), 'streams,', round(sum(4 * len(q) for _, q in streams) / 1000), 'km')


# ---------- the far map ----------
def write_far(wood):
    """The woods that are seen from far away. Round the map they come from the pictures too."""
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
            here = np.load(DATA / 'rim.npy') > 5
            i, j = (NORTH - z) // RIM, (LEFT - x) // RIM
            here[i : i + HIGH // RIM, j : j + WIDE // RIM] = near[::4, ::4]
        cover[(cover == FOREST) & ~here] = SNOW
        cover[np.isin(cover, (SNOW, SCREE)) & here] = FOREST
        b[at_ : at_ + w * h] = cover.tobytes()
        at_ += w * h
    (OUT / 'far.bin').write_bytes(zlib.compress(bytes(b), 9))


def make():
    chunks = [Chunk(c, r) for r in range(ROWS) for c in range(FIRST, COLUMNS) if c >= 0 or r < DEEP]
    H, cover = np.zeros((HIGH // CELL, WIDE // CELL), 'f4'), np.zeros((HIGH // CELL, WIDE // CELL), 'u1')
    n = SIZE // CELL
    for c in chunks:
        H[c.i : c.i + n, c.j : c.j + n], cover[c.i : c.i + n, c.j : c.j + n] = c.heights, c.cover
    streams = find_streams(H)
    write_streams(streams)
    trees, wood = plant(H, cover, footprints(cover.shape, chunks), streams)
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

    with ThreadPoolExecutor() as p:
        many = list(p.map(write, chunks))
    AREA['wood'] = 1  # every tree is a real one, so the game draws them all
    (OUT / 'area.json').write_text(json.dumps(AREA, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'{sum(many)} trees in {len(chunks)} chunks, at most {max(many)} in one; {sum(f.stat().st_size for f in OUT.iterdir()) / 1e6:.1f} MB in all')


if __name__ == '__main__':
    dict(fetch=fetch, make=make)[TASK]()
