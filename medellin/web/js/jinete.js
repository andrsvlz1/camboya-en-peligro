// El personaje sentado en la moto: cada hueso se apunta a su lugar (manubrio, estribos, asiento), sin animación aparte.
import * as T from 'three'
import {altura} from './terreno.js'
// medidas de cada moto en metros: asiento [alto, atrás], manubrio [alto, adelante, medio ancho], estribos [alto, adelante, medio ancho]
const MED={boxer:{a:[.80,-.18],m:[1.02,.36,.31],e:[.33,.02,.19]},xr150:{a:[.88,-.20],m:[1.12,.34,.35],e:[.38,0,.20]},nmax:{a:[.80,-.24],m:[1.02,.30,.30],e:[.36,.22,.19]}}
const F=new T.Vector3(),X=new T.Vector3(),Y=new T.Vector3(),M=new T.Matrix4(),v=()=>new T.Vector3(),q0=new T.Quaternion(),q1=new T.Quaternion()
export function crearJinete(o){
 const H={};o.traverse(b=>{if(b.isBone||b.name in{Hips:1})H[b.name]=b});const guardado=new Map()
 const soltar=()=>{for(const [b,q] of guardado)b.quaternion.copy(q);guardado.clear()}
 // gira el hueso en el mundo para que su hijo quede hacia el punto dado
 const apunta=(b,hijo,p)=>{b=H[b];hijo=H[hijo];if(!b||!hijo)return;if(!guardado.has(b))guardado.set(b,b.quaternion.clone());o.updateMatrixWorld(true);const a=b.getWorldPosition(v()),c=hijo.getWorldPosition(v()).sub(a).normalize(),d=p.clone().sub(a).normalize();q0.setFromUnitVectors(c,d);b.parent.getWorldQuaternion(q1);const inv=q1.clone().invert();b.quaternion.premultiply(q1.clone().premultiply(q0).premultiply(inv));b.updateMatrixWorld(true)}
 const pos=n=>H[n].getWorldPosition(v())
 return{soltar,sentar(p){
  const d=MED[p.n]||MED.boxer,s=Math.sin(p.ang),c=Math.cos(p.ang),l=.62,h1=altura(p.x+s*l,p.z+c*l),h0=altura(p.x-s*l,p.z-c*l)
  F.set(s*l*2,h1-h0,c*l*2).normalize();X.set(c,0,-s);Y.crossVectors(F,X).addScaledVector(X,-(p.lado||0)).normalize();X.crossVectors(Y,F).normalize()   // X mira a la izquierda del conductor
  const base=v().set(p.x,Math.max(altura(p.x,p.z)-.08,(h0+h1)/2)+.01,p.z),en=(x,y,z)=>base.clone().addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(F,z)
  M.makeBasis(X,Y,F);o.quaternion.setFromRotationMatrix(M);o.position.copy(base);o.updateMatrixWorld(true)
  o.position.add(en(0,d.a[0]+.10,d.a[1]).sub(pos('Hips')));o.updateMatrixWorld(true)
  const dir=(n,x,y,z)=>pos(n).addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(F,z)
  apunta('Spine','Chest',dir('Spine',0,1,.26));apunta('Chest','Neck',dir('Chest',0,1,.30));apunta('Neck','Head',dir('Neck',0,1,.46))
  for(const [k,g] of [['L',1],['R',-1]]){
   const pie=en(g*d.e[2],d.e[0]+.08,d.e[1]),ca=pos('UpperLeg_'+k),mu=pos('LowerLeg_'+k).distanceTo(ca),pa=pos('Foot_'+k).distanceTo(pos('LowerLeg_'+k)),r=codo(ca,pie,mu,pa,F.clone().addScaledVector(Y,.55).addScaledVector(X,g*.28))
   apunta('UpperLeg_'+k,'LowerLeg_'+k,r);apunta('LowerLeg_'+k,'Foot_'+k,pie)
   const mano=en(g*d.m[2],d.m[0],d.m[1]),ho=pos('UpperArm_'+k),br=pos('LowerArm_'+k).distanceTo(ho),an=pos('Hand_'+k).distanceTo(pos('LowerArm_'+k)),e=codo(ho,mano,br,an,Y.clone().multiplyScalar(-1).addScaledVector(X,g*.75))
   apunta('UpperArm_'+k,'LowerArm_'+k,e);apunta('LowerArm_'+k,'Hand_'+k,mano)}}}
}
// rodilla o codo: el punto a la distancia justa de los dos extremos, doblado hacia "lado"
function codo(a,b,l1,l2,lado){const d=b.clone().sub(a),D=Math.min(d.length(),(l1+l2)*.995);d.normalize();const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=lado.clone().addScaledVector(d,-lado.dot(d)).normalize();return a.clone().addScaledVector(d,x).addScaledVector(n,h)}
