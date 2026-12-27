// What the richer pictures do with the light of the sun: paint that stands up from the canvas and catches it, shafts of it in the
// haze between the mountains, sun and shade on everything that stands on the snow, and shadows with the shape of what throws them.
// quality.js says who gets which: `relief` for the paint, `rays` for the shafts and `cast` for the shadows. The shaders leave out
// whatever is not chosen, so a plainer picture pays nothing for any of it.
import * as THREE from 'three'

/* ---------- paint with a height ---------- */
// How the hairs of a brush leave their paint. The picture of the brush has the light and dark of the hairs in its first number, how
// high the paint stands in its second, and where there is any in its last. The sun is taken as it stands to the canvas, so the paint
// lights up on one side and then on the other as you turn. A stroke that is only a few dots wide has no sides that anybody could see.
// RELIEF 2 also lets the paint throw a shadow on whatever was painted before it.
export const RELIEF_IN = 'uniform vec3 sun,c_sun;uniform float impasto;'
export const RELIEF = `vec4 laidOn(vec2 u,vec3 c){vec4 b=texture2D(brush,u);
#ifdef RELIEF
#ifndef SMALL
#define SMALL 2.5,8.
#endif
 vec2 l=(viewMatrix*vec4(sun,0.)).xy+vec2(0.,.2),X=dFdx(u),Y=dFdy(u);l/=max(.05,length(l));float wide=1./max(1e-4,length(vec2(X.y,Y.y))),big=smoothstep(SMALL,wide),e=clamp(wide*.09,1.,5.);vec2 to=(X*l.x+Y*l.y)*e;
 vec4 near=texture2D(brush,u+to),far=texture2D(brush,u+to*2.6);
 float rise=((b.g-near.g)*.75+(b.g-far.g)*.6)*big*impasto,bright=dot(c,vec3(.3,.55,.15));
 c+=(b.r-.5)*mix(.085,.11,big);c=rise>0.?mix(c,mix(c,c_lit*1.06,.5)+c_sun*.09,min(1.,rise*1.5)*(.12+.88*bright*bright)):mix(c,c*mix(c_shade,vec3(.62),.3),min(.8,-rise*1.15));
 c+=c_sun*smoothstep(.45,.85,rise)*.28*bright;
#if RELIEF>1
 float under=far.a*(1.-b.a)*min(.8,.4*impasto)*big,a=b.a+under;return vec4(mix(c*mix(c_shade,c_deep,.4),c,b.a/max(.001,a)),a);
#endif
 return vec4(c,b.a);
#else
 float h=b.r-texture2D(brush,u+vec2(0.,.05)).r;return vec4(c+(b.r-.5)*.085+h*.14,b.a);
#endif
}`

/* ---------- light in the air, and shade on what stands in it ---------- */
// `air` says for every place how high up the shadow reaches there. Whatever is above that is in the sun, so one look at it tells whether
// the light gets to any point in the air, and nobody has to follow a ray.
// `uv` and `inside` are code for where a place is in that picture, and whether it is in it at all.
const SLICES = 16, // how many distances the beams are worked out for,
  [ACROSS, DOWN] = [120, 68], // for how many spots of the picture,
  ROW = 4 // and how many of those pictures lie side by side
