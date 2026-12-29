"""Answers the questions that area.py has for OpenStreetMap from Overture Maps instead, which is a copy of the same map that lies in a
public bucket and is made again every month. It is for places from which the servers of OpenStreetMap cannot be reached, and it is
quicker. It needs pyarrow and shapely. The answers have the shape that the Overpass API gives them, so that nothing else has to know."""
import json
import os
import re
from concurrent.futures import ThreadPoolExecutor

import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
import shapely
from shapely.ops import substring

BUCKET = 'overturemaps-us-west-2'
TABLES = dict(land_use='base', infrastructure='base', land='base', water='base', building='buildings', segment='transportation', division='divisions', place='places')
ROADS = ('primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service', 'track', 'living_street', 'pedestrian')
INNS = ('hotel', 'resort', 'lodge', 'hostel', 'guest_house', 'service_apartment')
RAILS = dict(standard_gauge='rail', narrow_gauge='narrow_gauge', funicular='funicular')


def tables(box):
    """Everything in a box of south, west, north and east."""
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
    newest = max(f.path for f in s3.get_file_info(fs.FileSelector(f'{BUCKET}/release')))
    print('Overture Maps', newest.split('/')[-1])
    side = lambda name: pc.field('bbox', name)
    here = (side('ymax') > box[0]) & (side('xmax') > box[1]) & (side('ymin') < box[2]) & (side('xmin') < box[3])
    get = lambda name: ds.dataset(f'{newest}/theme={TABLES[name]}/type={name}', filesystem=s3).to_table(filter=here).to_pylist()
    with ThreadPoolExecutor(len(TABLES)) as pool:
        return dict(zip(TABLES, pool.map(get, TABLES)))


# The map knows places to seven decimals. Pieces of a line that has been cut have to meet in the same one.
points = lambda line: [dict(lat=round(y, 7), lon=round(x, 7)) for x, y, *_ in line.coords]


latin = lambda name: not re.search('[^\\W\\d_a-zA-Z\u00c0-\u024f\u1e00-\u1eff]', name)


def element(row, **tags):
    """A row as an element of OpenStreetMap. A shape with holes, or one of several parts, is a relation, as it is there."""
    shape = shapely.from_wkb(row['geometry'])
    tags = {**dict(row.get('source_tags') or []), **{k: v for k, v in tags.items() if v}}
    names = row.get('names') or {}
    name = names.get('primary')
    if name:
        tags.setdefault('name', name)
    # What is written in other letters has an English name on the map as well, more often than not.
    if not latin(tags.get('name', '')):
        others = [tags.get('name:en'), dict(names.get('common') or []).get('en'), tags.get('int_name'), tags.get('name:ja_rm'), tags.get('name:ja-Latn'), tags.get('piste:name:en')]
        # Some have it in two or three scripts, one after the other.
        others.append(' '.join(w for w in tags['name'].split() if latin(w) and re.search('[a-z]', w)))
        tags['name'] = next((n for n in others if n and latin(n)), tags['name'])
    # The number of the element on the map, as in w29710303@20.
    ids = [s['record_id'] for s in row['sources'] or [] if s['dataset'] == 'OpenStreetMap' and s['record_id']]
    out = dict(id=int(ids[0][1:].split('@')[0]) if ids else 0, tags=tags)
    if shape.geom_type == 'Point':
        return [dict(out, type='node', lat=shape.y, lon=shape.x)]
    if shape.geom_type == 'LineString':
        return [dict(out, type='way', geometry=points(shape))]
    if shape.geom_type == 'MultiLineString':
        return [dict(out, type='way', geometry=points(g)) for g in shape.geoms]
    parts = getattr(shape, 'geoms', [shape])
    if len(parts) == 1 and not parts[0].interiors:
        return [dict(out, type='way', geometry=points(parts[0].exterior))]
    rings = [(role, r) for p in parts for role, r in [('outer', p.exterior), *(('inner', i) for i in p.interiors)]]
    return [dict(out, type='relation', members=[dict(type='way', role=role, geometry=points(r)) for role, r in rings])]


