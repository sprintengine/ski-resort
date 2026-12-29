// Snow that flies like splashing paint. It is only on the test slope for now, where the panel of testbed.js chooses its colours, see README.md.
// The skis let go of many small blobs in rows, one row for each jet. Every blob is a soft spot of thickness, and wherever the thicknesses add
// up to enough there is paint. So blobs that are close together run into one ribbon, which breaks into drops as they fly apart. Two pictures
// are made of them, one of what is in the air and one of what lies on the snow, and each is then laid over the scene at its own depth.
import * as THREE from 'three'
import { PALETTE } from './loadout.js'
import { mat, wet } from './paint.js'

const JETS = 46,
  RATE = 240, // how often in a second each jet lets go of a blob
  AIR = 7000,
  SPLATS = 5000,
  LASTS = 6, // seconds until a splat has sunk into the snow
  DRAG = 0.55,
  G = 9.2,
  FALL = G / DRAG,
  { abs, cos, exp, floor, max, min, random, sin } = Math,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, t) => a + (b - a) * t
const CREAM = 'fff8ea'
// Seven paints for each. One that is named more than once is thrown more often. The jacket has the colours that you wear.
export const PAINTS = {
  mountain: () => [CREAM, '5468e6', 'fffaf0', '8a6ff0', CREAM, 'f59ac0', '6fb4f5'],
  snow: () => ['fffaf0', 'fff6e8', 'eef0ff', 'cfd8ff', 'fffaf0', 'a9b6fb', 'fffaf0'],
  jacket: ([coat, , helmet, , bag]) => [PALETTE[coat][0], CREAM, PALETTE[bag][0], PALETTE[coat][0], CREAM, PALETTE[helmet][0], PALETTE[coat][0]],
  box: () => ['ff5520', 'f7bd22', '1fa89f', 'e2458f', '3f74ea', '8a50d8', CREAM],
}
export const LOOKS = ['powder', ...Object.keys(PAINTS)] // the first is the snow as it is everywhere else
const rgb = (hex) => new THREE.Vector3(...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))

const wave = (t, s) => sin(t * 2.3 + s * 0.31) * 0.4 + sin(t * 5.3 + s * 0.83) * 0.3 + sin(t * 12.1 + s * 2.3) * 0.3,
  // Neighbouring jets have the same paint, or it would all mix to grey.
  band = (t, j) => (((floor(20 + j / 5.2 + t * 1.7 + 0.8 * wave(t, j)) % 7) + 7) % 7)

