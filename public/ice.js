// Clear ice, for fresco.js to lay over the ground wherever that is frozen. The colour of the ground is what you see through it, so shadows and
// the lamps of the night come through as well. The thicker the ice, the darker it gets, and a little bluer. Cracks go down into it like panes, so they are
// looked up at a few depths along the way that your eye takes in there, and slide past each other as you move. On top lie the sky and the sun.
import * as THREE from 'three'

const WIDE = 7, // metres until the picture of the cracks begins again
  DOTS = 512,
  CELLS = 6 // big pieces along each side of it
const f1 = (n) => (Number.isInteger(n) ? `${n}.` : `${n}`)

// How the ground leans and how much sun it has, and the way there from your eye.
export const LEAN = `
#ifdef ICE
varying vec3 lean;varying highp vec3 to;
#endif
`
// `icy` is how much of it is ice, `p` the place on the map, and `own` a number of the stroke that lies there, from -.5 to .5.
export const ICE = `varying vec3 lean;varying highp vec3 to;uniform sampler2D frozen;uniform highp vec3 c_sun;
vec3 iced(vec3 c,float icy,highp vec2 p,float own){
 highp float away=length(to);highp vec3 v=to/away;vec3 n=vec3(lean.x,sqrt(max(.02,1.-dot(lean.xy,lean.xy))),lean.y);float steep=clamp(-dot(v,n),.02,1.),near=smoothstep(70.,15.,away);
 vec4 big=texture2D(nT,p/37.);
 // The way of your eye in the ice, for each metre that it goes down.
 vec3 r=refract(v,n,.763);highp vec2 go=r.xz/max(.4,-dot(r,n));highp vec2 q=p+(big.xy-.5)*.7;
 // It is thin at its rims, where the snow shines through.
 float thick=smoothstep(.25,1.,icy)*(.45+.9*smoothstep(.3,.7,big.z));
 vec4 a=texture2D(frozen,q/${f1(WIDE)}),b=texture2D(frozen,(q+go*.05)/${f1(WIDE)},1.5),d=texture2D(frozen,(q+go*.12)/${f1(WIDE)},2.5),e=texture2D(frozen,(q.yx+go.yx*.5)/${f1(WIDE * 1.7)});
 // Further down a pane gets soft, so that the looks at it run into each other.
 float panes=a.r*.55+b.r*.4+d.r*.35,fine=a.g*.3*smoothstep(.45,.65,big.w),milk=e.b*.55+d.a*.7*near,light=dot(c,vec3(.3,.55,.15));
 vec3 body=c*exp(-thick*vec3(.5,.45,.39)*(1.+.35*e.b));body=mix(body,vec3(light)*vec3(.88,.99,1.04),milk*.4);
 body=mix(body,min(vec3(1.),light*vec3(1.15,1.21,1.24)+.02),min(.62,panes*.6+fine));
 // The top of it is almost flat. Each stroke tilts a little its own way, so the sky lies in it as if it were painted.
 vec3 m=normalize(n+vec3(big.x-.5,0.,big.y-.5)*.16+vec3(own,0.,-own)*.05),s=reflect(v,m);s.y=max(s.y,.02);s=normalize(s);
 float f=1.-steep,skin=(.05+.75*f*f*f*f)*(1.-.5*panes);
 body=mix(body,heaven(vec2(atan(s.x,s.z),s.y)).rgb,skin);
 float hit=max(0.,dot(s,sun));hit*=hit;hit*=hit;hit*=hit;hit*=hit;float wide=hit*hit*hit;hit=wide*wide;hit*=hit;hit*=hit;
 body+=c_sun*lean.z*(wide*.22+hit*.9);
 return mix(c,body,smoothstep(.02,.6,icy));}`

// What is in the ice, seen from above, so that it can be laid beside itself without a seam: the big cracks, the fine ones between them, milky
// clouds, and bubbles. The card draws it once.
const DRAWN = `precision highp float;varying vec2 v;
vec4 h4(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
vec4 dice(vec2 i,float n,float own){return h4(mod(i,n)+own);}
float soft(vec2 p,float n,float own){p*=n;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dice(i,n,own).x,dice(i+vec2(1,0),n,own).x,f.x),mix(dice(i+vec2(0,1),n,own).x,dice(i+vec2(1,1),n,own).x,f.x),f.y);}
// How far it is to the nearest edge between two pieces, and a number of that edge.
vec2 edge(vec2 p,float n,float own){p*=n;vec2 i=floor(p),f=fract(p),A=vec2(0.),B;float least=9.;
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+dice(i+g,n,own).xy-f;float d=dot(r,r);if(d<least){least=d;A=r;B=g;}}
 float d=9.,who=0.;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 g=B+vec2(x,y),r=g+dice(i+g,n,own).xy-f;if(dot(r-A,r-A)>1e-5){float k=dot(.5*(A+r),normalize(r-A));if(k<d){d=k;who=fract(dice(i+g,n,own).z+dice(i+B,n,own).z);}}}
 return vec2(d/n,who);}
void main(){vec2 bend=vec2(soft(v,9.,3.),soft(v,9.,17.))-.5,curl=vec2(soft(v,31.,5.),soft(v,31.,29.))-.5,p=v+bend*.05+curl*.008;
 vec2 a=edge(p,${f1(CELLS)},41.),b=edge(p+curl*.01,${f1(CELLS * 3)},87.);
 // Not every edge has cracked, or it would look like a net.
 float wide=.0004+.0024*soft(v,14.,7.),big=smoothstep(wide*2.2,wide*.4,a.x)*step(.58,a.y),halo=.28*smoothstep(.02,0.,a.x)*step(.58,a.y);
 float fine=smoothstep(.0024,.0005,b.x)*step(.62,b.y)*smoothstep(.35,.6,soft(v,5.,63.));
 float milk=smoothstep(.42,.8,soft(p,7.,11.)*.55+soft(p,19.,13.)*.3+soft(p,47.,19.)*.15);
 vec2 q=v*56.,i=floor(q);vec4 h=dice(i,56.,71.);float r=.07+.2*h.z*h.z,o=length(fract(q)-.3-.4*h.xy),bubble=smoothstep(r,r*.7,o)*(.5+.5*smoothstep(r*.3,r,o))*step(.66,h.w*.6+.4*soft(v,6.,23.));
 gl_FragColor=vec4(max(big,halo),fine,milk,bubble);}`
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
