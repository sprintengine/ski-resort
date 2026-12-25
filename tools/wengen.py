"""Makes the ground of Wengen from open data, and writes it to public/wengen.

Run it with: python3 -I tools/wengen.py <folder> [report.txt]
It needs numpy, scipy and Pillow. The folder holds
  tiles/<E>-<N>.tif   swissALTI3D at 2 m, a square kilometre each, named after the kilometres of its south-west corner
  osm.json            runs, lifts and railways, from Overpass, with `out geom`
  mountain/osm/       wood.json (natural=wood and landuse=forest), build.json (building=*) and pistes.json (the relations of
                      piste:type=downhill), from Overpass, with `out geom`

In the game x is east and z is south, in metres from the middle of the square, and heights are metres above BASE.
"""
import collections
import json
import math
import sys
import zlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, map_coordinates, median_filter

DATA = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'public' / 'wengen'
N, CELL, BASE = 2400, 2, 800
EAST, NORTH = 2636600, 1162700  # the north-west corner of the square
MIDDLE = (EAST + N + 1, NORTH - N - 1)  # the pixel in the middle, which is where x and z are 0
FAR = dict(east=2634000, north=1165000, w=650, h=700, cell=20)
EDGE = 2370  # nothing that people ski on goes further out than this
STEP = 1.5  # metres between two points of a run
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def place(lat, lon):
    """Swiss coordinates from latitude and longitude, by the formula that swisstopo publishes, and then those of the game."""
    p, l = (lat * 3600 - 169028.66) / 1e4, (lon * 3600 - 26782.5) / 1e4
    e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l**3
    n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p**3
    return e - MIDDLE[0], MIDDLE[1] - n


line_of = lambda geometry: np.array([place(g['lat'], g['lon']) for g in geometry])
read = lambda name: json.load(open(DATA / name))['elements']


def tiles(east, north, w, h):
    """The survey for w by h kilometres, from its north-west corner in kilometres."""
    out = np.full((h * 500, w * 500), np.nan, 'f4')
    for j in range(h):
        for i in range(w):
            f = DATA / 'tiles' / f'{east + i}-{north - 1 - j}.tif'
            if f.exists():
                a = np.asarray(Image.open(f), 'f4')
                out[j * 500 : j * 500 + 500, i * 500 : i * 500 + 500] = np.where(a < -100, np.nan, a)
    return out


# ---------- the survey ----------
whole = tiles(2634, 1165, 13, 14)
r, c = (1165000 - NORTH) // 2, (EAST - 2634000) // 2
H0 = whole[r : r + N, c : c + N].astype('f8') - BASE
assert not np.isnan(H0).any(), 'a tile is missing'
whole = np.where(np.isnan(whole), np.nanmin(whole), whole) - BASE
k = FAR['cell'] // 2
far = whole.reshape(FAR['h'], k, FAR['w'], k).mean((1, 3))


def at(H, x, z):
    return map_coordinates(H, [np.asarray(z) / CELL + N / 2, np.asarray(x) / CELL + N / 2], order=1, mode='nearest')


def ground(x, z):
    """The survey anywhere, also outside the square."""
    e, n = np.asarray(x) + MIDDLE[0], MIDDLE[1] - np.asarray(z)
    spots = [np.atleast_1d(1165000 - n - 1) / 2, np.atleast_1d(e - 2634000 - 1) / 2]
    return map_coordinates(whole, spots, order=1, mode='nearest')


# Snow fills the small hollows of summer ground. Steep rock holds no snow, so it stays as it is.
soft = gaussian_filter(H0, 1.5)
gz, gx = np.gradient(soft, CELL)
steep = np.degrees(np.arctan(np.hypot(gx, gz)))
H = H0 + (soft - H0) * (1 - smooth(36, 46, steep))


# ---------- the runs ----------
def paint(size, cell, corner, shapes):
    """Fills polygons on a grid. Each shape is (outers, inners)."""
    im = Image.new('L', size)
    d = ImageDraw.Draw(im)
    for outers, inners in shapes:
        for rings, v in ((outers, 1), (inners, 0)):
            for q in rings:
                if len(q) > 2:
                    d.polygon([((x - corner[0]) / cell, (z - corner[1]) / cell) for x, z in q], fill=v)
    return np.asarray(im) > 0


