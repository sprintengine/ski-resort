// The globe that you choose a mountain from. The places where you can ski shimmer on it. You turn it, come near to the Alps, and go down to a
// mountain, which model.js shows. earth.js works out where the paint goes. The earth is only painted afresh when the globe
// moves. While it stands still there is one picture of it, and only the shimmer is drawn over that, so it does not warm a laptop.
import * as THREE from 'three'
import { AREAS } from './areas.js'
import { compass, lonLat, PARTS, spot } from './earth.js'
import { drawn } from './glyphs.js'
import { beside, dots, hand, model } from './model.js'
import { pad } from './pads.js'
import { facts, lastTime, titles } from './picker.js'
import { bristles, BRUSHED, THICK } from './relief.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  ease = (rate, dt) => 1 - Math.exp(-rate * dt),
  soft = (t) => t * t * t * (t * (t * 6 - 15) + 10),
  turned = (d) => ((((d + 180) % 360) + 360) % 360) - 180, // the short way round
  rad = Math.PI / 180
const FOV = 26,
  ALPS = [9.3, 46.35],
  CLOSE = { lon: 9.2, lat: 46.75, z: 1 }, // what you look at when you have come near to the Alps
  EUROPE = [3, 44], // and at first
  NEAR = 0.56, // from here on each mountain has its own name, and before that the Alps have one together
  CLOSEST = 1.18,
  SPARKS = 44, // round each place
  SHIMMER = 1000 / 24, // milliseconds between two pictures while only the shimmer moves
  SMOOTH = 1000 / 75 // and the least while the globe turns
// The countries round the mountains of the Alps, and where their names stand.
const COUNTRIES = [
  ['Switzerland', 8.5, 46.0],
  ['Austria', 13.6, 47.25],
  ['France', 5.1, 46.35],
  ['Italy', 9.4, 45.2],
  ['Germany', 10.6, 48.25],
]
const HINTS = {
  mouse: 'Pick a shimmering place. Drag to turn the globe, because there is more on the other side.',
  touch: 'Tap a shimmering place. Turn the globe, because there is more on the other side.',
  pad: 'Pick a shimmering place with the left stick, and turn the globe with the right one.',
}
const SHOWN = AREAS.filter((a) => !a.hidden),
  // Mountains that are so close together that they share one name from far away. The others stand alone.
  alpine = (a) => a.data && Math.hypot(a.globe[0] - ALPS[0], a.globe[1] - ALPS[1]) < 6

/* ---------- the paint ---------- */
const VIEW = `uniform vec3 sun,eye;uniform float near;uniform vec2 res;uniform float foc;attribute vec4 at,dir,size;attribute vec3 n,paint;
// How much of the real Alps is there. What stands for them from far away gives way to it, and sinks into the ground.
float there(){return dir.w*near;}
float share(){return REAL==1?there():TALL==1?1.-near:1.-there();}
vec3 stand(float up){return at.xyz*(1.+up*(REAL==1?.25+.75*near:1.-there()));}
vec3 light(vec3 p,float r){
  float ball=dot(at.xyz,sun),x=ball*.62+(dot(n,sun)-ball)*.62+(r-.5)*.13,l=smoothstep(.02,.4,x);
  vec3 c=paint*mix(mix(vec3(.36,.32,.66),vec3(.68,.63,.98),smoothstep(-.45,.12,x)),vec3(1.16,1.07,.97),l);
  c=mix(c,c*vec3(1.25,.9,.78),l*(1.-l)*1.7);
  c+=(fract(r*11.)-.5)*.06;
  // The air at the edge of the globe.
  float rim=1.-dot(at.xyz,normalize(eye-at.xyz));
  c=mix(c,vec3(.62,.50,.86),.6*smoothstep(.55,1.,rim)*smoothstep(-.5,.5,ball));
  // Close to the Alps the rest of the globe lies in a haze.
  return REAL==1?c:mix(c,vec3(.47,.42,.76),.86*near);}`
const FLAT = `varying vec4 c;${VIEW}void main(){c=vec4(light(at.xyz,.5),REAL==1?smoothstep(.1,.75,there()):1.);
  gl_Position=share()<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(stand(at.w),1.);}`
