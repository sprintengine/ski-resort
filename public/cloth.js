// How riders are painted. They are the one thing on the mountain that is not made of strokes: cloth, plastic, rubber and glass, worked
// out for each dot of the screen, but with the colours of the painting's own light, so that they belong to the hour that it is.
// These are only pieces of shaders. Whoever uses them brings `sun`, `foc`, the `c_` colours, `hgt`, `ground`, `fogc` and `place`, as
// paint.js does, and says where the parts of a body are.
import { DYES } from './loadout.js'
import { bone, BOOT, FORE, HAND, HEAD, HIPS, RUNNER, SHIN, THIGH, TORSO, UPPER } from './body.js'
const id = Object.fromEntries(DYES.map((k, i) => [k, i]))
const f = (v) => (Number.isInteger(v) ? `${v}.` : `${v}`)

/* ---------- for each corner ---------- */
// It needs `mat4 bone(int)`, which is where a part is in the rider's own space, `vec3 joint(int)`, which is only the place of it,
// `mat3 turn` and `vec3 spot`, which put the rider on the mountain, `vec3 dye[]` or whatever `paintOf(int)` reads, and `bagged()`, which
// is 0 for somebody without a bag.
// A sleeve, a leg and a jacket each go over two parts. A corner between them turns by a share of both round the joint, which stays
// as thick as it is when the arm is straight.
const LIMBS = [0, 1].flatMap((s) => [
  // from a joint, to a joint, how far along it begins, how thick it is, and the parts that do not count against it
  [bone(UPPER, s), bone(FORE, s), 0.45, 0.07, [bone(FORE, s)]],
  [bone(FORE, s), bone(HAND, s), 0.05, 0.056, [bone(FORE, s), bone(HAND, s)]],
  [bone(THIGH, s), bone(SHIN, s), 0.4, 0.092, [bone(SHIN, s), HIPS]],
  [bone(SHIN, s), bone(BOOT, s), 0.1, 0.09, [bone(SHIN, s), bone(BOOT, s)]],
])
export const BODY = `attribute vec4 col;varying vec3 at,q,nq,r0,r1;varying vec4 how;flat varying vec4 k;flat varying vec3 paint,second;
vec2 hold;vec3 here,out_,toSun;
// How much of the sun and of the sky one limb takes from a place.
void blocked(vec3 a,vec3 b,float r){vec3 ab=b-a,ap=here-a;float s=dot(ap,toSun),t=dot(toSun,ab),l=max(1e-5,dot(ab,ab)),m=dot(ap,ab),d=max(1e-4,l-t*t);
 vec3 c=here-a-ab*clamp(m/l,0.,1.);float far=length(c);float along=max(0.,(m*t-s*l)/d),on=clamp((m+along*t)/l,0.,1.);along=max(0.,dot(a+ab*on-here,toSun));
 float miss=length(ap+toSun*along-ab*on)-r,soft=.012+.22*along;hold.x*=1.-(1.-smoothstep(-soft,soft,miss))*smoothstep(-.01,.035,far-r)*step(1e-4,along);
 hold.y*=1.-.8*clamp(.25-dot(out_,c)/far,0.,1.)*min(1.,r*r/(far*far)*1.1);}
void drape(int limb,mat3 r){vec3 a=joint(limb),d=joint(limb+1)-a;float l=length(d);d/=l;float m=dot(here-a,d);vec3 o=here-a-d*max(0.,m),top=r[1]+r[2];top=normalize(top-d*dot(top,d));
 float thick=mix(.12,.115,clamp(m/l,0.,1.)),far=length(o),in_=smoothstep(thick,thick*.5,far);if(far>=thick)return;vec3 way=normalize(o+top*thick*in_);here+=way*thick-o;out_=normalize(mix(out_,way,.6*smoothstep(thick,thick*.85,far)));}
void body(){int b=int(col.w+.5),d=int(col.x+.5);mat4 own=bone(b);mat3 r=mat3(own);float bend=0.;
 #ifndef FAR
 if(b==${HIPS}||b==${bone(SHIN, 0)}||b==${bone(SHIN, 1)}||b==${bone(FORE, 0)}||b==${bone(FORE, 1)}){mat3 o=mat3(bone(b==${HIPS}?${TORSO}:b-1));bend=1.-dot(r[1],o[1]);
  if(col.z>0.){mat3 m=r*(1.-col.z)+o*col.z;vec3 y=normalize(m[1]),x=normalize(m[0]-y*dot(m[0],y));r=mat3(x,y,cross(x,y));}}
 #else
 if(col.z>.5)r=mat3(bone(b==${HIPS}?${TORSO}:b-1));
 #endif
 // Nothing is left of a bag that somebody has at home.
 bool bag=d==${id.PACK}||(d==${id.BLACK}||d==${id.METAL})&&b==${TORSO},none=bagged()<.5;
 here=own[3].xyz+(bag&&none?vec3(0.):r*position);out_=normalize(r*normal);
 #ifndef FAR
 // The skirt of the jacket lies on the thighs, whichever way they point.
 if(b==${HIPS}&&d!=${id.LEGS}&&position.y<.12&&col.y>.8){drape(${bone(THIGH, 0)},r);drape(${bone(THIGH, 1)},r);}
 #endif
 toSun=sun*turn;hold=vec2(1.);
 #ifdef CLOSE
 mat4 t=bone(${TORSO});vec3 hip=t[3].xyz;
 if(b!=${HIPS}&&b!=${TORSO})blocked(hip+t[1].xyz*.03,hip+t[1].xyz*.4,.15);
 if(!bag&&!none)blocked(hip+t[1].xyz*.12-t[2].xyz*.22,hip+t[1].xyz*.34-t[2].xyz*.22,.1);
 if(b!=${HEAD})blocked(joint(${HEAD}),joint(${HEAD})+vec3(0.,.02,0.),.145);
 ${LIMBS.map(([a, b, from, thick, not]) => `if(${not.map((n) => `b!=${n}`).join('&&')})blocked(mix(joint(${a}),joint(${b}),${f(from)}),joint(${b}),${f(thick)});`).join('\n ')}
 #endif
 at=spot+turn*here;mat3 w=turn*r;r0=w[0];r1=w[1];q=position;nq=bag&&none?vec3(0.):normal;k=col;paint=paintOf(d);second=paintOf(${id.YOKE});
 // Only the snow says whether the sun shines here. High up on a chair its shade is far below you.
 how=vec4(mix(ground(spot.xz,0.).z,1.,.7*smoothstep(2.5,6.,spot.y-hgt(spot.xz))),hold,bend);}
`

