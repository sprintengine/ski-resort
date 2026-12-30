// The snow that the wind builds out over the edge of a sharp ridge. It curls out over the wall like a wave and carries nobody. tools/ridge.js finds the
// places, as `cornices` of area.json: each is a line of points along the edge, as x, z and how many metres it hangs out there. lip.js knows its shape.
// It is the same snow as the ground, so `snow` in paint.js gives it its colour in any light, with the strokes of fresco.js, which are as big here as they are
// beside it. At the back it goes over into the ground, and nobody can see where it begins.
import * as THREE from 'three'
import { LONG } from './dabs.js'
import { DAB, look } from './fresco.js'
import { lip, ROWS, TIP } from './lip.js'
import { casts, COMMON, mat, UV } from './paint.js'

const PART = 48, // rows in one mesh, so that those out of the picture are left out
  SEEN = 3000, // metres from which nobody can make it out
  { hypot, max, min } = Math
// No rock shows in it, and without that there is room for the picture of the strokes.
const SNOW = COMMON.replace('float r=bare(p,g.xy,wide.w)*off;', 'float r=0.;')
let paint = null
const made = () =>
  (paint ||= mat(
    `attribute vec3 bend,side;attribute vec2 lie,root,kind;varying vec3 v,n,curve,out_;varying vec2 at,from,sort;varying vec4 haze;
    void main(){vec4 w=modelMatrix*vec4(position,1.);v=w.xyz-cameraPosition;n=normal;out_=side;curve=bend;at=lie;from=root+modelMatrix[3].xz-cameraPosition.xz;sort=kind;
    // What the haze does to black and to white tells what it does to any colour.
    vec3 a=fogc(vec3(0.),w.xyz);haze=vec4(a,fogc(vec3(1.),w.xyz).g-a.g);
    // It counts as a little nearer than it is, as the grain of the snow does.
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*v,1.);gl_Position.z+=projectionMatrix[3][2]*.0012;}`,
    `${SNOW}${DAB}varying vec3 v,n,curve,out_;varying vec2 at,from,sort;varying vec4 haze;
    void main(){float d=length(v),e=max(abs(v.x),abs(v.z))/79.,s=max(.25,exp2(ceil(log2(max(e,.001)))));vec3 N=normalize(n),T=normalize(cross(N,out_)),D=cross(T,N);
    // The stroke over this place, which runs down over the edge. Far away they are twice as big, one by one, as those of the ground are.
    float wide=5.*s*grain;vec2 spot=at.yx/wide;vec4 b=texture(dabs,vec3(spot,0.));if(b.a<smoothstep(.4,.95,e/s)*1.4-.2){wide*=2.;spot=at.yx/wide;b=texture(dabs,vec3(spot,0.));}
    if(sort.x*1.5<b.a+.02)discard; // it begins with single strokes on the snow behind it
    vec2 to=clamp((b.yx*2.-1.)*wide*${LONG.toFixed(4)},-1.6,1.6);
    // The whole stroke has the colour of its middle, so this is where that is and how the snow is turned there.
    vec3 m=normalize(N+curve*to.y),q=cameraPosition+v+T*to.x+D*to.y;vec2 r=cameraPosition.xz+from+T.xz*to.x;float l=log2(max(.1,s*.4));
    touch=fract(b.a*37.7)-.5;vec4 g=ground(q.xz,l);faint=l;above=q.y;
    // Below it lies the wall, which may be in the shade while the sun is on this. So the shade is that of the ridge behind it.
    vec2 st=${UV('r')};float near=nearby(r),shade=mix(farslope(r,l).w,mix(textureLod(shades,vec3(st,0.),0.).r,textureLod(shades,vec3(st,1.),0.).r,shMix),near),own=smoothstep(.1,.8,sort.x);
    shade=smoothstep(.3,.66,shade+(nz.z-.5)*.4+touch*.3)*glow*smoothstep(-.12,.22,dot(m,sun)+touch*.12);
    m=normalize(mix(up3(g.xy),m,own));vec3 c=snow(q.xz,vec4(m.xz,mix(g.z,shade,own),g.w*(1.-own)));
    c=mix(c,c_shade,smoothstep(.55,1.,nz.z*.75+fract(b.a*91.3)*.4)*.5);
    // The hollow is darker the deeper it goes, with the layers of one storm after another in it. Its edge is thin, and the light comes through.
    if(sort.y>0.){float layer_=textureLod(nT,vec2(q.y*.9,at.x*.04)/9.,0.).z-.5,in_=clamp(sort.y+layer_*.5+touch*.2,0.,1.),up=clamp(-m.y*1.6+.3,0.,1.);c=mix(c,mix(c_deep,c_shade,.35)*.94,.75*in_*up);
     c=mix(c,min(vec3(1.),c_shade*vec3(.98,1.12,1.06)+.04),glow*.6*up*(1.-smoothstep(0.,.45,in_)));}
    c+=(b.z-.5)*.4+vec3(1.,.1,-.9)*(b.a-.5)*.03;
#ifdef RELIEF
    c=raised(c,rise(b,spot,0.,normalize(vec2(dot(sun,D),dot(sun,T))+.001)));
#endif
    // The grain of the snow close by, as on the ground.
    if(d<50.){vec2 k=(texture2D(nT,at/13.).xy-.5)*.7+(texture2D(nT,at.yx/3.1+.37).xy-.5)*.6;float lit=g.z*(1.-own)+shade*own,by=dot(normalize(N+T*k.x+D*k.y)-N,mix(vec3(0.,1.,0.),sun,lit))*smoothstep(50.,26.,d);
     c=mix(c,mix(c_deep,c_shade,.45+.4*lit),clamp(-by*1.2,0.,.5));c=mix(c,mix(c_shade,c_lit*1.02,lit),clamp(by,0.,.45)*(.35+.65*lit));}
    gl_FragColor=vec4(c*haze.a+haze.rgb,1.);}`,
    { u: look },
  ))