const COLOUR = `varying vec4 c;void main(){gl_FragColor=c;}`
const STROKE = `varying vec4 c;varying vec2 u;varying float impasto;${VIEW}
void main(){
  float r=size.z,part=share();vec3 p=stand(at.w),look=normalize(eye-p);
  // Nothing is drawn on the far side of the globe.
  if(part<.02||dot(at.xyz,look)<-.12){gl_Position=vec4(2.,2.,2.,1.);return;}
  mat4 m=projectionMatrix*viewMatrix;vec4 v=viewMatrix*vec4(p,1.),k=m*vec4(p,1.),a=m*vec4(p-dir.xyz,1.),b=m*vec4(p+dir.xyz,1.);
  vec2 d=(b.xy/max(b.w,.001)-a.xy/max(a.w,.001))*res*.25;float l=length(d),px=foc/max(k.w,.001);
  float broad=max(size.y*px*mix(.45,1.,abs(dot(n,look))),1.1)*.5*sqrt(part);
  broad*=smoothstep(-.12,.06,dot(n,look));
  impasto=${THICK ? '1.35' : '.3'};
  vec2 e=l>.01?d/l:vec2(1.,0.);l=max(l,broad);
  c=vec4(light(p,r),size.w*smoothstep(0.,.5,part));u=position.xy*.5+.5;
  // It lies on the ground, and must not go under it.
  vec4 over=projectionMatrix*vec4(v.xyz+normalize(-v.xyz)*(size.x*.3+.0004),1.);k.z=over.z/over.w*k.w;
  gl_Position=k;gl_Position.xy+=(e*position.x*l+vec2(-e.y,e.x)*position.y*broad)/res*2.*k.w;
}`
// The night round the globe is painted in circles about it, with a few stars. A warm light lies round its edge.
const SKY = `uniform vec2 res;uniform vec3 globe;varying vec2 q;
float h1(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=(q-globe.xy)*vec2(res.x/res.y,1.);float far=length(p)/globe.z,turn=atan(p.y,p.x),a=abs(turn);
  float broad=vn(vec2(a*5.+far*2.,far*26.))*.6+vn(vec2(a*11.-far*3.,far*58.))*.4,fine=vn(vec2(a*30.,far*190.));
  float out_=max(0.,far-1.)+(broad-.5)*.1;
  vec3 c=mix(vec3(.225,.19,.52),vec3(.085,.075,.31),smoothstep(0.,.75,out_));
  c=mix(c,vec3(.33,.30,.66),smoothstep(.62,.8,broad)*.3);
  c=mix(c,vec3(.80,.50,.66),.62*exp(-max(0.,out_)*13.));c=mix(c,vec3(1.,.72,.55),.5*exp(-max(0.,out_)*42.)*smoothstep(-.8,.9,(p.y-p.x)/max(.001,length(p))));
  vec2 g=p*7.,cell=floor(g);float star=h1(cell+3.);vec2 s=g-cell-.25-.5*vec2(h1(cell+11.),h1(cell+29.));
  float dab=length(s*vec2(1.,1.+star));c=mix(c,vec3(1.,.88,.62),step(.72,star)*step(1.12,far)*(smoothstep(.055,.03,dab)+.28*smoothstep(.2,.05,dab)*(.4+broad)));
  c+=(fine-.5)*.05;gl_FragColor=vec4(c,1.);}`
// Gold that glitters over the places where you can ski: a soft light for each of them, and dabs that come and go.
const GOLD = `uniform float time,wide,lift,near,px;uniform vec3 eye;uniform vec2 res;uniform float lit[${SHOWN.length}];attribute vec4 at,seed;attribute float which;varying vec2 q;varying float a;varying float kind;
void main(){
  float on=lit[int(which)],glow=step(1.5,seed.w);kind=glow;
  vec3 up=at.xyz,east=normalize(vec3(up.z,0.,-up.x)),north=cross(up,east),p=up*(1.+mix(lift,at.w+.0008,near));
  float r=sqrt(seed.y)*wide*(1.+.35*on),t=seed.x*6.2832;
  if(glow<.5)p+=east*cos(t)*r*1.25+north*sin(t)*r+up*wide*.25*seed.z;
  vec4 k=projectionMatrix*viewMatrix*vec4(p,1.);
  float beat=glow>.5?.72+.28*sin(time*1.7+which*1.9):pow(max(0.,sin(time*(1.1+1.3*seed.z)+seed.w*40.)),3.);
  float big=glow>.5?wide/k.w*foc_*2.1*(1.+.25*on):px*(4.6+mix(8.,10.,near)*seed.z)*(.45+.55*beat)*(1.+.3*on);
  a=beat*smoothstep(.02,.22,dot(up,normalize(eye-p)))*(glow>.5?mix(.62,.95,near)+.3*on:1.);
  q=position.xy;gl_Position=k;gl_Position.xy+=position.xy*big/res*2.*k.w;}`.replace('uniform float time', 'uniform float foc_,time')
const GLITTER = `varying vec2 q;varying float a;varying float kind;void main(){
  float d=length(q);
  if(kind>.5){float g=smoothstep(1.,0.,d);gl_FragColor=vec4(mix(vec3(1.,.47,.06),vec3(1.,.82,.36),g),g*g*g*a);return;}
  // Four points, as a glint has.
  vec2 s=abs(q);float star=max(smoothstep(.13,.02,s.x)*smoothstep(1.,.1,s.y),smoothstep(.13,.02,s.y)*smoothstep(1.,.1,s.x)),core=smoothstep(.36,.12,d),halo=smoothstep(.9,.1,d)*.4;
  gl_FragColor=vec4(mix(vec3(1.,.66,.16),vec3(1.,.97,.82),max(core,star)),max(max(core,star),halo)*a);}`

