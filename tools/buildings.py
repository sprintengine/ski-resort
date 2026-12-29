"""The real buildings of an area: the outline of each as a few boxes, how many storeys it has and whether its roof is flat. It writes
tools/buildings/<area>.bin, from which tools/village.js builds the villages:
python3 -I tools/area.py buildings <area> <folder>
The outlines are those of OpenStreetMap, by way of Overture Maps, which also has heights that Microsoft has measured in satellite
pictures. It needs numpy, pyarrow and shapely, and fetches for about a minute the first time."""
import json
import math
import zlib

import numpy as np
import shapely

STOREY = 2.85  # metres
HOUSE, STATION, CHURCH, HOTEL, BARN, BLOCK = range(6)  # as in public/houses.js
WANTED = ['id', 'sources', 'height', 'num_floors', 'class', 'subtype', 'roof_shape', 'is_underground', 'level', 'geometry']
KINDS = {
    **dict.fromkeys(('train_station', 'transportation'), STATION),
    **dict.fromkeys(('church', 'chapel', 'cathedral'), CHURCH),
    'hotel': HOTEL,
    **dict.fromkeys(('barn', 'shed', 'farm_auxiliary', 'sty', 'hut', 'cabin', 'stable', 'cowshed', 'allotment_house', 'boathouse'), BARN),
}
# What always has a flat roof, and what is no building that anybody would miss.
FLAT = 'garage', 'garages', 'parking', 'supermarket', 'retail', 'industrial', 'warehouse', 'hospital', 'service', 'transformer_tower', 'sports_centre', 'sports_hall', 'commercial'
NOTHING = 'roof', 'carport', 'greenhouse', 'glasshouse', 'silo', 'storage_tank', 'digester', 'bunker', 'grandstand', 'bridge_structure'


def fetch(box, to):
    """Every building in a box of south, west, north and east, and the places where somebody can stay."""
    import pickle
    import os

    import pyarrow.compute as pc
    import pyarrow.dataset as ds
    import pyarrow.fs as fs

    import overture

    if to.exists():
        return pickle.loads(to.read_bytes())
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    newest = max(f.path for f in s3.get_file_info(fs.FileSelector(f'{overture.BUCKET}/release')))
    side = lambda name: pc.field('bbox', name)
    here = (side('ymax') > box[0]) & (side('xmax') > box[1]) & (side('ymin') < box[2]) & (side('xmin') < box[3])

    def get(theme, name, columns):
        files = ds.dataset(f'{newest}/theme={theme}/type={name}', filesystem=s3)
        # Reading far ahead would take gigabytes of memory.
        return files.to_table(columns, filter=here, batch_size=20000, batch_readahead=2, fragment_readahead=8).to_pylist()

    out = dict(building=get('buildings', 'building', WANTED), place=get('places', 'place', ['confidence', 'taxonomy', 'geometry']))
    to.parent.mkdir(parents=True, exist_ok=True)
    to.write_bytes(pickle.dumps(out))
    print('Overture Maps', newest.split('/')[-1])
    return out


# ---------- an outline as boxes ----------
def turned(p, a):
    """Points in the frame of a box that is turned by `a`, as three.js turns it."""
    c, s = math.cos(a), math.sin(a)
    return np.column_stack([p[:, 0] * c - p[:, 1] * s, p[:, 0] * s + p[:, 1] * c])


def box_of(lo, hi, a):
    c, s = math.cos(a), math.sin(a)
    u, v = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2
    return u * c + v * s, -u * s + v * c, hi[0] - lo[0], hi[1] - lo[1], a


def outline(b):
    x, z, w, d, a = b
    c, s = math.cos(a), math.sin(a)
    return shapely.Polygon([(x + u * c + v * s, z - u * s + v * c) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))])


def ways(q):
    """Which ways the walls run, the longest first, all within a quarter of a turn."""
    e = np.diff(q, axis=0)
    long, a = np.hypot(*e.T), np.arctan2(-e[:, 1], e[:, 0]) % (math.pi / 2)
    out = []
    for i in np.argsort(-long):
        near = [o for o in out if abs((a[i] - o[0] + math.pi / 4) % (math.pi / 2) - math.pi / 4) < 0.07]
        if near:
            near[0][1] += long[i]
        else:
            out.append([a[i], long[i]])
    return [a for a, m in sorted(out, key=lambda o: -o[1]) if m > 0.12 * long.sum()][:3] or [out[0][0]]