def rings(parts):
    """Joins the ways of a relation into closed rings."""
    parts, out = [list(map(tuple, p)) for p in parts], []
    while parts:
        q = parts.pop()
        while q[0] != q[-1]:
            for i, p in enumerate(parts):
                if p[0] == q[-1] or p[-1] == q[-1]:
                    q += (p if p[0] == q[-1] else p[::-1])[1:]
                    parts.pop(i)
                    break
            else:
                break
        out.append(q)
    return out


def shapes(elements):
    for e in elements:
        if e['type'] == 'relation' and e.get('members'):
            of = lambda role: rings([line_of(m['geometry']) for m in e['members'] if m.get('role') == role and 'geometry' in m])
            yield of('outer'), of('inner')
        elif 'geometry' in e:
            yield [line_of(e['geometry'])], []


osm = read('osm.json')
tag = lambda e, *names: next((e['tags'][n] for n in names if e.get('tags', {}).get(n)), '')
downhill = [e for e in osm if tag(e, 'piste:type') == 'downhill' and e['type'] == 'way']
corner = (-N - 1, -N - 1)
groomed = paint((N, N), CELL, corner, shapes([e for e in downhill if tag(e, 'area') == 'yes'] + read('mountain/osm/pistes.json')))

COLOUR = {'novice': 'green', 'easy': 'blue', 'intermediate': 'red', 'advanced': 'black'}
ways = []
for e in downhill:
    title = tag(e, 'piste:name', 'name')
    if tag(e, 'area') == 'yes' or tag(e, 'piste:difficulty') not in COLOUR or 'stillgelegt' in title:
        continue  # areas only say how wide a run is, and nobody marks or grooms the freeride lines
    q = line_of(e['geometry'])
    if len(q) < 2 or np.hypot(*np.diff(q, axis=0).T).sum() < 12:
        continue
    y = ground(*q.T)
    if y[0] < y[-1] - 3:
        q = q[::-1]
    title = title.replace('Weltcup-Abfahrt', '').replace('Weltcup ', '').strip()
    if title.startswith('Speedcheck') or title.isdigit():
        title = ''
    ways.append(
        dict(
            no=tag(e, 'piste:ref', 'ref', 'piste:number'),
            title=title,
            colour=COLOUR[tag(e, 'piste:difficulty')],
            q=q,
            under=[q] if tag(e, 'tunnel') or tag(e, 'bridge') else [],
        )
    )
# OpenStreetMap splits a run wherever something about it changes. The pieces that have the same number and touch are one run.
length = lambda q: float(np.hypot(*np.diff(q, axis=0).T).sum())


def join(ways):
    while True:
        best = None
        for a in ways:
            for b in ways:
                if a is b or a['no'] != b['no'] or not a['no']:
                    continue
                gap = math.dist(a['q'][-1], b['q'][0])
                if gap < 12:
                    u, v = a['q'][-1] - a['q'][max(-4, -len(a['q']))], b['q'][min(3, len(b['q']) - 1)] - b['q'][0]
                    turn = abs(math.atan2(u[0] * v[1] - u[1] * v[0], u @ v))
                    if best is None or gap + turn * 10 < best[0]:
                        best = gap + turn * 10, a, b
        if best is None:
            return ways
        _, a, b = best
        names = [a['title'], b['title']]
        if all(' - ' in n for n in names):
            title = names[0].split(' - ')[0] + ' - ' + names[1].split(' - ')[-1]
        else:
            title = max(names, key=len)
        longer = max(a, b, key=lambda r: length(r['q']))
        one = dict(no=a['no'], title=title, colour=longer['colour'], q=np.vstack([a['q'], b['q'][1:]]), under=a['under'] + b['under'])
        ways = [r for r in ways if r is not a and r is not b] + [one]


def resample(q, step):
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
    keep = np.concatenate([[True], np.diff(d) > 1e-6])
    n = max(2, round(d[-1] / step) + 1)
    return np.column_stack([np.interp(np.linspace(0, d[-1], n), d[keep], q[keep, i]) for i in (0, 1)])


