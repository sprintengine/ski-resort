"""Finds what stands on a mountain that is worth a look, in Overture Maps, which is a copy of OpenStreetMap:
python3 -I tools/landmarks.py list <area>
python3 -I tools/landmarks.py walls <area> <name of the wall>
The first one prints the statues, crosses, towers, chapels, caves and waterfalls inside an area, with x and z as public/landmarks.js wants
them. The second one writes public/<area>/walls.json, with the line of a wall, the places where the snow has drifted over it because a
run or a way down goes there, and its stiles. It needs pyarrow, shapely, numpy and rasterio, and takes a minute."""
import json
import math
import os
import runpy
import sys
from pathlib import Path

import numpy as np
import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import shapely
from rasterio.warp import transform

if len(sys.argv) < 3 or sys.argv[1] not in ('list', 'walls') or (sys.argv[1] == 'walls') != (len(sys.argv) == 4):
    sys.exit(__doc__)
HERE = Path(__file__).resolve().parent
NAME, PUBLIC = sys.argv[2], HERE.parent / 'public'
A = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))
MAP = json.loads((PUBLIC / NAME / 'area.json').read_text())
GRID = {'swiss': 'EPSG:2056'}.get(A['grid']) or A['canopy']
WEST, EAST = MAP['west'] + min(MAP.get('first', 0), 0) * MAP['chunk'], MAP['west'] + MAP['columns'] * MAP['chunk']
NORTH, SOUTH = MAP['north'], MAP['north'] + MAP['rows'] * MAP['chunk']
OPEN = 12  # metres of wall that lie under a drift where somebody skis over it
STEP = 6  # metres between two points of a wall


def place(points):
    e, n = transform('EPSG:4326', GRID, *zip(*[p[:2] for p in points]))
    return np.column_stack([np.array(e) - A['middle'][0], A['middle'][1] - np.array(n)])


def back(x, z):
    lon, lat = transform(GRID, 'EPSG:4326', [A['middle'][0] + x], [A['middle'][1] - z])
    return lon[0], lat[0]


inside = lambda q: (q[:, 0] > WEST) & (q[:, 0] < EAST) & (q[:, 1] > NORTH) & (q[:, 1] < SOUTH)


def rows(theme, kind, columns):
    """Everything of one kind in the area, one row at a time."""
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    newest = max(f.path for f in s3.get_file_info(fs.FileSelector('overturemaps-us-west-2/release')))
    ends = [back(x, z) for x in (WEST, EAST) for z in (NORTH, SOUTH)]
    side = lambda name: pc.field('bbox', name)
    here = (side('xmax') > min(p[0] for p in ends)) & (side('xmin') < max(p[0] for p in ends))
    here &= (side('ymax') > min(p[1] for p in ends)) & (side('ymin') < max(p[1] for p in ends))
    table = ds.dataset(f'{newest}/theme={theme}/type={kind}', filesystem=s3).to_table(filter=here, columns=columns)
    for r in table.to_pylist():
        yield (r['names'] or {}).get('primary') or '', r['class'] or '', dict(r.get('source_tags') or []), shapely.from_wkb(r['geometry'])


BASE = ['names', 'class', 'source_tags', 'geometry']


def worth(kind, tags):
    """Why something is a landmark, or nothing. A mast with floodlights is none, and neither is a mast for telephones."""
    if tags.get('tower:type') in ('lighting', 'communication') and not tags.get('historic'):
        return ''
    if kind in ('cave_entrance', 'waterfall', 'arch', 'ski_jump'):
        return kind
    if tags.get('summit:cross') == 'yes':
        return 'summit cross'
    if tags.get('building') in ('church', 'chapel', 'cathedral', 'castle', 'observatory', 'tower'):
        return tags['building']
    if tags.get('man_made') in ('tower', 'cross', 'obelisk', 'cairn', 'observatory', 'lighthouse', 'windmill'):
        return tags['man_made']
    if tags.get('tourism') in ('artwork', 'attraction'):
        return tags.get('artwork_type') or tags['tourism']
    return tags.get('historic') or ''


