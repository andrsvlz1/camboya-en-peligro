// Callejones del barrio: losas de concreto y escalinatas con peldaños de verdad, sobre los caminos oficiales.
import {rgb,azar,lim,Malla} from './util.js'
import {altura} from './terreno.js'
import {techoEn} from './casas.js'
import {rampaEn} from './escaleras.js'
import {plataformaEn} from './cable.js'
import {marcar,pisoAlto} from './pisos.js'
import {baranda,COLOR} from './barandas.js'
import {Celdas,matConcreto} from './aceras.js'
const CON=[0x9c968b,0x8d877d,0xa7a196,0x837e75].map(rgb),VIVO=[0xd8a21c,0xb8412f,0x2d6f9e,0x3f8f5f,0xd9d3c4,0xc9578a].map(rgb)
export function crearEscalinatas(scene,lugar){
 // calles que en la realidad no tienen barandas
 const SB=(lugar.ajustes?.calles||[]).filter(q=>q.barandas===false),sinB=(x,z)=>SB.some(q=>{for(let k=1;k<q.eje.length;k++){const a=q.eje[k-1],b=q.eje[k],X=b[0]-a[0],Z=b[1]-a[1],t=lim(((x-a[0])*X+(z-a[1])*Z)/(X*X+Z*Z),0,1);if(Math.hypot(x-a[0]-X*t,z-a[1]-Z*t)<(q.ancho_zona||9))return true}return false})
 const C=new Celdas(48),R=new Celdas(48),mat=matConcreto(),E=lugar.escaleras||[],turismo=(x,z)=>E.length&&E.some(e=>Math.hypot(e[0]-x,e[2]-z)<55);let nP=0;const pend=[]
 ;(lugar.caminos||[]).forEach((p,id)=>{
  const r=azar(id*13+7),col=CON[r()*4|0];let ac=[0];for(let k=1;k<p.length;k++)ac.push(ac[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));const L=ac.at(-1);if(L<1.6)return
  const n=Math.max(3,Math.round(L/.3)),S=[];let k=1;for(let i=0;i<=n;i++){const s=L*i/n;while(k<p.length-1&&ac[k]<s)k++;const t=lim((s-ac[k-1])/((ac[k]-ac[k-1])||1),0,1);const w0=p[k-1][2]??1.8,w1=p[k][2]??1.8;S.push([p[k-1][0]+(p[k][0]-p[k-1][0])*t,p[k-1][1]+(p[k][1]-p[k-1][1])*t,(w0+(w1-w0)*t)/2])}
  if(Math.max(Math.abs(S[0][0]),Math.abs(S[0][1]))>505)return
  // sección: normal suavizada, medio ancho a cada lado hasta la fachada
  const h=S.map(q=>altura(q[0],q[1]));for(let v=0;v<3;v++)for(let i=1;i<n;i++)h[i]=(h[i-1]+2*h[i]+h[i+1])/4
  const sec=S.map((q,i)=>{const a=S[Math.max(0,i-2)],b=S[Math.min(n,i+2)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/d,nz=(b[0]-a[0])/d,la=g=>{let w=.35;for(let e=.55;e<=Math.max(.75,q[2])+.01;e+=.2)if(techoEn(q[0]+nx*g*e,q[1]+nz*g*e)<-500)w=e;else break;return w};return{x:q[0],z:q[1],nx,nz,i:la(1),d:la(-1),y:h[i],libre:techoEn(q[0],q[1])<-500&&!rampaEn(q[0],q[1])&&!plataformaEn(q[0],q[1])}})
  for(const g of ['i','d'])for(let i=1;i<n;i++)sec[i][g]=Math.min(sec[i][g],sec[i-1][g]+.12,sec[i+1][g]+.12)
  const paso=L/n,pen=sec.map((q,i)=>{const a=Math.max(0,i-3),b=Math.min(n,i+3);return(sec[b].y-sec[a].y)/((b-a)*paso)}),pe=(q,g,y,m=0)=>[q.x+q.nx*(g>0?q.i-m:-(q.d-m)),y,q.z+q.nz*(g>0?q.i-m:-(q.d-m))]
  const cara=(M,P,N,c,a=0)=>{const [A,B,,D]=P,u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[D[0]-A[0],D[1]-A[1],D[2]-A[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];M.cara(m[0]*N[0]+m[1]*N[1]+m[2]*N[2]>0?P:[P[3],P[2],P[1],P[0]],N,c,a)}
  const top=new Array(n+1).fill(null),vivo=r()<.45&&turismo(S[0][0],S[0][1]),zanca=r()<.42,rampaM=r()<.22
  let i=0;while(i<n){ // tramos: losa si es suave, peldaños si es empinado
   if(!sec[i].libre||!sec[i+1].libre){i++;continue}
   const TOPE=[.17,.10,.30,.26][lugar.modos?.[id]||0],esc=Math.abs(pen[i])>TOPE;let j=i;while(j<n&&sec[j].libre&&sec[j+1].libre&&(Math.abs(pen[j])>TOPE)===esc)j++
   if(j===i){i++;continue}
   if(!esc||j-i<3){for(let a=i;a<j;a++){const A=sec[a],B=sec[a+1],M=C.de(A.x,A.z),e=.10,q=[pe(A,-1,A.y+e),pe(B,-1,B.y+e),pe(B,1,B.y+e),pe(A,1,A.y+e)];cara(M,q,[0,1,0],col,0);marcar(q);for(const g of [1,-1])cara(M,[pe(A,g,A.y-.35),pe(B,g,B.y-.35),pe(B,g,B.y+e),pe(A,g,A.y+e)],[A.nx*g,0,A.nz*g],col);top[a]=A.y+e;top[a+1]=B.y+e}}
   else{const sube=sec[j].y>sec[i].y,ord=[];for(let a=i;a<=j;a++)ord.push(a);if(!sube)ord.reverse();const H=Math.abs(sec[j].y-sec[i].y),np=Math.max(2,Math.round(H/.168)),en=s=>{const f=lim(s,0,1)*(ord.length-1),a=Math.min(ord.length-2,f|0),t=f-a,A=sec[ord[a]],B=sec[ord[a+1]],m=(u,v)=>u+(v-u)*t;return{x:m(A.x,B.x),z:m(A.z,B.z),nx:m(A.nx,B.nx),nz:m(A.nz,B.nz),i:m(A.i,B.i),d:m(A.d,B.d),y:m(A.y,B.y)}}
    // los cortes siguen el perfil real para que cada peldaño suba lo mismo
    const y0=sec[ord[0]].y,acy=ord.map(a=>Math.max(0,sec[a].y-y0));for(let a=1;a<acy.length;a++)acy[a]=Math.max(acy[a],acy[a-1]+1e-4);const T_=acy.at(-1),corte=q=>{const Y=T_*q/np;let a=1;while(a<acy.length-1&&acy[a]<Y)a++;return(a-1+lim((Y-acy[a-1])/(acy[a]-acy[a-1]),0,1))/(acy.length-1)}
    let A=en(0),yA=y0+.06;for(let q=0;q<np;q++){const B=en(corte(q+1)),Y=y0+T_*(q+1)/np+.09,M=C.de(A.x,A.z),dx=B.x-A.x,dz=B.z-A.z,l=Math.hypot(dx,dz)||1,c=col.map(v=>v*(.9+r()*.16));nP++
     cara(M,[pe(A,-1,yA-.02),pe(A,1,yA-.02),pe(A,1,Y),pe(A,-1,Y)],[-dx/l,0,-dz/l],vivo?VIVO[(q+id)%6]:c.map(v=>v*.86),vivo?0:0);const tq=[pe(A,-1,Y),pe(B,-1,Y),pe(B,1,Y),pe(A,1,Y)];cara(M,tq,[0,1,0],c);marcar(tq)
     for(const g of [1,-1])cara(M,[pe(A,g,A.y-.45),pe(B,g,B.y-.45),pe(B,g,Y),pe(A,g,Y)],[A.nx*g,0,A.nz*g],c)
     if(zanca)for(const g of [1,-1]){if((g>0?A.i:A.d)<.8)continue;const y1=yA+.20,y2=Y+.20,o1=pe(A,g,y1),o2=pe(B,g,y2),i1=pe(A,g,y1,.13),i2=pe(B,g,y2,.13);cara(M,[o1,o2,i2,i1],[0,1,0],c.map(v=>v*1.06));cara(M,[pe(A,g,yA-.1,.13),pe(B,g,Y-.1,.13),i2,i1],[-A.nx*g,0,-A.nz*g],c);cara(M,[pe(A,g,A.y-.4),pe(B,g,B.y-.4),o2,o1],[A.nx*g,0,A.nz*g],c)}
     if(rampaM&&!zanca){const g=-1,a1=pe(A,g,yA+.17),a2=pe(A,g,yA+.17,.42),b1=pe(B,g,Y+.17),b2=pe(B,g,Y+.17,.42);cara(M,[a1,b1,b2,a2],[0,1,0],c.map(v=>v*1.05));cara(M,[pe(A,g,yA-.05,.42),pe(B,g,Y-.05,.42),b2,a2],[A.nx,0,A.nz],c)}
     A=B;yA=Y}
    for(let a=i;a<=j;a++)top[a]=Math.max(top[a]??-1e3,sec[a].y+.12)}
   i=j}
  // barandas: donde hay escalones o caída y no hay fachada pegada
  const e0=r(),est=e0<.36?'cuadrado':e0<.66?'barrotes':'tubo',c0=r(),cb=est==='tubo'?(c0<.38?COLOR.galvanizado:c0<.7?COLOR.negro:c0<.88?COLOR.amarillo:COLOR.azul):vivo&&c0<.35?COLOR.rosado:COLOR.negro
  pend.push({sec,top,pen,n,paso,est,cb,lado:r()<.5?1:-1})
 })
 // barandas al final, cuando ya se sabe dónde está cada losa: tramos seguidos, a distancia pareja, del lado de la caída
 for(const {sec,top,pen,n,paso,est,cb,lado} of pend)for(const g of [1,-1]){
  const val=[],anc=sec.map(q=>g>0?q.i:q.d)
  for(let a=0;a<=n;a++){const q=sec[a],w=anc[a],en=d=>[q.x+q.nx*g*d,q.z+q.nz*g*d],y=top[a];let v=-1
   if(y!==null&&w>.6&&!sinB(q.x,q.z)&&techoEn(...en(w+.12))<-500&&techoEn(...en(w+.42))<-500){const o=pisoAlto(...en(w+.30)),lejos=en(w+1.0),s1=techoEn(...lejos)>-500?y:altura(...lejos),cae=y-Math.max(altura(...en(w+.5)),s1);v=o>-500&&Math.abs(o-y)<.75?-1:cae>.8?2:Math.abs(pen[a])>.19&&g===lado?1:0}
   val.push(v)}
  // se cierran huecos cortos que no estén tapados y se descartan tramos cortos
  const H=Math.round(1.6/paso),M=Math.round(2.6/paso);for(let a=0;a<=n;a++)if(val[a]===0){let b=a;while(b<=n&&val[b]===0)b++;if(b<=n&&a>0&&val[a-1]>0&&val[b]>0&&b-a<=H)for(let k=a;k<b;k++)val[k]=1;a=b-1<a?a:b-1}
  let a=0;while(a<=n){if(val[a]<=0){a++;continue}let b=a;while(b<n&&val[b+1]>0)b++
   if(b-a>=M){const W=Math.round(1.1/paso),mi=[],P=[];for(let k=a;k<=b;k++){let m=9;for(let q=Math.max(a,k-W);q<=Math.min(b,k+W);q++)m=Math.min(m,anc[q]);mi.push(m)}
    for(let k=a;k<=b;k+=3){if(b-k<2&&k!==b)k=b;let w=0,c=0,y=0;for(let q=-3;q<=3;q++){const z=Math.min(b,Math.max(a,k+q));w+=mi[z-a];y+=top[z]??top[k];c++}const q=sec[k];P.push([q.x+q.nx*g*(w/c-.08),Math.max(y/c,(top[k]??y/c)-.05),q.z+q.nz*g*(w/c-.08)])}
    if(P.length>2)baranda(R.de(P[0][0],P[0][2]),P,est,cb)}
   a=b+1}}
 const L=[...C.soltar(scene,mat),...R.soltar(scene,mat)];return{peldanos:nP,agrega(l){L.push(...l)},actualizar(c){for(const q of L)q.o.visible=Math.hypot(c.x-q.x,c.z-q.z)<q.r+230}}
}
