// Personas (Microsoft Rocketbox, MIT) y vehículos (Sketchfab, CC BY 4.0; ver CREDITOS.md)
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {azar,leer,insistir,lim,mez,Malla} from './util.js'
import {iluminar} from './luz.js'
import {altura} from './terreno.js'
import {techoEn} from './casas.js'
import {rampaEn} from './escaleras.js'
import {plataformaEn} from './cable.js'
import {pisoAlto} from './pisos.js'
const cargador=new GLTFLoader(),hechos=new Map()
export function modelo(n){if(!hechos.has(n))hechos.set(n,insistir(()=>cargador.loadAsync('modelos/'+n+'.glb')).then(g=>{g.scene.traverse(o=>{if(!o.isMesh)return;const map=o.material.map;if(map)map.anisotropy=4;o.material=iluminar(new T.MeshStandardMaterial({map,roughness:.78,alphaTest:o.material.alphaTest||0,side:o.material.side}),{clave:'persona'+(o.material.alphaTest>0?1:0)});o.castShadow=o.receiveShadow=true;o.frustumCulled=false});return g}));return hechos.get(n)}
export async function persona(n){const g=await modelo(n),o=clone(g.scene),m=new T.AnimationMixer(o),a={};for(const c of g.animations)a[c.name]=m.clipAction(c);a.Idle.play();a.Walk.play();a.Walk.setEffectiveWeight(0);return{o,m,a,peso:0,mover(dt,v){const w=lim(v/1.1,0,1);this.peso+=(w-this.peso)*Math.min(1,dt*9);a.Walk.setEffectiveWeight(this.peso);a.Idle.setEffectiveWeight(1-this.peso);a.Walk.timeScale=Math.max(.6,v/1.35);m.update(dt)}}}
export const NOMBRES=['hombre05','mujer07','hombre12','mujer04','hombre04','mujer08','repartidor01','mujer11']
export async function crearGente(scene,rutas,sitios){
 const r=azar(2026),L=[];await Promise.all(NOMBRES.map(modelo))
 for(let k=0;k<34;k++){const p=await persona(NOMBRES[k%8]),e=.96+r()*.08;p.o.scale.setScalar(e);p.m.update(r()*4);scene.add(p.o);if(k<sitios.length){const s=sitios[k];p.quieto=true;p.x=s[0];p.z=s[1];p.ang=s[2]}else{p.ruta=rutas[k%rutas.length];p.s=r()*p.ruta.L;p.dir=r()<.5?1:-1;p.v=.95+r()*.5;p.lat=(r()<.5?-1:1)*Math.max(0,p.ruta.w/2-.55-r()*.3)}L.push(p)}
 return(dt,c)=>{for(const p of L){if(!p.quieto){p.s+=p.dir*p.v*dt;if(p.s<0||p.s>p.ruta.L){p.dir*=-1;p.s=lim(p.s,0,p.ruta.L)}const q=en(p.ruta,p.s);let la=p.lat;if(p.ruta.w>3.6){const g=Math.sign(p.lat)||1,cabe=[p.ruta.w/2+.75,p.ruta.w/2+.45].find(d=>techoEn(q.x-q.dz*(d+.3)*g,q.z+q.dx*(d+.3)*g)<-500&&Math.abs(altura(q.x-q.dz*d*g,q.z+q.dx*d*g)-altura(q.x,q.z))<1);la=(cabe??p.ruta.w/2-.35)*g}p.la=(p.la??la)+(la-(p.la??la))*Math.min(1,dt*2);p.x=q.x-q.dz*p.la;p.z=q.z+q.dx*p.la;const a=Math.atan2(q.dx*p.dir,q.dz*p.dir);let d=a-(p.ang??a);d=Math.atan2(Math.sin(d),Math.cos(d));p.ang=(p.ang??a)+d*Math.min(1,dt*5)}
   const d=Math.hypot(p.x-c.x,p.z-c.z);p.o.visible=d<140;if(d>140)continue;let y=altura(p.x,p.z);const R=rampaEn(p.x,p.z);if(R)y=Math.max(y,R.y);const E=plataformaEn(p.x,p.z);if(E)y=Math.max(y,E.y);else y=Math.max(y,pisoAlto(p.x,p.z));p.o.position.set(p.x,y,p.z);p.o.rotation.y=p.ang;if(d<70)p.mover(dt,p.quieto?0:p.v)}}
}
export function ruta(p,w){const a=[0];for(let k=1;k<p.length;k++)a.push(a[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));return{p,a,w,L:a.at(-1)}}
export function en(r,s){let k=1;while(k<r.a.length-1&&r.a[k]<s)k++;const l=r.a[k]-r.a[k-1]||1,t=lim((s-r.a[k-1])/l,0,1),A=r.p[k-1],B=r.p[k];return{x:mez(A[0],B[0],t),z:mez(A[1],B[1],t),dx:(B[0]-A[0])/l,dz:(B[1]-A[1])/l}}
const lin=Float32Array.from({length:256},(_,i)=>{i/=255;return i<=.04045?i/12.92:((i+.055)/1.055)**2.4})
export async function crearVehiculos(scene,vias,lugar={}){
 const ind=await leer('modelos/autos/indice.json','json'),mod={}
 const mP=iluminar(new T.MeshStandardMaterial({vertexColors:true}),{clave:'autos',vert:'attribute float aAcabado;varying float vA;varying vec3 vP;',vertFin:`vA=aAcabado;vP=vec3(1.);
#ifdef USE_INSTANCING_COLOR
vP=instanceColor;
#endif
`,frag:'varying float vA;varying vec3 vP;',albedo:'diffuseColor.rgb=vColor.rgb;if(vA<.5){float g=dot(vColor.rgb,vec3(.333));diffuseColor.rgb=g>.12?vP*(.55+.5*g):vColor.rgb;}if(vA>1.5&&vA<2.5)diffuseColor.rgb=vec3(.015,.02,.025);',rugosidad:'roughnessFactor=vA<.5?.28:vA<1.5?.6:vA<2.5?.05:.2;',metal:'metalnessFactor=vA<.5?.25:.1;',emite:'if(vA>2.5)totalEmissiveRadiance+=vColor.rgb*uNoche*2.5;'})
 await Promise.all(Object.entries(ind).map(async([n,I])=>{const b=await leer(`modelos/autos/${n}.bin`),gs=[];for(const [pz,[d,nv,ni]] of Object.entries(I.cerca)){const v=new DataView(b,d,nv*16),p=new Float32Array(nv*3),N=new Float32Array(nv*3),c=new Float32Array(nv*3),a=new Float32Array(nv).fill({chapa:0,luna:2,faro:3}[pz]??1);for(let i=0;i<nv;i++)for(let k=0;k<3;k++){p[i*3+k]=v.getInt16(i*16+k*2,true)/I.escala;N[i*3+k]=v.getInt8(i*16+6+k)/127;c[i*3+k]=lin[v.getUint8(i*16+10+k)]}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('aAcabado',new T.BufferAttribute(a,1));g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(d+nv*16,d+nv*16+ni*2)),1))
   gs.push(g)}
  mod[n]={g:mergeGeometries(gs),I}}))
 const r=azar(77),inst={},P=[0xf2f0ea,0x1c1d20,0x8e1b1b,0x9aa0a4,0x24406b,0xd7d3c8],lista=[]
 const dentro=vias.filter(v=>['residential','unclassified','tertiary','service'].includes(v.k)&&v.p.some(q=>Math.max(Math.abs(q[0]),Math.abs(q[1]))<400)).map(v=>({...ruta(v.p,v.w),k:v.k})).filter(v=>v.L>18)
 const libre=(x,z,m)=>{for(let a=0;a<8;a++)if(techoEn(x+Math.cos(a*.785)*m,z+Math.sin(a*.785)*m)>-500)return false;return true}
 // los que se ven en la foto aérea van primero, en su sitio y con su rumbo (el de la vía, si va casi paralelo)
 const VISTO={carro:['picanto3','logan2'],taxi:['picanto3','logan2'],camioneta:['n300'],bus:['buseta'],moto:['boxer','xr150','nmax']}
 for(const [t,x,z,giro,col] of lugar.vehiculos||[]){if(!VISTO[t]||Math.max(Math.abs(x),Math.abs(z))>500)continue;const moto=t==='moto';if(!libre(x,z,moto?.4:.8)||lista.some(p=>Math.hypot(p.x-x,p.z-z)<(moto||p.moto?.8:3.2)))continue;const g=giro*Math.PI/180;let ang=Math.atan2(Math.sin(g),-Math.cos(g)),m=1e9,tg=null;for(const v of dentro)for(let k=1;k<v.p.length;k++){const A=v.p[k-1],B=v.p[k],X=B[0]-A[0],Z=B[1]-A[1],u=lim(((x-A[0])*X+(z-A[1])*Z)/(X*X+Z*Z||1),0,1),d=Math.hypot(x-A[0]-X*u,z-A[1]-Z*u);if(d<m){m=d;tg=Math.atan2(X,Z)}}
  if(tg!==null&&m<6&&!moto)for(const a of [tg,tg+Math.PI]){const d=Math.atan2(Math.sin(a-ang),Math.cos(a-ang));if(Math.abs(d)<.5)ang=a}
  const L=VISTO[t];lista.push({n:L[r()*L.length|0],moto,x,z,ang,taxi:t==='taxi',col,visto:true})}
 for(const v of dentro)for(let s=6;s<v.L-6;s+=2.2){if(r()<(lugar.revisado?.8:.62))continue;const q=en(v,s),moto=r()<.72||lugar.revisado,l=v.w<5.4?((v.p[0][0]*7|0)&1?1:-1):r()<.5?-1:1,o=v.w/2-(moto?.5:1.0);if(!moto&&(v.w<5.3||r()<.45))continue;const x=q.x-q.dz*o*l,z=q.z+q.dx*o*l;if((lugar.ajustes?.calles||[]).some(q=>q.eje.some((A,k)=>{const B=q.eje[k+1];if(!B)return false;const X=B[0]-A[0],Z=B[1]-A[1],u=lim(((x-A[0])*X+(z-A[1])*Z)/(X*X+Z*Z),0,1);return Math.hypot(x-A[0]-X*u,z-A[1]-Z*u)<6})))continue;if(Math.max(Math.abs(x),Math.abs(z))>500||pisoAlto(x,z)>-500||!libre(x,z,moto?.7:1.5)||lista.some(p=>Math.hypot(p.x-x,p.z-z)<(p.visto&&v.w<5.4?6:moto&&p.moto?.95:4.6)))continue
  lista.push({n:moto?['boxer','xr150','nmax','boxer'][r()*4|0]:['picanto3','logan2','n300','picanto3'][r()*4|0],moto,x,z,ang:moto?Math.atan2(q.dx,q.dz)+Math.PI/2*-l+(r()-.5)*.3:Math.atan2(q.dx,q.dz)+(l<0?Math.PI:0),taxi:!moto&&r()<.3})}
 // las calles angostas también son para carros: van por el centro; las de los ajustes siempre llevan tránsito
 const ejes=vias.filter(v=>v.k==='eje').map(v=>({...ruta(v.p,v.w),eje:true})),mov=[];ejes.forEach((v,k)=>{for(let q=0;q<(v.w>5?3:1);q++)mov.push({n:['logan2','picanto3','n300'][q],v,s:v.L*(.1+.33*q),dir:q&1?-1:1,vel:3.4,movil:true,taxi:q===0})})
