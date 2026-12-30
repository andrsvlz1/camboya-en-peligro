// Sardineles y andenes en relieve sobre el borde oficial de cada calzada, y barandas donde el terreno cae.
import * as T from 'three'
import {Malla,rgb,azar} from './util.js'
import {iluminar} from './luz.js'
import {altura} from './terreno.js'
import {marcar} from './pisos.js'
import {baranda,COLOR} from './barandas.js'
export const matConcreto=()=>iluminar(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92}),{clave:'concreto',vert:'attribute float aAcabado;varying float vA;',vertFin:'vA=aAcabado;',frag:'varying float vA;',
 albedo:`{vec2 P=vMundo.xz;float a=fbm(P*.5+vMundo.y*.3),b=fbm(P*3.1+vMundo.y*2.),lj=distance(vMundo,cameraPosition),ce=1.-smoothstep(25.,60.,lj);diffuseColor.rgb*=(.66+.46*a)*(.80+.36*b);
  if(vA>4.5&&vA<5.5){vec2 q=P/vec2(.40,.40),f=abs(fract(q)-.5),w=fwidth(q);float j=max(smoothstep(.5-.03-w.x,.5-.01,f.x),smoothstep(.5-.03-w.y,.5-.01,f.y));diffuseColor.rgb*=mix(1.,.62,j*ce)*(.86+.24*h21(floor(q)));}
  if(vA>6.5&&vA<7.5){vec2 q=P*3.6,i=floor(q),f=fract(q);float d1=9.,d2=9.;vec2 id=i;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(float(x),float(y)),c=g+vec2(h21(i+g),h21(i+g+19.))*.86+.07-f;float d=dot(c,c)*(.7+.6*h21(i+g+5.));if(d<d1){d2=d1;d1=d;id=i+g;}else if(d<d2)d2=d;}float jt=smoothstep(.05,.10+fwidth(q.x),sqrt(d2)-sqrt(d1)),h=h21(id+3.);vec3 pz=h<.62?vec3(.66,.64,.60):h<.78?vec3(.40,.41,.42):h<.90?vec3(.46,.31,.20):vec3(.10,.15,.26);diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*.95,pz*(.82+.3*b),jt),ce);}
  if(vA>5.5&&vA<6.5){float ma=smoothstep(.55,.72,fbm(P*1.3+7.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.075,.03),ma*.5);}
  float gr=smoothstep(.70,.73,fbm(P*vec2(1.7,1.1)+3.));diffuseColor.rgb*=1.-.22*gr*ce;}`,rugosidad:'roughnessFactor=vA>.5&&vA<1.5?.45:.92;',metal:'metalnessFactor=vA>.5&&vA<1.5?.25:0.;'})
export class Celdas{constructor(t=64){this.t=t;this.m=new Map()}de(x,z){const k=Math.floor(x/this.t)+','+Math.floor(z/this.t);let M=this.m.get(k);if(!M)this.m.set(k,M=Object.assign(new Malla(),{cx:(Math.floor(x/this.t)+.5)*this.t,cz:(Math.floor(z/this.t)+.5)*this.t}));return M}
 soltar(scene,mat,sombra=true){const L=[];for(const M of this.m.values()){if(!M.p.length)continue;const o=new T.Mesh(M.geo(),mat);o.castShadow=sombra;o.receiveShadow=true;scene.add(o);L.push({o,x:M.cx,z:M.cz,r:this.t*.71})}this.m.clear();return L}}
