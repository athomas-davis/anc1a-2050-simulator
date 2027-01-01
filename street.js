/* Street-level view. Draws the blocks around you with three.js from the same lots, buildings and plan as the map.
   Sizes, heights, street trees and lights are city data. Windows, doors, colors and bays are drawn by rule. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js';
const R=420,EYE=1.65,{PI,sin,cos,hypot,min,max,round,floor,abs}=Math;
const BRICK=['#8f4a3c','#7d4034','#a35a45','#93594a','#b0705a','#6f3a31','#c9b79a','#d8cdb8','#7f8f95','#93a08a','#c4a25e','#77506a','#5d7488','#a8a49b','#b9654a'],BIG=['#a86f55','#b98d6c','#8e5646','#c8b190','#9b7a66','#bda98c'],SHOPW=['#b27a5c','#9a5544','#cbb89a','#8a8580','#d3c8b4','#7d5548'],DOOR=['#7c2f2a','#274a63','#2f5a49','#3a3a40','#a8772a','#5a2f55'],AWN=['#7e2f2a','#24506a','#2d5e4c','#1E2747','#b57a25','#6b2d52'];
const VERT=`attribute vec4 aU;attribute vec4 aK;varying vec4 vU;flat varying vec4 vK;varying vec3 vW;
#include <common>`,FRAG=`varying vec4 vU;flat varying vec4 vK;varying vec3 vW;
float h1(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
float bx(vec2 p,vec2 a,vec2 b,vec2 w){vec2 s=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return s.x*s.y;}
vec3 glass(vec2 q,float r,float y){vec3 g=mix(vec3(.10,.14,.19),vec3(.36,.46,.55),clamp(q.y*.55+.18*sin(y*.7+q.x*2.),0.,1.));
 if(r>.72)g=mix(g,vec3(.80,.75,.66),.72*step(.45*h1(r*91.),q.y));else if(r<.09)g=mix(g,vec3(.95,.74,.42),.55);return g;}
vec3 facade(vec3 c){float st=vK.x,sd=vK.y;if(st<-.5)return c;vec2 p=vU.xy;float L=vU.z,H=vU.w;vec2 w=max(fwidth(p)*.75,vec2(.004));float far=max(w.x,w.y);
 vec3 trim=mix(vec3(.86,.82,.74),vec3(.62,.58,.52),step(.6,h1(sd+2.)));
 float mod_=step(4.5,st)*step(st,6.5);
 if(mod_<.5&&far<.03){vec2 b=p/vec2(.215,.075);b.x+=.5*mod(floor(b.y),2.);vec2 f=abs(fract(b)-.5);float m=max(smoothstep(.40,.48,f.y),smoothstep(.44,.49,f.x));c*=1.-.16*m*(1.-smoothstep(.008,.03,far));c*=.95+.10*h1(floor(b.x)+floor(b.y)*57.);}
 c*=.96+.05*sin(p.x*.9+sd*7.)*sin(p.y*.6+sd);
 if(st<.5)return c;
 float shop=(abs(st-3.)<.5||abs(st-6.)<.5)?1.:0.,G=shop>.5?4.2:0.;
 if(shop>.5&&p.y<G){float n=max(1.,floor(L/3.6+.5)),cw=L/n,i=floor(p.x/cw);vec2 q=vec2(p.x-i*cw,p.y);float r=h1(sd*3.+i);
  vec3 sg=mix(vec3(.12,.15,.28),vec3(.45,.20,.16),step(.5,h1(sd+floor(i/2.))));vec3 o=mix(c*.8,sg,bx(q,vec2(.0,3.3),vec2(cw,3.95),w));
  float gl=bx(q,vec2(.22,.55),vec2(cw-.22,3.15),w);if(mod(i+floor(sd*5.),3.)<1.)gl=max(gl,bx(q,vec2(cw*.5-.55,.05),vec2(cw*.5+.55,2.4),w));
  o=mix(o,mix(vec3(.16,.19,.22),vec3(.78,.62,.40),.34*h1(r*7.+floor(p.x*1.3))+.12),gl);o=mix(o,vec3(.14),gl*(1.-bx(vec2(abs(q.x-cw*.5),q.y),vec2(.05,0.),vec2(cw,4.),w)));return o;}
 float nf=max(1.,floor((H-G)/3.25+.5)),fh=(H-G)/nf,f=floor((p.y-G)/fh);vec2 q;float n,cw,i,ww,wh,sl;
 if(st<1.5){n=L<3.2?1.:L<5.6?2.:max(2.,floor(L/2.1+.5));ww=.98;wh=1.85;sl=.78;}
 else if(st<3.5){n=max(1.,floor(L/3.1+.5));ww=1.5;wh=1.65;sl=.85;}
 else if(st<4.5){n=max(1.,floor(L/3.8+.5));ww=2.7;wh=2.;sl=.8;}
 else if(st<6.5){n=max(1.,floor(L/3.3+.5));ww=2.1;wh=2.2;sl=.45;}
 else {n=max(1.,floor(L/4.2));ww=.85;wh=1.4;sl=.95;}
 cw=L/n;i=floor(p.x/cw);q=vec2(p.x-i*cw,p.y-G-f*fh);ww=min(ww,cw*.66);wh=min(wh,fh-sl-.35);float x0=(cw-ww)*.5,r=h1(sd*17.+i*3.7+f*11.3);
 float on=1.;if(st>6.5)on=step(.35,r)*step(.5,f+step(9.,H));
 float door=0.;if(st<1.5&&f<.5&&vK.w>.5){float di=vK.w>1.5?n-1.:0.;if(abs(i-di)<.5)door=1.;}
 if((st>1.5&&st<2.5||st>4.5&&st<5.5||st>3.5&&st<4.5)&&f<.5&&vK.w>.5&&abs(i-floor(n*.5))<.5)door=2.;
 vec3 base=c;
 if(mod_>.5){float a=step(.5,h1(floor(i/2.)+sd*3.));base=mix(c,mix(c,vec3(.93,.91,.87),.72),a*step(1.5,nf));base=mix(base,base*.72,1.-smoothstep(.10,.13,q.y));}
 vec3 o=base;
 if(door>.5){float dw=door>1.5?1.1:.52,mx=cw*.5;o=mix(o,trim,bx(q,vec2(mx-dw-.16,.0),vec2(mx+dw+.16,2.95),w));o=mix(o,glass(vec2(.5,.8),.3,1.),bx(q,vec2(mx-dw,2.35),vec2(mx+dw,2.8),w));
  vec3 dc=mix(vec3(.45,.17,.14),vec3(.13,.24,.32),step(.4,h1(sd+9.)));dc=mix(dc,vec3(.16,.30,.24),step(.75,h1(sd+9.)));if(door>1.5)dc=glass(vec2(q.x,.4),.5,2.);o=mix(o,dc,bx(q,vec2(mx-dw,.0),vec2(mx+dw,2.25),w));return o;}
 float k=bx(q,vec2(x0,sl),vec2(x0+ww,sl+wh),w)*on;
 if(mod_<.5){o=mix(o,trim,on*bx(q,vec2(x0-.12,sl+wh),vec2(x0+ww+.12,sl+wh+.22),w));o=mix(o,trim*.95,on*bx(q,vec2(x0-.1,sl-.13),vec2(x0+ww+.1,sl),w));}
 vec2 g=vec2((q.x-x0)/ww,(q.y-sl)/wh);vec3 gl=glass(g,r,vW.y);
 float fr=1.-bx(q,vec2(x0+.06,sl+.06),vec2(x0+ww-.06,sl+wh-.06),w);
 float mid=st<3.5||st>6.5?bx(q,vec2(x0,sl+wh*.5-.03),vec2(x0+ww,sl+wh*.5+.03),w):0.;float pn=st<1.5||st>6.5?1.:st<3.5?2.:st<4.5?3.:2.;
 if(pn>1.5){float a=fract(g.x*pn);mid=max(mid,(1.-smoothstep(.02+w.x,.05+w.x*2.,min(a,1.-a)))*step(.03,g.x)*step(g.x,.97));}
 vec3 fc=mod_>.5?vec3(.17,.18,.20):mix(vec3(.90,.89,.85),vec3(.22,.22,.24),step(.7,h1(sd+5.)));
 gl=mix(gl,fc,max(fr,mid));o=mix(o,gl,k);
 if(mod_<.5&&st<6.5)o=mix(o,trim*.9,smoothstep(H-.55-w.y,H-.55+w.y,p.y));
 return mix(o,mix(base,vec3(.30,.34,.39),.30),smoothstep(.45,1.1,far));}
#include <common>`;
const hx=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},hash=i=>{const x=sin(i*127.1+311.7)*43758.5453;return x-floor(x)};
const cw=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}return a};
const mid=r=>{let x=0,y=0;for(const p of r){x+=p[0];y+=p[1]}return[x/r.length,y/r.length]};
class Mesh3{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.k=[];this.l=[];this.i=[]}
 v(x,y,z,n,c,u,k,l){this.p.push(x,z,-y);this.n.push(n[0],n[2],-n[1]);this.c.push(...c);this.u.push(...u);this.k.push(...k);this.l.push(l);return this.p.length/3-1}
 wall(a,b,z0,z1,c,k,l,base=z0){const L=hypot(b[0]-a[0],b[1]-a[1]);if(L<.05||z1-z0<.02)return;const n=[(b[1]-a[1])/L,-(b[0]-a[0])/L,0],H=z1-base,q=[[a,z0,0],[b,z0,L],[b,z1,L],[a,z1,0]].map(([p,z,u])=>this.v(p[0],p[1],z,n,c,[u,z-base,L,H],k,l));this.i.push(q[0],q[1],q[2],q[0],q[2],q[3])}
 flat(rs,z,c,l){const V=r=>r.map(p=>new THREE.Vector2(p[0],p[1]));let t;try{t=THREE.ShapeUtils.triangulateShape(V(rs[0]),rs.slice(1).map(V))}catch(e){return}const o=this.p.length/3;for(const r of rs)for(const p of r)this.v(p[0],p[1],z,[0,0,1],c,[0,0,1,1],[-1,0,0,0],l);for(const f of t){const[A,B,C]=f.map(i=>rs.flat()[i]);const s=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);s>0?this.i.push(o+f[0],o+f[1],o+f[2]):this.i.push(o+f[0],o+f[2],o+f[1])}}
 prism(r,z0,z1,c,l,cap=1){r=cw(r)<0?r.slice().reverse():r;for(let i=0;i<r.length;i++)this.wall(r[i],r[(i+1)%r.length],z0,z1,c,[-1,0,0,0],l);if(cap)this.flat([r],z1,c,l)}
 geo(){const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('aU',this.u,4);f('aK',this.k,4);f('aL',this.l,1);g.setIndex(this.i);return g}}
const inside=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};

export function create(x){ // x: what the page shares, see streetCtx() in index.html
 const box=x.el,cv=document.createElement('canvas');cv.tabIndex=0;box.prepend(cv);
 const ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.25,1500),HAZE=new THREE.Color('#d5dfe6');sc.fog=new THREE.Fog(HAZE,130,R-10);cam.rotation.order='YXZ';
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1200,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){float h=clamp(normalize(v).y,0.,1.);vec3 c=mix(vec3(.665,.737,.788),vec3(.165,.376,.655),pow(h,.6));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));sky.renderOrder=-20;sc.add(sky);
 sc.add(new THREE.HemisphereLight('#dfe9f5','#a59a84',2.1));const sun=new THREE.DirectionalLight('#fff1dc',2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:700});sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;sc.add(sun,sun.target);
 const mat=new THREE.MeshLambertMaterial({vertexColors:true});mat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>',VERT).replace('#include <begin_vertex>','#include <begin_vertex>\nvU=aU;vK=aK;vW=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>',FRAG).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=facade(diffuseColor.rgb);')};
 const gmat=new THREE.MeshLambertMaterial({vertexColors:true,depthWrite:false,depthTest:false});
 const plane=new THREE.Mesh(new THREE.CircleGeometry(1100,40).rotateX(-PI/2),new THREE.MeshLambertMaterial({color:'#8f9f70',depthWrite:false,depthTest:false}));plane.renderOrder=-10;plane.receiveShadow=true;sc.add(plane);
 const wirem=new THREE.LineBasicMaterial({color:'#F0A83A'});
 // trees and lamps, drawn as copies of a few shapes
 const blob=(s,y,r)=>{const g=new THREE.IcosahedronGeometry(r,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),k=.86+.28*hash(round(a*50)+round(b*50)*7+round(c*50)*13+s);p.setXYZ(i,a*k,b*k*.85+y,c*k)}g.userData.y=y;return g};
 const merge=a=>{const p=[];for(const g of a){const q=g.index?g.toNonIndexed():g;p.push(...q.attributes.position.array)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g};
 // leaves: round shading, so crowns read as foliage rather than facets
 const soft=a=>{const g=merge(a),p=[],n=[];for(const b of a){const q=b.index?b.toNonIndexed():b,P=q.attributes.position,c=[0,0,0];for(let i=0;i<P.count;i++){c[0]+=P.getX(i)/P.count;c[1]+=P.getY(i)/P.count;c[2]+=P.getZ(i)/P.count}for(let i=0;i<P.count;i++){const v=[P.getX(i)-c[0]*.6,P.getY(i)-c[1]+.03-(.6-c[1])*.3,P.getZ(i)-c[2]*.6],l=hypot(...v)||1;n.push(v[0]/l,v[1]/l,v[2]/l)}}g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));return g};
 const crown=[soft([blob(1,.66,.30),blob(2,.56,.24).translate(.2,0,.06),blob(3,.60,.25).translate(-.17,.02,.12),blob(4,.58,.24).translate(-.02,0,-.2),blob(5,.84,.18).translate(.04,0,.02)]),soft([blob(6,.62,.34),blob(7,.6,.28).translate(.22,0,.1),blob(8,.62,.28).translate(-.2,0,-.1)]),soft([blob(9,.5,.2),blob(10,.68,.17),blob(11,.86,.11)])];
 const leaf=new THREE.MeshLambertMaterial({color:'#fff'});leaf.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','varying vec3 vO;\n#include <common>').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','varying vec3 vO;float lh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}\n#include <common>').replace('#include <color_fragment>','#include <color_fragment>\nvec3 lw=fwidth(vO);float lf=1.-smoothstep(.03,.12,max(lw.x,max(lw.y,lw.z)));float ln=lh(floor(vO*13.))*.5+lh(floor(vO*29.+3.))*.5;diffuseColor.rgb*=mix(.92,.70+.46*ln,lf);')};
 const bark=new THREE.MeshLambertMaterial({color:'#6b5644'}),iron=new THREE.MeshLambertMaterial({color:'#2f3a38'}),steel=new THREE.MeshLambertMaterial({color:'#8d9294'}),lamp=new THREE.MeshLambertMaterial({color:'#f6efdc',emissive:'#55503f'});
 const trunk=new THREE.CylinderGeometry(.012,.022,.5,6).translate(0,.25,0),post=merge([new THREE.CylinderGeometry(.07,.11,3.3,8).translate(0,1.65,0),new THREE.CylinderGeometry(.19,.24,.55,8).translate(0,.27,0)]),globe=new THREE.SphereGeometry(.24,10,8).scale(1,1.35,1).translate(0,3.6,0),pole=merge([new THREE.CylinderGeometry(.08,.13,8.8,8).translate(0,4.4,0),new THREE.CylinderGeometry(.04,.05,2.2,6).rotateZ(PI/2).translate(1.1,8.7,0),new THREE.BoxGeometry(.7,.12,.28).translate(2.2,8.7,0)]);
 let grp=null,bm=null,at=null,pos=[0,0],yaw=0,pit=.06,mode='plan',hr=14,open=false,raf=0,dirty=true,keys=new Set,solid=[],glide=null,sh=null,name='',line=null,built=0;

 const near=(c,r=R)=>hypot(c[0]-at[0],c[1]-at[1])<r;
 function buildingsNow(){const o=[],plan=mode==='plan',gone=plan?x.gone():new Set;
  for(const b of x.existing())if(near(b.m)&&!(b.l>=0&&gone.has(b.l)))o.push({r:b.r,z:0,h:b.h,ang:b.ang,k:b.k,l:b.l,s:b.s,m:b.m});
  if(plan)for(const b of x.planned()){const m=mid(b.r);if(near(m))o.push({...b,m,s:b.l+.37,plan:1})}return o}
 function build(){const M=new Mesh3,B=buildingsNow(),grid=new Map,C=24,key=(a,b)=>a*4096+b;solid=[];
  for(const b of B){let r=b.r;if(r.length<3)continue;if(cw(r)<0)r=r.slice().reverse();b.R=r;const xs=r.map(p=>p[0]),ys=r.map(p=>p[1]);b.bb=[min(...xs),min(...ys),max(...xs),max(...ys)];for(let i=floor(b.bb[0]/C);i<=floor(b.bb[2]/C);i++)for(let j=floor(b.bb[1]/C);j<=floor(b.bb[3]/C);j++){const q=key(i+2048,j+2048);grid.has(q)?grid.get(q).push(b):grid.set(q,[b])}solid.push(b)}
  const over=(p,me)=>{let t=0;for(const b of grid.get(key(floor(p[0]/C)+2048,floor(p[1]/C)+2048))||[])if(b!==me&&p[0]>=b.bb[0]&&p[0]<=b.bb[2]&&p[1]>=b.bb[1]&&p[1]<=b.bb[3]&&b.z<1&&inside(p,b.R))t=max(t,b.z+b.h);return t};build.over=over;
  for(const b of B){const r=b.R;if(!r)continue;const s=b.s*7.13,rnd=i=>hash(s+i),top=b.z+b.h,a=b.ang*PI/180,F=[cos(a),sin(a)];
   const mute=c=>b.plan?c.map((v,i)=>v*.74+[.40,.36,.31][i]*.26):c,col=mute(hx(b.wall||(b.k===1?BRICK:b.k===3?SHOPW:b.k===0?['#9c8f7c','#8d6a58','#a9a294']:BIG)[floor(rnd(1)*(b.k===1?15:b.k===0?3:6))])),trim=hx(rnd(2)>.5?'#e2dac8':'#5a4f48'),side=rnd(3)>.5;
   for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],L=hypot(q[0]-p[0],q[1]-p[1]);if(L<.05)continue;const n=[(q[1]-p[1])/L,-(q[0]-p[0])/L],m=[(p[0]+q[0])/2+n[0]*.7,(p[1]+q[1])/2+n[1]*.7],d=n[0]*F[0]+n[1]*F[1],ov=L>1.2?over(m,b):0;
    if(ov>=top-.3)continue;let z0=b.z;if(ov>b.z+1.5)z0=ov-.2;const front=d>.62,sty=b.plan?(b.k===1?(front?1:7):b.shop?6:5):b.k===0?0:b.k===1?(front?1:d<-.62?7:7):b.k===3?(front||L>9&&d>-.5?3:7):b.k;
    const free=z0===b.z,st=L<1.3||!free?0:sty,dw=free&&front&&L>3&&b.z<1?(side?2:1):0;M.wall(p,q,z0,top,col,[st,floor(s*10)/10%97,0,dw],b.l,b.z);
    if(!front||!free||L<3||!near(m,190)||b.z>1)continue;
    const T=(u,o)=>[p[0]+(q[0]-p[0])*u/L+n[0]*o,p[1]+(q[1]-p[1])*u/L+n[1]*o],bar=(u0,u1,o0,o1,y0,y1,c)=>M.prism([T(u0,o0),T(u0,o1),T(u1,o1),T(u1,o0)].reverse(),y0,y1,c,b.l);
    if(st===1){bar(0,L,0,.32,top-.45,top+.12,trim);const N=L<3.2?1:L<5.6?2:max(2,round(L/2.1)),w=L/N,dc=side?L-w/2:w/2;
     bar(dc-.85,dc+.85,0,1.25,0,.18,hx('#a9a59b'));bar(dc-.8,dc+.8,0,.8,.18,.34,hx('#b5b1a6'));
     if(L>4.3&&L<9.5&&rnd(4)>.32&&h1ok(b)){const u0=side?.35:w+.05,u1=side?L-w-.05:L-.35,D=.95,bt=top+(rnd(5)>.5?.9:.1),e=.55;if(u1-u0>1.6){const P=[T(u0,0),T(u0+e,D),T(u1-e,D),T(u1,0)];for(let j=0;j<3;j++)M.wall(P[j],P[j+1],0,bt,col,[hypot(P[j+1][0]-P[j][0],P[j+1][1]-P[j][1])>1.05?1:0,s%97,0,0],b.l);M.flat([P],bt,hx('#6c655d'),b.l);
       if(rnd(5)>.5){const c=T((u0+u1)/2,D*.3),y=bt+1.9,rc=hx(rnd(6)>.5?'#4b5560':'#6d4038');for(let j=0;j<4;j++){const A=P[j],Bq=P[(j+1)%4],nn=[(Bq[1]-A[1]),-(Bq[0]-A[0])],l=hypot(...nn)||1,N3=[nn[0]/l*.8,nn[1]/l*.8,.6];const o=[[A,bt],[Bq,bt],[c,y]].map(([v,z])=>M.v(v[0],v[1],z,N3,rc,[0,0,1,1],[-1,0,0,0],b.l));M.i.push(...o)}}}}}
    if(st===3||st===6){const N=max(1,round(L/3.6)),w=L/N;bar(0,L,0,.18,3.95,4.2,trim);for(let j=0;j<N;j++)if(hash(s+j*3)>.38){const c=hx(AWN[floor(hash(s+floor(j/2))*6)]),A=T(j*w+.15,.05),Bq=T((j+1)*w-.15,.05),E=T((j+1)*w-.15,1.25),G=T(j*w+.15,1.25),nn=[n[0]*.45,n[1]*.45,.85],o=[[A,3.35],[Bq,3.35],[E,2.65],[G,2.65]].map(([v,z])=>M.v(v[0],v[1],z,nn,c,[0,0,1,1],[-1,0,0,0],b.l));M.i.push(o[0],o[2],o[1],o[0],o[3],o[2],o[0],o[1],o[2],o[0],o[2],o[3]);M.wall(G,E,2.45,2.65,c,[-1,0,0,0],b.l)}}
    if(st===5||st===6){const G=st===6?4.2:0,N=max(1,round(L/3.3)),w=L/N,nf=max(1,round((b.h-G)/3.25)),fh=(b.h-G)/nf;for(let f=1;f<nf;f++)for(let j=0;j<N;j++)if((j+floor(s))%3===1){const u=j*w+w*.12,v=(j+1)*w-w*.12,y=b.z+G+f*fh;bar(u,v,0,1.1,y-.12,y+.06,hx('#cfcac0'));const A=T(u,1.08),E=T(v,1.08);M.wall(A,E,y+.06,y+1.02,hx('#4a5158'),[-1,0,0,0],b.l)}}}
   M.flat([r],top,b.plan?hx('#b9b4a8'):hx(['#8e8a83','#a6a097','#77736e'][floor(rnd(7)*3)]),b.l);if(b.plan&&b.pent){const c=mid(r);M.prism(r.map(p=>[c[0]+(p[0]-c[0])*.5,c[1]+(p[1]-c[1])*.5]),top,top+1.8,hx('#c9c3b6'),b.l)}}
  if(mode==='plan')for(const q of x.bits())if(near(q.r[0]))M.prism(q.r,q.b,q.h,hx(q.c),q.l);
  return M}
 const h1ok=b=>b.k===1&&!b.plan||b.k===1&&b.plan;
 function ground(){const M=new Mesh3,C=['#55585c','#77756f','#8da069','#c3bcae'].map(hx),P=x.paved().filter(p=>near(p.m,R+p.q));
  for(const g of x.parks())if(near(g.m,R+120))M.flat(g.r,0,hx('#86a865'),-1);
  for(const k of[3,1,0,2])for(const p of P)if(p.k===k)M.flat(p.r,0,C[k],-1);
  const y=hx('#d9b04a');for(const l of x.lines())for(let i=0;i<l.length-1;i++){const a=l[i],b=l[i+1],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<1||!near(a,230))continue;const n=[-(b[1]-a[1])/L,(b[0]-a[0])/L],t=u=>[a[0]+(b[0]-a[0])*u/L,a[1]+(b[1]-a[1])*u/L],o=(p,d)=>[p[0]+n[0]*d,p[1]+n[1]*d];for(let d=1;d<L-1;d+=7.5){const s=t(d),e=t(min(L,d+3));M.flat([[o(s,-.07),o(e,-.07),o(e,.07),o(s,.07)]],0,y,-1)}}
  if(mode==='plan')for(const g of x.greens())if(near(g.r[0]))M.flat([g.r],0,hx(g.c),g.l??-1);return M}
 function inst(g,m,list,f,cast=1){if(!list.length)return;const I=new THREE.InstancedMesh(g,m,list.length),o=new THREE.Object3D,c=new THREE.Color;list.forEach((t,i)=>{o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);const q=f(o,t,i);o.updateMatrix();I.setMatrixAt(i,o.matrix);if(q)I.setColorAt(i,c.set(q))});I.castShadow=!!cast;I.frustumCulled=false;grp.add(I)}
 const GR=['#5f8a46','#6b9650','#547f43','#7a9c4e','#648d55'];
 function rebuild(){const t0=performance.now();at=pos.slice();if(grp){sc.remove(grp);grp.traverse(o=>{if(o.geometry&&![trunk,post,globe,pole,...crown].includes(o.geometry))o.geometry.dispose();o.dispose?.()})}grp=new THREE.Group;
  const B=build();bm=new THREE.Mesh(B.geo(),mat);bm.castShadow=bm.receiveShadow=true;bm.frustumCulled=false;grp.add(bm);const G=new THREE.Mesh(ground().geo(),gmat);G.receiveShadow=true;G.renderOrder=-5;G.frustumCulled=false;grp.add(G);
  const T=x.trees(mode==='plan').filter(t=>near(t,300)&&!build.over(t,null));for(const k of[0,1,2]){const A=T.filter(t=>t[3]===k);inst(crown[k],leaf,A,(o,t)=>{const s=hash(t[0]*3+t[1]),w=k===2?.8:k===1?1.15:.95+.25*s;o.position.set(t[0],0,-t[1]);o.scale.set(t[2]*w,t[2],t[2]*w);o.rotation.y=s*6.28;return GR[floor(hash(t[0]+t[1]*5)*5)]});inst(trunk,bark,A,(o,t)=>{o.position.set(t[0],0,-t[1]);o.scale.set(t[2]*1.1,t[2],t[2]*1.1)})}
  const L=x.lights().filter(t=>near(t,220)),put=(o,t)=>{o.position.set(t[0],0,-t[1]);o.rotation.y=t[3]*PI/180};inst(post,iron,L.filter(t=>!t[2]),put);inst(globe,lamp,L.filter(t=>!t[2]),put,0);inst(pole,steel,L.filter(t=>t[2]),put);
  sc.add(grp);mark();sh=null;dirty=true;built=performance.now()-t0}
 function mark(){if(line){sc.remove(line);line.geometry.dispose();line=null}const r=mode==='plan'||x.S.tool==='look'?x.marked():[];if(!r.length)return;const p=[];for(const q of r)for(let i=0;i<q.length;i++)for(const v of[q[i],q[(i+1)%q.length]])p.push(v[0],.15,-v[1],v[0],.35,-v[1]);
  const a=[];for(let i=0;i<p.length;i+=12)a.push(...p.slice(i,i+3),...p.slice(i+6,i+9),...p.slice(i+3,i+6),...p.slice(i+9,i+12));const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));line=new THREE.LineSegments(g,wirem);line.frustumCulled=false;sc.add(line);dirty=true}
 function light(){const v=x.sunVec(hr);sun.visible=!!v;if(v){const d=new THREE.Vector3(-v[0],1,v[1]).normalize();sun.target.position.set(pos[0],0,-pos[1]);sun.position.copy(sun.target.position).addScaledVector(d,320);sun.intensity=1.2+1.9*min(1,d.y*2)}ren.shadowMap.needsUpdate=true;sh=pos.slice()}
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