def tightest(q):
    best = None
    for a in ways(q):
        m = turned(q, a)
        size = np.ptp(m, axis=0).prod()
        if best is None or size < best[0]:
            best = size, box_of(m.min(0), m.max(0), a)
    return best


def richest(worth):
    """The rectangle of a table whose numbers have the largest sum: that sum, and its rows and columns from and to."""
    n, m = worth.shape
    down = np.vstack([np.zeros(m), np.cumsum(worth, 0)])
    i, j = np.triu_indices(n + 1, 1)
    rows = down[j] - down[i]
    best, run = np.full(len(i), -np.inf), np.zeros(len(i))
    begin, at = np.zeros(len(i), int), np.zeros((len(i), 2), int)
    for k in range(m):
        fresh = run <= 0
        begin[fresh] = k
        run = np.where(fresh, 0, run) + rows[:, k]
        more = run > best
        best[more] = run[more]
        at[more] = np.column_stack([begin[more], np.full(more.sum(), k + 1)])
    t = int(best.argmax())
    return best[t], i[t], j[t], *at[t]


def boxes(shape, most):
    """An outline as at most so many boxes, the biggest first. A plain house is one. A house with wings gets one for each."""
    q = np.array(shape.exterior.coords)
    size, whole = tightest(q)
    if shape.area > 0.9 * size or shape.area < 60:
        return [whole]
    left, out = shape, []
    angles = ways(q)
    while len(out) < most:
        best = None
        for a in angles:
            m = turned(q, a)
            lo, hi = m.min(0), m.max(0)
            cell = max(0.5, math.sqrt((hi - lo).prod() / 2200))
            n = np.maximum(1, np.ceil((hi - lo) / cell).astype(int))
            c, s = math.cos(a), math.sin(a)
            u, v = np.meshgrid(lo[0] + (np.arange(n[0]) + 0.5) * cell, lo[1] + (np.arange(n[1]) + 0.5) * cell)
            x, z = u * c + v * s, -u * s + v * c
            real, open_ = shapely.contains_xy(shape, x, z), shapely.contains_xy(left, x, z)
            # What is outside costs more than what is gained, and boxes do not gain by lying in each other.
            sum_, r0, r1, c0, c1 = richest(np.where(open_, 1.0, np.where(real, -1.0, -1.6)))
            if best is None or sum_ * cell * cell > best[0]:
                ends = [lo[0] + c0 * cell, lo[0] + c1 * cell], [lo[1] + r0 * cell, lo[1] + r1 * cell]
                # The table is coarse, so each side goes to the nearest corner of the outline.
                ends = [[(lambda near: near if abs(near - e) < 1.2 * cell else e)(m[np.abs(m[:, k] - e).argmin(), k]) for e in ends[k]] for k in (0, 1)]
                best = sum_ * cell * cell, box_of((ends[0][0], ends[1][0]), (ends[0][1], ends[1][1]), a)
        gain, b = best
        if out and (gain < max(12, 0.04 * shape.area) or min(b[2:4]) < 3):
            break
        if min(b[2:4]) < 2:
            break
        out.append(b)
        left = left.difference(outline(b).buffer(0.2, join_style='mitre'))
        if left.area < 0.03 * shape.area:
            break
    return out or [whole]


# ---------- how high, and which roof ----------
def storeys(row, area, kind):
    """How many storeys a building has. The map says it for a few. The heights that were measured from space are about half of the real
    ones, but they do tell a tall house from a low one. Where the map says both (468 houses in the Alps), this is right to within one
    storey for most of them. Without either, the size of the house has to do."""
    if row['num_floors'] and 0 < row['num_floors'] < 30:
        return row['num_floors']
    if row['class'] in ('garage', 'garages') or area < 35:
        return 1
    by_microsoft = any(s['property'] == '/properties/height' and 'Microsoft' in s['dataset'] for s in row['sources'])
    high = row['height'] or 0
    if high > 2.5 and not by_microsoft:
        return high / STOREY
    if high < 1.5:
        high = 4 * (area / 110) ** 0.266
    guess = math.exp(-1.134 + 0.554 * math.log(high) + 0.189 * math.log(area))
    low = 1 if area < 90 or kind == BARN else 2
    return min(max(3 + (guess - 2.6) * 2, low), 9 if area > 300 else 6 if area > 160 else 4)


def luck(x, z):
    """A number from 0 to 1 that a place always has."""
    v = math.sin(x * 12.99 + z * 78.23) * 43758.5
    return v - math.floor(v)


