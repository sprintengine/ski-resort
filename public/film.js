// What a camera and its film do to the finished picture: dark corners, light that spills over, a lens that is only sharp at one distance, and
// so on. And the shade where things meet, which is worked out from how far away every spot of the picture is. quality.js says who has
// which of them, and whatever is not chosen is left out of the shaders.
import * as THREE from 'three'

// The ones that need the whole picture. The dark corners alone are laid over it without that.
const NEEDS = ['ao', 'bloom', 'dof', 'motion', 'fringe', 'flare', 'film', 'crisp', 'grade']
export const GRADES = ['none', 'warm', 'cool', 'vivid', 'soft', 'mono']
export const needed = (q) => !!q.steady || NEEDS.some((k) => q[k])

const HEAD = `precision highp float;precision highp int;uniform sampler2D now;uniform highp sampler2D depth;uniform vec4 lens;uniform float aspect;varying vec2 v;
// How many metres away a spot is.
float away(vec2 p){return lens.w/(textureLod(depth,p,0.).r*2.-1.+lens.z);}
float dots(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
`
// Dark corners, in the blue of the shadows.
const EDGES = `vec3 edges(vec2 p){vec2 q=(p-.5)*vec2(mix(1.,aspect,.45),1.);return mix(vec3(1.),vec3(.5,.49,.68),smoothstep(.36,.95,length(q))*.72);}
`
// Where things meet, less light of the sky gets in. Half as many dots each way are enough for that. Across anything flat, one part of its distance goes
// up as evenly as the dots do. So a spot lies in a hollow if two spots on opposite sides of it are nearer, taken together, than that. The strokes on a roof
// or a tree face the camera, whichever way the thing goes that they are on, so nothing here may ask which way a spot faces.
const HOLLOW = `void main(){float z=away(v);if(z>420.){gl_FragColor=vec4(0.,z,0.,1.);return;}
 float wide=clamp(z*.07,1.4,8.),r=min(.16,wide*.5/(lens.y*z)),turn=dots(gl_FragCoord.xy)*3.1415927,high=.07+.004*z,all=0.;
 // Something much nearer than the spot only stands in front of it. And a dip in ground that you see at a flat angle looks deeper than it is.
 vec2 k=vec2(r/aspect,r)*.3;float far_=2.*lens.y*z*r*.6,flat_=far_/length(vec3(far_,away(v+vec2(k.x,0.))-away(v-vec2(k.x,0.)),away(v+vec2(0.,k.y))-away(v-vec2(0.,k.y))));
 for(int i=0;i<8;i++){float t=turn+float(i)*2.3999632;vec2 o=vec2(cos(t)/aspect,sin(t))*r*sqrt((float(i)+.5)/8.);float deep=z-2./(1./away(v+o)+1./away(v-o));all+=smoothstep(high,high+wide*.35,deep*flat_)*smoothstep(wide*1.1,wide*.5,deep);}
 gl_FragColor=vec4(min(1.,all/8.*1.7)*smoothstep(420.,160.,z),z,0.,1.);}`
const DARKER = `uniform sampler2D hollow;void main(){vec3 c=textureLod(now,v,0.).rgb;float d=away(v);if(d<420.){vec2 size=vec2(textureSize(hollow,0)),at=v*size-.5;ivec2 i=ivec2(floor(at))-1,most=ivec2(size)-1;float sum=0.,all=1e-4;
 for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 s=texelFetch(hollow,clamp(i+ivec2(x,y),ivec2(0),most),0).rg;float w=1./(.02+abs(s.g-d)/d);sum+=s.r*w;all+=w;}c*=mix(vec3(1.),vec3(.4,.45,.7),sum/all);}gl_FragColor=vec4(c,1.);}`
