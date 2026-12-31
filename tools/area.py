"""Makes the ground of a ski area from open data. tools/README.md says how to use it:
python3 -I tools/area.py fetch <area> <folder>
python3 -I tools/area.py make <area> <folder> [where to put it]
python3 -I tools/area.py buildings <area> <folder>"""
import http.client
import io
import json
import math
import re
import runpy
import struct
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import RectBivariateSpline
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, gaussian_filter1d, grey_closing, label, map_coordinates, median_filter, minimum_filter1d
from scipy.optimize import linprog
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # python -I looks nowhere else
import canopy

if len(sys.argv) < 4 or sys.argv[1] not in ('fetch', 'make', 'buildings'):
    sys.exit(__doc__)
TASK, NAME, DATA = sys.argv[1], sys.argv[2], Path(sys.argv[3])
OUT = Path(sys.argv[4]) if len(sys.argv) > 4 else HERE.parent / 'public' / NAME
WORK = DATA / 'work'
# Everything that an area can say about itself in tools/areas/<area>.py. The ones that are None have to be there.
SETTINGS = dict(
    grid=None,  # the coordinate system and the survey, from GRIDS below
    middle=None,  # east and north of the place where x and z are 0. Both are odd, so that the heights of the game are pixels of the survey
    base=1200,  # metres above the sea at which the game has its zero
    columns=None,  # how many chunks there are from west to east, counted from column 0
    rows=None,  # and from north to south
    first=0,  # the first column. A map that grows to the west gets columns before 0, so that no chunk changes its name
    deep=None,  # how many rows those columns have, if it is not all of them
    rim=(8192, 8192, 8192, 8192),  # metres of land round the map that can only be seen, to the west, north, east and south
    railways=[],  # see trace_rail
    stations={},  # better names for stations: the one on the map, and the one to show. A station without a name is left out
    lodges=[],  # houses that the game makes up, because every summit wants one: 'lookout' or 'chalet', x and z
    not_groomed=(),  # words in the names of runs that are closed for good or that nobody grooms
    forget=(),  # words to take out of the names of runs, such as races and sponsors
    wild=(),  # how hard the runs are, as the map says it, that count only if it also says that they are groomed, such as 'expert'
    renamed={},  # other names for runs, lifts and places that are called after a business, a race or a brand, by the one on the map
    renumbered={},  # the number and the name to show for a run, by both of them on the map, where they say the same thing twice
    renamed_runs={},  # the same for runs alone, where a lift keeps the name
    nameless=(),  # how the names begin that are none, such as those of timed stretches
    widths={},  # metres from the middle of a run to its edge where the map has no shape for it, by the number of the run
    left_out=(),  # names of lifts to leave out, or where one of their ends is, as (x, z), or both, as (x, z, x, z)
    working=(),  # names of lifts to build although the map says that they are shut for now, such as one that is being renewed
    no_pylon=(),  # where the map has a pylon in the middle of a run, as (x, z). The ones beside it carry the rope, or a new one does
    more_lifts={},  # other kinds of lift on the map, and what the game builds for them, such as {'drag_lift': 'drag'}
    tallest={},  # metres that the pylons of a lift may be tall, by its name, where they have to be taller than those of others
    moved={},  # where the low and the top end of a lift go, as (x, z) or None, by its name, or by (kind, name) where two lifts have the same, or by where its low end is on the map, as (x, z), and its top end too, as (x, z, x, z), where two begin together: lifts that share a house need one each in the game
    wings=(-1e9, 1e9),  # between which two places from west to east a big building is cut into its wings
    flat=(),  # the places where flat roofs are usual: the latitude and longitude of each, how many metres it goes, and how usual they are, from 0 to 1
    source='overpass',  # where to ask for the map: the servers of OpenStreetMap, or 'overture' for the copy that Overture Maps keeps
    backcountry=True,  # whether runs count that the map calls backcountry, which means that nobody grooms them
    tree_line=2100,  # metres above the sea where the last trees stand, if the trees come from satellites
    pits=None,  # metres. Narrow holes in the survey that are deeper than this are mistakes, and are filled
    ice=2900,  # metres above the sea where the glaciers begin, in the land round the map
    canopy=None,  # the EPSG number of the grid, such as 'EPSG:25832', to plant the trees where satellites have seen them
    grove=5,  # how many trees at most to keep of each 24 m square of a closed wood. Fewer where the woods go on for miles
    canopy_off=(0, 0),  # metres to move those trees to the east and to the south, so that the fewest of them stand on roads and houses
    begins={},  # metres to leave out at the top of a run that no lift goes to any more, by where it begins on the map
    relief={},  # what tools/relief.js needs: see for_the_model
    pictures=None,  # what tools/scenery.py tells the leafy trees by
    sea=False,  # whether a part of the map is the sea, which is wherever the survey is no higher than that
    steepest=None,  # degrees over 8 m that a run may be steep. The groomers dig deeper where it is steeper, and a run where that is not enough is left out
    shortest=0,  # metres. Lifts that are shorter than this are ropes for children, and are left out
    no_run=(),  # where the runs begin that are left out for another reason, as (x, z)
    broken=(),  # where a run cannot be passed, as (x, z): it ends a little before that, and what is left of it begins a little after
    rough=False,  # whether the survey is so coarse that small bumps and crags have to be made up between its heights
    summits={},  # metres above the sea of the summits that the survey has too low, by their latitude and longitude. (metres, 300) lifts the whole top of a mountain, up to a few hundred metres from its summit, and (metres, 300, (60, 180)) into a pyramid whose ridges run that many degrees from the north
    streams=False,  # whether to write the rivers and the streams as well, which tools/scenery.py does better where it can
    titles={},  # what to call a summit, a pass or a village, by its name on the map, which may be in another writing. None leaves it out
    more_places=[],  # and others that are not on the map: the name, 'peak', 'saddle' or 'hamlet', the latitude and the longitude
    more_runs={},  # runs that the map has not got, where everybody skis all the same: like `downs`, but they are groomed
    downs={},  # ways down a mountain that nobody grooms: the name of each, how hard it is (blue, red or black) and the places that it goes by, as latitude and longitude
    eased=None,  # degrees. Snow fills what is steeper than this on the ways down, and covers the crags there. People fall where it is steeper than 50
    bare=None,  # the days on which tools/bare.py looks at the mountain from above, to see where it is rock and where snow lies
    start=None,  # the name of a place to begin, and the number of the run that goes from there
)
A = runpy.run_path(str(HERE / 'areas' / f'{NAME}.py'))
A = {k: v for k, v in A.items() if not k.startswith('__')}
assert not A.keys() - SETTINGS.keys(), f'no such settings: {A.keys() - SETTINGS.keys()}'
A = SimpleNamespace(**{**SETTINGS, **A})
BASE, MIDDLE = A.base, A.middle
SIZE, CELL, COLUMNS, ROWS, EDGE = 512, 2, A.columns, A.rows, 4
WEST, NORTH = -COLUMNS * SIZE // 2, -ROWS * SIZE // 2  # where column 0 and row 0 begin
FIRST, DEEP = A.first, ROWS if A.deep is None else A.deep
LEFT, WIDE = WEST + FIRST * SIZE, (COLUMNS - FIRST) * SIZE  # the west edge of the map, and how far it is to the east edge
# The squares of a kilometre that the survey has to cover: the most western and northern one, and how many there are each way.
E0, N0 = (MIDDLE[0] + LEFT) // 1000, (MIDDLE[1] - NORTH) // 1000
TILES, DOWN = (MIDDLE[0] - WEST) // 1000 - E0 + 1, N0 - (MIDDLE[1] + NORTH) // 1000 + 1
# The survey has a few more pixels than the map on every side. Pixel (0, 0) of it stands at (X0, Z0).
W, H_, X0, Z0 = TILES * 500, DOWN * 500, E0 * 1000 + 1 - MIDDLE[0], MIDDLE[1] - (N0 * 1000 + 999)
assert min(LEFT - X0, NORTH - Z0, X0 + W * CELL + WEST, Z0 + H_ * CELL + NORTH) >= 16, 'the map comes too near to the edge of the squares: move the middle'
assert (LEFT - X0) % CELL == (NORTH - Z0) % CELL == 0, 'both numbers of the middle have to be odd'
STEP = 1.5  # metres between two points of a run while it is being groomed
DIG = 3  # metres that a groomer cuts or fills before the run starts to tilt with the hill
SNOW, PISTE, FOREST, ROCK, WATER, BUILDING, ROAD, RAIL, SCREE, GLACIER = range(10)
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
length = lambda q: float(np.hypot(*np.diff(q, axis=0).T).sum())


# ---------- coordinate systems and surveys ----------
# Each country has its own of both. A grid says how to get from latitude and longitude to metres east and north, and back, where
# to fetch the survey, and how to read a square kilometre of it. For another country, add another class here and name it in GRIDS.
class Swiss:
    """LV95 and swissALTI3D, by swisstopo."""

    def to(lat, lon):
        """East and north, by the formula that swisstopo publishes. It takes numbers or arrays."""
        p, l = (lat * 3600 - 169028.66) / 1e4, (lon * 3600 - 26782.5) / 1e4
        e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l**3
        n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p**3
        return e, n

    def back(e, n):
        """Latitude and longitude, by the formula that swisstopo publishes."""
        y, x = (e - 2600000) / 1e6, (n - 1200000) / 1e6
        lon = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y**3
        lat = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.0140 * x**3
        return lat * 100 / 36, lon * 100 / 36

    def files(e, n):
        """The name of the file of a square kilometre, and the addresses where it may be. The survey of each year has its own."""
        at = 'https://data.geo.admin.ch/ch.swisstopo.swissalti3d/swissalti3d_{0}_{1}-{2}/swissalti3d_{0}_{1}-{2}_2_2056_5728.tif'
        return f'{e}-{n}.tif', [at.format(year, e, n) for year in range(2026, 2016, -1)]

    def tile(folder, e, n):
        """The heights above the sea of the square kilometre whose south-west corner is at e and n (in km): 500 rows from north to
        south of 500 heights from west to east. The first one stands 1 m from the west edge and 1 m from the north edge."""
        return np.asarray(Image.open(folder / f'{e}-{n}.tif'), 'f4')


class Utm:
    """UTM, which is good to a metre or two everywhere, with the heights of Mapterhorn. That collects the surveys that countries
    give away, such as the one of Austria with a height every metre, and keeps them as pictures in a public bucket. Its page says which
    survey it has where, and each of them wants to be named: https://mapterhorn.com/attribution"""

    zone = 32
    source = 'https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/mapterhorn/mapterhorn/6-{}-{}.pmtiles'
    zoom = 16  # pictures of 512 x 512 heights that stand about 0.8 m apart in the Alps

    # The series of Krueger for the ellipsoid GRS80, with the numbers in kilometres.
    n = 1 / 298.257222101 / (2 - 1 / 298.257222101)
    a = 6378.137 / (1 + n) * (1 + n**2 / 4 + n**4 / 64)
    up = n / 2 - 2 * n**2 / 3 + 5 * n**3 / 16, 13 * n**2 / 48 - 3 * n**3 / 5, 61 * n**3 / 240
    down = n / 2 - 2 * n**2 / 3 + 37 * n**3 / 96, n**2 / 48 + n**3 / 15, 17 * n**3 / 480
    round_ = 2 * n - 2 * n**2 / 3 - 2 * n**3, 7 * n**2 / 3 - 8 * n**3 / 5, 56 * n**3 / 15

    def to(lat, lon):
        U, p, l = Utm, np.radians(lat), np.radians(np.asarray(lon) - (Utm.zone * 6 - 183))
        k = 2 * math.sqrt(U.n) / (1 + U.n)
        t = np.sinh(np.arctanh(np.sin(p)) - k * np.arctanh(k * np.sin(p)))
        x, y = np.arctan2(t, np.cos(l)), np.arctanh(np.sin(l) / np.sqrt(1 + t * t))
        e = y + sum(c * np.cos(2 * j * x) * np.sinh(2 * j * y) for j, c in enumerate(U.up, 1))
        n = x + sum(c * np.sin(2 * j * x) * np.cosh(2 * j * y) for j, c in enumerate(U.up, 1))
        return 500000 + 999.6 * U.a * e, 999.6 * U.a * n

    def back(e, n):
        U, x, y = Utm, np.asarray(n) / (999.6 * Utm.a), (np.asarray(e) - 500000) / (999.6 * Utm.a)
        u = x - sum(c * np.sin(2 * j * x) * np.cosh(2 * j * y) for j, c in enumerate(U.down, 1))
        v = y - sum(c * np.cos(2 * j * x) * np.sinh(2 * j * y) for j, c in enumerate(U.down, 1))
        c = np.arcsin(np.sin(u) / np.cosh(v))
        lat = c + sum(d * np.sin(2 * j * c) for j, d in enumerate(U.round_, 1))
        return np.degrees(lat), U.zone * 6 - 183 + np.degrees(np.arctan2(np.sinh(v), np.cos(u)))

    @lru_cache(None)
    def archive(x, y):
        """One of the files of the bucket. It is hundreds of gigabytes, so only the pieces that are needed are read."""
        from pmtiles.reader import Reader

        url = Utm.source.format(x, y)

        @lru_cache(64)
        def get(start, size):
            ask = urllib.request.Request(url, headers={'Range': f'bytes={start}-{start + size - 1}'})
            for last in (False, False, False, True):
                try:
                    with urllib.request.urlopen(ask, timeout=60) as r:
                        return r.read()
                except (http.client.HTTPException, urllib.error.URLError, TimeoutError, ConnectionError):
                    if last:
                        raise
                    time.sleep(2)

        return Reader(get)

    @lru_cache(400)
    def picture(x, y, up=0):
        """The heights of one picture. Where a country has no survey so fine, a part of a coarser picture stands for it, and at last the Copernicus model."""
        zoom = Utm.zoom - up
        data = Utm.archive(x >> zoom - 6, y >> zoom - 6).get(zoom, x, y)
        if data:
            r, g, b = np.asarray(Image.open(io.BytesIO(data)).convert('RGB'), 'f4').transpose(2, 0, 1)
            return r * 256 + g + b / 256 - 32768
        side = 512 << zoom
        if zoom > 13:
            whole = Utm.picture(x >> 1, y >> 1, up + 1)
            i, j = np.mgrid[:512, :512] / 2 - 0.25
            return map_coordinates(whole, [i + 256 * (y & 1), j + 256 * (x & 1)], order=1, mode='nearest')
        Utm.coarse.add((x, y))
        u, v = np.meshgrid(x * 512 + np.arange(512) + 0.5, y * 512 + np.arange(512) + 0.5)
        return model_at(np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * v / side)))), u / side * 360 - 180)

    coarse = set()  # the pictures that had to come from the Copernicus model

    def fetch(e, n, to):
        """Puts together a square kilometre, with a height every 2 m that is the mean of the ones round it."""
        east, north = np.meshgrid(e * 1000 + 1 + np.arange(500) * 2.0, n * 1000 + 999 - np.arange(500) * 2.0)
        lat, lon = Utm.back(east, north)
        side = 512 << Utm.zoom
        u, v = (lon + 180) / 360 * side - 0.5, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * side - 0.5
        x0, x1, y0, y1 = int(u.min() - 4) >> 9, int(u.max() + 4) >> 9, int(v.min() - 4) >> 9, int(v.max() + 4) >> 9
        h = np.vstack([np.hstack([Utm.picture(x, y) for x in range(x0, x1 + 1)]) for y in range(y0, y1 + 1)])
        h = map_coordinates(gaussian_filter(h, 1), [v - y0 * 512, u - x0 * 512], order=1)
        Image.fromarray(h.astype('f4')).save(to)

    def tile(folder, e, n):
        return np.asarray(Image.open(folder / f'{e}-{n}.tif'), 'f4')


