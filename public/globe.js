// The globe that you choose a mountain from. The places where you can ski shimmer on it. You turn it, come near to a region such as
// the Alps, and go down to a mountain, which model.js shows. regions.js says which places share a name from far away, spread.js finds room for the
// names, and earth.js reads the heights. The earth is only painted afresh when the globe
// moves. While it stands still there is one picture of it, and only the shimmer is drawn over that, so it does not warm a laptop.
// The ground is made of triangles that are hardly bigger than a dot of the screen, and a graphics card works out the paint several times for
// each dot where so many of them meet. That is lost on a globe that moves. So then it first only notes which spot of the ground lies under each dot,
// and paints each dot once afterwards. The picture of the globe at rest has the finer edges of the other way.
import * as THREE from 'three'
import { AREAS } from './areas.js'
import { dabs, LONG } from './dabs.js'
import { away as offMap, compass, lonLat, spot, squared, STEEP, TALL } from './earth.js'
import { drawn } from './glyphs.js'
import { dots, hand, model } from './model.js'
import { pad, rolled } from './pads.js'
import { explored, percent, total } from './mode.js'
import { facts, lastTime, more, titles } from './picker.js'
import { continents, land, regions } from './regions.js'
import { bristles, sample, THICK } from './relief.js'
import { grow, spread, touch } from './spread.js'
import { signed } from './buttons.js'
import { EXPLORE, fill as filled, GLOBE } from './text.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, v) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  ease = (rate, dt) => 1 - Math.exp(-rate * dt),
  soft = (t) => t * t * t * (t * (t * 6 - 15) + 10),
  dive = (t) => t * t * (1.5 - 0.5 * t), // the same, but it is still going at the end, half as fast again as on average
  turned = (d) => ((((d + 180) % 360) + 360) % 360) - 180, // the short way round
  rad = Math.PI / 180
const FOV = 26,
  EUROPE = [3, 44], // what you look at first
  NEAR = 0.56, // from here on there is a way back to the whole globe
  FAR_TALL = 0.044, // how far a mountain of 4000 metres stands out of the globe, as a part of its radius: 70 times as high as it is
  NEAR_TALL = 0.0105, // and 17 times when you are near
  CLOSEST = 1.18, // to a place that stands alone
  CLOSER = 0.25, // and to one in a region, further than where all of the region can be seen
  HELD = 6, // finer maps that the graphics card keeps
  SPARKS = 44, // round each place
  SHIMMER = 1000 / 24, // milliseconds between two pictures while only the shimmer moves
  SMOOTH = THICK ? 0 : 9, // and the least while the globe turns. A phone with 120 pictures a second gets half of them, and a computer gets all that its screen can show.
  REST = 120, // milliseconds that it has to stand still before it is painted with the finer edges, so that this does not come between two turns of a wheel
  DIVE = 1.3 // seconds from the globe to a mountain
const SHOWN = AREAS.filter((a) => !a.hidden),
  // Mountains that are so close together that they share one name from far away. The others stand alone.
  GROUPS = regions(SHOWN)

/* ---------- the paint ---------- */
const WAYS = 8, // that strokes can lie in, half a turn in all
  DOTS = 256, // along each side of the picture of the strokes
  WIDE = 88, // dots of the screen that this picture covers, and somewhat more where they are small. A stroke is a quarter as long.
  LOOKS = THICK ? 4 : 2, // a small screen has smaller dots, so there nobody sees the difference
  MELT = 0.15, // how much of the way to twice the size a stroke takes to become a big one
  EDGE = 0.7, // degrees over which a finer map goes over into the map of the world
  f1 = (n) => (Number.isInteger(n) ? `${n}.` : `${n}`)
// Where things are on the ball, and what the maps say of a place. A finer map lies over that of the world, and has no edge that could be seen.
const LAND = `
uniform highp sampler2D worldH;uniform highp sampler2D worldA;uniform highp sampler2D partH;uniform highp sampler2D partA;uniform highp vec4 part;uniform highp vec2 cells;uniform float tall,rough,there;
const float PI=3.14159265;
vec3 ballAt(vec2 l){return vec3(cos(l.y)*sin(l.x),sin(l.y),cos(l.y)*cos(l.x));}
vec2 lonLat(vec3 p){return vec2(atan(p.x,p.z),asin(clamp(p.y,-1.,1.)));}
vec2 onWorld(vec2 l){return vec2(l.x/(2.*PI)+.5,.5-l.y/PI);}
vec2 onPart(vec2 l){return vec2((l.x-part.x)/(part.y-part.x),(part.w-l.y)/(part.w-part.z));}
float mine(vec2 l){vec2 a=min(l-part.xz,part.yw-l)/${f1(EDGE * rad)};return smoothstep(0.,1.,min(a.x,a.y));}
// px is how much of the ball one dot covers. A map that has only just come is not quite there yet, which is what the number of that name says.
float high(vec2 l,float px){
  float k=0.,h=0.;
#ifdef PART
  k=mine(l)*there;if(k>0.)h=textureLod(partH,onPart(l),max(0.,log2(px*cells.y))).r;
#endif
  return k<1.?mix(textureLod(worldH,onWorld(l),max(0.,log2(px*cells.x))).r,h,k):h;}
vec4 about(vec2 l,float px){
  float k=0.;vec4 a=vec4(0.);
#ifdef PART
  k=mine(l)*there;if(k>0.)a=textureLod(partA,onPart(l),max(0.,log2(px*cells.y)));
#endif
  return k<1.?mix(textureLod(worldA,onWorld(l),max(0.,log2(px*cells.x))),a,k):a;}
// The mountains keep their shape, but a massif counts for more than the single needles on it.
float raised(vec2 l,float px){return mix(high(l,px),high(l,max(px,.0011)),.5);}
// How steep the ground is there, as it is shown.
vec2 slope(vec4 a){vec2 s=a.xy*2.-1.;return s/max(vec2(.03),1.-abs(s))*${f1(STEEP)}*tall;}
`
const GROUND = `${LAND}uniform vec3 eye;uniform float foc,gone;attribute vec4 tile;uniform float step_;varying highp vec3 p;varying vec3 flow;varying float far;
void main(){
  vec2 l=(tile.xy+position.xy*tile.zw)*PI/180.;p=ballAt(l);
  float up=raised(l,step_)*tall;vec3 at=p*(1.+up);far=distance(at,eye);
  // Paint runs down the slopes. On the plains and over the water it lies in long soft curves.
  // Which way they run must not hang on how far off this very spot is, or they would swing round while the globe turns.
  float c=cos(l.y),px=max(step_,gone/foc*14.);vec3 east=vec3(cos(l.x),0.,-sin(l.x)),north=cross(p,east);
  vec2 s=slope(about(l,px));float a=.55*sin(l.x*3.1+1.7*sin(l.y*4.3))+.4*sin(l.y*9.+l.x*2.);
  vec2 way=mix(vec2(cos(a),sin(a)),normalize(s+1e-5),smoothstep(.06,.3,length(s)));if(dot(way,vec2(.8,-.6))<0.)way=-way;
  flow=east*way.x+north*way.y;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`
