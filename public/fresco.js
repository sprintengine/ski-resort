// The ground and the sky. Thousands of loose strokes that lie over each other would each have to work out their colour again for every
// picture, and most of them would then be covered by the next. Here the colours of the ground are worked out once, into a few square
// pictures round you, a strip at a time, and are used again until you have moved on. The strokes come from a small picture of their
// own, which says for every spot where the middle of the stroke over it is. The whole stroke has the colour that the ground has there.
// So there is one coat, with edges as sharp as the screen, and a dot of it costs a few looks at a picture.
import * as THREE from 'three'
import { COMMON, HAZE, mat, RICH, U, UV } from './paint.js'
import { CELL, S } from './world.js'

const LAYERS = 6, // the ways that strokes can lie, half a turn in all
  tile = () => (RICH.fine ? 512 : 256), // dots along each side of the picture of the strokes
  LONG = 0.27, // how long a stroke is there, as a part of the picture
  wide = () => (RICH.fine ? 1024 : 512), // dots along each side of a picture of the ground
  N = 80, // cells along each side of a ring
  HALF = N, // how far a ring reaches, in its own metres. Each cell is two of them.
  HOLE = 37, // and how far the finer one covers it
  PARTS = 16, // of a ring, seen from its middle, so that those behind you are not drawn
  STRIPS = 4, // in which a picture of the ground is painted, and twice as many when there is no hurry
  HASTE = 0.25, // seconds that it may take
  MOVED = 0.008, // how far the sun goes before it is painted again, as an angle. The shadows wait for as much.
  OLD = 30, // seconds after which it is painted again in any case
  REACH = 200, // how wide that is, in the metres of its ring
  SPARE = REACH / 2 - HALF - 4 // how far you can go before it has to be painted again
const f1 = (n) => (Number.isInteger(n) ? `${n}.` : `${n}`)
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y)

