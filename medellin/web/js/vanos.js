// Puertas, ventanas, rejas, balcones, cortinas metálicas y lo que hay en las terrazas.
// Lejos: una lámina por vano. Cerca (90 m): el modelo completo, armado por celdas de 32 m sin frenar el cuadro.
import * as T from 'three'
import {azar,Malla,rgb,textura} from './util.js'
import {iluminar,U} from './luz.js'
// carpintería como la de las fotos: casi toda oscura, algo de blanco y aluminio, y pocos colores
const METAL=[0x1c1c1e,0x242122,0x33271f,0x19191b,0xdedbd2,0xb4b7b8,0x2a2a2c,0xe6e3da,0x3a2c22,0x1f2a2a].map(rgb),HOJA=[0x232427,0x4a2f22,0x55362a,0x4a3021,0x2c2c2e,0xd9d5ca,0x7d8182,0x2b4258,0x37291f,0x58292a,0x2d4a3c,0x1d1d1f].map(rgb),NM=METAL.length,NH=HOJA.length,VID=[.035,.042,.05],CEM=rgb(0x857f76),OXI=rgb(0x6b3f28),PVC=rgb(0xc9c6bd)
const TELA=[0xe8e6e0,0x3b6ea5,0xc0392b,0x2c2f38,0xe3b23c,0x7fb069,0xd88fa3,0x8a4fa0,0xf4f1ea].map(rgb)
const MACETA=[0xb5552f,0x3d6f9c,0xd9d4c5].map(rgb),HOJAS=[0x3f7a2c,0x5c9a35,0x2f6a34,0xc23a5e,0xe0a030].map(rgb)
// vidrio con la sombra del alféizar arriba, para que el vano se vea hundido en el muro
function vidrio(M,x0,y0,x1,y1,z,ac){const c=VID,o=VID.map(v=>v*.25),ym=y1-Math.min(.22,(y1-y0)*.3),q=(a,b,ca,cb)=>{const i=M.p.length/3;for(const [x,y,k] of [[x0,a,ca],[x1,a,ca],[x1,b,cb],[x0,b,cb]]){M.poner(x,y,z);M.normal(0,0,1);M.c.push(...k);M.a.push(ac)}M.i.push(i,i+1,i+2,i,i+2,i+3)};q(y0,ym,c,c);q(ym,y1,c,o)}
function barrotes(M,x0,x1,y0,y1,z,m,sep=.13){const n=Math.max(2,Math.round((x1-x0)/sep));for(let k=0;k<=n;k++){const X=x0+k*(x1-x0)/n;M.caja(X-.0065,y0,z,X+.0065,y1,z+.013,m,1,'ts')}}
function vano(M,t,x,y,z,ang,w,h,s){
 M.marco(x,y,z,ang);const r=azar(s*1e6|0),m=METAL[r()*NM|0],W=w/2
 const puertaB=t===6;if(puertaB)t=0
 if(t===0){const c=HOJA[r()*NH|0],F=.04;M.caja(-W-F,0,0,-W,h+F,.035,m,1);M.caja(W,0,0,W+F,h+F,.035,m,1);M.caja(-W,h,0,W,h+F,.035,m,1);M.caja(-W,0,0,W,h,.014,c,1,'b')
  const e=r();if(e<.45){for(let k=0;k<2;k++)M.caja(-W+.1,.16+k*.95,.014,W-.1,.95+k*.95,.024,c.map(v=>v*1.25),1,'b')}else if(e<.8){vidrio(M,-W+.12,1.15,W-.12,1.88,.018,2+s*.9);barrotes(M,-W+.14,W-.14,1.13,1.90,.026,m,.11);M.caja(-W+.1,.14,.014,W-.1,.95,.022,c.map(v=>v*1.2),1,'b')}
  else{vidrio(M,-W+.05,.05,W-.05,h-.05,.018,2+s*.9);barrotes(M,-W+.05,W-.05,.04,h-.04,.03,m,.12);for(const Y of [.5,1.0,1.5])M.caja(-W+.04,Y-.012,.028,W-.04,Y+.012,.046,m,1)}
  if(e<.45&&r()<.55)for(let X=-W+.12;X<W-.10;X+=.075)M.caja(X,.14,.02,X+.03,1.90,.034,c.map(v=>v*.8),1,'b')
  M.caja(W-.12,.98,.02,W-.07,1.08,.05,rgb(0x9a9a98),1)
  if(!puertaB){M.caja(-W-.1,-.5,0,W+.1,.0,.28,CEM,0,'b');const q=r();if(q<.22)M.caja(-W-.2,h+.18,0,W+.2,h+.23,.6,r()<.6?rgb(0x9da0a0):OXI,1,'b');else if(q<.5)M.caja(-W-.14,h+.05,0,W+.14,h+.21,.012,CEM,0,'b')
   if(r()<.24){const g=W+.25,n=2+(r()*2|0);for(let k=0;k<n;k++){const X=g+k*.31;M.caja(X,.28,0,X+.29,.62,.17,rgb(0xb9bbb7),1,'b');for(let a=0;a<4;a++)for(let q=0;q<2;q++)M.caja(X+.05+a*.045,.44+q*.05,.17,X+.08+a*.045,.465+q*.05,.172,[.03,.03,.03],0,'b')}M.caja(g-.02,.62,0,g+n*.31+.01,.655,.20,CEM,0,'b')}else if(r()<.45){const g=W+.22+r()*.12;M.caja(g,1.25,0,g+.24,1.62,.13,rgb(0xa7a9a6),1,'b');vidrio(M,g+.05,1.42,g+.19,1.55,.133,2);M.caja(g+.10,1.62,.03,g+.125,h+.55,.055,PVC,0,'b')}}}
 else if(t===4){const c=[0xb9bab6,0x8e9192,0x2f5d8a,0x3c3e40,0xd6d3c8,0x2f6b4f][r()*6|0],C=rgb(c),n=Math.round(h/.12);for(let k=0;k<n;k++){const a=k*h/n,b=(k+1)*h/n;M.cara([[-W,a,.015],[W,a,.015],[W,(a+b)/2,.04],[-W,(a+b)/2,.04]],[0,-.5,.86],C,1);M.cara([[-W,(a+b)/2,.04],[W,(a+b)/2,.04],[W,b,.015],[-W,b,.015]],[0,.5,.86],C,1)}
  M.caja(-W-.06,0,0,-W,h+.1,.06,m,1);M.caja(W,0,0,W+.06,h+.1,.06,m,1);M.caja(-W-.06,h,0,W+.06,h+.24,.12,C.map(v=>v*.8),1)
  if(r()<.42){const q=[0x26262a,0x7c2a25,0x2c4c6e,0x2f5b45,0x8a8478][r()*5|0],a=rgb(q),b=r()<.35?rgb(0xe9e4d8):a.map(v=>v*1.12),nn=Math.round((w+.5)/.3);for(let k=0;k<nn;k++){const X=-W-.25+k*(w+.5)/nn,X2=X+(w+.5)/nn,c=k&1?a:b;M.cara([[X,h+.12,1.15],[X2,h+.12,1.15],[X2,h+.55,.02],[X,h+.55,.02]],[0,.93,.36],c);M.cara([[X,h-.05,1.15],[X2,h-.05,1.15],[X2,h+.12,1.15],[X,h+.12,1.15]],[0,0,1],c);M.cara([[X2,h+.11,1.15],[X,h+.11,1.15],[X,h+.54,.02],[X2,h+.54,.02]],[0,-.93,-.36],c)}}}
 else if(t===3){const l=.8;M.caja(-W,-.14,0,W,0,l,CEM,0,'b');const o=r();if(o<.72){barrotes(M,-W+.02,W-.02,0,h-.02,l-.05,m,.12);for(const X of [-W+.02,W-.02])for(let k=0;k<6;k++)M.caja(X-.0065,0,.06+k*.125,X+.0065,h,.073+k*.125,m,1,'ts');M.caja(-W,h-.02,l-.06,W,h+.015,l-.02,m,1);M.caja(-W,h-.02,0,-W+.035,h+.015,l,m,1);M.caja(W-.035,h-.02,0,W,h+.015,l,m,1)}
  else{const c=o<.86?rgb(0xb07a5c):rgb(0xd8d3c6);M.caja(-W,0,l-.11,W,h*.92,l,c);M.caja(-W,0,0,-W+.11,h*.92,l,c);M.caja(W-.11,0,0,W,h*.92,l,c);M.caja(-W-.02,h*.92,l-.13,W+.02,h*.92+.05,l+.02,CEM)}
  const nm=r()*3|0;for(let k=0;k<nm;k++)matera(M,-W+.25+r()*(w-.5),0,l-.26,r,.8+r()*.5);if(r()<.45)ropa(M,-W+.2,h+.75,l-.1,w-.4,r)}
 else if(t===10){const n=Math.max(1,Math.round(w/.31));for(let k=0;k<n;k++){const X=-W+k*.31;M.caja(X,0,0,X+.29,h,.17,rgb(0xc3c5c0),1,'b');for(let a=0;a<4;a++)for(let q=0;q<2;q++)M.caja(X+.05+a*.045,h*.5+q*.05,.17,X+.08+a*.045,h*.5+.025+q*.05,.172,[.03,.03,.03],0,'b');M.caja(X+.10,.06,.17,X+.17,.10,.175,[.1,.1,.1],1,'b')}M.caja(-W-.03,h,0,-W+n*.31+.02,h+.035,.20,CEM,0,'b')}
 else if(t===7){barrotes(M,-W,W,.04,h-.02,0,m,.12);M.caja(-W,h-.02,-.02,W,h+.02,.03,m,1);M.caja(-W,.02,-.015,W,.05,.025,m,1);const n=Math.max(1,Math.round(w/1.4));for(let k=0;k<=n;k++){const X=-W+k*w/n;M.caja(X-.018,0,-.018,X+.018,h,.03,m,1,'s')}}
 else if(t===8){const c=r()<.7?PVC:rgb(0x8c8f8d);M.tubo([0,-.2,.07],[0,h,.07],.045,c,0,7);for(let Y=1.2;Y<h;Y+=2.1)M.caja(-.065,Y,0,.065,Y+.03,.125,GRIS_,1)}
 else if(t===9){const N=[.006,.006,.007];M.cara([[-W,0,.012],[W,0,.012],[W,h,.012],[-W,h,.012]],[0,0,1],N,0);const q=r();if(q<.35){const c=[0xa98a62,0x8a6a48,0x6f8f9a][r()*3|0];M.caja(-W+.02,0,.014,W*(.1+r()*.6),h*(.7+r()*.3),.03,rgb(c),0,'b')}else if(q<.6){const c=TELA[r()*9|0].map(v=>v*.7);M.cara([[-W+.03,h*.05,.02],[W*(r()-.2),h*.08,.03],[W*(r()-.2),h-.03,.02],[-W+.03,h-.03,.02]],[0,0,1],c)}M.caja(-W-.02,-.05,0,W+.02,0,.05,CEM,0,'b')}
 else{const g=t===2,d=.045,F=.032;if(r()<.62)M.caja(-W-.05,-.06,0,W+.05,0,.07,CEM,0,'b');if(r()<.38)M.caja(-W-.13,h+.0,0,W+.13,h+.15,.010,CEM,0,'b')
  M.caja(-W,0,0,-W+F,h,d,m,1,'b');M.caja(W-F,0,0,W,h,d,m,1,'b');M.caja(-W,h-F,0,W,h,d,m,1,'b');M.caja(-W,0,0,W,F,d,m,1,'b');vidrio(M,-W+F,F,W-F,h-F,.012,2+s*.9)
  const n=w<.75?1:w<1.35?2:3;for(let k=1;k<n;k++){const X=-W+k*w/n;M.caja(X-.013,F,.012,X+.013,h-F,.036,m,1,'b')}if(r()<.3)M.caja(-W+F,h*.68,.012,W-F,h*.68+.02,.034,m,1,'b')
  if(r()<.16&&n>1){const X=-W+F,X2=-W+w/n;M.cara([[X,F,.0125],[X2,F,.0125],[X2,h-F,.0125],[X,h-F,.0125]],[0,0,1],[.004,.004,.005],0)}
  if(g){const adorno=r()<.42,mr=adorno&&r()<.6?rgb(0x4a2e22):m;if(adorno){const n=Math.max(2,Math.round(w/.26)),q=w/n;for(let k=0;k<=n;k++)M.caja(-W+k*q-.007,-.02,.10,-W+k*q+.007,h+.02,.114,mr,1,'ts');for(let k=0;k<n;k++){const x0=-W+k*q+.01,xm=x0+q/2-.01,x1=x0+q-.02;for(const [ya,yb] of [[.03,h/2],[h/2,h-.03]]){const ym=(ya+yb)/2;for(const [p,q2] of [[[xm,ya],[x0+.02,ym]],[[x0+.02,ym],[xm,yb]],[[xm,ya],[x1-.02,ym]],[[x1-.02,ym],[xm,yb]]])M.tubo([p[0],p[1],.107],[q2[0],q2[1],.107],.0065,mr,1,4)}}}else barrotes(M,-W,W,-.02,h+.02,.10,m,.125);for(const Y of [.02,h*.5,h-.02])M.caja(-W,Y-.010,.096,W,Y+.010,.118,m,1);if(r()<.22){M.caja(-W,-.02,.02,W,.01,.30,m,1);matera(M,-W*.4,.01,.19,r,.7);if(r()<.5)matera(M,W*.4,.01,.19,r,.6)}}
  else if(r()<.14)matera(M,(r()-.5)*w*.6,0,.09,r,.5)}
}
const GRIS_=rgb(0x55595c)
function matera(M,x,y,z,r,e){const c=MACETA[r()*3|0];M.cilindro(x,y,z,.075*e,.115*e,.2*e,c,0,8);const v=HOJAS[r()*5|0],b=HOJAS[r()*3|0];for(let k=0;k<9;k++){const a=k*2.4,l=(.16+r()*.2)*e,h=(.18+r()*.28)*e,X=x+Math.cos(a)*l,Z=z+Math.sin(a)*l,q=.05*e;M.cara([[x,y+.19*e,z],[X-Math.sin(a)*q,y+.19*e+h*.7,Z+Math.cos(a)*q],[X+Math.cos(a)*.05,y+.19*e+h,Z+Math.sin(a)*.05],[X+Math.sin(a)*q,y+.19*e+h*.7,Z-Math.cos(a)*q]],[Math.cos(a)*.3,.9,Math.sin(a)*.3],k%3?b:v)}}
function ropa(M,x,y,z,w,r){M.caja(x,y,z-.004,x+w,y+.008,z+.004,[.5,.5,.5],0);let q=x+.1;while(q<x+w-.35){const a=.28+r()*.35,h=.45+r()*.45,c=TELA[r()*9|0],o=r()*.06;const P=[[q,y,z],[q+a,y,z],[q+a-.02,y-h,z+o],[q+.02,y-h,z+o]];M.cara([P[3],P[2],P[1],P[0]],[0,0,1],c);M.cara(P,[0,0,-1],c);q+=a+.06+r()*.12}}
function terraza(M,t,x,y,z,ang,e,s){M.marco(x,y,z,ang);const r=azar(s*1e6|0)
 if(t===0){const c=r()<.7?[.012,.012,.014]:rgb(0x2a5d9c);M.cilindro(0,.35,0,.52*e,.58*e,.95*e,c,1,18,false);M.cilindro(0,.35+.95*e,0,.58*e,.22*e,.2*e,c,1,18);for(let k=0;k<3;k++)M.cilindro(0,.5+k*.27*e,0,.6*e,.6*e,.035,c,1,18);M.caja(-.55,0,-.55,-.38,.36,.55,CEM);M.caja(.38,0,-.55,.55,.36,.55,CEM)}
 else if(t===1){for(let k=0;k<4;k++){const X=(k&1?1:-1)*.07,Z=(k&2?1:-1)*.07;M.tubo([X,0,Z],[X+(r()-.5)*.1,e*(.8+r()*.3),Z+(r()-.5)*.1],.008,OXI,1,4)}}
 else if(t===2){M.tubo([-1.5,0,0],[-1.5,1.75,0],.025,CEM,1,5);M.tubo([1.5,0,0],[1.5,1.75,0],.025,CEM,1,5);ropa(M,-1.5,1.7,0,3,r);if(r()<.5)ropa(M,-1.5,1.7,.35,3,r)}
 else if(t===5){const n=5+(r()*6|0);for(let k=0;k<n;k++){const a=r()*6.28,d=(.3+r()*.7)*e,X=Math.cos(a)*d,Z=Math.sin(a)*d;r()<.7?M.caja(X-.15,.02,Z-.05,X+.15,.14,Z+.05,rgb([0xb87a5a,0x9c6248,0x8b857b][r()*3|0])):M.tubo([X-.5,.06,Z],[X+.6,.07,Z+.2],.04,rgb(0x7a6a55),0,5)}}
 else if(t===3){M.tubo([0,0,0],[0,.7,0],.02,[.4,.4,.4],1,5);const n=14,R=.36,r2=s<.35;for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832,p=(f,q)=>[Math.cos(f)*R*q,.85+Math.sin(f)*R*q*.86,.10+q*q*.10+Math.sin(f)*q*.18*-1];M.cara([p(a,.05),p(a,1),p(b,1),p(b,.05)],[0,.5,.85],r2?[.42,.10,.07]:[.55,.56,.58],1)}M.tubo([0,.62,.05],[0,.9,.42],.012,[.3,.3,.3],1,4)}}
