// The ground and the sky. Thousands of loose strokes that lie over each other would each have to work out their colour again for every
// picture, and most of them would then be covered by the next. Here the colours of the ground are worked out once, into a few square
// pictures round you, a strip at a time, and are used again until you have moved on. The strokes come from a small picture of their
// own, which says for every spot where the middle of the stroke over it is. The whole stroke has the colour that the ground has there.
// So there is one coat, with edges as sharp as the screen, and a dot of it costs a few looks at a picture.
import * as THREE from 'three'
import { dabs, LONG } from './dabs.js'
import { ICE, LEAN, sheet } from './ice.js'
import { COMMON, finer, grain, GRAIN_FAR, HAZE, mat, RICH, ROW, SEEN, U, UV, WRAPS } from './paint.js'
import { CELL, S } from './world.js'

const LAYERS = 6, // the ways that strokes can lie, half a turn in all
  tile = () => (RICH.fine ? 512 : 256), // dots along each side of the picture of the strokes
  wide = () => (RICH.fine ? 1024 : 512), // dots along each side of a picture of the ground
  N = 80, // cells along each side of a ring
  HALF = N, // how far a ring reaches, in its own metres. Each cell is two of them.
  HOLE = 37, // and how far the finer one covers it
  PARTS = 16, // of a ring, seen from its middle, so that those behind you are not drawn
  STRIPS = 4, // in which a picture of the ground is painted, and twice as many when there is no hurry
  HASTE = 0.25, // seconds that it may take
  MOVED = 0.008, // how far the sun goes before it is painted again, as an angle. The shadows wait for as much.
  // With `flow` in quality.js one of them is always being painted, so that the shadows on the snow creep and never jump.
  FADES = 1.2, // seconds in which a stroke goes over from the light into the shade, with `flow`
  OLD = 30, // seconds after which it is painted again in any case
  REACH = 200, // how wide that is, in the metres of its ring
  LESS = 0.83, // how big the second lot of strokes is, next to the first
  NOISE = 21, // and how big the noise that chooses between them
  SPARE = REACH / 2 - HALF - 4 // how far you can go before it has to be painted again
const FINER = 0.5 // how big the strokes of that mesh are, next to those of the rings
const CRAG = 1000 // metres from the camera at which the finer mesh of a famous mountain begins
const f1 = (n) => (Number.isInteger(n) ? `${n}.` : `${n}`)
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y)

let palette = null, // the picture of the strokes
  tilted = 0 // how many looks the card takes at one that lies flat
function dip(gl) {
  if (palette && tilted === RICH.aniso) return
  palette?.dispose()
  // More of the last one costs a tenth of the snow, and nobody could see it.
  palette = dabs(gl, { dots: tile(), layers: LAYERS, brush: U.brush, anisotropy: (tilted = RICH.aniso) })
  look.dabs.value = palette.texture
  look.dots.value = tile()
}
// `dots` is how wide the picture of the strokes is.
export const look = { dabs: { value: null }, dots: { value: 256 } }

