// What you see on a wall when you are near it: planks, courses of stone, the slats of a shutter, and the rooms behind the windows. All of
// it is worked out for each dot of the picture, from where the dot is on the house. So it costs no corners, however much there is of it, and
// it is as sharp as you are near. A wall is one flat piece, and what it is made of is written on its corners.
import * as THREE from 'three'
export const DETAIL = {
  none: 0,
  planks: 1, // boards that lie along the piece, one above the next
  stone: 2,
  render: 3, // plaster, on a foot of stone
  window: 4,
  shutter: 5,
  timber: 6, // a beam, or anything else that is cut from one piece of wood
  door: 7,
  rail: 8, // the front of a balcony, with a pattern sawn out of its boards
  logs: 9, // the ends of split wood in a stack
  ice: 10,
  lantern: 11,
  snow: 12,
  flats: 13, // one storey of a block of flats, with as many windows as there is room for
  doors: 14, // the same behind a balcony, where the windows go down to the floor
  shops: 15, // and beside the street, with panes from wall to wall
}
// Writes on every corner of a piece what it is made of. `size` is how many metres wide and high it is, if where a dot lies between its
// edges matters. Such a piece has to be flat and upright, and to be made as `tile` makes one. `seed` tells one of its kind from the next.
export function mark(g, detail, size, seed = 0) {
  const p = g.attributes.position,
    a = new Float32Array(p.count * 4),
    s = new Float32Array(p.count * 2)
  let box
  if (size) {
    g.computeBoundingBox()
    box = g.boundingBox
  }
  for (let i = 0; i < p.count; i++) {
    a.set([DETAIL[detail], 0, 0, seed], i * 4)
    if (!size) continue
    a[i * 4 + 1] = (p.getX(i) - box.min.x) / size[0]
    a[i * 4 + 2] = (p.getY(i) - box.min.y) / size[1]
    s.set(size, i * 2)
  }
  g.brush ??= [1, 1, 0] // it needs no strokes
  g.setAttribute('mark', new THREE.BufferAttribute(a, 4))
  g.setAttribute('span', new THREE.BufferAttribute(s, 2))
  return g
}

