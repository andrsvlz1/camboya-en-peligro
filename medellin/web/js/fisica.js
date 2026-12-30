// Choques: los vehículos se empujan y giran según su masa; las motos se caen; contra los muros se resbala.
import {altura} from './terreno.js'
import {techoEn} from './casas.js'
import {pisoAlto} from './pisos.js'
const MASA={boxer:170,xr150:180,nmax:190,picanto3:950,logan2:1100,n300:1200,buseta:6500}
export function crearFisica(veh){
 const sueltos=new Set(),masa=p=>MASA[p.n]||1000,cajas=new Map(),caja=p=>{let k=cajas.get(p.n);if(!k)cajas.set(p.n,k=veh.caja(p));return k}
 const puntos=(p,x,z,a,f)=>{const k=caja(p),s=Math.sin(a),c=Math.cos(a),W=k[1][0]*.86,A=k[0][2]*.94,B=k[1][2]*.94;for(const l of [A,A*.5,0,B*.5,B])for(const w of [-W,0,W]){if(l===0&&w===0)continue;const r=f(x+c*w+s*l,z-s*w+c*l,Math.hypot(w,l));if(r)return r}return null}
 const muro=(p,x,z,a)=>{const y=altura(x,z);return puntos(p,x,z,a,(X,Z,d)=>{const h=altura(X,Z);return techoEn(X,Z)>h+.4||Math.abs(h-y)>.32+d*.46||pisoAlto(X,Z)>h+.55||Math.max(Math.abs(X),Math.abs(Z))>484})}
 const toca=(p,x,z,a)=>{for(const o of veh.lista){if(o===p||o.x===undefined||Math.abs(o.x-x)>9||Math.abs(o.z-z)>9)continue;const q=caja(o),S=Math.sin(o.ang),D=Math.cos(o.ang),e=o.moto?1.25:1;const r=puntos(p,x,z,a,(X,Z)=>{const dx=X-o.x,dz=Z-o.z,L=dx*S+dz*D,V=dx*D-dz*S;return L>q[0][2]*.95&&L<q[1][2]*.95&&Math.abs(V)<q[1][0]*.9*e?{o,X,Z}:null});if(r)return r}return null}
 // p viene con velocidad (vx,vz) y toca a otro en (X,Z): se reparte el impulso según las masas. Devuelve cuánta velocidad pierde p
 function golpea(p,vx,vz,{o,X,Z}){
  if(!sueltos.has(o)){if(o.movil){const s=Math.sin(o.ang),c=Math.cos(o.ang);o.vx=s*(o.va||0);o.vz=c*(o.va||0);o.vuelve={v:o.v,dir:o.dir,vel:o.vel};veh.saca(o)}else{o.vx=o.vz=0}o.w=0;o.quieto=0;sueltos.add(o)}
  const m1=masa(p),m2=masa(o);let nx=o.x-p.x,nz=o.z-p.z,l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const vv=Math.hypot(vx,vz);if(vv>.5){nx=nx*.45+vx/vv*.55;nz=nz*.45+vz/vv*.55;l=Math.hypot(nx,nz)||1;nx/=l;nz/=l}
  const rel=(vx-o.vx)*nx+(vz-o.vz)*nz,j=Math.max(rel,.25)*1.25/(1/m1+1/m2);o.vx+=nx*j/m2;o.vz+=nz*j/m2
  const k=caja(o),I=m2*((k[1][2]-k[0][2])**2+(k[1][0]*2)**2)/12,rx=X-o.x,rz=Z-o.z;o.w+=Math.max(-3.2,Math.min(3.2,(rz*nx-rx*nz)*j/I*.8));o.quieto=0
  if(o.moto&&rel>1.6&&!o.cae)o.cae=(rx*Math.cos(o.ang)-rz*Math.sin(o.ang)>0?1:-1)
  const e=.05;if(!muro(o,o.x+nx*e,o.z+nz*e,o.ang)){o.x+=nx*e;o.z+=nz*e}
  return{dv:j/m1,nx,nz,rel}}
 function actualizar(dt){for(const p of sueltos){if(p.manejado){sueltos.delete(p);continue}
   if(p.cae)p.caida=(p.caida||0)+(p.cae*1.32-(p.caida||0))*Math.min(1,dt*5)
   const v=Math.hypot(p.vx,p.vz),fr=(p.caida?5:p.n==='buseta'?4.5:5.5)*dt,k=v>fr?(v-fr)/v:0;p.vx*=k;p.vz*=k;p.w*=Math.max(0,1-dt*2.6)
   if(v>.05||Math.abs(p.w)>.03){const n=Math.max(1,Math.ceil(v*dt/.18));for(let i=0;i<n;i++){const x=p.x+p.vx*dt/n,z=p.z+p.vz*dt/n,a=p.ang+p.w*dt/n
     if(muro(p,x,z,a)&&!muro(p,p.x,p.z,p.ang)){if(!muro(p,x,p.z,p.ang)){p.x=x;p.vz*=-.2}else if(!muro(p,p.x,z,p.ang)){p.z=z;p.vx*=-.2}else{p.vx*=-.25;p.vz*=-.25}p.w*=-.4;break}
     const t=v>.4&&toca(p,x,z,a);if(t&&!t.o.manejado){const g=golpea(p,p.vx,p.vz,t);p.vx-=g.nx*g.dv;p.vz-=g.nz*g.dv;break}
     p.x=x;p.z=z;p.ang=a}p.quieto=0}
   else{p.quieto=(p.quieto||0)+dt;p.vx=p.vz=p.w=0;if(p.quieto>4){sueltos.delete(p);if(p.vuelve&&!p.cae&&veh.regresa(p,p.vuelve))p.vuelve=null}}}}
 return{muro,toca,golpea,actualizar,levanta(p){p.cae=0;p.caida=0;sueltos.delete(p)},n:()=>sueltos.size}
}
