// Holds the picture still. A stroke or a bough that is thinner than a dot falls on one dot in this picture and on another one in the next,
// and a wood full of them glitters as you ski towards it. Here every picture is drawn a part of a dot to the side of the last one, and
// then mixed with the ones before it, each spot with what was seen of the same place in the world. So every dot gets to see all of what
// it covers. quality.js says who has it.
import * as THREE from 'three'

const NEW = 0.12, // how much of the newest picture there is in what is shown
  CALM = 0.35, // how much of that is left where hardly anything moves. The places come round every eight pictures, and the edge of a mountain would tremble with them.
  PLACES = 8, // how many different parts of a dot the pictures are drawn at
  FAR = 25 // metres. Whoever goes further than that between two pictures has been carried off, and nothing of the last one is of use.
// Numbers from 0 to 1 that are spread evenly, whatever their base.
const spread = (i, base) => {
  let f = 1,
    r = 0
  for (; i > 0; i = Math.floor(i / base)) r += (f /= base) * (i % base)
  return r
}
// Where the picture is drawn, in dots to each side of its middle.
export const places = Array.from({ length: PLACES }, (_, i) => [spread(i + 1, 2) - 0.5, spread(i + 1, 3) - 0.5])

const MIX = `precision highp float;uniform sampler2D now,before;uniform highp sampler2D depth;uniform mat4 back,here;uniform vec4 who;uniform float fresh;varying vec2 v;
vec3 apart(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 whole(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
// The last picture between its dots, without the blur that a plain look would add each time.
vec3 sharp(vec2 p){vec2 size=vec2(textureSize(before,0)),q=p*size,m=floor(q-.5)+.5,f=q-m,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),c=f*(.5+f*(2.-1.5*f)),d=f*f*(-.5+.5*f),w=b+c,x0=(m-1.)/size,x1=(m+c/w)/size,x2=(m+2.)/size;
 vec4 s=vec4(texture2D(before,vec2(x1.x,x0.y)).rgb,1.)*w.x*a.y+vec4(texture2D(before,vec2(x0.x,x1.y)).rgb,1.)*a.x*w.y+vec4(texture2D(before,x1).rgb,1.)*w.x*w.y+vec4(texture2D(before,vec2(x2.x,x1.y)).rgb,1.)*d.x*w.y+vec4(texture2D(before,vec2(x1.x,x2.y)).rgb,1.)*w.x*d.y;return max(vec3(0.),s.rgb/s.a);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy),most=textureSize(now,0)-1;vec3 c=texelFetch(now,i,0).rgb;
 // How the colours differ round here, and what is nearest. The edge of a thing goes along with the thing.
 vec3 sum=vec3(0.),squares=sum;float z=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 k=clamp(i+ivec2(x,y),ivec2(0),most);vec3 a=apart(texelFetch(now,k,0).rgb);sum+=a;squares+=a*a;z=min(z,texelFetch(depth,k,0).r);}
 vec4 p=back*vec4(vec3(v,z)*2.-1.,1.);vec2 q=p.xy/p.w*.5+.5;
 if(fresh>=1.||p.w<=0.||min(q.x,q.y)<0.||max(q.x,q.y)>1.){gl_FragColor=vec4(c,1.);return;}
 // Far away nothing moves by more than a part of a dot, and there is time to look at it for longer.
 float still=smoothstep(2.,.25,length((q-v)*vec2(textureSize(now,0))));
 // Whatever could not be a mixture of the colours that are here now was something else, such as a skier who has gone on.
 vec3 mid=sum/9.,room=sqrt(max(vec3(0.),squares/9.-mid*mid))*mix(1.25,1.7,still)+.004,old=apart(sharp(q))-mid,over=abs(old)/room;old=mid+old/max(1.,max(over.x,max(over.y,over.z)));
 // Whoever the camera goes along with moves over the snow, and so does their shadow. There the newest picture counts for more.
 vec4 w=here*vec4(vec3(v,z)*2.-1.,1.);float near=who.w*smoothstep(6.,3.,distance(w.xyz/w.w,who.xyz));
 gl_FragColor=vec4(mix(whole(old),c,mix(fresh*mix(1.,${CALM},still),.55,near)),1.);}`
