// Puentes peatonales: tablero de concreto con antepecho y baranda, de la estación a la plazoleta del otro lado de la vía.
import {rgb,Malla} from './util.js'
import {altura} from './terreno.js'
import {rampas} from './escaleras.js'
import {Celdas,matConcreto} from './aceras.js'
import {marcar} from './pisos.js'
const CON=rgb(0xa8a298),CLA=rgb(0xc4beb2),MET=rgb(0x8d9396)
export function crearPuentes(scene,lugar,plats){
 const C=new Celdas(48)
 for(const q of lugar.ajustes?.puentes||[]){
  const M=C.de(q.a[0],q.a[1]),W=q.ancho/2,p=plats.reduce((m,e)=>Math.hypot(e.x-q.a[0],e.z-q.a[1])<Math.hypot(m.x-q.a[0],m.z-q.a[1])?e:m,plats[0]),ya=p.y,yb=altura(...q.b)+.14
  const tramo=(A,B,w,lados,vig=.55)=>{const L=Math.hypot(B[0]-A[0],B[2]-A[2]),ux=(B[0]-A[0])/L,uz=(B[2]-A[2])/L,nx=-uz,nz=ux,P=(s,d,h=0)=>[A[0]+ux*s+nx*d,A[1]+(B[1]-A[1])*s/L+h,A[2]+uz*s+nz*d]
   rampas.push({a:[...A],b:[...B],L,dy:B[1]-A[1],pen:(B[1]-A[1])/L,mec:false})
   const n=Math.max(1,Math.round(L/3));for(let k=0;k<n;k++){const a=L*k/n,b=L*(k+1)/n;M.cara([P(a,-w),P(a,w),P(b,w),P(b,-w)].reverse(),[0,1,0],CON,0);M.cara([P(a,-w,-vig),P(b,-w,-vig),P(b,w,-vig),P(a,w,-vig)].reverse(),[0,-1,0],CON,0)
    for(const g of [1,-1]){const N=[nx*g,0,nz*g],ab=lados.includes(g),h=ab?.42:0,F=(s,d,y)=>P(s,d*g,y);const f=[F(a,w,-vig),F(b,w,-vig),F(b,w,h),F(a,w,h)];M.cara(g>0?f:f.reverse(),N,CLA,0);if(!ab)continue
     const i=[F(a,w-.14,0),F(b,w-.14,0),F(b,w-.14,h),F(a,w-.14,h)];M.cara(g>0?i.reverse():i,[-N[0],0,-N[2]],CLA,0);const t=[F(a,w,h),F(b,w,h),F(b,w-.14,h),F(a,w-.14,h)];M.cara(g>0?t:t.reverse(),[0,1,0],CLA,0)
     for(const s of [a,(a+b)/2])M.tubo(F(s,w-.07,h),F(s,w-.07,1.08),.025,MET,1,6);for(const y of [1.08,.76])M.tubo(F(a,w-.07,y),F(b,w-.07,y),y>1?.032:.02,MET,1,6)}}
   return{P,L}}
  const A=[q.a[0],ya,q.a[1]],B=[q.b[0],yb,q.b[1]],T=tramo(A,B,W,[1,-1])
  // enlace corto con el andén de la estación
  const w=(q.enlace[0]-p.x)*Math.cos(p.ang)-(q.enlace[1]-p.z)*Math.sin(p.ang),l=(q.enlace[0]-p.x)*Math.sin(p.ang)+(q.enlace[1]-p.z)*Math.cos(p.ang),e=p.en(w,l);tramo([q.a[0]-W*Math.sign(e[0]-q.a[0]),ya,e[1]],[e[0],ya,e[1]],1.5,[])
  // columnas donde no hay calzada
  for(const z of q.columnas){const t=(z-q.a[1])/(q.b[1]-q.a[1]),x=q.a[0]+(q.b[0]-q.a[0])*t,y=ya+(yb-ya)*t-.5,h=altura(x,z);if(y-h<1.2)continue;M.cilindro(x,h-.6,z,.48,.48,y-h+.1,CON,0,14);M.caja(x-W*.9,y-.55,z-.45,x+W*.9,y+.02,z+.45,CON)}
  // plazoleta redonda con su dibujo de rayos
  const {x,z,r}=q.plaza,N=28,Y=altura(x,z)+.14,K=k=>[x+Math.cos(k/N*6.2832)*r,Y,z+Math.sin(k/N*6.2832)*r];for(let k=0;k<N;k++){const a=K(k),b=K(k+1),c=k%4?CON:rgb(0x9b7f62);M.cara([[x,Y,z],b,a,a],[0,1,0],c,0);M.cara([a,b,[b[0],Y-1.4,b[2]],[a[0],Y-1.4,a[2]]],[Math.cos(k/N*6.28),0,Math.sin(k/N*6.28)],CLA,0);marcar([[x,Y,z],a,b,b])}
 }
 C.soltar(scene,matConcreto())
}
