// A small picture of strokes of paint that can be laid beside itself without a seam. It says for every spot where the middle of the stroke
// over it is, so whatever is painted with it has whole strokes, each with one colour, for the work of a few looks at a picture. fresco.js
// paints the ground and the sky with it, and globe.js the earth.
import * as THREE from 'three'

export const LONG = 0.27 // how long a stroke is there, as a part of the picture
const MANY = 900

function strokes() {
  const g = new THREE.InstancedBufferGeometry(),
    all = []
  let seed = 11
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < MANY; i++) {
    const [x, y, turn, tone] = [dice(), dice(), dice(), (i + dice()) / MANY]
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) all.push(x + dx, y + dy, turn, (tone * 61.8) % 1)
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(all), 4))
  g.instanceCount = all.length / 4
  return g
}
const LOOKUP = {
  // Where the middle of the stroke is, how bright its paint is there, and a number of its own.
  vertex: `attribute vec4 at;uniform float way;varying vec2 u,off;varying float own,under;void main(){under=step(float(gl_InstanceID),2700.);float a=way+(at.z-.5)*.5,c=cos(a),s=sin(a);
    vec2 z=${LONG.toFixed(4)}*vec2(1.,.2)*(.75+.5*fract(at.z*7.3))*vec2(1.,1.+under),o=vec2((position.x-.5)*z.x,position.y*z.y*.5);o=mat2(c,s,-s,c)*o;own=at.w;off=-o/${LONG.toFixed(4)};u=vec2(position.x,position.y*.5+.5);gl_Position=vec4((at.xy+o)*2.-1.,0.,1.);}`,
  fragment: `uniform sampler2D brush;varying vec2 u,off;varying float own,under;void main(){vec4 b=texture2D(brush,u);if(b.a<.45&&under<.5)discard;float h=b.r-texture2D(brush,u+vec2(0.,.05)).r;
    gl_FragColor=vec4(off*.5+.5,.5+2.5*((b.r-.5)*.085+h*.14+(own-.5)*.06),own);}`,
}
// `dots` is how many of them each side has, `layers` the ways that strokes can lie, half a turn in all, and `brush` a uniform with the marks
// of the bristles.
export function dabs(gl, { dots, layers, brush, anisotropy }) {
  const made = new THREE.WebGLArrayRenderTarget(dots, dots, layers, { depthBuffer: false, generateMipmaps: true }),
    t = made.texture
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = anisotropy
  const scene = new THREE.Scene(),
    way = { value: 0 },
    g = strokes(),
    m = new THREE.ShaderMaterial({
      uniforms: { brush, way },
      vertexShader: LOOKUP.vertex,
      fragmentShader: LOOKUP.fragment,
      depthTest: false,
      side: THREE.DoubleSide,
    }),
    o = new THREE.Mesh(g, m)
  o.frustumCulled = false
  scene.add(o)
  const { autoClear } = gl
  gl.autoClear = false
  for (let i = 0; i < layers; i++) {
    way.value = (i * Math.PI) / layers
    t.generateMipmaps = i === layers - 1
    gl.setRenderTarget(made, i)
    gl.render(scene, new THREE.Camera())
  }
  gl.setRenderTarget(null)
  gl.autoClear = autoClear
  g.dispose()
  m.dispose()
  return made
}
