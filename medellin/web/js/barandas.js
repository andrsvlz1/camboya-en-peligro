// Barandas como las del barrio: tubo doble (negro, amarillo o galvanizado), barrotes negros y perfil cuadrado con dos travesaños.
import {rgb} from './util.js'
const NEG=rgb(0x1d1e20),AMA=rgb(0xd9a20f),GAL=rgb(0x9aa0a2),ROS=rgb(0xc77fae),AZU=rgb(0x2d5f86)
export const COLOR={negro:NEG,amarillo:AMA,galvanizado:GAL,rosado:ROS,azul:AZU}
// p: puntos [x,y,z] sobre el piso, separados como mucho 2 m
export function baranda(M,p,estilo,col){
 M.m=null;const seg=(a,b,h,r,l=6)=>M.tubo([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],r,col,1,l),poste=(q,r,l=6)=>M.tubo([q[0],q[1]-.25,q[2]],[q[0],q[1]+(estilo==='vial'?1.02:.97),q[2]],r,col,1,l)
 let resto=0;for(let k=0;k<p.length;k++){
  if(estilo==='vial')k%2===0&&poste(p[k],.045,8);else if(estilo==='cuadrado')k%2===0&&poste(p[k],.032,4);else k%2===0&&poste(p[k],.024)
  if(k===p.length-1)break;const a=p[k],b=p[k+1],L=Math.hypot(b[0]-a[0],b[2]-a[2])
  if(estilo==='vial'){seg(a,b,1.0,.042,8);seg(a,b,.66,.030);seg(a,b,.33,.030)}
  else if(estilo==='tubo'){seg(a,b,.96,.027,7);seg(a,b,.52,.020)}
  else if(estilo==='cuadrado'){seg(a,b,.95,.030,4);seg(a,b,.50,.024,4)}
  else{seg(a,b,.99,.026,4);seg(a,b,.13,.014,4);let s=resto;for(;s<L;s+=.125){const t=s/L,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;M.caja(x-.006,y+.13,z-.006,x+.006,y+.98,z+.006,col,1,'ts')}resto=s-L}
 }
 if(p.length>1&&p.length%2===0){const q=p.at(-1);estilo==='vial'?poste(q,.045,8):estilo==='cuadrado'?poste(q,.032,4):poste(q,.024)}
}
