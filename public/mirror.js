// One rider in a room of light, for the screen where you choose what you wear. It has a small picture of its own and works before a mountain
// has been chosen, so it must not know paint.js, which settles on a place as soon as it is loaded.
import * as THREE from 'three'
import { shape } from './body.js'
import { BODY, CLOTH } from './cloth.js'
import { dyes, DYES, KINDS } from './loadout.js'
import { joints, newBones, place } from './riders.js'
import { SKIS } from './skis.js'

const V = (...a) => new THREE.Vector3(...a),
  colour = (h) => V(...[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)),
  mix = (a, b, t) => a + (b - a) * t
// The light of ten o'clock, in the colours that paint.js has then.
const LIGHT = {
  ...{ lit: 'fff7ea', warm: 'ffdfbe', shade: 'a9b4f0', deep: '6c84de', top: '2f74cf', mid: '64a5ea', low: 'cfe4f8', haze: 'b9cbf2' },
  ...{ sun: 'fffbe6', rockA: 'aa9eb8' },
}
const SUN = V(0.55, 0.62, 0.75).normalize(),
  names = Object.keys(LIGHT),
  START = `precision highp float;precision highp int;uniform vec3 sun;uniform float foc;${names.map((k) => `uniform vec3 c_${k};`).join('')}
vec3 fogc(vec3 c,vec3 p){return c;}`,
  WHO = `${START}
#define CLOSE
uniform mat4 bone_[17];uniform vec3 dye[${DYES.length}];uniform float bag,yaw;mat3 turn;vec3 spot;
mat4 bone(int b){return bone_[b];}vec3 joint(int b){return bone_[b][3].xyz;}vec3 paintOf(int d){return dye[d];}float bagged(){return bag;}
float hgt(vec2 p){return 0.;}vec4 ground(vec2 p,float l){return vec4(0.,0.,1.,0.);}
${BODY}void stand(){float c=cos(yaw),s=sin(yaw);turn=mat3(c,0.,-s,0.,1.,0.,s,0.,c);spot=vec3(0.);body();}`

// What the picture shows, by the thing that is being chosen: how high to look, from how far, how far round, and from how high up.
export const VIEWS = {
  all: { at: 0.78, far: 3.8, turn: 0.55, up: 0.3 },
  head: { at: 1.42, far: 1.35, turn: 0.5, up: 0.12 },
  coat: { at: 1.12, far: 2.1, turn: 0.45, up: 0.2 },
  legs: { at: 0.55, far: 2.3, turn: 0.6, up: 0.25 },
  feet: { at: 0.14, far: 1.9, turn: 0.75, up: 0.6 },
  gear: { at: 0.12, far: 3.3, turn: 0.95, up: 0.7 },
  hands: { at: 0.95, far: 1.7, turn: 0.8, up: 0.3 },
  back: { at: 1.08, far: 2.2, turn: 2.75, up: 0.3 },
}
// How they stand while they are looked at. Nobody stands quite still.
const STANDS = {
  ski: (t) => ({ crouch: 0.13 + 0.015 * Math.sin(t * 1.7), lean: 0.05 * Math.sin(t * 0.6) }),
  board: (t) => ({ crouch: 0.2 + 0.02 * Math.sin(t * 1.7), lean: 0.12 * Math.sin(t * 0.7) }),
  sledge: (t) => ({ crouch: 0.06 + 0.03 * Math.sin(t * 1.7), lean: 0.1 * Math.sin(t * 0.6) }),
}
// A sledger sits, so everything is lower down.
const LOW = 0.4

// The same shape for this picture alone. A painter hangs on to every shape until it is thrown away, and the ones from body.js are kept for good.
const own = (g) => {
  const o = new THREE.BufferGeometry()
  for (const k in g.attributes) o.setAttribute(k, g.attributes[k])
  return o.setIndex(g.index)
}

