/* Street-level view. Draws the blocks around you with three.js from the same lots, buildings and plan as the map.
   Sizes, heights, street trees and lights are city data. Year, stories, front material, roof type and which houses
   were built together come from DC HistoryQuest (historic permits). Windows, doors, porches and colors are drawn to suit that record. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js';
const R=420,EYE=1.65,{PI,sin,cos,hypot,min,max,round,floor,abs,sqrt,pow}=Math;
const REDS=['#8a4838','#7c3f32','#96543f','#a26249','#854a3c','#74443a'],BUFF=['#b89a74','#c2a985','#a98a66'],PAINT=['#d9d2c2','#c9c4b8','#8f9896','#a9ad98','#d2bd8d','#6f8291','#5b6166','#a8785f','#87919e','#e3ded2'],WOOD=['#d7d2c5','#9aa6a4','#c7b88f','#7d8a93','#b4a294','#dcd6ca'],SLATE=['#5a5f68','#4d5158','#66605f','#58635f'],STONE=['#b9ae9b','#a79d8c','#c6bca8'],AWN=['#7e2f2a','#24506a','#2d5e4c','#1E2747','#b57a25','#6b2d52'];
/* aU: metres along the wall, metres up, wall length, wall height
   aK: style, seed, raised base, door (1 first bay, 2 last bay, 3 middle)   aM: surface, stories, window head, first floor type */
