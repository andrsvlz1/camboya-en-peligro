// Muros y techos de las casas. Los contornos, alturas y colores de techo son reales; el acabado de cada fachada es inventado.
import * as T from 'three'
import {azar,textura,lim} from './util.js'
import {iluminar,U} from './luz.js'
import {altura} from './terreno.js'
// 0-7 blancos y cremas, 8-15 pasteles, 16-23 fuertes: tomados de las fotos del barrio
export const PINTURAS=[0xe9e6de,0xe2ded4,0xece5d2,0xdcd6c8,0xf0eee8,0xe6dcc0,0xd9d8d2,0xe8dfca,0x9fd3bd,0x8fc0d6,0xa9b0c8,0x6fb7c4,0xe0cc96,0xe3b7a4,0xb4cfa6,0x8ecfcf,0xd08a35,0xc9574a,0x5c8656,0x3d6f9c,0xe0b13a,0xb8587a,0x33507e,0x8a9c50].map(h=>new T.Color(h));
export const CELDA=.5,NC=2200,techos=new Float32Array(NC*NC).fill(-1e3) // ±550 m, altura del techo que ocupa cada celda
export const ladoDe=(x,z)=>{const i=(x+550)/CELDA|0,j=(z+550)/CELDA|0;return i<0||j<0||i>=NC||j>=NC?-1:j*NC+i}
export const techoEn=(x,z)=>{const o=ladoDe(x,z);return o<0?-1e3:techos[o]}
function rasterizar(a,f){ // barrido por filas
 let z0=1e9,z1=-1e9;for(let k=1;k<a.length;k+=2){z0=Math.min(z0,a[k]);z1=Math.max(z1,a[k])}
 for(let j=Math.max(0,Math.floor((z0+550)/CELDA));j<=Math.min(NC-1,(z1+550)/CELDA);j++){const z=(j+.5)*CELDA-550,c=[]
  for(let k=0,n=a.length;k<n;k+=2){const x=a[k],y=a[k+1],X=a[(k+2)%n],Y=a[(k+3)%n];if(y>z!==Y>z)c.push(x+(z-y)/(Y-y)*(X-x))}
  c.sort((p,q)=>p-q);for(let k=0;k+1<c.length;k+=2)for(let i=Math.max(0,Math.ceil((c[k]+550)/CELDA-.5));i<=Math.min(NC-1,(c[k+1]+550)/CELDA-.5);i++)f(j*NC+i,(i+.5)*CELDA-550,z)}
}
class Lote{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.e=[];this.i=[]}
 v(x,y,z,nx,ny,nz,u,w,c,m,top,suelo){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,w);this.c.push(c.r,c.g,c.b,m);this.e.push(top,suelo,this.az||0,this.np||2.55)}
 get b(){return this.p.length/3}}