runs = []
for w in join(ways):
    p = resample(w['q'], STEP)
    ends = p[[0, -1]].copy()
    p = np.column_stack([gaussian_filter1d(p[:, i], 4, mode='nearest') for i in (0, 1)])
    p[[0, -1]] = ends
    inside = np.abs(p).max(1) < EDGE
    # Only the part that lies in the square is kept, and that may be more than one part.
    cuts = np.flatnonzero(np.diff(np.concatenate([[0], inside, [0]]).astype(int)))
    for a, b in zip(cuts[::2], cuts[1::2]):
        if (b - a) * STEP > 12:
            runs.append({**w, 'p': p[a:b]})
runs.sort(key=lambda r: (int(''.join(filter(str.isdigit, r['no'])) or 999), r['no'], -len(r['p'])))


def tangents(p):
    t = np.gradient(p, axis=0)
    return t / np.maximum(np.hypot(*t.T), 1e-9)[:, None]


for run in runs:
    # Half the width, from the shape that the map gives the run, or what is usual for one that has none.
    p, t = run['p'], tangents(run['p'])
    half = np.zeros((2, len(p)))
    for s, side in enumerate((-1, 1)):
        open_ = np.ones(len(p), bool)
        for m in range(1, 17):
            x, z = p[:, 0] - side * t[:, 1] * m, p[:, 1] + side * t[:, 0] * m
            i, j = np.clip(np.round(np.array([z, x]) / CELL + N / 2).astype(int), 0, N - 1)
            open_ &= groomed[i, j]
            half[s] += open_
    usual = 5.5 if run['no'] in ('36', '37') else 7 if run['colour'] == 'blue' else 8
    wide = np.where(half.sum(0) > 6, half.mean(0), usual)
    run['wide'] = np.clip(gaussian_filter1d(median_filter(wide, 21, mode='nearest'), 12, mode='nearest'), 5, 14)

# ---------- grooming ----------
# The height of a run along its middle: the survey without the bumps that are only a few metres long.
for run in runs:
    p = run['p']
    y = ground(*p.T)
    for q in run['under']:
        # Where the run goes under or over the railway, the survey shows the embankment, or the cutting, and not the run.
        d = np.min(np.hypot(p[:, None, 0] - resample(q, 2)[None, :, 0], p[:, None, 1] - resample(q, 2)[None, :, 1]), 1)
        hit = np.flatnonzero(d < 12)
        if len(hit):
            a, b = max(hit[0] - 6, 0), min(hit[-1] + 6, len(p) - 1)
            y[a : b + 1] = np.linspace(y[a], y[b], b - a + 1)
    run['y'] = gaussian_filter1d(y, 5, mode='nearest')
    run['far'] = np.arange(len(p)) * length(p) / (len(p) - 1)


def groom(H):
    """Every spot by a run gets the height of the run beside it, and nearer points count for much more, so that runs that meet
    or wind back beside themselves flow into each other. Beyond the edge the snow is cut or banked until it meets the hill."""
    top, all_, off = np.zeros((N, N)), np.zeros((N, N)), np.full((N, N), 99.0)
    R = 20
    a, b = np.mgrid[-R : R + 1, -R : R + 1]
    for run in runs:
        for (x, z), y, w in zip(run['p'], run['y'], run['wide']):
            i, j = round(z / CELL + N / 2), round(x / CELL + N / 2)
            i0, i1, j0, j1 = max(i - R, 0), min(i + R + 1, N), max(j - R, 0), min(j + R + 1, N)
            s = np.s_[i0 - i + R : i1 - i + R, j0 - j + R : j1 - j + R]
            d2 = ((a[s] + i - N / 2) * CELL - z) ** 2 + ((b[s] + j - N / 2) * CELL - x) ** 2
            near = 1 / (4 + d2) ** 2
            top[i0:i1, j0:j1] += near * y
            all_[i0:i1, j0:j1] += near
            off[i0:i1, j0:j1] = np.minimum(off[i0:i1, j0:j1], np.sqrt(d2) - w)
    level = np.divide(top, all_, out=H.copy(), where=all_ > 0)
    bank = np.clip(np.abs(level - H) * 1.7, 5, 24)
    out = H + (level - H) * (1 - smooth(0, bank, off - 1))
    seam = gaussian_filter(out, 0.7)
    return out + (seam - out) * (1 - smooth(0, 10, off)), off