// The strokes of one way each, as places for their middles. A picture of them can be laid beside itself without a seam.
function strokes() {
  const g = new THREE.InstancedBufferGeometry(),
    all = [],
    MANY = 900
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
let palette = null // the picture of the strokes
function dip(gl) {
  if (palette) return
  palette = new THREE.WebGLArrayRenderTarget(tile(), tile(), LAYERS, { depthBuffer: false, generateMipmaps: true })
  const t = palette.texture
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = RICH.many > 1 ? 8 : RICH.fine ? 4 : 2 // more of it costs a tenth of the snow, and nobody could see it
  look.dabs.value = t
  look.dots.value = tile()
  const scene = new THREE.Scene(),
    way = { value: 0 },
    g = strokes(),
    m = new THREE.ShaderMaterial({
      uniforms: { brush: U.brush, way },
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
  for (let i = 0; i < LAYERS; i++) {
    way.value = (i * Math.PI) / LAYERS
    t.generateMipmaps = i === LAYERS - 1
    gl.setRenderTarget(palette, i)
    gl.render(scene, blank)
  }
  gl.setRenderTarget(null)
  gl.autoClear = autoClear
  g.dispose()
  m.dispose()
}
const blank = new THREE.Camera(),
  // `dots` is how wide the picture of the strokes is.
  look = { dabs: { value: null }, dots: { value: 256 } }

// Finds the stroke over a spot. `way` is twice the direction that it should lie in, as a vector, so that both of its ends are the same.
const DAB = `uniform mediump sampler2DArray dabs;
#ifdef RELIEF
uniform highp float dots;uniform float impasto;
// Thick paint catches the sun on the side of a stroke that faces it, and is dark on the other. b is the stroke, and to is the way to the sun.
float rise(vec4 b,highp vec2 at,float l,highp vec2 to){return b.z-texture(dabs,vec3(at+to*2.5/dots,l)).z;}
vec3 raised(vec3 c,float up){up*=impasto;float bright=dot(c,vec3(.3,.55,.15));return up>0.?c+(c_lit*1.08-c*.92)*min(1.,up*3.5)*bright*bright*.6:mix(c,c*c_shade,min(.5,-up*3.));}
#endif
float layer(vec2 way){return mod(floor(atan(way.y,way.x)*${(LAYERS / 2 / Math.PI).toFixed(5)}+.5+${LAYERS}.),${LAYERS}.);}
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
      `precision mediump float;uniform highp vec3 sun,c_lit,c_shade;${DAB}uniform mediump sampler2DArray skyT;uniform vec3 skyAt;uniform highp float foc;varying highp vec3 d;varying vec4 ray;
      vec4 heaven(highp vec2 at){highp vec2 p=vec2(at.x*.1591549+.5,(at.y+.4)/1.4);return mix(textureLod(skyT,vec3(p,skyAt.x),0.),textureLod(skyT,vec3(p,skyAt.y),0.),skyAt.z);}
      void main(){highp vec3 v=normalize(d);highp vec2 at=vec2(atan(v.x,v.z),v.y);float open=smoothstep(.12,.26,v.y),lod=log2(float(textureSize(dabs,0).x)/(foc*.17453));
      // Round the sun they lie in rings.
      float n=heaven(at).a*3.14159,a=acos(clamp(dot(v,sun),-1.,1.));vec3 e=normalize(vec3(v.z,0.,-v.x)),ring=cross(sun,v);vec2 r=vec2(dot(ring,e),dot(ring,cross(v,e)));vec2 f=vec2(cos(n),sin(n));r/=max(.001,length(r));
      f=normalize(mix(f,r*(dot(r,f)<0.?-1.:1.),clamp(1.35*exp(-a*3.2),0.,1.)*open));float l=layer(vec2(f.x*f.x-f.y*f.y,2.*f.x*f.y));
      // The ones of the open sky are bigger than those of the mountains.
      float wide=.17453293;vec4 b=textureLod(dabs,vec3(at/wide,l),lod);if(b.a<open){wide*=2.;b=textureLod(dabs,vec3(at/wide,l),lod-1.);}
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
export function fresco(gl, scene, wraps) {
  const snow = { combed: 1 } // less than 1 while new snow lies on the ridges
  const FINEST = -3, // the first ring has cells of a quarter of a metre
    RINGS = (wraps ? 9 : 7) - FINEST,
    FIRST = 2, // the first ring with a picture of its own. The ones inside it use the same.
    whole = ring(false),
    cut = ring(true),
    pictures = [],
    rings = [],
    combs = { value: 1 }, // how strong the ridges of the groomed runs are. The finer coat of paint.js adds to them.
    sky = heaven(scene)
  const target = () => new THREE.WebGLRenderTarget(wide(), wide(), { depthBuffer: false })
  let easel = null // the picture that is being painted, which takes the place of an old one once it is done
  const wash = new THREE.Scene(),
    eye = new THREE.Camera(), // the light on ice and the lamps far away look different from another place
    paints = { mid: { value: V2() }, broad: { value: 1 }, cell: { value: 1 }, me: { value: new THREE.Vector3(1e6, 0, 1e6) } },
    cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      mat(
        `varying vec2 v;void main(){v=position.xy*.5;gl_Position=vec4(position.xy,0.,1.);}`,
        `${COMMON}uniform vec2 mid;uniform float cell,broad;varying vec2 v;void main(){vec2 p=mid+v*broad;float l=log2(max(.06,cell));vec4 r=h4(mod(floor(p/cell+.5),4096.));touch=r.z-.5;vec4 g=ground(p,l);${wraps ? 'faint=l;above=hgt(p);' : ''}vec3 c=snow(p,g);
         // No two strokes have quite the same paint.
         c=mix(c,c_shade,smoothstep(.55,1.,nz.z*.75+r.x*.4)*.5);c=mix(c,c_warm,smoothstep(.6,1.,(1.-nz.z)*.75+r.y*.4)*.3*g.z);
         gl_FragColor=vec4(flooded(c,p),1.);}`,
        { u: paints, p: { depthTest: false } },
      ),
    )
  cloth.frustumCulled = false
  wash.add(cloth)
  const paint = (into, mid, s, strip, strips) => {
    const all = into.width,
      from = Math.floor((all * strip) / strips),
      to = Math.floor((all * (strip + 1)) / strips)
    paints.mid.value.copy(mid)
    paints.broad.value = REACH * s
    paints.cell.value = (REACH * s) / all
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
        ...{ s: { value: s }, mid: { value: V2() }, size: { value: 1 }, grow: { value: k ? 2 : 1 }, shift: { value: new THREE.Vector4() }, combs },
        // The first rings look at the two finer pictures of the tracks, and the others at the two wider ones. The first ring of all only needs the
        // finest one, which is 2 here, and those far away the widest one, which is 3.
        ...{ wornA: U[k < 3 ? 'worn0' : 'worn1'], wornB: U[k < 3 ? 'worn1' : 'worn2'], inA: U[k < 3 ? 'wornAt0' : 'wornAt1'], inB: U[k < 3 ? 'wornAt1' : 'wornAt2'], tracked: { value: k ? (k < 5 ? 1 : k < 7 ? 3 : 0) : 2 } },
        ...{ pic: { value: null }, next: { value: null }, at: { value: new THREE.Vector4() }, then: { value: new THREE.Vector4() } },
      },
      o = new THREE.Mesh(
        k ? cut.g : whole.g,
        mat(
          `${MIST}${BEAMED}uniform vec2 mid;uniform float s,size,grow;uniform vec4 shift,at;varying vec4 tile,pick,haze,way,ray;void main(){vec2 l=position.xz*s,p=mid+l;vec3 w=vec3(p.x,hgt(p),p.y);
      // Towards its edge the ground takes the shape that the next ring gives it, so that no ridge jumps when the rings move along.
      vec2 off=abs(p-cameraPosition.xz)/(s*${HALF - 1}.);float into=smoothstep(.72,.92,max(off.x,off.y));vec2 odd=mod(floor(p/(2.*s)+.5),2.)*2.*s;if(into>0.&&odd.x+odd.y>0.){odd.y=-odd.y;w.y=mix(w.y,(hgt(p-odd)+hgt(p+odd))*.5,into);}
      tile=vec4(l,l/grow)/size+shift;pick=vec4((p-at.xy)*at.z+.5,(p-cameraPosition.xz)/(s*${HALF - 1}.));haze=mist(w);ray=beamed(w,1.);
      // They lie the way that the slope falls, more or less, and along the groomed runs. How well groomed it is, is how long the first half of way is.
      vec4 g=ground(p,log2(max(.5,s*(1.+into))));vec2 d=normalize(g.xy+vec2(.05,.11));float an=(nz.w-.5)*mix(2.2,.5,g.w),c=cos(an),q=sin(an);d=mat2(c,q,-q,c)*d;
      float K=0.;if(g.w>.5&&s<8.){vec2 st=${UV('p')};float h=textureLod(lane,st,0.).r;vec2 x=vec2(textureLod(lane,st+vec2(1./${S}.,0.),0.).r,textureLod(lane,st+vec2(0.,1./${S}.),0.).r)-h;x*=${f1(1 / CELL)};float sure=length(x);if(sure>.3){x=vec2(-x.y,x.x)/sure;d=normalize(mix(d,x*(dot(x,d)<0.?-1.:1.),smoothstep(.6,.95,g.w)));K=smoothstep(.7,.95,g.w)*(1.-smoothstep(.12,.3,abs(sure-1.)));}}
      way=vec4(vec2(d.x*d.x-d.y*d.y,2.*d.x*d.y)*(.01+K),p-me.xz);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
          `precision mediump float;uniform highp vec3 sun,c_lit,c_deep,c_shade;${DAB}uniform sampler2D pic,next;uniform highp vec4 at,then;uniform highp float size,grow;uniform highp vec3 me;uniform highp sampler2D lane;uniform float combs,tracked,wornF;uniform sampler2D wornA,wornB;uniform highp vec4 inA,inB;varying highp vec4 tile,pick;varying vec4 haze,ray;varying highp vec4 way;
      // One stroke: its colour is that of the ground in its middle.
      vec3 stroke(vec4 b,highp vec2 spot,float n,highp float wide,float far){highp vec2 q=pick.xy+(b.xy*2.-1.)*wide*at.z;vec3 c=texture2D(pic,q).rgb;if(far>0.)c=mix(c,texture2D(next,q*then.z+then.xy).rgb,far);
      c+=(b.z-.5)*.4+vec3(1.,.1,-.9)*(b.a-.5)*.03;
#ifdef RELIEF
      c=raised(c,rise(b,spot,n,normalize(sun.xz+.001)));
#endif
      return c;}
      void main(){float n=layer(way.xy),out_=max(abs(pick.z),abs(pick.w)),far=smoothstep(.82,.97,out_);highp float wide=size*${LONG.toFixed(4)};vec4 b=texture(dabs,vec3(tile.xy,n));
      // One by one, they melt into strokes that are twice as big, which the next ring begins with. None of them comes or goes at once.
      float keep=grow<1.5?1.:clamp((b.a-smoothstep(.4,.95,out_)*1.4)/.4+1.,0.,1.);vec3 c=vec3(0.);if(keep>0.)c=stroke(b,tile.xy,n,wide,far);
      if(keep<1.)c=mix(stroke(texture(dabs,vec3(tile.zw,n)),tile.zw,n,wide*grow,far),c,keep);
      // What everybody has left there since the morning.
      float trod=0.;if(tracked*wornF>0.){highp vec2 p=way.zw+me.xz,a=(p-inA.xy)*inA.z,b=(p-inB.xy)*inB.z;
       vec2 t=vec2(.5,0.);if(tracked!=2.)t+=(texture2D(wornB,b+.5).rg-t)*smoothstep(.49,.4,max(abs(b.x),abs(b.y)))*step(.0001,inB.z);
       if(tracked<2.5)t=mix(t,texture2D(wornA,a+.5).rg,smoothstep(.49,.42,max(abs(a.x),abs(a.y)))*step(.0001,inA.z));t.x=(t.x-.5)*2.;t*=wornF;trod=t.y;
       vec3 low=min(c*vec3(.78,.8,.98),mix(c_deep,c_shade,.8));c=mix(c,c*c_shade,.07*trod);c=mix(c,low,clamp(-t.x*1.15,0.,.8));c+=max(0.,t.x)*(.55*c*(1.02-c.g)+.07)*c_lit;}
      float K=(length(way.xy)-.01)*(1.-.85*trod);if(K*combs>0.){highp vec2 p=way.zw+me.xz;highp float ph=texture2D(lane,${UV('p')}).r*8.;float ridge=sin(fract(ph)*6.2832),fine=K*combs*(1.-smoothstep(.2,.55,fwidth(ph)));c=mix(c,mix(c,c_deep,.45),fine*max(0.,-ridge)*.55)+fine*max(0.,ridge)*.05;}
      highp float near=dot(way.zw,way.zw);if(near<20.){float hi=clamp(me.y,0.,9.);c=mix(c,c_deep,.5*exp(-near/(.3+hi*.12))*(1.-hi*.11));}
      gl_FragColor=vec4(mix(c,haze.rgb,haze.a)*ray.a+ray.rgb,1.);}`,
          { u, p: { side: THREE.FrontSide } },
        ),
      )
    o.frustumCulled = false
    o.onBeforeRender = () => o.geometry.setDrawRange(...shown[k])
    o.renderOrder = 1 + k // after the houses, which hide a part of it
    scene.add(o)
    rings.push({ s, u, o, mine, next, from: (k ? cut : whole).from })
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
      lit.copy(U.sun.value)
      // Ground that has just been fetched is painted soon.
      if (U.corner.value && came !== (came = U.corner.value.version)) for (const p of pictures) p.age = Math.max(p.age, OLD - 2)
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
          if (p.lit.angleTo(U.sun.value) > MOVED || Math.abs(p.power - U.power.value) > 0.05) p.age = Math.max(p.age, OLD)
        }
      if (!work) {
        // Then the one that you leave first, and if there is none, the one that has been out of date for longest.
        const urgent = pictures.reduce((a, b) => (off(b, HASTE) > off(a, HASTE) ? b : a)),
          old = pictures.reduce((a, b) => (b.age > a.age ? b : a)),
          soon = off(urgent, HASTE) > 0.95,
          p = soon ? urgent : old.age >= OLD ? old : null
        if (p) work = { p, mid: middle(p, V2()), strip: 0, strips: soon ? STRIPS : STRIPS * 2 }
      }
      if (work) {
        paint(easel, work.mid, work.p.s, work.strip++, work.strips)
        if (work.strip === work.strips) {
          hang(work.p, work.mid)
          work = null
        }
      }
      cam.getWorldDirection(f)
      const up = Math.tan((cam.fov * Math.PI) / 360),
        open = Math.hypot(f.x, f.z) - up * Math.abs(f.y),
        half = open > 0.2 ? Math.atan((up * cam.aspect) / open) + 0.12 : Math.PI,
        way = Math.atan2(f.z, f.x) + 2 * Math.PI
      rings.forEach(({ s, u, o, mine, next, from }, k) => {
        const q = s * 2,
          mid = u.mid.value.set(Math.round(x / q) * q, Math.round(z / q) * q),
          // The two finest rings have the same strokes. So the fine ones reach further, and you meet fewer that change on your way.
          size = (u.size.value = 5 * Math.max(s, 2 ** (FINEST + 1)) * U.grain.value),
          more = size * u.grow.value,
          part = (v, z) => ((v / z) % 1) + 1
        u.shift.value.set(part(mid.x, size), part(mid.y, size), part(mid.x, more), part(mid.y, more))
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