def show():
    found = []
    for theme, kind in (('base', 'infrastructure'), ('base', 'land'), ('buildings', 'building')):
        for name, sort, tags, shape in rows(theme, kind, BASE if theme == 'base' else ['names', 'class', 'geometry']):
            if theme == 'buildings' and sort in ('church', 'chapel', 'cathedral', 'castle', 'tower'):
                tags.setdefault('building', sort)
            why = worth(sort, tags)
            if not why or shape.geom_type.endswith('LineString'):
                continue
            q = place([shape.centroid.coords[0]])
            if inside(q)[0]:
                found.append((why, name, *q[0].round().astype(int).tolist(), tags.get('description', '')[:80]))
    for why, name, x, z, more in sorted(found):
        print(f'{why:16} {name[:44]:44} x: {x}, z: {z}  {more}')


def meet(a, b):
    """The places where two lines cross."""
    out, u = [], np.diff(a, axis=0)
    for c, d in zip(b, b[1:]):
        v = d - c
        den = u[:, 0] * v[1] - u[:, 1] * v[0]
        den = np.where(den == 0, 1e-9, den)
        s = ((c[0] - a[:-1, 0]) * v[1] - (c[1] - a[:-1, 1]) * v[0]) / den
        t = ((c[0] - a[:-1, 0]) * u[:, 1] - (c[1] - a[:-1, 1]) * u[:, 0]) / den
        out += [a[i] + u[i] * s[i] for i in np.flatnonzero((s >= 0) & (s < 1) & (t >= 0) & (t < 1))]
    return out


def walls(wanted):
    lines, stiles = [], []
    for name, sort, _, shape in rows('base', 'infrastructure', BASE):
        if sort == 'stile' and shape.geom_type == 'Point':
            stiles.append(place([shape.coords[0]])[0])
        if name == wanted and sort == 'wall':
            lines += [place(g.coords) for g in getattr(shape, 'geoms', [shape])]
    # The map cuts a wall into pieces. Those that touch are one line.
    joined = True
    while joined:
        joined = False
        for i, a in enumerate(lines):
            for j, b in enumerate(lines):
                if i == j:
                    continue
                way = next((w for w in (b, b[::-1]) if math.dist(a[-1], w[0]) < 1), None)
                if way is None:
                    way = next((w for w in (b, b[::-1]) if math.dist(a[0], w[0]) < 1), None)
                    if way is None:
                        continue
                    a = a[::-1]
                lines = [l for k, l in enumerate(lines) if k not in (i, j)] + [np.vstack([a, way[1:]])]
                joined = True
                break
            if joined:
                break
    out, drifts = [], []
    ways = [np.array(r['points'])[:, :2] for r in MAP['runs'] + MAP.get('downs', [])]
    for q in lines:
        # Every corner stays where it is, and there are points between them.
        p = [q[0]]
        for a, b in zip(q, q[1:]):
            n = max(1, round(math.dist(a, b) / STEP))
            p += [a + (b - a) * k / n for k in range(1, n + 1)]
        p = np.array(p)
        ok = inside(p)
        for a in np.flatnonzero(ok & ~np.r_[False, ok[:-1]]):
            b = a + int(np.argmin(np.r_[ok[a:], False]))
            if b - a > 1:
                out.append(p[a:b])
        drifts += [d for w in ways for d in meet(q, w) if inside(np.array([d]))[0]]
    near = lambda s: min(float(np.hypot(*(l - s).T).min()) for l in out)
    stiles = [s for s in stiles if inside(np.array([s]))[0] and near(s) < 8]
    flat = lambda q: [round(float(v), 1) for v in np.asarray(q).ravel()]
    (PUBLIC / NAME / 'walls.json').write_text(
        json.dumps(dict(open=OPEN, walls=[dict(name=wanted, points=flat(l)) for l in out], drifts=flat(drifts), stiles=flat(stiles)), separators=(',', ':'))
    )
    long = sum(float(np.hypot(*np.diff(l, axis=0).T).sum()) for l in out)
    print(f'{wanted}: {long / 1000:.1f} km in {len(out)} lines, {len(drifts)} drifts, {len(stiles)} stiles')


show() if sys.argv[1] == 'list' else walls(sys.argv[3])
