// Pencil drawings for the sketchbook. Each one is made of a few lines that go through some points with an unsteady hand, twice over, and of
// hatching where there is shade. Nothing here knows the page: `drawing('eiger sun')` answers with the text of an SVG.
const W = 150,
  H = 100
const f = (v) => +v.toFixed(1)
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

export function drawing(name) {
  let seed = 7
  for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647
  const r = dice(seed + 1),
    off = (much) => (r() - 0.5) * 2 * much,
    out = []
  // A smooth line through some points. `hand` is how unsteady it is, and `twice` leaves out the second go.
  function line(points, { w = 0.95, o = 0.8, hand = 0.45, twice = true, close = false } = {}) {
    for (let go = 0; go < (twice ? 2 : 1); go++) {
      const p = points.map(([x, y]) => [x + off(hand), y + off(hand)]),
        at = (i) => (close ? p[(i + p.length) % p.length] : p[Math.max(0, Math.min(p.length - 1, i))])
      let d = `M${f(p[0][0])} ${f(p[0][1])}`
      for (let i = 0; i < p.length - (close ? 0 : 1); i++) {
        const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
        d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
      }
      out.push(`<path d="${d}" stroke-width="${go ? w * 0.6 : w}" opacity="${go ? o * 0.55 : o}"/>`)
    }
  }
  // Straight from one point to the next, for rock and for whatever people have built.
  function edge(points, { w = 0.95, o = 0.8, hand = 0.5, twice = true } = {}) {
    for (let go = 0; go < (twice ? 2 : 1); go++) {
      const d = points
        .map(([x, y], i) => {
          const [a, b] = points[Math.max(0, i - 1)],
            // The hand goes a little astray in the middle of a long line.
            mid = i ? `Q${f((a + x) / 2 + off(hand))} ${f((b + y) / 2 + off(hand))} ` : 'M'
          return `${mid}${f(x + off(hand * 0.6))} ${f(y + off(hand * 0.6))}`
        })
        .join('')
      out.push(`<path d="${d}" stroke-width="${go ? w * 0.6 : w}" opacity="${go ? o * 0.5 : o}"/>`)
    }
  }
  // Lines side by side that fill a shape. `lean` is the way that they run, in radians.
  function hatch(shape, { gap = 2.6, lean = -0.95, o = 0.36, w = 0.7 } = {}) {
    const [c, s] = [Math.cos(lean), Math.sin(lean)],
      turned = shape.map(([x, y]) => [x * c + y * s, -x * s + y * c]),
      low = Math.min(...turned.map((p) => p[1])),
      high = Math.max(...turned.map((p) => p[1]))
    let d = ''
    for (let v = low + gap * 0.5; v < high; v += gap * (0.8 + 0.4 * r())) {
      const cuts = []
      turned.forEach(([x, y], i) => {
        const [a, b] = turned[(i + 1) % turned.length]
        if (y > v !== b > v) cuts.push(x + ((a - x) * (v - y)) / (b - y))
      })
      cuts.sort((a, b) => a - b)
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const [u0, u1] = [cuts[i] + 0.8 * r(), cuts[i + 1] - 0.8 * r()],
          back = (u, k) => `${f(u * c - k * s)} ${f(u * s + k * c)}`
        if (u1 - u0 > 1) d += `M${back(u0, v)}Q${back((u0 + u1) / 2, v + off(0.5))} ${back(u1, v + off(0.3))}`
      }
    }
    if (d) out.push(`<path d="${d}" stroke-width="${w}" opacity="${o}"/>`)
  }
  const dot = (x, y, size = 1) => out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${size}" fill="currentColor" stroke="none" opacity=".8"/>`)
  const ring = (x, y, size, more) =>
    line(
      Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.73 - 0.9) * size, y + Math.sin(i * 0.73 - 0.9) * size]),
      more,
    )
  // The same points moved, made bigger, or turned round to look the other way.
  const at = (points, x, y, k = 1, flip = 1) => points.map(([a, b]) => [x + a * k * flip, y + b * k])

  /* ---------- the parts ---------- */
  const fir = (x, y, h) => {
    edge([[x, y], [x, y - h]], { twice: false, o: 0.6, w: 0.7 })
    for (let i = 1; i < 5; i++) {
      const w = (h * 0.32 * i) / 4,
        v = y - h + (h * 0.88 * i) / 4
      line([[x - w, v + 1], [x - w * 0.4, v - h * 0.08], [x, v - h * 0.12], [x + w * 0.4, v - h * 0.08], [x + w, v + 1]], { twice: i % 2 === 0, w: 0.85, o: 0.75 })
    }
  }
  const slope = (y = 84) => {
    line([[2, y + 2], [34, y - 3], [70, y + 2], [108, y + 6], [148, y - 1]], { o: 0.6 })
    line([[24, y + 8], [48, y + 7], [66, y + 9]], { o: 0.35, twice: false })
    line([[92, y + 11], [116, y + 11], [132, y + 8]], { o: 0.35, twice: false })
  }
  const sun = (x, y, size = 6) => {
    ring(x, y, size, { o: 0.85 })
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.28 + 0.2,
        k = size + 2.6,
        l = k + 3 + 2.6 * r()
      edge([[x + Math.cos(a) * k, y + Math.sin(a) * k], [x + Math.cos(a) * l, y + Math.sin(a) * l]], { twice: false, o: 0.65, w: 0.8 })
    }
  }
  // The last light: long flat clouds, and the peaks a little darker.
  const dusk = () => {
    for (const [x, y, l] of [[8, 14, 34], [16, 19, 22], [104, 10, 38], [112, 16, 24], [98, 22, 16]])
      line([[x, y], [x + l * 0.3, y - 1], [x + l * 0.7, y + 0.6], [x + l, y - 0.4]], { o: 0.5, w: 0.8 })
  }
  const stars = () => {
    hatch([[2, 2], [148, 2], [148, 14], [120, 19], [84, 15], [40, 21], [2, 16]], { gap: 3.2, lean: -0.5, o: 0.24 })
    hatch([[2, 2], [148, 2], [148, 24], [104, 27], [60, 23], [20, 29], [2, 25]], { gap: 5, lean: -0.44, o: 0.16 })
    for (let i = 0; i < 9; i++) {
      const [x, y, k] = [10 + i * 16 + off(5), 8 + r() * 13, 1.4 + r()]
      edge([[x - k, y], [x + k, y]], { twice: false, w: 0.8 })
      edge([[x, y - k], [x, y + k]], { twice: false, w: 0.8 })
    }
  }
  // A mountain: its outline, the ridges that come down from it, and its shaded faces.
  const PEAKS = {
    eiger: {
      top: [[4, 66], [18, 58], [30, 53], [44, 41], [57, 27], [65, 14], [69, 11], [74, 17], [81, 24], [92, 33], [104, 37], [118, 50], [132, 56], [147, 60]],
      ridges: [[[69, 11], [67, 22], [72, 33], [66, 44], [70, 56], [64, 70]], [[92, 33], [90, 44], [97, 55], [93, 66]], [[44, 41], [46, 50], [41, 60]], [[30, 53], [33, 61]]],
      shade: [[[69, 11], [67, 22], [72, 33], [66, 44], [70, 56], [64, 70], [46, 68], [46, 50], [44, 41], [57, 27]], [[104, 37], [118, 50], [132, 56], [118, 66], [108, 56]]],
    },
    silver: {
      top: [[3, 70], [20, 58], [36, 48], [52, 32], [64, 16], [70, 12], [78, 20], [90, 36], [104, 42], [122, 34], [136, 30], [147, 36]],
      ridges: [[[70, 12], [74, 28], [70, 42], [76, 56], [72, 70]], [[104, 42], [102, 54], [108, 66]], [[36, 48], [42, 60]]],
      shade: [[[70, 12], [78, 20], [90, 36], [104, 42], [102, 54], [96, 66], [76, 68], [76, 56], [70, 42], [74, 28]]],
    },
    wetterhorn: {
      top: [[3, 64], [22, 56], [38, 50], [48, 32], [56, 22], [62, 26], [68, 20], [75, 24], [82, 17], [90, 26], [98, 44], [112, 50], [130, 58], [147, 62]],
      ridges: [[[56, 22], [60, 36], [54, 50], [58, 64]], [[82, 17], [78, 32], [84, 46], [80, 62]], [[68, 20], [70, 34], [66, 48]]],
      shade: [[[82, 17], [90, 26], [98, 44], [104, 60], [80, 62], [84, 46], [78, 32]], [[56, 22], [48, 32], [38, 50], [42, 62], [58, 64], [54, 50], [60, 36]]],
    },
    schilthorn: {
      top: [[3, 60], [20, 54], [36, 44], [54, 32], [70, 22], [80, 22], [96, 36], [112, 44], [130, 50], [147, 58]],
      ridges: [[[74, 22], [70, 36], [76, 50], [70, 66]], [[54, 32], [56, 46], [50, 60]], [[112, 44], [108, 58]]],
      shade: [[[80, 22], [96, 36], [112, 44], [108, 58], [90, 66], [76, 64], [76, 50], [71, 36]]],
    },
    tschuggen: {
      top: [[3, 70], [24, 62], [38, 52], [46, 34], [54, 25], [66, 22], [78, 26], [88, 24], [96, 36], [102, 50], [120, 60], [147, 66]],
      ridges: [[[54, 25], [57, 38], [52, 52], [55, 66]], [[66, 22], [69, 36], [66, 50]], [[78, 26], [80, 42], [77, 58]], [[88, 24], [92, 40]]],
      shade: [[[54, 25], [57, 38], [52, 52], [55, 66], [40, 64], [38, 52], [46, 34]], [[78, 26], [80, 42], [77, 58], [70, 62], [66, 50], [69, 36], [66, 22]]],
    },
    three: {
      top: [[2, 62], [14, 52], [26, 36], [33, 24], [38, 31], [48, 42], [57, 46], [66, 34], [74, 28], [82, 32], [92, 44], [100, 40], [110, 27], [118, 18], [126, 24], [136, 30], [148, 42]],
      ridges: [[[33, 24], [31, 36], [36, 48], [32, 62]], [[74, 28], [71, 40], [76, 52], [72, 64]], [[118, 18], [114, 34], [120, 48], [114, 62]]],
      shade: [[[33, 24], [26, 36], [14, 52], [20, 62], [32, 62], [36, 48], [31, 36]], [[74, 28], [66, 34], [57, 46], [60, 60], [72, 64], [76, 52], [71, 40]], [[118, 18], [110, 27], [100, 40], [102, 58], [114, 62], [120, 48], [114, 34]]],
    },
  }
  const mountain = (name) => {
    const { top, ridges, shade } = PEAKS[name]
    edge(top, { w: 1.15, o: 0.88 })
    for (const l of ridges) edge(l, { o: 0.6, w: 0.8 })
    for (const l of shade) hatch(l)
  }
  // An animal that looks to the right, about 50 wide, with its feet at y = 0.
  const LEG = {
    fore: [[[13, -21], [14, -13], [12.5, -7], [13, 0], [15.5, 0], [15, -7], [16.5, -13], [18, -21]], [[8.5, -18], [8.8, -11], [7.6, -6], [8, -0.6], [10.4, -0.6], [10, -6], [11.6, -14]]],
    hind: [[[-18, -20], [-15.5, -13], [-18.4, -8], [-17, 0], [-14.6, 0], [-15.6, -7], [-11.6, -13], [-9.6, -18]], [[-12.4, -14], [-13, -8], [-11.4, -0.8], [-9, -0.8], [-10.4, -7], [-7.6, -14.6]]],
  }
  const body = (x, y, k, flip, stout = 1) => {
    const put = (p) => at(p, x, y, k, flip)
    line(put([[17, -34], [8, -33.4], [-4, -32], [-14, -33], [-20, -30], [-21, -24], [-18, -19.6]]), { w: 1.1 }) // the back and the rump
    line(put([[13, -20], [4, -18 + 1.6 * stout], [-5, -17 + stout], [-10, -18]])) // the belly
    for (const l of [...LEG.fore, ...LEG.hind]) line(put(l), { hand: 0.25, w: 0.85 })
    hatch(put([[-20, -29], [-14, -32], [-4, -31], [8, -32], [6, -27], [-6, -25], [-16, -24]]), { gap: 2.1, lean: 0.5 * flip, o: 0.42 })
    hatch(put([[-5, -17.5], [-10, -18.4], [4, -17], [13, -20], [12, -23], [0, -20.5]]), { gap: 2, lean: 0.3 * flip, o: 0.35 })
  }
  const NECK = [[17, -34], [20, -40], [23, -46.6]],
    CHEST = [[18, -20], [21.6, -26], [23.6, -33], [27, -40]]
  const deer = (x, y, k = 1, flip = 1, horns = false) => {
    const put = (p) => at(p, x, y, k, flip)
    body(x, y, k, flip)
    line(put(NECK))
    line(put(CHEST))
    line(put([[23, -46.6], [26, -49], [30, -48.2], [36, -44.6], [38, -43], [37, -41.2], [31, -41], [27, -40]]), { w: 1 })
    line(put([[24, -48], [20, -52.4], [17.4, -53], [19.4, -49.4], [23, -46.8]]), { hand: 0.25 })
    line(put([[26, -49.4], [25.6, -53.6], [24, -56], [23.4, -52.4]]), { hand: 0.25, twice: false })
    dot(...put([[30, -46.2]])[0], 0.75 * k)
    dot(...put([[37.6, -43]])[0], 0.8 * k)
    line(put([[-20.6, -29], [-23.4, -27.6], [-22.6, -24.4]]), { twice: false })
    if (!horns) return
    for (const [a, b] of [[0, 1], [-3.4, 0.7]]) {
      const w = { w: 0.9 + 0.3 * b, o: 0.4 + 0.5 * b, hand: 0.25 }
      line(put([[26 + a, -49.6], [23 + a, -57], [18 + a, -63], [17.6 + a, -70], [21 + a, -75]]), w)
      line(put([[24 + a, -55], [28.6 + a, -57.6], [31 + a, -62]]), w)
      line(put([[19 + a, -62], [13 + a, -65], [10.6 + a, -70]]), w)
      line(put([[17.8 + a, -68], [23.6 + a, -69.4], [26.4 + a, -73]]), w)
    }
  }
  const goatHead = (put, k) => {
    line(put([[17, -34], [20.6, -38.6], [24, -43]]))
    line(put([[18, -20], [22.4, -25], [25.6, -31], [28.6, -36]]))
    line(put([[24, -43], [27.4, -45], [31, -43.6], [36.4, -38.6], [38, -36.4], [36.4, -34.6], [32, -35], [28.6, -36]]), { w: 1 })
    line(put([[24.8, -43], [21, -45.4], [18.6, -44.8], [21, -42.4], [24.4, -41.6]]), { hand: 0.25 })
    dot(...put([[31, -41.2]])[0], 0.75 * k)
    dot(...put([[37.4, -36.4]])[0], 0.8 * k)
  }
  const ibex = (x, y, k = 1, flip = 1) => {
    const put = (p) => at(p, x, y, k, flip)
    body(x, y, k, flip, 2)
    goatHead(put, k)
    line(put([[33, -35], [33.4, -31], [31.6, -29], [31.2, -34.8]]), { hand: 0.25 }) // its beard
    // The horn goes back in one great bow, with a ridge for every year.
    const front = [[28.4, -45], [29, -53], [24.6, -61.6], [16, -66.6], [6, -65.6], [-0.6, -60]],
      behind = [[25.4, -45], [25.4, -51.4], [21.4, -57.6], [14.6, -61.6], [6.4, -62], [-0.6, -60]]
    line(put(front), { w: 1.2, o: 0.9, hand: 0.25 })
    line(put(behind), { w: 1, hand: 0.25 })
    for (let i = 0; i < 9; i++) {
      const u = (i / 9) * 4.4 + 0.25,
        j = Math.floor(u),
        p = (l) => l[j].map((v, a) => v + (l[j + 1][a] - v) * (u - j))
      edge(put([p(front), p(behind)]), { twice: false, w: 0.9, hand: 0.2 })
    }
    line(put([[30.4, -45], [32, -53], [28.6, -62.6], [20, -69], [11, -69.4]]), { o: 0.45, hand: 0.25, twice: false })
  }
  const chamois = (x, y, k = 1, flip = 1) => {
    const put = (p) => at(p, x, y, k, flip)
    body(x, y, k, flip)
    goatHead(put, k)
    for (const a of [0, 2.6]) line(put([[27 + a, -45], [28 + a, -52], [28.4 + a, -56.6], [26 + a, -58], [24 + a, -55.6]]), { w: a ? 0.8 : 1.15, o: a ? 0.55 : 0.9, hand: 0.2 })
    // The stripe over its eye.
    hatch(put([[25, -42], [30, -42.4], [36, -37.6], [34, -36.6], [29, -39.6], [25.4, -40.4]]), { gap: 0.9, lean: 0.6 * flip, o: 0.75, w: 0.8 })
  }
  const skier = (x, y, k = 1, flip = 1, deep = 1) => {
    const put = (p) => at(p, x, y, k, flip),
      w = { w: 0.95, hand: 0.3 * Math.min(1, k * 1.4), twice: k > 0.6 }
    ring(...put([[7, -37]])[0], 4.4 * k, w)
    hatch(put([[2.8, -40], [6, -41.6], [10, -40.6], [11.4, -38], [3, -36.4]]), { gap: 1.2, lean: 0.4, o: 0.6 })
    line(put([[4, -33], [-1.6, -29], [-6, -21], [-5.6, -17]]), w)
    line(put([[8.4, -32.6], [8, -26], [3, -18.4]]), w)
    line(put([[-5.6, -17], [1, -16], [4.6, -11], [1.6, -4]]), w)
    line(put([[3, -18.4], [9.4, -15.6], [9, -9.6], [6, -4]]), w)
    line(put([[5, -30], [10, -25], [16.4, -24]]), w)
    line(put([[-1, -28], [-4.4, -22.6], [1.4, -20]]), w)
    edge(put([[16.4, -26], [10.4, -2]]), { twice: false, o: 0.6 })
    edge(put([[1.4, -21], [-9.6, -4]]), { twice: false, o: 0.6 })
    line(put([[-13, -2.6], [2, -2.4], [15, -2.6], [19.4, -5]]), w)
    line(put([[-15, -0.4], [0, 0.4], [13, -0.2], [17.4, -2.4]]), w)
    hatch(put([[4, -32], [-1.6, -28.6], [-6, -20], [-1, -18.6], [3, -26]]), { gap: 1.8 * deep, o: 0.5 })
  }
  const rope = (y0 = 16, y1 = 30) => edge([[2, y0], [148, y1]], { hand: 0.3 })
  const chair = (x, y, k = 1, folk = 0) => {
    const put = (p) => at(p, x, y, k)
    edge(put([[0, 0], [0.6, 14], [0, 26]]), { w: 1.1 })
    ring(...put([[0, 0]])[0], 1.8 * k)
    line(put([[-17, 26], [0, 25.6], [17, 26]]), { w: 1.1 })
    line(put([[-17, 26], [-18, 38], [-16.6, 46]]))
    line(put([[17, 26], [18, 38], [16.6, 46]]))
    line(put([[-19, 46], [0, 46.6], [19, 46]]), { w: 1.2 })
    line(put([[-18, 49.4], [0, 50.2], [18, 49.4]]), { o: 0.55 })
    if (!folk) for (const v of [31, 36, 41]) line(put([[-16.6, v], [0, v + 0.5], [16.6, v]]), { o: 0.45, twice: false })
    for (let i = 0; i < folk; i++) {
      const u = i ? 8.4 : -8.4,
        p = (l) => put(l.map(([a, b]) => [a + u, b]))
      ring(...p([[0, 26]])[0], 4.2 * k)
      line(p([[-5.4, 46], [-6, 36], [-3, 31.6], [3, 31.6], [6, 36], [5.4, 46]]))
      hatch(p([[-5, 45], [-5.4, 36], [-2.6, 32], [0, 32], [0, 45]]), { gap: 1.7, o: 0.45 })
      line(p([[-3.4, 47], [-3.8, 57], [-3, 61]]))
      line(p([[3.4, 47], [3.4, 57], [4, 61]]))
      line(p([[-6, 62], [0, 61], [7, 60]]), { w: 0.8 })
    }
  }
  const house = (x, y, k = 1, lit = 1) => {
    const put = (p) => at(p, x, y, k)
    edge(put([[-13, 0], [-13, -13]]))
    edge(put([[13, 0], [13, -13]]))
    edge(put([[-18, -10.4], [0, -23], [18, -10.4]]), { w: 1.2 })
    line(put([[-18.6, -12.4], [-9, -19.6], [0, -25.4], [9, -19.6], [18.6, -12.4]]), { o: 0.6 })
    edge(put([[-13, -7.6], [13, -7.6]]), { o: 0.5, twice: false })
    for (const [u, v] of [[-7.6, -12], [0, -12], [7.6, -12], [-7.6, -4.6], [7.6, -4.6]]) {
      const q = [[u - 2, v - 2], [u + 2, v - 2], [u + 2, v + 2], [u - 2, v + 2], [u - 2, v - 2]]
      edge(put(q), { twice: false, w: 0.8, hand: 0.25 })
      if (lit) out.push(`<path d="M${put(q).map((p) => p.map(f).join(' ')).join('L')}Z" fill="#ffb23e" stroke="none" opacity=".75"/>`)
    }
  }

  // Somebody in a woolly hat, beside a pole with a pennant. One hand waves, or both lean on a shovel.
  const person = (x, y, k, shovel) => {
    const put = (p) => at(p, x, y, k),
      w = { hand: 0.3 }
    line(put([[-6.4, -56], [-6.8, -50], [-4, -45.6], [0, -44.6], [4, -45.6], [6.8, -50], [6.4, -56]]), w)
    line(put([[-8.4, -55], [-8, -62], [-4, -67], [0, -68], [4, -67], [8, -62], [8.4, -55]]), w)
    line(put([[-9, -54.4], [0, -56], [9, -54.4], [9, -57.6], [0, -59.2], [-9, -57.6], [-9, -54.4]]), { hand: 0.25, w: 0.8 })
    ring(...put([[0, -70.6]])[0], 2.8 * k, w)
    edge(put([[-7.6, -61], [-5, -63.6], [-2.6, -61.6], [0, -64.2], [2.6, -61.6], [5, -63.6], [7.6, -61]]), { twice: false, w: 0.8, hand: 0.2 })
    dot(...put([[-2.4, -52]])[0], 0.75 * k)
    dot(...put([[2.6, -52]])[0], 0.75 * k)
    line(put([[-2, -48.4], [0.4, -47.6], [2.8, -48.6]]), { twice: false, hand: 0.15, w: 0.8 })
    line(put([[-5, -44.6], [-10, -42], [-11, -30], [-10.6, -21], [0, -19.6], [10.6, -21], [11, -30], [10, -42], [5, -44.6]]), { w: 1.1, hand: 0.35 })
    edge(put([[0.4, -44], [0.2, -20]]), { twice: false, o: 0.5 })
    hatch(put([[-10, -41], [-3, -43], [-2, -32], [-3, -21], [-10, -21]]), { gap: 2 })
    line(put([[-8.6, -20], [-8.4, -8], [-9, -1.4]]), w)
    line(put([[-1, -18.6], [-1.6, -8], [-2, -1.4]]), w)
    line(put([[1.4, -18.6], [2, -8], [2.4, -1.4]]), w)
    line(put([[8.6, -20], [8.6, -8], [9, -1.4]]), w)
    for (const s of [-1, 1]) line(put([[s * 1.8, -1.6], [s * 1.6, 0.4], [s * 11.6, 0.6], [s * 12, -1.6], [s * 9, -2.4]]), w)
    if (shovel) {
      line(put([[-10, -40], [-14, -33], [-9, -28.4], [-1.6, -30]]), w)
      line(put([[10, -40], [13.6, -32], [8, -27.4], [-0.6, -28.6]]), w)
      edge(put([[-3.4, -30.6], [-4, 1]]), { w: 1.2 })
      edge(put([[-8.4, -4], [0.6, -3.6], [0, 5], [-7.6, 5], [-8.4, -4]]), { w: 0.9 })
    } else {
      line(put([[-10, -40], [-15, -31], [-10, -24.6]]), w)
      line(put([[10, -41], [18.6, -46], [20.6, -57]]), w)
      line(put([[9.6, -34.6], [22.4, -41], [24.4, -56]]), w)
      ring(...put([[22.6, -60]])[0], 3.2 * k, w)
      for (const s of [27.6, 31]) line(put([[s, -64], [s + 1.4, -60.6], [s + 0.4, -57]]), { twice: false, o: 0.5 })
    }
  }

  /* ---------- the drawings ---------- */
  const [what, more] = name.split(' ')
  if (more === 'sun') sun(...(what === 'eiger' ? [116, 20, 7] : what === 'three' ? [56, 18, 6] : [124, 20, 6]))
  if (more === 'dusk') dusk()
  if (more === 'stars') stars()
  if (PEAKS[what]) {
    mountain(what)
    if (what === 'schilthorn') {
      // There is a round house on it.
      line([[69, 21], [69, 17], [82, 17], [82, 21]])
      line([[67, 17], [75.5, 14.4], [84, 17]], { w: 1.1 })
    }
    if (more === 'far') {
      hatch([[2, 76], [40, 66], [84, 74], [148, 64], [148, 84], [2, 84]], { gap: 3, o: 0.24 })
      line([[2, 76], [40, 66], [84, 74], [148, 64]], { o: 0.6 })
      line([[2, 92], [50, 84], [100, 92], [148, 84]], { o: 0.6 })
    } else {
      slope()
      for (const [x, y, h] of [[10, 90, 20], [21, 92, 14], [136, 92, 19], [126, 94, 12]]) fir(x, y, h)
    }
  }
  if (what === 'ibex' || what === 'chamois' || what === 'deer' || what === 'stag') {
    line([[4, 82], [30, 84], [70, 86], [112, 84], [146, 87]], { o: 0.6 })
    if (what === 'ibex') {
      ibex(66, 85, 1.05)
      edge([[100, 85], [106, 74], [117, 70], [127, 75], [134, 86]], { o: 0.7 })
      hatch([[117, 70], [127, 75], [134, 86], [112, 85]], { gap: 2.4 })
    } else if (what === 'chamois') {
      chamois(36, 82, 0.92)
      chamois(115, 87, 0.92, -1)
    } else if (what === 'stag') {
      deer(66, 86, 1, 1, true)
      fir(128, 86, 34)
      fir(141, 88, 24)
    } else if (more === 'three') {
      deer(34, 80, 0.62)
      deer(112, 80, 0.62, -1)
      deer(72, 91, 0.86)
    } else {
      deer(64, 86, 1.12)
      fir(12, 84, 26)
      if (!more) fir(128, 86, 38)
    }
    for (const [x, y] of [[20, 93], [52, 94], [92, 93]]) line([[x, y], [x + 6, y - 1], [x + 14, y + 0.4]], { o: 0.35, twice: false })
  }
  if (what === 'person') {
    line([[4, 88], [40, 90], [88, 89], [146, 91]], { o: 0.6 })
    edge([[42, 92], [41, 12]], { w: 1.2 })
    line([[42, 14], [54, 16], [66, 20.6], [54, 25], [42, 28]], { w: 1 })
    hatch([[42, 14], [54, 16], [66, 20.6], [54, 25], [42, 28]], { gap: 1.8, lean: 0.5, o: 0.5 })
    person(80, 89, 1, more === 'shovel')
    if (more === 'shovel') {
      line([[104, 90], [110, 82], [122, 78], [134, 83], [141, 91]])
      hatch([[122, 78], [134, 83], [141, 91], [118, 90]], { gap: 2.4 })
    } else {
      // A bench with a pot of soup.
      edge([[112, 76], [146, 76]], { w: 1.2 })
      edge([[112, 78.4], [146, 78.4]], { o: 0.6 })
      for (const x of [115, 143]) edge([[x, 78], [x, 90]])
      edge([[112, 62], [146, 62], [146, 66], [112, 66], [112, 62]])
      line([[120, 76], [119.6, 69], [130.4, 69], [130, 76]])
      line([[119, 69], [125, 66.4], [131, 69]])
      line([[124, 63], [123, 60], [125.6, 57], [124.4, 53]], { o: 0.45, twice: false })
    }
  }
  if (what === 'hut') {
    slope(80)
    house(76, 84, 2.5)
    line([[92, 24], [94, 18], [90, 13], [95, 7]], { o: 0.5 })
    fir(20, 84, 38)
    fir(132, 85, 32)
    fir(143, 87, 22)
  }
  if (what === 'chair') {
    rope(12, 22)
    chair(62, 16, more === 'two' ? 1.15 : 1, more === 'two' ? 2 : 0)
    if (more !== 'two') {
      chair(126, 20.5, 0.52)
      line([[2, 86], [40, 74], [84, 80], [148, 66]], { o: 0.6 })
      for (const [x, y, h] of [[14, 90, 18], [24, 88, 13], [104, 88, 16]]) fir(x, y, h)
    }
  }
  if (what === 'cable') {
    rope(8, 26)
    edge([[2, 11], [148, 29]], { hand: 0.3, o: 0.45, twice: false })
    edge([[66, 17], [74, 34], [80, 18]], { w: 1.1 })
    line([[60, 16.4], [73, 18.4], [87, 19.4]], { w: 1.6 })
    line([[46, 36], [48, 33.4], [98, 33.4], [100, 36], [100, 60], [97, 64], [49, 64], [46, 60], [46, 36]], { w: 1.15 })
    line([[46, 52], [73, 52.6], [100, 52]], { o: 0.6 })
    for (const x of [50, 63, 76, 88]) edge([[x, 38], [x + 9, 38], [x + 9, 49], [x, 49], [x, 38]], { twice: false, w: 0.8 })
    hatch([[47, 53], [99, 53], [97, 63], [49, 63]], { gap: 2.2, o: 0.42 })
    edge([[2, 92], [30, 78], [52, 86], [78, 74], [104, 90], [128, 76], [148, 84]], { o: 0.65 })
    hatch([[78, 74], [104, 90], [90, 96], [72, 92]], { o: 0.3 })
  }
  if (what === 'train') {
    out.push('<g transform="translate(0 -3)">')
    mountain('eiger')
    out.push('</g>')
    line([[2, 84], [60, 84.6], [148, 84]], { w: 1 })
    line([[2, 88], [60, 88.6], [148, 88]], { o: 0.6 })
    for (let x = 6; x < 148; x += 8) edge([[x, 84], [x - 1.6, 88.4]], { twice: false, o: 0.4, w: 0.7 })
    out.push('<path d="M22 62h104v20H22z" fill="#fff0da" stroke="none"/>')
    line([[22, 80], [22, 64], [26, 60], [120, 60], [127, 65], [129, 80], [22, 80.4]], { w: 1.15 })
    for (let x = 28; x < 112; x += 13) edge([[x, 65], [x + 9, 65], [x + 9, 72], [x, 72], [x, 65]], { twice: false, w: 0.8 })
    edge([[115, 65], [122, 65], [124, 72], [115, 72], [115, 65]], { twice: false, w: 0.8 })
    hatch([[23, 74], [128, 74], [129, 80], [23, 80]], { gap: 2, o: 0.45 })
    for (const x of [36, 48, 100, 112]) ring(x, 82, 2.6, { twice: false })
  }
  if (what === 'skier') {
    line([[4, 88], [50, 84], [100, 90], [146, 82]], { o: 0.55 })
    skier(70, 88, 1.75)
    for (const [x, y, l] of [[8, 40, 30], [4, 54, 36], [12, 68, 26]]) edge([[x, y], [x + l, y + 1]], { o: 0.45, twice: false })
    for (let i = 0; i < 9; i++) dot(20 + r() * 26, 74 + r() * 12, 0.6 + 0.7 * r())
  }
  if (what === 'six') {
    line([[2, 52], [50, 44], [100, 50], [148, 40]], { o: 0.5 })
    for (const [x, y, k, w] of [[24, 60, 0.62, 1], [58, 56, 0.55, -1], [98, 58, 0.58, 1], [130, 66, 0.7, -1], [44, 91, 0.92, 1], [104, 93, 0.95, 1]]) skier(x, y, k, w)
  }
  if (what === 'jump') {
    edge([[2, 74], [36, 70], [52, 64], [55, 88]], { w: 1.1 })
    hatch([[36, 70], [52, 64], [55, 88], [34, 88]], { gap: 2.4 })
    line([[55, 88], [90, 92], [148, 95]], { o: 0.6 })
    out.push('<g transform="rotate(-14 94 40)">')
    skier(92, 60, 1.15)
    out.push('</g>')
    line([[56, 58], [64, 48], [74, 43]], { o: 0.4, twice: false })
    line([[56, 63], [66, 54], [76, 50]], { o: 0.4, twice: false })
  }
  if (what === 'lights') {
    stars()
    edge([[2, 52], [26, 36], [44, 44], [72, 28], [96, 42], [120, 32], [148, 48]], { o: 0.6 })
    house(34, 78, 0.95)
    house(112, 76, 0.9)
    house(74, 90, 1.15)
    for (const [x, y, h] of [[10, 82, 20], [140, 84, 24], [54, 76, 16]]) fir(x, y, h)
    line([[2, 90], [40, 94], [100, 94], [148, 88]], { o: 0.5 })
  }
  if (what === 'moon') {
    stars()
    ring(98, 34, 13, { w: 1.1 })
    hatch([[90, 28], [96, 24], [102, 25], [97, 32], [98, 42], [92, 42], [87, 35]], { gap: 2, o: 0.32 })
    edge([[2, 78], [30, 60], [48, 68], [74, 50], [96, 68], [122, 58], [148, 72]], { o: 0.75, w: 1.1 })
    hatch([[74, 50], [96, 68], [90, 82], [68, 82]])
    slope(88)
    for (const [x, y, h] of [[14, 94, 22], [26, 96, 15]]) fir(x, y, h)
  }
  if (what === 'sign') {
    edge([[58, 90], [58, 22]], { w: 1.5 })
    edge([[92, 90], [92, 22]], { w: 1.5 })
    for (const [y, s] of [[26, -1], [43, 1], [60, 1]]) {
      const [a, b] = s < 0 ? [36, 112] : [114, 38]
      edge([[a, y + 6], [a - s * 7, y], [b, y], [b, y + 12], [a - s * 7, y + 12], [a, y + 6]], { w: 1.1 })
      hatch([[a - s * 7, y + 1], [b, y + 1], [b, y + 11], [a - s * 7, y + 11]], { gap: 2.4, lean: 0.03, o: 0.35 })
    }
    line([[52, 24], [58, 18], [75, 20], [92, 18], [98, 24]], { w: 1 })
    line([[4, 88], [44, 86], [66, 90], [104, 88], [146, 92]], { o: 0.6 })
  }
  if (what === 'shelf') {
    edge([[2, 34], [30, 30], [64, 38], [98, 44], [146, 58]], { w: 1.15 })
    edge([[2, 38], [30, 34.6], [64, 42], [98, 48.6], [146, 62]], { o: 0.6 })
    edge([[30, 35], [34, 54], [28, 70], [34, 88]], { o: 0.6 })
    edge([[64, 42], [60, 58], [68, 72], [62, 90]], { o: 0.6 })
    edge([[98, 49], [100, 64], [94, 80]], { o: 0.6 })
    hatch([[30, 35], [64, 42], [60, 58], [68, 72], [62, 90], [34, 88], [28, 70], [34, 54]])
    hatch([[98, 49], [146, 62], [140, 84], [94, 80], [100, 64]], { gap: 3.2 })
    for (const x of [16, 44, 78, 112]) edge([[x, 33 + (x - 10) * 0.13], [x, 23 + (x - 10) * 0.13]], { w: 1.1 })
    skier(80, 40, 0.42)
  }
  return `<svg viewBox="0 0 ${W} ${H}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${out.join('')}</svg>`
}