H, off = groom(H)

# ---------- lifts, railways and buildings ----------
clean = lambda q, digits=1: [[round(float(v), digits) for v in p] for p in q]
with_heights = lambda q: clean(np.column_stack([q[:, 0], ground(*q.T), q[:, 1]]))
KINDS = {'chair_lift': 'chair', 'cable_car': 'cable car', 'gondola': 'gondola', 't-bar': 't-bar', 'platter': 'platter'}
lifts = []
for e in osm:
    kind = KINDS.get(tag(e, 'aerialway'))
    if e['type'] != 'way' or not kind or tag(e, 'planned'):
        continue
    q = line_of(e['geometry'])
    if (np.abs(q).max(1) < N).any():
        if ground(*q[0])[0] > ground(*q[-1])[0]:
            q = q[::-1]
        lift = dict(kind=kind, name=tag(e, 'name'), p=with_heights(q))
        for key, name in (('seats', 'aerialway:occupancy'), ('minutes', 'aerialway:duration')):
            if tag(e, name):
                lift[key] = float(tag(e, name))
        if tag(e, 'disused:aerialway'):
            lift['closed'] = True
        lifts.append(lift)

tracks = [line_of(e['geometry']) for e in osm if tag(e, 'railway') == 'narrow_gauge' and not tag(e, 'service') and e['type'] == 'way']
rail = []
for q in tracks:
    if (np.abs(q).max(1) < N).any():
        rail.append(q)
merged = True
while merged:
    merged = False
    for i, a in enumerate(rail):
        for j, b in enumerate(rail):
            if i < j:
                for u in (a, a[::-1]):
                    for v in (b, b[::-1]):
                        if not merged and math.dist(u[-1], v[0]) < 0.5:
                            rail = [q for k, q in enumerate(rail) if k not in (i, j)] + [np.vstack([u, v[1:]])]
                            merged = True
            if merged:
                break
        if merged:
            break
rail.sort(key=length, reverse=True)

houses = []
for e in read('mountain/osm/build.json'):
    q = line_of(e['geometry'])
    if np.abs(q).max() > EDGE or tag(e, 'location') == 'underground':
        continue
    # The smallest box round the footprint, which always lies along one of its walls.
    best = None
    for u in np.diff(q, axis=0):
        a = math.atan2(-u[1], u[0])
        c_, s_ = math.cos(a), math.sin(a)
        m = np.column_stack([q[:, 0] * c_ - q[:, 1] * s_, q[:, 0] * s_ + q[:, 1] * c_])
        lo, hi = m.min(0), m.max(0)
        size = hi - lo
        if best is None or size.prod() < best[0]:
            mid = (lo + hi) / 2
            best = size.prod(), mid[0] * c_ + mid[1] * s_, -mid[0] * s_ + mid[1] * c_, *size, a
    if best[0] > 12:
        houses.append(clean([best[1:]], 2)[0])

# ---------- the forest ----------
wood = list(shapes(read('mountain/osm/wood.json')))
trees_ok = paint((N, N), CELL, corner, wood)
far_wood = paint((FAR['w'], FAR['h']), FAR['cell'], (FAR['east'] - MIDDLE[0], MIDDLE[1] - FAR['north']), wood)
keep_off = Image.new('L', (N, N))
pen = ImageDraw.Draw(keep_off)
cell = lambda q: [(x / CELL + N / 2, z / CELL + N / 2) for x, z in q]
for l in lifts:
    if l['kind'] != 'cable car' and l['name'] != 'Eiger Express':
        pen.line(cell([(p[0], p[2]) for p in l['p']]), fill=1, width=8)
for q in rail:
    pen.line(cell(q), fill=1, width=6)
for x, z, w, d, a in houses:
    pen.ellipse([*cell([(x - w / 2 - 4, z - d / 2 - 4)])[0], *cell([(x + w / 2 + 4, z + d / 2 + 4)])[0]], fill=1)