@lru_cache(None)
def whole_model():
    """The squares of the Copernicus model that the survey needs, in one piece, so that there is no seam between them: the latitude of its
    north edge, the longitude of its west edge, how many heights there are to a degree each way, and the heights."""
    lat, lon = GRID.back(*np.meshgrid(np.array([X0, X0 + W * CELL]) + MIDDLE[0], MIDDLE[1] - np.array([Z0, Z0 + H_ * CELL])))
    n, e = [range(int(np.floor(v.min() - 0.01)), int(np.floor(v.max() + 0.01)) + 1) for v in (lat, lon)]
    all_ = np.vstack([np.hstack([np.asarray(Image.open(DATA / 'rim' / f'{square(b, a)}.tif'), 'f4') for a in e if (b, a) in squares(lat, lon)]) for b in n[::-1] if any((b, a) in squares(lat, lon) for a in e)])
    top, left = max(b for b, _ in squares(lat, lon)) + 1, min(a for _, a in squares(lat, lon))
    down, right = all_.shape[0] // len({b for b, _ in squares(lat, lon)}), all_.shape[1] // len({a for _, a in squares(lat, lon)})
    return top, left, down, right, all_


def model_at(lat, lon):
    """The heights of the Copernicus model at some places, which are the tops of the woods where there are any."""
    top, left, down, right, all_ = whole_model()
    return map_coordinates(all_, [(top - lat) * down - 0.5, (lon - left) * right - 0.5], order=1, mode='nearest')


def from_space(e, n, to):
    """A square kilometre of the Copernicus model of the earth, for a country whose own survey cannot be had. It has a height every 30 m
    and shows the tops of the woods, which are taken off again as well as they are known. What lies between its heights is a smooth
    curve, so it has the shape of a mountain, but none of its crags."""
    x, y = e * 1000 + 1 + np.arange(-30, 530) * 2.0, n * 1000 + 999 - np.arange(-30, 530) * 2.0
    lat, lon = GRID.back(*np.meshgrid(x, y))
    top, left, down, right, all_ = whole_model()
    u, v = (lon - left) * right - 0.5, (top - lat) * down - 0.5
    box = [max(int(u.min()) - 12, 0), max(int(v.min()) - 12, 0), min(int(u.max()) + 13, all_.shape[1]), min(int(v.max()) + 13, all_.shape[0])]
    # The model has steps and specks of a metre or so, which would be bumps on the snow.
    a = gaussian_filter(all_[box[1] : box[3], box[0] : box[2]].astype('f8'), 0.6)
    h = map_coordinates(a, [v - box[1], u - box[0]], order=3, mode='nearest')
    if A.canopy:
        seen = np.load(DATA / 'canopy.npy', mmap_mode='r')
        i, j = np.clip(np.round(MIDDLE[1] - y - Z0).astype(int), 0, len(seen) - 1), np.clip(np.round(x - MIDDLE[0] - X0).astype(int), 0, seen.shape[1] - 1)
        h -= 0.8 * gaussian_filter(seen[np.ix_(i, j)].astype('f8'), 8)
    Image.fromarray(gaussian_filter(h, 4)[30:530, 30:530].astype('f4')).save(to)


# The class for each grid, and what is different about it there. The heights of Canada stand 2 m apart, so its pictures end one size earlier.
# Nobody has given Mapterhorn the survey of Northern Ireland, and those of the Himalaya and the Karakoram cannot be had either.
GRIDS = dict(swiss=(Swiss, {}), utm32=(Utm, {}), utm10=(Utm, dict(zone=10, zoom=15)), utm30=(Utm, dict(zone=30, fetch=from_space)), utm43=(Utm, dict(zone=43, fetch=from_space)), utm45=(Utm, dict(zone=45, fetch=from_space)))


def grid(name):
    """Any other zone of UTM, by its number, such as utm13. One in the south of the earth has an s behind it, utm19s, and counts from the south pole.
    With an x at the end the heights come from the Copernicus model, because the country has no survey to give: utm19sx."""
    if name in GRIDS:
        return GRIDS[name]
    zone, south, space = re.fullmatch(r'utm(\d+)(s?)(x?)', name).groups()
    more, to, back = dict(zone=int(zone)), Utm.to, Utm.back
    if south:
        more['to'] = lambda lat, lon: (lambda e, n: (e, n + 1e7))(*to(lat, lon))
        more['back'] = lambda e, n: back(e, np.asarray(n) - 1e7)
    if space:
        more['fetch'] = from_space
    return Utm, more


GRID, special = grid(A.grid)
for key, value in special.items():
    setattr(GRID, key, value)


def place(lat, lon):
    e, n = GRID.to(lat, lon)
    return e - MIDDLE[0], MIDDLE[1] - n


def line_of(geometry):
    g = np.array([(p['lat'], p['lon']) for p in geometry if p])
    return np.column_stack(place(g[:, 0], g[:, 1]))


read = lambda name: json.load(open(DATA / 'osm' / f'{name}.json'))['elements']
tag = lambda e, *names: next((e['tags'][n] for n in names if e.get('tags', {}).get(n)), '')
inside = lambda q, m=0: (q[:, 0] > LEFT + m) & (q[:, 0] < -WEST - m) & (np.abs(q[:, 1]) < -NORTH - m)


# ---------- the survey ----------
def survey():
    """All the tiles in one file on the disk, which is read in pieces so that it never fills the memory."""
    f = WORK / 'survey.f4'
    if not f.exists():
        out = np.memmap(f, 'f4', 'w+', shape=(H_, W))
        for i in range(TILES):
            for j in range(DOWN):
                a = GRID.tile(DATA / 'tiles', E0 + i, N0 - j)
                assert a.min() > (-50 if A.sea else 0), 'a tile has holes'
                out[j * 500 : j * 500 + 500, i * 500 : i * 500 + 500] = a - BASE
        if A.pits:
            fill_pits(out)
        if A.rough:
            roughen(out)
        for (lat, lon), high in A.summits.items():
            high, wide, *ridges = high if isinstance(high, tuple) else (high, 45)
            raise_summit(out, *place(lat, lon), high - BASE, wide, *ridges)
        if A.bare:
            crags(out)
        if A.sea:
            find_sea(out)
        out.flush()
    return np.memmap(f, 'f4', 'r', shape=(H_, W))


def roughen(S):
    """Heights 30 m apart leave a slope as smooth as an egg. This puts back what a mountain has between them: knolls and hollows of a metre
    or two, and ribs of rock where it is steep. None of that is real. It is always the same for the same place, and it keeps off the
    valley floors, where the roads and the houses are."""
    dice = np.random.default_rng(850)
    g = gaussian_filter(np.array(S[::4, ::4]), 4)
    slope = np.hypot(*np.gradient(g, 4 * CELL))
    grow = lambda a: np.kron(a, np.ones((4, 4), 'f4'))[: S.shape[0], : S.shape[1]]
    much = gaussian_filter(grow((smooth(0.08, 0.3, slope) * smooth(90, 260, g + BASE)).astype('f4')), 3)
    crag = gaussian_filter(grow(smooth(0.55, 0.8, slope).astype('f4')), 3)
    for metres in (110, 52, 25, 12):
        k = metres / CELL
        spots = [np.arange(-1, int(v / k) + 3) * k for v in S.shape]
        n = RectBivariateSpline(*spots, dice.random([len(v) for v in spots]))(*map(np.arange, S.shape)).astype('f4')
        S[:] += metres * much * (0.045 * (n - 0.5) + 0.11 * crag * (np.abs(2 * n - 1) - 0.5))


def raise_summit(S, x, z, high, wide, ridges=None):
    """A survey with few heights cuts the tops off. The ground round the summit rises to the height that the map says, and less and less
    of that further down. `wide` is how many metres away it still rises by a third of that."""
    i, j, n = round((z - Z0) / CELL), round((x - X0) / CELL), max(100, round(wide * 1.5))
    part = S[i - n : i + n + 1, j - n : j + n + 1]
    near = part[n - 40 : n + 41, n - 40 : n + 41]
    a, b = np.unravel_index(near.argmax(), near.shape)
    zz, xx = np.mgrid[-n - a + 40 : n + 1 - a + 40, -n - b + 40 : n + 1 - b + 40] * CELL
    d = np.hypot(zz, xx)
    more = high - float(near.max())
    print('a summit rises by', round(more, 1), 'm to', high + BASE)
    lift = np.exp(-((d / wide) ** 2))
    if ridges:
        # It falls away from the summit in straight lines, the least along the ridges and the most in the middle between two of them.
        r, all_round = np.sort(np.radians(ridges)), 2 * np.pi
        r = np.concatenate([[r[-1] - all_round], r, [r[0] + all_round]])
        way = np.arctan2(xx, -zz) % all_round
        k = np.clip(np.searchsorted(r, way), 1, len(r) - 1)
        off = np.minimum(way - r[k - 1], r[k] - way) / ((r[k] - r[k - 1]) / 2)
        lift = np.exp(-(np.hypot(d, 9) - 9) / wide * 1.15 * (1 + 0.75 * off * smooth(0, 40, d)))
    part += (more * lift * (1 - smooth(2 * wide, 2.45 * wide, d))).astype('f4')


def crags(S):
    """Where the pictures from space show bare rock on a steep slope, the ground gets the shape of rock, which a height every 30 m cannot have:
    ledges and short walls one above the other, ribs with gullies between them that run down the slope, and an edge above the snow beside
    it. Where all of that is comes from the pictures, but its shape is made up. Very steep snow gets shallow flutes."""
    all_ = np.load(DATA / 'bare.npz')['near']
    i, j = (NORTH - Z0) // CELL, (LEFT - X0) // CELL
    pad, block = 150, 1500
    whole = [np.arange(0, S.shape[0], block), np.arange(0, S.shape[1], block)]
    old = np.array(S)

    def dots(metres, r0, c0, shape, seed):
        """Noise that is the same wherever the block begins."""
        k = metres / CELL
        a, b = int(r0 / k), int(c0 / k)
        n = (int(shape[0] / k) + 4, int(shape[1] / k) + 4)
        rows, cols = np.mgrid[a : a + n[0], b : b + n[1]]
        v = np.sin(rows * 127.1 + cols * 311.7 + seed * 74.7) * 43758.5453
        r, c = np.mgrid[: shape[0], : shape[1]].astype('f4')
        return map_coordinates((v - np.floor(v)).astype('f4'), [(r0 + r) / k - a, (c0 + c) / k - b], order=3, mode='nearest')

    most = 0
    for r in whole[0]:
        for c in whole[1]:
            r0, c0 = max(r - pad, 0), max(c - pad, 0)
            h = old[r0 : r + block + pad, c0 : c + block + pad]
            rr, cc = np.mgrid[: h.shape[0], : h.shape[1]].astype('f4')
            at_ = [(rr + r0 - i) / 4, (cc + c0 - j) / 4]
            rock = gaussian_filter(map_coordinates(all_.astype('f4'), at_, order=1, mode='nearest'), 1.5)
            g = gaussian_filter(h, 9)
            gz, gx = np.gradient(g, CELL)
            steep = np.degrees(np.arctan(np.hypot(gx, gz)))
            much, flutes = rock * smooth(33, 46, steep), (1 - rock) * smooth(52, 60, steep)
            l = np.maximum(np.hypot(gx, gz), 1e-3)
            down = np.stack([gz / l, gx / l])
            ribs = 0
            for metres, seed, high in ((44, 1, 5.5), (17, 2, 2.4)):
                n = dots(metres, r0, c0, h.shape, seed)
                # Each step smears the noise twice as far along the slope, until its spots have become stripes.
                for far in (3, 6, 12, 24):
                    n = (n + map_coordinates(n, [rr + down[0] * far, cc + down[1] * far], order=1, mode='nearest') + map_coordinates(n, [rr - down[0] * far, cc - down[1] * far], order=1, mode='nearest')) / 3
                n = (n - gaussian_filter(n, 60)) / 0.13
                ribs = ribs + high * (0.6 - np.minimum(np.abs(n), 1.6))
            # The layers of the rock lie a little askew, and are not all as thick.
            level = (g + 0.12 * (rr + r0) * CELL * 0.5 + 26 * dots(260, r0, c0, h.shape, 3) + 9 * dots(60, r0, c0, h.shape, 4)) / 31
            ledges = 3.6 * np.sin(2 * np.pi * level) + 1.1 * np.sin(4 * np.pi * level + 1.2)
            add = much * (ribs + ledges + 2.5) + flutes * 0.3 * ribs
            here = (slice(r - r0, r - r0 + block), slice(c - c0, c - c0 + block))
            S[r : r + block, c : c + block] = (h + add)[here]
            most = max(most, float(np.abs(add[here]).max()))
    print('the crags stand out by up to', round(most, 1), 'm')


def find_sea(S):
    """The sea is the lowest piece of the map that lies in one. It goes down to 3 m below the shore, and everything else stays above it."""
    h = np.array(S) + BASE
    pieces, _ = label(h < 0.4)
    big = np.bincount(pieces.ravel())[1:].argmax() + 1
    sea = pieces == big
    out = distance_transform_edt(sea) * CELL
    S[:] = np.where(sea, -np.minimum(out * 0.15, 3), np.maximum(h, 0.4 + np.minimum(distance_transform_edt(~sea) * CELL * 0.08, 0.6))) - BASE
    print('the sea has', round(sea.mean() * 100), '% of the map')


def fill_pits(S):
    """Where two parts of a survey meet, a few pixels may be missing, and what stands there instead is hundreds of metres too low. No
    real hole is so narrow and so deep. They get the height of the ground beside them."""
    ground = np.array(S)
    pit = grey_closing(ground, 11) - ground > A.pits
    pit = binary_dilation(pit, iterations=4)
    if not pit.any():
        return
    # The nearest good height, smoothed over the hole.
    i, j = distance_transform_edt(pit, return_distances=False, return_indices=True)
    good = ground[i, j]
    S[pit] = gaussian_filter(good, 3)[pit]
    print('filled', label(pit)[1], 'holes in the survey,', int(pit.sum()) * CELL**2, 'm2')


