// The tracks of the day, as worn.js lists them, and those that somebody has really left. They are drawn from above into three small pictures
// of the ground round you, each four times as wide as the one before it. That is only done when you have moved on, or when there are new
// ones, and for the biggest picture a part at a time. The ground in fresco.js then looks at two of them for each dot, however many tracks
// there are.
import * as THREE from 'three'
import { FIRST, LAST } from './conditions.js'
import { COMMON, mat, U, UV } from './paint.js'
import { BATCH, ROW } from './worn.js'
const WIDE = [48, 192, 768], // metres
  MANY = 1200, // rows that are drawn in one frame
  AHEAD = 0.12, // how far in front of you the middle of a picture is, as a part of its width
  SLACK = 0.1, // and how far that may be from where it ought to be
  TIDE = 8, // seconds from one look at what is new to the next
  OWN = 4096, // pieces of your own tracks that stay
  THEIRS = 6144, // and of those of the others
  PLAIN = [0.5, 0, 0, 1] // snow without a track

// One track across: two grooves, or one that is wide where somebody slid, and the snow that was pushed out of them. The answer is how
// bright it is, from -1 to 1, and how much of the ground it covers. A dot of the picture is wider than a groove, so it looks at a few places.
const ACROSS = `varying vec4 g;varying vec3 v;varying vec2 r,w;uniform float dot_;
 vec2 cut(float q){float m=(g.x+g.y)*.5,h=(g.y-g.x)*.5,x=g.x>.001?q-sign(q)*m:q,a=g.x>.001?abs(x)/h:abs(q)/g.y,d=(a-1.)*(g.x>.001?h:g.y),slid=smoothstep(.16,.4,g.y-g.x),light=dot(r,normalize(sun.xz+.0001));
  float in_=1.-smoothstep(-.012,.012,d),e=(d-.026)/.024,bank=exp(-e*e);float rough=(vn(vec2(q*34.,v.y*1.3))-.5)*slid;
  return vec2(in_*(mix(-.7,-.26,slid)-(a*sign(x))*light*.4*(1.-slid)+rough)+bank*(.4+.3*light*sign(x)),max(in_*mix(1.,.6,slid),bank*.7));}
 void main(){vec2 c=vec2(0.);for(int i=0;i<5;i++)c+=cut(v.x+(float(i)-2.)*.2*dot_)*.2;
  float a=c.y*g.z;ICE if(a<.004)discard;gl_FragColor=vec4(clamp(c.x/max(c.y,.01),-1.,1.)*.5+.5,1.,0.,a);}`
