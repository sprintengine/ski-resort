// Paints the model that carve.js has made the shape of, and lights it.
import * as THREE from 'three'
import { LAYOUT, lay, ROSE } from './carve.js'

const LIGHT = `
uniform vec3 sun;uniform vec4 roseA,roseB;uniform float lit,dim,high;uniform vec2 mid;
attribute vec3 at,n;attribute vec4 more,horA,horB,paint;
const vec3 LIT=vec3(1.,.945,.87),WARM=vec3(1.,.72,.55),SHADE=vec3(.545,.52,.86),DEEP=vec3(.36,.335,.715),ROCKA=vec3(.70,.50,.56),ROCKB=vec3(.29,.245,.50),GOLD=vec3(1.,.83,.56);
vec3 lightOn(vec3 p,float r){
  vec3 big=vec3(more.x,sqrt(max(.02,1.-dot(more.xy,more.xy))),more.y);
  float d=dot(n,sun),b=dot(big,sun),hor=dot(horA,roseA)+dot(horB,roseB);
  float open=smoothstep(-.12,.1,sun.y/length(sun.xz)-hor+(r-.5)*.08);
  float x=min(b,.4+.1*b)+(d-b)*1.5+more.z*.16+(r-.5)*.16;
  float l=smoothstep(.02,.42,x)*open;
  // Pointing at a mountain sends the light over it, from the side that the sun is on.
  float way=.5+dot(p.xz-mid,normalize(sun.xz))/1.3,w=smoothstep(0.,1.,lit*1.7-(1.-way)*.7);
  l=min(1.,l+w*(.16+.2*smoothstep(-.35,.3,x)));
  vec3 c=mix(mix(DEEP,SHADE,smoothstep(-.5,.36,x-.2*(1.-open))),LIT,l);
  c=mix(c,WARM,.75*l*(1.-l)*2.4*(.5+.5*r));
  float rock=smoothstep(.2,.3,1.-n.y+(r-.5)*.09)*(1.-paint.a*.6);
  c=mix(c,mix(ROCKB,mix(ROCKA,WARM,.3*l),smoothstep(-.15,.35,x)*(.35+.65*open)),rock*.92);
  vec3 own=paint.rgb*mix(vec3(.62,.58,.92),vec3(1.22,1.1,.98),l);
  if(paint.a>2.5)c=mix(mix(SHADE,WARM,.35),LIT,smoothstep(-.35,.6,d));
  else c=paint.a>1.5?paint.rgb:mix(c,own,min(1.,paint.a));
  c=mix(c,c*mix(vec3(1.2,1.03,.94),vec3(1.06,.99,.93),l)+GOLD*.03,w);
  c+=(r-.5)*.045;
  return mix(c,c*vec3(.62,.58,.78),dim);
}`
const EDGE = `varying vec4 c;void main(){gl_FragColor=c;}`
const FLAT = `varying vec4 c;${LIGHT}void main(){c=vec4(lightOn(at,.5),1.);gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`
const STROKE = `uniform float foc,drift;uniform vec2 res;varying vec4 c;varying vec2 u;attribute vec3 dir;attribute vec4 size;${LIGHT}
void main(){
  float r=size.z;vec3 p=at;if(paint.a>2.5)p.x+=.07*sin(drift*.12+paint.a*9.);vec4 v=viewMatrix*vec4(p,1.),k=projectionMatrix*v;
  vec3 eye=normalize(cameraPosition-p);
  // Where the two ends are on the screen gives the way that the stroke runs, and how long it looks from here.
  vec4 a=projectionMatrix*viewMatrix*vec4(p-dir,1.),b=projectionMatrix*viewMatrix*vec4(p+dir,1.);
  vec2 d=(b.xy/max(b.w,.05)-a.xy/max(a.w,.05))*res*.25;float l=length(d),px=foc/max(k.w,.05);
  bool thin=size.w<0.;
  float broad=max(size.y*px*(thin||dir.x==0.?1.:mix(.45,1.,abs(dot(n,eye)))),thin?1.1:1.6)*.5;
  // A stroke on the far side of a ridge would stick out over the top of it. A tree gets narrower towards its tip.
  if(dir.x!=0.&&paint.a<1.5&&!thin)broad*=smoothstep(-.06,.1,dot(n,eye));
  if(dir.x==0.&&size.w==1.)broad*=1.2-position.x;
  vec2 e=l>.01?d/l:vec2(1.,0.);l=max(l,thin?0.:broad);
  c=vec4(lightOn(p,r),abs(size.w));u=vec2(position.x*.5+.5,position.y*.5+.5);if(thin)u=vec2(-1.);
  vec4 near=projectionMatrix*vec4(v.xyz+normalize(-v.xyz)*(.004+size.y*.5),1.);
  k.z=near.z/near.w*k.w;
  gl_Position=k;gl_Position.xy+=(e*position.x*l+vec2(-e.y,e.x)*position.y*broad)/res*2.*k.w;
}`
const BRUSHED = `uniform sampler2D brush;varying vec4 c;varying vec2 u;void main(){
  if(u.x<0.){gl_FragColor=c;return;}
  vec4 b=texture2D(brush,u);float h=b.r-texture2D(brush,u+vec2(0.,.05)).r;gl_FragColor=vec4(c.rgb+(b.r-.5)*.085+h*.14,b.a*c.a);}`