def at(H, x, z):
    """Heights between the pixels. `H` stays on the disk, and only the pixels that are asked for are read."""
    u, v = (np.asarray(x) - X0) / CELL, (np.asarray(z) - Z0) / CELL
    i, j = np.clip(u.astype(int), 0, W - 2), np.clip(v.astype(int), 0, H_ - 2)
    a, b = np.clip(u - i, 0, 1), np.clip(v - j, 0, 1)
    return (H[j, i] * (1 - a) + H[j, i + 1] * a) * (1 - b) + (H[j + 1, i] * (1 - a) + H[j + 1, i + 1] * a) * b


# ---------- shapes ----------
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
            of = lambda role: rings([line_of(m['geometry']) for m in e['members'] if m.get('role') == role and m.get('geometry')])
            yield of('outer') + of(''), of('inner')
        elif e.get('geometry'):
            yield [line_of(e['geometry'])], []


class Canvas:
    """A map of small numbers at the pixels of the survey, to draw shapes and lines on."""

    def __init__(self, w=W, h=H_, x=X0, z=Z0, cell=CELL):
        self.im, self.to = Image.new('L', (w, h)), lambda q: [((a - x) / cell, (b - z) / cell) for a, b in q]
        self.pen, self.cell = ImageDraw.Draw(self.im), cell

    def fill(self, parts, v):
        for outers, inners in parts:
            if not inners:
                for q in outers:
                    if len(q) > 2:
                        self.pen.polygon(self.to(q), fill=v)
                continue
            # A shape with holes is drawn on a stencil first, so that a hole shows what lay there before.
            q = np.vstack([self.to(o) for o in outers])
            lo, hi = np.floor(q.min(0)).astype(int), np.ceil(q.max(0)).astype(int) + 1
            lo, hi = np.maximum(lo, 0), np.minimum(hi, self.im.size)
            if (hi <= lo).any():
                continue
            stencil = Image.new('1', tuple(int(n) for n in hi - lo))
            d = ImageDraw.Draw(stencil)
            for group, on in ((outers, 1), (inners, 0)):
                for q in group:
                    if len(q) > 2:
                        d.polygon([(a - lo[0], b - lo[1]) for a, b in self.to(q)], fill=on)
            self.im.paste(v, tuple(int(n) for n in lo), stencil)

    def line(self, q, metres, v):
        self.pen.line(self.to(q), fill=v, width=max(1, round(metres / self.cell)), joint='curve')

    @property
    def map(self):
        return np.asarray(self.im)


def resample(q, step):
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
    keep = np.concatenate([[True], np.diff(d) > 1e-6])
    n = max(2, round(d[-1] / step) + 1)
    return np.column_stack([np.interp(np.linspace(0, d[-1], n), d[keep], q[keep, i]) for i in range(q.shape[1])])


# ---------- the runs ----------
COLOUR = {'novice': 'blue', 'easy': 'blue', 'intermediate': 'red', 'advanced': 'black', 'expert': 'black'}


def turn(a, b):
    """How far the way turns, in radians, from the end of one line to the start of another."""
    u, v = a[-1] - a[max(-4, -len(a))], b[min(3, len(b) - 1)] - b[0]
    return abs(math.atan2(u[0] * v[1] - u[1] * v[0], u @ v))


def join(ways):
    """OpenStreetMap splits a run wherever something about it changes. Pieces with the same number that touch are one run, and
    so are pieces without a number that carry straight on in the same colour. A bridge or a tunnel is `loose`: its two ends say
    nothing about the way that people ski, so it takes the direction of the pieces that it joins."""
    flip = lambda w: {**w, 'q': w['q'][::-1]}
    square = lambda p: (math.floor(p[0] / 12), math.floor(p[1] / 12))
    while True:
        best, at_ = None, {}
        # Only ends in the same square of 12 m, or in one beside it, can be near enough.
        for j, v in enumerate(ways):
            for p in (v['q'][0], v['q'][-1]) if v['loose'] else (v['q'][0],):
                at_.setdefault(square(p), set()).add(j)
        near = lambda w: {j for p in ((w['q'][0], w['q'][-1]) if w['loose'] else (w['q'][-1],)) for a, b in (square(p),) for c in (-1, 0, 1) for d in (-1, 0, 1) for j in at_.get((a + c, b + d), ())}
        for i, j in ((i, j) for i in range(len(ways)) for j in sorted(near(ways[i])) if i != j):
            u, v = ways[i], ways[j]
            if u['number'] != v['number']:
                continue
            for a, b in ((a, b) for a in ([u, flip(u)] if u['loose'] else [u]) for b in ([v, flip(v)] if v['loose'] else [v])):
                gap = math.dist(a['q'][-1], b['q'][0])
                if gap > 12:
                    continue
                bend = turn(a['q'], b['q'])
                if not a['number'] and (a['colour'] != b['colour'] or a['name'] != b['name'] or gap > 1 or bend > 0.7):
                    continue
                if best is None or gap + bend * 10 < best[0]:
                    best = gap + bend * 10, a, b, i, j
        if best is None:
            return ways
        _, a, b, i, j = best
        names = [a['name'], b['name']]
        if all(' - ' in n for n in names) and names[0] != names[1]:
            name = names[0].split(' - ')[0] + ' - ' + names[1].split(' - ')[-1]
        else:
            name = max(names, key=len)
        longer = max(a, b, key=lambda r: length(r['q']))
        one = dict(number=a['number'], name=name, colour=longer['colour'], q=np.vstack([a['q'], b['q'][1:]]), under=a['under'] + b['under'], loose=a['loose'] and b['loose'])
        ways = [r for k, r in enumerate(ways) if k not in (i, j)] + [one]


def tangents(p):
    t = np.gradient(p, axis=0)
    return t / np.maximum(np.hypot(*t.T), 1e-9)[:, None]


def over_a_run(S, q, run, runs):
    """Whether a bridge crosses another run. The ground can only be in one place, so the run below keeps it, and the one on the
    bridge goes down through it."""
    deck = resample(q, 2)
    y = np.linspace(*at(S, *q[[0, -1]].T), len(deck))
    return any(
        other is not run and np.any((np.hypot(*(other['p'] - d).T) < 5) & (at(S, *other['p'].T) < h - 2.5)) for other in runs for d, h in zip(deck, y)
    )


def fill(p, y, water, rails):
    """Snow bridges. Where a run drops into a ditch and climbs out again within 60 m, people who look after it fill the ditch, if
    there is a stream in it or if it is more than 4 m deep. The snow reaches from the lower rim to the same height on the other
    side, with a little fall, so that no more than the ditch is filled. A railway in a cutting is not a ditch."""
    y, filled, n = y.copy(), np.zeros(len(y), bool), 20
    for i in range(3, len(y) - 3):
        lo, hi = max(i - n, 0), min(i + n, len(y) - 1)
        if filled[i] or y[i] > y[lo : hi + 1].min():
            continue
        a, b = lo + int(y[lo : i + 1].argmax()), i + int(y[i : hi + 1].argmax())
        deep = min(y[a], y[b]) - y[i]
        if deep > 4 or (deep > 2 and np.hypot(*(water - p[i]).T).min() < 9):
            if np.hypot(*(rails - p[i]).T).min() < 12:
                continue
            # Close in from the higher rim until the line from it to the lower one is nearly level.
            while a < i - 1 and y[a + 1] > y[b] + 0.08 * STEP * (b - a - 1):
                a += 1
            while b > i + 1 and y[b - 1] > y[a]:
                b -= 1
            y[a : b + 1] = np.linspace(y[a], y[b], b - a + 1)
            filled[a : b + 1] = True
    return y, filled


