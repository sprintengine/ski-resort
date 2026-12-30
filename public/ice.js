// Ice as it lies on a run: snow that has melted, frozen again and been scraped smooth by many edges. It is white and nobody can see into it. `snow` in
// paint.js gives it its colour, and fresco.js lays this over it: a hard shine towards the sun, broken by low ripples, a little of the sky where
// you see it from low down, and the fine scratches that edges leave.
import * as THREE from 'three'

const WIDE = 9, // metres until the picture of the scratches begins again
  DOTS = 512
const f1 = (n) => (Number.isInteger(n) ? `${n}.` : `${n}`)

// How the ground leans and how much sun it has, and the way there from your eye.
export const LEAN = `
#ifdef ICE
varying vec3 lean;varying highp vec3 to;
#endif
`
// `icy` is how much of it is ice, `p` the place on the map, and `own` a number of the stroke that lies there, from -.5 to .5.
export const ICE = `varying vec3 lean;varying highp vec3 to;uniform sampler2D frozen;uniform highp vec3 c_sun,c_top;
vec3 iced(vec3 c,float icy,highp vec2 p,float own){
 highp float away=length(to);highp vec3 v=to/away;vec3 n=vec3(lean.x,sqrt(max(.02,1.-dot(lean.xy,lean.xy))),lean.y);float near=smoothstep(60.,12.,away);
 vec4 big=texture2D(nT,p/37.),a=texture2D(frozen,p/${f1(WIDE)}),b=texture2D(frozen,p.yx/${f1(WIDE * 1.63)}+.37);
 // The scratches are a little darker than the ice, with a bright rim of loose snow in some of them. There are more of them in some places than in others.
 float cut=max(a.r*smoothstep(.35,.6,big.w),b.r*smoothstep(.65,.4,big.w))*near,dust=max(a.g,b.g)*near;
 vec3 body=c*(1.-cut*vec3(.2,.14,.07));body=mix(body,c_lit*(.55+.45*lean.z),dust*.35*lean.z);
 // The ripples and each stroke tilt it a little their own way, so the light lies on it in broad, broken streaks.
 vec3 m=normalize(n+vec3(big.x-.5,0.,big.y-.5)*.3+vec3(a.b-.5,0.,b.b-.5)*.4*near+vec3(own,0.,-own)*.12),s=reflect(v,m);
 float f=1.-max(.02,-dot(v,m));body=mix(body,mix(c_top,c_lit,.6),.42*f*f*f*smoothstep(.35,.6,big.z*.6+a.b*.4));
 float hit=max(0.,dot(s,sun)),wide=pow(hit,9.),tight=pow(hit,60.),lies=smoothstep(.36,.6,big.x*.45+a.b*.3+b.b*.25+own*.2);
 body+=c_sun*lean.z*(1.-.6*cut)*(wide*(.03+.09*lies)+tight*(.04+.3*lies));
 return mix(c,body,icy);}`

// The scratches, seen from above, so that they can be laid beside themselves without a seam. Each is a piece of a big circle, as a turn
// leaves it: the thin cut, the loose snow beside it, and in the third number how the ice is rippled. The card draws it once.
const DRAWN = `precision highp float;varying vec2 v;
vec4 h4(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
float soft(vec2 p,float n,float own){p*=n;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h4(mod(i,n)+own).x,h4(mod(i+vec2(1,0),n)+own).x,f.x),mix(h4(mod(i+vec2(0,1),n)+own).x,h4(mod(i+vec2(1,1),n)+own).x,f.x),f.y);}
void main(){float cut=0.,dust=0.;
 for(int i=0;i<34;i++){vec4 r=h4(vec2(float(i)*3.7+1.,9.)),k=h4(vec2(float(i)*5.3+2.,31.));float a=r.z*6.2832,R=mix(.7,2.4,k.x*k.x);vec2 n=vec2(cos(a),sin(a)),q=fract(v-r.xy+.5)-.5,o=q+n*R;
  float d=length(o)-R,l=dot(q,vec2(-n.y,n.x)),ends=mix(.14,.44,k.y),on=smoothstep(ends,ends*.35,abs(l))*smoothstep(.49,.4,max(abs(q.x),abs(q.y)))*mix(.35,1.,k.z)*(.55+.45*soft(v,23.,float(i)));
  cut=max(cut,on*smoothstep(.0032,.0008,abs(d)));dust=max(dust,on*step(.5,k.w)*smoothstep(.007,0.,abs(d-.005))*soft(v,61.,5.));}
 float ripple=soft(v,9.,11.)*.5+soft(v,23.,13.)*.3+soft(v,53.,19.)*.2;
 gl_FragColor=vec4(cut,dust,ripple,1.);}`
export function sheet(gl) {
  const made = new THREE.WebGLRenderTarget(DOTS, DOTS, { depthBuffer: false, generateMipmaps: true }),
    t = made.texture,
    scene = new THREE.Scene(),
    m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: DRAWN, depthTest: false }),
    o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = 8
  o.frustumCulled = false
  scene.add(o)
  gl.setRenderTarget(made)
  gl.render(scene, new THREE.Camera())
  gl.setRenderTarget(null)
  o.geometry.dispose()
  m.dispose()
  return made
}