def flat(row, area, floors, parts, at, towns):
    """Whether its roof is flat. The map seldom says so. `towns` has the places where it is usual, and how usual it is."""
    if row['roof_shape']:
        return row['roof_shape'] == 'flat'
    if row['class'] in FLAT:
        return True
    share = max((s for x, z, r, s in towns if math.hypot(at.x - x, at.y - z) < r), default=0)
    # Elsewhere everybody has a gable, except for the halls that are too big for one.
    if not share:
        return area > 2500 and parts > 1
    # The bigger and the taller it is, and the more corners it has, the less likely is a gable.
    big = 0.5 * min(1, max(0, (area - 180) / 500)) + 0.5 * min(1, max(0, (floors - 3) / 3)) + (0.25 if parts > 2 and area > 500 else 0)
    return luck(at.x, at.y) < share * (0.35 + 1.3 * (1.3 if area > 1800 and parts > 1 else big))


def make(name, area, place, inside, around, folder):
    t = fetch(around, folder / 'buildings.pkl')
    move = lambda g: shapely.transform(g, lambda c: np.column_stack(place(c[:, 1], c[:, 0])))
    rows = [(r, p) for r in t['building'] if not r['is_underground'] and r['class'] not in NOTHING for p in shapely.get_parts(move(shapely.from_wkb(r['geometry']))) if p.geom_type == 'Polygon']
    import overture

    inns = [move(shapely.from_wkb(p['geometry'])) for p in t['place'] if (p['confidence'] or 0) > 0.5 and (p['taxonomy'] or {}).get('primary') in overture.INNS]
    tree = shapely.STRtree([p for _, p in rows])
    hotels = {i for i in tree.query(inns, 'within')[1] if rows[i][1].area > 260} if inns else set()
    towns = [(*map(float, place(lat, lon)), r, share) for lat, lon, r, share in area.flat]
    out, covered, drawn, real, count = [], 0, 0, 0, 0
    for i, (r, p) in enumerate(rows):
        p = p.simplify(0.25)
        if p.area < 14 or not p.is_valid or not inside(np.array(p.exterior.coords), 4).all():
            continue
        kind = KINDS.get(r['class'], KINDS.get(r['subtype'], HOTEL if i in hotels else HOUSE))
        if kind == HOUSE and p.area < 24:
            kind = BARN
        solid = shapely.Polygon(p.exterior) if sum(shapely.Polygon(h).area for h in p.interiors) < 60 else p
        parts = [tightest(np.array(p.exterior.coords))[1]] if kind in (CHURCH, STATION) else boxes(solid, 4 if p.area < 400 else 10)
        floors = storeys(r, p.area, kind)
        level = kind in (HOUSE, HOTEL, BARN) and flat(r, p.area, floors, len(parts), p.centroid, towns)
        if level:
            floors = max(1, round(floors))
        for n, (x, z, w, d, a) in enumerate(parts):
            if min(w, d) < 1.5:
                continue
            # A wing with a gable is a little lower than the house, so that its ridge ends in the roof.
            high = floors * STOREY if level or not n else max(floors * 0.85, 1) * STOREY
            out.append((count, x, z, w, d, a % (2 * math.pi), high, BLOCK if level else kind, kind == HOTEL))
        whole = shapely.union_all([outline(b) for b in parts])
        covered += whole.intersection(p).area
        drawn += whole.area
        real += p.area
        count += 1
    fields = list(zip(*out))
    step = 0, 8, 8, 32, 32, 65536 / (2 * math.pi), 16
    ints = [[b - a for a, b in zip((0, *fields[0]), fields[0])]] + [[round(v * s) for v in f] for f, s in zip(fields[1:7], step[1:])] + [[int(v) for v in f] for f in fields[7:]]
    to = folder_of(name)
    to.parent.mkdir(exist_ok=True)
    to.write_bytes(zlib.compress(json.dumps(ints, separators=(',', ':')).encode(), 9))
    print(f'{count} buildings as {len(out)} boxes, {sum(f == BLOCK for f in fields[7])} of them with a flat roof. They cover {covered / real:.1%} of the outlines, and {1 - covered / drawn:.1%} of them lies outside. {to.name}: {to.stat().st_size} bytes')


def folder_of(name):
    from pathlib import Path

    return Path(__file__).resolve().parent / 'buildings' / f'{name}.bin'