def dips(p, y):
    """The places where a run drops and then climbs more than 2 m within 60 m, as [metres along it, x, z, depth]."""
    out, n = [], 40
    for i in range(len(y)):
        lo, hi = max(i - n // 2, 0), min(i + n // 2, len(y) - 1)
        if y[i] > y[lo : hi + 1].min():
            continue
        deep = max(min(y[max(i - k, 0) : i + 1].max(), y[i : i + n - k + 1].max()) - y[i] for k in range(4, n - 3, 4))
        if deep > 2 and (not out or i * STEP - out[-1][0] > 30):
            out.append((round(i * STEP), round(p[i][0]), round(p[i][1]), round(float(deep), 1)))
    return out


def crossings(p, q):
    """Where two lines cross, as (place along the first, place along the second), counted in points."""
    a, u, out = p[:-1], np.diff(p, axis=0), []
    for j in range(len(q) - 1):
        c, v = q[j], q[j + 1] - q[j]
        den = u[:, 0] * v[1] - u[:, 1] * v[0]
        den = np.where(den == 0, 1e-9, den)
        s = ((c[0] - a[:, 0]) * v[1] - (c[1] - a[:, 1]) * v[0]) / den
        t = ((c[0] - a[:, 0]) * u[:, 1] - (c[1] - a[:, 1]) * u[:, 0]) / den
        out += [(i + s[i], j + t[i]) for i in np.flatnonzero((s >= 0) & (s < 1) & (t >= 0) & (t < 1))]
    return out


CLEAR = 5  # metres between the rails and a run that goes under or over them


def meet_railways(S, runs, tracks):
    """Where the line crosses a run on a bridge or in a tunnel, the run passes well under or over it. On the level, the run comes half
    way to the height of the rails, and the rails do the rest later on."""
    for track in tracks:
        q = track['points']
        rails = np.array(lay(S, S, q))[:, 1]
        for run in runs:
            for i, j in crossings(run['p'], q[:, :2]):
                i, j = round(i), int(j)
                rail, y = (rails[j] + rails[j + 1]) / 2, run['y']
                near = lambda b: any(bridge == b and np.hypot(*(resample(u, 2) - run['p'][i]).T).min() < 12 for u, bridge in run['under'])
                # A bridge of a run that also goes over another run cannot be built from snow, so there the run crosses on the level.
                low = any(o is not run and np.any((np.hypot(*(o['p'] - run['p'][i]).T) < 20) & (o['y'] < rail + 1)) for o in runs)
                if q[j + 1, 2] == 1 or (near(True) and not low):
                    how, move = 'over', max(rail + CLEAR - y[i], 0)
                elif q[j + 1, 2] == 2 or near(False):
                    how, move = 'under', min(rail - CLEAR - y[i], 0)
                else:
                    how, move = 'level', (rail - y[i]) / 2 if abs(rail - y[i]) > 0.7 else 0
                print(f'{track["name"]} and run {run["number"]} {run["name"]} at {run["p"][i].round().tolist()}: the run goes {how}, and moves by {move:.1f} m')
                if not move:
                    continue
                flat, long = 4 / STEP, max(25, abs(move) * 14) / STEP
                share = 1 - smooth(flat, flat + long, np.abs(np.arange(len(y)) - i))
                run['y'] = y + move * share
                run['dig'] = np.where(share > 0, 30, run['dig'])


def more_runs(S):
    """The runs that the settings add, in the shape of those on the map. Between their places they take the easiest line, as the ways down do."""
    A.downs, kept = A.more_runs, A.downs
    found = find_downs(S)[0]
    A.downs = kept
    hard = {v: k for k, v in COLOUR.items()}
    line = lambda pts: [dict(zip(('lat', 'lon'), map(float, GRID.back(x + MIDDLE[0], MIDDLE[1] - z)))) for x, z, _ in pts]
    return [dict(type='way', geometry=line(d['points']), tags={'piste:type': 'downhill', 'piste:name': d['name'], 'piste:difficulty': hard[d['colour']]}) for d in found]


def find_runs(S, tracks):
    downhill = [e for e in read('valley') if tag(e, 'piste:type') == 'downhill' and e['type'] == 'way'] + (more_runs(S) if A.more_runs else [])
    areas = Canvas()
    areas.fill(shapes([e for e in downhill if tag(e, 'area') == 'yes'] + read('pistes')), 1)
    groomed = areas.map
    houses = Canvas()
    houses.fill(shapes(read('build')), 1)
    houses = houses.map
    water = [line_of(e['geometry']) for e in read('land') if tag(e, 'waterway') in ('river', 'stream') and e.get('geometry')]
    # Where there is no water or no railway, the nearest one is too far away to matter.
    water = np.vstack([resample(q, 3) for q in water if len(q) > 1] or [[[1e9, 1e9]]])
    rails = np.vstack([resample(t['points'][:, :2], 3) for t in tracks] or [[[1e9, 1e9]]])
    ways = []
    for e in downhill:
        name, number = tag(e, 'piste:name', 'name'), tag(e, 'piste:ref', 'ref', 'piste:number') or tag(e, 'name').split(' ')[0]
        number = number if number[:1].isdigit() else ''
        # Areas only say how wide a run is. Nobody grooms the freeride lines, or a run that is closed for good.
        if tag(e, 'area') == 'yes' or tag(e, 'piste:difficulty') not in COLOUR or any(w in name for w in A.not_groomed) or (not A.backcountry and tag(e, 'piste:grooming') == 'backcountry'):
            continue
        if tag(e, 'piste:difficulty') in A.wild and tag(e, 'piste:grooming') != 'classic':
            continue
        q = line_of(e['geometry'])
        if len(q) < 2 or length(q) < 5:
            continue
        y = at(S, *q.T)
        loose = bool(tag(e, 'tunnel') or tag(e, 'bridge'))
        if not loose and y[0] < y[-1] - (1 if length(q) < 100 else 3):
            q = q[::-1]
        for word in A.forget:
            name = name.replace(word, '')
        name = name.strip()
        if number and name.startswith(number + ' '):
            name = name[len(number) :].strip()
        if name.startswith(tuple(A.nameless)) or name.isdigit():
            name = ''
        name = {**A.renamed, **A.renamed_runs}.get(name, name)
        # Some maps have Cyrillic letters in the numbers that look like ours, and a run with two numbers has them in many ways.
        plain = re.sub('[;,]', '/', number.translate(str.maketrans('асеоАВСЕНКМОРТХ', 'aceoABCEHKMOPTX')))
        number, name = A.renumbered.get((number, name), (plain, name))
        ways.append(
            dict(
                number=number,
                name=name,
                colour=COLOUR[tag(e, 'piste:difficulty')],
                q=q,
                under=[(q, bool(tag(e, 'bridge')))] if loose else [],
                loose=loose,
            )
        )
    runs = []
    for w in join(ways):
        p = resample(w['q'], STEP)
        p = p[round(next((d for a, d in A.begins.items() if math.dist(a, p[0]) < 9), 0) / STEP) :]
        if len(p) < 8:
            continue
        ends = p[[0, -1]].copy()
        p = np.column_stack([gaussian_filter1d(p[:, i], 4, mode='nearest') for i in (0, 1)])
        p[[0, -1]] = ends
        if w['loose'] and at(S, *p[0]) < at(S, *p[-1]) - 1:
            p = p[::-1]
        cuts = np.flatnonzero(np.diff(np.concatenate([[0], inside(p, 40), [0]]).astype(int)))
        for a, b in zip(cuts[::2], cuts[1::2]):
            # A run that only grazes the edge of the map is not worth having.
            if (b - a) * STEP <= (12 if b - a == len(p) else 100):
                continue
            # Nor is one that the edge of the map cuts off so that what is left goes nowhere but up.
            if b - a < len(p) and at(S, *p[a]) < at(S, *p[b - 1]) + 3:
                print('left out, because the edge of the map cuts it off:', w['number'], w['name'], w['colour'])
                continue
            if any(math.dist(p[a], at_) < 9 for at_ in A.no_run):
                continue
            whole = np.ones(b - a, bool)
            for at_ in A.broken:
                d = np.hypot(*(p[a:b] - at_).T)
                if d.min() < 12:
                    whole &= np.abs(np.arange(b - a) - d.argmin()) * STEP > 14
            bits = np.flatnonzero(np.diff(np.concatenate([[0], whole, [0]]).astype(int)))
            for c, d in zip(bits[::2], bits[1::2]):
                if whole.all() or (d - c) * STEP > 150:
                    runs.append({**w, 'p': p[a:b][c:d]})
    # A run that lies on a longer one nearly all the way is the same run drawn twice.
    runs.sort(key=lambda r: -len(r['p']))
    kept, trees = [], []
    for r in runs:
        near = np.zeros(len(r['p']), bool)
        for tree in trees:
            near |= tree.query(r['p'], distance_upper_bound=6)[0] < 6
        if near.mean() < 0.85:
            trees.append(cKDTree(r['p'][::2]))
            kept.append(r)
        else:
            print('dropped as a double:', r['number'], r['name'], r['colour'], round(length(r['p'])), 'm')
    # A run that comes down under a cable car ends before the house at its foot, which would stand in the way.
    for e in read('valley'):
        if tag(e, 'aerialway') != 'cable_car':
            continue
        a, b = line_of(e['geometry'])[[0, -1]]
        if at(S, *a) > at(S, *b):
            a, b = b, a
        way = (b - a) / math.dist(a, b)
        for r in kept:
            along, across = (r['p'] - a) @ way, np.abs((r['p'] - a) @ [-way[1], way[0]])
            on = (along > -20) & (along < 85) & (across < 12)
            if on[-1]:
                n = len(on) - int(np.argmin(on[::-1]))
                if (len(on) - n) * STEP < 40:
                    continue  # it only comes past
                print('ends', round((len(on) - n) * STEP), 'm earlier, before a cable car:', r['number'], r['name'], r['colour'])
                r['p'] = r['p'][:n]
    kept.sort(key=lambda r: (int(''.join(filter(str.isdigit, r['number'])) or 999), r['number'], -len(r['p'])))
    for run in kept:
        # Half the width, from the shape that the map gives the run, or what is usual for one that has none.
        p, t = run['p'], tangents(run['p'])
        raw = at(S, *p.T).astype('f8')
        if any(bridge and over_a_run(S, q, run, kept) for q, bridge in run['under']):
            whole, filled = raw, np.zeros(len(p), bool)
        else:
            whole, filled = fill(p, raw, water, rails)
        if filled.any():
            print('snow bridge on', run['number'], run['name'], run['colour'], 'at', p[int((whole - raw).argmax())].round().tolist(), 'up to', round(float((whole - raw).max()), 1), 'm deep')
        half, clear = np.zeros((2, len(p))), np.zeros((2, len(p)))
        for s, side in enumerate((-1, 1)):
            open_, free = np.ones(len(p), bool), np.ones(len(p), bool)
            for m in range(1, 17):
                x, z = p[:, 0] - side * t[:, 1] * m, p[:, 1] + side * t[:, 0] * m
                i, j = np.round((z - Z0) / CELL).astype(int), np.round((x - X0) / CELL).astype(int)
                open_ &= groomed[i, j] > 0
                # A run ends at a house, and at a bank that is too high to be dug away.
                free &= (houses[i, j] == 0) & (filled | (np.abs(at(S, x, z) - raw) < DIG + 0.4 * m))
                half[s] += open_
                clear[s] += free
        usual = A.widths.get(run['number'], 7 if run['colour'] == 'blue' else 8)
        wide = median_filter(np.where(half.sum(0) > 6, half.mean(0), usual), 21, mode='nearest')
        wide = np.minimum(wide, np.maximum(clear.min(0) - 2, 3))
        run['wide'] = np.clip(gaussian_filter1d(wide, 12, mode='nearest'), 3, 14)
        # The height along the middle: the survey without the bumps that are only a few metres long.
        y, run['dig'] = whole.copy(), np.where(filled, 30.0, DIG)
        for q, bridge in run['under']:
            if bridge and over_a_run(S, q, run, kept):
                continue
            # Where the run goes under or over the railway, the survey shows the embankment or the cutting, and not the run.
            q = resample(q, 2)
            d = np.min(np.hypot(p[:, None, 0] - q[None, :, 0], p[:, None, 1] - q[None, :, 1]), 1)
            hit = np.flatnonzero(d < 12)
            if len(hit):
                a, b = max(hit[0] - 6, 0), min(hit[-1] + 6, len(p) - 1)
                y[a : b + 1] = np.linspace(y[a], y[b], b - a + 1)
                run['dig'][a : b + 1] = 30
        run['y'] = gaussian_filter1d(y, 3.5, mode='nearest')
        # A run that begins with a real climb begins at its crest instead.
        top = int(run['y'].argmax())
        if run['y'][top] - run['y'][0] > 5 and top * STEP < 100:
            print('begins', round(top * STEP), 'm later, at its crest:', run['number'], run['name'], run['colour'])
            for key in ('p', 'y', 'dig', 'wide'):
                run[key] = run[key][top:]
    if not kept:
        return kept
    meet_railways(S, kept, tracks)
    # Two runs that lie side by side at different heights leave room between them for the bank.
    spots, high = (np.concatenate([o[key][::2] for o in kept]) for key in ('p', 'y'))
    whose, place_ = (np.concatenate(a) for a in zip(*((np.full(len(o['p'][::2]), n), np.arange(len(o['p'][::2])) * 2) for n, o in enumerate(kept))))
    tree = cKDTree(spots)
    for n, run in enumerate(kept):
        room = np.full(len(run['p']), 99.0)
        for i, near in zip(range(0, len(run['p']), 3), tree.query_ball_point(run['p'][::3], 32)):
            d, rise = np.hypot(*(spots[near] - run['p'][i]).T), np.abs(high[near] - run['y'][i])
            hit = (d < 32) & (rise > 2) & (rise > 0.35 * d) & ((whose[near] != n) | (np.abs(place_[near] - i) > 60))
            # The run that comes last has the say, where several are near.
            if hit.any():
                last = hit & (whose[near] == whose[near][hit].max())
                room[i : i + 3] = max(3, ((d - 1.5 * rise) / 2)[last].min())
        run['room'] = room
    for run in kept:
        tight = minimum_filter1d(np.minimum(run['wide'], run['room']), 9, mode='nearest')
        run['wide'] = np.where(run['room'].min() < 20, gaussian_filter1d(tight, 4, mode='nearest'), run['wide'])
    return [r for r in kept if len(r['p']) > 4]  # where the edge of the map cuts one off, only a point or two may be left


# ---------- grooming ----------
def groom(S, runs):
    """Every spot by a run gets the height of the run beside it. Nearer points count for much more, so that runs that meet, or
    wind back beside themselves, flow into each other. Beyond the edge the snow is cut or banked until it meets the hill. The
    map is done in strips that overlap by more than anything here reaches, so that a strip leaves no seam."""
    H = np.memmap(WORK / 'ground.f4', 'f4', 'w+', shape=(H_, W))
    off_ = np.memmap(WORK / 'off.f4', 'f4', 'w+', shape=(H_, W))
    R, MARGIN, TALL = 22, 64, 500
    a, b = np.mgrid[-R : R + 1, -R : R + 1]
    for r0 in range(0, H_, TALL):
        lo, hi = max(r0 - MARGIN, 0), min(r0 + TALL + MARGIN, H_)
        h = np.array(S[lo:hi], 'f4')
        # Snow fills the small hollows of summer ground. Steep rock holds no snow, so it stays as it is.
        soft = gaussian_filter(h, 1.5)
        gz, gx = np.gradient(soft, CELL)
        h += (soft - h) * (1 - smooth(36, 46, np.degrees(np.arctan(np.hypot(gx, gz)))))
        plain = gaussian_filter(h, 3)
        top, all_, dig = np.zeros(h.shape, 'f8'), np.zeros(h.shape, 'f8'), np.zeros(h.shape, 'f4')
        off = np.full(h.shape, 99, 'f4')
        for run in runs:
            for (x, z), y, w, deep in zip(run['p'], run['y'], run['wide'], run['dig']):
                i, j = round((z - Z0) / CELL) - lo, round((x - X0) / CELL)
                if i < -R or i > h.shape[0] + R:
                    continue
                i0, i1, j0, j1 = max(i - R, 0), min(i + R + 1, h.shape[0]), max(j - R, 0), min(j + R + 1, W)
                if i1 <= i0:
                    continue
                s = np.s_[i0 - i + R : i1 - i + R, j0 - j + R : j1 - j + R]
                d2 = ((a[s] + i + lo) * CELL + Z0 - z) ** 2 + ((b[s] + j) * CELL + X0 - x) ** 2
                near = 1 / (4 + d2) ** 2
                t = np.s_[i0:i1, j0:j1]
                top[t] += near * y
                all_[t] += near
                dig[t] += near * deep
                np.minimum(off[t], np.sqrt(d2) - w, out=off[t])
        on = all_ > 0
        cut = np.where(on, top / np.where(on, all_, 1) - plain, 0)
        limit = np.where(on, dig / np.where(on, all_, 1), DIG)
        level = plain + limit * np.tanh(cut / limit)
        bank = np.clip(np.abs(level - h) * 2.5, 5, 24)
        out = h + (level - h) * (1 - smooth(0, bank, off - 1)) * on
        seam = gaussian_filter(out, 0.7)
        out += (seam - out) * (1 - smooth(0, 10, off))
        keep = np.s_[r0 - lo : r0 - lo + min(TALL, H_ - r0)]
        H[r0 : r0 + TALL], off_[r0 : r0 + TALL] = out[keep], off[keep]
    H.flush()
    off_.flush()
    return H, off_


def too_steep(H, run):
    """Where a run is steeper than it may be, along it or across it, over 8 m in the middle and at its edges."""
    p, out = run['p'], np.zeros(len(run['p']), bool)
    side = tangents(p)[:, ::-1] * [-1, 1]
    for m in (-0.5, 0, 0.5):
        x, z = (p + side * (run['wide'] * m)[:, None]).T
        out |= np.degrees(np.arctan(np.hypot(at(H, x + 4, z) - at(H, x - 4, z), at(H, x, z + 4) - at(H, x, z - 4)) / 8)) > (A.steepest if m == 0 else A.steepest + 3)
    return out


def tame(S, H, off, runs):
    """Makes the runs as steep as they may be, and no steeper. Around such a place the groomers dig deeper and even the run out over a longer way."""
    for deep, far in ((7, 12), (12, 30), (0, 0)):
        bad = [(r, too_steep(H, r)) for r in runs]
        bad = [(r, b) for r, b in bad if b.any()]
        if not bad:
            break
        print(len(bad), 'runs are too steep somewhere')
        if not deep:
            for r, b in bad:
                i = int(b.argmax())
                print('left out, because it is too steep:', r['number'], r['name'], r['colour'], round(length(r['p'])), 'm, at', r['p'][i].round().tolist())
            gone = [id(r) for r, _ in bad]
            runs = [r for r in runs if id(r) not in gone]
        for r, b in bad if deep else ():
            near = np.clip(gaussian_filter1d(binary_dilation(b, iterations=30).astype('f8'), 8, mode='nearest'), 0, 1)
            r['y'] = r['y'] + (gaussian_filter1d(r['y'], far, mode='nearest') - r['y']) * near
            r['dig'] = np.maximum(r['dig'], deep * near)
        H, off = groom(S, runs)
    return H, off, runs


# ---------- bare rock that satellites have seen ----------
def bare_rock(H, rim=None):
    """How much of each place is bare rock, from tools/bare.py: for the map every 8 m, or for the land round it, whose heights `rim` are, every 64 m.
    The pictures also show the rubble in the valleys and on the glaciers, but this is a long winter, so snow lies there and on every gentle slope."""
    all_ = np.load(DATA / 'bare.npz')
    if rim is not None:
        gz, gx = np.gradient(rim, 64)
        return all_['rim'] * smooth(18, 28, np.degrees(np.arctan(np.hypot(gx, gz))))
    b, i, j = all_['near'], (NORTH - Z0) // CELL, (LEFT - X0) // CELL
    h = gaussian_filter(np.array(H[i - 8 : i + b.shape[0] * 4 + 8, j - 8 : j + b.shape[1] * 4 + 8]), 4)[8:-8:4, 8:-8:4]
    gz, gx = np.gradient(h, 8)
    return b * smooth(26, 36, np.degrees(np.arctan(np.hypot(gx, gz))))


def write_rock(near, rim):
    """rock.bin has both of them, in sixteen steps."""
    head, body = struct.pack('<II', 0x4B434F52, 0), b''
    for b, x, z, cell in ((near, LEFT, NORTH, 8), (rim, *RIM, 64)):
        head += struct.pack('<HHfff', b.shape[1], b.shape[0], x, z, cell)
        body += np.round(np.clip(b, 0, 1) * 15).astype('u1').tobytes()
    data = squeeze(head.ljust(64, b'\0') + body)
    (OUT / 'rock.bin').write_bytes(data)
    print('rock.bin', len(data))


# ---------- ways down that nobody grooms ----------
WALK, STRETCHES = (28, 95), 3  # metres. Where a way comes to rock, people take their skis off: at most for so long, and at most so often on one way


def find_downs(H):
    """The way that somebody would ski between the places that a way down goes by: down the slope wherever there is one, seldom up, and
    round whatever is too steep. They change nothing about the ground, unless the settings want them to be `eased`. The map shows them,
    and that is all."""
    from scipy.sparse import coo_array
    from scipy.sparse.csgraph import dijkstra

    k = 6  # 12 m from one place to the next
    h = gaussian_filter(np.array(H), 2)[::k, ::k].astype('f8')
    n, m = h.shape
    at_ = np.arange(n * m).reshape(n, m)
    gz, gx = np.gradient(h, k * CELL)
    steep = np.degrees(np.arctan(np.hypot(gx, gz)))
    if A.bare:
        bare = bare_rock(H)
        spot = lambda x, z: map_coordinates(bare, [(z - NORTH) / 8, (x - LEFT) / 8], order=1, mode='nearest')
        rock = spot(X0 + np.arange(m)[None, :] * k * CELL + np.zeros((n, 1)), Z0 + np.arange(n)[:, None] * k * CELL + np.zeros((1, m)))
    a, b, cost = [], [], []
    for i, j in ((0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)):
        u = np.s_[: n - i, max(0, -j) : m - max(0, j)]
        v = np.s_[i:, max(0, j) : m + min(0, j)]
        far, drop = math.hypot(i, j) * k * CELL, h[u] - h[v]
        bad = np.maximum(steep[u], steep[v])
        for p, q, d in ((u, v, drop), (v, u, -drop)):
            slope = np.degrees(np.arctan(d / far))
            a.append(at_[p].ravel())
            b.append(at_[q].ravel())
            much = 1 + np.maximum(0, 9 - slope) * 0.25 + np.maximum(0, -slope) * (9 if A.bare else 3) + np.maximum(0, bad - 30) ** 2 * 0.3
            if A.eased:
                much += np.maximum(0, bad - A.eased) ** 2 * 6
            if A.bare:
                much += np.maximum(rock[u], rock[v]) * 14
            cost.append((far * much).ravel())
    net = coo_array((np.concatenate(cost), (np.concatenate(a), np.concatenate(b))), shape=(n * m, n * m)).tocsr()
    def cell(p):
        x, z = place(*p)
        i, j, r = round((z - Z0) / CELL / k), round((x - X0) / CELL / k), 6
        if A.bare and isinstance(A.summits.get(p), tuple):  # the top of the survey may be a few steps beside the one on the map
            a, b = np.unravel_index(np.argmax(h[i - r : i + r + 1, j - r : j + r + 1]), (2 * r + 1, 2 * r + 1))
            return i - r + a, j - r + b
        return i, j

    out, walks = [], []
    for name, (colour, *by) in A.downs.items():
        spots = [cell(p) for p in by]
        way = []
        for u, v in zip(spots, spots[1:]):
            goal, before = at_[v], dijkstra(net, indices=at_[u], return_predecessors=True)[1]
            leg = [goal]
            while leg[-1] != at_[u]:
                leg.append(before[leg[-1]])
            way += leg[::-1][bool(way) :]
        q = np.array([(X0 + (i % m) * k * CELL, Z0 + (i // m) * k * CELL) for i in way], 'f8')
        q = resample(q, STEP)
        q = np.column_stack([gaussian_filter1d(q[:, i], 16, mode='nearest') for i in (0, 1)])
        if A.eased:
            ease(H, q)
        y = at(H, *q.T)
        slopes = np.degrees(np.arctan((y[:-27] - y[27:]) / (27 * STEP)))
        print(f'{name} ({colour}): {length(q):.0f} m, from {y[0] + BASE:.0f} to {y[-1] + BASE:.0f} m, the steepest 40 m have {slopes.max():.0f} degrees, and it climbs {np.maximum(0, np.diff(y)).sum():.0f} m')
        if A.bare:
            on, far = spot(*q.T) > 0.45, np.arange(len(q)) * STEP
            # A step of snow between two bits of rock is no place to put the skis on.
            ends = np.flatnonzero(np.diff(np.concatenate([[0], gaussian_filter1d(on.astype('f8'), 5) > 0.4, [0]])))
            rocks = sorted(((far[b - 1] - far[a], a, b) for a, b in zip(ends[::2], ends[1::2])), reverse=True)
            kept = [(a, min(b, a + round(WALK[1] / STEP))) for long, a, b in rocks[:STRETCHES] if long >= WALK[0]]
            keep = np.zeros(len(q), bool)
            for a, b in kept:
                keep[a:b] = True
            strip = q[~keep]
            i0, j0, i1, j1 = (int(v) for v in ((strip[:, 1].min() - NORTH) // 8 - 4, (strip[:, 0].min() - LEFT) // 8 - 4, (strip[:, 1].max() - NORTH) // 8 + 5, (strip[:, 0].max() - LEFT) // 8 + 5))
            ii, jj = np.mgrid[i0:i1, j0:j1]
            away = cKDTree(strip).query(np.column_stack([LEFT + jj.ravel() * 8, NORTH + ii.ravel() * 8]))[0].reshape(ii.shape)
            # Where they do walk, the snow of the way above and below ends with a round edge.
            bare[i0:i1, j0:j1] *= smooth(9, 20, away)
            walks += [dict(way=name, points=[[one(v) for v in p] for p in q[a:b:4]]) for a, b in sorted(kept)]
            print('   rock to walk down:', ', '.join(f'{far[b - 1] - far[a]:.0f} m at {q[a][0]:.0f} {q[a][1]:.0f}, {np.degrees(np.arctan((y[a] - y[b - 1]) / max(far[b - 1] - far[a], 1))):.0f} degrees' for a, b in sorted(kept)) or 'none', f'and {sum(v[0] for v in rocks) - sum(far[b - 1] - far[a] for a, b in kept):.0f} m that lie under snow')
        every = round(10 / STEP)
        out.append(dict(number='', name=name, colour=colour, points=[[one(x), one(z), 12] for x, z in q[:: every]]))
    if A.eased:  # the snow has rounded the tops off, by a few metres
        for p, high in A.summits.items():
            if isinstance(high, tuple):
                raise_summit(H, *place(*p), high[0] - BASE, 45)
    return out, walks, bare if A.bare else None


def ease(H, q):
    """Lays the snow of a long winter on a way down. A wall in it is cut back above and filled below until it is no steeper than the settings
    say, and the crags beside the line are covered. Where the way goes across a slope, that is a third less steep. 80 m away everything is
    as it was."""
    core, fade, far = 20, 45, 42  # metres on each side that are all snow, metres over which that ends, and cells that are looked at
    most, y = STEP * math.tan(math.radians(A.eased)), gaussian_filter1d(at(H, *q.T).astype('f8'), 4)
    fill_, cut = y.copy(), y.copy()
    for i in range(1, len(y)):
        fill_[i] = max(y[i], fill_[i - 1] - most)
        cut[-1 - i] = min(y[-1 - i], cut[-i] + most)
    # The summit stays as high as it is, and so does the valley.
    t = np.linspace(0, 1, len(y))
    more = gaussian_filter1d(fill_ * (1 - t) + cut * t - y, 6)
    i, j = np.round((q[:, 1] - Z0) / CELL).astype(int), np.round((q[:, 0] - X0) / CELL).astype(int)
    i0, j0 = max(i.min() - 60, 0), max(j.min() - 60, 0)
    part = np.array(H[i0 : i.max() + 61, j0 : j.max() + 61])
    ii, jj = np.mgrid[: part.shape[0], : part.shape[1]]
    away, nearest = cKDTree(np.column_stack([i - i0, j - j0])).query(np.column_stack([ii.ravel(), jj.ravel()]), distance_upper_bound=far)
    on = np.isfinite(away)
    much = np.zeros(part.size, 'f4')
    much[on] = 1 - smooth(core, core + fade, away[on] * CELL)
    lift = np.zeros(part.size, 'f4')
    lift[on] = more[nearest[on]]
    line = np.zeros(part.size, 'f4')
    line[on] = (y + more)[nearest[on]]
    much, lift, line = much.reshape(part.shape), lift.reshape(part.shape), line.reshape(part.shape)
    # Beside a bend the nearest place on the line leaps from one part of it to the next.
    lift, snow = gaussian_filter(lift, 3), gaussian_filter(part, 5)
    across = np.where(much > 0, (line - snow - lift) / 3, 0)
    H[i0 : i.max() + 61, j0 : j.max() + 61] = part + much * (snow - part + lift + gaussian_filter(across, 3))


# ---------- lifts and railways ----------
KINDS = {**A.more_lifts, 'chair_lift': 'chair', 'cable_car': 'cable', 'gondola': 'gondola', 't-bar': 'drag', 'platter': 'drag'}
TALL = {'chair': (9, 4.5), 'gondola': (12, 7), 'cable': (12, 9), 'drag': (6, 3)}  # a usual pylon, and the least air below the rope
one = lambda v: round(float(v), 1)


def find_lifts(H):
    pylon = {(round(e['lat'], 7), round(e['lon'], 7)) for e in read('pylons') if e['type'] == 'node' and tag(e, 'aerialway') == 'pylon'}
    lifts, pairs = [], []
    for e in read('valley'):
        kind = KINDS.get(tag(e, 'aerialway'))
        if e['type'] != 'way' or not kind or (tag(e, 'planned', 'disused:aerialway', 'abandoned') and tag(e, 'name') not in A.working):
            continue
        if tag(e, 'name') in A.left_out:
            continue
        q = line_of(e['geometry'])
        if any((math.dist(at_, q[i]) < 9 if len(at_) == 2 else math.dist(at_[:2], q[i]) + math.dist(at_[2:], q[-1 - i]) < 18) for at_ in A.left_out if not isinstance(at_, str) for i in (0, -1)):
            continue
        real = np.array([(round(g['lat'], 7), round(g['lon'], 7)) in pylon for g in e['geometry']])
        if length(q) < A.shortest:
            continue
        if not inside(q, 10).all():
            print('left out, because it goes off the map:', kind, tag(e, 'name'))
            continue
        y = at(H, *q.T)
        if y[0] > y[-1]:
            q, y, real = q[::-1], y[::-1], real[::-1]
        if A.steepest:  # two drag lifts side by side are one in the game, because each needs a queue of its own
            if any(k == kind and math.dist(a, q[0]) < 14 and math.dist(b, q[-1]) < 14 for k, a, b in pairs):
                print('left out, because it stands beside another:', kind, tag(e, 'name'))
                continue
            pairs.append((kind, q[0].copy(), q[-1].copy()))
        there = next((to for key, to in A.moved.items() if isinstance(key[0], (int, float)) and math.dist(key[:2], q[0]) < 9 and (len(key) == 2 or math.dist(key[2:], q[-1]) < 9)), None)
        for end, to in zip((0, -1), there or A.moved.get((kind, tag(e, 'name')), A.moved.get(tag(e, 'name'), ()))):
            if to:
                q[end], y[end] = to, at(H, *to)
        real &= ~np.array([any(math.dist(p, at_) < 6 for at_ in A.no_pylon) for p in q])
        real[[0, -1]] = True
        usual, air = TALL[kind]
        q, y = q[real], y[real]
        # The pylons are as low as they can be while the rope clears the ground between them. Where even tall ones are not enough,
        # the map has missed a pylon, and one is added at the place where the rope comes nearest to the ground.
        most, added = A.tallest.get(tag(e, 'name'), 70 if kind == 'cable' else usual * 2.2), 0
        while True:
            n, rows, needs, spots = len(q), [], [], []
            for a in range(n - 1):
                span = math.dist(q[a], q[a + 1])
                sag = 0.015 * span
                if A.steepest and kind != 'cable' and span > 300:  # as much as public/ropeway.js lets a long rope hang
                    sag = span * span / 8 / max(900 if kind == 'gondola' else 500, 3 * span)
                for t in np.linspace(0, 1, max(4, int(span / 5)))[1:-1]:
                    spot = q[a] + (q[a + 1] - q[a]) * t
                    lowest = at(H, *spot) + air * min(1, min(t, 1 - t) * span / 40) + sag * 4 * t * (1 - t)
                    row = np.zeros(n + 1)
                    row[a], row[a + 1], row[n] = t - 1, -t, -1
                    rows.append(row)
                    needs.append(y[a] * (1 - t) + y[a + 1] * t - lowest)
                    spots.append((a + 1, spot))
            limits = [(5, 5)] + [(usual, most)] * (n - 2) + [(5, 5), (0, None)]
            h = linprog([1] * n + [1000], A_ub=np.array(rows), b_ub=needs, bounds=limits).x
            if h[-1] < 0.3 or added > 30:
                break
            a, spot = spots[int((np.array(rows)[:, :n] @ h[:n] - needs).argmax())]
            q, y = np.insert(q, a, spot, 0), np.insert(y, a, at(H, *spot))
            added += 1
        h = h[:-1]
        print(kind, tag(e, 'name'), len(q), 'pylons and stations,', added, 'of them added, the tallest', round(h.max()), 'm')
        lift = dict(kind=kind, name=A.renamed.get((kind, tag(e, 'name')), A.renamed.get(tag(e, 'name'), tag(e, 'name'))), points=[[one(x), one(g), one(z), one(t)] for (x, z), g, t in zip(q, y, h)])
        for key, name in (('seats', 'aerialway:occupancy'), ('minutes', 'aerialway:duration')):
            try:
                lift[key] = float(tag(e, name))
            except ValueError:
                pass
        lifts.append(lift)
    # Players tell each other which lift they are on by its place in this list. The lifts that a map gains when it grows to
    # the west therefore come after all of those that it had before.
    return sorted(lifts, key=lambda l: min(p[0] for p in l['points']) < WEST)


def lay(S, H, pts):
    """The points of a track with the height of its rails."""
    surveyed, laid = at(S, pts[:, 0], pts[:, 1]).astype('f8'), at(H, pts[:, 0], pts[:, 1])
    # The snow that is groomed beside the track may move the ground a little, and the track goes with it. It does not follow a
    # run that dives under the railway.
    y = np.where(np.abs(laid - surveyed) < 1.2, laid, surveyed)
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pts[:, :2], axis=0).T))])
    seen = pts[:, 2] != 1
    y = np.interp(d, d[seen], y[seen])
    # A railway has no steps: whatever is steeper than it can climb is a bridge, or a wall that the survey saw.
    even = np.linspace(0, d[-1], max(2, round(d[-1] / 5)))
    ye = gaussian_filter1d(median_filter(np.interp(even, d, y), 9, mode='nearest'), 3, mode='nearest')
    y = np.interp(d, even, ye)
    return [[one(x), one(v), one(z), int(t == 1)] for (x, z, t), v in zip(pts, y)]


def rail_to_snow(H, off, points):
    """Brings the rails to the snow where a run crosses them on the level, and lets them down again over 40 m."""
    q = np.array(points)
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q[:, [0, 2]], axis=0).T))])
    snow = at(H, q[:, 0], q[:, 2]).astype('f8')
    on = at(off, q[:, 0], q[:, 2]) < 1
    apart = on & (np.abs(q[:, 1] - snow) > 3)
    q[on & (snow - q[:, 1] > 2.5), 3] = 1
    level = on & (q[:, 3] == 0) & ~apart
    for i in np.flatnonzero(apart):
        level &= np.abs(d - d[i]) > 15
    k = np.flatnonzero(level)
    if len(k):
        nearest = k[np.abs(d[:, None] - d[k][None]).argmin(1)]
        q[:, 1] += (snow - q[:, 1])[nearest] * (1 - smooth(0, 40, np.abs(d - d[nearest])))
    return [[one(x), one(y), one(z), int(t)] for x, y, z, t in q]