// The colour is weighed far more sharply than the thickness, so that two paints meet at an edge and do not blend.
const BLOB = `varying vec2 q;varying vec3 tint;varying vec2 core;layout(location=0) out highp vec4 o;layout(location=1) out highp vec4 h;
  void main(){float r=dot(q,q);if(r>1.)discard;float w=(1.-r)*(1.-r)*core.x,w2=w*w,k=w2*w2*w*(.05+fract(tint.r*91.7+tint.b*53.3));o=vec4(tint*k,k);h=vec4(w,w*core.y,0.,1.);}`,
  IN_AIR = `attribute vec4 from,way,info;uniform float now,thick;uniform vec3 paints[7],seen;varying vec2 q;varying vec3 tint;varying vec2 core;
  void main(){gl_Position=vec4(2.,2.,2.,1.);float age=now-info.x;if(age<0.||age>=info.y)return;
   float e=exp(-${DRAG}*age),k=(1.-e)/${DRAG},g=${FALL.toFixed(4)};vec3 p=from.xyz+way.xyz*k+vec3(0.,g*(k-age),0.),v=vec3(way.x*e,(way.y+g)*e-g,way.z*e);
   vec4 c=viewMatrix*vec4(p,1.);float vz=-c.z;if(vz<1.5)return;
   // What would hide the skier is made small.
   vec3 l=seen-cameraPosition,to=p-cameraPosition;float far=length(l),t=dot(to,l)/far,hold=t>0.&&t<far+.2?smoothstep(.35,1.,length(to-l*t/far)*far/max(t,1.)):1.;
   float s=from.w*thick*2.1*mix(.45,1.,smoothstep(0.,.12,age))*(1.-.35*age/info.y)*hold*smoothstep(1.5,4.5,vz);
   vec2 d=(viewMatrix*vec4(v,0.)).xy;float n=length(d);d=n>.01?d/n:vec2(1.,0.);vec2 z=vec2(s*(1.+.045*n)+.012*n*step(.001,s),s);c.xy+=d*position.x*z.x+vec2(-d.y,d.x)*position.y*z.y;gl_Position=projectionMatrix*c;
   float lit=ground(p.xz,1.).z;q=position.xy;core=vec2(1.5,vz);tint=paints[int(info.z)]*(.93+.14*info.w)*mix(vec3(.62,.64,.88),vec3(1.),lit);}`,
  ON_SNOW = `attribute vec4 from,way,info,turned;uniform float now,thick;uniform vec3 paints[7];varying vec2 q;varying vec3 tint;varying vec2 core;
  void main(){gl_Position=vec4(2.,2.,2.,1.);float age=now-info.x;if(age<0.||age>${LASTS}.)return;vec3 at=from.xyz,n=normalize(way.xyz),u=normalize(vec3(turned.x,-(turned.x*n.x+turned.y*n.z)/n.y,turned.y)),w=cross(n,u);
   float vz=-(viewMatrix*vec4(at,1.)).z;if(vz<2.)return;float s=from.w*thick*3.6*(1.-exp(-age*22.))*smoothstep(2.,5.,vz);vec4 c=viewMatrix*vec4(at+u*position.x*s*turned.z+w*position.y*s,1.);gl_Position=projectionMatrix*c;
   float lit=ground(at.xz,1.).z;q=position.xy;core=vec2(1.35*(1.-smoothstep(${(LASTS * 0.4).toFixed(1)},${LASTS}.,age)),vz);tint=paints[int(info.z)]*(.93+.14*info.w)*mix(vec3(.62,.64,.88),vec3(1.),lit);}`,
  // The light comes from the thickness, as if it were a hill. `flatter` is for what lies on the snow.
  LAID = `varying vec2 u;uniform sampler2D colour,thickness;uniform vec2 dot_;uniform float flatter;uniform vec2 depth;out highp vec4 o;
  float H(vec2 p){float w=texture2D(thickness,p).r;return w/(w+.8);}
  void main(){vec2 t=texture2D(thickness,u).rg;float a=smoothstep(.30,.40,t.x);if(a<.01)discard;vec4 k=texture2D(colour,u);vec3 c=k.rgb/max(k.a,1e-6);
   vec3 n=normalize(vec3(-vec2(H(u+vec2(dot_.x,0.))-H(u-vec2(dot_.x,0.)),H(u+vec2(0.,dot_.y))-H(u-vec2(0.,dot_.y)))*mix(3.6,2.2,flatter),1.)),l=normalize(vec3(.45,.75,.6));
   float lit=dot(n,l);c=mix(c*mix(vec3(.60,.60,.90),vec3(.66,.67,.95),flatter),c,smoothstep(.34,.56,lit));c=mix(c,min(vec3(1.),c*1.12+.08),smoothstep(.72,.95,lit)*.8);
   c+=vec3(1.,.97,.9)*pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),60.)*mix(.5,.12,flatter)*step(n.z,.9995)*dot(c,vec3(.33));
   float z=t.y/t.x-mix(.05,.12+.01*t.y/t.x,flatter);gl_FragDepth=clamp(.5*(depth.y/max(z,.31)-depth.x)+.5,0.,1.);o=vec4(c,a*mix(1.,.94,flatter));}`

const quad = () => new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
// One lot of blobs, which are written over in turn, and the two pictures that are made of them.
function lot(many, names, vertex, uniforms) {
  const g = new THREE.InstancedBufferGeometry(),
    own = new THREE.Scene(),
    to = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, depthBuffer: false })
  g.setAttribute('position', quad())
  g.setIndex([0, 1, 2, 0, 2, 3])
  const parts = names.map((k) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4)
    a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute(k, a)
    return a
  })
  g.instanceCount = 0
  const o = new THREE.Mesh(
    g,
    mat(vertex, BLOB, {
      u: uniforms,
      p: { glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
    }),
  )
  o.frustumCulled = false
  own.add(o)
  let i = -1,
    last = -1e9
  return {
    ...{ own, to },
    put(now, ...rows) {
      i = (i + 1) % many
      rows.forEach((r, k) => {
        parts[k].setXYZW(i, ...r)
        parts[k].addUpdateRange(i * 4, 4)
        parts[k].needsUpdate = true
      })
      g.instanceCount = max(g.instanceCount, i + 1)
      last = now
    },
    since: (now) => now - last,
    wipe() {
      i = -1
      g.instanceCount = 0
      last = -1e9
    },
  }
}