const CON=rgb(0x9f9a90),SAR=rgb(0xb0aca2),LOS=rgb(0x8f8a81)
export function crearAceras(scene,lugar,B,zona){
 const AJ=lugar.ajustes?.calles||[],ajuste=(x,z)=>AJ.find(q=>{for(let k=1;k<q.eje.length;k++){const a=q.eje[k-1],b=q.eje[k],X=b[0]-a[0],Z=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*X+(z-a[1])*Z)/(X*X+Z*Z)));if(Math.hypot(x-a[0]-X*t,z-a[1]-Z*t)<(q.ancho_zona||9)-2)return true}return false})
 const C=new Celdas(),mat=matConcreto();let o=0
 for(const [n,isla,tipo] of lugar.bordes||[]){
  const q=k=>{const i=(o+((k%n)+n)%n)*6;return B.subarray(i,i+6)};
  if(tipo!==3){const r=azar(o+5),est=r()<.3?5:0,esca=true
   const pt=k=>{const [x,z,nx,nz,w,g]=q(k),y=altura(x,z),v=isla||g>.45,w0=v?0:Math.min(w,ajuste(x,z)?.ancho_anden||1.75);let w2=0;if(w0>.5)for(let d=.5;;d=Math.min(w0,d+.3)){if(altura(x+nx*d,z+nz*d)>y+.15+.14+d*.06)break;w2=d;if(d>=w0)break}return{x,z,nx,nz,y,w:w2,v}}
   // andenes escalonados: cada casa levanta el suyo a un nivel, con un escalón entre uno y otro
   const Q=[];for(let k=0;k<=n;k++)Q.push(pt(k));const lv=new Array(n).fill(null),es=new Array(n).fill(est);{let k=0;while(k<n){if(!(Q[k].w&&Q[k+1].w)){k++;continue}const cal=ajuste(Q[k].x,Q[k].z),m=4+(r()*4|0);let j=k,y0=1e9,y1=-1e9;while(j<n&&j-k<m&&Q[j].w&&Q[j+1].w){y0=Math.min(y0,Q[j].y,Q[j+1].y);y1=Math.max(y1,Q[j].y,Q[j+1].y);j++}const d=y1-y0,re=r()<(cal&&cal.anden==='retal'?.85:cal?.anden?0:zona==='juan23'?.22:.08);for(let q=k;q<j;q++){if(d>.10&&d<.85&&esca&&!cal?.sardinel)lv[q]=y1+.13;if(re)es[q]=7}k=Math.max(j,k+1)}}
   for(let k=0;k<n;k++){const A=Q[k],D=Q[k+1];if(Math.max(Math.abs(A.x),Math.abs(A.z))>508||Math.hypot(A.x-D.x,A.z-D.z)>3)continue
    const M=C.de(A.x,A.z),h=ajuste(A.x,A.z)?.sardinel||.15,g=.15,hA=lv[k]??A.y+h,hD=lv[k]??D.y+h,ac=es[k],col=ac?LOS:CON,P=(p,d,y)=>[p.x+p.nx*d,y,p.z+p.nz*d],N=[-(A.nx+D.nx)/2,0,-(A.nz+D.nz)/2],cara=(a,b,c,d,n,co,ac=0)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];M.cara(m[0]*n[0]+m[1]*n[1]+m[2]*n[2]>0?[a,b,c,d]:[d,c,b,a],n,co,ac)}
    cara(P(A,0,A.y-.12),P(D,0,D.y-.12),P(D,0,hD),P(A,0,hA),N,SAR,6);cara(P(A,0,hA),P(D,0,hD),P(D,g,hD),P(A,g,hA),[0,1,0],SAR)
    if(A.w||D.w){const wa=A.w||.17,wd=D.w||.17,al=(p,d,h0)=>lv[k]!==null?Math.max(h0,Math.min(altura(p.x+p.nx*d,p.z+p.nz*d)+.03,h0+.12)):Math.max(h0+.015*d,Math.min(altura(p.x+p.nx*d,p.z+p.nz*d)+.03,h0+.45*d)),a1=P(A,g,hA),d1=P(D,g,hD),a2=P(A,wa*.55,al(A,wa*.55,hA)),d2=P(D,wd*.55,al(D,wd*.55,hD)),a3=P(A,wa,al(A,wa,hA)),d3=P(D,wd,al(D,wd,hD))
     cara(a1,d1,d2,a2,[0,1,0],col,ac);cara(a2,d2,d3,a3,[0,1,0],col,ac);cara([a3[0],altura(a3[0],a3[2])-.35,a3[2]],[d3[0],altura(d3[0],d3[2])-.35,d3[2]],d3,a3,[-N[0],0,-N[2]],CON);marcar([P(A,0,hA),P(D,0,hD),d2,a2]);marcar([a2,d2,d3,a3])
     const an=k?lv[k-1]:null,hp=an??A.y+h;if(lv[k]!==null&&Math.abs(hp-lv[k])>.02||an!==null&&lv[k]===null){const t=[D.x-A.x,0,D.z-A.z],l=Math.hypot(t[0],t[2])||1,sg=hA>hp?-1:1,lo=Math.min(hp,hA)-.05,hi=Math.max(hp,hA);cara(P(A,0,lo),P(A,wa,lo),P(A,wa,hi),P(A,0,hi),[t[0]/l*sg,0,t[2]/l*sg],SAR,6)}
     if(D.w===0||!Q[k+1].w){cara(P(D,0,D.y-.2),P(D,wd,D.y-.4),P(D,wd,hD),P(D,0,hD),[(D.x-A.x),0,(D.z-A.z)],CON)}}
    else{cara(P(A,g,A.y-.2),P(D,g,D.y-.2),P(D,g,D.y+h),P(A,g,A.y+h),[-N[0],0,-N[2]],SAR);marcar([P(A,0,A.y+h),P(D,0,D.y+h),P(D,g+.1,D.y+h),P(A,g+.1,A.y+h)])}}}
  o+=n}
 const L=C.soltar(scene,mat)
 // barandas de vía: amarillas en Juan XXIII, negras de barrotes en el recorrido de las escaleras
 const V=new Celdas(),r=azar(17);for(const p of lugar.barandas||[]){const am=zona==='juan23'?r()<.8:r()<.15,M=V.de(...p[p.length>>1]);baranda(M,p.map(([x,z])=>[x,Math.max(altura(x,z)+.10,altura(x,z)),z]),am?'vial':'barrotes',am?COLOR.amarillo:COLOR.negro)}
 V.soltar(scene,mat);return L
}
