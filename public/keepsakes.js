// The small things of finds.js, as monuments.js draws them: each one a list of pieces, in metres, with its foot at 0 and its front towards
// negative z, and then how long, how wide and how thick the paint on it is. What is solid of them is in SMALL in landmarks.js.
import * as THREE from "three";
import { pick } from "./chalet.js";
import { tint } from "./paint.js";
import {
  beam,
  blend,
  box,
  brushed,
  dice,
  dye,
  pillow,
  pipe,
  sheet,
  spin,
} from "./shapes.js";
const { PI, cos, max, sin } = Math;
const SNOW = "fdf4e8",
  BLUE = "b3b4ea",
  SHADE = "3b2247",
  IRON = "4a4668",
  OAK = "8a5230",
  GLOW = "ffc65a";
const snowy = (g, much = 0.5) =>
  dye(g, (_, __, ___, n) => blend(SNOW, BLUE, max(0, much - n)));
const flat = (x0, x1, y0, y1, c, em = 0) =>
  tint(
    new THREE.PlaneGeometry(x1 - x0, y1 - y0)
      .rotateY(PI)
      .translate((x0 + x1) / 2, (y0 + y1) / 2, 0),
    c,
    em,
    [0, 1, 0],
  );
// Something round, from its outline as [how far out, how high] from the bottom to the top.
const lathe = (line, c, n = 16) =>
  sheet(
    n,
    line.length - 1,
    (u, v) => {
      const [r, y] = line[Math.round(v * (line.length - 1))],
        a = u * 2 * PI;
      return [cos(a) * r, y, sin(a) * r, [-sin(a), 0, cos(a)]];
    },
    c,
  );
const CRAG = ["6f6a92", "5d587f", "837a9c", "4f4a70"]; // the dark limestone of a north face
// A block of it with edges: an upright prism that gets narrower and is broken off aslant, and every side has a shade of its own.
function crag(w, h, d, roll) {
  const n = 6,
    turn = Array.from(
      { length: n },
      (_, i) => ((i + 0.5 * (roll() - 0.5)) / n) * 2 * PI,
    ),
    rings = [
      [-0.55, 0.62],
      [0.05, 0.56],
      [0.42, 0.42],
    ].map(([y, r], k) =>
      turn.map((a) => [
        cos(a) * r * (0.88 + 0.24 * roll()) * w,
        (y + (k ? 0.16 * (roll() - 0.5) : 0) + (k === 2 ? 0.1 * cos(a) : 0)) *
          h,
        sin(a) * r * (0.88 + 0.24 * roll()) * d,
      ]),
    ),
    top = [0.08 * w * (roll() - 0.5), 0.6 * h, 0.08 * d * (roll() - 0.5)],
    out = [],
    colours = [],
    side = (...corners) => {
      const c = new THREE.Color(`#${pick(CRAG, roll)}`);
      for (const p of corners) (out.push(...p), colours.push(c));
    };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < 2; k++)
      side(
        rings[k][i],
        rings[k + 1][i],
        rings[k][j],
        rings[k][j],
        rings[k + 1][i],
        rings[k + 1][j],
      );
    side(rings[2][i], top, rings[2][j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(new Float32Array((out.length / 3) * 2), 2),
  );
  g.computeVertexNormals();
  tint(g, CRAG[0]);
  const paint = g.getAttribute("color");
  if (paint) colours.forEach((c, i) => paint.setXYZ(i, c.r, c.g, c.b));
  return g;
}
// A lantern that burns, hanging from its ring at the top.
const lamp = (x, y, z, s = 1) => [
  brushed(
    lathe(
      [
        [0.01, -0.5],
        [0.17, -0.48],
        [0.17, -0.42],
        [0.12, -0.4],
      ],
      IRON,
      10,
    )
      .scale(s, s, s)
      .translate(x, y, z),
    0.12,
    0.05,
    2,
  ),
  brushed(
    tint(
      lathe(
        [
          [0.12, -0.4],
          [0.14, -0.27],
          [0.12, -0.14],
        ],
        GLOW,
        10,
      ),
      GLOW,
      0.95,
    )
      .scale(s, s, s)
      .translate(x, y, z),
    0.12,
    0.06,
    2.4,
  ),
  brushed(
    lathe(
      [
        [0.18, -0.14],
        [0.05, -0.02],
        [0.01, 0],
      ],
      IRON,
      10,
    )
      .scale(s, s, s)
      .translate(x, y, z),
    0.12,
    0.05,
    2,
  ),
];