const QUAD = () => new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
function geometry({ count, index, ...data }) {
  const g = index ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry(),
    Kind = index ? THREE.BufferAttribute : THREE.InstancedBufferAttribute
  for (const [k, n] of Object.entries(PARTS)) g.setAttribute(k, new Kind(data[k], n))
  if (index) return g.setIndex(new THREE.BufferAttribute(index, 1))
  g.setAttribute('position', QUAD())
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = count
  return g
}
function paint({ parts, places }) {
  const scene = new THREE.Scene(),
    gold = new THREE.Scene(),
    brush = { value: bristles() },
    base = { value: new THREE.DataTexture(parts.base.data, parts.base.cols, parts.base.rows) },
    shared = {
      ...{ brush, base },
      sun: { value: new THREE.Vector3() },
      eye: { value: new THREE.Vector3() },
      near: { value: 0 },
      foc: { value: 1 },
      res: { value: new THREE.Vector2(1, 1) },
      globe: { value: new THREE.Vector3(0.5, 0.5, 0.4) }, // its middle and its radius on the screen
    },
    shimmer = {
      ...{ eye: shared.eye, res: shared.res, near: shared.near, foc_: shared.foc },
      time: { value: 2 },
      wide: { value: 0.02 },
      lift: { value: 0.014 },
      px: { value: 1 },
      lit: { value: SHOWN.map(() => 0) },
    }
  base.value.wrapS = THREE.RepeatWrapping
  base.value.magFilter = base.value.minFilter = THREE.LinearFilter
  base.value.needsUpdate = true
  const add = (to, g, vertexShader, fragmentShader, uniforms, order, more = {}) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...more }))
    m.frustumCulled = false
    m.renderOrder = order
    to.add(m)
    return m
  }
  const flat = new THREE.PlaneGeometry(2, 2),
    still = { depthTest: false, depthWrite: false },
    wet = { transparent: true, depthWrite: false, side: THREE.DoubleSide },
    both = { side: THREE.DoubleSide },
    far = { defines: { REAL: 0, TALL: 0 } },
    tall = { defines: { REAL: 0, TALL: 1 } },
    real = { defines: { REAL: 1, TALL: 0 } }
  add(scene, flat, 'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,.9999,1.);}', SKY, shared, 0, still)
  // Under the paint there is a plain ball, which hides whatever is behind it.
  add(
    scene,
    new THREE.SphereGeometry(0.9992, 160, 90),
    'varying float l;varying vec2 q;uniform vec3 sun;void main(){l=dot(normalize(position),sun);q=vec2(uv.x+.25,uv.y);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    'varying float l;varying vec2 q;uniform sampler2D base;uniform float near;void main(){gl_FragColor=vec4(mix(texture2D(base,q).rgb*mix(vec3(.32,.28,.62),vec3(1.05,1.,1.),smoothstep(-.2,.5,l)),vec3(.47,.42,.76),.86*near),1.);}',
    shared,
    1,
  )
  add(scene, geometry(parts.strokes), STROKE, BRUSHED, shared, 2, { ...wet, ...far })
  add(scene, geometry(parts.stones), FLAT, COLOUR, shared, 3, { ...both, ...tall })
  add(scene, geometry(parts.peaks), STROKE, BRUSHED, shared, 4, { ...wet, ...tall })
  const alps = [
    add(scene, geometry(parts.land), FLAT, COLOUR, shared, 5, { ...both, ...real, transparent: true }),
    add(scene, geometry({ ...parts.brush, count: Math.round(parts.brush.count * (THICK ? 1 : 0.72)) }), STROKE, BRUSHED, shared, 6, { ...wet, ...real }),
    add(scene, geometry(parts.clouds), STROKE, BRUSHED, shared, 7, { ...wet, ...real }),
  ]
  const g = new THREE.InstancedBufferGeometry(),
    at = [],
    seed = [],
    which = []
  SHOWN.forEach((a, i) => {
    const { up } = places.find((p) => p.id === a.id)
    for (let k = 0; k <= SPARKS; k++) {
      at.push(...spot(...a.globe), up)
      seed.push(...(k ? [Math.random(), Math.random(), Math.random(), Math.random()] : [0, 0, 0, 2]))
      which.push(i)
    }
  })
  g.setAttribute('position', QUAD())
  g.setIndex([0, 1, 2, 0, 2, 3])
  for (const [k, l, n] of [
    ['at', at, 4],
    ['seed', seed, 4],
    ['which', which, 1],
  ])
    g.setAttribute(k, new THREE.InstancedBufferAttribute(Float32Array.from(l), n))
  g.instanceCount = which.length
  const picture = { value: null }
  add(gold, flat, 'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', 'uniform sampler2D picture;varying vec2 q;void main(){gl_FragColor=vec4(texture2D(picture,q).rgb,1.);}', { picture }, 0, still)
  add(gold, g, GOLD, GLITTER, shimmer, 1, { ...wet, depthTest: false })
  return {
    ...{ scene, gold, shared, shimmer, picture, alps },
    free() {
      for (const s of [scene, gold])
        s.traverse((o) => {
          o.geometry?.dispose()
          o.material?.dispose()
        })
      for (const t of [brush, base]) t.value.dispose()
    },
  }
}