// The rows `from` to `to` of one of them, as a shape round its own middle.
function part({ n, p, t, s, side }, from, to) {
  const mid = p[((from + to) >> 1) * ROWS + 3].map(Math.round),
    get = (i, j) => p[max(0, min(n - 1, i)) * ROWS + max(0, min(ROWS - 1, j))],
    [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    // Which way the snow looks at a point, from the four round it.
    turned = (i, j) => {
      a.fromArray(get(i + 1, j)).sub(b.fromArray(get(i - 1, j)))
      b.fromArray(get(i, j + 1)).sub(c.fromArray(get(i, j - 1)))
      return b.cross(a).normalize().toArray()
    },
    all = { position: [], normal: [], bend: [], side: [], lie: [], root: [], kind: [] },
    ix = [],
    { lie, kind } = all
  for (let i = from; i <= to; i++) {
    const nor = Array.from({ length: ROWS }, (_, j) => turned(i, j)),
      far = (j) => t[i * ROWS + max(0, min(ROWS - 1, j))]
    for (let j = 0; j < ROWS; j++) {
      const [q, back] = [get(i, j), get(i, 2)],
        [u, w] = [nor[max(0, j - 1)], nor[min(ROWS - 1, j + 1)]],
        over = max(0.3, far(j + 1) - far(j - 1))
      all.position.push(...q.map((v, k) => v - mid[k]))
      all.normal.push(...nor[j])
      all.bend.push(...u.map((v, k) => (w[k] - v) / over))
      all.side.push(side[i][0], 0, side[i][1])
      lie.push(s[i], far(j))
      all.root.push(back[0] - mid[0], back[2] - mid[2])
      kind.push(min(1, far(j) / 1.8), max(0, (j - TIP - 1) / (ROWS - TIP - 6)))
      if (i < to && j < ROWS - 1) {
        const k = (i - from) * ROWS + j
        ix.push(k, k + ROWS, k + 1, k + 1, k + ROWS, k + ROWS + 1)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  for (const [k, list] of Object.entries(all)) g.setAttribute(k, new THREE.Float32BufferAttribute(list, { lie: 2, root: 2, kind: 2 }[k] || 3))
  g.setIndex(ix)
  g.computeBoundingSphere()
  const o = new THREE.Mesh(g, made())
  o.position.set(...mid)
  casts(o)
  return o
}
// The answer is called on every frame with the place of the eye. Each of them is made when the real ground has come under all of it.
export function cornices(scene, world, list = []) {
  const all = list.map((piece) => ({ piece, parts: null }))
  let wait = 0
  return (eye) => {
    for (const { parts } of all) for (const o of parts || []) o.visible = hypot(o.position.x - eye.x, o.position.z - eye.z) < SEEN
    if (!all.length || wait-- > 0) return
    wait = 1
    const next = all.find(({ parts, piece }) => !parts && piece.every(([x, z]) => world.sure?.(x, z) ?? true))
    if (!next) return void (wait = 40)
    const shape = lip(next.piece, world.height)
    next.parts = []
    for (let i = 0; i < shape.n - 1; i += PART) next.parts.push(part(shape, i, min(shape.n - 1, i + PART)))
    scene.add(...next.parts)
  }
}