// Finds the stroke over a spot. `way` is twice the direction that it should lie in, as a vector, so that both of its ends are the same.
export const DAB = `uniform mediump sampler2DArray dabs;
#ifdef RELIEF
uniform highp float dots;uniform float impasto;
// Thick paint catches the sun on the side of a stroke that faces it, and is dark on the other. b is the stroke, and to is the way to the sun.
float rise(vec4 b,highp vec2 at,float l,highp vec2 to){return b.z-texture(dabs,vec3(at+to*2.5/dots,l)).z;}
vec3 raised(vec3 c,float up){up*=impasto;float bright=dot(c,vec3(.3,.55,.15));return up>0.?c+(c_lit*1.08-c*.92)*min(1.,up*3.5)*bright*bright*.6:mix(c,c*c_shade,min(.5,-up*3.));}
#endif
float layer(vec2 way){return mod(floor(atan(way.y,way.x)*${(LAYERS / 2 / Math.PI).toFixed(5)}+.5+${LAYERS}.),${LAYERS}.);}
`
// The sky as paint.js keeps it, from the way round and how far up you look.
const SKY = `uniform mediump sampler2DArray skyT;uniform vec3 skyAt;
vec4 heaven(highp vec2 at){highp float y=at.y;highp vec2 p=vec2(at.x*.1591549+.5,${ROW});return mix(textureLod(skyT,vec3(p,skyAt.x),0.),textureLod(skyT,vec3(p,skyAt.y),0.),skyAt.z);}
`
// What the haze lays over a place: its colour, and how much of it there is. It is the same as in `fogc`.
const MIST = `vec4 mist(vec3 p){vec3 v=p-cameraPosition;float d=length(v),a=max(0.,dot(v/d,sun));return vec4(mix(c_haze,c_low,.45*a*a*a),1.-exp(-pow(d/${HAZE}.,1.35)));}
`
// What the beams of the sun do to the haze there: how much of the colour they leave, and what they add. The corners tell it well enough,
// since the beams have soft edges.
const BEAMED = `vec4 beamed(vec3 p,float more){
#ifdef RAYS
 vec3 add=shone(vec3(0.),p,more);return vec4(add,shone(vec3(1.),p,more).g-add.g);
#else
 return vec4(0.,0.,0.,1.);
#endif
}
`
// Where a corner of a ring lies in the world. Whatever lies on the ground close by has to ask this as well, or the two cut through each other.
// Towards its edge the ground takes the shape that the next ring gives it, so that no ridge jumps when the rings move along.
// `seen` puts it on the screen. It counts from the camera, because a place high on Everest is such a big number that the card is wrong by a
// millimetre or two, and by another amount for each shader. `nearer` is how much closer it counts as, as a part of how far away it is.
// A famous mountain has a mesh of its own from `CRAG` metres on, see `crags`, and there a ring sinks away under it.
const LIE = `uniform vec4 crag;uniform vec2 mid;uniform float s;float into;vec3 lie(){vec2 p=mid+position.xz*s;vec3 w=vec3(p.x,hgt(p),p.y);
      vec2 off=abs(p-cameraPosition.xz)/(s*${HALF - 1}.);into=smoothstep(.72,.92,max(off.x,off.y));vec2 odd=mod(floor(p/(2.*s)+.5),2.)*2.*s;if(into>0.&&odd.x+odd.y>0.){odd.y=-odd.y;w.y=mix(w.y,(hgt(p-odd)+hgt(p+odd))*.5,into);}
      if(crag.w>0.&&s>15.){vec2 a=abs(p-crag.xy),o=abs(p-cameraPosition.xz);if(max(a.x,a.y)<crag.z-4.*s&&max(o.x,o.y)>${CRAG}.+4.*s)w.y-=700.;}return w;}
`
const EYE = `vec4 seen(vec3 w,float nearer){vec4 c=projectionMatrix*vec4(mat3(viewMatrix)*(w-cameraPosition),1.);c.z+=projectionMatrix[3][2]*nearer;return c;}
`
// The corners of the finer mesh, which has to be nowhere near you, and whose edge goes down into the ground.
const STAND = `uniform vec4 crag;uniform vec2 mid;uniform float s,edge;float into=0.;vec3 lie(){vec2 p=mid+position.xz*s;vec3 w=vec3(p.x,hgt(p),p.y);vec2 o=abs(p-cameraPosition.xz);if(max(o.x,o.y)<${CRAG}.)w.y-=700.;if(max(abs(position.x),abs(position.z))>edge)w.y-=60.;return w;}
`
// The ground as strokes: the two shaders of a ring, or of the mesh that stands alone on a famous mountain.
const strokes = (lone, wraps = true) => [
  `${MIST}${BEAMED}${lone ? STAND : LIE}${EYE}uniform float size,grow;uniform vec4 shift,at,apart;varying vec4 tile,pick,haze,way,ray,other;${LEAN}void main(){vec2 l=position.xz*s,p=mid+l;vec3 w=lie();
      tile=vec4(l,l/grow)/size+shift;other=vec4(l,l/grow)/(size*${LESS})+apart;pick=vec4((p-at.xy)*at.z+.5,(p-cameraPosition.xz)/(s*${HALF - 1}.));haze=mist(w);${lone && !SEEN ? 'haze.a*=1.-.55*finer(p)*smoothstep(300.,1300.,w.y);' : ''}ray=beamed(w,1.);
      // They lie the way that the slope falls, more or less, and along the groomed runs. No machine combs a road. How well groomed it is, is how long the first half of way is.
      vec4 g=ground(p,log2(max(.5,s*(1.+into))));vec2 d=normalize(g.xy+vec2(.05,.11));float an=(nz.w-.5)*mix(2.2,.5,g.w),c=cos(an),q=sin(an);d=mat2(c,q,-q,c)*d;
      float K=0.;if(g.w>.5&&s<8.){vec2 st=${UV('p')};float h=textureLod(lane,st,0.).r;vec2 x=vec2(textureLod(lane,st+vec2(1./${S}.,0.),0.).r,textureLod(lane,st+vec2(0.,1./${S}.),0.).r)-h;x*=${f1(1 / CELL)};float sure=length(x);if(sure>.3){x=vec2(-x.y,x.x)/sure;d=normalize(mix(d,x*(dot(x,d)<0.?-1.:1.),smoothstep(.6,.95,g.w)));K=smoothstep(.7,.95,g.w)*(1.-smoothstep(.12,.3,abs(sure-1.)))${WRAPS ? '*(1.-smoothstep(.1,.5,textureLod(trk,st,0.).a*nearby(p)))' : ''};}}
      way=vec4(vec2(d.x*d.x-d.y*d.y,2.*d.x*d.y)*(.01+K),p-me.xz);
#ifdef ICE
      lean=g.xyz;to=w-cameraPosition;
#endif
      gl_Position=seen(w,0.);}`,
  `precision mediump float;uniform highp vec3 sun,c_lit,c_deep,c_shade;${DAB}uniform sampler2D pic,next,nT;uniform highp vec4 at,then;uniform highp float size,grow${lone ? ',melt' : ''};uniform highp vec3 me;uniform highp sampler2D lane;uniform float combs,tracked,wornF;uniform highp float thaw;uniform sampler2D trk;uniform sampler2D wornA,wornB;uniform highp vec4 inA,inB;varying highp vec4 tile,pick,other;varying vec4 haze,ray;varying highp vec4 way;
#ifdef ICE
${ICE}
#endif
      // The same strokes lie there over and over, every few metres. So there are two lots of them, a big one and a smaller one, which repeat at different
      // places, and the noise at the middle of each stroke of the first says which of the two you see there.
      vec4 taken(inout highp vec2 spot,highp vec2 two,float n,inout highp float wide){vec4 a=texture(dabs,vec3(spot,n));
#ifdef TWO
       vec4 b=texture(dabs,vec3(two,n));highp vec2 mid=way.zw+me.xz+(a.xy*2.-1.)*wide;
       if(textureLod(nT,mid/(wide*${f1(NOISE)}),0.).z<=.5){spot=two;wide*=${LESS};a=b;}
#endif
       return a;}
      // One stroke: its colour is that of the ground in its middle, and so is how icy it is.
      vec4 stroke(vec4 b,highp vec2 spot,float n,highp float wide,float far){highp vec2 q=pick.xy+(b.xy*2.-1.)*wide*at.z;vec4 c=texture2D(pic,q);if(far>0.)c=mix(c,texture2D(next,q*then.z+then.xy),far);
      c.rgb+=(b.z-.5)*.4+vec3(1.,.1,-.9)*(b.a-.5)*.03;
#ifdef RELIEF
      c.rgb=raised(c.rgb,rise(b,spot,n,normalize(sun.xz+.001))*(1.-.8*c.a));
#endif
      return c;}
      void main(){float n=layer(way.xy),${lone ? 'far=0.' : 'out_=max(abs(pick.z),abs(pick.w)),far=smoothstep(.82,.97,out_)'};highp float wide=size*${LONG.toFixed(4)},broad=wide*grow;highp vec2 spot=tile.xy,far_=tile.zw;vec4 b=taken(spot,other.xy,n,wide);
      // One by one, they melt into strokes that are twice as big, which the next ring begins with. None of them comes or goes at once.
      float keep=grow<1.5?1.:clamp((b.a-${lone ? 'melt' : 'smoothstep(.4,.95,out_)'}*1.4)/.4+1.,0.,1.);vec4 o=vec4(0.);if(keep>0.)o=stroke(b,spot,n,wide,far);
      if(keep<1.){vec4 d=taken(far_,other.zw,n,broad);o=mix(stroke(d,far_,n,broad,far),o,keep);}vec3 c=o.rgb;
      // What everybody has left there since the morning.
      float trod=0.;if(tracked*wornF>0.){highp vec2 p=way.zw+me.xz,a=(p-inA.xy)*inA.z,b=(p-inB.xy)*inB.z;
       vec2 t=vec2(.5,0.);if(tracked!=2.)t+=(texture2D(wornB,b+.5).rg-t)*smoothstep(.49,.4,max(abs(b.x),abs(b.y)))*step(.0001,inB.z);
       if(tracked<2.5)t=mix(t,texture2D(wornA,a+.5).rg,smoothstep(.49,.42,max(abs(a.x),abs(a.y)))*step(.0001,inA.z));t.x=(t.x-.5)*2.;t*=wornF;trod=t.y;
       vec3 low=min(c*vec3(.78,.8,.98),mix(c_deep,c_shade,.8));c=mix(c,c*c_shade,.07*trod);c=mix(c,low,clamp(-t.x*1.15,0.,.8));c+=max(0.,t.x)*(.55*c*(1.02-c.g)+.07)*c_lit;}
      float K=(length(way.xy)-.01)*(1.-.85*trod)*(1.-.9*o.a);if(K*combs>0.&&thaw<1.3){float mush=textureLod(trk,${UV('way.zw+me.xz')},0.).${wraps ? 'b' : 'a'};K*=1.-.9*smoothstep(.3,.7,mush+.5-thaw)*smoothstep(.03,.15,mush);}if(K*combs>0.){highp vec2 p=way.zw+me.xz;highp float ph=texture2D(lane,${UV('p')}).r*8.;float ridge=sin(fract(ph)*6.2832),fine=K*combs*(1.-smoothstep(.2,.55,fwidth(ph)));c=mix(c,mix(c,c_deep,.45),fine*max(0.,-ridge)*.55)+fine*max(0.,ridge)*.05;}
      highp float near=dot(way.zw,way.zw);if(near<20.){float hi=clamp(me.y,0.,9.);c=mix(c,c_deep,.5*exp(-near/(.3+hi*.12))*(1.-hi*.11));}
#ifdef ICE
      if(o.a>.02)c=iced(c,o.a,way.zw+me.xz,b.a-.5);
#endif
      gl_FragColor=vec4(mix(c,haze.rgb,haze.a)*ray.a+ray.rgb,1.);}`,
]
// The cells of a ring, sorted by the way that they lie in, twice over, so that any part of the round is one piece of the list. The first
// ring has no hole.
function ring(hole) {
  const at = [],
    parts = Array.from({ length: PARTS }, () => []),
    from = [0]
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) at.push(2 * i - N, 0, 2 * j - N)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = 2 * i + 1 - N,
        z = 2 * j + 1 - N,
        a = j * (N + 1) + i,
        b = a + N + 1
      if (hole && Math.max(Math.abs(x), Math.abs(z)) + 1 <= HOLE) continue
      parts[Math.floor((Math.atan2(z, x) / 2 / Math.PI + 1) * PARTS) % PARTS].push(a, b, a + 1, b, b + 1, a + 1)
    }
  const ix = []
  for (const p of [...parts, ...parts]) {
    for (const i of p) ix.push(i)
    from.push(ix.length)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(ix)
  return { g, from }
}