// `lp` is where a dot is on the house, in metres, and `ln`, `lt` and `lv` are the way that it faces, the way that its wood runs, and the way
// from your eye to it, all as the house stands. `pane` is how far it is across its piece and up it, and how big the piece is. `kin` is what
// it is made of, a number of its own, whether somebody is at home, and how much sun it gets. `pool` is the way to it from the lantern.
export const FACADE_IN = 'varying vec3 lp,ln,lt,lv,pool;varying vec4 pane,kin;'
const D = Object.fromEntries(Object.entries(DETAIL).map(([k, v]) => [k, `kind==${v}`]))
export const FACADE = `${FACADE_IN}uniform sampler2D brush,nT;uniform float stars;uniform vec3 c_top,c_mid,c_low,c_shade,c_deep,c_lit;
float hz(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// A line at every whole number, 'w' to each side, whose edges are as soft as one dot is wide. It gets fainter once it is thinner than that.
float seam(float x,float w,float f){return (1.-smoothstep(w,w+f,.5-abs(fract(x)-.5)))*min(1.,2.6*w/f)*clamp(1.6-f*1.8,0.,1.);}
// The marks of the hairs of a brush, which runs along x.
float hair(vec2 p){vec2 k=vec2(.55,.62);return textureGrad(brush,fract(p)*k+vec2(.16,.19),dFdx(p)*k,dFdy(p)*k).r-.5;}
vec3 lamplit(vec3 a){return mix(a*mix(c_deep,vec3(.75),.35)*1.05,a*mix(vec3(1.),c_lit,.7)*1.06,kin.w);}
vec3 wooden(vec3 c,vec2 q,float a,float w){float near=1.-smoothstep(.01,.06,w);return c*(1.+.34*hair(vec2(q.x*.42+a*17.,q.y*4.3+a*5.))+near*.3*hair(vec2(q.x*.9+a*29.,q.y*13.)));}
// A window. You look through a hole in the wall, past its frame, into a room that is as deep as a real one.
// A window that is so and so big. The dot is at a, a dot covers px of it, on is whether the lamp is lit, and me tells it from the next window.
vec3 window(vec3 v,vec3 n,vec3 t,float night,vec2 size,vec2 a,vec2 px,float on,float me){
 vec2 go=vec2(dot(v,t),v.y)/max(.06,-dot(v,n));float w=max(px.x,px.y)*1.1;
 vec3 cream=lamplit(vec3(.95,.89,.81));const float IN=.13;vec2 g=a+go*IN;
 if(min(g.x,g.y)<0.||g.x>size.x||g.y>size.y){float z=min((go.x>0.?size.x-a.x:a.x)/max(1e-4,abs(go.x)),(go.y>0.?size.y-a.y:a.y)/max(1e-4,abs(go.y)))/IN;return cream*mix(.82,.55,z)*(g.y>size.y?.72:g.y<0.?1.12:.95);}
 vec2 e=min(g,size-g),m=abs(g-size*vec2(.5,.62));float edge=min(e.x,e.y),bars=min(m.x,g.y<size.y*.62?9.:m.y);if(size.x>2.)bars=min(bars,abs(m.x-size.x*.25));
 float frame=max(1.-smoothstep(.07,.07+w,edge),1.-smoothstep(.028,.028+w,min(m.y,bars)));
 // The room: its walls, a picture, the lamp that hangs from its ceiling, and curtains.
 vec2 lo=vec2(-.7,-.85),hi=size+vec2(.7,.45),h=hi-lo,o=g-lo;float back=3.1,tx=(go.x>0.?h.x-o.x:o.x)/max(1e-4,abs(go.x)),ty=(go.y>0.?h.y-o.y:o.y)/max(1e-4,abs(go.y)),z=min(back,min(tx,ty)),s=hz(vec2(me,2.)),r=hz(vec2(me,5.));
 vec2 at=o+go*z;vec3 paper=mix(mix(vec3(.80,.52,.32),vec3(.86,.70,.48),s),vec3(.62,.60,.50),step(.8,r)),wall=paper;
 if(z==ty)wall=go.y>0.?paper*1.05:vec3(.46,.28,.18);else{if(z==back){vec2 p=abs(at-vec2(h.x*(.3+.4*s),h.y*.58));if(p.x<.42&&p.y<.3)wall=p.x>.36||p.y>.24?vec3(.36,.2,.12):mix(vec3(.45,.62,.80),vec3(.95,.93,.9),step(.02,at.y-h.y*.58+.16*sin(at.x*7.)));}if(at.y<.95)wall*=.7+.1*step(.1,fract(at.x*3.3));}
 vec3 bulb=vec3(h.x*.5,h.y-.62,1.25);float far=length(vec3(at,z)-bulb);vec3 warm=wall*(.42+1.5/(1.+far*far*.8))*vec3(1.32,1.,.62);
 vec2 l=o+go*bulb.z-bulb.xy;float shade=smoothstep(.27,.2,length(l*vec2(1.,1.4)))*step(bulb.z,z);warm=mix(warm+vec3(.5,.3,.1)*exp(-dot(l,l)*5.),vec3(1.4,1.2,.82),shade);
 vec3 dim=wall*mix(c_shade*.62,c_deep*.5,night);vec3 room=mix(dim,warm*mix(.8,1.,night),on*mix(.85,1.,night));
 float side=min(g.x,size.x-g.x)/size.x,fall=.17+.06*sin(me*9.)+.05*(1.-g.y/size.y),hang=smoothstep(fall+w,fall,side)*step(.18,r);
 vec3 cloth=r>.72?vec3(.80,.26,.22):r>.45?vec3(.94,.88,.78):vec3(.45,.56,.44);room=mix(room,(on*mix(.45,.95,night)*vec3(1.2,.95,.7)+(1.-on*night)*mix(c_shade,c_lit,.4)*.7)*cloth*(.78+.22*sin(g.x*62.)),hang);
 // The sky and the slopes across the street, in the glass.
 vec3 u=reflect(v,n);float up=u.y+.07*sin(u.x*9.+u.z*5.)-.12,fr=.14+.62*pow(1.-clamp(-dot(v,n),0.,1.),3.);vec3 sky=mix(mix(c_mid,c_top,clamp(up*1.6,0.,1.)),c_lit*.85,smoothstep(.02,-.05,up));
 sky+=.35*c_lit*smoothstep(.03,.0,abs(fract((g.x+g.y*.7+dot(v,t)*.6)*.55)-.5)-.09)*(1.-night);room=mix(room,sky,fr*(1.-.75*on*night)*mix(1.,.6,night));
 room*=.72+.28*smoothstep(0.,.16,min(e.x-.07,size.y-g.y-.07));
 return mix(room,cream*(.86+.14*smoothstep(.0,.05,edge)),frame);}
// One storey of a block of flats. It has a window in every few metres of wall, however long the wall is, and each of them is a flat of its own.
vec3 flats(vec3 c,vec3 v,vec3 n,vec3 t,float night,int kind,float me){
 vec2 size=pane.zw,at=pane.xy*size,px=fwidth(at);float w=max(px.x,px.y),many=max(1.,floor(size.x/(${D.shops}?4.2:3.4)+.5)),bay=size.x/many,k=min(many-1.,floor(at.x/bay)),s=hz(vec2(k*1.7+me,me*3.1+7.));
 vec2 hole=${D.doors}?vec2(min(2.3,bay*.66),min(2.15,size.y-.5)):${D.shops}?vec2(bay-.5,min(2.3,size.y-.5)):vec2(min(s>.5?1.7:1.45,bay*.56),min(1.35,size.y-.9));vec2 a=vec2(at.x-k*bay-(bay-hole.x)*.5,at.y-(${D.flats}?.88:.12));
 vec2 e=min(a,hole-a);float in_=min(e.x,e.y);c*=1.-.16*smoothstep(.09,.03,abs(at.y-.03))*clamp(1.5-w*9.,0.,1.);if(in_<-.12)return c;
 float on=step(hz(vec2(k*2.3+me*5.,me+11.)),kin.z);if(in_<0.)return mix(c,a.y<0.?lamplit(vec3(.8,.79,.82)):c*.93,clamp(1.5-w*6.,0.,1.));return window(v,n,t,night,hole,a,px,on,me+k*1.37);}
vec4 facade(vec3 c){int kind=int(kin.x+.5);if(kind==0)return vec4(c,1.);
 vec3 n=normalize(ln),v=normalize(lv),t=lt-n*dot(lt,n);t=abs(n.y)>.9&&dot(t,t)<.1?vec3(1.,0.,0.):dot(t,t)<.1?normalize(vec3(-n.z,0.,n.x)):normalize(t);vec3 b=cross(n,t);if(b.y<-.01)b=-b;
 vec2 q=vec2(dot(lp,t),dot(lp,b)),fw=fwidth(q);float w=max(fw.x,fw.y),me=floor(kin.y*4.+.5)*.25,night=smoothstep(.04,.45,stars),alpha=1.;vec4 noise=texture2D(nT,q/14.+me*.37,2.5);vec3 bright=c;
 if(${D.planks}){const float H=.215;float r=q.y/H,row=floor(r),x=q.x/4.4+hz(vec2(row,3.7+me))*9.,f=fw.y/H,k=floor(x),a=hz(vec2(row,k+me)),e=hz(vec2(k,row+7.)),y=fract(r),seen=1.-smoothstep(.3,.9,f);
  c=wooden(c,q,a,w);c*=mix(1.,(.76+.44*a)*(1.+.11*kin.w*smoothstep(.3,.04,y)*(1.-y))*(1.-.24*smoothstep(.66,1.,y)),seen);c=mix(c,c*vec3(1.1,.94,.84),(e-.4)*seen);
  c*=1.-.62*max(seam(r+.012*(noise.w-.5),.028,f*1.2+.03),seam(x,.0016,fw.x/4.4*1.2+.0008)*seen);}
 else if(${D.timber}){c=wooden(c,q,me,w);c*=.9+.2*noise.z;}
 else if(${D.stone}||(${D.render}&&lp.y<.62+.16*noise.x)){const float H=.44;float r=q.y/H+.1*(noise.x-.5),row=floor(r),x=q.x/1.05+hz(vec2(row,9.+me))*7.,k=floor(x),a=hz(vec2(row,k)),e=hz(vec2(k+4.,row)),cut=.32+.36*e,p=fract(x),f=fw.y/H,g=fw.x/1.05;
  float two=step(cut,p),s=fract(a*7.3+two*.41),gap=max(seam(r,.045,f*1.2+.04),max(seam(x,.02,g*1.2+.02),(1.-smoothstep(.02,.04+g*1.2,abs(p-cut)))*clamp(1.6-g*2.,0.,1.)));
  vec3 rock=mix(vec3(.66,.64,.70),vec3(1.06,1.01,.98),s);if(!(${D.stone}))c=lamplit(vec3(.72,.68,.70));
  c*=mix(vec3(.86),rock,1.-smoothstep(.3,1.,f))*(.92+.2*(fract(r)-.3)*(1.-smoothstep(.2,.6,f)))*(1.+.3*hair(vec2(q.x*.7+s*13.,q.y*1.9+s*5.)));c=mix(c,c*vec3(.55,.53,.62),gap);}
 else if(${D.render}){c*=1.+.07*hair(vec2(q.x*.31+floor(q.y*2.2)*.37,q.y*2.2))+.07*hair(vec2(q.y*.5+q.x*.2,q.x*1.3))+.2*(noise.z-.5)+.12*(texture2D(nT,q/2.6).w-.5);c*=mix(vec3(.88,.87,.94),vec3(1.),smoothstep(.5,1.5,lp.y));}
 else if(${D.window}){vec2 a=pane.xy*pane.zw;return vec4(window(v,n,t,night,pane.zw,a,fwidth(a),kin.z,me),1.);}
 else if(kind>=${DETAIL.flats}){c*=1.+.05*hair(vec2(q.x*.31,q.y*2.2))+.12*(noise.z-.5);return vec4(flats(c,v,n,t,night,kind,me),1.);}
 else if(${D.shutter}){vec2 s=pane.zw,a=pane.xy*s,e=min(a,s-a);float edge=min(min(e.x,e.y),abs(a.y-s.y*.5)-.0),r=a.y/.066,f=fw.y/.066,slat=smoothstep(.055,.055+w,edge);
  c*=1.+.2*hair(vec2(q.y*.8,q.x*3.+me));c*=mix(1.06,mix(.86,.62+.5*fract(r),1.-smoothstep(.4,1.,f)),slat);c*=1.-.35*slat*(1.-smoothstep(.055,.085+w,edge));}
 else if(${D.door}){vec2 s=pane.zw,a=pane.xy*s;vec2 m=a-s*vec2(.5,.74);float glass=max(abs(m.x)-.24,abs(m.y)-.27),r=a.x/.15;c=wooden(c,vec2(a.y,a.x),hz(vec2(floor(r),3.)),w)*(.86+.2*hz(vec2(floor(r),8.)));c*=1.-.5*seam(r,.05,fw.x/.15*1.2+.03);
  c=mix(c,c*.62,1.-smoothstep(.035,.035+w,abs(glass-.03)));vec3 light=mix(c_shade*.6,vec3(1.15,.82,.42),kin.z*mix(.35,1.,night));c=mix(c,light*(1.-.5*(1.-smoothstep(.014,.014+w,min(abs(m.x),abs(m.y))))),1.-smoothstep(0.,w,glass));}
 else if(${D.rail}){vec2 s=pane.zw,a=pane.xy*s;const float B=.19;float r=a.x/B,k=floor(r+.5),f=fw.x/B,y=a.y-s.y*.5;vec2 p=vec2((r-k)*B,y);
  // The boards stand side by side, and a heart is sawn out where two of them meet, between two small notches.
  vec2 u=vec2(abs(p.x),p.y+.03)*9.5;float heart=length(vec2(u.x*1.02,u.y*1.05-.62*sqrt(u.x+.001)))-.62,notch=(abs(p.x)+abs(abs(y)-s.y*.34)*.55-.032)*9.5,hole=min(heart,notch)/9.5,slit=.006-abs(p.x);
  float open=max(1.-smoothstep(-w*.6,w*.6,hole),smoothstep(-w*.6,w*.6,slit)),fine=1.-smoothstep(.25,.8,f);float id=hz(vec2(floor(r),me));
  c=wooden(c,vec2(a.y,a.x),id,w)*mix(1.,.8+.36*id,fine)*(1.-.3*fine*smoothstep(.03,.0,hole));alpha=1.-open*fine;c*=mix(.86,1.,fine);if(alpha<.12)discard;}
 else if(${D.logs}){vec2 a=pane.xy*pane.zw/.155;a.y*=1.1547;float row=floor(a.y);a.x+=.5*mod(row,2.);vec2 k=vec2(floor(a.x),row),p=fract(a)-.5;float s=hz(k),z=hz(k+31.),f=fw.x/.155,d=length((p+.12*vec2(s-.5,z-.5))*vec2(1.,.94))*(1.+.12*sin(atan(p.y,p.x)*3.+s*20.)),R=.40+.09*z;
  vec3 end=mix(vec3(.80,.60,.40),vec3(.93,.77,.56),s)*(.9+.1*sin(d*46.)*(1.-smoothstep(.05,.2,f)))*(1.-.12*step(.7,z)*step(abs(p.x+p.y*.3),.03));end=mix(end,vec3(.42,.28,.22),smoothstep(R-.09,R-.05,d));
  c=mix(lamplit(mix(end,vec3(.14,.09,.12),smoothstep(R,R+.05+f,d))),lamplit(vec3(.62,.45,.33)),smoothstep(.35,1.,f));}
 else if(${D.ice}){float e=1.-abs(dot(v,n));c=mix(mix(c_shade,c_lit,.35+.4*kin.w),mix(c_mid,c_lit,.8),e*e);alpha=1.;}
 else if(${D.lantern})c=mix(lamplit(vec3(.72,.66,.52)),vec3(1.25,1.02,.62),kin.z*night);
 else if(${D.snow}){float a=hair(q*vec2(.7,1.7)+noise.xy*.6)+.6*hair(q.yx*vec2(.5,1.1)+7.3+noise.zw*.5);c*=1.+.12*a;}
 // The lantern beside the door lights what is near it.
 if(kin.z>0.&&night>0.&&!(${D.lantern})&&!(${D.ice})){float d=dot(pool,pool);c+=(bright*vec3(3.6,2.3,.55)+vec3(.12,.07,.0))*kin.z*night*exp(-sqrt(d+.04)*1.15)*.55*(c/max(bright,vec3(.02)));}
 return vec4(c,alpha);}`