// Mixing makes the picture a little soft, and this takes that away again. No dot gets brighter or darker than those round it.
const SHOW = `precision highp float;uniform sampler2D now;vec3 dot_(int x,int y){return texelFetch(now,clamp(ivec2(gl_FragCoord.xy)+ivec2(x,y),ivec2(0),textureSize(now,0)-1),0).rgb;}
void main(){vec3 c=dot_(0,0),a=dot_(1,0),b=dot_(-1,0),d=dot_(0,1),e=dot_(0,-1);gl_FragColor=vec4(clamp(c+(c*4.-a-b-d-e)*.14,min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e)))),1.);}`

export function steady(gl) {
  const eye = new THREE.Camera(),
    size = new THREE.Vector2(),
    [last, view, back, here] = Array.from({ length: 4 }, () => new THREE.Matrix4()),
    at = new THREE.Vector3(),
    was = new THREE.Vector3(), // where they were in the last picture
    kept = new THREE.Matrix4(), // how the camera sees when nothing is moved to the side
    keptBack = new THREE.Matrix4(),
    plate = (fragmentShader, uniforms) => {
      const scene = new THREE.Scene(),
        o = new THREE.Mesh(
          new THREE.PlaneGeometry(2, 2),
          new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', depthTest: false, depthWrite: false }),
        )
      o.frustumCulled = false
      scene.add(o)
      return scene
    },
    u = { now: { value: null }, before: { value: null }, depth: { value: null }, back: { value: back }, here: { value: here }, who: { value: new THREE.Vector4() }, fresh: { value: 1 } },
    shown = { now: { value: null } },
    mix = plate(MIX, u),
    show = plate(SHOW, shown)
  let drawn = null, // the picture as it is drawn
    pair = null, // the mixtures: the last one, and the one before it
    n = 0,
    known = false // whether the last one can be used
  const drop = () => {
    drawn?.depthTexture.dispose()
    for (const t of [drawn, ...(pair || [])]) t?.dispose()
    drawn = pair = null
    known = false
  }
  const make = (w, h) => {
    drop()
    drawn = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) })
    drawn.texture.minFilter = drawn.texture.magFilter = THREE.NearestFilter
    // Bytes would be too coarse to add so little of each picture.
    pair = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }))
  }
  return {
    drop,
    // `me` is where the skier is that the camera goes along with.
    draw(scene, cam, me) {
      gl.getDrawingBufferSize(size)
      if (drawn?.width !== size.x || drawn.height !== size.y) make(size.x, size.y)
      if (at.distanceTo(cam.position) > FAR) known = false
      at.copy(cam.position)
      kept.copy(cam.projectionMatrix)
      keptBack.copy(cam.projectionMatrixInverse)
      view.multiplyMatrices(kept, cam.matrixWorldInverse)
      const [x, y] = places[(n = (n + 1) % PLACES)],
        { elements: e } = cam.projectionMatrix
      e[8] += (2 * x) / size.x
      e[9] += (2 * y) / size.y
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
      gl.setRenderTarget(drawn)
      gl.render(scene, cam)
      cam.projectionMatrix.copy(kept)
      cam.projectionMatrixInverse.copy(keptBack)
      // From a spot of this picture to the place in the world, and from there to where it was in the last one.
      back.copy(view).invert().premultiply(last)
      last.copy(view)
      // The place of a spot as seen from the camera, because a place on the map is a number too big to be exact.
      here.copy(cam.matrixWorld).setPosition(0, 0, 0).multiply(cam.projectionMatrixInverse)
      u.who.value.set(me.x - at.x, me.y - at.y, me.z - at.z, Math.min(1, was.distanceTo(me) / 0.05))
      was.copy(me)
      u.now.value = drawn.texture
      u.depth.value = drawn.depthTexture
      u.before.value = pair[0].texture
      u.fresh.value = known ? NEW : 1
      gl.setRenderTarget(pair[1])
      gl.render(mix, eye)
      gl.setRenderTarget(null)
      pair.reverse()
      shown.now.value = pair[0].texture
      gl.render(show, eye)
      known = true
    },
  }
}
