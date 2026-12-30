// Muros de contención de la cartografía oficial.
import * as T from 'three'
import {Malla,rgb,azar} from './util.js'
import {iluminar} from './luz.js'
export function crearMuros(scene,lugar){
 const M=new Malla(),r=azar(41),TONOS=[0x9b958a,0x8d877d,0xa8a194,0x7f7a72].map(rgb),G=.14
 for(const t of lugar.muros||[]){const c=TONOS[r()*4|0]
  for(let k=0;k<t.length-1;k++){const a=t[k],b=t[k+1],cont=q=>q[3]-q[2]>.7,alto=q=>cont(q)?q[3]+.22:Math.max(q[2],q[3])+.95,y0=Math.min(a[2],b[2])-.7,A=alto(a),B=alto(b),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.05||L>4)continue;const nx=-dz/L,nz=dx/L
   const p=(q,g,y)=>[q[0]+nx*G*g,y,q[1]+nz*G*g],f=(P,N,i)=>M.cara(i?P.reverse():P,N,c)
   M.m=null;f([p(a,1,y0),p(b,1,y0),p(b,1,B),p(a,1,A)],[nx,0,nz],true);f([p(a,-1,y0),p(b,-1,y0),p(b,-1,B),p(a,-1,A)],[-nx,0,-nz],false);f([p(a,1,A),p(b,1,B),p(b,-1,B),p(a,-1,A)],[0,1,0],false)
   if(k===0)f([p(a,1,y0),p(a,1,A),p(a,-1,A),p(a,-1,y0)],[-dx/L,0,-dz/L],false);if(k===t.length-2)f([p(b,1,y0),p(b,1,B),p(b,-1,B),p(b,-1,y0)],[dx/L,0,dz/L],true)}}
 const mat=iluminar(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92}),{clave:'muros',vert:'attribute float aAcabado;',pre:'',albedo:'float mz=fbm(vec2(vMundo.x+vMundo.z,vMundo.y)*.7),ch=fbm(vec2((vMundo.x+vMundo.z)*2.3,vMundo.y*.18));diffuseColor.rgb*=(.62+.6*mz)*(1.-.38*smoothstep(.45,.75,ch));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.13,.05),smoothstep(.62,.80,fbm(vMundo.xz*.6+vMundo.y))*.55);'})
 if(M.p.length){const o=new T.Mesh(M.geo(),mat);o.castShadow=o.receiveShadow=true;scene.add(o)}
}
