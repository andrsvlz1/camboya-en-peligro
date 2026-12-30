// Metrocable, Línea J: estaciones, pilonas y cabinas sobre su trazado real. Se puede subir en una estación y viajar.
// La posición de la línea es real; el diseño de las estaciones es una interpretación.
import * as T from 'three'
import {Malla,rgb,lim,mez} from './util.js'
import {iluminar} from './luz.js'
import {altura} from './terreno.js'
import {techoEn} from './casas.js'
import {rampas} from './escaleras.js'
const W=rgb(0xe8e8e6),GRIS=rgb(0x55595c),CEM=rgb(0xa9a49a),VERDE=rgb(0x2b8a4b),RAD=3.6,PISO=-4.28
export const plataformas=[]
export function plataformaEn(x,z){for(const p of plataformas){const dx=x-p.x,dz=z-p.z,s=Math.sin(p.ang),c=Math.cos(p.ang),l=dx*s+dz*c,w=dx*c-dz*s;if(l>p.l0&&l<p.l1&&w>p.w0&&w<p.w1)return p}return null}
const mat=(o,cl)=>iluminar(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...o}),{clave:cl,vert:'attribute float aAcabado;varying float vA;',vertFin:'vA=aAcabado;',frag:'varying float vA;',rugosidad:'roughnessFactor=vA>1.5?.07:(vA>.5?.36:.86);',metal:'metalnessFactor=vA>.5&&vA<1.5?.25:0.;',emite:'if(vA>2.5)totalEmissiveRadiance+=vec3(1.,.86,.66)*(.35+uNoche*7.);'})
// Antes de crear escaleras: ubica las plataformas y añade su acceso a la red de rampas.
export function prepararEstaciones(lugar){
 const E=lugar.estaciones||[];E.sort((a,b)=>b[2]-a[2])
 E.forEach(([n,x,z,w0=-8.5,w1=8.5,l0=-15,l1=15],k)=>{const A=E[Math.max(0,k-1)],B=E[Math.min(E.length-1,k+1)],ang=Math.atan2(B[1]-A[1],B[2]-A[2]),s=Math.sin(ang),c=Math.cos(ang),en=(w,l)=>[x+c*w+s*l,z-s*w+c*l]
  let g=-1e9,b=1e9;for(let l=l0;l<=l1;l+=2)for(let w=w0;w<=w1;w+=2){const h=altura(...en(w,l));g=Math.max(g,h);b=Math.min(b,h)}
  const p={n,x,z,ang,w0,w1,l0,l1,y:lugar.ajustes?.estaciones?.[n]??g+.45,b,en};plataformas.push(p);if(Math.max(Math.abs(x),Math.abs(z))>470)return
  let m=null;const O=[];for(const w of [w0+2,w1-2,-6.6,6.6])if(Math.abs(w)>6.4&&w>=w0+1.9&&w<=w1-1.9)O.push([w,l1,0,1],[w,l0,0,-1]);for(const l of [0,.6*l1,.6*l0])O.push([w1,l,1,0],[w0,l,-1,0]);for(const [w0,l0,dw,dl] of O)for(let d=1.2;d<30;d+=.4){const q=en(w0+dw*d,l0+dl*d),y=p.y-.56*d;if(techoEn(q[0],q[1])>-500)break;if(altura(q[0],q[1])>=y-.05){if(!m||d<m.d)m={d,a:[q[0],altura(q[0],q[1])+.03,q[1]],b:(o=>[o[0],p.y,o[1]])(en(w0-dw*.4,l0-dl*.4)),w0,l0,dw,dl};break}}
  if(m){const L=Math.hypot(m.b[0]-m.a[0],m.b[2]-m.a[2]);p.acceso=m;rampas.push({a:m.a,b:m.b,L,dy:m.b[1]-m.a[1],pen:(m.b[1]-m.a[1])/L,mec:false})}
 })
 return plataformas
}
function rotulo(txt){const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.fillStyle='#f4f5f2';g.fillRect(0,0,1024,128);g.fillStyle='#2b8a4b';g.fillRect(0,108,1024,20);g.fillStyle='#17231c';g.font='700 66px "Avenir Next","Segoe UI",sans-serif';g.textBaseline='middle';g.fillText(txt,36,56);g.font='600 40px "Avenir Next","Segoe UI",sans-serif';g.textAlign='right';g.fillText('Línea J',988,58);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return iluminar(new T.MeshStandardMaterial({map:t,roughness:.6,side:T.FrontSide}),{clave:'mural',pre:'float mu=.7;',albedo:'diffuseColor.rgb*=.72+.4*mu;',emite:'totalEmissiveRadiance+=diffuseColor.rgb*uNoche*.5;'})}
function estacion(M,V,p,scene){
 M.marco(p.x,p.y,p.z,p.ang);V.m=M.m;const f=p.b-p.y-2
 const {w0,w1,l0,l1}=p,cx=(w0+w1)/2,cl=(l0+l1)/2;M.caja(w0,-.5,l0,w1,0,l1,CEM);for(const X of [w0+.9,cx,w1-.9])for(const Z of [l0+2,l0+(l1-l0)*.36,l0+(l1-l0)*.64,l1-2])M.caja(X-.35,f,Z-.35,X+.35,-.5,Z+.35,CEM)
 // niveles inferiores del edificio: bandas de concreto y vidrio hasta el suelo
 {const VI=[.05,.07,.085],i=.55,pared=(a,b,n)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),nt=Math.max(1,Math.round(L/2.4)),P=(t,y)=>[a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t];for(let y=-.5;y>f+1.2;y-=3.3){const y1=Math.max(f+.4,y-3.3),ult=y-3.3<=f+1.2;M.cara([P(0,y1),P(1,y1),P(1,y),P(0,y)],n,ult?CEM:[.33,.33,.32]);if(ult)continue;for(let k=0;k<nt;k++){const t0=(k+.05)/nt,t1=(k+.95)/nt,o=q=>[q[0]+n[0]*.04,q[1],q[2]+n[2]*.04];M.cara([o(P(t0,y1+.95)),o(P(t1,y1+.95)),o(P(t1,y-.45)),o(P(t0,y-.45))],n,VI,2)}}};pared([w1-i,l0+i],[w1-i,l1-i],[1,0,0]);pared([w0+i,l1-i],[w0+i,l0+i],[-1,0,0]);pared([w0+i,l0+i],[w1-i,l0+i],[0,0,-1]);pared([w1-i,l1-i],[w0+i,l1-i],[0,0,1])}
 // franjas de borde junto a las cabinas
 for(const X of [-4.95,-2.25,2.25,4.95])M.caja(X-.09,0,l0+.4,X+.09,.012,l1-.4,rgb(0xe3b41e),0,'s')
 for(const X of [-3.6,3.6])M.caja(X-1.25,-.49,l0-.02,X+1.25,.006,l1+.02,rgb(0x4b4e50),0,'s')
 // barandas; se abren donde llega la escalera
 const ac=p.acceso,hueco=(w,l)=>ac&&Math.hypot(w-ac.w0,l-ac.l0)<2.1,bar=(w0,l0,w1,l1)=>{const L=Math.hypot(w1-w0,l1-l0),n=Math.round(L/1.5);for(let k=0;k<n;k++){const a=[w0+(w1-w0)*k/n,l0+(l1-l0)*k/n],b=[w0+(w1-w0)*(k+1)/n,l0+(l1-l0)*(k+1)/n];if(hueco((a[0]+b[0])/2,(a[1]+b[1])/2))continue;M.tubo([a[0],0,a[1]],[a[0],1.1,a[1]],.03,GRIS,1,6);M.tubo([a[0],1.1,a[1]],[b[0],1.1,b[1]],.035,W,1,6);V.cara([[a[0],.08,a[1]],[b[0],.08,b[1]],[b[0],1.04,b[1]],[a[0],1.04,a[1]]],[1,0,0],[.6,.75,.7],2)}}
 const a0=w0+.1,a1=w1-.1;bar(a0,l0+.1,a0,l1-.1);bar(a1,l0+.1,a1,l1-.1);for(const Z of [l0+.1,l1-.1]){bar(a0,Z,-4.95,Z);bar(-2.25,Z,2.25,Z);bar(4.95,Z,a1,Z)}
 // cubierta curva blanca sobre arcos
 const n=14,y=t=>5.7+2.1*Math.sin(t*Math.PI),x=t=>w0-1.1+(w1-w0+2.2)*t,b0=l0-2,b1=l1+2;for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n,N=[-(y(b)-y(a)),x(b)-x(a),0],l=Math.hypot(...N);for(const s of [1,-1]){const h=s>0?.09:0;const P=[[x(a),y(a)+h,b1],[x(b),y(b)+h,b1],[x(b),y(b)+h,b0],[x(a),y(a)+h,b0]];M.cara(s>0?P:P.reverse(),N.map(v=>v/l*s),s>0?W:rgb(0xd9d5ca),s>0?1:0)}}
 for(const Z of [b0+.1,(b0+cl)/2,cl,(b1+cl)/2,b1-.1])for(let k=0;k<n;k++){const a=k/n,b=(k+1)/n;M.tubo([x(a),y(a)-.12,Z],[x(b),y(b)-.12,Z],.11,GRIS,1,6)}
 for(const [X,g] of [[w0+.5,-1],[w1-.5,1]])for(const Z of [l0+2,cl,l1-2])M.tubo([X,0,Z],[X+g*1.05,5.75,Z],.16,W,1,10)
 for(const X of [w0+2.2,0,w1-2.2])for(const Z of [l0+4,cl-3.7,cl+3.7,l1-4])M.caja(X-.1,6.0,Z-.9,X+.1,6.07,Z+.9,[1,.95,.85],3)
 // guías y ruedas del cable
 for(const X of [-3.6,3.6]){M.caja(X-.35,4.5,l0-.5,X+.35,4.85,l1+.5,GRIS,1);for(let Z=l0+1;Z<=l1-1;Z+=1.4)M.cilindro(X,4.28,Z,.22,.22,.12,rgb(0x222426),1,10);for(const Z of [l0+3,cl,l1-3])M.caja(X-.08,4.85,Z-.08,X+.08,7.4,Z+.08,GRIS,1)}
 // bancas y taquilla
 for(const X of [w0+1,w1-1])for(const Z of [cl-6,cl+4])if(!hueco(X,Z)){M.caja(X-.25,.42,Z-1.1,X+.25,.48,Z+1.1,rgb(0x9a6a3c));for(const q of [-.9,.9])M.caja(X-.2,0,Z+q-.05,X+.2,.42,Z+q+.05,GRIS,1)}
 const m=rotulo('Estación '+p.n);for(const g of [-1,1]){const o=new T.Mesh(new T.PlaneGeometry(9.6,1.2),m),lz=g>0?b1+.15:b0-.15,q=p.en(0,lz);o.position.set(q[0],p.y+5.05,q[1]);o.rotation.y=p.ang+(g<0?Math.PI:0);scene.add(o);M.caja(-4.9,4.4,lz-g*.25-.1,4.9,5.7,lz-g*.25+.1,W,1)}
}
function cuerpo(M,V,dentro){ // cabina: origen en el cable
 const b=PISO,p=rgb(0xf1f1ee);M.caja(-1.02,b-.04,-1.22,1.02,b+.04,1.22,GRIS,1)
 for(const [x0,z0,x1,z1] of [[-1.05,-1.25,1.05,-1.2],[-1.05,1.2,1.05,1.25],[-1.05,-1.25,-1,1.25],[1,-1.25,1.05,1.25]]){M.caja(x0,b,z0,x1,b+.78,z1,p,1);M.caja(x0*1.004,b+.5,z0*1.004,x1*1.004,b+.64,z1*1.004,VERDE,1)}
 for(const X of [-1.02,1.02])for(const Z of [-1.22,1.22])M.caja(X-.05,b+.78,Z-.05,X+.05,b+2.05,Z+.05,p,1);for(const Z of [-1.22,1.22])M.caja(-.025,b+.78,Z-.03,.025,b+2.05,Z+.03,GRIS,1)
 M.caja(-1.07,b+2.05,-1.27,1.07,b+2.27,1.27,p,1);M.caja(-.07,b+2.27,-.07,.07,.12,.07,GRIS,1);M.caja(-.75,b+2.32,-.06,.75,b+2.4,.06,GRIS,1);M.caja(-.12,-.05,-.4,.12,.14,.4,GRIS,1)
 const Q=dentro?V:M,c=dentro?[.6,.7,.7]:[.04,.055,.065];for(const [P,N] of [[[[-1,b+.78,1.22],[1,b+.78,1.22],[1,b+2.05,1.22],[-1,b+2.05,1.22]],[0,0,1]],[[[1,b+.78,-1.22],[-1,b+.78,-1.22],[-1,b+2.05,-1.22],[1,b+2.05,-1.22]],[0,0,-1]],[[[1.02,b+.78,1.2],[1.02,b+.78,-1.2],[1.02,b+2.05,-1.2],[1.02,b+2.05,1.2]],[1,0,0]],[[[-1.02,b+.78,-1.2],[-1.02,b+.78,1.2],[-1.02,b+2.05,1.2],[-1.02,b+2.05,-1.2]],[-1,0,0]]])Q.cara(P,N,c,2)
 if(dentro)for(const Z of [-.98,.98]){M.caja(-.95,b+.38,Z-.2,.95,b+.45,Z+.2,rgb(0x3b6f57));M.caja(-.95,b+.04,Z-.02,.95,b+.38,Z+.02,GRIS,1)}
}
export function crearCable(scene,lugar){
 if(plataformas.length<2)return null
 const M=new Malla(),V=new Malla();for(const p of plataformas)estacion(M,V,p,scene)
 const nodos=plataformas.flatMap(p=>[p.l0-.5,p.l1+.5].map(l=>{const q=p.en(0,l);return{x:q[0],z:q[1],y:p.y-PISO+.05,e:p}})) // tramo plano a lo largo del andén
 for(const [x,z] of lugar.pilonas){if(z>plataformas[0].z-14||z<plataformas.at(-1).z+14)continue;const d=Math.min(...plataformas.map(p=>Math.hypot(p.x-x,p.z-z)));if(d<23)continue;nodos.push({x,z,g:altura(x,z),h:mez(8.5,20,lim((d-25)/120,0,1))})}
 nodos.sort((a,b)=>b.z-a.z);const Y=q=>q.e?q.y:q.g+q.h,obst=(x,z)=>{const t=techoEn(x,z);return Math.max(altura(x,z)+(Math.max(Math.abs(x),Math.abs(z))>540?8:2.5),t)}
 const curva=()=>{const P=[];for(let k=0;k<nodos.length-1;k++){const a=nodos[k],b=nodos[k+1],d=Math.hypot(a.x-b.x,a.z-b.z),n=Math.max(3,Math.round(d/6));for(let i=0;i<n;i++){const t=i/n;P.push({k,x:mez(a.x,b.x,t),y:mez(Y(a),Y(b),t)-(a.e&&a.e===b.e?0:d*.018*4*t*(1-t)),z:mez(a.z,b.z,t)})}}const u=nodos.at(-1);P.push({k:nodos.length-2,x:u.x,y:Y(u),z:u.z});return P}
 for(let v=0;v<12;v++){let f=0;for(const p of curva()){const cer=plataformas.some(e=>Math.hypot(e.x-p.x,e.z-p.z)<27);if(cer)continue;const de=obst(p.x,p.z)+4-(p.y+PISO);if(de>.1)for(const q of [nodos[p.k],nodos[p.k+1]])if(!q.e&&q.h<48){q.sube=Math.max(q.sube||0,Math.min(3,de));f=1}}for(const q of nodos)if(q.sube){q.h+=q.sube;q.sube=0}if(!f)break}
 const P=curva(),n=P.length,tan=k=>{const a=P[Math.max(0,k-1)],b=P[Math.min(n-1,k+1)],l=Math.hypot(b.x-a.x,b.z-a.z);return[(b.x-a.x)/l,(b.z-a.z)/l]}
 for(const q of nodos){if(q.e)continue;const k=P.findIndex(p=>Math.hypot(p.x-q.x,p.z-q.z)<.5),t=tan(Math.max(0,k));M.marco(q.x,q.g,q.z,Math.atan2(t[0],t[1]));const h=q.h,FU=rgb(0xd3d6d5),AC=rgb(0x7f868a);M.cilindro(0,-3,0,.58+h*.022,.40,h+2.3,FU,0,18);for(let y=2.6;y<h-1;y+=5.2)M.cilindro(0,y,0,.60+h*.022*(1-y/h),.60+h*.022*(1-y/h),.10,AC,1,18,false)
  for(const Z of [-.55,.55]){M.tubo([-4.5,h-.42,Z],[4.5,h-.42,Z],.09,AC,1,6);M.tubo([-4.5,h-1.05,Z],[4.5,h-1.05,Z],.07,AC,1,6);for(let X=-4.5;X<4.4;X+=.9)M.tubo([X,h-(Math.round((X+4.5)/.9)%2?.42:1.05),Z],[X+.9,h-(Math.round((X+4.5)/.9)%2?1.05:.42),Z],.035,AC,1,5)}for(let X=-4.5;X<=4.5;X+=1.5)M.tubo([X,h-.42,-.55],[X,h-.42,.55],.04,AC,1,5)
  for(const X of [-RAD,RAD]){M.caja(X-.10,h-.34,-3.1,X+.10,h-.15,3.1,AC,1);for(let Z=-2.9;Z<=2.9;Z+=.58)M.cilindro(X,h-.14,Z,.19,.19,.08,rgb(0x222426),1,10);const g=Math.sign(X);M.caja(X+g*.45,h-.62,-3.0,X+g*1.0,h-.57,3.0,AC,1);for(let Z=-3;Z<=3;Z+=1.5)M.tubo([X+g*1.0,h-.6,Z],[X+g*1.0,h+.45,Z],.02,rgb(0xd9a20f),1,5);M.tubo([X+g*1.0,h+.45,-3],[X+g*1.0,h+.45,3],.02,rgb(0xd9a20f),1,5)}
  for(let r=2;r<h-1;r+=.4)M.caja(-.2,r,.60+h*.014,.2,r+.03,.76+h*.014,GRIS,1)}
 const o=new T.Mesh(M.geo(),mat({},'postes'));o.castShadow=o.receiveShadow=true;scene.add(o);const vi=new T.Mesh(V.geo(),mat({transparent:true,opacity:.25,depthWrite:false},'vidriocable'));vi.renderOrder=4;scene.add(vi)
 // lazo cerrado: ida por un lado, vuelta por el otro
 const Q=[];for(let k=0;k<n;k++){const t=tan(k);Q.push([P[k].x-t[1]*RAD,P[k].y,P[k].z+t[0]*RAD])}
 const giro=(k,s)=>{const t=tan(k),c=P[k];for(let i=1;i<8;i++){const a=i/8*Math.PI,l=Math.sin(a)*RAD*s,w=Math.cos(a)*RAD*s;Q.push([c.x-t[1]*w+t[0]*l,c.y,c.z+t[0]*w+t[1]*l])}}
 giro(n-1,1);for(let k=n-1;k>=0;k--){const t=tan(k);Q.push([P[k].x+t[1]*RAD,P[k].y,P[k].z-t[0]*RAD])}giro(0,-1);Q.push(Q[0])
 const seg=[];for(let k=0;k<Q.length-1;k++)seg.push(...Q[k],...Q[k+1]);const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(seg,3));const li=new T.LineSegments(lg,new T.LineBasicMaterial({color:0x2a2c2e}));li.frustumCulled=false;scene.add(li)
 // tabla fina de tiempos: 5 m/s en la línea y paso de persona dentro de la estación
 const F=[];let t=0;for(let k=0;k<Q.length-1;k++){const a=Q[k],b=Q[k+1],d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),m=Math.max(1,Math.ceil(d/1.5));for(let i=0;i<m;i++){const p=a.map((v,j)=>mez(v,b[j],i/m));let e=1e9;for(const s of plataformas)e=Math.min(e,Math.hypot(s.x-p[0],s.z-p[2]));F.push([t,...p]);t+=d/m/(e<16?.9:mez(.9,5,lim((e-16)/26,0,1)))}}const TT=t;F.push([TT,...Q[0]])
 const en=u=>{u=(u%TT+TT)%TT;let a=0,b=F.length-1;while(b-a>1){const m=a+b>>1;F[m][0]<=u?a=m:b=m}const A=F[a],B=F[b],f=(u-A[0])/(B[0]-A[0]||1);return{x:mez(A[1],B[1],f),y:mez(A[2],B[2],f),z:mez(A[3],B[3],f),dx:B[1]-A[1],dy:B[2]-A[2],dz:B[3]-A[3]}}
 const nc=Math.round(TT/13),C=new Malla();cuerpo(C,null,false);const I=new T.InstancedMesh(C.geo(),mat({},'postes'),nc);I.frustumCulled=false;I.castShadow=true;I.receiveShadow=true;scene.add(I)
 const D=new Malla(),DV=new Malla();cuerpo(D,DV,true);const mia=new T.Group();mia.add(new T.Mesh(D.geo(),mat({},'postes')),new T.Mesh(DV.geo(),mat({transparent:true,opacity:.10,depthWrite:false},'vidriocable')));mia.visible=false;scene.add(mia)
 const mx=new T.Matrix4(),q=new T.Quaternion(),eu=new T.Euler(),es=new T.Vector3(),ps=new T.Vector3(),cab=[];let ang=Array(nc).fill(null)
 return{n:nc,cab,mia,vuelta:TT,estado:null,plataformas,
  actualizar(tm){for(let k=0;k<nc;k++){const c=en(tm+k*TT/nc),a=Math.atan2(c.dx,c.dz);let d=a-(ang[k]??a);d=Math.atan2(Math.sin(d),Math.cos(d));ang[k]=(ang[k]??a)+d*.06;c.ang=ang[k];c.bal=Math.sin(tm*.9+k*2.1)*.012;cab[k]=c;const yo=this.estado===k;ps.set(c.x,c.y,c.z);q.setFromEuler(eu.set(0,c.ang,c.bal,'YXZ'));mx.compose(ps,q,es.setScalar(yo?0:1));I.setMatrixAt(k,mx);if(yo){mia.position.copy(ps);mia.quaternion.copy(q)}}mia.visible=this.estado!==null;I.instanceMatrix.needsUpdate=true},
  cerca(x,y,z,r=3.6){let m=-1,md=r;for(let k=0;k<nc;k++){const c=cab[k];if(!c)continue;const d=Math.hypot(c.x-x,c.z-z);if(d<md&&Math.abs(c.y+PISO-y)<1.4&&plataformaEn(c.x,c.z)){md=d;m=k}}return m},
  ojo(k,v){const c=cab[k];return v.set(c.x-Math.sin(c.ang)*.45+Math.cos(c.ang)*.3,c.y+PISO+1.62,c.z-Math.cos(c.ang)*.45-Math.sin(c.ang)*.3)},
  destino(k){const c=cab[k];let m=null,md=1e9;for(const p of plataformas){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz);if(dx*c.dx+dz*c.dz>0&&d<md&&d>13){md=d;m=p}}return m?m.n:'la siguiente estación'}}
}