def find_stops():
    stops = {}
    for e in read('nodes'):
        if e['type'] == 'node' and tag(e, 'railway') in ('station', 'halt') and tag(e, 'name'):
            stops.setdefault(tag(e, 'name'), []).append(np.array(place(e['lat'], e['lon'])))
    return stops


def apart(links):
    """Which piece of a net of tracks each place of it belongs to, as a number."""
    of = {}
    for first in links:
        if first in of:
            continue
        of[first], todo = len(set(of.values())), [first]
        while todo:
            for v, *_ in links[todo.pop()]:
                if v not in of:
                    of[v] = of[first]
                    todo.append(v)
    return of


def trace_rail(S):
    """The shortest way along the tracks between the stations, so that no siding or yard is taken for the line. Each point is x, z,
    and 1 in a tunnel or 2 on a bridge. A railway in the settings has a `name`, a `kind` (rail, rack or funicular), the stations that
    it goes `through` and the numbers that its tracks have on the map (`refs`). A funicular is the tracks with its name, from the lowest
    place to the highest. If the map has no stations for it, `ends` names the lower and the upper one. One that people change on half
    way is two railways with the same name, and `part` counts them from the lowest: 0 and 1."""
    import heapq

    tracks = [e for e in read('valley') if tag(e, 'railway') in ('rail', 'narrow_gauge', 'funicular') and e['type'] == 'way']
    lines, stops = [], find_stops()
    for line in A.railways:
        name, kind = line['name'], line['kind']
        links, spot, mine = {}, {}, set()
        for e in tracks:
            # A train stays off the funiculars, and a funicular on its own tracks.
            if tag(e, 'name') != name if kind == 'funicular' else tag(e, 'railway') == 'funicular':
                continue
            own = kind == 'funicular' or tag(e, 'ref') in line['refs']
            ref, hidden = tag(e, 'ref'), 1 if tag(e, 'tunnel') not in ('', 'building_passage') else 2 if tag(e, 'bridge') else 0
            cost = (3 if tag(e, 'service') else 1) * (1 if own else 1.5 if not ref else 6)
            q, keys = line_of(e['geometry']), [(g['lat'], g['lon']) for g in e['geometry']]
            for u, v, a, b in zip(keys, keys[1:], q, q[1:]):
                spot[u], spot[v] = a, b
                if own:
                    mine |= {u, v}
                d = math.dist(a, b) * cost
                links.setdefault(u, []).append((v, d, hidden))
                links.setdefault(v, []).append((u, d, hidden))
        keys, where = list(mine), np.array([spot[k] for k in mine])
        if kind == 'funicular':
            ys = at(S, *where.T)
            if 'part' in line:
                pieces = apart(links)
                low = sorted(range(max(pieces.values()) + 1), key=lambda n: min(y for k, y in zip(keys, ys) if pieces[k] == n))[line['part']]
                keep = [pieces[k] == low for k in keys]
                keys, ys = [k for k, on in zip(keys, keep) if on], ys[keep]
            ends = [keys[int(ys.argmin())], keys[int(ys.argmax())]]
        else:
            ends = []
            for s in line['through']:
                near = [(np.hypot(*(where - p).T).min(), int(np.hypot(*(where - p).T).argmin())) for p in stops.get(s, [])]
                if not near:
                    print('no station called', s)
                    continue
                ends.append(keys[min(near)[1]])
        path, dark = [ends[0]], [0]
        for start, goal in zip(ends, ends[1:]):
            best, came, heap = {start: 0}, {}, [(0, start)]
            while heap:
                d, u = heapq.heappop(heap)
                if u == goal:
                    break
                if d > best[u]:
                    continue
                for v, c, hidden in links[u]:
                    if d + c < best.get(v, 1e12):
                        best[v], came[v] = d + c, (u, hidden)
                        heapq.heappush(heap, (d + c, v))
            if goal not in came:
                print('the tracks of', name, 'do not join up')
                break
            leg, u = [], goal
            while u != start:
                leg.append((u, came[u][1]))
                u = came[u][0]
            for u, hidden in leg[::-1]:
                path.append(u)
                dark.append(hidden)
        q = np.array([spot[k] for k in path])
        # Points no more than 12 m apart. The last number is 1 where the track is in a tunnel.
        pts = [np.array([*q[0], 0.0])]
        for a, b, hidden in zip(q, q[1:], dark[1:]):
            n = max(1, math.ceil(math.dist(a, b) / 12))
            pts += [np.array([*(a + (b - a) * k / n), float(hidden)]) for k in range(1, n + 1)]
        pts = np.array(pts)
        # A line that leaves the map and comes back is two lines here.
        on = np.flatnonzero(np.diff(np.concatenate([[0], inside(pts, 10), [0]]).astype(int)))
        for a, b in zip(on[::2], on[1::2]):
            if b - a > 5:
                lines.append(dict(name=name, kind=kind, points=pts[a:b]))
    return lines