const strip = (cuts) => {
  const g = new THREE.InstancedBufferGeometry(),
    at = [],
    ix = []
  for (let i = 0; i <= cuts; i++) {
    at.push(i / cuts, -1, 0, i / cuts, 1, 0)
    if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2)
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  g.setIndex(ix)
  return g
}
export function wear(gl, tracks, home) {
  const u = { mid: { value: new THREE.Vector2() }, broad: { value: 1 }, dot_: { value: 1 } },
    // Skis leave less where it is ice now, which is worked out as in `snow` in paint.js.
    fragment = COMMON + ACROSS.replace('ICE', `float cold=textureLod(trk,${UV('w')},0.).${home ? 'a' : 'b'};a*=1.-.7*smoothstep(.3,.7,cold+.5-freeze)*smoothstep(.03,.15,cold);`),
    look = { u, p: { transparent: true, depthTest: false, depthWrite: false } },
    row = new THREE.InstancedInterleavedBuffer(new Float32Array(MANY * ROW), ROW, BATCH),
    scene = new THREE.Scene(),
    eye = new THREE.Camera(),
    shapes = [5, 2, 1].map(strip)
  row.setUsage(THREE.DynamicDrawUsage)
  for (const g of shapes) ['a0', 'a1', 'along_', 'hours', 'way'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(row, 4, i * 4)))
  const day = new THREE.Mesh(
    shapes[0],
    mat(
      `attribute vec4 a0,a1,along_,hours,way;uniform vec2 mid;uniform float broad,dot_;varying vec4 g;varying vec3 v;varying vec2 r,w;vec4 h,j;
   // How far beside the middle of the way they are: a line of their own, round which they turn.
   float beside(float s,float R){R=max(R,.4);float a=min(mix(.5,4.2,h.w*h.w),R*.45);a=((h.y*2.-1.)*R*.9+a*sin(s*6.2832/mix(20.,46.,h.z)+j.x*6.2832)+min(R*.25,2.2)*sin(s*.021+j.y*6.2832))/(R+.8);return a/pow(1.+a*a*a*a,.25)*(R+.8);}
   void main(){gl_Position=vec4(2.,2.,2.,1.);float k=hours.w+mod(float(gl_InstanceID),${BATCH}.);if(k>=way.x)return;h=h4(vec2(hours.z*1.37,k+.5));j=h4(vec2(k+17.3,hours.z*2.11));
   float t=position.x,s=mix(along_.x,along_.y,t),R=mix(along_.z,along_.w,t),made=${FIRST}+${(LAST - FIRST).toFixed(1)}*pow((k+h.x)/way.x,.8),now=mix(hours.x,hours.y,t);
   // It gets thinner towards its ends, and towards ground that was seen before it was made.
   float on=smoothstep(made,made+.05,now)*smoothstep(0.,4.,s-j.z*way.z)*smoothstep(0.,4.,way.y-j.w*way.z-s);
   float o=beside(s,R),e=(beside(s+.5,R)-beside(s-.5,R));vec2 n=normalize(mix(a0.zw,a1.zw,t)),f=vec2(n.y,-n.x),p=mix(a0.xy,a1.xy,t)+n*o;r=normalize(n-f*e);
   // Some are on a board, and some slide through their turns.
   float pull=abs(e)*step(.62,fract(h.x*7.7))*mix(.5,1.6,fract(j.x*5.3)),slid=clamp(pull,0.,1.);bool board=fract(j.y*9.1)<.28;
   g=board?vec4(0.,.1+.5*slid,on,0.):vec4(.13*(1.-smoothstep(.1,.45,slid)),.205+.45*slid,on,0.);g.xy*=mix(.6,1.,on);
   // The older ones have been skied over.
   g.z*=mix(1.,.6,clamp((now-made)/5.,0.,1.))*mix(.7,1.,fract(h.y*13.7));// Where there is none it has no width, but it stays in its place, because the next corner may be on it.
   float half_=on>0.?g.y+.09+dot_:0.;v=vec3(position.y*half_,s,0.);w=p+r*v.x;gl_Position=vec4((w-mid)/broad*2.,0.,1.);}`,
      fragment,
      look,
    ),
  )
  // What somebody has really left there. Your own come first.
  const real = strip(1),
    kept = new THREE.InstancedInterleavedBuffer(new Float32Array((OWN + THEIRS) * 12), 12)
  kept.setUsage(THREE.DynamicDrawUsage)
  ;['a0', 'a1', 'bands'].forEach((k, i) => real.setAttribute(k, new THREE.InterleavedBufferAttribute(kept, 4, i * 4)))
  const left = new THREE.Mesh(
    real,
    mat(
      `attribute vec4 a0,a1,bands;uniform vec2 mid;uniform float broad,dot_;varying vec4 g;varying vec3 v;varying vec2 r,w;void main(){gl_Position=vec4(2.,2.,2.,1.);if(bands.w<=0.)return;float t=position.x;vec4 a=mix(a0,a1,t);
   r=normalize(a.zw);g=vec4(mix(bands.xy,bands.zw,t),.95*length(a.zw),0.);v=vec3(position.y*(g.y+.09+dot_),dot(a.xy,vec2(r.y,-r.x)),0.);w=a.xy+r*v.x;gl_Position=vec4((w-mid)/broad*2.,0.,1.);}`,
      fragment,
      look,
    ),
  )
  for (const o of [day, left]) {
    o.frustumCulled = false
    scene.add(o)
  }
  left.renderOrder = 1

  let dots = 0,
    easel = null,
    work = null,
    fresh = false, // whether somebody has left something since the last look
    last = -1e9, // when that was
    hour = -1,
    had = 0 // how many ways there were
  const was = new THREE.Vector3(1e9, 0, 0),
    ahead = new THREE.Vector3(),
    counts = [0, 0],
    pictures = WIDE.map((broad, i) => ({ i, broad, mid: new THREE.Vector2(1e9, 0), want: new THREE.Vector2(), rt: null, stale: true })),
    target = () => {
      const t = new THREE.WebGLRenderTarget(dots, dots, { depthBuffer: false, format: THREE.RGFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
      t.texture.anisotropy = 3
      return t
    }
  // One part of a picture. The answer is whether it is done.
  function part() {
    const { p, n, rows } = work,
      from = work.from,
      many = Math.min(MANY, n - from),
      { autoClear } = gl,
      end = from + many >= n
    row.array.set(rows.subarray(from * ROW, (from + many) * ROW))
    row.clearUpdateRanges()
    row.addUpdateRange(0, many * ROW)
    row.needsUpdate = true
    day.geometry = shapes[p.i]
    day.geometry.instanceCount = many * BATCH
    day.visible = many > 0
    left.visible = end && real.instanceCount > 0
    u.mid.value.copy(work.mid)
    u.broad.value = p.broad
    u.dot_.value = p.broad / dots
    easel.texture.generateMipmaps = end
    gl.autoClear = false
    gl.setRenderTarget(easel)
    if (!from) {
      gl.state.buffers.color.setMask(true)
      gl.getContext().clearBufferfv(WebGL2RenderingContext.COLOR, 0, PLAIN)
    }
    gl.render(scene, eye)
    gl.setRenderTarget(null)
    gl.autoClear = autoClear
    work.from += many
    if (!end) return false
    ;[p.rt, easel] = [easel, p.rt || target()]
    p.mid.copy(work.mid)
    U['worn' + p.i].value = p.rt.texture
    U['wornAt' + p.i].value.set(p.mid.x, p.mid.y, 1 / p.broad, 0)
    work = null
    return true
  }
  function begin(p) {
    const { rows, n } = tracks.within(p.want.x, p.want.y, p.broad / 2)
    p.stale = false
    // The list is used again for the next picture, but not before this one is done.
    work = { p, rows, n, from: 0, mid: p.want.clone() }
  }
  return {
    // How many dots wide the pictures are. Without any, no old tracks are drawn.
    size(n) {
      if (n === dots) return
      dots = n
      this.again()
    },
    // The graphics card has lost them, or they have another size.
    again() {
      for (const p of pictures) {
        p.rt?.dispose()
        p.rt = null
        U['wornAt' + p.i].value.z = 0
      }
      easel?.dispose()
      easel = work = null
      was.x = 1e9
    },
    pictures,
    // Takes away everything that somebody has really left.
    wipe() {
      kept.array.fill(0)
      kept.clearUpdateRanges()
      kept.needsUpdate = fresh = true
      counts.fill(0)
      real.instanceCount = 0
    },
    // A piece of a track that stays, from one spot of tracks.js to the next one.
    keep(from, to, own) {
      const k = own ? 0 : 1,
        slot = own ? counts[0] % OWN : OWN + (counts[1] % THEIRS)
      counts[k]++
      // How plain it is follows from how deep it is, and is the length of the way across.
      const [a, b] = [from, to].map((s) => 0.3 + 0.7 * Math.min(1, s[6] / 0.03))
      kept.array.set([from[0], from[1], from[4] * a, from[5] * a, to[0], to[1], to[4] * b, to[5] * b, from[2], from[3], to[2], to[3]], slot * 12)
      kept.addUpdateRange(slot * 12, 12)
      kept.needsUpdate = fresh = true
      real.instanceCount = counts[1] ? OWN + Math.min(counts[1], THEIRS) : Math.min(counts[0], OWN)
    },
    // Called for every picture, before the ground is drawn. `now` counts the seconds that the game has been moving.
    draw(cam, now) {
      U.wornF.value = dots ? U.trkF.value : 0
      if (!dots) return
      const { x, z } = cam.position,
        h = U.trkH.value
      // It has snowed, or the clock has been put back.
      if (h < hour - 0.01) this.wipe()
      const anew = was.distanceTo(cam.position) > 60 || Math.abs(h - hour) > 0.05
      was.copy(cam.position)
      hour = h
      cam.getWorldDirection(ahead)
      if (anew || now - last > TIDE || had !== tracks.ways.length) {
        const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect)
        tracks.tide(cam.position, ahead.x, ahead.z, half, hour, anew)
        if (anew || had !== tracks.ways.length || fresh || hour < LAST + 0.2) for (const p of pictures) p.stale = true
        last = now
        had = tracks.ways.length
        fresh = false
      }
      easel ||= target()
      for (const p of pictures) {
        // It moves by whole dots, so that nobody sees that it has been drawn again.
        const cell = p.broad / dots
        p.want.set(x + ahead.x * AHEAD * p.broad, z + ahead.z * AHEAD * p.broad)
        p.off = Math.max(Math.abs(p.want.x - p.mid.x), Math.abs(p.want.y - p.mid.y)) / p.broad
        p.want.divideScalar(cell).round().multiplyScalar(cell)
      }
      if (anew) {
        work = null
        for (const p of pictures) for (begin(p); !part(); );
        return
      }
      // One that is being left cannot wait for one that takes long.
      const next = pictures.find((p) => p.off > SLACK) || pictures.find((p) => p.stale)
      if (!work && next) begin(next)
      if (work) part()
    },
  }
}