/* ---------- for each dot ---------- */
const table = (name, one, some) => `const float ${name}[${DYES.length}]=float[](${DYES.map((d) => f(some[d] ?? one)).join()});`
const line = (d, w) => `line(${d},${f(w)})`
export const CLOTH = `varying vec3 at,q,nq,r0,r1;varying vec4 how;flat varying vec4 k;flat varying vec3 paint,second;uniform float cloth;
${table('gloss', 0.05, { HAT: 0.55, SKI: 0.4, METAL: 0.85, POLE: 0.7, LENS: 1, BOOTS: 0.4, BLACK: 0.14, JACKET: 0.09, LEGS: 0.07, STRAP: 0.12 })}
${table('sharp', 12, { HAT: 130, SKI: 90, METAL: 50, POLE: 60, LENS: 220, BOOTS: 38, BLACK: 16, JACKET: 10, LEGS: 9 })}
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
// Noise in space, with its slope in the last three numbers.
vec4 lump(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=hash(i),b=hash(i+vec3(1,0,0)),c=hash(i+vec3(0,1,0)),e=hash(i+vec3(1,1,0)),g=hash(i+vec3(0,0,1)),h=hash(i+vec3(1,0,1)),j=hash(i+vec3(0,1,1)),l=hash(i+vec3(1));
 float k1=b-a,k2=c-a,k3=g-a,k4=a-b-c+e,k5=a-c-g+j,k6=a-b-g+h,k7=b-a+c-e+g-h-j+l;
 return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
// What a shiny thing sees: snow, a jagged row of mountains, and the sky of the hour.
vec3 seen(vec3 r){vec2 w=normalize(r.xz+1e-4);float hill=.07+.17*lump(vec3(w*2.7,2.)).x+.05*lump(vec3(w*10.,5.)).x;vec3 s=mix(c_low,mix(c_mid,c_top,smoothstep(.3,.9,r.y)),smoothstep(.05,.45,r.y));s=mix(mix(c_rockA,c_shade,.6),s,smoothstep(hill-.02,hill+.02,r.y));return mix(mix(c_lit,c_shade,.4-.3*r.y),s,smoothstep(-.05,.03,r.y));}
float dot_;
float line(float d,float w){return min(1.,w/dot_)*smoothstep(w*.5+dot_*.6,max(0.,w*.5-dot_*.6),abs(d));}
float inside(float d){return smoothstep(dot_*.6,-dot_*.6,d);}
float slot(vec2 p,vec2 a,vec2 b,float r){vec2 e=b-a,w=p-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.))-r;}
// The sign on the bag, the jacket and the helmet: two mountains.
float peaks(vec2 p,float s){p/=s;float a=max(abs(p.x+.28)*.86+p.y*.5-.42,-p.y-.36),b=max(abs(p.x-.42)*.86+p.y*.5-.2,-p.y-.36);return min(a,b)*s;}
void main(){
 int id=int(k.x+.5),part=int(k.w+.5);float side=part>=10?1.:-1.;if(part>=10)part-=7;
 vec3 v=normalize(cameraPosition-at),x=normalize(r0),y=normalize(r1-x*dot(x,r1)),n=normalize(nq);mat3 r=mat3(x,y,cross(x,y));float far=length(cameraPosition-at),ao=k.y*how.z,seam=0.,shine=gloss[id];
 dot_=far/foc;vec3 col=paint;bool coat=id==${id.JACKET}||id==${id.LEGS},soft=coat||id==${id.WOOL}||id==${id.TRIM}||id==${id.PACK}||id==${id.GLOVES};
 // Folds: long soft ones wherever cloth hangs, and creases that come where a joint is bent, on the inside of the bend.
 float deep=soft?smoothstep(34.,12.,far)*cloth:0.;vec3 slope=vec3(0.);float low=0.;
 if(deep>0.){
  float much=id==${id.LEGS}?1.:id==${id.JACKET}?.85:.35,close=0.,ends=0.;
  if(part==${SHIN}){close=exp(-q.y*q.y/.013);ends=smoothstep(.16,.34,q.y);much*=.55+.45*close+.5*ends;}
  else if(part==${FORE}){close=exp(-q.y*q.y/.009);ends=smoothstep(.08,.2,q.y);much*=.6+.5*close+.4*ends;}
  else if(part==${HIPS}){close=exp(-pow((q.y-.05)/.1,2.));much*=1.+.5*close;}
  vec3 s=part==${HIPS}?vec3(7.,11.,7.):vec3(9.,15.,9.),z=q*s+float(part)*3.7+side*1.9;z.y+=(q.x-q.z)*9.;vec4 a=lump(z),b=lump(z*2.3+7.);
  vec3 da=a.yzw*s+vec3(a.z*9.,0.,-a.z*9.);float t=2.*a.x-1.,e=sqrt(t*t+.05);slope+=much*.017*(t/e)*-2.*da;low+=much*(1.-e);
  slope+=much*.005*b.yzw*s*2.3;low+=much*.2*(b.x-.5);
  // The creases run round the limb, and are deepest where the cloth is pushed together.
  float press=(close*smoothstep(.02,.7,how.w)*(part==${HIPS}?smoothstep(-.1,.12,q.z):part==${SHIN}?smoothstep(.05,-.07,q.z):smoothstep(-.06,.05,q.z))+ends*.42)*(coat?1.:0.);
  if(press>.01){float p=q.y*92.+5.*a.x+q.x*8.,c=cos(p),h=sin(p);slope+=press*.0085*c*(vec3(8.,92.,0.)+5.*da);low+=press*.35*h;}
  slope*=deep*1.7;n=normalize(n-(slope-n*dot(slope,n)));ao*=1.+deep*.75*min(0.,low-.35);}
 // What is sewn and printed on it. Lines that are thinner than a dot of the screen fade away.
 float tone=1.,mark=0.;vec3 ink=c_lit;
 #ifndef FAR
 if(id==${id.JACKET}){
  if(part==${HIPS}){float ax=abs(q.x),front=step(0.,q.z),yoke=q.y-(q.z>0.?.3+.5*max(0.,ax-.03):.38);
   seam=max(front*${line('q.x', 0.006)},.7*front*${line('ax-.021', 0.003)});seam=max(seam,.8*${line('yoke', 0.0035)});seam=max(seam,.8*${line('q.y+.1-.05*smoothstep(-.02,.13,q.z)', 0.003)});
   float pocket=slot(vec2(ax,q.y),vec2(.105,.09),vec2(.142,-.035),0.);seam=max(seam,front*${line('pocket', 0.006)});seam=max(seam,front*.6*${line('pocket-.011', 0.0025)});
   if(q.x>0.&&q.z>0.)mark=inside(peaks(q.xy-vec2(.098,.262),.03));
   tone=inside(-yoke);}
  else if(part==${TORSO}){tone=1.;seam=step(0.,q.z)*step(.1,q.z)*${line('q.x', 0.006)}*step(q.y,.62);}
  else {float yoke=q.y+.215+.03*sin(atan(q.x,q.z)+1.);seam=.8*${line('yoke', 0.0035)};tone=inside(yoke);
   float back=slot(vec2(atan(q.x*side,-q.z)*.07,q.y),vec2(.012,-.17),vec2(.03,.12),0.);seam=max(seam,.55*step(-.2,q.y)*${line('back', 0.003)});}
  col=mix(col,second,tone);}
 else if(id==${id.LEGS}&&part==${SHIN}){float outer=atan(q.z,q.x*side);seam=.7*step(cos(outer),1.)*step(0.,cos(outer))*${line('q.z+.012', 0.0035)};
  float pocket=slot(vec2(outer*.1,q.y),vec2(.052,-.3),vec2(.062,-.17),0.);seam=max(seam,step(0.,cos(outer))*max(${line('pocket', 0.006)},.6*${line('pocket-.012', 0.0025)}));
  float knee=slot(vec2(q.x,q.y),vec2(0.,-.045),vec2(0.,.05),.05);seam=max(seam,.6*step(0.,q.z)*${line('knee', 0.003)});
  float guard=.29-.1*smoothstep(.01,-.06,q.x*side)-q.y;tone=inside(guard);seam=max(seam,.6*${line('guard', 0.003)});col*=mix(1.,.72,tone);}
 // A row of zigzag goes round a woolly hat, and the wool is pale where it is thick.
 else if(id==${id.WOOL}){float a=atan(q.x,q.z)*3.501,z=q.y-.1-.016*abs(fract(a)*2.-1.);col=mix(col*(.94+.1*how.x),vec3(1.,.95,.86),max(line(z,.0085),max(line(q.y-.085,.004),line(q.y-.133,.004)))*.92*step(q.y,.17));}
 else if(id==${id.HAT}){vec2 p=vec2(abs(q.x),q.z);float hole=min(slot(p,vec2(.028,.045),vec2(.032,.1),.0065),min(slot(p,vec2(.03,-.035),vec2(.03,.018),.0065),slot(p,vec2(.032,-.115),vec2(.03,-.062),.0065)));hole=min(hole,min(slot(p,vec2(.074,-.01),vec2(.079,.05),.006),slot(p,vec2(.076,-.085),vec2(.074,-.037),.006)));hole+=step(q.y,.05);
  mark=inside(hole);ink=paint*.16;float lip=line(hole-.005,.005);col*=1.-.22*lip;shine*=1.-.8*mark;
  float stripe=step(0.,q.y)*inside(abs(abs(q.x)-.0525)-.0045)*(1.-mark);col=mix(col,col*.55+.06,stripe*.75);}
 else if(id==${id.SKI}&&part==${RUNNER}&&q.y<.2){float z=q.z,w=abs(q.x);float a=inside(abs(z-.5-w*1.4)-.05),b=inside(abs(z-.38-w*1.4)-.014),c=inside(abs(z+.46+w*1.4)-.09);tone=max(max(a,b),c);col=mix(col,col*.42+vec3(.03,.02,.09),tone);
  mark=inside(peaks(vec2(q.x,z-.66),.045))+inside(max(w-.0035,abs(z-.12)-.16));}
 else if(id==${id.PACK}){seam=.8*step(q.z,-.16)*${line('q.y-.342', 0.004)};seam=max(seam,step(q.z,-.285)*.8*${line('q.y-.205', 0.005)});mark=step(q.z,-.29)*inside(peaks(q.xy-vec2(0.,.135),.05));}
 else if(id==${id.BOOTS}){if(part==${BOOT})seam=.7*step(0.,q.y)*${line('q.z-.1', 0.003)};else {tone=inside(.352-q.y);seam=.6*${line('q.y-.352', 0.003)};col*=mix(1.18,1.,tone);}}
 else if(id==${id.STRAP}&&abs(q.y-.017)<.03&&q.z<.1){mark=.75*(${line('q.y-.026', 0.0035)}+${line('q.y-.008', 0.0035)});ink=mix(c_lit,paint,.35);}
 else if(id==${id.SKIN}){float lip=exp(-pow(q.x/.026,4.))*smoothstep(.0135,.009,abs(q.y+.0845)),mouth=${line('q.y+.0838-.12*q.x*q.x/.026', 0.0028)}*smoothstep(.03,.024,abs(q.x));float cold=exp(-dot(vec2(abs(q.x)-.055,q.y+.055),vec2(abs(q.x)-.055,q.y+.055))/.0009)+.8*exp(-dot(q.xy+vec2(0.,.05),q.xy+vec2(0.,.05))/.0003);
  col=mix(col,col*vec3(.98,.62,.6),.75*lip);col=mix(col,col*vec3(1.05,.72,.7),.45*cold);col*=1.-.55*mouth;}
 #endif
 // The threads can only be seen from very near.
 if(soft&&far<2.6){vec2 p=(abs(nq.x)>abs(nq.z)?q.zy:q.xy)*mat2(.8,.6,-.6,.8)*1900.;col*=1.+.06*sin(p.x)*sin(p.y)*smoothstep(2.6,1.,far)*cloth;}
 col*=1.-.5*seam;ao*=1.-.18*seam;col=mix(col,ink,clamp(mark,0.,1.)*.92);
 // The light. The side away from the sun is in the colour of the shade, and the snow throws light up from below.
 n=normalize(r*n);float nv=max(0.,dot(n,v)),nl=dot(n,sun),lit=how.x*mix(1.,how.y,.9),l=smoothstep(-.12,.7,nl)*mix(.12,1.,lit),rim=pow(1.-nv,3.2);
 vec3 shade=col*mix(c_deep,vec3(.72),.34)*(.86+.22*n.y),sunny=col*mix(vec3(1.),c_lit,.7)*1.1,a=mix(shade,sunny,l);
 a=mix(a,a*mix(vec3(1.),c_warm,.5)*1.06,4.*l*(1.-l)*.5*lit);a=mix(vec3(dot(a,vec3(.3,.55,.15))),a,mix(1.3,1.12,l));
 a*=mix(1.,ao,.85);a+=col*mix(c_shade,c_lit,.4*lit)*.34*max(0.,.3-n.y)*mix(.5,1.,ao);
 vec3 m=reflect(-v,n),sky=mix(c_low,c_mid,smoothstep(0.,.5,m.y));bool glossy=id==${id.HAT}||id==${id.SKI}||id==${id.BOOTS}||id==${id.METAL}||id==${id.LENS};if(glossy)sky=seen(m);
 a+=sky*rim*(soft?.17:id==${id.SKIN}?.1:.34)*(.4+.6*max(0.,n.y*.5+.5))*ao;
 a+=c_sun*shine*pow(max(0.,dot(normalize(v+sun),n)),sharp[id])*lit*smoothstep(0.,.1,nl)*(1.-.55*dot(a,vec3(.33)));
 if(glossy)a=mix(a,sky,(id==${id.METAL}?.4:.05)+.32*rim*ao);
 if(id==${id.SKIN})a+=col*vec3(.24,.06,.03)*(1.-abs(l*2.-1.))*.6;
 // The goggles: a tint that changes from top to bottom, the mountains in it, two slanted streaks and the sun.
 if(id==${id.LENS}){float h=(q.y-.017)/.052;vec3 tint=mix(mix(paint,vec3(1.,.95,.75),.12),paint*vec3(.34,.16,.42),smoothstep(-.9,1.,h+q.x*2.));float slash=inside(abs(q.x+.052-q.y*.42)-.0085)+.6*inside(abs(q.x+.031-q.y*.42)-.003);
  a=mix(tint*(.5+.6*mix(.35,1.,l)),sky,.24+.55*rim)+slash*.16*vec3(1.,.96,.9);a+=c_sun*pow(max(0.,dot(m,sun)),240.)*lit*1.6;a*=mix(1.,k.y,.5);}
 gl_FragColor=vec4(fogc(a,at),1.);}
`
