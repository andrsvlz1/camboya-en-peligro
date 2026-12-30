// Zonas verdes: pasto, caña brava en los taludes, matas de jardín y enredaderas en los muros.
// Las plantas nacen donde la ortofoto es verde y se arman por celdas alrededor de la cámara.
import * as T from 'three'
import {MOVIL,azar,rgb,lim} from './util.js'
import {iluminar} from './luz.js'
import {altura} from './terreno.js'
import {techoEn} from './casas.js'
import {pisoAlto} from './pisos.js'
import {plataformaEn} from './cable.js'
class Mata{constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
 tira(P,W,lado,C){ // lámina que sigue P con ancho W: hojas y briznas
  const b=this.p.length/3;P.forEach((q,k)=>{const w=W[k]/2,c=C[Math.min(C.length-1,k)];for(const g of [-1,1]){this.p.push(q[0]+lado[0]*w*g,q[1]+(lado[1]||0)*w*g,q[2]+lado[2]*w*g);this.n.push(q[0]*.5,1,q[2]*.5);this.c.push(...c)}});for(let k=0;k<P.length-1;k++){const a=b+k*2;this.i.push(a,a+1,a+3,a,a+3,a+2)}}
 brizna(x,z,a,h,cv,w,c0,c1,s=2){const P=[],W=[],C=[];for(let k=0;k<=s;k++){const t=k/s,d=cv*t*t*h;P.push([x+Math.cos(a)*d,h*(t-.30*cv*t*t),z+Math.sin(a)*d]);W.push(w*(1-t*.92));C.push(c0.map((v,i)=>v+(c1[i]-v)*t))}this.tira(P,W,[-Math.sin(a),0,Math.cos(a)],C)}
 hoja(o,a,el,l,w,c,caida=.5,s=4){const P=[],W=[],C=[];for(let k=0;k<=s;k++){const t=k/s,d=l*t*Math.cos(el);P.push([o[0]+Math.cos(a)*d,o[1]+l*t*Math.sin(el)-caida*l*t*t,o[2]+Math.sin(a)*d]);W.push(w*Math.sin(Math.min(1,t*.9+.1)*Math.PI));C.push(k%2?c:c.map(v=>v*.82))}this.tira(P,W,[-Math.sin(a),.12,Math.cos(a)],C)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}}