// What is not painted because a finer map lies there, or because the finer map has come to its end.
const CUT = `
#ifdef PART
  if(mine(l)<=0.)discard;
#else
  // Here lies a finer map. Only those that can be seen are looked through.
  for(int i=0;i<many;i++){vec2 a=min(l-boxes[i].xz,boxes[i].yw-l);if(min(a.x,a.y)>${f1(EDGE * rad * 0.12)})discard;}
#endif
`
// Notes the spot of the ground under each dot, how far off it is, which way the paint runs there, and the number of the map.
const NOTE = `precision highp float;${LAND}uniform vec4 boxes[BOXES];uniform int many;uniform float own;varying highp vec3 p;varying vec3 flow;varying float far;
layout(location=0) out highp vec4 where;layout(location=1) out highp vec4 how;
void main(){vec2 l=lonLat(normalize(p));${CUT}where=vec4(p,far);how=vec4(flow,own);}`
// Six sheets of canvas lie round the ball, as on a cube. Where two of them meet, one gives way to the other stroke by stroke. In the same
// way the strokes become twice as big when you go away, so there are always as many of them on the screen, and none of them slides about.
const EARTH = `precision highp float;${LAND}uniform mediump sampler2DArray dabs;uniform sampler2D colours;uniform vec3 sun,eye;uniform float foc,near,fine,coarse;uniform vec4 boxes[BOXES];uniform int many,looks;
#ifdef NOTED
uniform highp sampler2D where;uniform highp sampler2D how;vec3 flow;float far;
vec3 noted(ivec2 at){return normalize(texelFetch(where,clamp(at,ivec2(0),textureSize(where,0)-1),0).xyz+1e-9);}
// How the ground goes on from one dot to the next. At the edge of a mountain only one of its two sides belongs to it, which is the nearer one.
vec3 step_(vec3 q,ivec2 at,ivec2 to){vec3 a=noted(at+to)-q,b=q-noted(at-to);return dot(a,a)<dot(b,b)?a:b;}
#else
varying highp vec3 p;varying vec3 flow;varying float far;
#endif
vec2 sheet(vec3 q,int f){vec3 v=f==0?q.yzx:f==1?q.zxy:q;return atan(v.xy/v.z);}
vec3 ball(vec2 s,int f,float side){vec3 v=normalize(vec3(tan(s),1.))*side;return f==0?v.zxy:f==1?v.yzx:v;}
const vec3 LIT=vec3(1.,.945,.88),WARM=vec3(1.,.70,.53),SHADE=vec3(.56,.55,.90),DEEP=vec3(.27,.25,.62);
vec3 sea(vec2 l,float r){
  float d=textureLod(colours,vec2(l.x/(2.*PI)+.5,.75-l.y/PI*.49),0.).r;
  vec3 c=mix(vec3(.36,.56,.80),vec3(.20,.34,.68),smoothstep(.06,.34,d));c=mix(c,vec3(.115,.16,.47),smoothstep(.32,.74,d));c=mix(c,vec3(.085,.105,.37),smoothstep(.74,.95,d));
  return c*(1.+(r-.5)*.2);}
// What is painted at a place, and the light on it. Every look at a map says how fine it has to be, because the card would only see the leap
// from one stroke to the next. r is a number of the stroke's own.
vec3 paint(vec3 q,float r,float px){
  vec2 l=lonLat(q);vec4 a=about(l,px*2.5);if(px*2.5<.0011)a=mix(a,about(l,.0011),.45);float h=high(l,px*2.5),wide=high(l,px*26.),m=sqrt(max(h,0.))*${f1(TALL)};
  vec2 s=slope(a);float steep=length(s),ball=dot(q,sun);
  vec3 east=normalize(vec3(q.z,0.,-q.x)),north=cross(q,east),n=normalize(q-(east*s.x+north*s.y)*rough);
  float d=dot(n,sun),x=ball*.55+(d-ball)*.8+.03+.16*near*smoothstep(.9,.2,steep)+(r-.5)*.08,l_=smoothstep(-.02,.56,x);
  // The ridges stand in the light, and the valleys between them are full of blue air.
  float ridge=clamp((h-wide)*tall*${f1(1 / 0.004)}*rough,-1.,1.);
  vec3 c;
  if(a.z>.5){
    vec3 raw=textureLod(colours,vec2(l.x/(2.*PI)+.5,.25-l.y/PI*.49),0.).rgb;float lum=dot(raw,vec3(.3,.55,.15)),dry=smoothstep(.02,.22,raw.r-raw.g*.93),white=smoothstep(.42,.72,min(raw.r,raw.b)),lat=abs(l.y)*180./PI;
    c=mix(vec3(.32,.45,.42),vec3(.60,.63,.50),smoothstep(.12,.42,lum));c=mix(c,mix(vec3(.70,.52,.42),vec3(.96,.80,.60),smoothstep(.3,.72,lum)),dry*smoothstep(52.,38.,lat));
    // Woods grow on the slopes, and above them there is snow, further down the further you are from the equator.
    float line=mix(5000.,1500.,smoothstep(22.,46.,lat))-1400.*smoothstep(46.,64.,lat);
    c=mix(c,vec3(.20,.33,.36),smoothstep(.25,.6,m/line)*smoothstep(24.,40.,lat)*.8);
    float snow=max(white,smoothstep(-.16,.16,m/line-1.+(r-.5)*.16+ridge*.08));
    vec3 rock=mix(vec3(.40,.31,.50),vec3(.68,.50,.52),r);c=mix(c,rock,smoothstep(.2,.7,m/line)*smoothstep(.5,1.4,steep*rough)*(1.-snow)*.6);
    c=mix(c,vec3(1.,.965,.94),snow);c=mix(c,rock,snow*smoothstep(1.3,2.6,steep*rough+(r-.5)*.8)*.55);
  }else{
    c=sea(l,r);vec3 v=normalize(eye-q);float shine=pow(max(0.,dot(normalize(sun+v),q)),26.);c+=vec3(1.,.72,.62)*shine*.2*(.6+.8*r);l_=smoothstep(-.25,.5,ball+.2*near);x=ball;
  }
  c*=mix(mix(DEEP,SHADE,smoothstep(-.5,.16,x)),LIT*1.07,l_);
  c=mix(c,c*vec3(1.22,.93,.82),l_*(1.-l_)*1.9);
  if(a.z>.5)c=ridge>0.?mix(c,c*vec3(1.14,1.06,.98)+.02,ridge*l_):mix(c,c*vec3(.70,.70,.93),-ridge*.75);
  // The air at the edge of the globe, and between you and what lies far behind the mountains.
  vec3 v=eye-q;float away=length(v),rim=1.-dot(q,v/away);
  c=mix(c,vec3(.64,.52,.86),.62*smoothstep(.55,1.,rim)*smoothstep(-.5,.5,ball));
  return mix(c,vec3(.72,.60,.88),near*.8*smoothstep(1.25,2.6,away/max(.05,length(eye)-1.)));}
// The picture of the strokes is small, and beside itself it would show, most of all on the sea. So it is moved to somewhere else from one patch to
// the next, and there as well one gives way to the other stroke by stroke.
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float patches(vec2 p){p*=.9;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return 7.*mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec2 jump(float i){return fract(i*vec2(.7549,.5698));}
// The stroke that lies over a spot: which sheet it is on, where, how big the picture is there that it comes from, which way it runs, where
// its middle is, and its number.
struct Stroke{vec2 st,at,mid;float side,size,way,own;int f;};
vec4 look(inout Stroke o,vec2 u,float i){
  o.at=u+jump(i);vec4 b=texelFetch(dabs,ivec3(fract(o.at)*${f1(DOTS)},int(o.way)),0);
  if(patches(u+(b.xy*2.-1.)*${LONG.toFixed(4)})-i>b.a){o.at=u+jump(i+1.);b=texelFetch(dabs,ivec3(fract(o.at)*${f1(DOTS)},int(o.way)),0);}
  return b;}
// The way that they run there, as a number of the pictures. Between two of them some strokes run like the one and some like the other.
float along(vec3 q,int f){vec2 d=sheet(q+normalize(flow)*.002,f)-sheet(q,f);return atan(d.y,d.x)*${f1(WAYS / Math.PI)}+${f1(WAYS * 2)};}
Stroke on(vec3 q,int f,float way,float size){
  Stroke o;o.f=f;o.size=size;o.side=(f==0?q.x:f==1?q.y:q.z)<0.?-1.:1.;o.st=sheet(q,f);o.way=mod(floor(way),${f1(WAYS)});
  vec2 u=o.st/size;float i=floor(patches(u));vec4 b=look(o,u,i);
  if(smoothstep(.2,.8,fract(way))>b.a){o.way=mod(floor(way)+1.,${f1(WAYS)});b=look(o,u,i);}
  o.mid=o.st+(b.xy*2.-1.)*size*${LONG.toFixed(4)};o.own=b.a;return o;}
void main(){
#ifdef NOTED
  ivec2 here=ivec2(gl_FragCoord.xy);vec4 spot=texelFetch(where,here,0);flow=texelFetch(how,here,0).xyz;far=spot.w;
  vec3 q=normalize(spot.xyz),x=step_(q,here,ivec2(1,0)),y=step_(q,here,ivec2(0,1));vec2 l=lonLat(q);
#else
  vec3 q=normalize(p),x=dFdx(q),y=dFdy(q);vec2 l=lonLat(q);${CUT}
#endif
  // While all of the globe is there, everything is looked at as if it were as near as the middle, so that no stroke changes when the globe only turns.
  float px=mix(length(eye)-1.,far,near)/foc;vec3 a=abs(q);int f=a.x>a.y&&a.x>a.z?0:a.y>a.z?1:2,g=f==0?(a.y>a.z?1:2):f==1?(a.x>a.z?0:2):(a.x>a.y?0:1);
  float most=max(a.x,max(a.y,a.z)),next=a.x+a.y+a.z-most-min(a.x,min(a.y,a.z)),t=smoothstep(.86,1.,next/most)*.5;
  float level=log2(px*fine),size=exp2(floor(level)),part_=fract(level)*(1.+${f1(MELT)}),wayF=along(q,f),wayG=t>0.?along(q,g):0.;
  // The edges of the strokes are sharp, and would crawl while the globe turns if each dot of the screen only looked at one spot. So it looks at
  // up to four spots, but a stroke that lies over more than one of them is only painted once.
  vec3 c=vec3(0.),last=vec3(0.);float was=-1.,some=0.;bool same=true;Stroke o;
  for(int i=0;i<looks;i++){
    if(i==2&&same)break;
    vec2 to=looks==1?vec2(0.):i==0?vec2(-.125,-.375):i==1?vec2(.125,.375):i==2?vec2(.375,-.125):vec2(-.375,.125);
    vec3 s=q+x*to.x+y*to.y;
    o=on(s,f,wayF,size);if(t>o.own)o=on(s,g,wayG,size);
    // A small stroke does not leap into a big one, but melts into it.
    float big=clamp((part_-o.own)/${f1(MELT)},0.,1.);Stroke n=o;
    if(big>0.){n=on(s,f,wayF,size*2.);if(t>n.own)n=on(s,g,wayG,size*2.);}
    float now=o.own*float(big<1.)+n.own*7.*float(big>0.);
    if(abs(now-was)>.002){
      last=big<1.?paint(ball(o.mid,o.f,o.side),o.own,px)+vec3(1.,.1,-.9)*(o.own-.5)*.028:vec3(0.);
      if(big>0.)last=mix(last,paint(ball(n.mid,n.f,n.side),n.own,px)+vec3(1.,.1,-.9)*(n.own-.5)*.028,big);
      same=i==0;was=now;}
    c+=last;some++;if(big>.5)o=n;}
  c/=some;
  // The marks of the bristles. x and y say how finely to look, also where the ground is seen from the side.
  vec2 gx=(sheet(q+x,o.f)-sheet(q,o.f))/o.size,gy=(sheet(q+y,o.f)-sheet(q,o.f))/o.size;
  float thick=textureGrad(dabs,vec3(o.at,o.way),gx,gy).z;c*=1.+(thick-.5)*.5;
#ifdef RELIEF
  // Thick paint catches the light on the side of a stroke that faces it.
  float lod=log2(max(length(gx),length(gy))*${f1(DOTS)});vec2 to=sheet(q+sun*.001,o.f)-sheet(q,o.f);
  float up=(thick-textureGrad(dabs,vec3(o.at+normalize(to+1e-7)*max(1.,exp2(lod))*1.8/${f1(DOTS)},o.way),gx*1.5,gy*1.5).z)*.95,crisp=smoothstep(2.2,.8,lod),light=dot(c,vec3(.3,.55,.15));
  c=up>0.?c+(LIT*1.05-c*.9)*min(1.,up*3.)*light*light*.55*crisp:c*mix(vec3(1.),SHADE,min(.45,-up*2.6)*crisp);
#endif
#ifdef PART
  // The frontiers are drawn with a thin brush.
  float line=smoothstep(.45,.75,about(l,far/foc*coarse).a);c=mix(c,vec3(.50,.22,.50),line*.55*near);
#endif
  gl_FragColor=vec4(c,1.);}`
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
const GOLD = `uniform float time,wide,tall,near,px;uniform vec3 eye;uniform vec2 res;uniform vec4 lit[${Math.ceil(SHOWN.length / 4)}];attribute vec4 at,seed;attribute float which;varying vec2 q;varying float a;varying float kind;
void main(){
  int own=int(which);float on=lit[own/4][own%4],glow=step(1.5,seed.w);kind=glow;
  vec3 up=at.xyz,east=normalize(vec3(up.z,0.,-up.x)),north=cross(up,east),p=up*(1.+at.w*tall*.8+.0008);
  float r=sqrt(seed.y)*wide*(1.+.35*on),t=seed.x*6.2832;
  if(glow<.5)p+=east*cos(t)*r*1.25+north*sin(t)*r+up*wide*.25*seed.z;
  vec4 k=projectionMatrix*viewMatrix*vec4(p,1.);
  float beat=glow>.5?.72+.28*sin(time*1.7+which*1.9):pow(max(0.,sin(time*(1.1+1.3*seed.z)+seed.w*40.)),3.);
  float big=glow>.5?wide/k.w*foc_*2.1*(1.+.25*on):px*(4.6+mix(8.,10.,near)*seed.z)*(.45+.55*beat)*(1.+.3*on);
  a=beat*smoothstep(.02,.22,dot(up,normalize(eye-p)))*(glow>.5?mix(.62,.95,near)+.3*on:1.);
  // What cannot be seen, on the other side of the globe or because it is dark, costs nothing.
  q=position.xy;gl_Position=k;gl_Position.xy+=position.xy*big/res*2.*k.w;if(a<.004)gl_Position=vec4(2.,2.,2.,1.);}`.replace('uniform float time', 'uniform float foc_,time')