const BLANCO=new T.Color(1,1,1)
export async function crearCasas(scene,datos){
 const [lad,ladN,rev,con]=await Promise.all([textura('texturas/bloque.webp'),textura('texturas/bloqueN.webp',{srgb:false}),textura('texturas/concrete_wall_004.webp'),textura('texturas/concrete_floor_02.webp')])
 const mat=iluminar(new T.MeshStandardMaterial({side:T.DoubleSide}),{clave:'casas',uniforms:{tLad:{value:lad},tLadN:{value:ladN},tRev:{value:rev},tCon:{value:con}},
 vert:'attribute vec4 aCol;attribute vec4 aExt;attribute vec2 aUv;varying vec4 vCol;varying vec4 vExt;varying vec2 vU;',vertFin:'vCol=aCol;vExt=aExt;vU=aUv;',
 frag:`uniform sampler2D tLad,tLadN,tRev,tCon;varying vec4 vCol;varying vec4 vExt;varying vec2 vU;float gR,gM;vec3 gN;vec2 gT;
 vec3 orto(vec2 p){float d=max(abs(p.x),abs(p.y));return limpia(d<382.?texture2D(uOrto1,(p+384.)/768.*vec2(1,-1)+vec2(0,1)).rgb:texture2D(uOrto2,(p+1536.)/3072.*vec2(1,-1)+vec2(0,1)).rgb);}`,
 pre:`vec3 aT;gN=vec3(0);gT=vec2(0);gM=0.;gR=.9;float dC=distance(vMundo,cameraPosition),cerca=1.-smoothstep(60.,130.,dC);float mt=floor(vCol.a+.5);
 if(mt<4.5){
  float dt=vExt.x-vMundo.y,ds=vMundo.y-vExt.y,az=vExt.z;vec2 w=vec2(vU.x,vMundo.y);float man=fbm(w*vec2(.5,.35)+az*37.),fino=fbm(w*5.);
  vec3 re=texture2D(tRev,w*.36).rgb;float rl=dot(re,vec3(.333));
  vec3 cem=vec3(.36,.345,.318)*(.62+rl*.95)*(.80+.42*man)*(.92+.16*fino);
  vec3 bq=texture2D(tLad,w/2.4+az*vec2(.37,0.)).rgb,nq=texture2D(tLadN,w/2.4+az*vec2(.37,0.)).xyz*2.-1.;
  float ir=(fbm(w*vec2(1.6,.5)+az*30.)-.5)*.10,viga=smoothstep(.22+ir,.20+ir,mod(dt,vExt.w))*step(.3,dt)*step(.18,fract(az*5.3)),col_=step(.62,az)*smoothstep(.20+ir*.5,.185+ir*.5,mod(vU.x+az*2.,3.6));
  if(mt<.5){aT=bq*vec3(1.03,1.13,1.14)*mix(vec3(.80,.78,.78),vec3(1.12,1.10,1.06),man)*mix(vec3(.90,.86,.84),vec3(1.10,1.10,1.08),fract(az*7.7));gT=nq.xy*cerca;float e=max(viga,col_)*.92;aT=mix(aT,cem*.86,e);gT*=1.-e;}
  else if(mt<1.5){aT=vCol.rgb*(.66+rl*.68)*(.86+.24*man);float z0=step(fract(vCol.g*91.7+az),.42)*smoothstep(.92,.9,ds);aT=mix(aT,vCol.rgb*vCol.rgb*.55+.02,z0);gT=(vec2(fino,fbm(w*5.+7.))-.5)*.35*cerca;
   float pel=smoothstep(.70,.74,fbm(w*1.1+az*50.)+.10*smoothstep(1.4,0.,ds));aT=mix(aT,cem*.9,pel*.8);gR=.8;}
  else if(mt<2.5){aT=cem*(.72+.35*rl);gT=(vec2(fino,fbm(w*5.+7.))-.5)*.4*cerca;}
  else if(mt<3.5){vec2 q=w/vec2(.4,.2);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);vec2 aw=fwidth(q);float jn=max(smoothstep(.5-.05-aw.x,.5-.02,f.x),smoothstep(.5-.08-aw.y,.5-.03,f.y));aT=cem*(.72+.26*h21(floor(q)));aT=mix(aT,aT*.62,jn*cerca);aT=mix(aT,cem*.85,max(viga,col_*.9));}
  else{float bl=clamp(dot(bq,vec3(.333))/.26,0.,1.7);aT=vCol.rgb*(.60+.40*bl)*(.84+.26*man);gT=nq.xy*.85*cerca;float pel=smoothstep(.66,.72,fbm(w*vec2(.8,1.3)+az*50.)+.12*smoothstep(1.2,0.,ds));aT=mix(aT,bq*.95,pel*.9);gR=.82;}
  float ch=smoothstep(.42,.8,fbm(vec2(vU.x*2.2,vMundo.y*.16)+vCol.r*9.));aT*=1.-.42*ch*smoothstep(3.2,0.,dt);
  aT*=mix(.60,1.,smoothstep(-.1,1.1,ds+man*.5));aT*=mix(.72,1.,smoothstep(.0,.22,dt));
 }else if(mt>7.5){vec2 wq=(mt>8.5?vMundo.xz:vec2(vU.x+vMundo.x,vMundo.y))*.5;aT=vec3(.36,.345,.318)*(.62+dot(texture2D(tRev,wq).rgb,vec3(.333))*.95)*(.85+.3*fbm(wq*3.));if(mt>8.5)gOcl=.42;
 }else{
  vec3 o=orto(vMundo.xz);float l=dot(o,vec3(.333));o=mix(vec3(l),o,1.28);float oxi=fbm(vU*vec2(.6,2.1)+vCol.r*20.),lej=smoothstep(200.,700.,dC);o*=mix(1.12,1.,lej);
  if(mt<5.5){vec2 q=vU/vec2(.21,.34);float c=sin(q.x*6.2832),f=fract(q.y),nit=cerca*(1.-smoothstep(.25,.6,fwidth(q.x)));aT=mix(o,vec3(l)*vec3(1.75,.86,.58),.55)*(.8+.35*h21(floor(q+vec2(.25,0.))));aT*=mix(1.,(.72+.28*c)*(.75+.25*smoothstep(0.,.25,f)),nit);gT=vec2(cos(q.x*6.2832)*.65,-.35*smoothstep(.2,0.,f))*nit;gR=.85;}
  else if(mt<6.5){float a=vU.x/.17*6.2832,nit=cerca*(1.-smoothstep(.25,.6,fwidth(vU.x/.17)));aT=o*1.12*(.86+.2*oxi);float x=smoothstep(.60,.78,oxi)*(1.-smoothstep(.5,.75,l));aT=mix(aT,vec3(.23,.095,.045)*(.6+.8*fbm(vU*4.)),x*.75);gT=vec2(cos(a)*.42,0.)*nit;aT*=mix(1.,.88+.12*sin(a),nit);float lam=fract(vU.y/2.4);aT*=1.-.25*smoothstep(.02,0.,lam)*cerca;gR=mix(.42,.85,x);gM=.35*(1.-x);}
  else{aT=mix(o,texture2D(tCon,vMundo.xz*.4).rgb*(l*1.7+.12),.55*cerca)*1.04;aT*=.85+.25*oxi;gR=.9;gT=(vec2(fbm(vMundo.xz*3.),fbm(vMundo.xz*3.+9.))-.5)*.3*cerca;}
 }
 if(!gl_FrontFacing){aT*=.55;gOcl=.26;}`,
 albedo:'diffuseColor.rgb=aT;',rugosidad:'roughnessFactor=gR;',metal:'metalnessFactor=gM;',
 normal:`vec3 tT=mt<4.5?normalize(vec3(nM.z,0.,-nM.x)+vec3(1e-5)):vec3(1,0,0);vec3 bT=mt<4.5?vec3(0,1,0):vec3(0,0,1);
 if(mt>4.5&&mt<6.5){vec3 gx=dFdx(vMundo),gy=dFdy(vMundo);vec2 ux=dFdx(vU),uy=dFdy(vU);float dt_=ux.x*uy.y-uy.x*ux.y;tT=normalize((gx*uy.y-gy*ux.y)*sign(dt_)+1e-6);bT=normalize((gy*ux.x-gx*uy.x)*sign(dt_)+1e-6);}
 nM=normalize(nM+tT*gT.x+bT*gT.y);`})
 const CEL=64,lotes=new Map(),lista=[]
 const lote=(x,z)=>{const k=Math.floor(x/CEL)+','+Math.floor(z/CEL);let l=lotes.get(k);if(!l)lotes.set(k,l=new Lote());return l}
 datos.forEach(([ar,base,top,tt,hue,lr,corte=0,NP=2.55,nPisos=1,pint=null],id)=>{
  // el contorno llega en sentido horario: se invierte para que las normales salgan hacia afuera
  const r=azar(id*7+3),n0=ar.length/2,a0=[],lados=[];for(let k=0;k<n0;k++){a0.push(ar[2*(n0-1-k)],ar[2*(n0-1-k)+1]);lados.push(lr[(2*n0-2-k)%n0])}
  let cx=0,cz=0;for(let k=0;k<n0;k++){cx+=a0[2*k]/n0;cz+=a0[2*k+1]/n0}
  const nucleo=Math.max(Math.abs(cx),Math.abs(cz))<530,L=lote(cx,cz);L.az=r();L.np=NP
  // eje del techo: paralelo al lado más largo
  let ml=0,dx=1,dz=0;for(let k=0;k<n0;k++){const X=a0[(2*k+2)%(2*n0)]-a0[2*k],Z=a0[(2*k+3)%(2*n0)]-a0[2*k+1],l=Math.hypot(X,Z);if(l>ml){ml=l;dx=X/l;dz=Z/l}}
  let px=-dz,pz=dx,s0=1e9,s1=-1e9;for(let k=0;k<n0;k++){const s=(a0[2*k]-cx)*px+(a0[2*k+1]-cz)*pz;s0=Math.min(s0,s);s1=Math.max(s1,s)}
  const sm=(s0+s1)/2,hw=(s1-s0)/2,dosAguas=tt===1&&hw>1.6&&r()<.75,pen=tt===1?(dosAguas?.34:.2):tt===2?.09+r()*.07:0,sg=r()<.5?1:-1
  const yT=(x,z)=>{if(tt===3)return top;const s=(x-cx)*px+(z-cz)*pz-sm;return dosAguas?top+pen*(hw-Math.abs(s))*.95-.1:top+pen*s*sg}
  // anillo con los cruces de la cumbrera
  const a=[],mats=[];for(let k=0;k<n0;k++){const x=a0[2*k],z=a0[2*k+1],X=a0[(2*k+2)%(2*n0)],Z=a0[(2*k+3)%(2*n0)];a.push([x,z]);mats.push(lados[k]);if(dosAguas){const s=(x-cx)*px+(z-cz)*pz-sm,S=(X-cx)*px+(Z-cz)*pz-sm;if(s*S<-.01){const t=s/(s-S);a.push([x+(X-x)*t,z+(Z-z)*t]);mats.push(lados[k])}}}
  const n=a.length,pared=PINTURAS[hue],altos=new T.Color().copy(pared);if(r()<.35)altos.copy(PINTURAS[(hue+7)%24])
  const terr=tt===3&&r()<.62,ph=terr?.55+r()*.45:tt===3?.12:0;let u=0,hayAbierta=false
  for(let k=0;k<n;k++){const [x,z]=a[k],[X,Z]=a[(k+1)%n],dX=X-x,dZ=Z-z,l=Math.hypot(dX,dZ);if(l<.05)continue
   const nx=dZ/l,nz=-dX/l,f=mats[k],m=f&7,abr=f&16,piso=top-NP,g0=nucleo?altura(x,z):base+.6,g1=nucleo?altura(X,Z):base+.6
   const t0=abr?piso+(f&32?.06:1.02):yT(x,z)+ph,t1=abr?t0:yT(X,Z)+ph,yc=corte&&(m===1||m===2||m===4)?top-NP*corte-.12:1e9
   const banda=(a0,a1,b0,b1,mt,pared_=pared)=>{const b=L.b;L.v(x,a0,z,nx,0,nz,u,a0,pared_,mt,top,g0);L.v(X,a1,Z,nx,0,nz,u+l,a1,pared_,mt,top,g1);L.v(X,b1,Z,nx,0,nz,u+l,b1,pared_,mt,top,g1);L.v(x,b0,z,nx,0,nz,u,b0,pared_,mt,top,g0);L.i.push(b,b+2,b+1,b,b+3,b+2)}
   if(pint&&(f&8)){ // casa con ficha propia: cada piso con su acabado y su color
    let y0=base;for(let q=0;q<nPisos;q++){const fin_=q===nPisos-1,y1=top-NP*(nPisos-1-q)-.12,[pm,pc]=pint[Math.min(q,pint.length-1)],co=new T.Color(pc||'#e9e6de');if(fin_)banda(y0,y0,t0,t1,pm,co);else if(y1>y0+.1){banda(y0,y0,y1,y1,pm,co);y0=y1}}}
   else if(yc<Math.min(t0,t1)-.2&&yc>base+.3){banda(base,base,yc,yc,m);banda(yc,yc,t0,t1,0)}else banda(base,base,t0,t1,m)
   if(f&64){ // segundo piso volado sobre el andén
    const V=.6,yv=top-NP*(nPisos-1),ox=nx*V,oz=nz*V,ya=yT(x,z)+ph,yb=yT(X,Z)+ph;const ul=pint?.at(-1),cu=ul?new T.Color(ul[1]||'#e9e6de'):pared,q4=(P,N,mt,tz=1)=>{const b=L.b,u=[0,1,2].map(i=>P[1][i]-P[0][i]),v=[0,1,2].map(i=>P[3][i]-P[0][i]),d=(u[1]*v[2]-u[2]*v[1])*N[0]+(u[2]*v[0]-u[0]*v[2])*N[1]+(u[0]*v[1]-u[1]*v[0])*N[2];P.forEach((p,i)=>L.v(p[0],p[1],p[2],...N,p[3],p[4],mt<5?cu:pared,mt,top,base));d>0?L.i.push(b,b+1,b+2,b,b+2,b+3):L.i.push(b,b+2,b+1,b,b+3,b+2)}
    const mu=ul?ul[0]:yc<1e8?0:m,F=(px,pz,y,s)=>[px,y,pz,s,y];q4([F(x+ox,z+oz,yv,u),F(X+ox,Z+oz,yv,u+l),F(X+ox,Z+oz,yb,u+l),F(x+ox,z+oz,ya,u)],[nx,0,nz],mu);q4([F(x,z,yv,u),F(x+ox,z+oz,yv,u+V),F(x+ox,z+oz,ya,u+V),F(x,z,ya,u)],[-dX/l,0,-dZ/l],mu);q4([F(X,Z,yv,u),F(X+ox,Z+oz,yv,u+V),F(X+ox,Z+oz,yb,u+V),F(X,Z,yb,u)],[dX/l,0,dZ/l],mu)
    q4([F(x,z,yv,0),F(X,Z,yv,l),F(X+ox,Z+oz,yv,l),F(x+ox,z+oz,yv,0)],[0,-1,0],8);const e=V+(ph?0:.22),t=ph?.0:.055,c_=ph?8:tt+4;q4([[x,ya+t,z,x,z],[X,yb+t,Z,X,Z],[X+nx*e,yb+t-.02,Z+nz*e,X,Z],[x+nx*e,ya+t-.02,z+nz*e,x,z]],[0,1,0],c_)
    q4([F(x+ox*1.02,z+oz*1.02,yv-.02,u),F(X+ox*1.02,Z+oz*1.02,yv-.02,u+l),F(X+ox*1.02,Z+oz*1.02,yv+.24,u+l),F(x+ox*1.02,z+oz*1.02,yv+.24,u)],[nx,0,nz],8)}
   if(abr){hayAbierta=true;if(!(f&32)){const b=L.b;for(const [q,w,e] of [[x,z,0],[X,Z,0],[X,Z,.13],[x,z,.13]])L.v(q-nx*e,t0,w-nz*e,0,1,0,q,w,BLANCO,8,top,base);L.i.push(b,b+2,b+1,b,b+3,b+2)}
    const np=Math.max(1,Math.ceil(l/2.8));for(let q=0;q<=np;q++){const e=Math.min(l-.09,Math.max(.09,l*q/np)),px_=x+dX/l*e-nx*.09,pz_=z+dZ/l*e-nz*.09,h=.075,Y=yT(px_,pz_)+.02;for(const [ax,az] of [[nx,nz],[-nx,-nz],[dX/l,dZ/l],[-dX/l,-dZ/l]]){const b=L.b,sx=-az*h,sz=ax*h,ox=px_+ax*h,oz=pz_+az*h;L.v(ox-sx,piso,oz-sz,ax,0,az,0,piso,BLANCO,8,top,base);L.v(ox+sx,piso,oz+sz,ax,0,az,.15,piso,BLANCO,8,top,base);L.v(ox+sx,Y,oz+sz,ax,0,az,.15,Y,BLANCO,8,top,base);L.v(ox-sx,Y,oz-sz,ax,0,az,0,Y,BLANCO,8,top,base);L.i.push(b,b+1,b+2,b,b+2,b+3)}}}
   u+=l}
  if(hayAbierta){const P=a.map(q=>new T.Vector2(q[0],q[1])),tri=T.ShapeUtils.triangulateShape(P,[]),b=L.b;for(const q of a)L.v(q[0],top-NP,q[1],0,1,0,q[0],q[1],BLANCO,9,top,base);for(const [i,j,k] of tri){const A=P[i],B=P[j],C=P[k];(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x)>0?L.i.push(b+i,b+k,b+j):L.i.push(b+i,b+j,b+k)}}
  // techo
  const poner=(ring,al)=>{if(ring.length<3)return;const P=ring.map(q=>new T.Vector2(q[0],q[1])),tri=T.ShapeUtils.triangulateShape(P,[]),b=L.b,m=tt+4
   const y=q=>yT(q[0],q[1])+al,e=.01,gx=(yT(P[0].x+e,P[0].y)-yT(P[0].x-e,P[0].y)),v=ring.map(q=>{const u_=(q[0]-cx)*dx+(q[1]-cz)*dz,w=(q[0]-cx)*px+(q[1]-cz)*pz;return[q[0],y(q),q[1],u_,w]})
   let N=[0,1,0];if(tri.length){const [i,j,k]=tri[0],A=new T.Vector3(...v[i]),B=new T.Vector3(...v[j]),C=new T.Vector3(...v[k]);const q=B.sub(A).cross(C.sub(A)).normalize();if(q.y<0)q.negate();N=q.toArray()}
   for(const q of v)L.v(q[0],q[1],q[2],...N,q[3],q[4],pared,m,q[1],base);for(const [i,j,k] of tri){const A=P[i],B=P[j],C=P[k];(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x)>0?L.i.push(b+i,b+k,b+j):L.i.push(b+i,b+j,b+k)}
   if(tt!==3)for(let k=0;k<v.length;k++){const A=v[k],B=v[(k+1)%v.length],l=Math.hypot(B[0]-A[0],B[2]-A[2]);if(l<.05)continue;const nx=(B[2]-A[2])/l,nz=-(B[0]-A[0])/l,b=L.b;for(const [q,h] of [[A,-.09],[B,-.09],[B,0],[A,0]])L.v(q[0],q[1]+h,q[2],nx,.1,nz,q[3],q[4],pared,m,q[1],base);L.i.push(b,b+2,b+1,b,b+3,b+2)}
  }
  const alero=tt===1?.38:tt===2?.24:0,ex=alero?a.map((q,k)=>{const o=a[(k+n-1)%n],s=a[(k+1)%n],l1=Math.hypot(q[0]-o[0],q[1]-o[1])||1,l2=Math.hypot(s[0]-q[0],s[1]-q[1])||1,n1=[(q[1]-o[1])/l1,-(q[0]-o[0])/l1],n2=[(s[1]-q[1])/l2,-(s[0]-q[0])/l2];let mx=n1[0]+n2[0],mz=n1[1]+n2[1],d=lim(1+n1[0]*n2[0]+n1[1]*n2[1],.55,2);return[q[0]+mx/d*alero,q[1]+mz/d*alero]}):a
  if(dosAguas){const cortar=g=>{const o=[];for(let k=0;k<ex.length;k++){const A=ex[k],B=ex[(k+1)%ex.length],s=g*((A[0]-cx)*px+(A[1]-cz)*pz-sm),S=g*((B[0]-cx)*px+(B[1]-cz)*pz-sm);if(s>=-1e-6)o.push(A);if(s*S<-1e-9){const t=s/(s-S);o.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}}return o};poner(cortar(1),.06);poner(cortar(-1),.06)}
  else poner(ex,tt===3?0:.05)
  // antepecho de la terraza: cara interior y remate
  if(ph){const gi=.13,In=a.map((q,k)=>{const o=a[(k+n-1)%n],s=a[(k+1)%n],l1=Math.hypot(q[0]-o[0],q[1]-o[1])||1,l2=Math.hypot(s[0]-q[0],s[1]-q[1])||1,n1=[(q[1]-o[1])/l1,-(q[0]-o[0])/l1],n2=[(s[1]-q[1])/l2,-(s[0]-q[0])/l2],d=lim(1+n1[0]*n2[0]+n1[1]*n2[1],.55,2);return[q[0]-(n1[0]+n2[0])/d*gi,q[1]-(n1[1]+n2[1])/d*gi]}),y=top+ph
   for(let k=0;k<n;k++){const A=a[k],B=a[(k+1)%n],C=In[(k+1)%n],D=In[k],l=Math.hypot(B[0]-A[0],B[1]-A[1]);if(l<.05)continue;let b=L.b;for(const q of [A,B,C,D])L.v(q[0],y,q[1],0,1,0,q[0],q[1],BLANCO,7,y,base);L.i.push(b,b+2,b+1,b,b+3,b+2)
    b=L.b;const nx=-(B[1]-A[1])/l,nz=(B[0]-A[0])/l;L.v(D[0],top,D[1],nx,0,nz,0,top,pared,2,y+1,top-2);L.v(C[0],top,C[1],nx,0,nz,l,top,pared,2,y+1,top-2);L.v(C[0],y,C[1],nx,0,nz,l,y,pared,2,y+1,top-2);L.v(D[0],y,D[1],nx,0,nz,0,y,pared,2,y+1,top-2);L.i.push(b,b+1,b+2,b,b+2,b+3)}}
  if(nucleo)rasterizar(a0,(o,x,z)=>{const y=yT(x,z);if(y>techos[o])techos[o]=y})
 })
 const g0=new T.Group();for(const L of lotes.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(L.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(L.n,3));g.setAttribute('aUv',new T.Float32BufferAttribute(L.u,2));g.setAttribute('aCol',new T.Float32BufferAttribute(L.c,4));g.setAttribute('aExt',new T.Float32BufferAttribute(L.e,4));g.setIndex(L.i);g.computeBoundingSphere();g.computeBoundingBox()
  const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;g0.add(o)}
 scene.add(g0);return g0
}