// Only what is really bright spills over. By day that is most of the snow, so it does so less than a lamp at night.
const BRIGHT = `uniform float night;void main(){vec2 e=1./vec2(textureSize(now,0));vec3 c=vec3(0.);for(int y=0;y<2;y++)for(int x=0;x<2;x++)c+=textureLod(now,v+(vec2(x,y)*2.-1.)*e,0.).rgb*.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(mix(.72,.5,night),1.,m)*mix(1.,smoothstep(-.02,.3,c.r-c.b),night),1.);}`
const SPREAD = `uniform vec2 way;void main(){vec2 e=way/vec2(textureSize(now,0));vec3 c=textureLod(now,v,0.).rgb*.227;c+=(textureLod(now,v+e*1.385,0.).rgb+textureLod(now,v-e*1.385,0.).rgb)*.316;c+=(textureLod(now,v+e*3.231,0.).rgb+textureLod(now,v-e*3.231,0.).rgb)*.0703;gl_FragColor=vec4(c,1.);}`
// Sharp where you are, and softer the further something is from there. What is sharp does not bleed into what is not.
const SOFT = `uniform float focus;// A lens that looks far enough has all the rest of the distance sharp as well.
float sharpAt;float blur(float d){float k=min(sharpAt,60.);return clamp(d>sharpAt?(1.-sharpAt*1.6/d)*1.15*smoothstep(400.,100.,sharpAt):(k*.45-d)/k*2.2,0.,1.);}
void main(){sharpAt=focus>0.?focus:max(2.5,away(vec2(.5)));float d=away(v),b=blur(d);vec3 c=textureLod(now,v,0.).rgb;float all=1.;float turn=dots(gl_FragCoord.xy)*6.2831853;
 for(int i=0;i<20;i++){float r=sqrt((float(i)+.5)/20.),t=turn*.3+float(i)*2.3999632;vec2 p=v+vec2(cos(t)/aspect,sin(t))*r*.0065;float e=away(p),k=blur(e),w=smoothstep(0.,.2,(e<d?k:min(k,b))-r+.2);c+=textureLod(now,p,0.).rgb*w;all+=w;}gl_FragColor=vec4(c/all,1.);}`
// The way that each spot has come since the last picture. The skier goes along with the camera, and stays as they are.
const MOVED = `uniform mat4 back,here;uniform vec4 who;uniform float shutter;bool them(vec2 p,float z){vec4 w=here*vec4(vec3(p,z)*2.-1.,1.);return distance(w.xyz/w.w,who.xyz)<1.7;}
void main(){float z=textureLod(depth,v,0.).r;vec3 c=textureLod(now,v,0.).rgb;vec4 p=back*vec4(vec3(v,z)*2.-1.,1.);vec2 way=(v-(p.xy/p.w*.5+.5))*shutter;float l=length(way*vec2(aspect,1.));if(p.w<=0.||l<.0008||them(v,z)){gl_FragColor=vec4(c,1.);return;}
 way*=min(1.,.045/l);float all=1.,o=dots(gl_FragCoord.xy)-.5;for(int i=0;i<10;i++){vec2 q=v+way*((float(i)+.5+o)/10.-.5);if(them(q,textureLod(depth,q,0.).r))continue;c+=textureLod(now,q,0.).rgb;all+=1.;}gl_FragColor=vec4(c/all,1.);}`
// All that is left is done in one go.
const LAST = `uniform sampler2D near_,far_;uniform vec4 sunAt;uniform float night,tick;varying float seen;${EDGES}
vec3 dot_(int x,int y){return texelFetch(now,clamp(ivec2(gl_FragCoord.xy)+ivec2(x,y),ivec2(0),textureSize(now,0)-1),0).rgb;}
float ring(vec2 p,vec2 at,float r,float soft){float d=length((p-at)*vec2(aspect,1.))/r;return smoothstep(1.,1.-soft,d)*(.45+.55*smoothstep(.3,1.,d));}
void main(){vec3 c=dot_(0,0);
#ifdef SHARP
 // No dot gets brighter or darker than those round it.
 vec3 a=dot_(1,0),b=dot_(-1,0),d=dot_(0,1),e=dot_(0,-1);c=clamp(c+(c*4.-a-b-d-e)*SHARP,min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e))));
#endif
#ifdef FRINGE
 vec2 off=(v-.5)*dot(v-.5,v-.5)*.011;c.r=textureLod(now,v-off,0.).r;c.b=textureLod(now,v+off,0.).b;
#endif
#ifdef BLOOM
 vec3 spill=textureLod(near_,v,0.).rgb*.45+textureLod(far_,v,0.).rgb*.55;c=1.-(1.-c)*(1.-mix(.16*spill,.6*(1.-exp(-spill*16.)),night));
#endif
#ifdef FLARE
 if(seen>0.){vec2 s=sunAt.xy,m=vec2(.5)-s;vec3 f=vec3(1.,.72,.45)*ring(v,s+m*.55,.035,.5)*0.34+vec3(.5,.8,1.)*ring(v,s+m*.8,.018,.4)*0.44+vec3(.6,1.,.75)*ring(v,s+m*1.35,.06,.3)*0.22+vec3(1.,.6,.8)*ring(v,s+m*1.62,.03,.5)*0.34+vec3(.65,.7,1.)*ring(v,s+m*2.05,.13,.25)*0.20;
  vec2 q=(v-s)*vec2(aspect,1.);f+=vec3(1.,.88,.68)*(.55*exp(-dot(q,q)*16.)+.4*exp(-abs(q.y)*70.)*exp(-abs(q.x)*2.5));c=1.-(1.-c)*(1.-min(vec3(1.),f*seen));}
#endif
#ifdef GRADE
 float l=dot(c,vec3(.3,.55,.15));
#if GRADE==1
 c=mix(vec3(l),c,1.06)*mix(vec3(1.04,.97,.95),vec3(1.03,1.,.9),l);
#elif GRADE==2
 c=mix(vec3(l),c,.94)*mix(vec3(.9,.98,1.08),vec3(.95,1.,1.04),l);
#elif GRADE==3
 c=mix(vec3(l),c,1.32);c=mix(c,c*c*(3.-2.*c),.35);
#elif GRADE==4
 c=mix(vec3(l),c,.8)*.88+vec3(.09,.08,.085);
#else
 l=mix(l,l*l*(3.-2.*l),.5);c=mix(vec3(.05,.05,.08),vec3(1.,.985,.95),l);
#endif
#endif
#ifdef EDGED
 c*=edges(v);
#endif
#ifdef GRAINY
 vec3 g=fract(vec3(floor(gl_FragCoord.xy/max(1.,float(textureSize(now,0).y)/1080.)),tick).xyx*vec3(.1031,.103,.0973)+tick*.137);g+=dot(g,g.yzx+33.33);float n=fract((g.x+g.y)*g.z)+fract((g.x+g.z)*g.y)-1.;c+=n*.055*(1.-.55*dot(c,vec3(.33)));
#endif
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
// The sun counts for as much as there is of it to be seen, which is worked out once and not for every dot.
const SUN = `uniform highp sampler2D depth;uniform vec4 sunAt;uniform float aspect;varying vec2 v;varying float seen;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);seen=0.;
#ifdef FLARE
 if(sunAt.z>0.)for(int i=0;i<16;i++){float t=float(i)*2.3999632;vec2 p=sunAt.xy+vec2(cos(t)/aspect,sin(t))*.02*sqrt(float(i)/16.);if(min(p.x,p.y)>0.&&max(p.x,p.y)<1.)seen+=step(.99999,textureLod(depth,p,0.).r)/16.;}seen*=sunAt.z;