const GLITTER = `varying vec2 q;varying float a;varying float kind;void main(){
  float d=length(q);
  if(kind>.5){float g=smoothstep(1.,0.,d);gl_FragColor=vec4(mix(vec3(1.,.47,.06),vec3(1.,.82,.36),g),g*g*g*a);return;}
  // Four points, as a glint has.
  vec2 s=abs(q);float star=max(smoothstep(.13,.02,s.x)*smoothstep(1.,.1,s.y),smoothstep(.13,.02,s.y)*smoothstep(1.,.1,s.x)),core=smoothstep(.36,.12,d),halo=smoothstep(.9,.1,d)*.4;
  gl_FragColor=vec4(mix(vec3(1.,.66,.16),vec3(1.,.97,.82),max(core,star)),max(max(core,star),halo)*a);}`

// Lays the picture of the earth on the screen. One that was noted first has steps at the edges of the mountains and of the globe, which are
// smoothed along the edge. It is found where the ground does not go on evenly.
const LAY = `uniform sampler2D picture;uniform highp sampler2D where;uniform bool steps;varying vec2 q;
float off(ivec2 at){float d=texelFetch(where,clamp(at,ivec2(0),textureSize(where,0)-1),0).w;return d>0.?d:99.;}
void main(){
  vec3 c=texture2D(picture,q).rgb;
  if(steps){
    vec2 size=vec2(textureSize(where,0));ivec2 at=ivec2(q*size);float o=off(at),l=off(at-ivec2(1,0)),r=off(at+ivec2(1,0)),d=off(at-ivec2(0,1)),u=off(at+ivec2(0,1));
    vec2 bend=abs(vec2(l+r,d+u)-2.*o)/min(o,min(min(l,r),min(d,u)));
    if(max(bend.x,bend.y)>.02){vec2 to=normalize(vec2(d-u,r-l)+1e-9)*1.25/size;c=c*.4+.3*(texture2D(picture,q+to).rgb+texture2D(picture,q-to).rgb);}
  }
  gl_FragColor=vec4(c,1.);}`

