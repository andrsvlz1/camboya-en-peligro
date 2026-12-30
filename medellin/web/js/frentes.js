// Cobertizos sobre el andén: lámina liviana con parales negros, donde la foto aérea muestra un techo más bajo delante de la casa. Y arrumes de ladrillo.
import {rgb,azar} from './util.js'
import {altura} from './terreno.js'
import {marcar} from './pisos.js'
import {Celdas,matConcreto} from './aceras.js'
const LAM={1:0xb5613a,2:0x8d9196,3:0x9c3b33,4:0x7d5a46,5:0xd9dadb},NEG=rgb(0x1b1c1e),LAD=[0xb4623c,0xa85733,0xc0704a,0x9d5030].map(rgb)
export function crearFrentes(scene,lugar){
 const C=new Celdas(48);let n=0
 for(const [ax,az,bx,bz,nx,nz,fo,y,t] of lugar.cobertizos||[]){
  const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,M=C.de(ax,az),col=rgb(LAM[t]||LAM[2]),r=azar(n++*31+5),y0=y+.16,y1=y-.10,P=(s,d,h)=>[ax+ux*s+nx*d,h,az+uz*s+nz*d]
  const k=Math.max(2,Math.round(L/.38));for(let i=0;i<k;i++){const a=L*i/k,b=L*(i+1)/k,m=(a+b)/2,c=col.map(v=>v*(.86+r()*.2));for(const [p,q,h,g] of [[a,m,0,.035],[m,b,.035,0]])M.cara([P(p,-.02,y0+h),P(p,fo,y1+h),P(q,fo,y1+g),P(q,-.02,y0+g)],[0,1,0],c,1)}
  M.cara([P(0,fo,y1-.10),P(L,fo,y1-.10),P(L,fo,y1+.05),P(0,fo,y1+.05)],[nx,0,nz],NEG,1)
  const np=Math.max(1,Math.round(L/3));for(let i=0;i<=np;i++){const s=Math.min(L-.08,Math.max(.08,L*i/np)),q=P(s,fo-.10,0),h=altura(q[0],q[2]);M.tubo([q[0],h-.2,q[2]],[q[0],y1,q[2]],.038,NEG,1,6);M.tubo([q[0],y1-.02,q[2]],P(s,0,y0-.05),.026,NEG,1,4)}}
 for(const [t,x,z,giro] of lugar.vehiculos||[]){if(t!=='ladrillos')continue;const M=C.de(x,z),r=azar(x*13+z|0),y=altura(x,z);for(let f=0;f<5;f++)for(let i=0;i<4;i++)for(let j=0;j<2;j++){if(f===4&&r()<.4)continue;const X=x-.6+i*.31,Z=z-.42+j*.43,o=(r()-.5)*.04;M.caja(X+o,y-.05+f*.21,Z+o,X+.29+o,y+.145+f*.21,Z+.41+o,LAD[r()*4|0],0)}}
 const AJ=lugar.ajustes||{},dentro=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [a,b]=P[i],[d,e]=P[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c}
 // explanadas de adoquín pegadas al relieve, con parales negros
 for(const q of AJ.explanadas||[]){const X=q.p.map(v=>v[0]),Z=q.p.map(v=>v[1]),c=rgb(q.col),t=.4;for(let x=Math.min(...X);x<Math.max(...X);x+=t)for(let z=Math.min(...Z);z<Math.max(...Z);z+=t){if(!dentro(q.p,x+t/2,z+t/2))continue;const M=C.de(x,z),k=[[x,z],[x,z+t],[x+t,z+t],[x+t,z]].map(([a,b])=>[a,altura(a,b)+.09,b]);M.cara(k,[0,1,0],c,5);marcar(k)}
  for(const [x,z] of q.postes||[]){const y=altura(x,z);C.de(x,z).tubo([x,y-.2,z],[x,y+.95,z],.035,NEG,1,6)}}
 // losas de entrada: del piso de la casa al andén
 for(const [ax,az,bx,bz,nx,nz,f,y,ya,yb] of AJ.losas||[]){const M=C.de(ax,az),c=rgb(0xa09a90),A=[ax,y,az],B=[bx,y,bz],D=[ax+nx*f,ya,az+nz*f],E=[bx+nx*f,yb,bz+nz*f],b=q=>[q[0],Math.min(altura(q[0],q[2]),q[1])-.3,q[2]];M.cara([A,B,E,D],[0,1,0],c);marcar([A,B,E,D]);const ux=(bx-ax),uz=(bz-az);for(const [P,Q,N] of [[A,D,[-ux,0,-uz]],[B,E,[ux,0,uz]],[D,E,[nx,0,nz]]])M.cara([b(P),b(Q),Q,P],N,c)}
 // jardineras: murete bajo a lo largo de una línea
 for(const q of AJ.materas||[])for(let k=1;k<q.p.length;k++){const [a,b]=[q.p[k-1],q.p[k]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/L*.08,nz=(b[0]-a[0])/L*.08,c=rgb(q.col),M=C.de(...a),e=(p,g,h)=>[p[0]+nx*g,altura(...p)+h,p[1]+nz*g];for(const g of [1,-1])M.cara([e(a,g,-.3),e(b,g,-.3),e(b,g,q.h),e(a,g,q.h)],[nx*g*12,0,nz*g*12],c);M.cara([e(a,1,q.h),e(b,1,q.h),e(b,-1,q.h),e(a,-1,q.h)],[0,1,0],c)
  if(q.reja!==false)for(let s=.2;s<L;s+=.15){const x=a[0]+(b[0]-a[0])*s/L,z=a[1]+(b[1]-a[1])*s/L,y=altura(x,z)+q.h;M.tubo([x,y,z],[x,y+.8,z],.011,NEG,1,4)}
  if(q.reja!==false)C.de(...a).tubo(e(a,0,q.h+.78),e(b,0,q.h+.78),.016,NEG,1,5)}
 C.soltar(scene,matConcreto())
}