def climb(H, pts):
    """The points of a funicular. It climbs evenly from one level station to the other, in a tunnel wherever the hill is higher."""
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pts[:, :2], axis=0).T))])
    snow = at(H, pts[:, 0], pts[:, 1])
    y = np.interp(d, [LEVEL, d[-1] - LEVEL], snow[[0, -1]])
    under = (snow - y > 3) & (d > LEVEL) & (d < d[-1] - LEVEL)
    return [[one(x), one(v), one(z), int(t)] for (x, z, _), v, t in zip(pts, y, under)]


LEVEL = 32  # metres of level track that a train needs at a station


def find_rail(S, H, off, tracks):
    lines = [{**t, 'points': climb(H, t['points']) if t['kind'] == 'funicular' else rail_to_snow(H, off, lay(S, H, t['points']))} for t in tracks]
    served, stops = [], find_stops()
    for name, spots in stops.items():
        name = A.stations.get(name, name)
        for p in spots if name else ():
            best = min(((math.dist(p, (v[0], v[2])), v) for l in lines for v in l['points']), key=lambda t: t[0], default=(1e9, None))
            if best[0] < 60 and not any(s['name'] == name and math.dist(p, (s['x'], s['z'])) < 200 for s in served):
                served.append(dict(name=name, x=best[1][0], y=best[1][1], z=best[1][2]))
    for line in A.railways:
        for l in lines:
            if l['name'] == line['name'] and 'ends' in line:
                for s, p in zip(line['ends'], (l['points'][0], l['points'][-1])):
                    served.append(dict(name=s, x=p[0], y=p[1], z=p[2]))
    return dict(stations=served, lines=lines)


# ---------- buildings ----------
def in_box(box, q, more):
    """Which points lie in the box of a house, or within so many metres of it."""
    x, z, w, d, a = box
    u, v = q[:, 0] - x, q[:, 1] - z
    c, s = math.cos(a), math.sin(a)
    return (np.abs(u * c - v * s) < w / 2 + more) & (np.abs(u * s + v * c) < d / 2 + more)


BELOW = 7  # metres from a rope down to a roof: 3 for the chair that hangs from it, and 4 of air


def find_ropes(lifts):
    """Points along every rope, 2 m apart, with the height of the rope."""
    out = []
    for l in lifts:
        for a, b in zip(l['points'], l['points'][1:]):
            span = math.dist((a[0], a[2]), (b[0], b[2]))
            t = np.linspace(0, 1, max(2, int(span / 2)))
            y = (a[1] + a[3]) * (1 - t) + (b[1] + b[3]) * t - 0.015 * span * 4 * t * (1 - t)
            out.append(np.column_stack([a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, y]))
    return np.vstack(out or [[[1e9, 1e9, 1e9]]])


def wings(box, q):
    """Cuts the box of a big building into parts of at most 16 m, and keeps the ones that its footprint fills."""
    x, z, w, d, a = box
    c, s = math.cos(a), math.sin(a)
    n, m = math.ceil(w / 16), math.ceil(d / 16)
    shape = Image.new('1', (n * 20, m * 20))
    u, v = (q[:, 0] - x) * c - (q[:, 1] - z) * s, (q[:, 0] - x) * s + (q[:, 1] - z) * c
    ImageDraw.Draw(shape).polygon([((i / w + 0.5) * n * 20, (j / d + 0.5) * m * 20) for i, j in zip(u, v)], fill=1)
    full = np.array(shape).reshape(m, 20, n, 20).mean((1, 3))
    for j, i in np.argwhere(full > 0.45):
        u, v = ((i + 0.5) / n - 0.5) * w, ((j + 0.5) / m - 0.5) * d
        yield x + u * c + v * s, z - u * s + v * c, w / n, d / m, a


def find_houses(S, runs, lifts):
    houses, gone, low = [], 0, 0
    # A house on a run would block it, and the game builds its own stations where lifts begin and end.
    middle = np.vstack([r['p'] for r in runs] or [[[1e9, 1e9]]])
    ropes = find_ropes(lifts)
    ends = np.array([[p[0], p[2]] for l in lifts for p in (l['points'][0], l['points'][-1])] or [[1e9, 1e9]])
    for e in read('build'):
        for outers, _ in shapes([e]):
            for q in outers:
                q = np.array(q)
                if len(q) < 4 or not inside(q, 4).all() or tag(e, 'location') == 'underground':
                    continue
                # The smallest box round the footprint, which always lies along one of its walls.
                best = None
                for u in np.diff(q, axis=0):
                    a = math.atan2(-u[1], u[0])
                    c, s = math.cos(a), math.sin(a)
                    m = np.column_stack([q[:, 0] * c - q[:, 1] * s, q[:, 0] * s + q[:, 1] * c])
                    lo, hi = m.min(0), m.max(0)
                    size = hi - lo
                    if best is None or size.prod() < best[0]:
                        mid = (lo + hi) / 2
                        best = size.prod(), mid[0] * c + mid[1] * s, -mid[0] * s + mid[1] * c, *size, a
                if best[0] < 14 or max(best[3:5]) > 250:
                    continue
                area = 0.5 * abs(np.dot(q[:-1, 0], q[1:, 1]) - np.dot(q[1:, 0], q[:-1, 1]))
                b, box = tag(e, 'building'), best[1:]
                if in_box(box, ends, 1).any() or in_box(box, middle, 1.5).any():
                    gone += 1
                    continue
                if in_box(box, ends, 4).any():
                    b = 'transportation'
                kind = 1 if b in ('train_station', 'transportation') else 2 if b in ('church', 'chapel') else 3 if b == 'hotel' or tag(e, 'tourism') == 'hotel' else 4 if b in ('barn', 'shed', 'farm_auxiliary', 'sty', 'hut', 'cabin') else 0
                try:
                    floors = float(tag(e, 'building:levels')) + float(tag(e, 'roof:levels') or 0) * 0.6
                except ValueError:
                    floors = 2.6 if kind == 1 else 1.4 if kind == 4 or area < 45 else 5 if kind == 3 else 2.6 if area < 160 else 3.4
                high, ground = min(floors, 9) * 2.8, float(at(S, best[1], best[2]))
                over = ropes[in_box(box, ropes[:, :2], 2), 2]
                if len(over) and over.min() - BELOW - ground < high:
                    low += 1
                    high = over.min() - BELOW - ground
                    print(f'house under a rope at {best[1]:.0f}, {best[2]:.0f}:', f'made {high:.1f} m high' if high > 2.5 else 'left out')
                    if high <= 2.5:
                        continue
                # One box round a big building with wings would stand on a high wall of stone where the ground is steep, so each wing
                # gets its own roof and its own ground.
                parts = list(wings(box, q)) if A.wings[0] < best[1] < A.wings[1] and best[0] > 1000 and area < 0.8 * best[0] and kind != 2 else []
                for part in parts or [box]:
                    houses.append((*part, high, kind, float(at(S, part[0], part[1])), area, q))
    print(gone, 'houses left out because they stand on a run or where a lift ends, and', low, 'under a rope')
    return houses


# ---------- packing ----------
def planes(H, low, step):
    """Heights as whole steps above the lowest. Each is stored as how far it is from what its three neighbours make you expect,
    the low bytes of all of them first and then the high ones."""
    q = np.round((H.astype('f8') - low) / step).astype('i8')
    p = np.pad(q, ((1, 0), (1, 0)))
    d = p[1:, 1:] - p[:-1, 1:] - p[1:, :-1] + p[:-1, :-1]
    v = ((d << 1) ^ (d >> 63)).astype('u8')
    assert v.max() < 65536
    return (v & 255).astype('u1').tobytes() + (v >> 8).astype('u1').tobytes()


squeeze = lambda b: zlib.compress(b, 9)