export const KEEPSAKES = {
  // An old door of planks in a heap of rock, open by a hand. It is dark outside, and somebody has left a light on behind it.
  door() {
    const roll = dice(1936),
      all = [];
    // As [wide, high, deep, x, y, z, turned, leaning]: a steep spur, as if a corner of the mountain itself came out of the snow here.
    for (const [w, h, d, x, y, z, a, lean] of [
      ...[
        [1.9, 5.2, 2, -1.75, -1.1, 0.5, 0.2, 0.1],
        [1.8, 5.8, 2.1, 1.75, -1, 0.6, -0.25, -0.08],
        [2.9, 1.9, 2.1, -0.3, 2.9, 0.6, 0.12, 0.07],
        [2, 2.6, 2, 0.75, 3.9, 0.9, 0.4, -0.12],
      ],
      ...[
        [1.6, 1.9, 1.7, -1.1, 3.6, 0.9, -0.3, 0.16],
        [3.6, 4.6, 1.6, 0.1, 1.2, 1.9, 0, 0],
        [1.4, 3.2, 1.6, -2.8, -1.7, 0.6, 0.5, 0.1],
        [1.5, 3, 1.5, 2.8, -1.4, 0.5, -0.5, -0.1],
      ],
      ...[
        [1.1, 2, 1, -2.1, -1.3, -0.75, 0.6, 0],
        [0.8, 1.6, 0.7, 2.05, -1.1, -0.85, 0.2, 0],
      ],
    ])
      all.push(
        brushed(
          spin(crag(w, h, d, roll).rotateZ(lean), a).translate(
            x,
            y + h * 0.32,
            z,
          ),
          0.9,
          0.15,
          2,
        ),
      );
    // The tunnel behind it is lit, and the light falls through the gap.
    all.push(
      brushed(
        flat(-0.62, 0.62, -0.3, 1.95, GLOW, 0.95).translate(0, 0, -0.42),
        0.5,
        0.2,
        2.4,
      ),
    );
    for (const s of [-1, 1])
      all.push(
        brushed(
          beam(
            [s * 0.7, -0.6, -0.5],
            [s * 0.7, 2.05, -0.5],
            0.17,
            0.2,
            blend(OAK, SHADE, 0.35),
          ),
          0.5,
          0.07,
          2,
        ),
      );
    all.push(
      brushed(
        beam(
          [-0.88, 2.1, -0.5],
          [0.88, 2.1, -0.5],
          0.22,
          0.24,
          blend(OAK, SHADE, 0.35),
        ),
        0.5,
        0.07,
        2,
      ),
    );
    // The door itself, which hangs on the left.
    const leaf = [];
    for (let i = 0; i < 5; i++)
      leaf.push(
        brushed(
          tint(
            box(0.235, 2.15, 0.07, 0.125 + i * 0.245, 0.88, 0),
            blend(OAK, i % 2 ? "b27440" : "6d3f28", 0.35),
          ),
          0.6,
          0.07,
          2.2,
        ),
      );
    for (const y of [0.35, 1.5])
      leaf.push(
        brushed(
          tint(box(1.15, 0.13, 0.05, 0.62, y, -0.06), IRON),
          0.3,
          0.05,
          2,
        ),
      );
    leaf.push(
      pipe(
        [
          [1.08, 0.86, -0.06],
          [1.1, 0.9, -0.16],
          [1.08, 0.98, -0.18],
          [1.06, 1.02, -0.08],
        ],
        0.025,
        "e0a63a",
      ),
    );
    for (const g of leaf)
      all.push(
        Object.assign(spin(g, 0.95).translate(-0.6, 0, -0.55), {
          brush: g.brush,
        }),
      );
    // The lantern hangs on a hook beside it.
    all.push(
      pipe(
        [
          [0.98, 2, -0.35],
          [0.98, 2.08, -0.75],
          [0.98, 1.95, -0.85],
        ],
        0.03,
        IRON,
      ),
      ...lamp(0.98, 1.95, -0.85, 1.25),
    );
    // Snow lies on the ledges, and in a drift against its foot, where the light falls on it.
    for (const [w, h, d, x, y, z, a] of [
      [1.5, 0.34, 1.3, 0.75, 6.2, 0.95, -0.12],
      [1.5, 0.3, 1.2, -1.15, 5.25, 0.85, 0.12],
      [1.3, 0.3, 1.2, -2, 3.55, 0.35, 0.2],
      [1.3, 0.3, 1.2, 1.95, 4.25, 0.35, -0.1],
      [2.1, 0.26, 0.5, -0.2, 3.35, -0.5, 0],
      [1, 0.3, 1.1, -2.8, 1.1, 0.55, 0.1],
      [1, 0.3, 1, 2.8, 1.2, 0.45, -0.1],
      [0.8, 0.22, 0.7, -2.1, 0.42, -0.75, 0],
    ])
      all.push(
        snowy(
          pillow(w, h, d, SNOW, 0.7, [1, 0, 0], 8)
            .rotateZ(a)
            .translate(x, y, z),
        ),
      );
    all.push(
      snowy(pillow(1.7, 0.45, 1.1, SNOW, 0.8).translate(1.5, -0.05, -0.75)),
    );
    all.push(
      brushed(
        tint(pillow(1.15, 0.12, 1.5, SNOW, 0.8), "ffdf9e", 0.45).translate(
          0.35,
          -0.03,
          -1.15,
        ),
        0.4,
        0.12,
        2,
      ),
    );
    return [all, 0.4, 0.1, 1.7];
  },
};