const GLOW = `varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(.09,.055,.24,.72*smoothstep(1.,.45,d));}`
const SKY = `uniform sampler2D brush;uniform vec2 res;varying vec2 q;
float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
vec3 tone(vec2 p){vec2 v=(p-vec2(.44,.60))*vec2(min(1.6,res.x/res.y)*.8,1.);float far=length(v);vec3 c=mix(vec3(.64,.41,.60),vec3(.38,.28,.61),smoothstep(0.,.36,far));c=mix(c,vec3(.215,.175,.50),smoothstep(.16,.60,far));return mix(c,vec3(.085,.07,.30),smoothstep(.45,1.0,far));}
void main(){vec3 c=tone(q);vec2 px=q*res;
  // Three coats of broad strokes, each one a little finer than the last.
  for(int k=0;k<3;k++){vec2 cell=vec2(330.,40.)/(1.+.45*float(k))*res.y/1000.;mat2 m=mat2(.96,.28,-.28,.96);vec2 g=m*px/cell+float(k)*7.3;g.x+=h1(vec2(floor(g.y),float(k)))*3.;
    vec2 i=floor(g),f=g-i;vec4 b=textureLod(brush,f,0.);vec2 at=(transpose(m)*((i+.5-float(k)*7.3)*cell))/res;float r=h1(i+float(k)*31.);
    vec3 s=tone(at)+(r-.5)*.028+(b.r-.5)*.022;c=mix(c,s,b.a*.7*smoothstep(0.,.35,f.x)*smoothstep(1.,.65,f.x));}
  gl_FragColor=vec4(c,1.);}`

let seed = 3
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function bristles() {
  const w = 128,
    h = 48,
    d = new Uint8Array(w * h * 4),
    lane = Array.from({ length: h }, () => [rnd(), rnd(), rnd()])
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = (y / h) * 2 - 1,
        [p, q, r] = lane[y],
        b = (p + lane[Math.min(h - 1, y + 1)][0]) / 2,
        i = (y * w + x) * 4,
        ends = clamp((u - 0.03 - q * 0.1) * 20, 0, 1) * clamp((0.78 + r * 0.2 - v * v * 0.12 - u) * 8, 0, 1)
      d[i] = 255 * clamp(0.5 + (b - 0.5) * 0.8 + (Math.abs(v) > 0.72 ? 0.16 : 0), 0, 1)
      d[i + 3] = 255 * ends * clamp((1 - Math.abs(v)) * 5, 0, 1) * (0.7 + 0.3 * b)
    }
  const t = new THREE.DataTexture(d, w, h)
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

// A surface is drawn from corner to corner, and a stroke is drawn as a small square that faces you.
function geometry({ count, index, ...data }) {
  const g = index ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry(),
    Kind = index ? THREE.BufferAttribute : THREE.InstancedBufferAttribute
  for (const [k, n] of Object.entries(LAYOUT)) g.setAttribute(k, new Kind(data[k], n))
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1))
  else {
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.instanceCount = count
  }
  return g
}
// Builds the whole model, with one thing to light up for each mountain.
export function relief({ maps, made }) {
  const scene = new THREE.Scene(),
    blocks = lay(maps),
    brush = { value: bristles() },
    shared = {
      brush,
      sun: { value: new THREE.Vector3() },
      roseA: { value: new THREE.Vector4() },
      roseB: { value: new THREE.Vector4() },
      foc: { value: 1 },
      drift: { value: 0 },
      res: { value: new THREE.Vector2(1, 1) },
    }
  const add = (g, vertexShader, fragmentShader, uniforms, order, more = {}) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...more }))
    m.frustumCulled = false
    m.renderOrder = order
    scene.add(m)
    return m
  }
  const wet = { transparent: true, depthWrite: false, side: THREE.DoubleSide },
    own = (x) => ({ ...shared, lit: { value: 0 }, dim: { value: 0 }, mid: { value: new THREE.Vector2(x, 0) } }),
    flat = new THREE.PlaneGeometry(2, 2)
  add(flat, `varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,.9999,1.);}`, SKY, shared, -3, {
    depthWrite: false,
    depthTest: false,
  })
  const floor = `varying vec2 q;uniform vec3 sun;void main(){q=position.xy;vec3 p=vec3(position.x*1.9-sun.x*.35,-.3,position.y*1.9-sun.z*.35);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
  // It must be drawn before the table is, so it does not count as something that can be seen through.
  add(flat, floor, GLOW, shared, -2, {
    blending: THREE.CustomBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
  })
  const both = { side: THREE.DoubleSide },
    wood = own(0)
  add(geometry(made.table.surface), FLAT, EDGE, wood, 0, both)
  add(geometry(made.table.strokes), STROKE, BRUSHED, wood, 1, wet)
  blocks.forEach((b, i) => {
    b.light = own(b.x)
    add(geometry(made.mountains[i].surface), FLAT, EDGE, b.light, 0, both)
    add(geometry(made.mountains[i].strokes), STROKE, BRUSHED, b.light, 2, wet)
  })
  const { sun, roseA, roseB } = shared
  return {
    scene,
    blocks,
    shared,
    // The lamp stands to the left of whoever is looking, so that the light moves over the slopes as the table turns.
    shine(yaw) {
      const a = yaw - 1.85,
        up = 0.4
      sun.value.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up))
      const f = ((((Math.atan2(sun.value.z, sun.value.x) / 2 / Math.PI) * ROSE) % ROSE) + ROSE) % ROSE,
        w = Array.from({ length: ROSE }, (_, k) => Math.max(0, 1 - Math.min(Math.abs(f - k), ROSE - Math.abs(f - k))))
      roseA.value.fromArray(w, 0)
      roseB.value.fromArray(w, 4)
    },
    free() {
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
      brush.value.dispose()
    },
  }
}