#endif
}`

export function film(gl) {
  const eye = new THREE.Camera(),
    size = new THREE.Vector2(),
    u = {
      ...Object.fromEntries(['now', 'depth', 'hollow', 'near_', 'far_'].map((k) => [k, { value: null }])),
      ...Object.fromEntries(['lens', 'who', 'sunAt'].map((k) => [k, { value: new THREE.Vector4() }])),
      ...Object.fromEntries(['back', 'here'].map((k) => [k, { value: new THREE.Matrix4() }])),
      ...Object.fromEntries(['aspect', 'focus', 'shutter', 'night', 'tick'].map((k) => [k, { value: 1 }])),
      way: { value: new THREE.Vector2() },
    },
    // A shader that covers the whole picture.
    plate = (fragmentShader, more) => {
      const scene = new THREE.Scene(),
        m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: HEAD + fragmentShader, depthTest: false, depthWrite: false, ...more }),
        o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)
      o.frustumCulled = false
      scene.add(o)
      return { scene, m }
    },
    [hollow, darker, bright, spread, soft, moved] = [HOLLOW, DARKER, BRIGHT, SPREAD, SOFT, MOVED].map((s) => plate(s)),
    last = plate(LAST, { vertexShader: SUN }),
    corners = plate(`${EDGES}void main(){gl_FragColor=vec4(edges(v),1.);}`, {
      ...{ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor },
      ...{ blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor },
    }),
    targets = new Map(),
    [view, was] = [new THREE.Matrix4(), new THREE.Matrix4()],
    at = new THREE.Vector3(),
    to = new THREE.Vector4()
  let told = '', // what the last shader was made for
    known = false // whether there is a last picture to have moved from
  // A picture to draw into, a part as wide as the whole.
  const target = (name, part = 1, o = {}) => {
    const w = Math.max(1, Math.ceil(size.x / part)),
      h = Math.max(1, Math.ceil(size.y / part))
    let t = targets.get(name)
    if (t?.width !== w || t.height !== h) {
      free(name)
      t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...o, ...(o.samples && { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }) })
      targets.set(name, t)
    }
    return t
  }
  const free = (name) => {
    targets.get(name)?.depthTexture?.dispose()
    targets.get(name)?.dispose()
    targets.delete(name)
  }
  const draw = ({ scene }, into, now) => {
    if (now) u.now.value = now
    gl.setRenderTarget(into)
    gl.render(scene, eye)
  }
  const look = (cam) => {
    const { elements: p } = cam.projectionMatrix
    gl.getDrawingBufferSize(size)
    u.lens.value.set(1 / p[0], 1 / p[5], p[10], p[14])
    u.aspect.value = size.x / size.y
  }
  const film = {
    // Gives back the memory of whatever `q` has no use for.
    drop(q = {}) {
      const kept = { drawn: needed(q) && !q.steady, hollow: q.ao, dark: q.ao, soft: q.dof, moved: q.motion }
      for (const k of [...targets.keys()]) if (!(k in kept ? kept[k] : q.bloom)) free(k)
      if (!q.motion) known = false
    },
    // The world, for whoever does not have it drawn by steady.js.
    take(scene, cam) {
      look(cam)
      const t = target('drawn', 1, { samples: 4, depthBuffer: true, minFilter: THREE.LinearFilter })
      gl.setRenderTarget(t)
      gl.render(scene, cam)
      return { texture: t.texture, depth: t.depthTexture }
    },
    // Lays the shade where things meet over a picture, and gives the new one.
    shade({ texture, depth }, cam) {
      look(cam)
      u.depth.value = depth
      const half = target('hollow', 2, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
        dark = target('dark')
      draw(hollow, half, texture)
      u.hollow.value = half.texture
      draw(darker, dark, texture)
      return dark.texture
    },
    // Shows a picture with all that `q` asks for. `me` is where the skier is, `sun` the way to the sun and how much of it there is, `night` how dark it is, and
    // `dt` how many seconds there were since the last picture, or 0 for one that stands by itself.
    show({ texture, depth }, cam, q, { me, sun, disc = 1, night = 0, dt = 0 }) {
      look(cam)
      u.depth.value = depth
      at.copy(cam.position)
      let now = texture
      if (q.dof) {
        // Whoever looks through a camera of their own has it sharp in the middle.
        const gone = at.distanceTo(me)
        u.focus.value = gone > 2 ? Math.max(2.5, gone) : 0
        const t = target('soft')
        draw(soft, t, now)
        now = t.texture
      }
      view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      if (q.motion && dt > 0) {
        if (known) {
          u.back.value.copy(view).invert().premultiply(was)
          u.here.value.copy(cam.matrixWorld).setPosition(0, 0, 0).multiply(cam.projectionMatrixInverse)
          u.who.value.set(me.x - at.x, me.y - at.y, me.z - at.z, 1)
          // As long as a film camera would look, whatever time there was between the pictures.
          u.shutter.value = Math.min(1.5, 0.012 / dt)
          const t = target('moved')
          draw(moved, t, now)
          now = t.texture
        }
        was.copy(view)
        known = true
      }
      if (q.bloom)
        for (const [name, part, from] of [
          ['near', 4, now],
          ['far', 16, 0],
        ]) {
          const a = target(name, part),
            b = target(`${name} too`, part)
          if (from) draw(bright, a, from)
          else {
            u.way.value.set(2, 0)
            draw(spread, a, target('near', 4).texture)
          }
          for (let i = 0; i < (from ? 1 : 2); i++) {
            u.way.value.set(1 + i, 0)
            draw(spread, b, a.texture)
            u.way.value.set(0, 1 + i)
            draw(spread, a, b.texture)
          }
          u[`${name}_`].value = a.texture
        }
      if (q.flare) {
        to.set(sun.x, sun.y, sun.z, 0).applyMatrix4(view)
        u.sunAt.value.set((to.x / to.w) * 0.5 + 0.5, (to.y / to.w) * 0.5 + 0.5, to.w > 0 ? disc * (1 - night) : 0, 0)
      }
      u.night.value = night
      u.tick.value = (u.tick.value + 1) % 64
      const sharp = (q.steady ? 0.14 : 0) + (q.crisp ? 0.16 : 0),
        defines = {
          ...(sharp && !q.dof && !q.fringe && { SHARP: sharp.toFixed(2) }),
          ...(q.dof || q.fringe ? sharp && { SHARP: (sharp * 0.6).toFixed(3) } : {}),
          ...(q.fringe && { FRINGE: 1 }),
          ...(q.bloom && { BLOOM: 1 }),
          ...(q.flare && { FLARE: 1 }),
          ...(GRADES.indexOf(q.grade) > 0 && { GRADE: GRADES.indexOf(q.grade) }),
          ...(q.vignette && { EDGED: 1 }),
          ...(q.film && { GRAINY: 1 }),
        },
        key = JSON.stringify(defines)
      if (key !== told) {
        told = key
        last.m.defines = defines
        last.m.needsUpdate = true
      }
      draw(last, null, now)
    },
    // Only the dark corners, over what is on the screen already.
    corners(cam) {
      look(cam)
      gl.autoClear = false
      draw(corners, null)
      gl.autoClear = true
    },
  }
  return film
}