const QUAD = () => new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
// The ground is made of square tiles, and how high each corner stands is in the maps. Only the tiles that can be seen are drawn.
function tiles({ west, east, south, north }, size) {
  const [cols, rows] = [Math.round((east - west) / size), Math.round((north - south) / size)],
    [w, h] = [(east - west) / cols, (north - south) / rows]
  return Array.from({ length: cols * rows }, (_, i) => {
    const at = [west + (i % cols) * w, south + Math.floor(i / cols) * h, w, h],
      mid = spot(at[0] + w / 2, at[1] + h / 2)
    return { at, mid, half: Math.max(...[0, 1, 2, 3].map((k) => Math.acos(clamp(dot(mid, spot(at[0] + (k & 1) * w, at[1] + (k >> 1) * h)), -1, 1)))) }
  })
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
function mesh(n) {
  const at = [],
    index = []
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) at.push(i / n, j / n, 0)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i
      index.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1)
    }
  return { at: new THREE.Float32BufferAttribute(at, 3), index }
}
const picture = (levels, format, type) => {
  const t = new THREE.DataTexture(levels[0].data, levels[0].width, levels[0].height, format, type)
  t.mipmaps = levels
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = false
  t.needsUpdate = true
  return t
}
// The tool may not have seen a new place yet.
const highOf = (places, id) => places[id]?.high ?? 2500
function paint(gl, { boxes, maps, places }, colours) {
  const scene = new THREE.Scene(),
    gold = new THREE.Scene(),
    notes = gl.extensions.has('EXT_color_buffer_float') && new THREE.Scene(), // the ground without its paint, see NOTE
    quick = notes && new THREE.Scene(), // and what is painted from that
    noted = { where: { value: null }, how: { value: null } },
    brush = { value: bristles() },
    strokes = dabs(gl, { dots: DOTS, layers: WAYS, brush, anisotropy: THICK ? 4 : 2 }),
    pictures = (m) => ({ H: picture(m.heights, THREE.RedFormat, THREE.HalfFloatType), A: picture(m.abouts, THREE.RGBAFormat, THREE.UnsignedByteType) }),
    world = { ...maps.world, ...pictures(maps.world) },
    grounds = new Map(), // the world, and the finer maps that are here
    BOXES = Object.keys(boxes).length,
    box = (m) => new THREE.Vector4(m.west * rad, m.east * rad, m.south * rad, m.north * rad),
    shared = {
      dabs: { value: strokes.texture },
      colours: { value: colours },
      worldH: { value: world.H },
      worldA: { value: world.A },
      boxes: { value: Array.from({ length: BOXES }, () => new THREE.Vector4()) }, // where the finer maps lie that can be seen
      many: { value: 0 }, // and how many of them there are
      sun: { value: new THREE.Vector3() },
      eye: { value: new THREE.Vector3() },
      near: { value: 0 },
      tall: { value: 0.03 }, // how much of the radius of the globe one unit of height is
      rough: { value: 1 }, // how much the light makes of the slopes
      fine: { value: 100 }, // dots of the screen that the picture of the strokes covers
      coarse: { value: 1 }, // how many dots of the screen one dot of the picture has to do for
      looks: { value: LOOKS }, // spots that one dot of the screen looks at
      foc: { value: 1 },
      gone: { value: 1 }, // how far the camera is from what it looks at
      res: { value: new THREE.Vector2(1, 1) },
      globe: { value: new THREE.Vector3(0.5, 0.5, 0.4) }, // its middle and its radius on the screen
    },
    shimmer = {
      ...{ eye: shared.eye, res: shared.res, near: shared.near, tall: shared.tall, foc_: shared.foc },
      time: { value: 2 },
      wide: { value: 0.02 },
      px: { value: 1 },
      lit: { value: new Float32Array(Math.ceil(SHOWN.length / 4) * 4) },
    }
  const add = (to, g, vertexShader, fragmentShader, uniforms, order, more = {}) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...more }))
    m.frustumCulled = false
    m.renderOrder = order
    to.add(m)
    return m
  }
  const flat = new THREE.PlaneGeometry(2, 2),
    still = { depthTest: false, depthWrite: false },
    wet = { transparent: true, depthWrite: false, side: THREE.DoubleSide }
  const over = 'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,.9999,1.);}'
  add(scene, flat, over, SKY, shared, 5, { depthWrite: false })
  // The sky comes last, where nothing else is. Under the paint there is a plain ball, which hides whatever is behind it.
  add(scene, new THREE.SphereGeometry(0.997, 160, 90), 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', 'void main(){gl_FragColor=vec4(.2,.19,.45,1.);}', shared, 4)
  // Which map each dot belongs to goes into the depth, and those with the highest number are painted first. Whatever has been painted is ticked off
  // in the stencil. So the card leaves out all other dots before it begins with any paint. The sky is number 0.
  const once = { stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp, depthWrite: false },
    sheet = (n) => over.replace('.9999', `${f1((n - 0.5) / 8 - 1)}`)
  if (notes) {
    add(quick, flat, over, 'uniform highp sampler2D how;void main(){gl_FragDepth=texelFetch(how,ivec2(gl_FragCoord.xy),0).w/16.;gl_FragColor=vec4(0.);}', noted, 0, { depthFunc: THREE.AlwaysDepth, colorWrite: false })
    add(quick, flat, over, SKY, shared, 20, { ...once, depthTest: false })
  }
  function lay(name, m) {
    const part = m !== world,
      all = tiles(m, part ? 1 : 15),
      // The corners stand close together when you are near, and further apart when you are not.
      sizes = (part ? [THICK ? 60 : 42, 12] : [THICK ? 48 : 34]).map((n) => {
        const { at, index } = mesh(n),
          g = new THREE.InstancedBufferGeometry(),
          tile = new THREE.InstancedBufferAttribute(new Float32Array(all.length * 4), 4).setUsage(THREE.DynamicDrawUsage)
        g.setAttribute('position', at)
        g.setIndex(index)
        g.setAttribute('tile', tile)
        return { g, tile, step: ((m.east - m.west) / Math.round((m.east - m.west) / (part ? 1 : 15)) / n) * rad }
      }),
      uniforms = {
        ...shared,
        ...{ partH: { value: m.H }, partA: { value: m.A }, part: { value: box(m) }, step_: { value: 1 }, there: { value: 1 } },
        cells: { value: new THREE.Vector2(world.rows / Math.PI, m.rows / ((m.north - m.south) * rad)) },
      },
      defines = { BOXES, ...(part && { PART: 1 }), ...(THICK && { RELIEF: 1 }) },
      o = add(scene, sizes[0].g, GROUND, EARTH, uniforms, part ? 2 : 3, { defines }),
      every = [o]
    if (notes) {
      let own = 1
      while ([...grounds.values()].some((g) => g.uniforms.own.value === own)) own++
      Object.assign(uniforms, noted, { own: { value: own } })
      every.push(add(notes, sizes[0].g, GROUND, NOTE, uniforms, part ? 2 : 3, { defines, glslVersion: THREE.GLSL3 }))
      every.push(add(quick, flat, sheet(own), EARTH, uniforms, 20 - own, { ...once, depthFunc: THREE.LessDepth, defines: { ...defines, NOTED: 1 } }))
    }
    grounds.set(name, { m, shapes: every.slice(0, 2), every, all, sizes, part, uniforms })
  }
  function lift(name) {
    const { m, every, sizes } = grounds.get(name)
    grounds.delete(name)
    for (const o of every) {
      o.removeFromParent()
      o.material.dispose()
    }
    for (const { g } of sizes) g.dispose()
    for (const t of [m.H, m.A]) t.dispose()
  }
  lay('world', world)
  const part = (name, m) => lay(name, { ...m, ...pictures(m) })
  for (const name in maps) if (name !== 'world') part(name, maps[name])
  const g = new THREE.InstancedBufferGeometry(),
    at = [],
    seed = [],
    which = []
  SHOWN.forEach((a, i) => {
    const up = squared(highOf(places, a.id))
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
  const canvas = { value: null },
    steps = { value: false }
  add(gold, flat, 'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', LAY, { picture: canvas, where: noted.where, steps }, 0, still)
  add(gold, g, GOLD, GLITTER, shimmer, 1, { ...wet, depthTest: false })
  return {
    ...{ scene, gold, notes, quick, noted, shared, shimmer, picture: canvas, steps },
    ...{ part, lift, grounds },
    // Finds out which tiles can be seen from there.
    look(cam) {
      const far = cam.position.length(),
        over = cam.position.toArray().map((v) => v / far),
        edge = Math.acos(Math.min(1, 1 / far)) + Math.acos(1 / (1 + shared.tall.value * 2.7)), // where the highest mountains sink behind the horizon
        ball = new THREE.Sphere(),
        sight = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
      shared.many.value = 0
      for (const { every, shapes, all, sizes, uniforms, part } of grounds.values()) {
        const { g, tile, step } = sizes[shared.near.value > 0 || sizes.length === 1 ? 0 : 1]
        let n = 0
        for (const { at, mid, half } of all) {
          if (Math.acos(clamp(dot(mid, over), -1, 1)) - half > edge) continue
          ball.center.fromArray(mid)
          ball.radius = half + shared.tall.value * 2.7
          if (sight.intersectsSphere(ball)) tile.array.set(at, 4 * n++)
        }
        tile.needsUpdate = true
        for (const o of shapes) o.geometry = g
        for (const o of every) o.visible = n > 0
        g.instanceCount = n
        if (part && n) shared.boxes.value[shared.many.value++].copy(uniforms.part.value)
        uniforms.step_.value = step
      }
    },
    free() {
      for (const s of [scene, gold, notes, quick])
        s && s.traverse((o) => {
          o.geometry?.dispose()
          o.material?.dispose()
        })
      for (const name of [...grounds.keys()]) lift(name)
      for (const t of [strokes, colours, brush.value]) t.dispose()
    },
  }
}

/* ---------- turning it ---------- */
// Begins with the map of the world and the finer one that lies at `at`. The worker stays, for the other maps.
const load = (at) => {
  const painter = new Worker(new URL('./earth.js', import.meta.url), { type: 'module' })
  return new Promise((done, failed) => {
    painter.onmessage = ({ data }) => (data.failed ? failed(new Error(data.failed)) : done({ ...data, painter }))
    painter.onerror = (e) => failed(new Error(e.message || GLOBE.noGlobe))
    painter.postMessage({ at })
  }).catch((e) => {
    painter.terminate()
    throw e
  })
}
const make = (tag, className, ...inside) => {
  const o = Object.assign(document.createElement(tag), { className })
  o.append(...inside)
  return o
}

// `stage` holds the canvas. `picked` is a promise of where somebody wants to ski, see model.js. `near(id, start)` hears of each place to
// start that is looked at, and `left()` of going back to the globe, and `leave()` of going back from there.
export async function globe(stage, { near = () => {}, left = () => {}, leave = () => {} } = {}) {
  const [shape, about, colours] = await Promise.all([load((GROUPS[0] || SHOWN[0]).globe), facts(), new THREE.TextureLoader().loadAsync('globe/colours.webp')]),
    canvas = stage.querySelector('canvas'),
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }),
    made = paint(gl, shape, Object.assign(colours, { flipY: false })),
    ahead = sample(), // the shaders of the mountains, see relief.js
    { shared, shimmer } = made,
    still = new THREE.WebGLRenderTarget(1, 1, { samples: 4 }), // the picture of the earth that the shimmer is drawn over
    notes = made.notes && new THREE.WebGLRenderTarget(1, 1, { count: 2, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
    quick = new THREE.WebGLRenderTarget(1, 1, notes ? { stencilBuffer: true } : { samples: 4 }), // the same while the globe moves
    cam = new THREE.PerspectiveCamera(FOV, 1, 0.01, 12),
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    el = make('div', 'earth'),
    view = { lon: EUROPE[0], lat: EUROPE[1], z: 0 }, // z goes from the whole globe, at 0, to a region as big as the Alps, at 1
    spin = { lon: 0, lat: 0 },
    push = { x: 0, y: 0, in: 0 }, // the right stick of a pad, and its triggers. The left one goes from one place to the next, see pads.js.
    keys = new Set(),
    finger = hand(),
    tips = new Map(),
    range = { far: 5, near: 0.2, first: 0.2 }, // how far the camera stands from what it looks at
    lately = lastTime(),
    HASTE = [[1, LOOKS], ...(LOOKS > 2 ? [[1, 2]] : []), [1, 1], [Math.SQRT2, 1], [2, 1]] // how many dots of the screen one that is painted does for, and at how many spots it looks
  let haste = 0,
    pace = 0
  if (notes) {
    notes.textures[1].type = THREE.HalfFloatType
    ;[made.noted.where.value, made.noted.how.value] = notes.textures
  }
  gl.autoClear = false
  let open = false,
    going = 0,
    last = 0,
    stale = true, // whether the earth has to be painted again
    renamed = false, // whether only the names have to be put in their places again
    moving = false,
    moved = 0, // when it last did
    rough = false, // whether the picture of the earth is one of those that are made while it moves
    trip = null, // the way to somewhere
    lit = null,
    aimed = null,
    aiming = false, // whether a pad is turning the globe, so that the place in the middle is the one that is chosen
    aims = false, // while that gives a place the focus
    ignored = false, // a stick that was still pushed when you set off, which must not end the way there
    dragged = false,
    pinch = null,
    mountain = null, // the one that was looked at last: { id, el, ready }
    down = null, // the one that you are on the way to, or at
    cover = null, // the last picture of the globe, while it goes on towards a mountain that is not there yet
    here = null, // the region that you are near to, whose mountains have their own names
    was = null, // the same when the buttons were last looked at, and whether there was a way back
    listed = null, // the list of all places, while it is open
    picked
  const pick = new Promise((done) => (picked = done))

  /* ---------- what can be chosen ---------- */
  const stops = [],
    got = total() // how much of the game has been explored
  function stop(o) {
    const b = make('button', `stop ${o.kind}`, ...o.inside),
      s = { ...o, o: b, p: spot(...o.globe), x: 0, y: 0, seen: false, side: 0 }
    b.type = 'button'
    b.onfocus = () => {
      if (!b.matches(':focus-visible') && !pad.on) return
      light(s)
      if (aims) return
      aiming = false
      if (s.id) fetchSoon(s.id)
      // The globe comes round to what cannot be seen, or only from the side. A region only has its name from further away. A pad may already go on to the
      // next one on the way there.
      const aside = !s.seen || (pad.on && !here && s.facing < 0.4)
      if (aside && (!trip || (pad.on && !trip.chosen))) fly({ lon: s.globe[0], lat: clamp(s.globe[1], -50, 50), z: s.all ? Math.min(view.z, s.in.from - 0.04) : view.z })
    }
    b.onblur = () => lit === s && !down && light(null)
    b.onclick = (e) => (e.detail === 0 || !dragged) && choose(s)
    stops.push(s)
    return s
  }
  // Each region has the `view` of all of its places, and how far `from` on they have their own names. The window says both, see size().
  const groups = GROUPS.map((g) => ({ ...g, p: spot(...g.globe), view: {}, from: 1 }))
  for (const g of groups) g.stop = stop({ kind: 'region', globe: g.globe, in: g, all: g.all, ids: g.all.map((a) => a.id), inside: [make('b', '', g.name)] })
  for (const a of SHOWN) {
    const g = groups.find((g) => g.all.includes(a))
    // One that has the names of several villages only shows the first. The list has all of them.
    const inside = titles({ ...a, name: a.name.split(/, | and /)[0] }, about[a.id], got.each[a.id])
    stop({ kind: g ? 'place' : 'place alone', globe: a.globe, ids: [a.id], id: a.id, in: g, up: squared(highOf(shape.places, a.id)), inside })
  }
  const names = groups.flatMap((g) => (g.lands || []).map(([name, ...at]) => ({ g, o: make('i', 'country', name), p: spot(...at) }))),
    lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), // from the dots to the names that found no room beside them
    [shade, line] = [0, 1].map(() => document.createElementNS('http://www.w3.org/2000/svg', 'path')), // each has a darker one under it
    every = make('button', 'back every', drawn('menu'), GLOBE.all),
    away = make('button', 'back', drawn('back'), GLOBE.whole),
    hint = make('p', 'hint'),
    full = make('i', ''),
    whole = make('p', 'whole', make('b', '', filled(EXPLORE.game, { percent: percent(got.all) })), make('span', 'bar', full), make('small', '', filled(got.done ? EXPLORE.beenDone : EXPLORE.been, got)))
  full.style.width = `${got.all * 100}%`
  away.type = every.type = 'button'
  away.onclick = () => back()
  every.onclick = () => list()
  for (const o of [lines, ...names.map((c) => c.o)]) o.ariaHidden = 'true'
  lines.classList.add('lines')
  lines.append(shade, line)
  el.append(...names.map((c) => c.o), lines, ...stops.map((s) => s.o), hint, whole, away, every)
  stage.append(el)

  function light(s) {
    if (lit === s) return
    lit = s
    for (const k of stops) k.o.classList.toggle('lit', k === s)
    if (s) {
      fill(s.globe) // the map there is on its way before you are
      s.big = null
    }
    renamed = true // its name has grown, or is small again
    el.classList.toggle('over', !!s)
    wake()
  }
  function say(text) {
    hint.innerHTML = text || ''
    hint.classList.toggle('on', !!text)
  }
  // Which region you are near to. A big one gives its names up from further away than a small one.
  function nearTo() {
    const p = spot(view.lon, view.lat),
      off = (g) => Math.acos(clamp(dot(p, g.p), -1, 1))
    return groups.filter((g) => view.z > g.from && off(g) < Math.max(g.wide, g.high) / 2 + 0.12).sort((a, b) => off(a) - off(b))[0] || null
  }
  // Only what can be seen from here can be come to. Whistler is on the other side at first, and the globe turns to it when it gets the focus.
  function reachable() {
    const near = !!here || view.z > NEAR
    if (was && was.here === here && was.near === near) return
    was = { here, near }
    for (const s of stops) s.o.disabled = s.all ? s.in === here : !!s.in && s.in !== here
    away.hidden = !near
    whole.hidden = near
    el.classList.toggle('near', near)
    corners = null
    if (here && open) fetchNear(here)
  }
  const home = () => ({ lon: EUROPE[0], lat: EUROPE[1], z: range.first })
  // Goes to a region, or down to a mountain.
  function choose(s) {
    if (down || !open || trip?.chosen) return // a second press on the way there is not meant for what flies past
    say()
    if (s.all) {
      const by = document.activeElement === s.o || pad.on
      fly(s.in.view, 1.7, () => by && first(s.all).o.focus({ preventScroll: true, focusVisible: true }))
      trip.chosen = true
    } else visit(s.id)
  }
  const first = (all) => stops.find((s) => s.id === (all.some((a) => a.id === lately?.id) ? lately.id : all[0].id))
  function fly(to, long = 1.4, then, by = soft) {
    spin.lon = spin.lat = 0
    aiming = false
    ignored = !!(push.x || push.y)
    // Whoever goes far takes longer, and goes up in between.
    const far = Math.acos(clamp(dot(spot(view.lon, view.lat), spot(to.lon, to.lat)), -1, 1)),
      over = Math.max(0, Math.min(view.z, to.z) - range.first) * ss(0.2, 0.9, far)
    trip = { t: calm.matches ? 1 : 0, long: long + 0.4 * Math.max(0, far - 0.6), over, then, by, from: { ...view }, to: { ...to, lon: view.lon + turned(to.lon - view.lon) } }
    fill([to.lon, to.lat])
    wake()
  }

  /* ---------- the finer maps ---------- */
  // They come one after the other, the nearest one first. While you look at the whole globe only what is in front of you is worth it. The one
  // where somebody is going, or may be going, does not wait for the others.
  const asked = new Set(), // the maps that are on their way
    landed = [], // those that have come, and wait until the globe stands still, because each takes the card a moment
    missed = new Set()
  const goal = () => (trip ? [trip.to.lon, trip.to.lat] : [view.lon, view.lat])
  function fill(at) {
    if (!at && (asked.size || landed.length || down)) return
    const reach = at ? 0 : view.z > NEAR ? 9 : navigator.connection?.saveData ? 0 : 32,
      [next] = Object.keys(shape.boxes)
        .filter((k) => !made.grounds.has(k) && !asked.has(k) && !missed.has(k) && !landed.some((l) => l.name === k))
        .map((k) => [offMap(at || goal(), shape.boxes[k]), k])
        .filter(([far]) => far <= reach)
        .sort((a, b) => a[0] - b[0])
    if (!next) return
    asked.add(next[1])
    shape.painter.postMessage({ name: next[1] })
  }
  shape.painter.onmessage = ({ data: { name, map, failed } }) => {
    asked.delete(name)
    if (failed) {
      console.warn(failed)
      missed.add(name)
      setTimeout(() => missed.delete(name), 10000) // the network may come back
      fill()
    } else landed.push({ name, map })
    wake()
  }
  // The card only keeps a few of them. The one that is furthest away goes.
  function land_() {
    const far = (k) => offMap(goal(), shape.boxes[k]),
      ready = landed.findIndex((l) => !steered() || far(l.name) === 0)
    if (ready < 0) return
    const [{ name, map }] = landed.splice(ready, 1),
      held = [...made.grounds.keys()].filter((k) => k !== 'world').sort((a, b) => far(b) - far(a))
    if (held.length >= HELD) {
      if (far(held[0]) < far(name)) return // you have gone on in the meantime
      made.lift(held[0])
    }
    made.part(name, map)
    made.grounds.get(name).uniforms.there.value = calm.matches ? 1 : 0
    stale = true
    fill()
  }

  /* ---------- a mountain ---------- */
  // The shapes of the mountains, as they come from the server. All of them together would be 20 MB, so only those are fetched that somebody is
  // likely to go to: the one from last time, the one that is pointed at, and those of the region that you are near to.
  const texts = new Map()
  function textOf(id, priority = 'high') {
    if (!texts.has(id)) {
      const text = fetch(`relief/${id}.json`, { priority }).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`relief/${id}.json ${r.status}`))))
      texts.set(id, text)
      if (texts.size > 16) texts.delete(texts.keys().next().value)
      text.catch(() => texts.delete(id)) // the network may come back
    }
    return texts.get(id)
  }
  // The one from last time is likely to be the next one too, so it is even worked out.
  function fetchLast() {
    const again = SHOWN.find((a) => a.id === lately?.id)
    if (again && open && !down && !mountain && !navigator.connection?.saveData) fetchOf(again.id)
  }
  // Two at a time, those in the middle of the screen first. It ends when you go away, or to a mountain, which needs the network for itself.
  let fetching = null
  async function fetchNear(g) {
    if (fetching === g || navigator.connection?.saveData) return
    fetching = g
    const left = g.all.map((a) => a.id),
      off = (id) => {
        const s = stops.find((s) => s.id === id)
        return Math.hypot(s.x - el.clientWidth / 2, s.y - el.clientHeight / 2)
      },
      one = async () => {
        while (left.length && fetching === g && here === g && open && !down) {
          const id = left.sort((a, b) => off(b) - off(a)).pop()
          await textOf(id, 'low').catch(() => {})
        }
      }
    await new Promise((r) => setTimeout(r, 600)) // somebody may only be passing
    await Promise.all([one(), one()])
    if (fetching === g) fetching = null
  }
  // Every piece of work for a mountain waits for the next picture, and until the globe stands still, or it would not move smoothly.
  const rest = () =>
    new Promise((done) => {
      const look = () => (open && (down ? trip : steered()) ? setTimeout(look, 30) : done())
      if (document.hidden) setTimeout(look, 30) // there are no pictures then
      else requestAnimationFrame(() => setTimeout(look))
    })
  // Begins to work a mountain out, so that it is there by the time that you are. Only one is kept.
  function fetchOf(id) {
    if (mountain?.id === id) return mountain
    more(id) // it is needed there as well
    const old = mountain,
      o = make('div', 'model peak')
    o.hidden = true
    o.tabIndex = -1
    stage.append(o)
    const ready = model(o, null, { id, gl, rest, text: textOf(id).catch(() => null), back: rise, near: (id, start) => !open && near(id, start), picked: (where) => picked(where) })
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
    if (s.in && view.z < NEAR) view.z = Math.max(view.z, 0.3)
    light(s)
    say()
    el.inert = true
    // Afterwards you come back to where you were, or to the region if you came straight from the list.
    down = { id, z: view.z, from: s.in ? (here === s.in ? { ...view, z: s.in.view.z } : { ...s.in.view }) : { lon: s.globe[0], lat: clamp(s.globe[1], -44, 44), z: range.first } }
    const { ready } = fetchOf(id)
    let there = false,
      model = null
    const way = down // somebody may turn back on the way
    const land = () => {
      if (down !== way) return
      if (there && model) return show(model)
      if (there) melt(0) // it still has to come
    }
    ready.then(
      (m) => {
        model = m
        land()
      },
      (e) => {
        console.error(e)
        if (down !== way) return
        down = null
        cover?.remove()
        cover = null
        el.inert = false
        say(GLOBE.failed)
        fly(s.in ? s.in.view : { ...view, z: range.first })
      },
    )
    fly({ lon: s.globe[0], lat: s.globe[1], z: s.in ? s.in.view.z + 0.42 : 0.86 }, DIVE, () => {
      there = true
      land()
    }, dive)
  }
  // The picture that is on the screen now stays there for a moment, and gives way to the next one. On the way down it goes on coming nearer as fast
  // as the globe did. The browser moves it by itself, so nothing that is still being done for the mountain can hold it up. While the mountain
  // has not come it does not give way yet, and `show` lets it go.
  function melt(scale) {
    if (calm.matches) return
    const c = make('canvas', 'melt')
    c.width = canvas.width
    c.height = canvas.height
    c.getContext('2d').drawImage(canvas, 0, 0)
    canvas.after(c)
    if (scale) return void c.animate({ opacity: [1, 0], scale: [1, scale] }, { duration: 750, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' }).finished.finally(() => c.remove())
    const fast = (Math.log(range.far / range.near) * (view.z - down.z) * 1.5) / DIVE,
      to = clamp(1 + fast * 0.4, 1.15, 2)
    c.animate([{ scale: 1, easing: 'cubic-bezier(0.2, 0.6, 0.45, 1)' }, { scale: to, offset: 0.2, easing: 'ease-out' }, { scale: to * 1.12 }], { duration: 6000, fill: 'forwards' })
    cover = c
  }
  function show(m) {
    if (!cover) {
      draw() // a canvas only keeps its picture until the end of the frame
      melt(0)
    }
    const c = cover
    cover = null
    c?.animate({ opacity: [1, 0] }, { duration: 650, easing: 'cubic-bezier(0.3, 0, 0.5, 1)', fill: 'forwards' }).finished.finally(() => c.remove())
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
    left()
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
      for (const _ of [...landed]) land_() // the picture stands still for a moment anyway
      const s = stops.find((s) => s.id === id)
      light(null)
      fly(from, 1.3, () => pad.on && s.o.focus({ preventScroll: true, focusVisible: true }))
      draw()
      if (!pad.on) stage.focus({ preventScroll: true })
    })
  }
  // Not to the mountain after all, while it is still on its way.
  function turnBack() {
    const { from } = down
    left()
    down = null
    cover?.remove()
    cover = null
    el.inert = false
    stale = true
    light(null)
    fly(from, 1.3)
  }
  // One step back. The answer says whether there was one.
  function back() {
    if (down) {
      if (open) turnBack()
      else rise()
      return true
    }
    if (view.z <= range.first + 0.05 && !here && !trip?.chosen) {
      leave()
      return false
    }
    const from = here,
      first = home(),
      over = offMap([first.lon, first.lat], { west: view.lon, east: view.lon, south: view.lat, north: view.lat }) < 14 // from there all of Europe can be seen
    fly({ lon: over ? first.lon : view.lon, lat: over ? first.lat : clamp(view.lat, -40, 44), z: range.first }, 1.4, () => pad.on && (from?.stop || stops.find((s) => s.seen))?.o.focus({ preventScroll: true, focusVisible: true }))
    return true
  }

  /* ---------- the list ---------- */
  // Every place by its name, for whoever knows where they want to go. It takes you straight there.
  function list() {
    if (listed || down || !open) return
    const o = make('div', 'places scrolls'),
      by = document.activeElement,
      seen = pad.on || by.matches(':focus-visible'),
      end = () => {
        o.remove()
        listed = null
        off()
        el.inert = false
        if (by === every) every.focus({ preventScroll: true, focusVisible: seen })
        else stage.focus({ preventScroll: true })
      },
      button = (className, f, ...inside) => {
        const b = make('button', className, ...inside)
        b.type = 'button'
        b.onclick = f
        b.onfocus = () => b.scrollIntoView({ block: 'nearest' })
        return b
      },
      shut = button('back', end, drawn('close'), GLOBE.close)
    o.append(
      shut,
      ...continents(SHOWN).map((c) =>
        make('section', '', make('h3', '', c.name), ...c.all.map((a) => button(a.id === lately?.id ? 'last' : '', () => (end(), visit(a.id)), make('b', '', a.name), ...(a.where ? [make('em', '', land(a))] : []), ...(a.id in got.each ? [make('em', 'explored', explored(got.each[a.id]))] : [])))),
      ),
    )
    o.setAttribute('role', 'dialog')
    o.ariaLabel = GLOBE.all
    // Beside the names it closes as well.
    o.onclick = (e) => ['DIV', 'SECTION'].includes(e.target.tagName) && end()
    say()
    light(null)
    keys.clear()
    el.inert = true
    stage.append(o)
    const off = pad.screen({ stops: () => [...o.querySelectorAll('button')], walk: true, back: end })
    listed = { o, end }
    ;(o.querySelector('.last') || o.querySelector('section button')).focus({ preventScroll: true, focusVisible: seen })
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
    sharpen()
    page.w = w
    page.h = h
    cam.aspect = w / h
    // The whole globe fits on the screen, and a little less of it is there at first. A region goes from one side to the other.
    range.far = Math.hypot(1, foc / (small * 0.43))
    range.near = Math.max((0.09 * foc) / (w * 0.8), (0.043 * foc) / (h * 0.62))
    const { lon, lat, z } = view,
      wide = Math.min(h * 0.74, w * 0.6) // the radius that the globe has at first
    for (view.z = 0; view.z < NEAR; view.z += 0.005) {
      place()
      if (foc / Math.sqrt(cam.position.lengthSq() - 1) > wide) break
    }
    range.first = view.z
    // How near you come to each region, and which spot you look at so that its mountains stand in the middle with room round them for their names.
    for (const g of groups) {
      const d = Math.max((Math.max(g.wide * 1.3, 0.02) * foc) / (w * 0.8), (Math.max(g.high * 0.7, 0.012) * foc) / (h * 0.62)),
        nearest = range.first + 0.25
      Object.assign(view, { lon: g.globe[0], lat: g.globe[1], z: clamp(Math.log(range.far / d) / Math.log(range.far / range.near), nearest, 1.35) })
      for (let k = 0; k < 6; k++) {
        place()
        const all = g.all.map((a) => point.fromArray(spot(...a.globe)).project(cam).toArray()),
          [x, y] = [0, 1].map((k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))]),
          over = Math.max((x[1] - x[0]) / 1.36, (y[1] - y[0]) / 1.16) // 1 is as much as there is room for
        view.lat += ((((y[0] + y[1]) / 2 + 0.04) * h * away_()) / foc / 2 / rad) * 1.3
        view.lon += (((x[0] + x[1]) / 2) * w * away_()) / foc / 2 / rad / Math.cos(view.lat * rad)
        if (over > 1) view.z = Math.max(nearest, view.z - Math.log(over) / Math.log(range.far / range.near))
      }
      g.view = { ...view }
      g.from = mix(range.first, view.z, 0.42)
    }
    Object.assign(view, { lon, lat, z })
    for (const s of stops) s.w = s.big = 0
    corners = null
    stale = true
  }
  let corners = null // where the buttons are, which no name may cover
  const page = { w: 1, h: 1 } // how big it is. To ask the browser in between makes it work out where all of the names are.
  function sharpen() {
    const [coarse] = HASTE[haste],
      { x, y } = shared.res.value
    for (const t of [quick, notes]) t && t.setSize(Math.round(x / coarse), Math.round(y / coarse))
    stale = true
  }
  // A computer that cannot keep up looks less closely while the globe turns, then it paints fewer dots, and all of it is as fine as it can be
  // again once the globe stands still. How fast it should be hangs on the screen. One picture that comes late, as when a map lands, does not count.
  const beats = []
  let beat = 1000 / 60, // milliseconds from one picture of the screen to the next
    heard = 0
  function listen(now) {
    const took = now - heard
    heard = now
    if (took < 3 || took > 40) return
    beats.push(took)
    if (beats.length < 15) return
    beat = clamp(beats.sort((a, b) => a - b)[7], 4, 1000 / 60)
    beats.length = 0
  }
  function keepUp(took, moves) {
    if (!moves) pace = 0
    else {
      const due = Math.max(beat, SMOOTH)
      pace = pace ? mix(pace, Math.min(took, due * 3), 0.08) : due
      if (pace > clamp(due * 1.4, 10, 21) && haste < HASTE.length - 1) {
        haste++
        pace = due
        sharpen()
      }
    }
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
    cam.near = Math.max(0.0004, d * 0.1)
    cam.lookAt(target)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    shared.near.value = ss(0.42, 0.72, z)
    // The light comes from the left, over your shoulder, however the globe is turned. When you are near, it comes low from the side, so that
    // one half of each mountain lies in the shade.
    side.setFromMatrixColumn(cam.matrixWorld, 0)
    up.setFromMatrixColumn(cam.matrixWorld, 1)
    shared.sun.value.copy(out).multiplyScalar(mix(0.7, 0.42, shared.near.value)).addScaledVector(side, mix(-0.66, -0.86, shared.near.value)).addScaledVector(up, mix(0.4, 0.3, shared.near.value)).normalize()
    shared.eye.value.copy(cam.position)
    shared.gone.value = d
    shared.foc.value = shared.res.value.y / 2 / Math.tan((FOV * rad) / 2)
    // From far away the mountains are higher still, or nobody could see them.
    // The camera must not run into them either where it comes nearer than to the Alps.
    shared.tall.value = mix(FAR_TALL, NEAR_TALL, ss(0.1, 0.85, z)) * Math.min(1, d / range.near) ** 0.6
    shared.rough.value = mix(0.4, 0.8, ss(0.1, 0.85, z))
    shared.fine.value = WIDE * gl.getPixelRatio() ** 0.65
    cam.updateMatrixWorld()
    made.look(cam)
    const mid = target.set(0, 0, 0).project(cam)
    shared.globe.value.set(mid.x * 0.5 + 0.5, mid.y * 0.5 + 0.5, 0.5 / Math.tan((FOV * rad) / 2) / Math.sqrt(Math.max(0.0001, cam.position.lengthSq() - 1)))
    const each = Math.max(0.0001, cam.position.length() - 1) / (shared.foc.value / gl.getPixelRatio()) // the size of a pixel on the ground
    shimmer.px.value = gl.getPixelRatio()
    shimmer.wide.value = Math.max(0.0021 * Math.min(1, d / range.near), each * mix(17, 30, shared.near.value))
    return each
  }
  let grain = 0.001
  function paintEarth(fast) {
    const to = fast ? quick : still
    rough = fast
    shared.coarse.value = fast ? HASTE[haste][0] : 1
    // On the way down to a mountain nobody can count the spots that it looks at.
    shared.looks.value = fast ? (down ? 1 : HASTE[haste][1]) : LOOKS
    if (fast && notes) {
      gl.setRenderTarget(notes)
      const alpha = gl.getClearAlpha()
      gl.setClearAlpha(0) // where no ground is noted there is the sky
      gl.clear()
      gl.setClearAlpha(alpha)
      gl.render(made.notes, cam)
    }
    gl.setRenderTarget(to)
    gl.clear()
    gl.render(fast && notes ? made.quick : made.scene, cam)
    gl.setRenderTarget(null)
    made.picture.value = to.texture
    made.steps.value = fast && !!notes
  }
  function draw() {
    if (stale) {
      grain = place()
      paintEarth(moving)
    }
    if (stale || renamed) name()
    stale = false
    renamed = sliding
    gl.clear()
    gl.render(made.gold, cam)
  }

  /* ---------- the names ---------- */
  const point = new THREE.Vector3(),
    FADE = 350 // milliseconds that a name takes to go
  let sliding = false, // whether a name is on its way to another spot, or fading
    slide = 0.2 // which part of that way it goes until the next picture
  function put(s, high) {
    point.fromArray(s.p).multiplyScalar(1 + high)
    const facing = point.dot(target.copy(cam.position).sub(point).normalize())
    point.project(cam)
    return [(point.x * 0.5 + 0.5) * page.w, (0.5 - point.y * 0.5) * page.h, facing]
  }
  // Moves something to a spot of the page, but only if it was not there. Letters are only sharp on whole pixels, and only move smoothly between them.
  const move = (s, x, y) => {
    const k = moving ? 4 : devicePixelRatio,
      to = `translate(${Math.round(x * k) / k}px,${Math.round(y * k) / k}px)`
    if (s.at !== to) s.o.style.transform = s.at = to
  }
  function name() {
    if (down) return // they have gone, and come back when you do
    here = nearTo()
    reachable()
    fill()
    const { w, h } = page,
      screen = [8, 8, w - 8, h - 8]
    corners ||= [away, whole, every].filter((o) => !o.hidden).map((o) => [o.offsetLeft - 6, o.offsetTop - 6, o.offsetLeft + o.offsetWidth + 6, o.offsetTop + o.offsetHeight + 6])
    const now = performance.now(),
      near = [], // the places of the region that you are near to
      far = [] // and what has its name straight over it
    sliding = false
    for (const s of stops) {
      const [x, y, facing] = put(s, (s.up || 1) * 0.8 * shared.tall.value),
        edge = (s.facing = facing) && s.seen ? 0 : 1, // what has just gone does not come back at once
        seen = !s.o.disabled && facing > 0.1 + 0.05 * edge && x > 12 * edge && x < w - 12 * edge && y > 12 * edge && y < h - 12 * edge
      if (s.seen !== seen || !s.at) {
        if (s.seen) s.gone = now
        s.o.classList.toggle('far', !(s.seen = seen))
      }
      if (seen || now - s.gone < FADE) {
        // It stays with its place until it has faded out.
        ;[s.x, s.y] = [x, y]
        if (!s.w && s !== lit) [s.w, s.h] = [s.o.offsetWidth, s.o.offsetHeight]
        if (s.in && s.id) near.push(s)
        else far.push(s)
        if (!seen) sliding = true
      } else {
        // What is on the other side waits beside the screen on the side that is nearer to it, and further out the further it has to come, so
        // that a game pad finds the next one there.
        const by = turned(s.globe[0] - view.lon)
        ;[s.x, s.y] = [by < 0 ? by * 2 - s.w : w - by * -2, clamp(h * 0.4 - (s.globe[1] - view.lat) * 2, 0, h)]
        s.off = s.spot = undefined
        move(s, s.x, s.y)
      }
    }
    const boxes = [],
      size = (s) => [s.w || s.o.offsetWidth, s.h || s.o.offsetHeight],
      hits = (a, b, by) => a[0] < b[2] + by && a[2] > b[0] - by && a[1] < b[3] + by && a[3] > b[1] - by,
      show = (s, on) => s.crowded === !on || s.o.classList.toggle('crowded', (s.crowded = !on)),
      lay = (s, b) => (s === lit ? move(s, ...grow(s, b, ...(s.big ||= [s.o.offsetWidth, s.o.offsetHeight]), screen)) : move(s, b[0], b[1]))
    let path = ''
    // The mountains of a region stand close together, so their names lie round them, with lines. They only find new room while the globe stands still,
    // and go there slowly. While it turns each of them stays where it is beside its mountain, or they would leap about.
    const mine = near.filter((s) => s.seen),
      ready = !trip // on the way there all of them would still move apart
    if (ready && (!moving || mine.some((s) => !s.off))) {
      const found = spread(mine.map((s) => ({ x: s.x, y: s.y, w: size(s)[0] + 6, h: size(s)[1] + 6, spot: s.spot })), corners, screen)
      mine.forEach((s, i) => {
        if (moving && s.off) return
        const { box, line, spot } = found[i]
        s.spot = spot
        s.to = [box[0] + 3 - s.x, box[1] + 3 - s.y]
        s.line = !!line
        s.off ||= s.to
      })
    }
    for (const s of near) {
      show(s, ready && !!s.off)
      if (!s.off) continue
      const left = [s.to[0] - s.off[0], s.to[1] - s.off[1]]
      if (Math.hypot(...left) < 0.5 || calm.matches) s.off = s.to
      else {
        s.off = s.off.map((v, k) => v + left[k] * slide)
        sliding = true
      }
      const [x, y] = [s.x + s.off[0], s.y + s.off[1]],
        [a, c] = size(s),
        b = [x, y, x + a, y + c]
      lay(s, b)
      if (!s.seen || !ready) continue
      boxes.push(b)
      if (s.line) path += `M${s.x.toFixed(1)} ${s.y.toFixed(1)}L${touch(s.x, s.y, b).map((v) => v.toFixed(1)).join(' ')}`
    }
    // All others have their name straight over them, whatever happens. Where two of them meet, the one with fewer places fades out until there is room.
    const first = (s) => (s === lit ? 1000 : s.ids.length)
    for (const s of far.sort((a, b) => first(b) - first(a))) {
      const [a, c] = size(s),
        // At the edge it waits for its place to go too, so that all of it can be read and pressed.
        x = clamp(s.x - a / 2, 8, w - a - 8),
        y = clamp(s.y - 13 - Math.min(w, h) * (s.all ? 0.036 : 0.02) - c, 8, h - c - 8),
        b = [x, y, x + a, y + c]
      lay(s, b)
      if (!s.seen) continue
      const free = s === lit || ![...corners, ...boxes].some((o) => hits(b, o, s.crowded ? 10 : -2))
      show(s, free)
      if (free) boxes.push(b)
    }
    if (line.at !== path) for (const l of [shade, line]) l.setAttribute('d', (line.at = path))
    // The names of the countries give way to all of this.
    for (const c of names) {
      if ((c.o.hidden = c.g !== here)) continue
      const [x, y] = put(c, 0.006),
        [a, b] = [(c.w ||= c.o.offsetWidth) / 2, (c.h ||= c.o.offsetHeight) / 2],
        mid = clamp(x, Math.min(a + 10, x + 90), Math.max(w - a - 10, x - 90)), // one that has nearly left the screen comes back
        mine_ = [mid - a, y - b, mid + a, y + b]
      move(c, mid - a, y - b)
      c.o.classList.toggle('off', [...corners, ...boxes].some((o) => o[0] < mine_[2] && o[2] > mine_[0] && o[1] < mine_[3] && o[3] > mine_[1]))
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
  // The place that is pointed at. From far away that can be anywhere in a region.
  function under(x, y, slack) {
    const b = box(),
      off = (s) => Math.hypot(s.x + b.x - x, s.y + b.y - y),
      near = stops.filter((s) => s.seen && off(s) < slack).sort((p, q) => off(p) - off(q))[0]
    if (near || here) return near || null
    const p = ground(x, y),
      far = (g) => Math.acos(clamp(dot(p, g.p), -1, 1)) - Math.max(g.wide, g.high) / 2
    return (p && groups.filter((g) => g.stop.seen && far(g) < 0.06).sort((a, b) => far(a) - far(b))[0]?.stop) || null
  }

  // The place that is nearest to the middle of the screen.
  function middle() {
    const off = (s) => Math.hypot(s.x - page.w / 2, s.y - page.h / 2) - (s === lit ? 12 : 0) // it does not go to and fro between two
    return stops.filter((s) => s.seen).sort((a, b) => off(a) - off(b))[0]
  }
  // Gives the focus to it, so that a pad only has to turn the globe to choose one.
  function aim() {
    const s = middle()
    if (!s || document.activeElement === s.o) return
    aims = true
    s.o.focus({ preventScroll: true, focusVisible: true })
    aims = false
  }

  /* ---------- the clock ---------- */
  // How near the camera may come. The map is only fine enough for a close look where there is somewhere to ski.
  const most = () => {
    const p = spot(view.lon, view.lat)
    return Math.max(...stops.map((s) => mix(s.in ? s.in.view.z + CLOSER : CLOSEST, 0.52, ss(0.09, 0.2, Math.acos(clamp(dot(p, s.p), -1, 1))))))
  }
  // Whether somebody has a hand on the globe, or it still goes on by itself.
  const steered = () => !!(trip || finger.dragging || pinch || aiming || push.x || push.y || push.in || keys.size || spin.lon || spin.lat)
  function frame(now) {
    going = 0
    if (!open || cover) return
    listen(now)
    const moves = steered() || finger.down || stale || landed.length > 0
    // The shimmer is slow, so it does not need every picture that the screen could show.
    if (now - last < (moves || renamed ? SMOOTH : SHIMMER - 2)) return wake()
    moving = moves
    if (moves) moved = now
    else if (rough && now - moved > REST) stale = true
    keepUp(now - last, moves)
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    slide = ease(9, dt)
    let busy = false
    if (landed.length) land_()
    for (const { uniforms } of made.grounds.values()) {
      const { there } = uniforms
      if (there.value === 1) continue
      there.value = Math.min(1, there.value + dt / 0.5)
      stale = busy = moving = true
      moved = now
    }
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.long)
      const t = trip.by(trip.t)
      for (const k in view) view[k] = mix(trip.from[k], trip.to[k], t)
      view.z -= trip.over * Math.sin(Math.PI * t)
      stale = true
      if (trip.t === 1) {
        const { then } = trip
        trip = null
        view.lon = turned(view.lon)
        for (const s of stops) s.off = s.spot = undefined // on the way there were others beside them
        draw() // the names have to be there before one of them can have the focus
        then?.()
        if (!open || cover) return
      }
    } else if (!down) {
      const x = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0),
        y = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0),
        by = rolled(-push.x, push.y),
        rest = aiming ? 9 : 3.2, // a pad stops where you let go, or it would run past the place
        nearer = (keys.has('+') ? 1 : 0) - (keys.has('-') ? 1 : 0) + push.in,
        fast = Math.min(70, (grain / rad) * 620)
      if (!finger.down) {
        spin.lon += (((x + by.lon) * fast) / Math.max(0.4, Math.cos(view.lat * rad)) - spin.lon) * ease(x || by.lon ? 9 : rest, dt)
        spin.lat += ((y * 0.7 + by.lat) * fast - spin.lat) * ease(y || by.lat ? 9 : rest, dt)
        const least = (grain / rad) * 4 // slower than a few pixels a second nobody sees it move
        if (!x && !by.lon && Math.abs(spin.lon) < least) spin.lon = 0
        if (!y && !by.lat && Math.abs(spin.lat) < least) spin.lat = 0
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
    if (aiming && !down) {
      aim()
      // Once it stands still, the mountain there may be fetched.
      if (!push.x && !push.y && !push.in && !spin.lon && !spin.lat) {
        aiming = false
        if (lit?.id) fetchSoon(lit.id)
      }
    }
    // Whoever has asked for less motion has gold that lies still, and then nothing has to be drawn at all.
    if (!calm.matches || busy || trip || moves || rough || renamed) wake()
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

  // A pad turns the globe, or brings it nearer. That ends the way that it is on, unless the stick was pushed before you set off.
  function pushed(turns, nearer) {
    if (trip?.chosen) return wake() // nor does a thumb that still rests on the stick after a place was chosen. B turns back.
    if (ignored && trip && (turns || push.x || push.y) && !nearer) return
    ignored = false
    if (turns || nearer) {
      trip = null
      aiming = true
    }
    wake()
  }

  /* ---------- hands ---------- */
  const end = new AbortController(),
    on = (to, what, f, more) => to.addEventListener(what, f, { signal: end.signal, ...more }),
    apart = () => {
      const [a, b] = tips.values()
      return Math.hypot(a.x - b.x, a.y - b.y) || 1
    },
    stopOf = (e) => stops.find((s) => s.o === e.target.closest?.('.stop'))
  on(el, 'pointerdown', (e) => {
    if (e.target.closest('.back') || down) return
    if (e.pointerType !== 'mouse') {
      tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (tips.size === 2) {
        pinch = apart()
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
    if (aimed?.id) fetchOf(aimed.id)
    wake()
  })
  let trail = []
  on(el, 'pointermove', (e) => {
    if (down) return
    if (tips.has(e.pointerId)) tips.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch) {
      const now = apart()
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
        most = e.pointerType === 'mouse' ? 40 : 70 // a mouse has a wide screen to cross, and would throw the globe about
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
    if (!open || down || stage.inert || listed) return void (listed && e.key === 'Escape' && (e.preventDefault(), listed.end()))
    if (e.metaKey || e.ctrlKey || e.altKey) return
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
      const s = lit || stops.find((s) => s.id === lately?.id) || stops[0]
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
  place()
  await Promise.all(
    [[made.scene, still], [made.gold], [ahead.scene], ...(notes ? [[made.notes, notes], [made.quick, quick]] : [])].map(([s, to = null]) => {
      gl.setRenderTarget(to) // a shader for the screen is another one than that for a picture
      return gl.compileAsync(s, cam)
    }),
  )
  gl.setRenderTarget(null)
  // A graphics card only finishes a shader when something is drawn with it, so everything is drawn once while the title is still in front of it.
  gl.render(ahead.scene, cam)
  paintEarth(true)
  stale = true
  draw()
  return {
    picked: pick,
    show() {
      open = true
      size()
      say(pad.on ? signed(GLOBE.pad, pad.names) : GLOBE[matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'])
      // It comes round from the west, so that everybody sees that it turns.
      if (!calm.matches) Object.assign(view, { lon: home().lon - 75, lat: 30, z: 0 })
      fly(home(), 2.6, () => pad.on && aim())
      setTimeout(fetchLast, 2700)
      draw()
    },
    spin(x, y, nearer = 0) {
      if (down) return open ? undefined : mountain.ready.then((m) => m.spin(x, y))
      if (!x && !y && !nearer && !push.x && !push.y && !push.in) return
      Object.assign(push, { x, y, in: nearer })
      pushed(x || y, nearer)
    },
    // Until it is shown again.
    hide() {
      open = false
      trip = null
      push.x = push.y = push.in = 0
      light(null)
    },
    back,
    // Where a pad begins when nothing has the focus: at the place that is nearest to the middle. On the way to somewhere it is at none.
    begin: () => (trip || down ? (open ? null : stage.querySelector('.peak:not([hidden]) button:not(:disabled, .behind)')) : middle()?.o),
    // The next place on one side of the one that has the focus, as they lie on the screen. When there is none higher up, it is the button there.
    step(dx, dy) {
      const from = !down && stops.find((s) => s.o === document.activeElement)
      if (!from) return null
      const all = stops
        .filter((s) => s !== from && !s.o.disabled)
        .map((s) => {
          const [x, y] = [s.x - from.x, s.y - from.y],
            far = Math.hypot(x, y) || 1
          return { s, far: far * (1 + 2.5 * (1 - (x * dx + y * dy) / far)), on: (x * dx + y * dy) / far }
        })
        .filter((o) => o.on > 0.45)
        .sort((a, b) => a.far - b.far)
      return all[0]?.s.o || (dy < 0 ? (away.hidden ? every : away) : null)
    },
    choose: () => choose(stops[0]),
    ...{ visit, list },
    // Lets go of everything. The canvas must be out of sight by then.
    free() {
      open = false
      end.abort()
      cancelAnimationFrame(going)
      clearTimeout(soon)
      mountain?.ready.then((m) => m.free())
      shape.painter.terminate()
      listed?.end()
      made.free()
      ahead.free()
      for (const t of [still, quick, notes]) t && t.dispose()
      gl.dispose()
      gl.forceContextLoss()
    },
    // For the tests and for the browser's console.
    ...{ view, gl, stops },
    get first() {
      return range.first
    },
    get maps() {
      return [...made.grounds.keys()]
    },
    get mountain() {
      return mountain
    },
    get steady() {
      return !trip && !stale && !rough && !renamed && !landed.length && !asked.size
    },
    // Ends the way that the globe is on, without the pictures in between.
    finish() {
      if (trip) trip.t = 1
      frame(last + 1000)
      moving = false
      stale = true
      draw()
    },
  }
}