export function mirror(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40),
    bones = newBones(),
    u = {
      ...{ sun: { value: SUN }, foc: { value: 1 }, cloth: { value: 1 }, yaw: { value: 0 }, bag: { value: 1 } },
      ...{ bone_: { value: bones }, dye: { value: DYES.map(() => V()) } },
      ...Object.fromEntries(names.map((k) => [`c_${k}`, { value: colour(LIGHT[k]) }])),
    },
    material = (vertexShader, fragmentShader, more) =>
      new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: THREE.DoubleSide, ...more }),
    add = (g, m, order) => {
      const o = new THREE.Mesh(g, m)
      o.frustumCulled = false
      o.renderOrder = order
      scene.add(o)
      return o
    }
  gl.setClearColor(0, 0)
  // A round patch of snow with a ragged edge, as if somebody had put down a few strokes of it.
  add(
    new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2),
    material(
      `varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      `${START}varying vec2 p;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 s=mat2(.86,.5,-.5,.86)*p;float brush=n(s*vec2(1.6,17.))*.6+n(s*vec2(4.,43.)+9.)*.4,far=length(p),edge=far+(brush-.5)*.55;if(edge>1.75)discard;
 float shine=n(s*vec2(1.1,7.)+3.);vec3 c=mix(c_shade,c_lit,smoothstep(.1,.62,brush*.45+.5*shine+.32-far*.16));gl_FragColor=vec4(mix(c,c_warm,.16*shine),smoothstep(1.75,1.66,edge));}`,
      { transparent: true, depthWrite: false },
    ),
    0,
  )
  const DARK = `varying float a;void main(){stand();vec2 g=at.xz-sun.xz/sun.y*max(0.,at.y);a=length(g);gl_Position=projectionMatrix*viewMatrix*vec4(g.x,.003,g.y,1.);}`,
    shadow = add(
      own(shape('ski', 1)),
      material(WHO + DARK, `${START}varying float a;void main(){vec3 c=mix(c_deep,c_shade,.6);gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(1.3,1.7,a)),1.);}`, {
        ...{ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MinEquation },
        ...{ blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
      }),
      1,
    ),
    figure = add(own(shape('ski', 0)), material(`${WHO}void main(){stand();gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`, START + CLOTH), 2)
  let look = null,
    kind = 'ski',
    view = VIEWS.all,
    wide = 0,
    high = 0,
    spun = 0 // how far the player has turned them
  const now = { at: view.at, far: view.far * 1.25, turn: view.turn - 0.5, up: view.up }
  const api = {
    wear(next) {
      look = next
      kind = KINDS[look.kind]
      for (const [o, level] of [[figure, 0], [shadow, 1]]) {
        o.geometry.dispose()
        o.geometry = own(shape(kind, level, { hat: look.hat, under: look.skis ? SKIS[look.skis].width : 0 }))
      }
      u.dye.value = dyes(look).map(colour)
      u.bag.value = look.bag ? 1 : 0
    },
    // Brings something closer, by its name in VIEWS.
    see(name) {
      view = VIEWS[name]
      spun = Math.atan2(Math.sin(spun), Math.cos(spun)) // the short way round
      if (name !== 'all') spun = 0
    },
    turn: (by) => (spun += by),
    size(w, h, dots) {
      wide = w
      high = h
      gl.setPixelRatio(dots)
      gl.setSize(w, h, false)
    },
    // Draws them at a time in seconds. `ease` is how much of the way to the new view is gone since the last picture, from 0 to 1, and `dip`
    // how far they bend their knees. `how` is any other pose.
    draw(t, ease = 1, dip = 0, how = STANDS[kind](t)) {
      const low = kind === 'sledge' && view.at > 0.3 ? LOW * Math.min(1, view.at) : 0,
        // On a high and narrow picture they stand further away, or there would be no room for the skis.
        fits = Math.max(1, 0.8 / (wide / high)),
        want = { at: view.at - low, far: view.far * fits, turn: view.turn + (kind === 'board' && view !== VIEWS.back ? (look.goofy ? 0.75 : -0.75) : 0) + spun, up: view.up }
      for (const k in now) now[k] = mix(now[k], want[k], ease)
      u.yaw.value = now.turn
      place(joints({ goofy: look.goofy, ...how, crouch: (how.crouch || 0) + dip }, kind), bones)
      cam.aspect = wide / high
      cam.position.set(0, now.at + now.far * now.up * 0.5, now.far)
      cam.lookAt(0, now.at, 0)
      cam.updateProjectionMatrix()
      u.foc.value = (high * gl.getPixelRatio()) / 2 / Math.tan((cam.fov * Math.PI) / 360)
      gl.render(scene, cam)
      // Whether anything is still on its way.
      return Object.keys(now).some((k) => Math.abs(now[k] - want[k]) > 0.002)
    },
    // Some phones allow only a few of these, so it is given back at once.
    free() {
      for (const o of scene.children) {
        o.geometry.dispose()
        o.material.dispose()
      }
      gl.dispose()
      gl.forceContextLoss()
    },
  }
  return api
}