const c=h=>rgb(h)
function especies(){
 const r=azar(77),E={},u=f=>{const M=new Mata();f(M);return M.geo()},R=(a,b)=>a+(b-a)*r()
 E.pasto=u(M=>{for(let k=0;k<26;k++){const a=r()*6.283,d=Math.sqrt(r())*.42;M.brizna(Math.cos(a)*d,Math.sin(a)*d,r()*6.283,R(.12,.30),R(.2,.8),.022,c(0x4a6a2a),c(0x93ad55),1)}})
 E.matorral=u(M=>{for(let k=0;k<22;k++){const a=r()*6.283,d=r()*.16;M.brizna(Math.cos(a)*d,Math.sin(a)*d,a+R(-.6,.6),R(.45,.95),R(.4,1.0),.026,c(0x42602a),c(r()<.25?0xa79a5c:0x8fa852),2)}})
 E.cana=u(M=>{for(let k=0;k<30;k++){const a=r()*6.283,d=r()*.35;M.brizna(Math.cos(a)*d,Math.sin(a)*d,a+R(-.8,.8),R(1.4,2.7),R(.35,.95),.05,c(0x55692c),c(r()<.3?0xb3a565:0x93ad52),4)}})
 E.cinta=u(M=>{for(let k=0;k<30;k++){const a=r()*6.283;M.brizna(0,0,a,R(.30,.52),R(1.0,1.9),.026,c(0x7f9660),c(0xc3cfa8),3)}})
 E.ancha=u(M=>{for(let k=0;k<13;k++){const a=k*2.4,e=R(.5,1.2),o=[Math.cos(a)*.08,R(.15,.55),Math.sin(a)*.08];M.brizna(0,0,a,o[1]+.1,.2,.02,c(0x4d6a34),c(0x4d6a34),1);M.hoja(o,a,e,R(.45,.75),R(.18,.28),c([0x3f7332,0x52893c,0x2f5f33][k%3]),R(.3,.8))}})
 E.cordilin=u(M=>{const h=1.0;M.brizna(0,0,0,h,.04,.05,c(0x6b5a48),c(0x6b5a48),1);M.brizna(0,0,1.57,h,.04,.05,c(0x6b5a48),c(0x6b5a48),1);for(let k=0;k<24;k++)M.hoja([0,h*R(.62,1),0],k*2.4,R(.1,1.2),R(.42,.70),R(.07,.11),c([0x6d2138,0x8c2b45,0x5a1f35,0x7a4a3a][k%4]),R(.3,.9),3)})
 E.platano=u(M=>{for(const [a,h] of [[0,1.7],[2.2,1.2],[4.1,.9]]){const ox=Math.cos(a)*.35,oz=Math.sin(a)*.35;for(let q=0;q<3;q++)M.brizna(ox,oz,q*2.1,h,.03,.22,c(0x7d8a4a),c(0x8f9d58),1);for(let k=0;k<8;k++)M.hoja([ox,h*.96,oz],k*2.4+a,R(.55,1.25),R(1.2,1.9),R(.36,.50),c([0x6fa03c,0x86b34a,0x5b8c34][k%3]),R(.55,1.1),6)}})
 E.arbusto=u(M=>{for(let k=0;k<78;k++){const a=r()*6.283,e=R(-.1,1.45),R0=R(.30,.55),o=[Math.cos(a)*Math.cos(e)*R0,.40+Math.sin(e)*R0*.9,Math.sin(a)*Math.cos(e)*R0];M.hoja(o,a+R(-.7,.7),R(-.2,.9),R(.14,.24),R(.07,.11),c([0x3f6b28,0x55852f,0x6e9a3c,0x335c26][k%4]),.4,2)}})
 E.flor=u(M=>{for(let k=0;k<40;k++){const a=r()*6.283,d=Math.sqrt(r())*.30,h=R(.14,.34);M.hoja([Math.cos(a)*d,h*.5,Math.sin(a)*d],a,R(.2,1),R(.10,.17),.055,c(k%2?0x4c7a30:0x669640),.4,2)}for(let k=0;k<16;k++){const a=r()*6.283,d=Math.sqrt(r())*.28,h=R(.30,.46);for(let q=0;q<4;q++)M.hoja([Math.cos(a)*d,h,Math.sin(a)*d],q*1.57,.35,.05,.045,c([0xe6b422,0xd9487a,0xe8e2d2,0xd0452c][k%4]),.1,1)}})
 E.enredadera=u(M=>{for(let k=0;k<17;k++){const x=R(-.5,.5),l=R(.45,1.5),z0=R(.02,.10);for(let y=0;y<l;y+=.13)M.hoja([x+R(-.08,.08),.06-y,z0+R(0,.06)],1.57+R(-1.2,1.2),R(-.6,.3),R(.11,.17),R(.09,.13),c([0x3c6628,0x4f7d30,0x6a963c][(k+(y*9|0))%3]),.6,1)}})
 E.buganvilla=u(M=>{for(let q=0;q<4;q++)M.brizna(0,0,q*1.6,1.7,.15,.05,c(0x6b5a48),c(0x6b5a48),2);for(let k=0;k<230;k++){const a=r()*6.283,e=R(-.5,1.4),q=R(.6,1.15),o=[Math.cos(a)*Math.cos(e)*q*1.2,1.75+Math.sin(e)*q*.6,Math.sin(a)*Math.cos(e)*q*1.2];M.hoja(o,a+R(-.7,.7),R(-.6,.7),R(.13,.22),R(.09,.13),c(k%4?[0xc2278f,0xa81f86,0xd648a8][k%3]:0x4d7a30),.5,2)}})
 return E}