// The sky, with its mountains and its clouds. paint.js keeps its colours in a picture already, and which way the strokes lie there.
function heaven(scene) {
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2, 48, 27),
    mat(
      `${BEAMED}uniform mat4 inv;varying vec3 d;varying vec4 ray;void main(){vec4 p=inv*vec4(position.xy,1.,1.);d=p.xyz/p.w-cameraPosition;ray=beamed(cameraPosition+normalize(d)*4000.,.7);gl_Position=vec4(position.xy,.99999,1.);}`,
      `precision mediump float;uniform highp vec3 sun,c_lit,c_shade;${DAB}${SKY}uniform highp float foc;varying highp vec3 d;varying vec4 ray;
      void main(){highp vec3 v=normalize(d);highp vec2 at=vec2(atan(v.x,v.z),v.y);float open=smoothstep(.12,.26,v.y),lod=log2(float(textureSize(dabs,0).x)/(foc*.17453));
      // Round the sun they lie in rings.
      float n=heaven(at).a*3.14159,a=acos(clamp(dot(v,sun),-1.,1.));vec3 e=normalize(vec3(v.z,0.,-v.x)),ring=cross(sun,v);vec2 r=vec2(dot(ring,e),dot(ring,cross(v,e)));vec2 f=vec2(cos(n),sin(n));r/=max(.001,length(r));
      f=normalize(mix(f,r*(dot(r,f)<0.?-1.:1.),clamp(1.35*exp(-a*3.2),0.,1.)*open));float l=layer(vec2(f.x*f.x-f.y*f.y,2.*f.x*f.y));
      // The ones of the open sky are bigger than those of the mountains, and real mountains far away need the smallest.
      float wide=.17453293;vec4 b;${SEEN ? 'wide*=.5;b=textureLod(dabs,vec3(at/wide,l),lod+1.);if(b.a<smoothstep(.02,.07,v.y)){wide*=2.;b=textureLod(dabs,vec3(at/wide,l),lod);}' : 'b=textureLod(dabs,vec3(at/wide,l),lod);'}if(b.a<open){wide*=2.;b=textureLod(dabs,vec3(at/wide,l),lod-1.);}
      vec3 c=heaven(at+(b.xy*2.-1.)*wide*${LONG.toFixed(4)}).rgb+(b.z-.5)*.4+vec3(b.a-.5,0.,.5-b.a)*.03;
#ifdef RELIEF
      c=raised(c,.6*rise(b,at/wide,l,normalize(vec2(dot(sun,e),dot(sun,cross(v,e)))+vec2(0.,.2))));
#endif
      gl_FragColor=vec4(c*ray.a+ray.rgb,1.);}`,
      { u: look, p: { depthWrite: false } },
    ),
  )
  o.frustumCulled = false
  o.renderOrder = 20 // after everything that hides a part of it
  scene.add(o)
  return o
}

