// Escaleras eléctricas de la Comuna 13 sobre su trazado real. Tramos mecánicos con peldaños en movimiento, cubierta naranja y descansos.
import * as T from 'three'
import {Malla,rgb} from './util.js'
import {iluminar} from './luz.js'
const ANCHO=1.7,ACERO=rgb(0xb9bcbd),NAR=rgb(0xd04a1c),NEG=rgb(0x1f2022),OSC=rgb(0x1d1f21),CEM=rgb(0xa9a298),AMA=rgb(0xe8b71a)
export let rampas=[]
export const lamparas=[]
export function prepararRampas(P){ // tramos del trazado: mecánicos los rectos y empinados
 rampas=P.slice(0,-1).map((a,k)=>{const b=P[k+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]),dy=b[1]-a[1];return{a:[...a],b:[...b],L,dy,pen:dy/L,mec:L>6&&dy/L>.3}})
 // unir tramos seguidos casi rectos para tener escaleras largas
 for(let k=0;k<rampas.length-1;k++){const r=rampas[k],s=rampas[k+1];if(!r.mec)continue;const an=Math.abs(Math.atan2(r.b[0]-r.a[0],r.b[2]-r.a[2])-Math.atan2(s.b[0]-s.a[0],s.b[2]-s.a[2]));if(s.mec&&an<.12){r.b=s.b;r.L=Math.hypot(r.b[0]-r.a[0],r.b[2]-r.a[2]);r.dy=r.b[1]-r.a[1];r.pen=r.dy/r.L;rampas.splice(k+1,1);k--}}
 return rampas
}
export function rampaEn(x,z){let m=null,md=ANCHO+.35;for(const r of rampas){const dx=(r.b[0]-r.a[0])/r.L,dz=(r.b[2]-r.a[2])/r.L,s=(x-r.a[0])*dx+(z-r.a[2])*dz,d=Math.abs((x-r.a[0])*dz-(z-r.a[2])*dx),e=s<0?-s:s>r.L?s-r.L:0,q=Math.hypot(d,e);if(q<md&&e<ANCHO){const t=Math.max(0,Math.min(1,s/r.L));md=q;m={r,t,y:r.a[1]+r.dy*t,lado:((x-r.a[0])*dz-(z-r.a[2])*dx),dx,dz}}}return m}
export function crearEscaleras(scene){
 const M=new Malla(),V=new Malla(),cinta=[]
 for(const r of rampas){const {a,b,L,dy,mec}=r,ang=Math.atan2(b[0]-a[0],b[2]-a[2]);M.marco(a[0],a[1],a[2],ang);V.m=M.m
  const y=s=>s/L*dy,N=[0,1,0],losa=(x0,x1,s0,s1,al,c,ac=0)=>{M.cara([[x0,y(s0)+al,s1<s0?s0:s0],[x0,y(s1)+al,s1],[x1,y(s1)+al,s1],[x1,y(s0)+al,s0]],N,c,ac)}
  // losa y costados
  losa(-ANCHO,ANCHO,0,L,-.12,CEM);for(const X of [-ANCHO,ANCHO])M.cara([[X,y(0)-2.2,0],[X,y(L)-2.2,L],[X,y(L)-.1,L],[X,y(0)-.1,0]],[Math.sign(X),0,0],CEM)
  if(mec){
   for(const c of [-.78,.78]){ // dos carriles: a la derecha sube, a la izquierda baja
    for(const X of [c-.56,c+.56]){M.caja(X-.10,-.1,-.0,X+.10,0,0,ACERO);M.cara([[X-.11,y(0)+.18,0],[X-.11,y(L)+.18,L],[X+.11,y(L)+.18,L],[X+.11,y(0)+.18,0]],N,ACERO,1)
     for(const g of [-1,1])M.cara([[X+g*.11,y(0)-.1,0],[X+g*.11,y(L)-.1,L],[X+g*.11,y(L)+.18,L],[X+g*.11,y(0)+.18,0]],[g,0,0],ACERO,1)
     V.cara([[X,y(0)+.18,0],[X,y(L)+.18,L],[X,y(L)+.92,L],[X,y(0)+.92,0]],[1,0,0],[.5,.62,.6],2);M.tubo([X,y(-.25)+.95,-.25],[X,y(L+.25)+.95,L+.25],.045,OSC,0,8)}
    M.caja(c-.46,-.02,-1.0,c+.46,.03,.15,ACERO,1);M.marco(b[0],b[1],b[2],ang);M.caja(c-.46,-.02,-.15,c+.46,.03,1.0,ACERO,1);M.marco(a[0],a[1],a[2],ang)
    cinta.push({r,c,sube:c>0})}
   // pórticos y cubierta naranja
   const n=Math.max(2,Math.round(L/3.6));for(let k=0;k<=n;k++){const t=k*L/n;for(const X of [-ANCHO-.12,ANCHO+.12])M.caja(X-.10,y(t)-1.5,t-.10,X+.10,y(t)+3.05,t+.10,rgb(0x3a3c40),1);M.caja(-ANCHO-.35,y(t)+2.92,t-.07,ANCHO+.35,y(t)+3.06,t+.07,rgb(0x3a3c40),1)}
   for(let s=1.6;s<L;s+=5){M.caja(-.09,y(s)+3.13,s-.6,.09,y(s)+3.2,s+.6,[1,.93,.8],3);lamparas.push([a[0]+(b[0]-a[0])*s/L,a[1]+y(s)+2.95,a[2]+(b[2]-a[2])*s/L,9])}
   // cubierta de lámina naranja perforada, con faldones a los lados, como la real
   const sec=[[-ANCHO-.75,2.35],[-ANCHO-.35,3.12],[ANCHO+.35,3.12],[ANCHO+.75,2.35]];for(let q=0;q<3;q++){const [xa,ha]=sec[q],[xb,hb]=sec[q+1],nl=Math.hypot(xb-xa,hb-ha),N_=[-(hb-ha)/nl,(xb-xa)/nl,0],P=[[xa,y(-.8)+ha,-.8],[xb,y(-.8)+hb,-.8],[xb,y(L+.8)+hb,L+.8],[xa,y(L+.8)+ha,L+.8]];M.cara(P.reverse(),N_,NAR,4);M.tubo([xa,y(-.8)+ha,-.8],[xa,y(L+.8)+ha,L+.8],.035,NAR.map(v=>v*.55),1,6)}
   M.tubo([ANCHO+.75,y(-.8)+2.35,-.8],[ANCHO+.75,y(L+.8)+2.35,L+.8],.035,NAR.map(v=>v*.55),1,6)
  }else{
   const n=Math.max(1,Math.round(Math.abs(dy)/.165)),q=dy/n;if(Math.abs(dy)>.2)for(let k=0;k<n;k++){const s0=k*L/n,s1=(k+1)*L/n,Y=(k+1)*q;M.cara([[-ANCHO,Y,s0],[-ANCHO,Y,s1],[ANCHO,Y,s1],[ANCHO,Y,s0]],N,CEM);M.cara([[-ANCHO,Y-q,s0],[ANCHO,Y-q,s0],[ANCHO,Y,s0],[-ANCHO,Y,s0]],[0,0,-1],CEM.map(v=>v*.8));M.cara([[-ANCHO,Y+.003,s0],[-ANCHO,Y+.003,s0+.05],[ANCHO,Y+.003,s0+.05],[ANCHO,Y+.003,s0]],N,AMA)}else losa(-ANCHO,ANCHO,0,L,0,CEM)
   if(L>5)for(const X of [-ANCHO,ANCHO]){M.tubo([X,y(0)+1,0],[X,y(L)+1,L],.03,NEG,1,6);M.tubo([X,y(0)+.12,0],[X,y(L)+.12,L],.016,NEG,1,5);const m=Math.max(1,Math.round(L/.14));for(let k=0;k<=m;k++){const s=k*L/m;k%10?M.tubo([X,y(s)+.12,s],[X,y(s)+1,s],.007,NEG,1,4):M.tubo([X,y(s),s],[X,y(s)+1,s],.024,NEG,1,5)}}
  }
  // descanso redondo en cada quiebre
  M.marco(b[0],b[1],b[2],0);M.cilindro(0,-2.2,0,ANCHO,ANCHO,2.19,CEM,0,20)
 }
 const base=o=>iluminar(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...o}),{clave:'escal'+(o.transparent?1:0),vert:'attribute float aAcabado;varying float vA;',vertFin:'vA=aAcabado;',frag:'varying float vA;',pre:'if(vA>3.5){vec2 q=vMundo.xz*4.6,i=floor(q);float hd=0.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=i+vec2(float(a),float(b));vec2 c=g+.5+(vec2(h21(g),h21(g+7.))-.5)*.5;float rr=.08+.26*h21(g+3.);hd=max(hd,smoothstep(rr+fwidth(q.x)*.7,rr-fwidth(q.x)*.7,distance(q,c)));}float ca=abs(dot(normalize(cameraPosition-vMundo),nG));if(hd>.5&&ca>.20&&distance(vMundo,cameraPosition)<45.)discard;}',albedo:'if(vA>3.5)diffuseColor.rgb*=distance(vMundo,cameraPosition)<45.?1.:.72;',rugosidad:'roughnessFactor=vA>3.5?.5:vA>1.5?.05:(vA>.5?.38:.85);',metal:'metalnessFactor=vA>.5&&vA<1.5?.3:0.;',emite:'if(vA>2.5&&vA<3.5)totalEmissiveRadiance+=vec3(1.,.8,.55)*(.25+uNoche*9.);'})
 if(!M.p.length)return{actualizar(){}}
 const o=new T.Mesh(M.geo(),base({}));o.castShadow=o.receiveShadow=true;scene.add(o);if(!cinta.length)return{actualizar(){}}
 const v=new T.Mesh(V.geo(),base({transparent:true,opacity:.28,depthWrite:false}));v.renderOrder=3;scene.add(v)
 // peldaños
 const g=new Malla();g.caja(-.45,-.2,-.2,.45,0,.2,rgb(0x5d6062),1,'s');g.caja(-.45,-.005,-.2,.45,.004,-.165,AMA,0,'s');for(let k=0;k<11;k++)g.caja(-.43+k*.083,0,-.16,-.395+k*.083,.008,.2,rgb(0x34373a),1,'s')
 let total=0;for(const c of cinta){c.n=Math.ceil(c.r.L/.4)+1;c.o=total;total+=c.n}
 const I=new T.InstancedMesh(g.geo(),base({}),total);I.frustumCulled=false;I.receiveShadow=true;scene.add(I);const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Vector3(1,1,1),p=new T.Vector3(),Y=new T.Vector3(0,1,0)
 return{velocidad:.55,actualizar(t){for(const c of cinta){const {a,b,L,dy}=c.r,dx=(b[0]-a[0])/L,dz=(b[2]-a[2])/L;q.setFromAxisAngle(Y,Math.atan2(dx,dz));const f=((c.sube?1:-1)*t*.55/.4%1+1)%1
   for(let k=0;k<c.n;k++){const s=Math.min(L,Math.max(0,(k+f-1)*.4)),al=Math.min(1,s/.8,(L-s)/.8);p.set(a[0]+dx*s+dz*c.c,a[1]+s/L*dy+.02+.06*Math.max(0,al),a[2]+dz*s-dx*c.c);m.compose(p,q,e);I.setMatrixAt(c.o+k,m)}}I.instanceMatrix.needsUpdate=true}}
}