// `asked` is what the panel says: which `look`, how `much` paint from 0 to 1, how `thick` it is, and whether `marks` stay on the snow.
export function splash(scene, { world, asked, colours }) {
  const now = { value: 0 },
    thick = { value: 1 },
    seen = { value: new THREE.Vector3() },
    paints = { value: Array.from({ length: 7 }, () => new THREE.Vector3()) },
    air = lot(AIR, ['from', 'way', 'info'], IN_AIR, { now, thick, paints, seen }),
    snow = lot(SPLATS, ['from', 'way', 'info', 'turned'], ON_SNOW, { now, thick, paints }),
    depth = { value: new THREE.Vector2() },
    dot = { value: new THREE.Vector2() },
    size = new THREE.Vector2(),
    before = new THREE.Color()
  const lay = ({ to }, flatter, order) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', quad())
    g.setIndex([0, 1, 2, 0, 2, 3])
    const o = new THREE.Mesh(
      g,
      mat('varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', LAID, {
        u: { colour: { value: to.textures[0] }, thickness: { value: to.textures[1] }, dot_: dot, flatter: { value: flatter }, depth },
        p: { ...wet, glslVersion: THREE.GLSL3 },
      }),
    )
    o.frustumCulled = false
    o.renderOrder = order
    scene.add(o)
    return o
  }
  const onSnow = lay(snow, 1, 38),
    inAir = lay(air, 0, 41)
  let due = 0,
    ahead = 0, // how far this frame's throwing has got beyond `now`
    shown = ''
  const at = (p, v, t) => {
    const e = (1 - exp(-DRAG * t)) / DRAG
    return [p[0] + v[0] * e, p[1] + (v[1] + FALL) * e - FALL * t, p[2] + v[2] * e]
  }
  // A blob leaves `p` with `v`, and where it comes down it may leave a splat.
  function drop(p, v, wide, paint, tone, born) {
    let t = 0.1,
      was = 0,
      q
    for (; t < 3; was = t, t += 0.1) {
      q = at(p, v, t)
      if (q[1] < world.height(q[0], q[2])) break
    }
    for (let k = 0; k < 3; k++) {
      const half = (was + t) / 2
      q = at(p, v, half)
      q[1] < world.height(q[0], q[2]) ? (t = half) : (was = half)
    }
    air.put(born, [...p, wide], [...v, 0], [born, t, paint, tone])
    if (!asked.marks || t >= 2.9 || wide < 0.02 || random() > 0.45) return
    const n = world.normal(q[0], q[2]),
      l = Math.hypot(v[0], v[2]) || 1,
      [x, z] = [v[0] / l, v[2] / l],
      up = [n.x ?? n[0], n.y ?? n[1], n.z ?? n[2], 0]
    for (let k = wide > 0.055 ? 3 : random() < 0.3 ? 1 : 0; k >= 0; k--) {
      const far = k ? wide * (2 + 4 * random()) : 0,
        a = random() * 6.28,
        [X, Z] = [q[0] + x * far * 1.3 + cos(a) * far * 0.8, q[2] + z * far * 1.3 + sin(a) * far * 0.8]
      snow.put(born + t, [X, world.height(X, Z) + 0.02, Z, wide * (k ? 0.35 + 0.4 * random() : 1.25)], up, [born + t, 0, paint, tone], [x, z, 1.2 + 0.9 * random(), 0])
    }
  }
  return {
    get on() {
      return asked.look !== LOOKS[0]
    },
    // The skis throw it. The names are those of trails() in main.js.
    skis(dt, { p, v, speed, deep, ice, fast, front, right, way, turn, less }) {
      const firm = (1 - deep) * (1 - 0.7 * ice)
      due += dt * RATE
      for (; due > 1; due--) {
        const t = now.value + ahead + dt * (1 - min(1, due / (dt * RATE))),
          back = -(now.value + ahead + dt - t) // the skier was a little further up then
        for (let j = 0; j < JETS; j++) {
          if (((j * 7) % JETS) / JETS > asked.much * less) continue
          const o = j / JETS,
            n = wave(t, j),
            pulse = wave(t * 2.3 + 40, j + 3),
            main = j % 7 !== 3 && (turn > 0.15 || j % 2),
            side = main ? way : -way,
            // Deep snow is thrown up a little even without a turn, and a groomed run only gives what an edge cuts out of it.
            power = max(main ? turn : 0, 0.2 * deep * min(1, fast)) * mix(0.75, 1, deep)
          if (pulse < mix(0.5, -0.3, min(1, power * 1.15)) || power < 0.04) continue
          const push = speed * (0.12 + 0.24 * power) * (0.75 + 0.35 * n),
            up = (1 + speed * 0.27 * power) * (0.35 + 0.65 * o + 0.18 * n) + 0.6 * pulse,
            keep = mix(0.62, 0.3, o) + 0.06 * n,
            any = () => (random() - 0.5) * 0.17,
            d = [v.x * keep + right.x * side * push + any(), v.y * keep * 0.7 + up + any(), v.z * keep + right.z * side * push + any()],
            along = 0.75 - 1.5 * o,
            bead = 0.55 + 0.45 * sin(t * 46 + j * 7) * sin(t * 17 + j),
            from = [p.x + v.x * back + front.x * along + right.x * side * 0.22, 0, p.z + v.z * back + front.z * along + right.z * side * 0.22],
            paint = band(t, j)
          from[1] = world.height(from[0], from[2]) + 0.05
          drop(from, d, (0.024 + 0.054 * bead * (0.85 + 0.3 * random()) * (0.6 + 0.9 * abs(wave(t * 1.7 + 9, j * 1.9)))) * (0.6 + 0.65 * min(1, power)) * mix(1, 0.72, firm), paint, 0.5 + 0.5 * sin(j * 2.4), t)
          // Loose drops that fly off the ribbons.
          if (random() < 0.2 * (0.2 + power))
            drop(from, d.map((x, k) => x * (0.8 + 0.5 * random()) + (random() - (k === 1 ? 0.25 : 0.5)) * 2.6), 0.01 + 0.055 * random() ** 4, paint, random(), t)
        }
      }
      ahead += dt
    },
    // One loose drop, for landings and falls.
    put(p, d, wide) {
      if (random() < asked.much) drop([p.x, p.y, p.z], [d.x, d.y, d.z], min(0.09, wide * (0.5 + 0.7 * random())), floor(random() * 7), random(), now.value + ahead)
    },
    step(dt, me) {
      now.value += dt
      ahead = 0
      seen.value.set(me.x, me.y + 1, me.z)
    },
    // Makes the two pictures, before the scene is drawn.
    draw(gl, cam) {
      const look = asked.look + colours()
      if (this.on && look !== shown) PAINTS[(shown = look) && asked.look](colours()).forEach((c, i) => paints.value[i].copy(rgb(c)))
      thick.value = asked.thick
      gl.getDrawingBufferSize(size)
      const k = min(1, 1100 / size.y),
        [w, h] = [max(1, floor(size.x * k)), max(1, floor(size.y * k))]
      dot.value.set(1.5 / 720 / (w / h), 1.5 / 720)
      depth.value.set(cam.projectionMatrix.elements[10], cam.projectionMatrix.elements[14])
      const { autoClear } = gl,
        was = gl.getRenderTarget(),
        alpha = gl.getClearAlpha()
      gl.getClearColor(before)
      gl.setClearColor(0, 0)
      gl.autoClear = true
      for (const [some, o, long] of [[air, inAir, 3], [snow, onSnow, LASTS]]) {
        o.visible = this.on && some.since(now.value) < long
        if (!o.visible) continue
        some.to.setSize(w, h)
        gl.setRenderTarget(some.to)
        gl.render(some.own, cam)
      }
      gl.setRenderTarget(was)
      gl.setClearColor(before, alpha)
      gl.autoClear = autoClear
    },
    wipe() {
      air.wipe()
      snow.wipe()
    },
  }
}
