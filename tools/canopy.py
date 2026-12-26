"""Finds the trees in a map of how high things grow, such as one from the pictures of satellites or from a survey by laser."""
import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter, uniform_filter
from scipy.spatial import cKDTree

LOW = 2.5  # metres. What is lower than this lies under the snow, or is not a tree


def tops(canopy, strip=1000):
    """Every tree that can be told from the ones beside it. `canopy` has the height above the ground for every metre, in rows from north to
    south, and may stay on the disk. The answer has a row for each tree: how many metres it stands from the first pixel to the east and to
    the south, its height, and how much of the ground within 12 m of it has trees, from 0 to 1."""
    found, over = [], 40
    for r0 in range(0, len(canopy), strip):
        lo, hi = max(r0 - over, 0), min(r0 + strip + over, len(canopy))
        c = gaussian_filter(np.asarray(canopy[lo:hi], 'f4'), 1)
        # A top is higher than everything within 2 m of it, or within 3 m if it is a tall one.
        near, wide = maximum_filter(c, 5), maximum_filter(c, 7)
        i, j = np.nonzero((c >= np.where(c > 16, wide, near)) & (c > LOW))
        on = (i + lo >= r0) & (i + lo < r0 + strip)
        i, j = i[on], j[on]
        found.append(np.column_stack([j, i + lo, c[i, j], uniform_filter((c > LOW).astype('f4'), 25)[i, j]]))
    return np.vstack(found)


def thin(trees, many=6, grove=24, seed=7):
    """Which of these trees to keep, so that the game can draw them all: no more than `many` in each square of `grove` metres where a wood is
    closed, which nobody sees from outside. A tree that stands in the open always stays, and at the edge of a wood they are the last to
    go. Among the others the tall ones stay, with a little chance in it, so that a wood does not get too even."""
    x, z, high, full = trees.T
    dice = np.random.default_rng(seed)
    square = np.floor(z / grove).astype('i8') * 1000000 + np.floor(x / grove).astype('i8')
    order = np.lexsort((-(high * dice.uniform(0.6, 1, len(high)) + 100 * (full < 0.4)), square))
    first = np.diff(square[order], prepend=-1) != 0
    place = np.arange(len(order))
    place -= np.maximum.accumulate(np.where(first, place, 0))
    keep = np.zeros(len(order), bool)
    keep[order] = place < many
    return keep | (full < 0.25)


def fill(canopy, trees, apart=7.5, seed=11):
    """More trees for where the crowns touch. From above those look like one, so tops() finds too few of them, and the wood would be full of
    holes. These stand under the same crowns, as high as they are there, and `apart` metres from every tree that has been found."""
    dice = np.random.default_rng(seed)
    rows, columns = (int(n / apart) for n in canopy.shape)
    j, i = np.meshgrid(np.arange(columns), np.arange(rows))
    x, z = ((n.ravel() + dice.uniform(0.15, 0.85, n.size)) * apart for n in (j, i))
    high = np.asarray(canopy[z.astype(int), x.astype(int)], 'f4')
    ok = high > LOW + 1.5
    x, z, high = x[ok], z[ok], high[ok]
    far = cKDTree(trees[:, :2]).query(np.column_stack([x, z]), distance_upper_bound=apart)[0] >= apart
    x, z, high = x[far], z[far], high[far]
    return np.column_stack([x, z, high * dice.uniform(0.75, 1, len(x)), np.ones(len(x))])
