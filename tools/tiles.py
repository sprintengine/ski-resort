"""What the tools that change a finished map share: the files of the map, and parts of big pictures on the web."""
import struct
import zlib

import numpy as np

EDGE = 4


class Chunk:
    """One file of the map. Only the cover and the trees can change, and all the other bytes stay as they were."""

    def __init__(self, folder, area, column, row):
        size, cell = area['chunk'], area['cell']
        self.file, self.i, self.j = folder / f'{column}_{row}.bin', row * size // cell, (column - area['first']) * size // cell
        self.x, self.z = area['west'] + column * size, area['north'] + row * size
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

    @property
    def trees(self):
        """A row for each: x and z in the game, the height, and whether it is bare."""
        n, at_ = self.many, self.at + self.wide**2
        x, z = np.frombuffer(self.bytes, '<u2', 2 * n, at_).reshape(2, n) / 128
        high, bare = np.frombuffer(self.bytes, 'u1', 2 * n, at_ + 4 * n).reshape(2, n)
        return np.column_stack([x + self.x, z + self.z, high / 4, bare])

    def write(self, cover, trees):
        u16 = lambda v: np.clip(np.round(v), 0, 65535).astype('<u2').tobytes()
        x, z, high, bare = trees.T
        body = cover.tobytes() + u16((x - self.x) * 128) + u16((z - self.z) * 128) + np.round(high * 4).astype('u1').tobytes() + bare.astype('u1').tobytes()
        head = self.bytes[:16] + struct.pack('<H', len(trees)) + self.bytes[18 : self.at]
        self.file.write_bytes(zlib.compress(head + body + self.bytes[self.end :], 9))


def window(url, crs, east, north, wide, high, cell, classes=False):
    """A part of a big picture on the web, from its north-west corner, on a grid of the area. The numbers of a picture of `classes` are not mixed."""
    import rasterio
    from rasterio.transform import from_origin
    from rasterio.warp import Resampling, reproject, transform_bounds
    from rasterio.windows import Window, from_bounds

    out = np.zeros((high // cell, wide // cell), 'f4')
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open('/vsicurl/' + url) as s:
        w = from_bounds(*transform_bounds(crs, s.crs, east, north - high, east + wide, north, densify_pts=21), s.transform)
        w = w.round_offsets().round_lengths()
        if w.col_off >= s.width or w.row_off >= s.height or w.col_off + w.width <= 0 or w.row_off + w.height <= 0:
            return out
        w = w.intersection(Window(0, 0, s.width, s.height))
        metres = s.res[0] if s.crs.is_projected else s.res[1] * 111000
        # A coarse map needs only one of the small copies in the file.
        k = 1 if classes else max(1, int(cell / metres / 2))
        a = s.read(1, window=w, out_shape=(max(1, int(w.height) // k), max(1, int(w.width) // k)), resampling=Resampling.average if k > 1 else Resampling.nearest).astype('f4')
        t = s.window_transform(w) * rasterio.Affine.scale(w.width / a.shape[1], w.height / a.shape[0])
        how = Resampling.nearest if classes else Resampling.average if cell > 2 * metres else Resampling.bilinear
        reproject(a, out, src_transform=t, src_crs=s.crs, dst_transform=from_origin(east, north, cell, cell), dst_crs=crs, resampling=how)
    return out