trees_ok = trees_ok & (np.asarray(keep_off) == 0) & (off > 4) & (steep < 50)
dice = np.random.default_rng(7)
trees, SPACE = [], 11.5
for z in np.arange(-EDGE, EDGE, SPACE):
    for x in np.arange(-EDGE, EDGE, SPACE):
        u, v = x + dice.random() * SPACE, z + dice.random() * SPACE
        i, j = round(v / CELL + N / 2), round(u / CELL + N / 2)
        if trees_ok[i, j]:
            trees.append((round(u * 10), round(v * 10)))

# ---------- what is shipped ----------
OUT.mkdir(exist_ok=True)


def pack(H, unit, name):
    """Heights as whole units. Each one is stored as how far it is from what its three neighbours make you expect, the low
    bytes of all of them first and then the high ones, squeezed with deflate, which browsers can unpack by themselves."""
    q = np.round(H / unit).astype('i8')
    p = np.pad(q, ((1, 0), (1, 0)))
    d = p[1:, 1:] - p[:-1, 1:] - p[1:, :-1] + p[:-1, :-1]
    v = ((d << 1) ^ (d >> 63)).astype('u8')
    assert v.max() < 65536, name
    z = zlib.compressobj(9, zlib.DEFLATED, -15)
    b = z.compress((v & 255).astype('u1').tobytes() + (v >> 8).astype('u1').tobytes()) + z.flush()
    (OUT / name).write_bytes(b)
    print(name, len(b))


pack(H, 0.05, 'ground.bin')
pack(far, 0.5, 'far.bin')
shipped = np.round(H / 0.05) * 0.05
bits = zlib.compressobj(9, zlib.DEFLATED, -15)
(OUT / 'wood.bin').write_bytes(bits.compress(np.packbits(far_wood).tobytes()) + bits.flush())
bits = zlib.compressobj(9, zlib.DEFLATED, -15)
(OUT / 'trees.bin').write_bytes(bits.compress(np.array(trees, '<i2').T.tobytes()) + bits.flush())
every = round(9 / STEP)
kept = lambda n: np.unique(np.append(np.arange(0, n - every // 2, every), n - 1))
data = dict(
    runs=[
        dict(no=r['no'], title=r['title'], colour=r['colour'], p=clean(np.column_stack([r['p'], r['wide']])[kept(len(r['p']))]))
        for r in runs
    ],
    lifts=lifts,
    rail=[with_heights(q) for q in rail if length(q) > 200],
    houses=houses,
)
(OUT / 'map.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
for f in ('wood.bin', 'trees.bin', 'map.json'):
    print(f, (OUT / f).stat().st_size)
print(len(runs), 'runs,', len(trees), 'trees,', len(houses), 'houses,', len(lifts), 'lifts, rail', [round(length(q)) for q in rail])
print('heights', round(H.min() + BASE), 'to', round(H.max() + BASE), ' forest', round(trees_ok.mean() * (N * CELL / 1000) ** 2, 2), 'km2')

# ---------- how steep the runs are, against the survey ----------
lines = [f'{"run":<44}{"metres":>7}{"drop":>6}{"steepest 40 m":>18}{"differs by":>22}', ' ' * 57 + 'survey  shipped   usual  most  over 1.5']
for r in runs:
    n = round(40 / STEP)
    if r['far'][-1] <= 300:
        continue
    a, b = ground(*r['p'].T), at(shipped, *r['p'].T)
    s = [np.degrees(np.arctan((h[:-n] - h[n:]) / (n * STEP))) for h in (a, b)]
    d = np.abs(s[0] - s[1])
    name = f"{r['no']} {r['title']} ({r['colour']})"
    lines.append(
        f'{name:<44}{r["far"][-1]:7.0f}{b[0] - b[-1]:6.0f}{s[0].max():11.1f}{s[1].max():9.1f}{np.median(d):8.2f}{d.max():6.1f}{(d > 1.5).mean():9.1%}'
        + (f'  worst at {r["p"][d.argmax()].round().tolist()}' if d.max() > 1.5 else '')
    )
print('\n'.join(lines))
if len(sys.argv) > 2:
    Path(sys.argv[2]).write_text('\n'.join(lines))
    np.save(Path(sys.argv[2]).with_suffix('.npy'), np.stack([H0, shipped, off]).astype('f4'))