def split(row, kind):
    """A road or a railway is one line from crossing to crossing, with notes on which parts of it are bridges or tunnels. Here each of
    these parts is a line."""
    line, cuts = shapely.from_wkb(row['geometry']), {0.0, 1.0}
    flags = [(f['values'], *(f.get('between') or (0.0, 1.0))) for f in row['rail_flags'] or row['road_flags'] or []]
    for _, a, b in flags:
        cuts |= {a, b}
    cuts, out = sorted(cuts), []
    for a, b in zip(cuts, cuts[1:]):
        part, middle = substring(line, a, b, normalized=True), (a + b) / 2
        on = {v for values, u, w in flags if u <= middle <= w for v in values}
        if part.geom_type == 'LineString':
            out += element({**row, 'geometry': shapely.to_wkb(part)}, **kind, tunnel='yes' if 'is_tunnel' in on else '', bridge='yes' if 'is_bridge' in on else '')
    return out


def hotels(t):
    """The houses that somebody can stay in, by the places that are in them. The map itself seldom says so. A house of the size of a
    family's is one with a room to let, and looks like any other."""
    big = [(r['id'], g) for r in t['building'] if (g := shapely.from_wkb(r['geometry'])).area * 7.6e9 > 260]  # square degrees in m2, at 47 degrees
    tree = shapely.STRtree([g for _, g in big])
    inns = [shapely.from_wkb(r['geometry']) for r in t['place'] if (r['confidence'] or 0) > 0.5 and (r['taxonomy'] or {}).get('primary') in INNS]
    return {big[i][0] for i in tree.query(inns, 'within')[1]} if inns else set()


def answers(box):
    """What area.py asks for, by the names of its questions."""
    t = tables(box)
    is_ = lambda row, *kinds: row['class'] in kinds
    lifts = [r for r in t['infrastructure'] if r['subtype'] == 'aerialway' and not is_(r, 'pylon', 'aerialway_station')]
    pistes = [e for r in t['land_use'] if is_(r, 'downhill') for e in element(r, **{'piste:type': 'downhill'})]
    for e in pistes:
        if e['type'] == 'way' and e['geometry'][0] == e['geometry'][-1] and e['tags'].get('oneway') != 'yes' and 'piste:oneway' not in e['tags']:
            e['tags'].setdefault('area', 'yes')
    villages = [e for r in t['division'] if is_(r, 'village', 'hamlet', 'town') for e in element(r, place='village' if r['class'] == 'town' else r['class'])]
    rails = [e for r in t['segment'] if r['subtype'] == 'rail' and r['class'] in RAILS for e in split(r, dict(railway=RAILS[r['class']]))]
    building = lambda r: dict(building='hotel' if r['id'] in inns and r['class'] in (None, 'yes', 'hotel', 'residential', 'apartments', 'house') else r['class'] or 'yes', location='underground' if r['is_underground'] else '', **{'building:levels': str(r['num_floors'] or '')})
    inns = hotels(t)
    land = [e for r in t['land'] if is_(r, 'wood', 'scrub', 'scree', 'bare_rock', 'glacier', 'shingle', 'cliff') for e in element(r, natural=r['class'])]
    land += [e for r in t['land'] if is_(r, 'forest') for e in element(r, landuse='forest')]
    line = lambda r: 'LineString' in shapely.from_wkb(r['geometry']).geom_type
    land += [e for r in t['water'] if is_(r, 'river', 'stream', 'canal') and line(r) for e in element(r, waterway=r['class'])]
    # A wide river is drawn as a shape too.
    land += [e for r in t['water'] if r['subtype'] in ('lake', 'pond', 'reservoir', 'water', 'river') and not line(r) for e in element(r, natural='water')]
    return dict(
        valley=[e for e in pistes if e['type'] == 'way'] + [e for r in lifts for e in element(r, aerialway=r['class'])] + rails + villages,
        pylons=[e for r in t['infrastructure'] if is_(r, 'pylon') for e in element(r, aerialway='pylon')],
        pistes=[e for e in pistes if e['type'] == 'relation'],
        nodes=[e for r in t['infrastructure'] if is_(r, 'railway_station', 'railway_halt') for e in element(r, railway='station')]
        + [e for r in t['land'] if is_(r, 'peak', 'saddle') for e in element(r, natural=r['class'])],
        ways=[e for r in t['segment'] if r['subtype'] == 'road' and r['class'] in ROADS + ('trunk', 'motorway') for e in split(r, dict(highway='primary' if r['class'] in ('trunk', 'motorway') else r['class']))],
        build=[e for r in t['building'] for e in element(r, **building(r))],
        land=land,
    )


def fetch(box, folder):
    for name, elements in answers(box).items():
        (folder / f'{name}.json').write_text(json.dumps(dict(elements=elements)))
        print(name, len(elements))