export const BEAMS = [ACROSS * ROW, (DOWN * SLICES) / ROW]
export const AIR = ({ uv, inside, reach, thick }) => `float dither=.5,basked=1.;
#ifdef AIRY
uniform highp sampler2D air;
float topOf(vec2 p){return ${inside('p')}?textureLod(air,${uv('p')},0.).r:-1e5;}
// How much sun gets to a place past everything that is more than r metres away from it. What is nearer would be its own shadow.
float sunlit(vec3 w,float r){float l=max(.05,length(sun.xz));vec3 q=w+vec3(sun.x,sun.y,sun.z)/l*r;return smoothstep(-.5,.9,q.y-topOf(q.xz));}
#else
#define sunlit(w,r) 1.
#endif
#ifdef RAYS
uniform sampler2D beams;uniform mat4 beamsM;uniform float misty;
float hazeAt(vec2 q,float k){return textureLod(beams,(clamp(q,.5/vec2(${ACROSS}.,${DOWN}.),1.-.5/vec2(${ACROSS}.,${DOWN}.))+vec2(mod(k,${ROW}.),floor(k/${ROW}.)))/vec2(${ROW}.,${SLICES / ROW}.),0.).r;}
// The haze on the way to a place, where the sun shines on it. It is brightest when you look towards the sun.
vec3 shone(vec3 c,vec3 p,float more){vec3 v=p-cameraPosition;float d=length(v);if(d<14.||glow<=0.)return c;v/=d;vec4 q=beamsM*vec4(p,1.);if(q.w<.1)return c;q.xy=q.xy/q.w*.5+.5;
 float far=min(d,${reach}.),s=clamp(sqrt(far/${reach}.)*${SLICES}.-1.+(dither-.5)*.8,0.,${SLICES - 1}.),k=min(floor(s),${SLICES - 2}.),lit=mix(hazeAt(q.xy,k),hazeAt(q.xy,k+1.),s-k);
 float a=max(0.,dot(v,sun)),toward=(.07+.34*a*a*a+.6*pow(a,9.))*misty*more,much=(1.-exp(-far/${thick}.*2.2))*glow;c*=1.-.2*much*max(0.,1.-lit*1.35)*(.35+a);
 return mix(c,mix(mix(c_low,c_warm,.4),c_sun,.25+.6*pow(a,6.))*mix(1.,.72,stars),min(.82,much*toward*lit*lit*1.8));}
#endif
`
// How much sun there is in the haze on the way to each spot of the picture, for each of those distances. It is worked out once for a
// picture, and every stroke only has to look it up. The haze is not the same everywhere, and its thicker parts are drawn out along the
// light, so that you see beams that all come from the sun.
export const HAZE_OF = (reach) => `uniform mat4 beamsI;varying vec2 v;void main(){vec2 g=v*vec2(${ROW}.,${SLICES / ROW}.),f=fract(g);float k=floor(g.x)+floor(g.y)*${ROW}.,lit=0.,all=0.;
 vec4 p=beamsI*vec4(f*2.-1.,.5,1.);vec3 way=normalize(p.xyz/p.w-cameraPosition),side=normalize(vec3(sun.z,0.,-sun.x)),up=cross(sun,side);
 for(int i=0;i<${SLICES * 2};i++){if(float(i)>=(k+1.)*2.)break;float e=(float(i)+.5)/${SLICES * 2}.;vec3 q=cameraPosition+way*${reach}.*e*e;all+=e;
  lit+=e*smoothstep(-1.5,3.,q.y-topOf(q.xz))*mix(.22,1.,smoothstep(.4,.6,textureLod(nT,vec2(dot(q,side),dot(q,up))/${reach / 2}.,1.).z));}gl_FragColor=vec4(lit/all,0.,0.,1.);}`