const VERT=`attribute vec4 aU;attribute vec4 aK;attribute vec4 aM;varying vec4 vU;flat varying vec4 vK;flat varying vec4 vM;varying vec3 vW;
#include <common>`,FRAG=`varying vec4 vU;flat varying vec4 vK;flat varying vec4 vM;varying vec3 vW;uniform vec3 uSun;vec3 gE=vec3(0.);
float h1(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float bx(vec2 p,vec2 a,vec2 b,vec2 w){vec2 s=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return s.x*s.y;}
float ln(float x,float h,float w){return 1.-smoothstep(h-w*.6,h+w,x);}
vec3 surf(float m,vec2 p,vec3 c,float sd,float far){float keep=1.-smoothstep(.012,.045,far);vec3 o=c*(.93+.12*ns(p*vec2(.55,.35)+sd*3.))*(.97+.05*ns(p*3.1+sd));
 if(m<1.5){float pt=step(.5,m);vec2 b=p/vec2(.213,.0745);float row=floor(b.y);b.x+=.5*mod(row,2.);vec2 id=floor(b),f=fract(b);vec2 e=min(f,1.-f)*vec2(.213,.0745);float j=max(ln(e.x,.005,fwidth(p.x)),ln(e.y,.005,fwidth(p.y)));
  float t=h2(id+sd);vec3 br=o*(1.+(t-.5)*mix(.34,.05,pt));br=mix(br,br*vec3(.62,.60,.62),step(.93,t)*(1.-pt));vec3 mo=mix(mix(c,vec3(.50,.46,.41),.55),o*.86,pt);br*=1.-.18*(1.-smoothstep(0.,.35,f.y))*keep;o=mix(mix(o,mo,.13),mix(br,mo,j),keep);}
 else if(m<2.5){vec2 b=p/vec2(.95,.42);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);vec2 e=min(f,1.-f)*vec2(.95,.42);float j=max(ln(e.x,.006,fwidth(p.x)),ln(e.y,.006,fwidth(p.y)));o*=1.+(h2(floor(b)+sd)-.5)*.13;o*=.94+.1*ns(p*9.);o=mix(o,o*.62,j*keep);}
 else if(m<3.5){float f=fract(p.y/.135);o*=1.-.38*(1.-smoothstep(.02,.14,f))*(1.-smoothstep(.02,.07,far));o*=.97+.06*ns(p*vec2(1.2,22.));}
 else if(m<4.5){o*=.95+.1*ns(p*14.);}
 else if(m<5.5){vec2 b=p/vec2(1.1,1.62);vec2 f=fract(b),e=min(f,1.-f)*vec2(1.1,1.62);float j=max(ln(e.x,.006,fwidth(p.x)),ln(e.y,.006,fwidth(p.y)));o*=1.+(h2(floor(b)+sd)-.5)*.05;o=mix(o,o*.6,j*keep);}
 else if(m<6.5){vec2 b=p/vec2(.26,.19);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);o*=1.+(h2(floor(b)+sd)-.5)*.38*(1.-smoothstep(.03,.12,far));o*=1.-.34*(1.-smoothstep(.0,.16,f.y))*keep;o*=1.-.3*ln(min(f.x,1.-f.x)*.26,.006,fwidth(p.x))*keep;}
 return o;}
vec3 N_,U_,V_;
vec3 refl(float r){vec3 R=reflect(-V_,N_);float a=atan(R.x,R.z)*7.;float sky=smoothstep(.0,.05,R.y-(.16+.22*h1(floor(a))+.05*h1(floor(a*3.))));vec3 s=mix(vec3(.62,.70,.77),vec3(.26,.44,.68),clamp(R.y*1.3,0.,1.));return mix(vec3(.13,.115,.10)*(.7+.6*h1(floor(a)+3.)),s,sky);}
/* one glazed opening a..b in cell space, set back by dp; cols x rows of panes */
vec4 win(vec2 q,vec2 a,vec2 b,vec2 w,float dp,vec2 pn,float sash,float r,vec3 fr,vec3 c,float warm){float k=bx(q,a,b,w);if(k<.002)return vec4(c,0.);
 float vn=max(dot(V_,N_),.10);vec2 vt=vec2(dot(V_,U_),V_.y)/vn;vec2 g=q-vt*dp;g=mix(q,g,step(length(vt*dp),1.6));vec2 w2=w*1.2;float in_=bx(g,a,b,w2);
 float sn=dot(uSun,N_),lit=1.;if(sn>.02){vec2 st=vec2(dot(uSun,U_),uSun.y)/sn;lit=bx(g+st*dp,a,b,w2+.015);}
 vec3 rev=c*(g.y>b.y?.38:g.y<a.y?1.02:.6);vec2 sz=b-a,t=(g-a)/sz;float fw=.055;
 float f=1.-bx(g,a+fw,b-fw,w2);if(sash>.5)f=max(f,1.-smoothstep(.022,.022+w2.y*1.5,abs(t.y-.5)*sz.y));
 if(pn.x>1.5){float u=fract(t.x*pn.x);u=min(u,1.-u)*sz.x/pn.x;f=max(f,(1.-smoothstep(.016,.016+w2.x*1.5,u)));}
 if(pn.y>1.5){float hv=sash>.5?(t.y-.5)*2.:t.y;if(hv>0.){float u=fract(hv*pn.y);u=min(u,1.-u)*sz.y/pn.y*(sash>.5?.5:1.);f=max(f,1.-smoothstep(.012,.012+w2.y*1.5,u));}}
 vec3 R=refl(r);float fz=.10+.85*pow(1.-clamp(dot(V_,N_),0.,1.),3.);
 vec2 gi=(g-vt*.22-a)/sz;float cur=0.;vec3 ins=vec3(.035,.038,.042);
 if(r>.40){float drop=r>.72?.38+.5*h1(r*71.):0.;if(drop>0.){cur=smoothstep(1.-drop-.01,1.-drop+.01,gi.y);ins=mix(ins,vec3(.68,.65,.58)*(.9+.1*sin(gi.y*120.)),cur);}else{cur=smoothstep(.27,.25,min(gi.x,1.-gi.x));ins=mix(ins,mix(vec3(.66,.62,.55),vec3(.45,.49,.52),step(.55,h1(r*33.)))*(.82+.18*sin(gi.x*70.)),cur);}}
 float on=step(r,.10)*warm;vec3 em=on*vec3(.62,.44,.22)*(1.-.5*cur);
 vec3 o=mix(ins*mix(.55,1.,lit),fr*mix(.6,1.,lit),f);float gl=(1.-f)*in_*k;gE+=gl*(R*fz*.85+em*.7);o=mix(rev,o,in_);return vec4(o,k);}
vec3 facade(vec3 c){float st=vK.x,sd=vK.y,sm=vM.x;vec2 p=vU.xy;float L=vU.z,H=vU.w;vec2 w=max(fwidth(p)*.7,vec2(.0025));float far=max(w.x,w.y);
 if(st<-1.5){float y=p.y/H;float a=abs(fract(p.x/.125)-.5)*.125;if(y<.90&&y>.10){if(far<.035){if(a>.016)discard;}else if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),4.)>.5)discard;}else if(y<.06)discard;return c;}
 if(st<-.5){return sm>6.5?surf(0.,p,c,sd,far)*(1.-.25*exp(-p.y*2.)):sm>.5?surf(sm,p,c,sd,far):c;}
 N_=normalize(cross(dFdx(vW),dFdy(vW)));V_=normalize(cameraPosition-vW);if(dot(N_,V_)<0.)N_=-N_;U_=vec3(N_.z,0.,-N_.x);
 if(st>7.5){vec4 g=win(p,vec2(0.),vec2(L,H),w,.06,vec2(L>1.2?2.:1.,1.),1.,h1(sd*3.),vec3(.80,.79,.75),c,1.);return mix(c,g.rgb,g.a);}
 float B=vK.z;vec3 base=surf(sm,p,c,sd,far);
 base*=1.-.30*exp(-p.y*1.9);base*=1.-.16*smoothstep(.9,0.,H-p.y)*step(.5,st);
 base*=1.-.10*smoothstep(.35,.9,ns(vec2(p.x*2.3+sd,p.y*.16)));
 if(st<.5)return base;
 vec3 trim=mix(vec3(.78,.74,.66),vec3(.60,.55,.48),step(.62,h1(sd+2.)));vec3 fc=mix(vec3(.84,.83,.79),mix(vec3(.10,.11,.12),vec3(.20,.27,.25),step(.5,h1(sd+6.))),step(.70,h1(sd+5.)));
 bool shop=abs(st-3.)<.5||abs(st-6.)<.5,mod_=st>4.5&&st<6.5;float G=shop?4.2:B;
 if(shop&&p.y<G){float n=max(1.,floor(L/3.7+.5)),cw=L/n,i=floor(p.x/cw);vec2 q=vec2(p.x-i*cw,p.y);float r=h1(sd*3.+i);vec3 pier=mod_?mix(c,vec3(.30),.45)*.8:surf(mod_?7.:sm,p,c*.82,sd,far);
  vec3 sg=h1(sd+floor(i/2.))>.66?vec3(.11,.15,.27):h1(sd+floor(i/2.))>.33?vec3(.33,.12,.09):vec3(.10,.19,.15);vec3 o=pier;o=mix(o,sg,bx(q,vec2(.12,3.28),vec2(cw-.12,3.92),w));o=mix(o,vec3(.85,.82,.74),bx(q,vec2(cw*.28,3.50),vec2(cw*.72,3.70),w)*(.45+.55*step(.45,fract(p.x*4.7+h1(i)))));
  float d=mod(i+floor(sd*5.),2.);bool dc_=d<.5&&cw>2.2;vec4 g=win(q,vec2(.24,dc_?.05:.62),vec2(cw-.24,3.16),w,dc_?.35:.12,dc_?vec2(3.,1.):vec2(2.,1.),0.,.3+.1*r,vec3(.09),pier*.8,0.);o=mix(o,g.rgb,g.a);
  float it=dc_?0.:bx(q,vec2(.34,.72),vec2(cw-.34,1.15+.35*ns(vec2(p.x*3.,sd))),w+.04);vec3 ic=mix(vec3(.16,.10,.06),vec3(.10,.12,.12),ns(p*2.3+sd));gE+=g.a*(ic*it*.8*(.6+.8*ns(p*vec2(7.,5.)))+vec3(.075,.06,.04)*smoothstep(1.2,3.1,q.y)*(.6+.8*ns(vec2(p.x*1.3,sd))));
  if(dc_){float m=abs(q.x-cw*.5);o=mix(o,vec3(.06),g.a*max(bx(q,vec2(.3,2.35),vec2(cw-.3,2.47),w),ln(abs(m-.02),.03,w.x)*step(q.y,2.4)));}
  return o*(1.-.25*exp(-p.y*2.));}
 if(!shop&&p.y<B){vec3 fo=sm>2.5&&sm<3.5?surf(0.,p,vec3(.36,.20,.16),sd,far):B>.5?surf(2.,p,vec3(.45,.42,.37),sd,far):base;fo*=1.-.35*exp(-p.y*2.5);float n=max(1.,floor(L/2.6+.5)),cw=L/n,i=floor(p.x/cw);if(st<1.5&&B>.8){vec4 g=win(vec2(p.x-i*cw,p.y),vec2(cw*.5-.42,.28),vec2(cw*.5+.42,B-.2),w,.14,vec2(2.,1.),0.,.3,fc,fo,0.);fo=mix(fo,g.rgb,g.a);}return mix(fo,trim,smoothstep(B-.12-w.y,B-.12+w.y,p.y)*.7);}
 float top=mod_?.5:.75,nf=max(1.,vM.y),fh=(H-G-(st>6.5?0.:top*.5))/nf,f=min(nf-1.,floor((p.y-G)/fh));vec2 q;float n,cw,i,ww,wh,sl;vec2 pn=vec2(1.);float sash=1.,ff=vM.w;
 if(st<1.5){n=L<2.3?1.:L<5.9?2.:max(2.,floor(L/2.1+.5));ww=.96;wh=min(1.75,fh*.58);sl=.72;if(h1(sd+8.)>.45)pn=vec2(3.,2.);if(ff>.5&&f<.5&&n>1.5){ww=1.75;n=2.;pn=vec2(3.,1.);sash=0.;}}
 else if(st<3.5){n=max(1.,floor(L/2.9+.5));ww=h1(sd+1.)>.5?1.7:1.1;wh=1.6;sl=.82;pn=ww>1.5?vec2(2.,1.):vec2(3.,2.);if(ff>1.5){pn=vec2(4.,3.);sash=0.;ww=1.9;}}
 else if(st<4.5){n=max(1.,floor(L/3.6+.5));ww=2.5;wh=min(2.3,fh*.64);sl=.8;pn=vec2(4.,3.);}
 else if(st<6.5){n=max(1.,floor(L/3.3+.5));ww=h1(sd+floor(p.x*n/L)*1.7)>.6?1.35:2.15;wh=2.15;sl=.42;pn=vec2(ww>2.?2.:1.,1.);sash=0.;}
 else {n=max(1.,floor(L/3.9));ww=.84;wh=min(1.45,fh*.5);sl=.9;}
 cw=L/n;i=floor(p.x/cw);q=vec2(p.x-i*cw,p.y-G-f*fh);ww=min(ww,cw*.74);wh=min(wh,fh-sl-.32);float x0=(cw-ww)*.5,x1=x0+ww,r=h1(sd*17.+i*3.7+f*11.3);
 if(st>6.5&&(h1(sd*5.+i*2.3+f)<.38||L<2.6))return base;
 if(mod_){vec3 alt=surf(0.,p,mix(c,vec3(.30,.20,.17),.72),sd,far);if(mod(floor(i/2.)+floor(sd),2.)<.5)base=alt*(1.-.25*exp(-p.y*1.9));base=mix(base,vec3(.17,.175,.18),(1.-smoothstep(.07,.07+w.y,q.y))*.75);}
 float dr=0.;if(f<.5&&vK.w>.5){float di=vK.w>2.5?floor(n*.5):vK.w>1.5?n-1.:0.;if(abs(i-di)<.5)dr=vK.w>2.5?2.:1.;}
 if(dr>.5){float hw=dr>1.5?min(1.,cw*.36):.5,mx=cw*.5;vec3 o=mix(base,trim,bx(q,vec2(mx-hw-.17,0.),vec2(mx+hw+.17,2.86),w));
  vec4 tr=win(q,vec2(mx-hw,2.24),vec2(mx+hw,2.66),w,.16,vec2(1.),0.,.2,fc,trim,0.);o=mix(o,tr.rgb,tr.a);float a=h1(sd+9.);vec3 dc=a>.8?vec3(.38,.10,.08):a>.6?vec3(.07,.15,.23):a>.4?vec3(.09,.19,.14):a>.2?vec3(.27,.15,.08):vec3(.06);
  float k=bx(q,vec2(mx-hw,0.),vec2(mx+hw,2.16),w);vec2 g=q-vec2(dot(V_,U_),V_.y)/max(dot(V_,N_),.12)*.16;vec2 t=(g-vec2(mx-hw,0.))/vec2(hw*2.,2.16);vec3 d=dc;
  if(dr>1.5){vec4 z=win(q,vec2(mx-hw,.0),vec2(mx+hw,2.16),w,.2,vec2(2.,1.),0.,.35,vec3(.08),trim,0.);d=z.rgb;}
  else{float pa=bx(vec2(abs(t.x-.5),fract(t.y*3.)),vec2(.07,.12),vec2(.38,.88),vec2(.02+w.x));d=dc*(1.-.28*pa);float lt=bx(t,vec2(.2,.70),vec2(.8,.93),vec2(.01+w.x));d=mix(d,vec3(.06),lt);gE+=k*lt*refl(r)*.3;d=mix(trim*.55,d,bx(t,vec2(0.),vec2(1.),vec2(.01)));}
  return mix(o,d,k);}
 float hd=vM.z;vec2 qa=q;if(hd>1.5){float t=(q.x-x0-ww*.5)/(ww*.5);qa.y+=.17*t*t;}
 vec3 o=base;
 if(!mod_){if(hd>1.5){float a=bx(qa,vec2(x0-.1,sl+wh),vec2(x1+.1,sl+wh+.25),w);o=mix(o,c*.72*(.85+.3*step(.12,fract(p.x*13.3))*(1.-smoothstep(.01,.04,far))),a);}else if(hd>.5)o=mix(o,trim*(.95+.08*ns(p*9.)),bx(q,vec2(x0-.13,sl+wh),vec2(x1+.13,sl+wh+.2),w));
  o=mix(o,trim,bx(q,vec2(x0-.1,sl-.11),vec2(x1+.1,sl),w));o*=1.-.35*bx(q,vec2(x0-.06,sl-.22),vec2(x1+.06,sl-.11),w+.03);}
 vec4 g=win(qa,vec2(x0,sl),vec2(x1,sl+wh),w,mod_?.13:.19,pn,sash,r,mod_?vec3(.07,.075,.08):fc,base,1.);o=mix(o,g.rgb,g.a);
 if(shop&&q.y<.2&&f<.5)o=mix(o,trim,1.-smoothstep(.16-w.y,.16+w.y,q.y));
 return o;}
#include <common>`;
const hx=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},hash=i=>{const x=sin(i*127.1+311.7)*43758.5453;return x-floor(x)};
const cw=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}return a};
const mid=r=>{let x=0,y=0;for(const p of r){x+=p[0];y+=p[1]}return[x/r.length,y/r.length]};
class Mesh3{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.k=[];this.m=[];this.M=[0,0,0,0];this.l=[];this.i=[]}
 v(x,y,z,n,c,u,k,l){this.p.push(x,z,-y);this.n.push(n[0],n[2],-n[1]);this.c.push(...c);this.u.push(...u);this.k.push(...k);this.m.push(...this.M);this.l.push(l);return this.p.length/3-1}
 wall(a,b,z0,z1,c,k,l,base=z0){const L=hypot(b[0]-a[0],b[1]-a[1]);if(L<.05||z1-z0<.02)return;const n=[(b[1]-a[1])/L,-(b[0]-a[0])/L,0],H=z1-base,q=[[a,z0,0],[b,z0,L],[b,z1,L],[a,z1,0]].map(([p,z,u])=>this.v(p[0],p[1],z,n,c,[u,z-base,L,H],k,l));this.i.push(q[0],q[1],q[2],q[0],q[2],q[3])}
 flat(rs,z,c,l,dn=0){const V=r=>r.map(p=>new THREE.Vector2(p[0],p[1]));let t;try{t=THREE.ShapeUtils.triangulateShape(V(rs[0]),rs.slice(1).map(V))}catch(e){return}const o=this.p.length/3;for(const r of rs)for(const p of r)this.v(p[0],p[1],z,[0,0,dn?-1:1],c,[0,0,1,1],[-1,0,0,0],l);for(const f of t){const[A,B,C]=f.map(i=>rs.flat()[i]);const s=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);(s>0)!==!!dn?this.i.push(o+f[0],o+f[1],o+f[2]):this.i.push(o+f[0],o+f[2],o+f[1])}}
 prism(r,z0,z1,c,l,cap=1){r=cw(r)<0?r.slice().reverse():r;for(let i=0;i<r.length;i++)this.wall(r[i],r[(i+1)%r.length],z0,z1,c,[-1,0,0,0],l);if(cap){this.flat([r],z1,c,l);if(z0>1.3)this.flat([r],z0,c,l,1)}}
 geo(){const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('aU',this.u,4);f('aK',this.k,4);f('aM',this.m,4);f('aL',this.l,1);g.setIndex(this.i);return g}}