const FINA=MOVIL?22:44,GRUESA=MOVIL?52:104
export function crearVerde(scene,suelo,lugar,rampas,zona){
 const G=especies(),cv=document.createElement('canvas');cv.width=cv.height=2048;const g2=cv.getContext('2d',{willReadFrequently:true});g2.drawImage(suelo.image,0,0,2048,2048);const D=g2.getImageData(0,0,2048,2048).data
 const lee=(x,z,q)=>{const i=((x+512)*2)|0,j=((z+512)*2)|0;return i<0||j<0||i>2047||j>2047?0:D[(j*2048+i)*4+q]},verde=(x,z)=>lim((lee(x,z,1)/255-.18)*1.7,0,1),libre=(x,z)=>lee(x,z,0)<118&&lee(x,z,2)<122&&techoEn(x,z)<-500&&pisoAlto(x,z)<-500&&!plataformaEn(x,z)
 const mat=radio=>iluminar(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72}),{clave:'verde'+radio,uniforms:{uRadio:{value:radio}},vert:'uniform float uTiempo,uRadio;varying vec3 vTi;',
  vertAntes:'{vec3 b=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed*=smoothstep(uRadio,uRadio*.74,distance(b,cameraPosition));float v=sin(uTiempo*1.6+b.x*.5+b.z*.3)*.6+sin(uTiempo*3.7+b.x*2.1)*.25;transformed.xz+=vec2(v,v*.6)*.055*position.y*position.y/(1.+position.y);vTi=instanceColor;}',
  frag:'varying vec3 vTi;',albedo:'diffuseColor.rgb=vColor.rgb*vTi;',normal:'nM=normalize(mix(inverseTransformDirection(normalize(vNormal),viewMatrix),vec3(0.,1.,0.),.35));',
  emite:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.2,.5)*uSolColor*.05*pow(max(dot(normalize(vMundo-cameraPosition),uSolDir),0.),2.)*cieloV*solL;'})
 const mF=mat(FINA),mG=mat(GRUESA),fijas=new Map(),fijo=(t,x,y,z,a,e)=>{const k=Math.floor(x/32)+','+Math.floor(z/32);if(!fijas.has(k))fijas.set(k,[]);fijas.get(k).push([t,x,y,z,a,e])}
 // enredaderas que cuelgan de los muros de contención
 {const r=azar(303);for(const t of lugar.muros||[]){if(r()>.42)continue;for(let k=0;k<t.length;k++){const q=t[k];if(q[3]-q[2]<.9||r()<.25)continue;const s=.17;fijo('enredadera',q[0]-q[4]*s,q[3]+.20,q[1]-q[5]*s,Math.atan2(-q[4],-q[5]),lim((q[3]-q[2])*.55,.7,1.5))}}}
 // jardineras a los lados de las escaleras eléctricas
 const jard=[];for(const R of rampas){if(!R.mec)continue;const dx=(R.b[0]-R.a[0])/R.L,dz=(R.b[2]-R.a[2])/R.L,r=azar(R.L*97|0);for(const g of [1,-1]){let run=[];const fin=()=>{if(run.length>3)jard.push(run);run=[]};for(let s=.4;s<R.L-.2;s+=.5){const y=R.a[1]+R.dy*s/R.L,P=d=>[R.a[0]+dx*s+dz*d*g,R.a[2]+dz*s-dx*d*g],a=P(2.35),b=P(3.35);if(techoEn(...a)>-500||techoEn(...b)>-500||techoEn(...P(3.6))>-500){fin();continue}const h=Math.max(altura(...a),altura(...b),y-.5)+.12;run.push({a,b,h:Math.min(h,y+.35)});for(let q=0;q<3;q++){const f=r(),d=2.5+r()*.75,p=P(d),e=r();fijo(e<.30?'cinta':e<.52?'ancha':e<.70?'cordilin':e<.86?'arbusto':'flor',p[0],Math.min(h,y+.35)+.02,p[1],f*6.28,.75+r()*.45)}}fin()}}
 // matas puestas a mano en los ajustes de cada calle
 for(const [t,x,z,R,n] of lugar.ajustes?.matas||[]){const r=azar(x*31+z*17|0);for(let k=0;k<n;k++){const a=r()*6.283,d=Math.sqrt(r())*R,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(techoEn(X,Z)>-500||lee(X,Z,0)>126||pisoAlto(X,Z)>-500)continue;fijo(t==='enredadera_suelo'?'arbusto':t,X,altura(X,Z)-.04,Z,r()*6.28,(t==='cana'?.95:.85)+r()*.5)}}
 class Capa{constructor(cel,radio,mt,gen,som){Object.assign(this,{cel,radio,mt,gen,som,m:new Map()})}
  actualizar(cam){const n=Math.ceil(this.radio/this.cel),ci=Math.floor(cam.x/this.cel),cj=Math.floor(cam.z/this.cel);let mejor=null,md=1e9;
   for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=(ci+i+.5)*this.cel,z=(cj+j+.5)*this.cel,d=Math.hypot(x-cam.x,z-cam.z)-this.cel*.71;if(d>this.radio||Math.max(Math.abs(x),Math.abs(z))>508)continue;const k=(ci+i)+','+(cj+j);if(!this.m.has(k)&&d<md){md=d;mejor=[k,ci+i,cj+j]}}
   for(const [k,q] of this.m){const d=Math.hypot(q.x-cam.x,q.z-cam.z)-this.cel*.71;if(d>this.radio+40){for(const o of q.o){scene.remove(o);o.dispose()}this.m.delete(k)}else for(const o of q.o){o.visible=d<this.radio;o.castShadow=this.som&&d<26}}
   if(!mejor)return false;const [k,i,j]=mejor,L={};this.gen(i,j,this.cel,(t,x,y,z,a,e,c)=>(L[t]??=[]).push([x,y,z,a,e,c]));const O=[],mx=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),co=new T.Color();
   for(const t in L){const I=new T.InstancedMesh(G[t],this.mt,L[t].length);L[t].forEach(([x,y,z,a,e,c],v)=>{q.setFromAxisAngle(Y,a);mx.compose(new T.Vector3(x,y,z),q,new T.Vector3(e,e,e));I.setMatrixAt(v,mx);I.setColorAt(v,co.setRGB(c*(.92+(v%5)*.05),c,c*(.86+(v%3)*.09)))});I.receiveShadow=true;I.castShadow=this.som;I.computeBoundingSphere();I.boundingSphere.radius+=3;scene.add(I);O.push(I)}
   this.m.set(k,{o:O,x:(i+.5)*this.cel,z:(j+.5)*this.cel});return true}}
 const fina=new Capa(16,FINA,mF,(i,j,t,pon)=>{const r=azar(i*7919+j*104729);for(let k=0;k<620;k++){const x=(i+r())*t,z=(j+r())*t,v=verde(x,z);if(r()>v*1.15||!libre(x,z))continue;const e=r();pon(e<.86?'pasto':'matorral',x,altura(x,z)-.02,z,r()*6.28,.8+r()*.7,.72+r()*.5)}},false)
 const gruesa=new Capa(32,GRUESA,mG,(i,j,t,pon)=>{const r=azar(i*6151+j*3571+9);for(let k=0;k<520;k++){const x=(i+r())*t,z=(j+r())*t,v=verde(x,z);if(r()>v||!libre(x,z)||!libre(x+.5,z)||!libre(x-.5,z)||!libre(x,z+.5)||!libre(x,z-.5))continue;const y=altura(x,z),p=Math.hypot(altura(x+1.5,z)-altura(x-1.5,z),altura(x,z+1.5)-altura(x,z-1.5))/3,e=r(),cerca=lee(x+2.5,z,0)>120||lee(x-2.5,z,0)>120||lee(x,z+2.5,0)>120||lee(x,z-2.5,0)>120||techoEn(x+2,z)>-500||techoEn(x-2,z)>-500
   let q=p>.36?(e<.58?'cana':e<.86?'matorral':e<.92?'arbusto':'ancha'):cerca?(e<.30?'arbusto':e<.45?'ancha':e<.58?'flor':e<.68?'cordilin':e<.76?'cinta':'matorral'):(e<.10?'cana':e<.62?'matorral':e<.90?'arbusto':'ancha');if(p<=.36&&r()<.66)continue
   pon(q,x,y-.03,z,r()*6.28,(q==='cana'?.72:.8)+r()*.55,.75+r()*.45)}
  for(const [q,x,y,z,a,e] of fijas.get(i+','+j)||[])pon(q,x,y,z,a,e,.8+r()*.4)},true)
 return{jard,actualizar(cam){return fina.actualizar(cam)||gruesa.actualizar(cam)}}
}
