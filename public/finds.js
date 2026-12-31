// The discoveries: on every mountain somebody comes across small things that stand for something that happened there, or that people tell of
// it. Each mountain has a file of its own for them, public/finds/<id>.json, which local.js brings. An entry has a place, a `kind` that
// keepsakes.js draws, and its words: `fact` is said at once, and `story` can be read in the menu. `sort` is one of SORTS, `when` is the
// year, and `source` is where the story comes from. Whoever looks into those files knows all of it before they have found it.
//
// A discovery is a hidden spot like the others, see hidden.js, so that explore.js finds and keeps it, and a landmark, so that it is drawn.
import { HIDDEN } from "./hidden.js";
import { LANDMARKS } from "./landmarks.js";

export const SORTS = [
  "History",
  "Legend",
  "Mystery",
  "Wartime",
  "Film and books",
  "Sport",
  "Nature",
];
const MARK = "find-"; // how their ids begin
export const isFind = (id) => id.startsWith(MARK);

// Puts those of a mountain where the game looks for them. It may be called again.
export function enter(id, finds = []) {
  if (!finds.length) return;
  const { spots, without } = HIDDEN[id] || { spots: [], without: [] },
    others = (list) => list.filter((o) => !isFind(o.id)),
    mine = finds.map((f) => ({ ...f, id: MARK + f.id }));
  HIDDEN[id] = {
    without,
    spots: [...others(spots), ...mine.map((f) => ({ ...f, find: true }))],
  };
  LANDMARKS[id] = [
    ...others(LANDMARKS[id] || []),
    ...mine.map(({ id, kind, x, z, yaw, tone, as }) => ({
      id,
      kind,
      x,
      z,
      yaw,
      tone,
      as,
    })),
  ];
}
// How many of them a map has that was kept, for whoever has not loaded the mountain.
export const foundOn = (map) =>
  Array.isArray(map?.spots)
    ? new Set(map.spots.filter((s) => typeof s === "string" && isFind(s))).size
    : 0;