export async function crearVanos(scene,V,O,techoEn,piso){
 // puertas y locales arrancan a nivel de la acera o del callejón
 for(let k=0;k<V.length;k+=8)if(V[k]===0||V[k]===4){const x=V[k+1],z=V[k+3],a=V[k+4],h=Math.max(piso(x+Math.sin(a)*.35,z+Math.cos(a)*.35),piso(x+Math.sin(a)*.7,z+Math.cos(a)*.7))+.03;if(h>V[k+2]&&h<V[k+2]+.9)V[k+2]=h}
 // los objetos de cubierta se apoyan en el techo inclinado de verdad
 for(let k=0;k<O.length;k+=7)if(O[k]!==2){const h=techoEn(O[k+1],O[k+3]);if(Math.abs(h-O[k+2])<2)O[k+2]=h+.04}

 const mat=iluminar(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),{clave:'vanos',vert:'attribute float aAcabado;varying float vA;',vertFin:'vA=aAcabado;',frag:'varying float vA;',
  pre:'float vid=step(1.95,vA),azV=fract(vA*7.13),lz=0.;',albedo:`if(vid>.5){vec3 r=refract(normalize(vMundo-cameraPosition),nG,.8);float cor=step(.62,azV);vec3 tela=mix(vec3(.55,.52,.46),vec3(.30,.24,.28),step(.85,azV));float pl=.75+.25*sin((vMundo.x+vMundo.z)*60.);diffuseColor.rgb=mix(vColor.rgb*.55,tela*pl*.30*(vColor.g/.042),cor*.75);lz=step(.38,fract(azV*13.7));}`,
  albedo2:'',rugosidad:'if(vA<.5)diffuseColor.rgb*=.72+.5*fbm(vec2(vMundo.x+vMundo.z,vMundo.y)*3.);roughnessFactor=vid>.5?.09:(vA>.5?.45:.88);',metal:'metalnessFactor=vid>.5?0.:(vA>.5?.25:0.);',emite:'if(vid>.5)totalEmissiveRadiance+=mix(vec3(1.,.62,.28),vec3(.8,.9,1.),step(.82,azV))*lz*uNoche*(.55+.75*fbm(vMundo.xz*1.7+vMundo.y*1.3))*1.1;'})
 // láminas lejanas
 const n=V.length/8,cel=new Map(),fino=new Map(),col=new T.Color()
 for(let k=0;k<n;k++){const [t,x,y,z,a,w,h,s]=V.subarray(k*8,k*8+8),c=Math.floor(x/128)+','+Math.floor(z/128),f=Math.floor(x/32)+','+Math.floor(z/32);if(!cel.has(c))cel.set(c,new Malla());if(!fino.has(f))fino.set(f,{v:[],o:[],x:Math.floor(x/32)*32+16,z:Math.floor(z/32)*32+16});fino.get(f).v.push(k)
  const M=cel.get(c).marco(x,y,z,a),r=azar(s*1e6|0),m=METAL[r()*NM|0],W=w/2
  if(t===8||t===10)continue
  if(t===9){M.cara([[-W,0,.012],[W,0,.012],[W,h,.012],[-W,h,.012]],[0,0,1],[.008,.008,.009],0);continue}
  if(t===7){M.cara([[-W,h-.05,0],[W,h-.05,0],[W,h,0],[-W,h,0]],[0,0,1],m,0);const nb=Math.max(3,Math.round(w/.3));for(let q=0;q<=nb;q++){const X=-W+q*w/nb;M.cara([[X-.013,0,0],[X+.013,0,0],[X+.013,h,0],[X-.013,h,0]],[0,0,1],m,0)}continue}
  if(t===3){M.caja(-W,-.16,0,W,0,.85,CEM,0,'b');M.cara([[-W,0,.83],[W,0,.83],[W,h*.55,.83],[-W,h*.55,.83]],[0,0,1],m.map(v=>v*.6),0)}
  else if(t===0||t===6){const c=HOJA[r()*NH|0];M.cara([[-W,0,.012],[W,0,.012],[W,h,.012],[-W,h,.012]],[0,0,1],c,0)}
  else if(t===4)M.cara([[-W,0,.012],[W,0,.012],[W,h,.012],[-W,h,.012]],[0,0,1],m.map(v=>v*.65),1)
  else{M.cara([[-W,0,.008],[W,0,.008],[W,h,.008],[-W,h,.008]],[0,0,1],m.map(v=>v*.75),0);M.cara([[-W+.045,.045,.013],[W-.045,.045,.013],[W-.045,h-.045,.013],[-W+.045,h-.045,.013]],[0,0,1],VID,2+s*.9)}}
 for(let k=0;k<O.length/7;k++){const x=O[k*7+1],z=O[k*7+3],f=Math.floor(x/32)+','+Math.floor(z/32);if(!fino.has(f))fino.set(f,{v:[],o:[],x:Math.floor(x/32)*32+16,z:Math.floor(z/32)*32+16});fino.get(f).o.push(k)
  if(O[k*7]===0){const c=Math.floor(x/128)+','+Math.floor(z/128);if(!cel.has(c))cel.set(c,new Malla());const M=cel.get(c).marco(x,O[k*7+2],z,O[k*7+4]);M.cilindro(0,.36,0,.40,.42,.85,O[k*7+6]<.7?[.015,.015,.017]:rgb(0x2a5d9c),0,7)}}
 for(const M of cel.values()){const o=new T.Mesh(M.geo(),mat);o.receiveShadow=true;o.castShadow=false;scene.add(o)}
 const lista=[...fino.values()]
 return{mat,actualizar(c,todo){
  let mejor=null,md=1e9;for(const f of lista){const d=Math.max(Math.abs(c.x-f.x),Math.abs(c.z-f.z));if(f.m)f.m.visible=d<92;if(d>200&&f.m){scene.remove(f.m);f.m.geometry.dispose();f.m=null}if(!f.m&&d<88&&d<md){md=d;mejor=f}}
  if(!mejor)return false;const M=new Malla();for(const k of mejor.v){const q=V.subarray(k*8,k*8+8);vano(M,q[0],q[1]+Math.sin(q[4])*.004,q[2],q[3]+Math.cos(q[4])*.004,q[4],q[5],q[6],q[7])}for(const k of mejor.o){const q=O.subarray(k*7,k*7+7);terraza(M,q[0],q[1],q[2],q[3],q[4],q[5],q[6])}
  const o=new T.Mesh(M.geo(),mat);o.castShadow=o.receiveShadow=true;scene.add(o);mejor.m=o;return true}}
}