/* ---------- turning it ---------- */
const load = () => {
  const painter = new Worker(new URL('./earth.js', import.meta.url), { type: 'module' })
  return new Promise((done, failed) => {
    painter.onmessage = ({ data }) => (data.failed ? failed(new Error(data.failed)) : done(data))
    painter.onerror = (e) => failed(new Error(e.message || 'The globe did not load'))
    painter.postMessage({})
  }).finally(() => painter.terminate())
}
const make = (tag, className, ...inside) => {
  const o = Object.assign(document.createElement(tag), { className })
  o.append(...inside)
  return o
}

// `stage` holds the canvas. `picked` is a promise of where somebody wants to ski, see model.js.
export async function globe(stage) {
  const [shape, about] = await Promise.all([load(), facts()]),
    made = paint(shape),
    { shared, shimmer } = made,
    canvas = stage.querySelector('canvas'),
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }),
    still = new THREE.WebGLRenderTarget(1, 1, { samples: 4 }), // the picture of the earth that the shimmer is drawn over
    cam = new THREE.PerspectiveCamera(FOV, 1, 0.01, 12),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    el = make('div', 'earth'),
    view = { lon: EUROPE[0], lat: EUROPE[1], z: 0 }, // z goes from the whole globe, at 0, to the Alps, at 1
    spin = { lon: 0, lat: 0 },
    push = { x: 0, y: 0, in: 0 },
    keys = new Set(),
    finger = hand(),
    tips = new Map(),
    range = { far: 5, near: 0.2, first: 0.2 }, // how far the camera stands from what it looks at
    lately = lastTime()
  made.picture.value = still.texture
  gl.autoClear = false
  let open = false,
    going = 0,
    last = 0,
    stale = true, // whether the earth has to be painted again
    trip = null, // the way to somewhere
    lit = null,
    aimed = null,
    dragged = false,
    pinch = null,
    mountain = null, // the one that was looked at last: { id, el, ready }
    down = null, // the one that you are on the way to, or at
    was = false, // whether the names of the mountains can be seen
    picked
  const pick = new Promise((done) => (picked = done))

  /* ---------- what can be chosen ---------- */
  const stops = []
  function stop(o) {
    const b = make('button', `stop ${o.kind}`, ...o.inside),
      s = { ...o, o: b, p: spot(...o.globe), x: 0, y: 0, seen: false, side: 0 }
    b.type = 'button'
    b.onfocus = () => {
      if (!b.matches(':focus-visible') && !pad.on) return
      light(s)
      if (!s.seen && !trip) fly({ lon: s.globe[0], lat: clamp(s.globe[1], -50, 50), z: view.z })
    }
    b.onblur = () => lit === s && !down && light(null)
    b.onclick = (e) => (e.detail === 0 || !dragged) && choose(s)
    stops.push(s)
    return s
  }
  const together = SHOWN.filter(alpine),
    lands = [...new Set(together.map((a) => a.where.split(', ').at(-1)))],
    alps = stop({
      ...{ kind: 'region', globe: ALPS, ids: together.map((a) => a.id) },
      inside: [make('b', '', 'The Alps'), make('em', '', `${together.length} places in ${lands.slice(0, -1).join(', ')} and ${lands.at(-1)}`)],
    })
  for (const a of SHOWN) stop({ kind: alpine(a) ? 'place' : 'place alone', globe: a.globe, ids: [a.id], id: a.id, near: alpine(a), up: shape.places.find((p) => p.id === a.id).up, inside: titles(a, about[a.id]) })
  const names = COUNTRIES.map(([name, ...at]) => ({ o: make('i', 'country', name), p: spot(...at) })),
    away = make('button', 'back', drawn('back'), 'Whole globe'),
    hint = make('p', 'hint')
  away.type = 'button'
  away.onclick = () => back()
  for (const c of names) c.o.ariaHidden = 'true'
  el.append(...names.map((c) => c.o), ...stops.map((s) => s.o), hint, away)
  stage.append(el)

  function light(s) {
    if (lit === s) return
    lit = s
    for (const k of stops) k.o.classList.toggle('lit', k === s)
    el.classList.toggle('over', !!s)
    wake()
  }
  function say(text) {
    hint.textContent = text || ''
    hint.classList.toggle('on', !!text)
  }
  // Only what can be seen from here can be come to. Whistler is on the other side at first, and the globe turns to it when it gets the focus.
  function reachable() {
    was = view.z > NEAR
    for (const s of stops) s.o.disabled = s === alps ? was : !!s.near !== was
    away.hidden = !was
    el.classList.toggle('near', was)
  }
  // Goes to the Alps, or down to a mountain.
  function choose(s) {
    if (down || !open) return
    say()
    if (s === alps) {
      const by = document.activeElement === s.o || pad.on
      fly(CLOSE, 1.7, () => by && first(together).o.focus({ preventScroll: true, focusVisible: true }))
    } else visit(s.id)
  }
  const first = (all) => stops.find((s) => s.id === (all.some((a) => a.id === lately?.id) ? lately.id : all[0].id))
  function fly(to, long = 1.4, then) {
    spin.lon = spin.lat = 0
    trip = { t: calm.matches ? 1 : 0, long, then, from: { ...view }, to: { ...to, lon: view.lon + turned(to.lon - view.lon) } }
    wake()
  }

  /* ---------- a mountain ---------- */
  // Begins to work a mountain out, so that it is there by the time that you are. Only one is kept.
  function fetchOf(id) {
    if (mountain?.id === id) return mountain
    const old = mountain,
      o = make('div', 'model peak')
    o.hidden = true
    o.tabIndex = -1
    stage.append(o)
    const ready = model(o, null, { id, gl, back: rise, picked: (where) => picked(where) })
    // The old one goes afterwards, because the shaders that both of them have are kept that way.
    Promise.allSettled([ready, old?.ready]).then(([, before]) => {
      before.value?.free()
      old?.o.remove()
    })
    ready.catch(() => mountain?.o === o && (mountain = null))
    return (mountain = { id, o, ready })
  }
  function visit(id) {
    if (down || !open) return
    const s = stops.find((s) => s.id === id)
    if (s.near && view.z < NEAR) view.z = Math.max(view.z, 0.3)
    light(s)
    say()
    el.inert = true
    down = { id, from: { lon: view.lon, lat: view.lat, z: s.near ? 1 : range.first } }
    const { ready } = fetchOf(id)
    let there = false,
      model = null
    const land = () => there && model && show(model)
    ready.then(
      (m) => {
        model = m
        land()
      },
      (e) => {
        console.error(e)
        down = null
        el.inert = false
        say('This mountain did not load. Try again in a while.')
        fly(s.near ? CLOSE : { ...view, z: range.first })
      },
    )
    fly({ lon: s.globe[0], lat: s.globe[1], z: s.near ? 1.42 : 0.86 }, 1.5, () => {
      there = true
      land()
    })
  }
  // The picture that is on the screen now stays there for a moment, comes nearer, and gives way to the next one.
  function melt(scale) {
    if (calm.matches) return
    const c = make('canvas', 'melt')
    c.width = canvas.width
    c.height = canvas.height
    c.getContext('2d').drawImage(canvas, 0, 0)
    canvas.after(c)
    c.animate({ opacity: [1, 0], scale: [1, scale] }, { duration: 750, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' }).finished.finally(() => c.remove())
  }
  function show(m) {
    draw() // a canvas only keeps its picture until the end of the frame
    melt(1.5)
    open = false
    el.hidden = true
    mountain.o.hidden = false
    m.show()
    mountain.o.focus({ preventScroll: true })
  }
  // Back up from a mountain to where you came from.
  function rise() {
    if (!down) return
    const { id, from } = down
    mountain.ready.then((m) => {
      m.draw()
      melt(0.75)
      m.hide()
      mountain.o.hidden = true
      el.hidden = false
      open = true
      down = null
      el.inert = false
      stale = true
      const s = stops.find((s) => s.id === id)
      light(null)
      fly(from, 1.3, () => pad.on && s.o.focus({ preventScroll: true, focusVisible: true }))
      draw()
      if (!pad.on) stage.focus({ preventScroll: true })
    })
  }
  // One step back. The answer says whether there was one.
  function back() {
    if (down) {
      if (open) return false
      rise()
      return true
    }
    if (view.z <= NEAR) return false
    fly({ lon: EUROPE[0], lat: EUROPE[1], z: range.first }, 1.4, () => pad.on && alps.o.focus({ preventScroll: true, focusVisible: true }))
    return true
  }

  /* ---------- the camera ---------- */
  function size() {
    const w = stage.clientWidth || innerWidth,
      h = stage.clientHeight || innerHeight,
      foc = h / 2 / Math.tan((FOV * rad) / 2),
      small = Math.min(h, w)
    gl.setPixelRatio(dots(w, h))
    gl.setSize(w, h, false)
    gl.getDrawingBufferSize(shared.res.value)
    still.setSize(shared.res.value.x, shared.res.value.y)
    cam.aspect = w / h
    // The whole globe fits on the screen, and a little less of it is there at first. The Alps go from one side to the other.
    range.far = Math.hypot(1, foc / (small * 0.43))
    range.near = Math.max((0.09 * foc) / (w * 0.8), (0.043 * foc) / (h * 0.62))
    const { z } = view,
      wide = Math.min(h * 0.74, w * 0.6) // the radius that the globe has at first
    for (view.z = 0; view.z < NEAR; view.z += 0.005) {
      place()
      if (foc / Math.sqrt(cam.position.lengthSq() - 1) > wide) break
    }
    range.first = view.z
    view.z = z
    stale = true
  }
  const target = new THREE.Vector3(),
    out = new THREE.Vector3(),
    up = new THREE.Vector3(),
    side = new THREE.Vector3(),
    away_ = () => range.far * (range.near / range.far) ** view.z
  function place() {
    const { z, lon, lat } = view,
      over = spot(lon, lat),
      { north } = compass(lon, lat),
      d = away_(),
      // You look from the south, so that the mountains stand up in front of you, and from near by even more from the side.
      tip = mix(0.5, 0.95, ss(0.3, 1, z)),
      onto = mix(0.35, 1, ss(-0.05, 0.4, z))
    target.fromArray(over).multiplyScalar(onto)
    out.fromArray(over).multiplyScalar(Math.cos(tip))
    up.fromArray(north)
    out.addScaledVector(up, -Math.sin(tip))
    cam.position.copy(target).addScaledVector(out, d)
    cam.up.copy(up)
    cam.near = Math.max(0.002, d * 0.1)
    cam.lookAt(target)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    // The light comes from the left, over your shoulder, however the globe is turned.
    side.setFromMatrixColumn(cam.matrixWorld, 0)
    up.setFromMatrixColumn(cam.matrixWorld, 1)
    shared.sun.value.copy(out).multiplyScalar(0.7).addScaledVector(side, -0.66).addScaledVector(up, 0.4).normalize()
    shared.eye.value.copy(cam.position)
    shared.foc.value = shared.res.value.y / 2 / Math.tan((FOV * rad) / 2)
    shared.near.value = ss(0.42, 0.72, z)
    for (const m of made.alps) m.visible = shared.near.value > 0
    const mid = target.set(0, 0, 0).project(cam)
    shared.globe.value.set(mid.x * 0.5 + 0.5, mid.y * 0.5 + 0.5, 0.5 / Math.tan((FOV * rad) / 2) / Math.sqrt(Math.max(0.0001, cam.position.lengthSq() - 1)))
    const each = Math.max(0.0001, cam.position.length() - 1) / (shared.foc.value / gl.getPixelRatio()) // the size of a pixel on the ground
    shimmer.px.value = gl.getPixelRatio()
    shimmer.wide.value = Math.max(0.0021, each * mix(17, 30, shared.near.value))
    shimmer.lift.value = 0.028
    return each
  }
  let grain = 0.001
  function draw() {
    if (stale) {
      grain = place()
      gl.setRenderTarget(still)
      gl.clear()
      gl.render(made.scene, cam)
      gl.setRenderTarget(null)
      stale = false
      name()
    }
    gl.clear()
    gl.render(made.gold, cam)
  }

  /* ---------- the names ---------- */
  const point = new THREE.Vector3()
  function put(s, high) {
    point.fromArray(s.p).multiplyScalar(1 + high)
    const facing = point.dot(target.copy(cam.position).sub(point).normalize())
    point.project(cam)
    return [(point.x * 0.5 + 0.5) * el.clientWidth, (0.5 - point.y * 0.5) * el.clientHeight, facing]
  }
  function name() {
    if (down) return // they have gone, and come back when you do
    if (view.z > NEAR !== was) reachable()
    const w = el.clientWidth,
      h = el.clientHeight,
      taken = [],
      screen = [8, 8, w - 8, h - 8],
      ring = 13
    if (was) {
      taken.push([0, 0, 190, 76])
      for (const { o, ...c } of names) {
        const [x, y] = put(c, 0.006),
          [a, b] = [o.offsetWidth / 2, o.offsetHeight / 2],
          near = clamp(x, Math.min(a + 10, x + 90), Math.max(w - a - 10, x - 90)) // one that has nearly left the screen comes back
        o.style.transform = `translate(${near - a}px,${y - b}px)`
        taken.push([near - a, y - b, near + a, y + b])
      }
    }
    const mine = []
    for (const s of stops) {
      const [x, y, facing] = put(s, was ? s.up || 0 : 0.028)
      s.seen = !s.o.disabled && facing > 0.1 && x > 0 && x < w && y > 0 && y < h
      // What is on the other side waits at the edge of the screen that is nearer to it, so that a game pad finds it there.
      ;[s.x, s.y] = s.seen ? [x, y] : [turned(s.globe[0] - view.lon) < 0 ? 0 : w, h * 0.4]
      s.o.classList.toggle('far', !s.seen)
      if (s.seen) mine.push(s)
    }
    for (const s of mine) taken.push([s.x - ring, s.y - ring, s.x + ring, s.y + ring])
    for (const s of stops) {
      if (s.seen) {
        // It keeps away from the gold, and from far away also from the mountains that stand there.
        const gap = s.near ? 4 : h * (s === alps ? 0.062 : 0.035),
          at = beside({ x: s.x, y: s.y, w: s.o.offsetWidth + 2 * gap, h: s.o.offsetHeight + 2 * gap }, taken, screen, s.side)
        s.side = at.side
        taken.push(at.box)
        s.o.style.transform = `translate(${s.x + at.at[0] + gap}px,${s.y + at.at[1] + gap}px)`
      } else s.o.style.transform = `translate(${s.x}px,${s.y}px)`
    }
  }
  const box = () => el.getBoundingClientRect()
  // Where on the globe a spot of the screen is, or nothing beside it.
  const ray = new THREE.Raycaster(),
    ball = new THREE.Sphere(new THREE.Vector3(), 1)
  function ground(x, y) {
    const b = box()
    ray.setFromCamera(new THREE.Vector2(((x - b.x) / b.width) * 2 - 1, 1 - ((y - b.y) / b.height) * 2), cam)
    return ray.ray.intersectSphere(ball, point) && point.toArray()
  }
  // The place that is pointed at. From far away that can be anywhere in the Alps.
  function under(x, y, slack) {
    const b = box(),
      off = (s) => Math.hypot(s.x + b.x - x, s.y + b.y - y),
      near = stops.filter((s) => s.seen && off(s) < slack).sort((p, q) => off(p) - off(q))[0]
    if (near || was) return near || null
    const p = ground(x, y)
    return p && alps.seen && p.reduce((sum, v, i) => sum + v * alps.p[i], 0) > Math.cos(0.13) ? alps : null
  }

  /* ---------- the clock ---------- */
  // How near the camera may come. Only the Alps have been painted finely enough for a close look.
  const most = () => {
    const p = spot(view.lon, view.lat)
    return mix(CLOSEST, 0.52, ss(0.09, 0.2, Math.acos(clamp(p.reduce((sum, v, i) => sum + v * alps.p[i], 0), -1, 1))))
  }
  function frame(now) {
    going = 0
    if (!open) return
    const moves = trip || finger.down || pinch || push.x || push.y || push.in || keys.size || spin.lon || spin.lat || stale
    // The shimmer is slow, so it does not need every picture that the screen could show.
    if (now - last < (moves ? SMOOTH : SHIMMER) - 2) return wake()
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    let busy = false
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.long)
      const t = soft(trip.t)
      for (const k in view) view[k] = mix(trip.from[k], trip.to[k], t)
      stale = true
      if (trip.t === 1) {
        const { then } = trip
        trip = null
        draw() // the names have to be there before one of them can have the focus
        then?.()
        if (!open) return
      }
    } else if (!down) {
      const x = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0) - push.x,
        y = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0) + push.y,
        nearer = (keys.has('+') ? 1 : 0) - (keys.has('-') ? 1 : 0) + push.in,
        fast = Math.min(70, (grain / rad) * 620)
      if (!finger.down) {
        spin.lon += ((x * fast) / Math.max(0.4, Math.cos(view.lat * rad)) - spin.lon) * ease(x ? 9 : 3.2, dt)
        spin.lat += (y * fast * 0.7 - spin.lat) * ease(y ? 9 : 3.2, dt)
        const least = (grain / rad) * 4 // slower than a few pixels a second nobody sees it move
        if (!x && Math.abs(spin.lon) < least) spin.lon = 0
        if (!y && Math.abs(spin.lat) < least) spin.lat = 0
        turn(spin.lon * dt, spin.lat * dt)
      }
      if (nearer) zoom(nearer * dt * 0.7)
      if (view.z > most() + 0.002) {
        view.z = mix(view.z, most(), ease(5, dt))
        stale = true
      }
    }
    SHOWN.forEach((a, i) => {
      const { value } = shimmer.lit,
        to = lit?.ids.includes(a.id) ? 1 : 0
      value[i] = calm.matches ? to : value[i] + (to - value[i]) * ease(6, dt)
      if (Math.abs(value[i] - to) < 0.01) value[i] = to
      else busy = true
    })
    if (!calm.matches) shimmer.time.value += dt
    else shimmer.time.value = 2.2
    draw()
    // Whoever has asked for less motion has gold that lies still, and then nothing has to be drawn at all.
    if (!calm.matches || busy || trip || moves) wake()
  }
  function wake() {
    if (going || !open) return
    if (performance.now() - last > 200) last = performance.now() - 40 // after a rest the first step is a short one
    going = requestAnimationFrame(frame)
  }
  function turn(lon, lat) {
    if (!lon && !lat) return
    view.lon = turned(view.lon + lon)
    view.lat = clamp(view.lat + lat, -62, 78)
    stale = true
  }
  function zoom(by) {
    const z = clamp(view.z + by, 0, Math.max(view.z, most()))
    if (z === view.z) return
    view.z = z
    stale = true
    say()
    wake()
  }

  /* ---------- hands ---------- */
  const end = new AbortController(),
    on = (to, what, f, more) => to.addEventListener(what, f, { signal: end.signal, ...more }),
    spread = () => {
      const [a, b] = tips.values()
      return Math.hypot(a.x - b.x, a.y - b.y) || 1
    },
    stopOf = (e) => stops.find((s) => s.o === e.target.closest?.('.stop'))
  on(el, 'pointerdown', (e) => {
    if (e.target.closest('.back') || down) return
    if (e.pointerType !== 'mouse') {
      tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (tips.size === 2) {
        pinch = spread()
        aimed = null
        trip = null
        el.setPointerCapture(e.pointerId)
        return
      }
    }
    if (e.button || !finger.start(e)) return
    el.setPointerCapture(e.pointerId)
    dragged = false
    spin.lon = spin.lat = 0
    aimed = stopOf(e) || under(e.clientX, e.clientY, e.pointerType === 'mouse' ? 26 : 40)
    if (e.pointerType !== 'mouse') light(aimed)
    wake()
  })
  let trail = []
  on(el, 'pointermove', (e) => {
    if (down) return
    if (tips.has(e.pointerId)) tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch) {
      const now = spread()
      zoom(Math.log(now / pinch) / Math.log(range.far / range.near))
      pinch = now
      return
    }
    const by = finger.move(e)
    if (by) {
      if (e.pointerType !== 'mouse') light(null)
      trip = null
      say()
      const k = grain / rad,
        lon = (-by.dx * k) / Math.max(0.4, Math.cos(view.lat * rad)),
        lat = by.dy * k
      turn(lon, lat)
      trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { lon, lat, t: e.timeStamp }]
      wake()
    } else if (!finger.down && e.pointerType === 'mouse') {
      const s = stopOf(e) || under(e.clientX, e.clientY, 26)
      light(s)
      if (s?.id) fetchSoon(s.id)
    }
  })
  // Resting on a mountain for a moment is enough to begin with it.
  let soon = 0,
    waits = null
  function fetchSoon(id) {
    if (waits === id || mountain?.id === id) return
    waits = id
    clearTimeout(soon)
    soon = setTimeout(() => {
      waits = null
      if (lit?.id === id && open && !down) fetchOf(id)
    }, 180)
  }
  for (const what of ['pointerup', 'pointercancel'])
    on(el, what, (e) => {
      const was = finger.end(e)
      if (tips.delete(e.pointerId) && pinch) {
        if (tips.size < 2) pinch = null
        for (const id of tips.keys()) finger.end({ pointerId: id })
        return
      }
      if (!was || down) return
      dragged = !was.press
      if (was.press) return void (aimed && choose(aimed))
      const first = trail[0],
        long = first && (e.timeStamp - first.t) / 1000,
        most = e.pointerType === 'mouse' ? 60 : 160 // a mouse has a wide screen to cross, and would throw the globe about
      if (was.speed && long > 0.01 && !calm.matches) for (const k of ['lon', 'lat']) spin[k] = clamp(trail.reduce((sum, p) => sum + p[k], 0) / long, -most, most)
      trail = []
      wake()
    })
  on(el, 'pointerleave', (e) => e.pointerType === 'mouse' && !down && !finger.down && light(null))
  on(
    el,
    'wheel',
    (e) => {
      e.preventDefault()
      if (down) return
      trip = null
      // The spot under the mouse stays under it.
      const from = ground(e.clientX, e.clientY)
      zoom(clamp(-e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? 0.006 : 0.0011))
      place()
      const to = from && ground(e.clientX, e.clientY)
      if (!to) return
      const [a, b] = [lonLat(from), lonLat(to)]
      turn(clamp(turned(a[0] - b[0]), -8, 8), clamp(a[1] - b[1], -8, 8))
    },
    { passive: false },
  )
  const NEARER = { '+': '+', '=': '+', '-': '-', _: '-' }
  on(window, 'keydown', (e) => {
    if (!open || down || stage.inert || e.metaKey || e.ctrlKey || e.altKey) return
    const key = NEARER[e.key] || (/^Arrow/.test(e.key) && e.key)
    if (key) {
      e.preventDefault()
      trip = null
      keys.add(key)
      say()
      return wake()
    }
    if (e.repeat) return
    if (e.key === 'Escape' && back()) e.preventDefault()
    // Enter goes on from wherever you are, without looking for a button first.
    if (e.key === 'Enter' && document.activeElement === stage) {
      e.preventDefault()
      const s = lit || stops.find((s) => s.id === lately?.id) || alps
      choose(s)
    }
  })
  on(window, 'keyup', (e) => keys.delete(NEARER[e.key] || e.key))
  on(window, 'blur', () => keys.clear())
  on(window, 'resize', () => {
    if (stage.inert) return // the picture is stretched for the moment that is left
    const near = Math.abs(view.z - range.first) < 0.02 && !trip
    size()
    if (near) view.z = range.first
    wake()
  })
  // Some browsers throw a still picture away while the page is out of sight.
  on(document, 'visibilitychange', () => {
    if (document.hidden) return
    stale = true
    wake()
  })

  size()
  view.z = range.first
  reachable()
  place()
  await Promise.all([gl.compileAsync(made.scene, cam), gl.compileAsync(made.gold, cam)])
  return {
    picked: pick,
    show() {
      open = true
      size()
      say(HINTS[pad.on ? 'pad' : matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'])
      // It comes round from the west, so that everybody sees that it turns.
      if (!calm.matches) Object.assign(view, { lon: EUROPE[0] - 75, lat: 30, z: 0 })
      fly({ lon: EUROPE[0], lat: EUROPE[1], z: range.first }, 2.6)
      draw()
    },
    spin(x, y, nearer = 0) {
      if (down && !open) return mountain.ready.then((m) => m.spin(x, y))
      if (!x && !y && !nearer && !push.x && !push.y && !push.in) return
      Object.assign(push, { x, y, in: nearer })
      if (x || y || nearer) trip = null
      wake()
    },
    back,
    choose: () => choose(alps),
    visit,
    // Lets go of everything. The canvas must be out of sight by then.
    free() {
      open = false
      end.abort()
      cancelAnimationFrame(going)
      clearTimeout(soon)
      mountain?.ready.then((m) => m.free())
      made.free()
      still.dispose()
      gl.dispose()
      gl.forceContextLoss()
    },
    // For the tests and for the browser's console.
    ...{ view, gl, stops },
    get mountain() {
      return mountain
    },
    get steady() {
      return !trip && !stale
    },
    // Ends the way that the globe is on, without the pictures in between.
    finish() {
      if (trip) trip.t = 1
      frame(last + 1000)
    },
  }
}