// `wraps` is whether the place is bigger than the ground that is kept ready.
// `crags` is where a famous mountain with a finer map stands, and how to `bring` that map.
export function fresco(gl, scene, wraps, crags) {
  const snow = { combed: 1 } // less than 1 while new snow lies on the ridges
  const FINEST = -3, // the first ring has cells of a quarter of a metre
    RINGS = (wraps ? 9 : 7) - FINEST,
    FIRST = 2, // the first ring with a picture of its own. The ones inside it use the same.
    whole = ring(false),
    cut = ring(true),
    pictures = [],
    rings = [],
    coats = [], // the grain and the stone on the nearest of them
    frozen = { value: null }, // what lies in the ice, see ice.js
    combs = { value: 1 }, // how strong the ridges of the groomed runs are. The finer coat of paint.js adds to them.
    sky = heaven(scene)
  const target = () => new THREE.WebGLRenderTarget(wide(), wide(), { depthBuffer: false })
  let easel = null // the picture that is being painted, which takes the place of an old one once it is done
  const wash = new THREE.Scene(),
    eye = new THREE.Camera(), // the light on ice and the lamps far away look different from another place
    paints = { mid: { value: V2() }, broad: { value: 1 }, cell: { value: 1 }, old: { value: null }, gone: { value: V2() }, me: { value: new THREE.Vector3(1e6, 0, 1e6) } },
    cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      mat(
        `varying vec2 v;void main(){v=position.xy*.5;gl_Position=vec4(position.xy,0.,1.);}`,
        `${COMMON}uniform vec2 mid;uniform float cell,broad;varying vec2 v;void main(){vec2 p=mid+v*broad;float l=log2(max(.06,cell));vec4 r=h4(mod(floor(p/cell+.5),4096.));touch=r.z-.5;vec4 g=ground(p,l);${wraps ? 'faint=l;above=hgt(p);' : ''}vec3 c=snow(p,g);
         // No two strokes have quite the same paint.
         c=mix(c,c_shade,smoothstep(.55,1.,nz.z*.75+r.x*.4)*.5);c=mix(c,c_warm,smoothstep(.6,1.,(1.-nz.z)*.75+r.y*.4)*.3*g.z);
         // The last number says how icy it is there, for ice.js.
         gl_FragColor=vec4(flooded(c,p),icy);}`,
        { u: paints, p: { depthTest: false } },
      ),
    ),
    // What was there before is laid over it thinly, so that a new picture only changes a little of it each time. How thinly is not in the
    // last number of its colours, because that one is taken.
    past = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      mat(
        `varying vec2 v;void main(){v=position.xy*.5;gl_Position=vec4(position.xy,0.,1.);}`,
        `precision highp float;uniform sampler2D old;uniform vec2 mid,gone;uniform float broad;varying vec2 v;void main(){vec2 at=v+gone/broad;if(max(abs(at.x),abs(at.y))>.5)discard;gl_FragColor=texture2D(old,at+.5);}`,
        { u: paints, p: { depthTest: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor } },
      ),
    )
  past.renderOrder = 1
  for (const o of [cloth, past]) {
    o.frustumCulled = false
    wash.add(o)
  }
  // `over` is a picture of the same ring from before, and `much` is how much of the new one there is.
  const paint = (into, mid, s, strip, strips, over, much = 1) => {
    const all = into.width,
      from = Math.floor((all * strip) / strips),
      to = Math.floor((all * (strip + 1)) / strips)
    paints.mid.value.copy(mid)
    paints.broad.value = REACH * s
    paints.cell.value = (REACH * s) / all
    past.visible = much < 1
    past.material.blendAlpha = 1 - much
    paints.old.value = past.visible ? over.rt.texture : null
    if (past.visible) paints.gone.value.copy(mid).sub(over.mid)
    into.scissorTest = true
    into.scissor.set(0, from, all, to - from)
    gl.setRenderTarget(into)
    gl.render(wash, eye)
    gl.setRenderTarget(null)
  }
  for (let k = FIRST; k < RINGS; k++) pictures.push({ s: 2 ** (k + FINEST), mid: V2(), want: V2(), rt: null, age: Infinity, lit: new THREE.Vector3(), power: 0 })
  for (let k = 0; k < RINGS; k++) {
    const s = 2 ** (k + FINEST),
      mine = pictures[Math.max(0, k - FIRST)],
      next = pictures[Math.min(pictures.length - 1, Math.max(0, k + 1 - FIRST))],
      u = {
        ...look,
        ...{ s: { value: s }, mid: { value: V2() }, size: { value: 1 }, grow: { value: k ? 2 : 1 }, shift: { value: new THREE.Vector4() }, apart: { value: new THREE.Vector4() }, combs },
        // The first rings look at the two finer pictures of the tracks, and the others at the two wider ones. The first ring of all only needs the
        // finest one, which is 2 here, and those far away the widest one, which is 3.
        ...{ wornA: U[k < 3 ? 'worn0' : 'worn1'], wornB: U[k < 3 ? 'worn1' : 'worn2'], inA: U[k < 3 ? 'wornAt0' : 'wornAt1'], inB: U[k < 3 ? 'wornAt1' : 'wornAt2'], tracked: { value: k ? (k < 5 ? 1 : k < 7 ? 3 : 0) : 2 } },
        frozen,
        ...{ pic: { value: null }, next: { value: null }, at: { value: new THREE.Vector4() }, then: { value: new THREE.Vector4() } },
      },
      o = new THREE.Mesh(
        k ? cut.g : whole.g,
        mat(...strokes(false, wraps), { u, p: { side: THREE.FrontSide } }),
      )
    o.frustumCulled = false
    o.onBeforeRender = () => o.geometry.setDrawRange(...shown[k])
    o.renderOrder = 1 + k // after the houses, which hide a part of it
    scene.add(o)
    // The coat of paint.js, with the same corners.
    const inner = { value: new THREE.Vector3() }
    if (s * (HALF / 2) < GRAIN_FAR) {
      const coat = new THREE.Mesh(o.geometry, grain(LIE + EYE, { mid: u.mid, s: u.s, inner }))
      coat.frustumCulled = false
      coat.renderOrder = 21
      coat.onBeforeRender = o.onBeforeRender
      scene.add(coat)
      coats.push(coat)
    }
    rings.push({ s, u, o, mine, next, inner, from: (k ? cut : whole).from })
  }
  const crowned = crags && peak()
  // The finer mesh of a famous mountain. The rings are made for what is near: from 6 km away their cells are 250 m wide, and a summit is a plain
  // pyramid. This one keeps the size of its cells however far away you are, with a picture of its own colours and strokes half as big.
  function peak() {
    const [west, north, size, cell] = crags.at,
      half = size / 2 - cell,
      p = { s: size / REACH, mid: V2(west + size / 2, north + size / 2), rt: null, lit: new THREE.Vector3(), power: 0, at: 0 },
      ball = new THREE.Sphere(new THREE.Vector3(p.mid.x, 0, p.mid.y), half * 1.5),
      cone = new THREE.Frustum(),
      both = new THREE.Matrix4(),
      u = {
        ...look,
        ...{ s: { value: 1 }, mid: { value: p.mid }, size: { value: 1 }, grow: { value: 2 }, melt: { value: 0 }, edge: { value: 0 }, shift: { value: new THREE.Vector4() }, apart: { value: new THREE.Vector4() }, combs },
        ...{ wornA: U.worn1, wornB: U.worn2, inA: U.wornAt1, inB: U.wornAt2, tracked: { value: 0 }, frozen },
        ...{ pic: { value: null }, next: { value: null }, at: { value: new THREE.Vector4(p.mid.x, p.mid.y, 1 / size, 0) }, then: { value: new THREE.Vector4() } },
      }
    let o = null, // the mesh
      cells = 0,
      asked = false,
      come = false,
      spare = null,
      work = null
    const wanted = () => 2 * Math.round((RICH.peak * Math.sqrt(size / 5120)) / 2) // a bigger square has more cells, or they would be too wide
    const room = () => new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false })
    function build() {
      cells = wanted()
      const at = [],
        ix = [],
        n = cells + 1
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) at.push(2 * i - cells, 0, 2 * j - cells)
      for (let j = 0; j < cells; j++)
        for (let i = 0; i < cells; i++) {
          const a = j * n + i,
            b = a + n
          ix.push(a, b, a + 1, b, b + 1, a + 1)
        }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
      g.setIndex(ix)
      u.s.value = half / cells
      u.edge.value = cells - 1
      if (o) {
        o.geometry.dispose()
        o.geometry = g
        return
      }
      o = new THREE.Mesh(g, mat(...strokes(true), { u, p: { side: THREE.FrontSide } }))
      o.frustumCulled = false
      o.renderOrder = 1 + RINGS
      scene.add(o)
    }
    return {
      // The light or the ground is another one, so its colours are no longer right.
      again: () => ((p.at = 0), (work = null)),
      draw(cam, now) {
        if (RICH.peak && !asked) {
          asked = true
          crags.bring((map) => {
            finer(map)
            come = true
            for (const q of pictures) q.age = Math.max(q.age, OLD)
          })
        }
        if (!come || !RICH.peak) {
          U.crag.value.w = 0
          if (o) o.visible = false
          return
        }
        if (cells !== wanted()) build()
        if (!work && (!p.at || now - p.at > OLD * 1000 || p.lit.angleTo(U.sun.value) > MOVED || Math.abs(p.power - U.power.value) > 0.05)) {
          work = { strip: 0, lit: U.sun.value.clone(), power: U.power.value }
          spare ||= room()
        }
        if (work) {
          const strips = p.rt ? 16 : 1
          paint(spare, p.mid, p.s, work.strip++, strips, p, p.rt ? 0.5 : 1)
          if (work.strip === strips) {
            ;[p.rt, spare] = [spare, p.rt]
            p.lit.copy(work.lit)
            p.power = work.power
            p.at = now
            work = null
          }
        }
        U.crag.value.set(p.mid.x, p.mid.y, half, 1)
        ball.center.y = cam.position.y
        o.visible = cone.setFromProjectionMatrix(both.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsSphere(ball)
        // As big as the strokes of a ring would be there, and then half of that. They go over from one size into the next as you come nearer.
        const wide = (Math.max(1500, Math.hypot(cam.position.x - p.mid.x, cam.position.z - p.mid.y)) / 40) * FINER,
          k = 2 ** Math.floor(Math.log2(wide)),
          dab = (u.size.value = 5 * k * U.grain.value),
          part = (v, z) => ((v / z) % 1) + 1
        u.melt.value = wide / k - 1
        u.shift.value.set(part(p.mid.x, dab), part(p.mid.y, dab), part(p.mid.x, 2 * dab), part(p.mid.y, 2 * dab))
        u.apart.value.set(...[dab, dab, 2 * dab, 2 * dab].map((v, i) => part(i % 2 ? p.mid.y : p.mid.x, v * LESS)))
        u.pic.value = u.next.value = p.rt.texture
      },
    }
  }
  const shown = [], // which piece of the list of each ring is drawn
    f = new THREE.Vector3(),
    was = V2(),
    goes = V2()
  let work = null, // which picture is on the easel
    seen = 0,
    lit = new THREE.Vector3(), // where the sun was
    came = 0 // how much ground had come the last time
  const hang = (p, mid) => {
    ;[p.rt, easel] = [easel, p.rt || target()]
    p.mid.copy(mid)
    p.age = 0
    p.at = seen
    p.other = false
    p.lit.copy(U.sun.value)
    p.power = U.power.value
  }
  return {
    snow,
    // Everything has to be painted afresh, because the ground, the light or the card is another one.
    again() {
      for (const p of pictures) p.age = Infinity
      work = null
      if (palette) palette.dispose()
      palette = null
      crowned?.again()
    },
    draw(cam) {
      // A finer choice has bigger pictures.
      if (easel && easel.width !== wide()) {
        easel.dispose()
        easel = null
        for (const p of pictures) {
          p.rt?.dispose()
          p.rt = null
        }
        this.again()
      }
      dip(gl)
      if (RICH.ice) frozen.value ||= sheet(gl).texture
      combs.value = (RICH.close ? 0.6 : 1) * snow.combed
      easel ||= target()
      const { x, z } = cam.position,
        now = performance.now(),
        dt = Math.max(0.001, (now - seen) / 1000)
      seen = now
      eye.position.copy(cam.position)
      goes.set((x - was.x) / dt, (z - was.y) / dt)
      if (goes.length() > 60) goes.set(0, 0) // carried off to another place
      was.set(x, z)
      // Somebody has put the clock forward, or gone to people whose clock says something else.
      if (lit.angleTo(U.sun.value) > 0.02) for (const p of pictures) p.age = Infinity
      if (lit.angleTo(U.sun.value) > 0.02) crowned?.again()
      lit.copy(U.sun.value)
      // Ground that has just been fetched is painted soon.
      if (U.corner.value && came !== (came = U.corner.value.version)) for (const p of pictures) {
          p.age = Math.max(p.age, OLD - 2)
          p.other = true
        }
      // How near the edge of a picture you are, or will be in some seconds. Beyond 1 there is ground without a colour.
      const off = (p, soon = 0) => Math.max(Math.abs(x + goes.x * soon - p.mid.x), Math.abs(z + goes.y * soon - p.mid.y)) / (SPARE * p.s)
      // As it lies ahead of you, it lasts longer. It moves by whole dots, so that every dot lands on the ground where the last one did, and
      // nobody sees that it has been painted again.
      const middle = (p, to) => {
        const m = 0.7 * SPARE * p.s,
          v = Math.max(1, goes.length()),
          cell = (REACH * p.s) / wide()
        to.set(x + (goes.x / v) * Math.min(m, v * 2), z + (goes.y / v) * Math.min(m, v * 2))
        return to.divideScalar(cell).round().multiplyScalar(cell)
      }
      // Whatever cannot be used at all is painted in one go.
      for (const p of pictures)
        if (p.age === Infinity || off(p) > 1) {
          if (work?.p === p) work = null
          middle(p, p.want)
          paint(easel, p.want, p.s, 0, 1)
          hang(p, p.want)
          work = null
        } else {
          p.age += dt
          if (Math.abs(p.power - U.power.value) > 0.05) p.other = true
          if (p.other && p.age < OLD - 2) p.age = OLD
          if (p.lit.angleTo(U.sun.value) > (RICH.flow ? 0.0004 : MOVED)) p.age = Math.max(p.age, OLD)
        }
      if (!work) {
        // Then the one that you leave first, and if there is none, the one that has been out of date for longest.
        const urgent = pictures.reduce((a, b) => (off(b, HASTE) > off(a, HASTE) ? b : a)),
          // The shadows with a shape are only on the nearest ones, which take more turns.
          turn = (p) => (p.age < OLD || !RICH.flow ? p.age : (now - p.at) * (p.s <= 2 ? 3 : 1) + 1e3),
          old = pictures.reduce((a, b) => (turn(b) > turn(a) ? b : a)),
          soon = off(urgent, HASTE) > 0.95,
          p = soon ? urgent : old.age >= OLD ? old : null
        if (p) {
          work = { p, mid: middle(p, V2()), strip: 0, strips: soon ? STRIPS : STRIPS * 2, much: 1 }
          if (RICH.flow && !p.other) work.much = Math.max(0.2, 1 - Math.exp(-(now - p.at) / 1000 / FADES))
        }
      }
      if (work) {
        paint(easel, work.mid, work.p.s, work.strip++, work.strips, work.p, work.much)
        if (work.strip === work.strips) {
          hang(work.p, work.mid)
          work = null
        }
      }
      crowned?.draw(cam, now)
      cam.getWorldDirection(f)
      const up = Math.tan((cam.fov * Math.PI) / 360),
        open = Math.hypot(f.x, f.z) - up * Math.abs(f.y),
        half = open > 0.2 ? Math.atan((up * cam.aspect) / open) + 0.12 : Math.PI,
        way = Math.atan2(f.z, f.x) + 2 * Math.PI
      for (const c of coats) c.visible = RICH.close
      rings.forEach(({ s, u, o, mine, next, inner, from }, k) => {
        const q = s * 2,
          mid = u.mid.value.set(Math.round(x / q) * q, Math.round(z / q) * q),
          // The two finest rings have the same strokes. So the fine ones reach further, and you meet fewer that change on your way.
          size = (u.size.value = 5 * Math.max(s, 2 ** (FINEST + 1)) * U.grain.value),
          more = size * u.grow.value,
          part = (v, z) => ((v / z) % 1) + 1
        // Two rings lie over each other at their edges, and two coats would be too thick there.
        if (k) inner.value.set(rings[k - 1].u.mid.value.x, rings[k - 1].u.mid.value.y, (s / 2) * HALF)
        u.shift.value.set(part(mid.x, size), part(mid.y, size), part(mid.x, more), part(mid.y, more))
        u.apart.value.set(...[size, size, more, more].map((v, i) => part(i % 2 ? mid.y : mid.x, v * LESS)))
        const wide = 1 / (REACH * mine.s),
          less = mine.s / next.s
        u.pic.value = mine.rt.texture
        u.next.value = next.rt.texture
        u.at.value.set(mine.mid.x, mine.mid.y, wide, 0)
        u.then.value.set(
          0.5 - 0.5 * less + (mine.mid.x - next.mid.x) / (REACH * next.s),
          0.5 - 0.5 * less + (mine.mid.y - next.mid.y) / (REACH * next.s),
          less,
          0,
        )
        const a = Math.floor(((way - half) / 2 / Math.PI) * PARTS),
          b = Math.floor(((way + half) / 2 / Math.PI) * PARTS),
          many = Math.min(PARTS, b - a + 1),
          first = ((a % PARTS) + PARTS) % PARTS
        shown[k] = k && many < PARTS ? [from[first], from[first + many] - from[first]] : [0, from[PARTS]] // you stand in the first one
      })
    },
  }
}
