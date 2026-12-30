import * as T from 'three'
// Azar repetible: la ciudad debe salir igual en cada partida.
export const azar=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
// teléfono o tableta: menos resolución, sombras y memoria
export const MOVIL=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-hover:hover) and (any-pointer:fine)').matches
export const lim=(v,a,b)=>v<a?a:v>b?b:v
export const mez=(a,b,t)=>a+(b-a)*t
export const suave=(a,b,v)=>{v=lim((v-a)/(b-a),0,1);return v*v*(3-2*v)}
export async function insistir(f,n=4){for(let k=1;;k++)try{return await f()}catch(e){if(k>=n)throw e;await new Promise(r=>setTimeout(r,300*k))}}
export const leer=(r,t='arrayBuffer')=>insistir(async()=>{const x=await fetch(r);if(!x.ok)throw Error(r+' '+x.status);return x[t]()})
const cargador=new T.TextureLoader()
export async function textura(r,{srgb=true,rep=true,aniso=8}={}){
 const t=await insistir(()=>cargador.loadAsync(r));if(MOVIL&&t.image.width>2048){const c=document.createElement('canvas');c.width=2048;c.height=Math.round(t.image.height*2048/t.image.width);c.getContext('2d').drawImage(t.image,0,0,c.width,c.height);t.image.close?.();t.image=c;t.needsUpdate=true}
 if(MOVIL)aniso=2;if(srgb)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=rep?T.RepeatWrapping:T.ClampToEdgeWrapping;t.anisotropy=aniso;return t
}
// Acumula cajas y caras en una sola malla con color y tipo de acabado por vértice.
// acabado: 0 mate, 1 metal, 2 vidrio, 3 emite de noche.
export class Malla{
 constructor(){this.p=[];this.n=[];this.c=[];this.a=[];this.i=[];this.m=null}
 poner(x,y,z){const m=this.m;if(!m)this.p.push(x,y,z);else this.p.push(m[0]*x+m[2]*z+m[3],y+m[4],m[1]*x+m[5]*z+m[6])}
 marco(x,y,z,ang){const s=Math.sin(ang),c=Math.cos(ang);this.m=[c,-s,s,x,y,c,z];return this}
 normal(x,y,z){const m=this.m;if(!m)this.n.push(x,y,z);else this.n.push(m[0]*x+m[2]*z,y,m[1]*x+m[5]*z)}
 cara(P,N,col,ac=0){
  const b=this.p.length/3;for(const q of P)this.poner(...q);for(let k=0;k<P.length;k++){this.normal(...N);this.c.push(...col);this.a.push(ac)}
  for(let k=2;k<P.length;k++)this.i.push(b,b+k-1,b+k)
 }
 caja(x0,y0,z0,x1,y1,z1,col,ac=0,sin=''){
  if(!sin.includes('f'))this.cara([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],col,ac)
  if(!sin.includes('b'))this.cara([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],col,ac)
  if(!sin.includes('d'))this.cara([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],col,ac)
  if(!sin.includes('i'))this.cara([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],col,ac)
  if(!sin.includes('t'))this.cara([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],col,ac)
  if(!sin.includes('s'))this.cara([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],col,ac)
 }
 tubo(a,b,r,col,ac=0,l=6){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A).normalize(),u=Math.abs(d.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0),v=u.clone().cross(d).normalize(),w=d.clone().cross(v)
  for(let k=0;k<l;k++){const f=k/l*6.2832,g=(k+1)/l*6.2832,o=t=>v.clone().multiplyScalar(Math.cos(t)).addScaledVector(w,Math.sin(t)),n1=o(f),n2=o(g)
   this.cara([A.clone().addScaledVector(n1,r),A.clone().addScaledVector(n2,r),B.clone().addScaledVector(n2,r),B.clone().addScaledVector(n1,r)].map(q=>q.toArray()),n1.add(n2).normalize().toArray(),col,ac)}
 }
 cilindro(x,y,z,r0,r1,h,col,ac=0,l=14,tapa=true){
  const b=this.p.length/3
  for(let k=0;k<=l;k++){const t=k/l*6.2832,c=Math.cos(t),s=Math.sin(t);for(const [r,q] of [[r0,0],[r1,h]]){this.poner(x+c*r,y+q,z+s*r);this.normal(c,0,s);this.c.push(...col);this.a.push(ac)}}
  for(let k=0;k<l;k++){const j=b+k*2;this.i.push(j,j+1,j+2,j+1,j+3,j+2)}
  if(tapa){const P=[];for(let k=l-1;k>=0;k--){const t=k/l*6.2832;P.push([x+Math.cos(t)*r1,y+h,z+Math.sin(t)*r1])}this.cara(P,[0,1,0],col,ac)}
 }
 geo(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('aAcabado',new T.Float32BufferAttribute(this.a,1));g.setIndex(this.i);return g
 }
}
export const rgb=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]}
