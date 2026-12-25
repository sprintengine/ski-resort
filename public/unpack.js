// A stand-in, until the data piece brings the real one.
const inflate = async (b) =>
  new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
function heights(b, w, h, unit) {
  const n = w * h,
    q = new Int32Array(n),
    out = new Float32Array(n)
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++, i++) {
      const v = b[i] | (b[n + i] << 8),
        d = (v >>> 1) ^ -(v & 1)
      q[i] = d + (j ? q[i - w] : 0) + (k ? q[i - 1] : 0) - (j && k ? q[i - w - 1] : 0)
      out[i] = q[i] * unit
    }
  return out
}
export async function unpack(bytes) {
  const b = await inflate(bytes),
    n = 264 * 264,
    t = b.slice(n * 2 + 65536)
  return {
    heights: heights(b, 264, 264, 0.05),
    cover: b.subarray(n * 2, n * 2 + 65536),
    trees: Float32Array.from(new Uint16Array(t.buffer), (v) => v / 100),
  }
}
export async function far(bytes, { far: { w, h } }) {
  const b = await inflate(bytes)
  return { heights: heights(b, w, h, 0.5), cover: b.subarray(w * h * 2) }
}