const inside=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};

export function create(x){ // x: what the page shares, see streetCtx() in index.html
 const box=x.el,cv=document.createElement('canvas');cv.tabIndex=0;box.prepend(cv);
 const ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=.92;
 const uSun={value:new THREE.Vector3(0,1,0)},sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.25,1500),HAZE=new THREE.Color('#cbd8e2');sc.fog=new THREE.Fog(HAZE,130,R-10);cam.rotation.order='YXZ';
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1200,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){float h=clamp(normalize(v).y,0.,1.);vec3 c=mix(vec3(.62,.71,.79),vec3(.10,.27,.62),pow(h,.55));gl_FragColor=vec4(c*1.15,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));sky.renderOrder=-20;sc.add(sky);
 sc.add(new THREE.HemisphereLight('#dbe4ee','#94897a',2.5));const sun=new THREE.DirectionalLight('#fff0d8',3.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:700});sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;sc.add(sun,sun.target);
 const mat=new THREE.MeshLambertMaterial({vertexColors:true});mat.onBeforeCompile=s=>{s.uniforms.uSun=uSun;s.vertexShader=s.vertexShader.replace('#include <common>',VERT).replace('#include <begin_vertex>','#include <begin_vertex>\nvU=aU;vK=aK;vM=aM;vW=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>',FRAG).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=facade(diffuseColor.rgb);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;')};
 const gmat=new THREE.MeshLambertMaterial({vertexColors:true,depthWrite:false,depthTest:false});
 const plane=new THREE.Mesh(new THREE.CircleGeometry(1100,40).rotateX(-PI/2),new THREE.MeshLambertMaterial({color:'#8f9f70',depthWrite:false,depthTest:false}));plane.renderOrder=-10;plane.receiveShadow=true;sc.add(plane);
 const wirem=new THREE.LineBasicMaterial({color:'#F0A83A'});
 // trees and lamps, drawn as copies of a few shapes
 const merge=a=>{const p=[];for(const g of a){const q=g.index?g.toNonIndexed():g;p.push(...q.attributes.position.array)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g};
 // a spray of leaves, painted once and used on every leaf card
 const spray=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);for(let i=0;i<150;i++){const a=hash(i+.3)*6.283,d=pow(hash(i+40.7),.62)*104,l=13+hash(i+80.1)*11,v=round(150+hash(i+120.9)*105);g.save();g.rotate(a);g.translate(d,0);g.rotate((hash(i+160.2)-.5)*2.4);g.fillStyle=`rgb(${v},${v},${round(v*.86)})`;g.beginPath();g.moveTo(-l*.7,0);g.quadraticCurveTo(0,-l*.52,l*.8,0);g.quadraticCurveTo(0,l*.52,-l*.7,0);g.fill();g.strokeStyle='rgba(60,70,30,.35)';g.lineWidth=1;g.beginPath();g.moveTo(-l*.6,0);g.lineTo(l*.7,0);g.stroke();g.restore()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t})();
 /* lobes: [x,y,z,radius] of the leaf masses in a tree one unit tall. Cards sit on the lobes, darker low and inside. */
 const crownGeo=(lobes,n,size,seed)=>{const P=[],N=[],U=[],C=[],I=[];let cy=0,wt=0,y0=9,y1=-9;for(const l of lobes){cy+=l[1]*l[3];wt+=l[3];y0=min(y0,l[1]-l[3]);y1=max(y1,l[1]+l[3])}cy/=wt;const ar=lobes.map(l=>l[3]*l[3]),tot=ar.reduce((a,b)=>a+b);let m=0;
  lobes.forEach((l,li)=>{const k=max(3,round(n*ar[li]/tot));for(let i=0;i<k;i++,m++){const h=q=>hash(seed*31+m*1.37+q*77.7),z=1-2*(i+.5)/k,a=i*2.39996+li,r=sqrt(max(0,1-z*z)),q=.62+.42*sqrt(h(1)),d=[r*cos(a),z,r*sin(a)],c=[l[0]+d[0]*l[3]*q,l[1]+d[1]*l[3]*q*.86,l[2]+d[2]*l[3]*q],o=new THREE.Vector3(c[0]*1.1+d[0]*.16,(c[1]-cy)*1.1+d[1]*.16+.05,c[2]*1.1+d[2]*.16).normalize(),f=new THREE.Vector3(d[0]+(h(2)-.5)*1.5,d[1]+(h(3)-.5)*1.5+.25,d[2]+(h(4)-.5)*1.5).normalize(),u=new THREE.Vector3(h(5)-.5,h(6)-.5,h(7)-.5).cross(f).normalize(),v=f.clone().cross(u),w=size*(.75+.5*h(8)),b=P.length/3,lum=(.66+.42*(c[1]-y0)/(y1-y0))*(.55+.5*q)*(.86+.28*h(9));
    for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(c[0]+(u.x*x+v.x*y)*w,c[1]+(u.y*x+v.y*y)*w,c[2]+(u.z*x+v.z*y)*w);N.push(o.x,o.y,o.z);U.push((x+1)/2,(y+1)/2);C.push(lum,lum,lum*.96)}I.push(b,b+1,b+2,b,b+2,b+3)}});
  const g=new THREE.BufferGeometry();for(const[k,a,z]of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,z));g.setIndex(I);return g};
 const ring=(n,y,r,R_,s)=>Array.from({length:n},(_,i)=>{const a=(i+hash(s+i)*.5)/n*6.283;return[cos(a)*r*(.85+.3*hash(s+i*3)),y+(hash(s+i*5)-.5)*.07,sin(a)*r*(.85+.3*hash(s+i*7)),R_*(.85+.3*hash(s+i*11))]});
 const SH=[// spreading shade tree, two builds; small flowering tree; upright tree
  [...ring(6,.53,.22,.15,1),...ring(5,.70,.15,.15,2),[0,.84,0,.13],[.02,.62,.01,.15]],[...ring(5,.50,.19,.14,5),...ring(5,.66,.19,.15,6),...ring(3,.82,.08,.12,7),[0,.6,0,.15]],
  [...ring(5,.56,.25,.19,11),...ring(3,.76,.12,.17,12),[0,.66,0,.2]],[...ring(4,.36,.09,.105,15),...ring(4,.53,.085,.105,16),...ring(3,.70,.06,.09,17),[0,.84,0,.075],[0,.93,0,.045]]];
 const crowns=SH.map((l,i)=>[crownGeo(l,[330,330,240,240][i],[.062,.062,.085,.050][i],i+1),crownGeo(l,[84,84,64,60][i],[.115,.115,.145,.092][i],i+9)]);
 const limb=(a,b,r0,r1,n=6)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),L=d.length(),g=new THREE.CylinderGeometry(r1,r0,L,n,1,true);g.translate(0,L/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...a);return g};
 const trunks=SH.map((l,i)=>{const f=[.30,.28,.16,.20][i],r=[.0155,.0155,.013,.011][i],G=[limb([0,0,0],[.002,.045,0],r*1.75,r*1.12,9),limb([.002,.045,0],[.006,f,.004],r*1.12,r*.86,9)];if(i===3){G.push(limb([.006,f,.004],[0,.9,0],r*.86,r*.15));for(const q of l.slice(0,8))G.push(limb([0,q[1]-.1,0],[q[0]*.9,q[1],q[2]*.9],r*.3,r*.1,4))}else{l.filter(q=>hypot(q[0],q[2])>.03).slice(0,9).forEach((q,j)=>{const t=f-.03+.03*(j%3),m=[q[0]*.42,t+(q[1]-t)*.55,q[2]*.42];G.push(limb([.005,t,.003],m,r*.56,r*.36,5),limb(m,[q[0]*.95,q[1]+.02,q[2]*.95],r*.36,r*.1,4))});G.push(limb([.006,f,.004],[0,.74,0],r*.7,r*.15,5))}
  const P=[],N=[];for(const g of G){const q=g.toNonIndexed();P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g});
 const leafDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:spray,alphaTest:.4,side:THREE.DoubleSide});
 const shrubG=crownGeo([[0,.42,0,.42],[.34,.36,.1,.34],[-.33,.38,-.08,.33]],90,.17,31),leaf=new THREE.MeshLambertMaterial({vertexColors:true,map:spray,alphaTest:.4,side:THREE.DoubleSide});
 // leaves are lit by where they sit on the crown, not by which way each card faces; some sun comes through them
 leaf.onBeforeCompile=s=>{s.uniforms.uSun=uSun;s.vertexShader=s.vertexShader.replace('#include <common>','varying vec3 vO;varying vec3 vC;\n#include <common>').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vC=normalize(mat3(instanceMatrix)*normal);');s.fragmentShader=s.fragmentShader.replace('#include <common>','varying vec3 vO;varying vec3 vC;uniform vec3 uSun;\n#include <common>').replace('#include <alphatest_fragment>','vec3 fN=normalize(cross(dFdx(vO),dFdy(vO)));if(abs(dot(fN,normalize(cameraPosition-vO)))<.24)discard;\n#include <alphatest_fragment>').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat th=pow(max(0.,dot(normalize(vO-cameraPosition),uSun)),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.15,.5)*(.17+.75*th);')};
 const bark=new THREE.MeshLambertMaterial({color:'#75665a'}),iron=new THREE.MeshLambertMaterial({color:'#2f3a38'}),steel=new THREE.MeshLambertMaterial({color:'#8d9294'}),lamp=new THREE.MeshLambertMaterial({color:'#f6efdc',emissive:'#55503f'});
 bark.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','varying vec3 vO;\n#include <common>').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','varying vec3 vO;float bh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y);}\n#include <common>').replace('#include <color_fragment>','#include <color_fragment>\nfloat ba=bn(vec2((vO.x+vO.z)*26.,vO.y*3.2)),bb=bn(vec2((vO.x-vO.z)*19.,vO.y*2.1+5.));diffuseColor.rgb*=.55+.75*ba*bb+.2*ba;')};
 const post=merge([new THREE.CylinderGeometry(.07,.11,3.3,8).translate(0,1.65,0),new THREE.CylinderGeometry(.19,.24,.55,8).translate(0,.27,0)]),globe=new THREE.SphereGeometry(.24,10,8).scale(1,1.35,1).translate(0,3.6,0),pole=merge([new THREE.CylinderGeometry(.08,.13,8.8,8).translate(0,4.4,0),new THREE.CylinderGeometry(.04,.05,2.2,6).rotateZ(PI/2).translate(1.1,8.7,0),new THREE.BoxGeometry(.7,.12,.28).translate(2.2,8.7,0)]);
 let grp=null,bm=null,at=null,pos=[0,0],yaw=0,pit=.06,mode='plan',hr=14,open=false,raf=0,dirty=true,keys=new Set,solid=[],glide=null,sh=null,name='',line=null,built=0;

 const near=(c,r=R)=>hypot(c[0]-at[0],c[1]-at[1])<r;
 function buildingsNow(){const o=[],plan=mode==='plan',gone=plan?x.gone():new Set;
  for(const b of x.existing())if(near(b.m)&&!(b.l>=0&&gone.has(b.l)))o.push({r:b.r,z:0,h:b.h,ang:b.ang,k:b.k,l:b.l,s:b.s,m:b.m,hist:b.hist});
  if(plan)for(const b of x.planned()){const m=mid(b.r);if(near(m))o.push({...b,m,s:b.l+.37,plan:1})}return o}
 function build(){const M=new Mesh3,B=buildingsNow(),grid=new Map,C=24,key=(a,b)=>a*4096+b;solid=[];
  for(const b of B){let r=b.r;if(r.length<3)continue;if(cw(r)<0)r=r.slice().reverse();b.R=r;const xs=r.map(p=>p[0]),ys=r.map(p=>p[1]);b.bb=[min(...xs),min(...ys),max(...xs),max(...ys)];for(let i=floor(b.bb[0]/C);i<=floor(b.bb[2]/C);i++)for(let j=floor(b.bb[1]/C);j<=floor(b.bb[3]/C);j++){const q=key(i+2048,j+2048);grid.has(q)?grid.get(q).push(b):grid.set(q,[b])}solid.push(b)}
  const over=(p,me)=>{let t=0;for(const b of grid.get(key(floor(p[0]/C)+2048,floor(p[1]/C)+2048))||[])if(b!==me&&p[0]>=b.bb[0]&&p[0]<=b.bb[2]&&p[1]>=b.bb[1]&&p[1]<=b.bb[3]&&b.z<1&&inside(p,b.R))t=max(t,b.z+b.h);return t};build.over=over;
  shrubs=[];for(const b of B)if(b.R)draw(M,b,over);
  if(mode==='plan')for(const q of x.bits())if(near(q.r[0]))M.prism(q.r,q.b,q.h,hx(q.c),q.l);
  return M}
let shrubs=[];
 /* One building. Houses put up under the same permit share brick, trim, porch and roof, as real rows do. */
 function draw(M,b,over){const r=b.R,H=b.hist||[0,0,0,0,0,0],[yr0,st0,fm,rf]=H,gs=H[5]?H[5]*3.17+.5:floor(b.ang/20)*5.3+floor(b.h)+floor(b.m[0]/55)*3.7+floor(b.m[1]/55)*9.1,own=b.s*7.13,G=i=>hash(gs+i),O=i=>hash(own+i);
  const yr=yr0||(b.k===1?1909:1925),plan=!!b.plan,top=b.z+b.h,a=b.ang*PI/180,F=[cos(a),sin(a)],W=[-F[1],F[0]],of=p=>p[0]*F[0]+p[1]*F[1],uf=p=>p[0]*W[0]+p[1]*W[1],row=b.k===1&&!plan,newr=b.k===1&&plan,det=near(b.m,200),fine=near(b.m,95);
  const painted=!plan&&O(1)<(row?.2:.06)&&fm!==2,mt=plan?(newr?0:5):b.k===0?(O(2)>.6?3:0):painted?(fm===3?3:1):fm===2?2:fm===3?3:fm===4?4:0;
  let c=plan?hx(b.wall).map((v,i)=>v*.4+[.40,.33,.27][i]*.6):hx(painted?PAINT[floor(O(3)*10)]:mt===3?WOOD[floor(O(3)*6)]:mt===2?STONE[floor(G(3)*3)]:mt===4?PAINT[floor(G(3)*3)]:(row?G(4)>.84:yr>1925?G(4)>.35:G(4)>.6)?BUFF[floor(G(3)*3)]:REDS[floor(G(3)*6)]);if(!painted&&!plan){const q=.95+O(4)*.1;c=c.map(v=>v*q)}
  const trim=hx(G(5)>.55?'#d9d3c4':G(5)>.25?'#8d8272':'#4b4742'),white=hx('#dedacd'),conc=hx('#a5a196'),P=[-1,0,0,0],sl=hx(SLATE[floor(G(6)*4)]);
  // the street front: pieces of wall that face the street, measured along (u) and out from (o) the block face
  const E=[];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],L=hypot(q[0]-p[0],q[1]-p[1]);if(L<.05)continue;const n=[(q[1]-p[1])/L,-(q[0]-p[0])/L];E.push({p,q,L,n,d:n[0]*F[0]+n[1]*F[1],o:(of(p)+of(q))/2})}
  const oT=max(...E.filter(e=>e.d>.6&&e.L>.5).map(e=>e.o),-1e9),fr=E.filter(e=>e.d>.6&&oT-e.o<3.2&&e.L>.5),big=fr.length>0;let u0=1e9,u1=-1e9;for(const e of fr){u0=min(u0,uf(e.p),uf(e.q));u1=max(u1,uf(e.p),uf(e.q))}
  const wid=u1-u0,rng=big?oT-min(...fr.map(e=>e.o)):0,T=(u,o)=>[W[0]*u+F[0]*o,W[1]*u+F[1]*o],free=o=>big&&!over(T((u0+u1)/2,oT+o),b)&&!over(T(u0+.6,oT+o),b)&&!over(T(u1-.6,oT+o),b);
  const K=(k,m,f)=>{M.M=m;f();M.M=[0,0,0,0]},bar=(a,z,o0,o1,y0,y1,c,m=0)=>{M.M=[m,0,0,0];M.prism([T(a,o0),T(a,o1),T(z,o1),T(z,o0)],y0,y1,c,b.l);M.M=[0,0,0,0]},post=(u,o,y0,y1,rad,c,n=8)=>M.prism(Array.from({length:n},(_,i)=>{const t=T(u,o);return[t[0]+rad*cos(i/n*6.283+.39),t[1]+rad*sin(i/n*6.283+.39)]}),y0,y1,c,b.l,0);
  const face=(pts,c,m=0)=>{const A=pts[0],Bq=pts[1],C=pts[2],v=[0,1,2].map(i=>Bq[i]-A[i]),w=[0,1,2].map(i=>C[i]-A[i]);let n=[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]];const l=hypot(...n)||1;n=n.map(q=>q/l);const ul=hypot(...v)||1;M.M=[m,0,0,0];const id=pts.map(p=>{const d=[0,1,2].map(i=>p[i]-A[i]),uu=(d[0]*v[0]+d[1]*v[1]+d[2]*v[2])/ul;return M.v(p[0],p[1],p[2],n,c,[uu,sqrt(max(0,d[0]**2+d[1]**2+d[2]**2-uu*uu)),9,9],[-1,own%97,0,0],b.l)});M.M=[0,0,0,0];for(let i=1;i<id.length-1;i++)M.i.push(id[0],id[i],id[i+1])},P3=(u,o,z)=>[...T(u,o),z];
  const ok=wid>3.2&&b.z<1,stp=ok&&free(3)&&!b.shop,hse=row||newr,mans=row&&rf===1&&b.h>7,por=row&&ok&&wid<14&&yr>=1905&&yr<1936&&(st0===2||!st0||b.h<9.8)&&G(7)>.1&&free(3.4)&&oT>-1e8;
  const base=b.z>1?0:row?(yr>1955?.35:por?.95:yr<1905?1.25:1.05):newr?.5:b.k===2&&!plan&&yr<1960?.6:0,body=b.h-(mans?2.3:0),nf=max(1,(()=>{const g=b.shop||b.k===3?4.2:base,f=(body-g)/3.2;return st0&&!plan&&abs((body-g)/(st0-(g>4?1:0)||1)-3.15)<.75?st0-(g>4?1:0):round(f)})());
  const head=plan?0:yr<1908?(G(8)>.45?2:1):yr<1935?(G(8)>.6?0:1):0,side=G(9)>.5;
  // where the front door goes: the set-back piece if the front has a bay, otherwise one end
  let dE=null;if(big&&b.z<1){const c_=fr.filter(e=>e.L>1.25);dE=rng>.5?c_.slice().sort((x,y)=>x.o-y.o||y.L-x.L)[0]:c_.slice().sort((x,y)=>y.L-x.L)[0]}
  let du=null;if(dE&&hse){const n=dE.L<2.3?1:dE.L<5.9?2:max(2,round(dE.L/2.1)),w=dE.L/n,f=side?dE.L-w/2:w/2;du=uf(dE.p)+(uf(dE.q)-uf(dE.p))*f/dE.L}
  for(const e of E){const{p,q,L,n,d}=e,m=[(p[0]+q[0])/2+n[0]*.7,(p[1]+q[1])/2+n[1]*.7],ov=L>1.2?min(...(L>2.4?[.12,.5,.88]:[.5]).map(f=>over([p[0]+(q[0]-p[0])*f+n[0]*.7,p[1]+(q[1]-p[1])*f+n[1]*.7],b))):0;if(ov>=top-.3)continue;let z0=b.z;if(ov>b.z+1.5)z0=ov-.2;const fre=z0===b.z,front=d>.6,fc=front&&oT-e.o<3.2;
   let ret=false,sty=L<1.15||!fre?0:newr||row?(fc?1:7):plan?(b.shop?6:5):b.k===0?0:b.k===3?(fc||L>9&&d>-.5?3:7):b.k===2?(d<-.6?7:2):4;if(rng>.5&&hse&&!fc&&abs(d)<.6&&fr.some(f=>hypot(f.p[0]-q[0],f.p[1]-q[1])<.1||hypot(f.q[0]-p[0],f.q[1]-p[1])<.1)&&e.o>oT-3.2&&L>.9)sty=L>1.15?1:0,ret=true;
   const mm=sty===7&&mt===1&&O(6)>.5||sty===7&&mt===2?0:mt,cc=mm!==mt?hx(REDS[floor(G(3)*6)]):c,dw=e===dE&&fre?(hse?(side?2:1):!b.shop&&b.k!==3&&L>4?3:0):0;
   M.M=[mm,nf,head,por&&fc&&e.L>4?1:yr>1932&&yr<1960&&b.k===2&&!plan?2:0];M.wall(p,q,z0,(fc||ret)&&mans?top-2.3:top,cc,[sty,round((hse?gs:own)*10)/10%97,base,dw],b.l,b.z);if((fc||ret)&&mans){M.M=[6,0,0,0];M.wall(p,q,top-2.3,top,sl,[-1,0,0,0],b.l)}M.M=[0,0,0,0];
   if(!det||!fre||b.z>1)continue;const Q=(u,o)=>[p[0]+(q[0]-p[0])*u/L+n[0]*o,p[1]+(q[1]-p[1])*u/L+n[1]*o],br=(a,z,o0,o1,y0,y1,c)=>M.prism([Q(a,o0),Q(a,o1),Q(z,o1),Q(z,o0)],y0,y1,c,b.l);
   // cornice
   if(mans&&rng>.5&&(fc||ret)){br(-.1,L+.1,0,.38,top-2.55,top-2.3,white);br(-.06,L+.06,0,.16,top-.06,top+.12,trim)}
   if(!plan&&b.k&&!mans&&L>1&&(front||b.k!==1&&d>-.5)){if(yr<1932){br(-.03,L+.03,0,.09,top-.72,top-.62,trim);br(-.06,L+.06,0,.34,top-.16,top+.06,trim);br(-.04,L+.04,0,.24,top-.27,top-.16,trim);if(fine&&yr<1925){const N=max(2,round(L/(G(18)>.5?.3:.8)));for(let j=0;j<=N;j++){const u=min(L-.07,max(.07,j*L/N));G(18)>.5?br(u-.07,u+.07,0,.15,top-.4,top-.27,trim):br(u-.05,u+.05,0,.22,top-.62,top-.27,trim)}}}else br(-.03,L+.03,0,.08,top-.22,top+.12,conc)}
   if(plan&&!newr&&L>1)br(-.02,L+.02,-.1,.1,top-.05,top+.55,hx('#4c4f52'));
   if(b.k===2&&!plan&&L>4&&d>-.5&&yr<1935){br(0,L,0,.1,b.z+base+(body-base)/nf-.14,b.z+base+(body-base)/nf+.06,white)}
   if(dw===3&&L>4){const N=sty===2?max(1,round(L/2.9)):sty===4?max(1,round(L/3.6)):max(1,round(L/3.3)),w=L/N,u=(floor(N/2)+.5)*w;br(u-1.55,u-1.2,0,.35,0,base+2.95,plan?hx('#55585a'):white);br(u+1.2,u+1.55,0,.35,0,base+2.95,plan?hx('#55585a'):white);br(u-1.75,u+1.75,0,plan?1.5:.6,base+2.95,base+(plan?3.1:3.35),plan?hx('#3f4345'):white);if(base>.2){br(u-1.5,u+1.5,0,1.1,0,base,conc);br(u-1.5,u+1.5,1.1,1.5,0,base*.5,conc)}}
   // shopfronts
   if(sty===3||sty===6){const N=max(1,round(L/3.7)),w=L/N;br(0,L,0,.16,3.94,4.2,plan?hx('#4c4f52'):trim);if(front)for(let j=0;j<N;j++)if(hash(own+j*3)>.45){const c=hx(AWN[floor(hash(own+floor(j/2))*6)]),A=Q(j*w+.18,.03),Bq=Q((j+1)*w-.18,.03),C=Q((j+1)*w-.18,1.2),D=Q(j*w+.18,1.2);face([[...D,2.72],[...C,2.72],[...Bq,3.3],[...A,3.3]],c);face([[...A,3.28],[...Bq,3.28],[...C,2.7],[...D,2.7]],c);M.wall(D,C,2.5,2.72,c,P,b.l)}}
   // balconies on new apartments
   if((sty===5||sty===6)&&L>5){const g=sty===6?4.2:0,N=max(1,round(L/3.3)),w=L/N,fh=(b.h-g-.25)/nf;for(let f=1;f<nf;f++)for(let j=0;j<N;j++)if((j+floor(own))%3===1){const u=j*w+.2,v=(j+1)*w-.2,y=b.z+g+f*fh+.3;br(u,v,0,1.35,y-.16,y,hx('#b5b1a8'));const A=Q(u,1.32),C=Q(v,1.32),D=Q(u,0),E2=Q(v,0),K2=[-2,0,0,0],dk=hx('#2f3336');for(const[s,t]of[[D,A],[A,C],[C,E2]]){M.wall(s,t,y,y+1.05,dk,K2,b.l);M.wall(t,s,y,y+1.05,dk,K2,b.l)}}}}
  // houses: steps, porch, bay, mansard, dormers, turret
  if(det&&hse&&ok&&dE){const pd=por?2.15:0,dO=por?oT+pd:dE.o,rail=(A,C,y,h=.92,c=white)=>{M.wall(A,C,y,y+h,c,[-2,0,0,0],b.l);M.wall(C,A,y,y+h,c,[-2,0,0,0],b.l)};
   if(stp){const N=max(2,round(base/.19)),hw=por?.75:.7,land=por?0:.75,dk=hx(yr<1905&&G(10)>.5?'#2c3134':'#8f8b82'),iron=hx('#25292b');if(!por)bar(du-hw,du+hw,dO-.05,dO+land,0,base,dk);for(let j=1;j<N;j++)bar(du-hw,du+hw,dO+land+(j-1)*.28,dO+land+j*.28,0,base*(1-j/N),dk);const end=dO+land+(N-1)*.28;
    if(fine)for(const s of[-1,1]){const u=du+s*(hw-.05);for(const[o,y]of[[dO+land,base],[end-.05,base/N]])post(u,o,y,y+.95,.022,iron,5);face([P3(u-.02,dO+land,base+.9),P3(u+.02,dO+land,base+.9),P3(u+.02,end-.05,base/N+.9),P3(u-.02,end-.05,base/N+.9)],iron)}
    bar(du-.6,du+.6,end,end+.9,0,.03,conc);if(fine&&O(11)>.3)for(let u=u0+.7;u<u1-.5;u+=1.05)if(abs(u-du)>1.25&&hash(own+u)>.25){const q=T(u,(por?oT+pd:oT)+.75);shrubs.push([q[0],q[1],.7+hash(own+u*3)*.55])}}
   if(por){const c0=u0+.1,c1=u1-.1,o1=oT+pd,pc=G(12)>.4?white:trim,bt=base+2.62,brk=G(13)>.5;bar(c0,c1,dE.o,o1,base-.16,base,hx('#8b8578'));bar(c0,c1,o1-.12,o1,0,base-.16,hx(REDS[floor(G(3)*6)]),7);
    for(const u of[c0+.2,c1-.2,...(wid>6.6?[(c0+c1)/2+(side?-.6:.6)]:[])]){if(brk){bar(u-.2,u+.2,o1-.42,o1-.02,base,base+1.05,c,mt||7);bar(u-.24,u+.24,o1-.46,o1+.02,base+1.05,base+1.14,white);post(u,o1-.22,base+1.14,bt,.115,white)}else post(u,o1-.2,base,bt,.13,white)}
    bar(c0-.05,c1+.05,o1-.4,o1+.02,bt,bt+.28,pc);bar(c0-.05,c0+.2,dE.o,o1,bt,bt+.28,pc);bar(c1-.2,c1+.05,dE.o,o1,bt,bt+.28,pc);face([P3(c0,dE.o,bt+.1),P3(c1,dE.o,bt+.1),P3(c1,o1,bt+.1),P3(c0,o1,bt+.1)],hx('#c9d2d2'));
    const rc=mans?sl:hx('#6a6660'),y0=bt+.28,y1=bt+.95;face([P3(c0-.25,o1+.25,y0),P3(c1+.25,o1+.25,y0),P3(c1+.25,dE.o,y1),P3(c0-.25,dE.o,y1)].reverse().reverse(),rc,6);face([P3(c0-.25,o1+.25,y0-.02),P3(c0-.25,dE.o,y0-.02),P3(c1+.25,dE.o,y0-.02),P3(c1+.25,o1+.25,y0-.02)],white);for(const[u,f]of[[c0-.25,0],[c1+.25,1]]){const t=[P3(u,o1+.25,y0),P3(u,dE.o,y0),P3(u,dE.o,y1)];face(t,rc);face(t.slice().reverse(),rc)}
    if(det){const g0=du-.78,g1=du+.78;if(g0>c0+.5)rail(T(c0+.35,o1-.2),T(g0,o1-.2),base+.05);if(g1<c1-.5)rail(T(g1,o1-.2),T(c1-.35,o1-.2),base+.05)}}
   else if(rng<.5&&row&&wid>4.2&&wid<10&&yr<1918&&G(14)>.25&&free(1.6)){ // bay window
    const bu0=side?u0+.3:(u0+u1)/2-.05,bu1=side?(u0+u1)/2+.05:u1-.3,D=.85,e=.5,zt=mans?top-2.3:top+.1,Pb=[T(bu0,oT),T(bu0+e,oT+D),T(bu1-e,oT+D),T(bu1,oT)];if(bu1-bu0>1.7){M.M=[mt,nf,head,0];for(let j=0;j<3;j++){const A=Pb[j+1],Bq=Pb[j];M.wall(A,Bq,0,zt,c,[j===1||hypot(A[0]-Bq[0],A[1]-Bq[1])>1.0?1:0,gs%97,base,0],b.l)}M.M=[0,0,0,0];M.flat([Pb.slice().reverse()],zt,hx('#6c655d'),b.l);if(!mans)bar(bu0+e-.1,bu1-e+.1,oT,oT+D+.16,zt-.3,zt+.1,trim);if(rf===2||G(15)>.6){const h=1.9,m=P3((bu0+bu1)/2,oT+.1,zt+h);for(let j=0;j<3;j++)face([[...Pb[j+1],zt+.1],[...Pb[j],zt+.1],m],sl,6)}}}
   else if(rng>.9&&!mans&&(rf===2||yr<1905&&G(15)>.55)){const f=fr.filter(e=>oT-e.o<.4);let a0=1e9,a1=-1e9;for(const e of f){a0=min(a0,uf(e.p),uf(e.q));a1=max(a1,uf(e.p),uf(e.q))}const d=min(3.2,a1-a0),h=1.3+d*.35,q=[[a0-.15,oT+.2],[a1+.15,oT+.2],[a1+.15,oT-d],[a0-.15,oT-d]];if(a1-a0>1.4&&a1-a0<wid*.85)for(let j=0;j<4;j++){const A=q[j],Bq=q[(j+1)%4];face([P3(...A,top+.08),P3(...Bq,top+.08),P3((a0+a1)/2,oT-d/2,top+h)],sl,6)}}
   if(mans){const z=top-2.3,o=oT+.5,step=rng>.5;if(!step){bar(u0,u1,oT-rng,o,z-.28,z,white);const q=[P3(u0,o,z),P3(u1,o,z),P3(u1,oT+.04,top+.05),P3(u0,oT+.04,top+.05)];face(q,sl,6);bar(u0,u1,oT-.15,oT+.12,top,top+.16,trim);
    for(const[u,s]of[[u0,0],[u1,1]]){const t=[P3(u,o,z),P3(u,oT,top+.05),P3(u,oT-.02,z)];face(s?t:t.slice().reverse(),c);face(s?t.slice().reverse():t,c)}}
    const gab=G(16)>.45,D=step?fr.filter(e=>e.L>1.5).map(e=>[(uf(e.p)+uf(e.q))/2,min(.62,e.L*.32),e.o+.3,e.o]):(wid<5.3?[.5]:[.27,.73]).map(f=>[u0+wid*f,wid<5.3&&wid>4.4?.95:.62,oT+.52,oT]);for(let j=0;j<D.length;j++){const[m,w,of_,oT]=D[j],y0=z+.35,y1=z+1.72;M.M=[mt===3?3:4,1,0,0];M.wall(T(m+w,of_),T(m-w,of_),y0,y1,white,[-1,0,0,0],b.l);M.wall(T(m-w,of_),T(m-w,oT),y0,y1,sl,P,b.l);M.wall(T(m+w,oT),T(m+w,of_),y0,y1,sl,P,b.l);M.wall(T(m-w,oT),T(m-w,of_),y0,y1,sl,P,b.l);M.wall(T(m+w,of_),T(m+w,oT),y0,y1,sl,P,b.l);M.M=[0,1,0,0];
      for(const[A,Bq]of[[T(m+w-.14,of_+.015),T(m-w+.14,of_+.015)],[T(m-w+.14,of_+.015),T(m+w-.14,of_+.015)]])M.wall(A,Bq,y0+.1,y1-.1,white,[8,own%97+j,0,0],b.l);M.M=[0,0,0,0];
      if(gab){const k=.55;face([P3(m-w-.12,of_+.15,y1),P3(m+w+.12,of_+.15,y1),P3(m,of_+.15,y1+k)],white);face([P3(m+w+.12,of_+.15,y1),P3(m+w+.12,oT-.2,y1),P3(m,oT-.2,y1+k),P3(m,of_+.15,y1+k)],sl,6);face([P3(m-w-.12,oT-.2,y1),P3(m-w-.12,of_+.15,y1),P3(m,of_+.15,y1+k),P3(m,oT-.2,y1+k)],sl,6)}else bar(m-w-.12,m+w+.12,oT-.2,of_+.18,y1,y1+.16,white)}}
   else if(rf===2&&row&&rng<.9&&!por){const z=top+.06;face([P3(u0,oT+.35,z-.05),P3(u1,oT+.35,z-.05),P3(u1,oT-2.6,z+1.7),P3(u0,oT-2.6,z+1.7)],sl,6);for(const u of[u0,u1]){const t=[P3(u,oT+.35,z-.05),P3(u,oT-2.6,z+1.7),P3(u,oT-2.6,z-.05)];face(t,c);face(t.slice().reverse(),c)}}
   const inR=q=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],c=r[j];if((a[1]>q[1])!==(c[1]>q[1])&&q[0]<(c[0]-a[0])*(q[1]-a[1])/(c[1]-a[1])+a[0])k=!k}return k};if(row&&fine&&O(17)>.3&&[[.1,4.1],[.6,4.1],[.1,3.4],[.6,3.4]].every(v=>inR(T(u0+v[0],oT-v[1]))))bar(u0+.05,u0+.65,oT-4.2,oT-3.3,top,top+1.15,hx(REDS[floor(G(3)*6)]),7)}
  M.flat([r],top,plan?hx('#a39f95'):hx(['#7d7973','#97928a','#67635e'][floor(O(7)*3)]),b.l);if(plan&&b.pent){const c=mid(r);M.prism(r.map(p=>[c[0]+(p[0]-c[0])*.5,c[1]+(p[1]-c[1])*.5]),top,top+1.8,hx('#8f8c85'),b.l)}}
 function ground(){const M=new Mesh3,C=['#55585c','#77756f','#8da069','#c3bcae'].map(hx),P=x.paved().filter(p=>near(p.m,R+p.q));
  for(const g of x.parks())if(near(g.m,R+120))M.flat(g.r,0,hx('#86a865'),-1);
  for(const k of[3,1,0,2])for(const p of P)if(p.k===k)M.flat(p.r,0,C[k],-1);
  for(const t of x.trees(mode==='plan'))if(near(t,110))M.flat([Array.from({length:9},(_,i)=>[t[0]+.78*cos(i*.698),t[1]+.78*sin(i*.698)])],0,hx('#6e5c47'),-1);
  const y=hx('#d9b04a');for(const l of x.lines())for(let i=0;i<l.length-1;i++){const a=l[i],b=l[i+1],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<1||!near(a,230))continue;const n=[-(b[1]-a[1])/L,(b[0]-a[0])/L],t=u=>[a[0]+(b[0]-a[0])*u/L,a[1]+(b[1]-a[1])*u/L],o=(p,d)=>[p[0]+n[0]*d,p[1]+n[1]*d];for(let d=1;d<L-1;d+=7.5){const s=t(d),e=t(min(L,d+3));M.flat([[o(s,-.07),o(e,-.07),o(e,.07),o(s,.07)]],0,y,-1)}}
  if(mode==='plan')for(const g of x.greens())if(near(g.r[0]))M.flat([g.r],0,hx(g.c),g.l??-1);return M}
 function inst(g,m,list,f,cast=1){if(!list.length)return;const I=new THREE.InstancedMesh(g,m,list.length),o=new THREE.Object3D,c=new THREE.Color;list.forEach((t,i)=>{o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);const q=f(o,t,i);o.updateMatrix();I.setMatrixAt(i,o.matrix);if(q)I.setColorAt(i,c.set(q))});I.castShadow=!!cast;if(m===leaf)I.customDepthMaterial=leafDepth;I.frustumCulled=false;grp.add(I)}
 const GR=[['#6f9a45','#628f42','#7ea64c','#5a8541'],['#7aa04a','#68934a','#587f3c','#86a84e'],['#7fa352','#90ab58','#6e9650','#a39a5a'],['#8aa94a','#6d9a4c','#9db354','#5f8c48']],SG=['#55803c','#6b9146','#48713a'];
 function rebuild(){const t0=performance.now();at=pos.slice();if(grp){sc.remove(grp);grp.traverse(o=>{if(o.geometry&&![post,globe,pole,shrubG,...trunks,...crowns.flat()].includes(o.geometry))o.geometry.dispose();o.isInstancedMesh&&o.dispose()})}grp=new THREE.Group;
  const B=build();bm=new THREE.Mesh(B.geo(),mat);bm.castShadow=bm.receiveShadow=true;bm.frustumCulled=false;grp.add(bm);const G=new THREE.Mesh(ground().geo(),gmat);G.receiveShadow=true;G.renderOrder=-5;G.frustumCulled=false;grp.add(G);
  const T=x.trees(mode==='plan').filter(t=>near(t,300)&&!build.over(t,null));const kind=t=>t[3]===2?3:t[3]===1?2:hash(t[0]*1.7+t[1])>.5?1:0;for(const k of[0,1,2,3]){const A=T.filter(t=>kind(t)===k),put=(o,t)=>{const s=hash(t[0]*3+t[1]),w=[1.12,1.08,1.05,.95][k]*(.88+.24*s);o.position.set(t[0],0,-t[1]);o.scale.set(t[2]*w,t[2],t[2]*w);o.rotation.y=s*6.28},tint=(o,t)=>{put(o,t);return GR[k][floor(hash(t[0]+t[1]*5)*4)]};inst(crowns[k][0],leaf,A.filter(t=>near(t,85)),tint);inst(crowns[k][1],leaf,A.filter(t=>!near(t,85)),tint);inst(trunks[k],bark,A,(o,t)=>{put(o,t)})}
  inst(shrubG,leaf,shrubs,(o,t,i)=>{o.position.set(t[0],0,-t[1]);o.scale.set(t[2]*1.15,t[2],t[2]*1.15);o.rotation.y=i*2.4;return SG[i%3]});
  const L=x.lights().filter(t=>near(t,220)),put=(o,t)=>{o.position.set(t[0],0,-t[1]);o.rotation.y=t[3]*PI/180};inst(post,iron,L.filter(t=>!t[2]),put);inst(globe,lamp,L.filter(t=>!t[2]),put,0);inst(pole,steel,L.filter(t=>t[2]),put);
  sc.add(grp);mark();sh=null;dirty=true;built=performance.now()-t0}
 function mark(){if(line){sc.remove(line);line.geometry.dispose();line=null}const r=mode==='plan'||x.S.tool==='look'?x.marked():[];if(!r.length)return;const p=[];for(const q of r)for(let i=0;i<q.length;i++)for(const v of[q[i],q[(i+1)%q.length]])p.push(v[0],.15,-v[1],v[0],.35,-v[1]);
  const a=[];for(let i=0;i<p.length;i+=12)a.push(...p.slice(i,i+3),...p.slice(i+6,i+9),...p.slice(i+3,i+6),...p.slice(i+9,i+12));const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));line=new THREE.LineSegments(g,wirem);line.frustumCulled=false;sc.add(line);dirty=true}
 function light(){const v=x.sunVec(hr);sun.visible=!!v;if(!v)uSun.value.set(0,1,0);if(v){const d=new THREE.Vector3(-v[0],1,v[1]).normalize();uSun.value.copy(d);sun.target.position.set(pos[0],0,-pos[1]);sun.position.copy(sun.target.position).addScaledVector(d,320);sun.intensity=2.2+2.2*min(1,d.y*2)}ren.shadowMap.needsUpdate=true;sh=pos.slice()}
 const hitAny=p=>solid.some(b=>b.z<1&&b.bb&&p[0]>b.bb[0]-.4&&p[0]<b.bb[2]+.4&&p[1]>b.bb[1]-.4&&p[1]<b.bb[3]+.4&&inside(p,b.R));
 function step(dx,dy){const was=hitAny(pos),go=p=>!x.inArea(p)?false:was||!hitAny(p);const a=[pos[0]+dx,pos[1]+dy];if(go(a))pos=a;else if(go([pos[0]+dx,pos[1]]))pos=[pos[0]+dx,pos[1]];else if(go([pos[0],pos[1]+dy]))pos=[pos[0],pos[1]+dy];else return false;return true}
 let last=0;function frame(t){if(!open)return;raf=requestAnimationFrame(frame);const dt=min(.06,(t-last)/1000||.016);last=t;const k=c=>keys.has(c);let f=(k('f')?1:0)-(k('b')?1:0),s=(k('r')?1:0)-(k('l')?1:0),r=(k('tl')?1:0)-(k('tr')?1:0);
  if(r){yaw+=r*1.5*dt;dirty=true}if(f||s){glide=null;const v=(k('run')?11:4.6)*dt;step((-sin(yaw)*f+cos(yaw)*s)*v,(cos(yaw)*f+sin(yaw)*s)*v);dirty=true}
  if(glide){const d=[glide[0]-pos[0],glide[1]-pos[1]],L=hypot(...d),v=min(L,max(6,L*2.2)*dt);if(L<.3||!step(d[0]/L*v,d[1]/L*v))glide=null;dirty=true}
  if(hypot(pos[0]-at[0],pos[1]-at[1])>130)rebuild();if(!sh||hypot(pos[0]-sh[0],pos[1]-sh[1])>25)light();
  if(dirty){dirty=false;cam.position.set(pos[0],EYE,-pos[1]);cam.rotation.set(pit,yaw,0);sky.position.copy(cam.position);plane.position.set(pos[0],0,-pos[1]);ren.render(sc,cam);const n=x.where(pos);if(n!==name){name=n;x.onName(n)}}}
 function size(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;ren.setPixelRatio(min(devicePixelRatio||1,w<700?1.75:2));ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?74:62;cam.updateProjectionMatrix();dirty=true}
 new ResizeObserver(size).observe(box);
 // look, walk, tap
 let dn=null;cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);dn={x:e.clientX,y:e.clientY,m:0,id:e.pointerId};cv.focus({preventScroll:true})});
 cv.addEventListener('pointermove',e=>{if(!dn||dn.id!==e.pointerId)return;const a=e.clientX-dn.x,b=e.clientY-dn.y;dn.m+=abs(a)+abs(b);dn.x=e.clientX;dn.y=e.clientY;if(dn.m<6)return;yaw+=a*.0042;pit=max(-.9,min(1.25,pit+b*.0036));dirty=true});
 cv.addEventListener('pointercancel',()=>dn=null);cv.addEventListener('pointerup',e=>{const d=dn;dn=null;if(!d||d.m>=6)return;tap(e.offsetX,e.offsetY)});
 cv.addEventListener('wheel',e=>{e.preventDefault();glide=null;const v=max(-4,min(4,-e.deltaY*.02));step(-sin(yaw)*v,cos(yaw)*v);dirty=true},{passive:false});
 const ray=new THREE.Raycaster;function tap(X,Y){ray.setFromCamera(new THREE.Vector2(X/box.clientWidth*2-1,1-Y/box.clientHeight*2),cam);ray.far=R;const h=ray.intersectObject(bm)[0],d=ray.ray.direction,o=ray.ray.origin,g=d.y<-.001?-o.y/d.y:1e9;
  if(h&&h.distance<g){x.onTap(bm.geometry.attributes.aL.getX(h.face.a),[h.point.x,-h.point.z],true);return}if(g>R)return;const p=[o.x+d.x*g,-(o.z+d.z*g)];if(!x.onTap(-1,p,false)){glide=p}}
 const K={ArrowUp:'f',w:'f',ArrowDown:'b',s:'b',a:'l',d:'r',ArrowLeft:'tl',q:'tl',ArrowRight:'tr',e:'tr',Shift:'run'};
 addEventListener('keydown',e=>{if(!open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'){x.onClose();return}const k=K[e.key.length===1?e.key.toLowerCase():e.key];if(!k)return;if(e.target!==cv&&e.target!==document.body&&!box.contains(e.target))return;e.preventDefault();keys.add(k)});
 addEventListener('keyup',e=>{const k=K[e.key.length===1?e.key.toLowerCase():e.key];if(k)keys.delete(k)});addEventListener('blur',()=>keys.clear());
 return{go(p,look){pos=p.slice();yaw=look!=null?look:yaw;pit=.1;glide=null;open=true;size();rebuild();cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(frame);cv.focus({preventScroll:true})},close(){open=false;keys.clear();cancelAnimationFrame(raf)},isOpen:()=>open,blocked:p=>x.existing().some(b=>abs(b.m[0]-p[0])<90&&abs(b.m[1]-p[1])<90&&inside(p,b.r)),refresh(){if(open)rebuild()},mark,
  mode(m){mode=m;rebuild()},getMode:()=>mode,hour(h){hr=h;light();dirty=true},getHour:()=>hr,key(k,on){on?keys.add(k):keys.delete(k)},pos:()=>pos,yaw:()=>yaw,shot(f){ren.render(sc,cam);cv.toBlob(f)},stats:()=>({built,tris:ren.info.render.triangles,calls:ren.info.render.calls})}}