def noise(shape, spacing, dice, r0=0):
    """A slow random field, from 0 to 1, that has a new value every so many pixels."""
    h, w = shape
    n = dice.random((h // spacing + 3, w // spacing + 3)).astype('f4')
    v, u = np.arange(h) / spacing, np.arange(w) / spacing
    return np.stack([map_coordinates(n, [np.full(w, a), u], order=1) for a in v])


def plant(H, off, cover, wood, bush, clear):
    """Trees for every chunk. Woods are thick inside, open towards their edges and thin out up to the tree line."""
    dice = np.random.default_rng(7)
    GAP = 6.5  # metres between trees where a wood is thickest
    clump = noise((ROWS * SIZE // 8, WIDE // 8), 7, dice)
    out = {}
    for row in range(ROWS):
        # The strip has a margin, so that the distance to the edge of the wood is right at the edges of a chunk.
        z0 = NORTH + row * SIZE
        r0 = (z0 - Z0) // CELL
        lo, hi = max(r0 - 20, 0), min(r0 + SIZE // CELL + 20, H_)
        w, h = wood[lo:hi], gaussian_filter(np.array(H[lo:hi]), 1)
        deep = np.minimum(distance_transform_edt(w) * CELL, 40)
        gz, gx = np.gradient(h, CELL)
        steep = np.degrees(np.arctan(np.hypot(gx, gz)))
        ok = (clear[lo:hi] == 0) & (np.array(off[lo:hi]) > 3) & (steep < 47) & np.isin(cover[lo:hi], (SNOW, FOREST, SCREE))
        n, m = int(SIZE / GAP), int(WIDE / GAP)
        z = z0 + (np.arange(n)[:, None] + dice.random((n, m))) * SIZE / n
        x = LEFT + (np.arange(m)[None] + dice.random((n, m))) * WIDE / m
        i, j = np.round((z - Z0) / CELL).astype(int) - lo, np.round((x - X0) / CELL).astype(int)
        up = h[i, j] + BASE  # metres above the sea
        lumps = clump[np.clip(((z - NORTH) / 8).astype(int), 0, clump.shape[0] - 1), np.clip(((x - LEFT) / 8).astype(int), 0, clump.shape[1] - 1)]
        high = smooth(1700, 2200, up)
        chance = np.where(w[i, j] > 0, (0.3 + 0.65 * smooth(2, 26, deep[i, j])) * (1 - 0.85 * high) * (0.45 + 1.1 * smooth(0.25, 0.75, lumps)), 0)
        chance = np.maximum(chance, np.where(bush[lo:hi][i, j] > 0, 0.05 * (1 - high), 0))
        yes = (dice.random((n, m)) < chance) & ok[i, j]
        tall = (13 + 13 * dice.random((n, m))) * (1 - 0.55 * high) * (0.7 + 0.3 * smooth(0, 20, deep[i, j]))
        bare = dice.random((n, m)) < 0.45 * (1 - smooth(900, 1350, up))
        t = np.column_stack([x[yes], z[yes], tall[yes], bare[yes]])
        dice.shuffle(t)  # so that a game that draws only the first half of the trees still draws the whole wood
        c = np.floor((t[:, 0] - WEST) / SIZE).astype(int)
        for column in range(FIRST, COLUMNS):
            out[column, row] = t[c == column]
    return out


def seen_trees(H, off, cover, clear):
    """The trees that really stand there, for every chunk. canopy.py finds them."""
    dice = np.random.default_rng(7)
    seen = np.load(DATA / 'canopy.npy', mmap_mode='r')
    t = canopy.tops(seen)
    t = np.vstack([t, canopy.fill(seen, t)])
    # The canopy has pixels of 1 m, and the first of them begins where the first one of the survey does.
    t[:, :2] += dice.uniform(-0.4, 0.4, (len(t), 2)) + [X0 - 0.5 + A.canopy_off[0], Z0 - 0.5 + A.canopy_off[1]]
    t = t[(np.abs(t[:, 1]) < -NORTH) & (t[:, 0] > LEFT) & (t[:, 0] < -WEST)]
    i, j = np.round((t[:, 1] - Z0) / CELL).astype(int), np.round((t[:, 0] - X0) / CELL).astype(int)
    up, steep = H[i, j] + BASE, np.hypot(H[i + 1, j] - H[i - 1, j], H[i, j + 1] - H[i, j - 1]) / (2 * CELL)
    ok = (clear[i, j] == 0) & (off[i, j] > 2.5) & (steep < 1.5) & np.isin(cover[i, j], (SNOW, FOREST, SCREE, ROCK))
    # Above the last trees it is boulders and their shadows that look like something.
    ok &= up < A.tree_line
    t, up = t[ok], up[ok]
    keep = canopy.thin(t, A.grove)
    print(len(t), 'trees were seen or stand between those, and', int(keep.sum()), 'of them stay')
    bare = dice.random(len(t)) < 0.45 * (1 - smooth(900, 1350, up))
    t = np.column_stack([t[:, :2], np.clip(t[:, 2], 3.25, 29.5), bare])[keep]
    dice.shuffle(t)
    c, r = np.floor((t[:, 0] - WEST) / SIZE).astype(int), np.floor((t[:, 1] - NORTH) / SIZE).astype(int)
    return {(a, b): t[(c == a) & (r == b)] for b in range(ROWS) for a in range(FIRST, COLUMNS)}


def draw_cover(H, off, lifts, rail, houses):
    """What lies where, and where no tree may stand."""
    land, roads = read('land'), read('ways')
    of = lambda key, *values: list(shapes([e for e in land if tag(e, key) in values and tag(e, 'natural') != 'cliff']))
    wood, bush, c, clear = Canvas(), Canvas(), Canvas(), Canvas()
    woods = of('natural', 'wood') + of('landuse', 'forest')
    wood.fill(woods, 1)
    bush.fill(of('natural', 'scrub'), 1)
    c.fill(woods, FOREST)
    c.fill(of('natural', 'scree', 'shingle'), SCREE)
    c.fill(of('natural', 'bare_rock'), ROCK)
    c.fill(of('natural', 'glacier'), GLACIER)
    cover = np.array(c.map)
    for r0 in range(0, H_, 500):
        lo, hi = max(r0 - 8, 0), min(r0 + 508, H_)
        gz, gx = np.gradient(gaussian_filter(np.array(H[lo:hi]), 1), CELL)
        steep = np.degrees(np.arctan(np.hypot(gx, gz)))[r0 - lo : r0 - lo + 500]
        s = cover[r0 : r0 + 500]
        # Snow stays on rock that is not steep, and nothing else holds snow where it is very steep.
        s[(s == ROCK) & (steep < 40)] = SNOW
        s[steep > 52] = ROCK
    c.im = Image.fromarray(cover)
    c.pen = ImageDraw.Draw(c.im)
    c.fill(of('natural', 'water'), WATER)
    for e in land:
        kind = tag(e, 'waterway')
        if kind in ('river', 'canal') or (kind == 'stream' and tag(e, 'intermittent') != 'yes' and not tag(e, 'tunnel')):
            c.line(line_of(e['geometry']), 9 if kind == 'river' else 2, WATER)
    for e in roads:
        if tag(e, 'tunnel') or e['type'] != 'way':
            continue
        kind = tag(e, 'highway')
        wide = {'secondary': 7, 'primary': 8, 'tertiary': 6, 'track': 2, 'service': 3}.get(kind, 4)
        c.line(line_of(e['geometry']), wide, ROAD)
        clear.line(line_of(e['geometry']), wide + 6, 1)
    for l in rail['lines']:
        for a, b in zip(l['points'], l['points'][1:]):
            if not b[3]:
                c.line([(a[0], a[2]), (b[0], b[2])], 3, RAIL)
                clear.line([(a[0], a[2]), (b[0], b[2])], 12, 1)
    cover = np.array(c.map)
    for r0 in range(0, H_, 500):
        cover[r0 : r0 + 500][np.array(off[r0 : r0 + 500]) <= 0] = PISTE
    c.im = Image.fromarray(cover)
    c.pen = ImageDraw.Draw(c.im)
    c.fill([([h[8 + 1]], []) for h in houses], BUILDING)
    for h in houses:
        clear.pen.ellipse([*clear.to([(h[0] - max(h[2:4]) / 2 - 4, h[1] - max(h[2:4]) / 2 - 4)])[0], *clear.to([(h[0] + max(h[2:4]) / 2 + 4, h[1] + max(h[2:4]) / 2 + 4)])[0]], fill=1)
    for l in lifts:
        for a, b in zip(l['points'], l['points'][1:]):
            n = max(2, int(math.dist(a, b) / 20))
            t = np.linspace(0, 1, n)[:, None]
            q = np.array(a) * (1 - t) + np.array(b) * t
            # A cable car that is high above a wood needs no gap in it.
            q = q[q[:, 1] + q[:, 3] - at(H, q[:, 0], q[:, 2]) < 45]
            for p, r in zip(q, q[1:]):
                if math.dist(p, r) < 45:
                    clear.line([(p[0], p[2]), (r[0], r[2])], 14, 1)
    return np.asarray(c.im), wood.map, bush.map, clear.map


def keep_trees(column, row, trees, off):
    """The trees that an earlier version of this chunk has, without those that a run has reached. A small change to a run then
    changes only the chunks that it goes through, and not every wood in the valley."""
    f = OUT / f'{column}_{row}.bin'
    if not f.exists():
        return trees
    b = zlib.decompress(f.read_bytes())
    side, wide, n = *struct.unpack_from('<HH', b, 4), struct.unpack_from('<H', b, 16)[0]
    at_, u1 = 32 + 2 * side * side + wide * wide, np.frombuffer(b, 'u1')
    x, z = np.frombuffer(b, '<u2', 2 * n, at_).reshape(2, n) / 128
    x, z = x + WEST + column * SIZE, z + NORTH + row * SIZE
    t = np.column_stack([x, z, u1[at_ + 4 * n : at_ + 5 * n] / 4, u1[at_ + 5 * n : at_ + 6 * n]])
    return t[off[np.round((z - Z0) / CELL).astype(int), np.round((x - X0) / CELL).astype(int)] > 0.1]


def write_chunk(column, row, H, cover, trees, houses):
    x0, z0 = WEST + column * SIZE, NORTH + row * SIZE
    r, c, n = (z0 - Z0) // CELL, (x0 - X0) // CELL, SIZE // CELL
    h = np.array(H[r - EDGE : r + n + EDGE, c - EDGE : c + n + EDGE])
    step = 1 / 32
    # Every height is counted from the one in the corner, which may be 1000 m above this and no more, so under a high wall some are below it.
    low = max(math.floor(h.min()) - 4, math.floor(h[0, 0]) - 1000)
    assert all(b[7] >= low for b in houses), 'a house lies too far below the corner of its chunk'
    t = trees[:16000]
    u16 = lambda v: np.clip(np.round(v), 0, 65535).astype('<u2').tobytes()
    body = planes(h, low, step) + cover[r : r + n, c : c + n].tobytes()
    body += u16((t[:, 0] - x0) * 128) + u16((t[:, 1] - z0) * 128)
    body += np.clip(np.round(t[:, 2] * 4), 0, 255).astype('u1').tobytes() + t[:, 3].astype('u1').tobytes()
    for b in houses:
        turn = (b[4] / (2 * math.pi)) % 1
        body += u16(np.array([(b[0] - x0) * 128, (b[1] - z0) * 128, b[2] * 64, b[3] * 64, turn * 65535.99 // 1, (b[7] - low) / step, b[5] * 16, b[6]]))
    head = struct.pack('<IHHffHH12x', 0x32434757, n + 2 * EDGE, n, low, step, len(t), len(houses))
    data = squeeze(head + body)
    (OUT / f'{column}_{row}.bin').write_bytes(data)
    return len(data)


# ---------- the far map ----------
def far_grid(S, H, cover, peaks):
    """The valley at 16 m. A height is the mean of the ground round it, but a peak keeps its real height."""
    k = 8
    w, h = WIDE // 16, ROWS * SIZE // 16
    out, most = np.zeros((h, w), 'f4'), np.zeros((h, w), 'u1')
    c0, r0 = (LEFT - X0) // CELL, (NORTH - Z0) // CELL
    for r in range(h):
        i = r0 + r * k
        a = np.array(H[i - 6 : i + 7, c0 - 6 : c0 + w * k + 7], 'f8')
        g = np.exp(-(np.arange(-6, 7) ** 2) / (2 * 2.6**2))
        g /= g.sum()
        line = g @ a
        out[r] = np.stack([line[6 + d : 6 + d + w * k : k] * g[d + 6] for d in range(-6, 7)]).sum(0)
        s = cover[i - 4 : i + 4, c0 - 4 : c0 - 4 + w * k].reshape(8, w, k).transpose(1, 0, 2).reshape(w, 64)
        count = np.stack([(s == v).sum(1) for v in range(10)]).astype('f4')
        # A run is a narrow thing, and it is what people look for from far away.
        count[PISTE] *= 2.2
        count[[ROAD, RAIL, BUILDING]] *= 0.8
        most[r] = count.argmax(0)
    for x, z, y in peaks:
        i, j = round((z - NORTH) / 16), round((x - LEFT) / 16)
        if 0 <= i < h and 0 <= j < w:
            out[i, j] = max(out[i, j], y)
    return out, most


RIM = LEFT - A.rim[0], NORTH - A.rim[1]  # the north-west corner of the land round the map


def squares(lat, lon):
    """The Copernicus squares of one degree that some places lie in, by the latitude and the longitude of their south-west corner."""
    return sorted({(int(a), int(b)) for a, b in zip(np.floor(lat).ravel(), np.floor(lon).ravel())})


def rim_places():
    w, h = (A.rim[0] + WIDE + A.rim[2]) // 64, (A.rim[1] + ROWS * SIZE + A.rim[3]) // 64
    xx, zz = np.meshgrid(RIM[0] + np.arange(w) * 64, RIM[1] + np.arange(h) * 64)
    return GRID.back(xx + MIDDLE[0], MIDDLE[1] - zz)


square = lambda north, east: f'{"NS"[north < 0]}{abs(north):02}_{"EW"[east < 0]}{abs(east):03}'


def rim_grid(near, near_cover):
    """The land round the valley at 64 m, from the Copernicus model of the earth, with the survey in the middle."""
    lat, lon = rim_places()
    (h, w), cell = lat.shape, 64
    out = np.zeros((h, w), 'f4')
    for north, east in squares(lat, lon):
        im = Image.open(DATA / 'rim' / f'{square(north, east)}.tif')
        wide, high = im.size
        u, v = (lon - east) * wide - 0.5, (north + 1 - lat) * high - 0.5
        on = (lon >= east) & (lon < east + 1) & (lat >= north) & (lat < north + 1)
        box = [int(u[on].min()) - 3, int(v[on].min()) - 3, int(u[on].max()) + 4, int(v[on].max()) + 4]
        box = [max(box[0], 0), max(box[1], 0), min(box[2], wide), min(box[3], high)]
        a = gaussian_filter(np.asarray(im.crop(box), 'f4'), (0.7, 1.0))
        out[on] = map_coordinates(a, [v[on] - box[1], u[on] - box[0]], order=1, mode='nearest') - BASE
    gz, gx = np.gradient(out, cell)
    steep, up = np.degrees(np.arctan(np.hypot(gx, gz))), out + BASE
    cover = np.where(steep > 42, ROCK, np.where((up < 1850) & (steep > 14), FOREST, np.where((up > A.ice) & (steep < 28), GLACIER, SNOW))).astype('u1')
    i, j = (NORTH - RIM[1]) // cell, (LEFT - RIM[0]) // cell
    a, c = near[::4, ::4], near_cover[::4, ::4]
    # The two sources differ by a few metres, which is spread over the last kilometre before the survey begins.
    gap = a - out[i : i + a.shape[0], j : j + a.shape[1]]
    print('the rim differs from the survey by', np.median(gap).round(1), 'm in the middle, and', np.percentile(np.abs(gap), 95).round(1), 'm at the 95th percentile')
    ii, jj = np.mgrid[:h, :w]
    ci, cj = np.clip(ii - i, 0, a.shape[0] - 1), np.clip(jj - j, 0, a.shape[1] - 1)
    away = np.hypot(ii - i - ci, jj - j - cj) * cell
    out += gap[ci, cj] * (1 - smooth(0, 900, away))
    out[i : i + a.shape[0], j : j + a.shape[1]] = a
    if A.sea:
        wet = (out + BASE < 0.6) & (away > 0)
        out[wet], cover[wet] = -3 - BASE, WATER
    cover[i : i + a.shape[0], j : j + a.shape[1]] = c
    return out, cover


def write_far(near, near_cover, rim, rim_cover):
    head, body = struct.pack('<II', 0x32464757, 0), b''
    for h, c, x, z, cell, step in ((near, near_cover, LEFT, NORTH, 16, 0.25), (rim, rim_cover, *RIM, 64, 1)):
        low = math.floor(h.min())
        head += struct.pack('<HHfffff', h.shape[1], h.shape[0], x, z, cell, low, step)
        body += planes(h, low, step) + c.tobytes()
    data = squeeze(head.ljust(64, b'\0') + body)
    (OUT / 'far.bin').write_bytes(data)
    print('far.bin', len(data))


def write_streams():
    """The rivers and the streams, for a map that tools/scenery.py does not go over."""
    out = []
    for e in read('land'):
        kind = tag(e, 'waterway')
        if kind not in ('river', 'stream', 'canal') or tag(e, 'intermittent') == 'yes' or tag(e, 'tunnel') or not e.get('geometry'):
            continue
        p = np.array(line_of(e['geometry']))
        on = inside(p, 20)
        for part in np.split(p, np.flatnonzero(np.diff(on.astype(int))) + 1):
            if len(part) > 1 and inside(part[:1], 20)[0]:
                x, z = np.round(resample(part, 6).T * 8).astype(int)
                out.append([30 if kind == 'river' else 14, *(np.diff(v, prepend=0).tolist() for v in (x, z))])
    (OUT / 'water.bin').write_bytes(zlib.compress(json.dumps(dict(streams=out), separators=(',', ':')).encode(), 9))
    print(len(out), 'rivers and streams')


# ---------- how steep the runs are, against the survey ----------
def report(S, H, runs):
    if not runs:
        return
    n = round(40 / STEP)
    lines = ['| Run | Colour | Length, m | Drop, m | Mean, survey | Mean, shipped | Steepest 40 m, survey | Steepest 40 m, shipped | 95 of 100 places differ by less than |', '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |']
    every, bad = [], []
    for r in runs:
        far = length(r['p'])
        if far <= 300:
            continue
        a, b = at(S, *r['p'].T).astype('f8'), np.round(at(H, *r['p'].T) * 32) / 32
        s = [np.degrees(np.arctan((h[:-n] - h[n:]) / (n * STEP))) for h in (a, b)]
        d = np.abs(s[0] - s[1])
        mean = [math.degrees(math.atan((h[0] - h[-1]) / far)) for h in (a, b)]
        name = f'{r["number"]} {r["name"]}'.strip() or 'no name'
        lines.append(f'| {name} | {r["colour"]} | {far:.0f} | {b[0] - b[-1]:.0f} | {mean[0]:.1f}° | {mean[1]:.1f}° | {s[0].max():.1f}° | {s[1].max():.1f}° | {np.percentile(d, 95):.1f}° |')
        every.append(d)
        if abs(s[0].max() - s[1].max()) > 1.5:
            k = int((s[0] if s[0].max() > s[1].max() else s[1]).argmax())
            bad.append(f'{name} ({r["colour"]}, {far:.0f} m): steepest {s[0].max():.1f} and {s[1].max():.1f}, at {r["p"][k + n // 2].round().tolist()}, dug under or over something: {bool(r["dig"][k : k + n].max() > DIG)}')
    d = np.concatenate(every)
    lines.append(f'\nOver all these runs, half of the places differ by less than {np.median(d):.2f}°, and {(d > 1.5).mean():.1%} differ by more than 1.5°.')
    (WORK / 'steepness.md').write_text('\n'.join(lines))
    print('\n'.join(lines))
    print('\n'.join(bad))
    print('hollows that are left in the runs: metres along, x, z, depth')
    for r in runs:
        for d in dips(r['p'], at(H, *r['p'].T)):
            print(' ', r['number'], r['name'], r['colour'], *d)


def make():
    WORK.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    S = survey()
    tracks = trace_rail(S)
    runs = find_runs(S, tracks)
    print(len(runs), 'runs,', round(sum(length(r['p']) for r in runs) / 1000, 1), 'km')
    H, off = groom(S, runs)
    if A.steepest:
        H, off, runs = tame(S, H, off, runs)
    downs = find_downs(H) if A.downs else []


    downs, walks, bare = find_downs(H) if A.downs else ([], [], None)
    report(S, H, runs)
    lifts, rail = find_lifts(H), find_rail(S, H, off, tracks)
    houses = find_houses(H, runs, lifts)
    cover, wood, bush, clear = draw_cover(H, off, lifts, rail, houses)
    np.save(WORK / 'cover.npy', cover)
    planted = seen_trees(H, off, cover, clear) if A.canopy else plant(H, off, cover, wood, bush, clear)
    trees = {k: keep_trees(*k, t, off) for k, t in planted.items()}
    nodes = read('nodes') + [e for e in read('valley') if e['type'] == 'node']
    nodes += [dict(type='node', tags={'name': name, 'place' if kind == 'hamlet' else 'natural': kind}, lat=lat, lon=lon) for name, kind, lat, lon in A.more_places]
    places, peaks = [], []
    for e in nodes:
        kind = tag(e, 'place') or tag(e, 'natural')
        name = A.titles.get(tag(e, 'name'), A.renamed.get(tag(e, 'name'), tag(e, 'name')))
        if e['type'] != 'node' or kind not in ('village', 'hamlet', 'peak', 'saddle') or not name:
            continue
        if name.isdigit():  # a top without a name, which has its height for one
            name = f'{"Peak" if kind == "peak" else "Pass"} {name}'
        x, z = place(e['lat'], e['lon'])
        if not inside(np.array([[x, z]]), 20)[0]:
            continue
        # Where the whole top was lifted, the summit is where the survey has it, which may be a few steps beside the one on the map.
        if any(isinstance(high, tuple) and math.dist((x, z), place(*p)) < 40 for p, high in A.summits.items()):
            i, j, n = round((z - Z0) / CELL), round((x - X0) / CELL), 45
            a, b = np.unravel_index(np.argmax(H[i - n : i + n + 1, j - n : j + n + 1]), (2 * n + 1, 2 * n + 1))
            x, z = X0 + (j - n + b) * CELL, Z0 + (i - n + a) * CELL
        if kind == 'peak':
            i, j = round((z - Z0) / CELL), round((x - X0) / CELL)
            y = float(np.max(H[max(i - 12, 0) : i + 13, max(j - 12, 0) : j + 13]))
            peaks.append((x, z, y))
        else:
            y = float(at(H, x, z))
        places.append(dict(name=name, kind=kind, x=one(x), y=one(y), z=one(z)))
    for e in read('build'):
        if tag(e, 'building') in ('church', 'chapel') and tag(e, 'name'):
            x, z = next(shapes([e]))[0][0].mean(0)
            if inside(np.array([[x, z]]))[0]:
                places.append(dict(name=A.renamed.get(tag(e, 'name'), tag(e, 'name')), kind='church', x=one(x), y=one(at(H, x, z)), z=one(z)))
    for_the_model(S, np.vstack(list(planted.values())) if A.canopy else None)
    near, near_cover = far_grid(S, H, cover, peaks)
    rim, rim_cover = rim_grid(near, near_cover)
    write_far(near, near_cover, rim, rim_cover)
    if A.bare:
        write_rock(bare, bare_rock(H, rim))
    if A.streams:
        write_streams()
    by = {}
    for b in houses:
        by.setdefault((math.floor((b[0] - WEST) / SIZE), math.floor((b[1] - NORTH) / SIZE)), []).append(b)
    sizes = {(c, r): write_chunk(c, r, H, cover, trees[c, r], by.get((c, r), [])) for r in range(ROWS) for c in range(FIRST, COLUMNS) if c >= 0 or r < DEEP}
    every = round(6 / STEP)
    kept = lambda n: np.unique(np.append(np.arange(0, n - every // 2, every), n - 1))
    start = {}
    if A.start:
        first = max((r for r in runs if r['number'] == A.start[1]), key=lambda r: r['y'][0])
        way = first['p'][20] - first['p'][0]
        start = dict(start=dict(name=A.start[0], x=one(first['p'][4][0]), z=one(first['p'][4][1]), yaw=round(math.atan2(way[0], way[1]), 3)))
    area = dict(
        base=BASE,
        chunk=SIZE,
        cell=CELL,
        west=WEST,
        north=NORTH,
        first=FIRST,
        deep=DEEP,
        columns=COLUMNS,
        rows=ROWS,
        **start,
        **({'wood': 1} if A.canopy else {}),
        runs=[
            dict(number=r['number'], name=r['name'], colour=r['colour'], points=[[one(v) for v in p] for p in np.column_stack([r['p'], r['wide']])[kept(len(r['p']))]])
            for r in runs
        ],
        lifts=lifts,
        rail=rail,
        **({'downs': downs} if A.downs else {}),
        **({'walks': walks} if walks else {}),
        **({'sea': -BASE} if A.sea else {}),
        lodges=[dict(kind=k, x=x, y=one(at(H, x, z)), z=z) for k, x, z in A.lodges],
        places=places,
    )
    (OUT / 'area.json').write_text(json.dumps(area, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('area.json', (OUT / 'area.json').stat().st_size)
    most = max(sizes, key=sizes.get)
    total = sum(f.stat().st_size for f in OUT.iterdir())
    print(f'{len(sizes)} chunks, {sum(sizes.values()) / 1e6:.1f} MB, the largest is {most[0]}_{most[1]}.bin with {sizes[most] / 1000:.0f} kB, and everything is {total / 1e6:.1f} MB')
    print(sum(len(t) for t in trees.values()), 'trees,', len(houses), 'houses,', len(lifts), 'lifts,', len(rail['lines']), 'railway lines,', [s['name'] for s in rail['stations']])
    print('heights', round(float(H.min()) + BASE), 'to', round(float(H.max()) + BASE), 'm;', len(places), 'places')


def for_the_model(S, trees):
    """What tools/relief.js needs: the heights every 4 m, and the lines of the map in the metres of the game. `relief` in the
    settings has the summit to fly to (`top`), how high the forest goes (`trees`), and `villages`: the latitude and longitude of each,
    how many houses to draw, and how many metres it spreads over. Where the real trees are
    known, a few thousand of them stand for all, and otherwise it finds places for them itself."""
    h = np.concatenate([S[r : r + 500].reshape(250, 2, W // 2, 2).mean((1, 3)) for r in range(0, H_, 500)])
    np.save(WORK / 'heights.npy', h + np.float32(BASE))
    ways = [dict(tags=e['tags'], points=line_of(e['geometry']).tolist()) for e in read('valley') if e['type'] == 'way' and e.get('geometry')]
    villages = [dict(at=place(lat, lon), houses=n, metres=far) for lat, lon, n, far in A.relief['villages']]
    about = dict(x=X0 - 1, z=Z0 - 1, wide=WIDE, middle=MIDDLE, trees=A.relief['trees'], top=place(*A.relief['top']), villages=villages, ways=ways)
    if trees is not None:
        some = np.random.default_rng(3).choice(len(trees), min(len(trees), round(WIDE * -2 * NORTH / 20000)), replace=False)
        about['seen'] = np.round(trees[some, :2]).astype(int).tolist()
    (WORK / 'lines.json').write_text(json.dumps(about))


# ---------- fetching ----------
OVERPASS = ('https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter')
QUERIES = dict(
    valley='(way["piste:type"=downhill];way[aerialway];way[railway~"^(rail|narrow_gauge|funicular)$"];node[place];);out geom;',
    pylons='way[aerialway];node(w)[aerialway];out body;',
    pistes='relation["piste:type"=downhill];out geom;',
    nodes='(node[railway~"^(station|halt)$"];node[natural~"^(peak|saddle)$"];);out body;',
    ways='way[highway~"^(primary|secondary|tertiary|unclassified|residential|service|track|living_street|pedestrian)$"];out geom;',
    build='wr[building];out geom;',
    land='(wr[natural~"^(wood|scrub|scree|bare_rock|glacier|water|shingle|cliff)$"];wr[landuse=forest];way[waterway~"^(river|stream|canal)$"];);out geom;',
)


def load(url, to, data=None, good=lambda b: True):
    """Fetches one file, unless it is there already. The answer says whether it is there now."""
    if to.exists():
        return True
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data, {'User-Agent': 'terrain-tools/1.0'}), timeout=300) as r:
            b = r.read()
    except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
        if getattr(e, 'code', 0) not in (403, 404):
            print(url, e)
        return False
    if not good(b):
        return False
    to.with_suffix('.part').write_bytes(b)
    to.with_suffix('.part').rename(to)
    return True


CANOPY = '/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm/{}.tif'


def fetch_canopy():
    """How high whatever grows stands above the ground, for every metre, from pictures that satellites took. By Meta and the World
    Resources Institute. It needs rasterio."""
    to = DATA / 'canopy.npy'
    if to.exists():
        return
    import rasterio
    from rasterio.warp import Resampling, reproject

    lat, lon = GRID.back(np.array([X0, X0, X0 + W * CELL, X0 + W * CELL]) + MIDDLE[0], MIDDLE[1] - np.array([Z0, Z0 + H_ * CELL] * 2))
    x, y = (lon + 180) / 360 * 1024, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * 1024
    out = np.zeros((H_ * CELL, W * CELL), 'u1')
    # Pixel (0, 0) of the survey is 2 m wide, and its middle is at (X0, Z0).
    grid = rasterio.transform.from_origin(X0 + MIDDLE[0] - 1, MIDDLE[1] - Z0 + 1, 1, 1)
    for i in range(int(x.min()), int(x.max()) + 1):
        for j in range(int(y.min()), int(y.max()) + 1):
            name = ''.join(str((i >> b & 1) + 2 * (j >> b & 1)) for b in range(9, -1, -1))
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open(CANOPY.format(name)) as f:
                part = np.zeros_like(out)
                reproject(rasterio.band(f, 1), part, dst_transform=grid, dst_crs=A.canopy, resampling=Resampling.bilinear, num_threads=4)
                np.maximum(out, part, out=out)
    np.save(to, out)


def corners():
    """The south, west, north and east of the map."""
    lat, lon = GRID.back(np.array([LEFT, LEFT, -WEST, -WEST]) + MIDDLE[0], MIDDLE[1] - np.array([NORTH, -NORTH] * 2))
    return lat.min(), lon.min(), lat.max(), lon.max()


def buildings():
    import buildings

    buildings.make(NAME, A, place, inside, [float(v) for v in corners()], DATA)


def fetch():
    for part in ('tiles', 'rim', 'osm'):
        (DATA / part).mkdir(parents=True, exist_ok=True)
    missing = []
    for north, east in squares(*rim_places()):
        name = 'Copernicus_DSM_COG_10_{}_00_{}_00_DEM'.format(*square(north, east).split('_'))
        if not load(f'https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif', DATA / 'rim' / f'{square(north, east)}.tif'):
            missing.append(name)
    if A.canopy:
        fetch_canopy()

    def square_kilometre(at):
        to = DATA / 'tiles' / f'{at[0]}-{at[1]}.tif'
        if hasattr(GRID, 'fetch'):
            if not to.exists():
                GRID.fetch(*at, to.with_suffix('.part.tif'))
                to.with_suffix('.part.tif').rename(to)
        elif not any(load(u, to) for u in GRID.files(*at)[1]):
            missing.append(to.name)

    with ThreadPoolExecutor(8 if hasattr(GRID, 'fetch') else 1) as pool:
        list(pool.map(square_kilometre, [(e, n) for e in range(E0, E0 + TILES) for n in range(N0, N0 - DOWN, -1)]))
    if getattr(GRID, 'coarse', None):
        print(len(GRID.coarse), 'pictures of heights came from the Copernicus model')
    around = corners()
    if A.source == 'overture':
        import overture

        if not (DATA / 'osm' / 'land.json').exists():
            overture.fetch(around, DATA / 'osm')
        print('missing:', ', '.join(missing) or 'nothing')
        return
    box = ','.join(f'{v:.4f}' for v in around)
    whole = lambda b: b'"elements"' in b and b'"remark"' not in b
    for name, query in QUERIES.items():
        data = urllib.parse.urlencode(dict(data=f'[out:json][timeout:240][bbox:{box}];{query}')).encode()
        to = DATA / 'osm' / f'{name}.json'
        if to.exists():
            continue
        # The servers are shared by everybody, so each question is asked once at a time, with a pause after it.
        for url in OVERPASS * 2:
            if load(url, to, data, whole):
                break
            time.sleep(20)
        else:
            missing.append(name)
        time.sleep(5)
    print('missing:', ', '.join(missing) or 'nothing')


if __name__ == '__main__':
    dict(fetch=fetch, make=make, buildings=buildings)[TASK]()