/* ---------- shadows with a shape ---------- */
// The ground keeps its shade in cells of one or two metres, which is enough for a mountain and makes a blot of a tree. Round the camera
// there is a second picture, as the sun sees it, with the trees and the houses in it.
export const CAST = `#ifdef CAST
uniform highp sampler2DShadow castT;uniform mat4 castM;uniform float castOn,castWide;
float shaped(vec2 p,float s){if(castOn<=0.)return s;vec3 w=vec3(p.x,hgt(p),p.y);vec3 q=(castM*vec4(w,1.)).xyz;vec2 e=abs(q.xy-.5);float k=smoothstep(.5,.42,max(e.x,e.y))*castOn;if(k<=0.)return s;q.z-=.0009;
 float a=0.;float o=.13/castWide;a+=texture(castT,q+vec3(o,o*.4,0.));a+=texture(castT,q+vec3(-o*.4,o,0.));a+=texture(castT,q+vec3(-o,-o*.4,0.));a+=texture(castT,q+vec3(o*.4,-o,0.));
 return mix(s,min(a*.25,sunlit(w+vec3(0.,.3,0.),46.)),k);}
#else
#define shaped(p,s) s
#endif
`
// `trees` are the shapes and the groves of the wood, `ground` is a square of snow that lies round its `mid`, and `solids(x, z, r)` gives the parts of the houses near a place.
export function caster({ U, trees, solids, things, ground }) {
  const scene = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900),
    uniforms = { sunAt: { value: new THREE.Matrix4() } },
    blind = 'void main(){gl_FragColor=vec4(1.);}',
    paint = (vertexShader) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: blind, side: THREE.DoubleSide, colorWrite: false }),
    show = (o) => ((o.frustumCulled = false), scene.add(o), o),
    MOST = 3000
  // The wood, in the plainer of its fine shapes, and without the strokes, which have no place of their own. It bends as `forest` bends it.
  const wood = paint(
    `attribute vec4 cor,tree;attribute float sd;void main(){if(cor.z>0.){gl_Position=vec4(2.,2.,2.,1.);return;}float ca=cos(sd*40.),sa=sin(sd*40.);vec3 o=position;
     o.xz*=(.86+.3*fract(sd*17.))*(1.+.17*sin(sd*90.+atan(o.z,o.x+.0001)*2.+o.y*9.));o.xz=mat2(ca,sa,-sa,ca)*o.xz;o.xz+=(vec2(fract(sd*23.),fract(sd*31.))-.5)*.16*o.y*o.y;gl_Position=projectionMatrix*viewMatrix*vec4(tree.xyz+o*tree.w,1.);}`,
  )
  const woods = trees.shapes.map((shape) => {
    const g = new THREE.InstancedBufferGeometry(),
      many = (k, n) => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n)
        a.setUsage(THREE.DynamicDrawUsage)
        g.setAttribute(k, a)
        return a
      }
    g.setIndex(shape.index)
    for (const k of ['position', 'cor']) g.setAttribute(k, shape.attributes[k])
    g.instanceCount = 0
    return { g, a: many('tree', 4), b: many('sd', 1), o: show(new THREE.Mesh(g, wood)) }
  })
  // A part of a house is a box, whose top falls away from its middle if it is a roof.
  const box = new THREE.InstancedBufferGeometry(),
    block = new THREE.BoxGeometry(1, 1, 1, 2, 1, 1)
  box.setIndex(block.index)
  box.setAttribute('position', block.attributes.position)
  const [at, size] = ['at', 'size'].map((k) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
    a.setUsage(THREE.DynamicDrawUsage)
    box.setAttribute(k, a)
    return a
  })
  show(
    new THREE.Mesh(
      box,
      paint(
        `attribute vec4 at,size;void main(){float c=cos(at.w),s=sin(at.w);vec2 p=position.xz*size.xy;float y=position.y>0.?size.z-abs(p.x)*size.w:at.y;gl_Position=projectionMatrix*viewMatrix*vec4(at.x+p.x*c+p.y*s,y,at.z-p.x*s+p.y*c,1.);}`,
      ),
    ),
  )
  const plain = paint('void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}'),
    copies = new Map(), // for each thing that stands still, what stands for it here
    to = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1),
    mid = new THREE.Vector3(),
    was = new THREE.Vector3(1e9),
    sun = new THREE.Vector3(),
    ball = new THREE.Sphere()
  scene.add(ground)
  let target = null,
    side = 0, // metres along each side of the ground that it covers
    seen = 0
  const upload = (a, n) => {
    a.clearUpdateRanges()
    a.addUpdateRange(0, n * a.itemSize)
    a.needsUpdate = true
  }
  const fill = () => {
    const R = side * 0.75
    for (const w of woods) w.g.instanceCount = 0
    for (const { mid: m, trees: list } of trees.groves.values()) {
      if (Math.hypot(m.center.x - mid.x, m.center.z - mid.z) > R + m.radius) continue
      for (let j = 0; j < list.length; j += 6) {
        const w = woods[list[j + 5]],
          i = w.g.instanceCount
        if (i === MOST || Math.hypot(list[j] - mid.x, list[j + 2] - mid.z) > R + 25) continue
        w.a.setXYZW(i, list[j], list[j + 1], list[j + 2], list[j + 3])
        w.b.setX(i, list[j + 4])
        w.g.instanceCount++
      }
    }
    for (const w of woods) for (const a of [w.a, w.b]) upload(a, w.g.instanceCount)
    let n = 0
    for (const b of solids(mid.x, mid.z, R)) {
      if (n === MOST) break
      at.setXYZW(n, b.x, Math.max(b.low, b.top - 60), b.z, b.a)
      size.setXYZW(n++, b.w, b.d, b.top, b.pitch || 0)
    }
    box.instanceCount = n
    for (const a of [at, size]) upload(a, n)
    // Whatever has moved since the last time, such as a chair, would leave its shadow behind.
    for (const o of things) {
      let c = copies.get(o)
      if (!c) {
        copies.set(o, (c = show(new THREE.Mesh(o.geometry, plain))))
        c.matrixAutoUpdate = false
        c.matrixWorldAutoUpdate = false
        c.still = false
        o.geometry.boundingSphere || o.geometry.computeBoundingSphere()
      }
      c.still = c.matrixWorld.equals(o.matrixWorld)
      c.matrixWorld.copy(o.matrixWorld)
      ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld)
      let up = o
      while (up && up.visible) up = up.parent
      c.visible = c.still && !up && Math.hypot(ball.center.x - mid.x, ball.center.z - mid.z) < R + ball.radius && ball.radius < 60
    }
  }
  const drop = () => {
    target?.depthTexture.dispose()
    target?.dispose()
    target = null
    U.castT.value = null
    U.castOn.value = 0
    was.setScalar(1e9)
  }
  // Draws it anew when the camera has gone some way or the sun has moved, which `flow` makes it do a little at a time. `dots` is how many
  // there are along each side, or 0 for none, and `span` is how many metres that is.
  const draw = (gl, eye, dots, span, flow) => {
    if (target?.width !== dots || side !== span) drop()
    if (!dots) return
    if (side !== span) {
      side = U.castWide.value = span
      cam.left = cam.bottom = -side / 2
      cam.right = cam.top = side / 2
      cam.updateProjectionMatrix()
    }
    if (!target) {
      const depthTexture = new THREE.DepthTexture(dots, dots, THREE.UnsignedIntType)
      depthTexture.compareFunction = THREE.LessEqualCompare
      depthTexture.minFilter = depthTexture.magFilter = THREE.LinearFilter
      target = new THREE.WebGLRenderTarget(dots, dots, { depthTexture, generateMipmaps: false })
      U.castT.value = depthTexture
    }
    // It lies all round you, because fresco.js keeps the colours of the ground for a while, and you may turn.
    mid.copy(eye)
    const gone = mid.distanceTo(was) >= 9 || !(++seen % 90)
    if (!gone && sun.angleTo(U.sun.value) < (flow ? 0.0005 : 0.003)) return
    if (gone) was.copy(mid)
    sun.copy(U.sun.value)
    sun.y = Math.max(sun.y, 0.05)
    // It moves by whole dots, so that the edges of the shadows stand still while it does.
    cam.position.set(0, 0, 0)
    cam.lookAt(-sun.x, -sun.y, -sun.z)
    cam.updateMatrixWorld()
    const dot = side / dots,
      inv = cam.quaternion.clone().invert()
    mid.applyQuaternion(inv)
    mid.x = Math.round(mid.x / dot) * dot
    mid.y = Math.round(mid.y / dot) * dot
    mid.applyQuaternion(cam.quaternion)
    cam.position.copy(mid).addScaledVector(sun, 450 / sun.length())
    cam.updateMatrixWorld()
    // Which trees and houses there are only changes on the way.
    if (gone) fill()
    ground.material.uniforms.mid.value.set(Math.round(cam.position.x - (sun.x * 450) / sun.length()), Math.round(cam.position.z - (sun.z * 450) / sun.length()))
    U.castM.value.copy(to).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
    gl.setRenderTarget(target)
    gl.clear()
    gl.render(scene, cam)
    gl.setRenderTarget(null)
    U.castOn.value = 1
  }
  return { draw, drop }
}