for(let k=0;k<12;k++){const v=dentro.filter(q=>q.w>3.9&&q.L>45)[r()*dentro.filter(q=>q.w>3.9&&q.L>45).length|0];mov.push({n:['picanto3','logan2','n300','picanto3','buseta','logan2'][k%6],v,s:r()*v.L,dir:r()<.5?1:-1,vel:4+r()*3,movil:true,taxi:k%6!==4&&r()<.55})}
 const todo=[...lista,...mov];for(const p of todo)(inst[p.n]??=[]).push(p)
 const m=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),c=new T.Color(),I={}
 const pon=(p,o,k)=>{const l=p.moto?.62:1.3,h=altura(p.x,p.z);Z.set(Math.sin(p.ang)*l*2,altura(p.x+Math.sin(p.ang)*l,p.z+Math.cos(p.ang)*l)-altura(p.x-Math.sin(p.ang)*l,p.z-Math.cos(p.ang)*l),Math.cos(p.ang)*l*2).normalize();Z.negate();X.set(-Math.cos(p.ang),0,Math.sin(p.ang));Y.crossVectors(Z,X);if(p.moto){Y.addScaledVector(X,p.caida?Math.tan(p.caida):p.manejado?p.lado||0:.14).normalize();X.crossVectors(Y,Z)}m.makeBasis(X,Y,Z);const yy=(altura(p.x+Math.sin(p.ang)*l,p.z+Math.cos(p.ang)*l)+altura(p.x-Math.sin(p.ang)*l,p.z-Math.cos(p.ang)*l))/2;m.setPosition(p.x,Math.max(h-.08,yy)+.01,p.z);o.setMatrixAt(k,m)}
 // cerca de la cámara, modelo completo; hasta 260 m, una silueta simple; más allá, nada
 for(const p of todo){p.c=new T.Color(p.col?p.col:p.taxi?0xf2b705:p.n==='buseta'?0x2f8f4e:P[r()*6|0])}
 const TOPE=26;for(const n in inst){const o=new T.InstancedMesh(mod[n].g,mP,TOPE);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.setColorAt(0,c.set(1));scene.add(o);I[n]=o}
 const silueta=(w,h,l,h0)=>{const M=new Malla(),k=[.5,.5,.5],q=[.02,.025,.03];M.caja(-w,h0,-l,w,h*.62,l,k,0);M.caja(-w*.85,h*.62,-l*.6,w*.85,h,l*.45,q,1);return M.geo()}
 const sil={moto:new T.InstancedMesh(silueta(.13,1.0,.85,.25),mP,500),auto:new T.InstancedMesh(silueta(.85,1.5,1.95,.28),mP,300)};for(const o of Object.values(sil)){o.frustumCulled=false;o.setColorAt(0,c.set(1));scene.add(o)}
 const repartir=j=>{const n={},s={moto:0,auto:0};for(const k in I)n[k]=0;const L=todo.filter(p=>p.x!==undefined).map(p=>[(p.x-j.x)**2+(p.z-j.z)**2,p]).filter(q=>q[0]<67600).sort((a,b)=>a[0]-b[0]);for(const [d,p] of L){const cer=d<4900&&n[p.n]<TOPE,o=cer?I[p.n]:sil[p.moto?'moto':'auto'],k=cer?n[p.n]++:s[p.moto?'moto':'auto']++;if(k>=o.instanceMatrix.count)continue;pon(p,o,k);o.setColorAt(k,p.c)}
  for(const k in I){I[k].count=n[k];I[k].instanceMatrix.needsUpdate=I[k].instanceColor.needsUpdate=true}for(const k in sil){sil[k].count=Math.min(s[k],sil[k].instanceMatrix.count);sil[k].instanceMatrix.needsUpdate=sil[k].instanceColor.needsUpdate=true}}
 return{lista:todo,saca(p){const i=mov.indexOf(p);if(i>=0)mov.splice(i,1);p.movil=false},regresa(p,q){let m=2.8,s=0;for(let k=0;k<=q.v.L;k+=1){const e=en(q.v,k),d=Math.hypot(e.x-p.x,e.z-p.z);if(d<m){m=d;s=k}}if(m>2.7)return false;Object.assign(p,{v:q.v,s,dir:q.dir,vel:q.vel,movil:true,va:0,entra:1,dx:0,dz:0});const e=en(q.v,s),o=q.v.eje?(q.v.w>5?1.2:0):q.v.w<5.4?.25:q.v.w*.21;p.dx=p.x-(e.x-e.dz*o*p.dir);p.dz=p.z-(e.z+e.dx*o*p.dir);mov.push(p);return true},tomar(p){const i=mov.indexOf(p);if(i>=0)mov.splice(i,1);p.movil=false;p.manejado=true;p.va=p.va||0},caja:p=>{const [a,b]=mod[p.n].I.caja;return[[a[0],0,-b[2]],[b[0],b[1],-a[2]]]}, // el frente de los modelos mira a -z
 n:lista.length,actualizar(dt,j,cam){if(globalThis.J?.prueba){for(const p of mov)p.x=p.z=9e3;return repartir(cam)}for(const p of mov){const q0=en(p.v,p.s);const ax=j.x-q0.x,az=j.z-q0.z,fr=(ax*q0.dx+az*q0.dz)*p.dir,lat=Math.abs(ax*q0.dz-az*q0.dx);const freno=fr>0&&fr<8&&lat<2.2||mov.some(o=>o!==p&&!(o.v===p.v&&p.v.eje&&o.dir!==p.dir)&&Math.hypot(o.x-p.x,o.z-p.z)<7&&((o.x-p.x)*q0.dx+(o.z-p.z)*q0.dz)*p.dir>0);const tapa=!freno&&todo.some(o=>!o.movil&&o.x!==undefined&&(o.vx!==undefined||o.manejado)&&Math.abs(o.x-q0.x)<9&&Math.abs(o.z-q0.z)<9&&(()=>{const X=o.x-q0.x,Z=o.z-q0.z,F=(X*q0.dx+Z*q0.dz)*p.dir;return F>1&&F<7.5&&Math.abs(X*q0.dz-Z*q0.dx+0)<1.9})());p.esp=freno||tapa?(p.esp||0)+dt:0;if(p.esp>6){p.dir*=-1;p.esp=0}
   p.va=(p.va??p.vel)+((freno||tapa?0:p.vel)-(p.va??p.vel))*Math.min(1,dt*2.5);p.s+=p.dir*p.va*dt
   if(p.s<0||p.s>p.v.L){const f=p.s<0?p.v.p[0]:p.v.p.at(-1);const op=dentro.filter(v=>v!==p.v&&!p.v.eje&&v.w>3.7&&(Math.hypot(v.p[0][0]-f[0],v.p[0][1]-f[1])<1.5||Math.hypot(v.p.at(-1)[0]-f[0],v.p.at(-1)[1]-f[1])<1.5));if(op.length){p.v=op[Math.random()*op.length|0];if(Math.hypot(p.v.p[0][0]-f[0],p.v.p[0][1]-f[1])<1.5){p.dir=1;p.s=0}else{p.dir=-1;p.s=p.v.L}}else{p.dir*=-1;p.s=lim(p.s,0,p.v.L)}}
   const q=en(p.v,p.s),o=p.v.eje?(p.v.w>5?1.2:0):p.v.w<5.4?.25:p.v.w*.21;if(p.entra>0)p.entra=Math.max(0,p.entra-dt*.6);p.x=q.x-q.dz*o*p.dir+(p.dx||0)*(p.entra||0);p.z=q.z+q.dx*o*p.dir+(p.dz||0)*(p.entra||0);const a=Math.atan2(q.dx*p.dir,q.dz*p.dir);let d=a-(p.ang??a);d=Math.atan2(Math.sin(d),Math.cos(d));p.ang=(p.ang??a)+d*Math.min(1,dt*4)}repartir(cam)}}
}
