// Escaleras de concreto por fuera de la casa, del andén a la puerta del segundo piso.
import {rgb,azar} from './util.js'
import {sueloVisible,marcar} from './pisos.js'
import {baranda,COLOR} from './barandas.js'
import {Celdas,matConcreto} from './aceras.js'
const CON=[0x9b958a,0x8b857b,0xa8a297,0x938c80].map(rgb),LAD=rgb(0xa8593a),PIN=[0xd9d4c6,0xc9a14a,0x9fb8a6,0xb9c4cc].map(rgb)
export function crearGradas(scene,lista){
 const C=new Celdas(48),R=new Celdas(48);let n=0
 for(const [x,z,ux,uz,nx,nz,run,land,y1,w] of lista||[]){
  const r=azar(x*131+z*17|0),P=(s,d,y)=>[x+ux*s+nx*d,y,z+uz*s+nz*d],p0=P(-.15,w*.5,0),y0=sueloVisible(p0[0],p0[2]),H=y1-y0;if(H<.9||H>4.6)continue;n++
  const np=Math.max(4,Math.round(H/.178)),M=C.de(x,z),c=CON[r()*4|0],e=r(),lado=e<.42?c:e<.62?PIN[r()*4|0]:c,abierta=r()<.34,N=[nx,0,nz],AT=[-ux,0,-uz]
  const piso=s=>{const q=P(s,w*.5,0);return Math.min(sueloVisible(q[0],q[2]),y0+H*s/run)-.3}
  for(let k=0;k<np;k++){const a=run*k/np,b=run*(k+1)/np,Y=y0+H*(k+1)/np,Y0=y0+H*k/np,t=c.map(v=>v*(.92+r()*.14)),top=[P(a,.01,Y),P(a,w,Y),P(b,w,Y),P(b,.01,Y)]
   M.cara(top,[0,1,0],t);marcar(top);M.cara([P(a,.01,Y0-.02),P(a,w,Y0-.02),P(a,w,Y),P(a,.01,Y)],AT,t.map(v=>v*.84))
   const ba=abierta&&k>3?Y0-.26:piso(a),bb=abierta&&k>3?Y-.26:piso(b);M.cara([P(a,w,ba),P(b,w,bb),P(b,w,Y),P(a,w,Y)],N,lado);if(abierta&&k>3)M.cara([P(a,.01,ba),P(b,.01,bb),P(b,w,bb),P(a,w,ba)],[0,-1,0],c.map(v=>v*.7))}
  // descanso frente a la puerta
  const f=run+land,q=[P(run,.01,y1),P(run,w,y1),P(f,w,y1),P(f,.01,y1)];M.cara(q,[0,1,0],c);marcar(q);const bj=abierta?y1-.2:piso(f)
  M.cara([P(run,w,abierta?bj:piso(run)),P(f,w,bj),P(f,w,y1),P(run,w,y1)],N,lado);M.cara([P(f,.01,bj),P(f,w,bj),P(f,w,y1),P(f,.01,y1)],[ux,0,uz],lado)
  if(abierta){M.cara([P(run,.01,bj),P(run,w,bj),P(f,w,bj),P(f,.01,bj)],[0,-1,0],c.map(v=>v*.7));const o=P(f-.1,w-.1,0),h=sueloVisible(o[0],o[2]);M.caja(o[0]-.09,h-.3,o[2]-.09,o[0]+.09,bj+.02,o[2]+.09,c)}
  // baranda por fuera, siguiendo la pendiente, y cierre del descanso
  const g=[],k0=Math.max(4,Math.ceil(run/.9));for(let k=0;k<=k0;k++){const s=.12+(run-.12)*k/k0;g.push(P(s,w-.06,y0+H*Math.min(1,s/run)+.02))}g.push(P(run+land*.5,w-.06,y1));g.push(P(f-.05,w-.06,y1));g.push(P(f-.05,w*.5,y1));g.push(P(f-.05,.06,y1))
  const t=r();baranda(R.de(x,z),g,t<.5?'barrotes':t<.8?'cuadrado':'tubo',r()<.8?COLOR.negro:r()<.5?COLOR.azul:COLOR.galvanizado)}
 const m=matConcreto();return{n,lista:[...C.soltar(scene,m),...R.soltar(scene,m)]}
}
