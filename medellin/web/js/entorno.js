// Valle lejano, postes con cables, faroles y metrocable (Línea J, sobre su trazado y pilonas reales).
import * as T from 'three'
import {azar,Malla,rgb} from './util.js'
import {iluminar,U} from './luz.js'
import {altura} from './terreno.js'
export function crearLejos(scene,L){
 const g=new T.InstancedBufferGeometry(),b=new T.BoxGeometry(1,1,1);b.translate(0,.5,0);const ix=[...b.index.array];ix.splice(18,6);g.setIndex(ix);g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal)
 const n=L.length/7;for(let k=0;k<n;k++)if(L[k*7+3]*L[k*7+4]>2200&&L[k*7+5]>35)L[k*7+5]=13; // manzanas enteras con la altura de una sola torre
 const a=new Float32Array(n*4),c=new Float32Array(n*3);for(let k=0;k<n;k++){a.set([L[k*7],L[k*7+1]-6,L[k*7+2],L[k*7+6]],k*4);c.set([L[k*7+3],L[k*7+5]+6,L[k*7+4]],k*3)}
 g.setAttribute('aP',new T.InstancedBufferAttribute(a,4));g.setAttribute('aE',new T.InstancedBufferAttribute(c,3));g.instanceCount=n
 const m=iluminar(new T.MeshStandardMaterial({roughness:.8}),{clave:'lejos',vert:'attribute vec4 aP;attribute vec3 aE;varying vec3 vL;varying vec4 vI;varying vec3 vNo;',
  vertAntes:'float cs=cos(aP.w),sn=sin(aP.w);transformed*=aE;vL=vec3(position.x*aE.x+position.z*aE.z,transformed.y-6.,aE.y-6.);transformed=vec3(transformed.x*cs+transformed.z*sn,transformed.y,-transformed.x*sn+transformed.z*cs)+aP.xyz;vI=aP;vec3 nr=vec3(normal.x*cs+normal.z*sn,normal.y,-normal.x*sn+normal.z*cs);vNo=nr;vNormal=normalize(normalMatrix*nr);',
  frag:`varying vec3 vL;varying vec4 vI;varying vec3 vNo;float gV,gL;vec3 orto(vec2 p){float d=max(abs(p.x),abs(p.y));return limpia(d<1534.?texture2D(uOrto2,(p+1536.)/3072.*vec2(1,-1)+vec2(0,1)).rgb:texture2D(uOrto3,(p+6144.)/12288.*vec2(1,-1)+vec2(0,1)).rgb);}`,
  pre:`vec3 aT;gV=0.;gL=0.;float s0=h21(vI.xz*.37),dC=distance(vMundo,cameraPosition);if(vNo.y>.5)aT=orto(vMundo.xz);else{vec3 br=mix(vec3(.42,.20,.125),vec3(.62,.56,.48),step(.58,s0));if(s0>.78)br=vec3(.74,.72,.67);if(vL.z>24.)br=mix(vec3(.50,.27,.17),vec3(.72,.70,.66),step(.4,s0));
   vec2 q=vL.xy/vec2(2.6,2.75),f=fract(q);float w=step(.24,f.x)*step(f.x,.76)*step(.34,f.y)*step(f.y,.80)*step(0.,vL.y)*step(vL.y,vL.z-.5);float av=1.-smoothstep(.25,.7,fwidth(q.x)+fwidth(q.y));gV=mix(.24,w,av);aT=mix(br*(.8+.3*rui(vL.xy*.4)),vec3(.05,.065,.08),gV);aT*=mix(.7,1.,smoothstep(0.,4.,vL.y));float e=max(1.,exp2(ceil(log2(max(fwidth(q.x),fwidth(q.y))*1.6))));vec2 Q=floor(q/e);float en_=step(e<1.5?.62:.74,h21(Q+floor(s0*999.)));gL=(e<1.5?w:.42*step(1.,vL.y))*en_*(.5+.7*h21(Q+3.7))*step(vL.y,vL.z);}`,
  albedo:'diffuseColor.rgb=aT;',rugosidad:'roughnessFactor=mix(.85,.25,gV*step(.3,1.-vNo.y));',normal:'nM=normalize(vNo);',emite:'totalEmissiveRadiance+=mix(vec3(1.,.58,.24),vec3(.85,.92,1.),step(.8,fract(s0*7.7)))*gL*uNoche*1.25;'})
 const o=new T.Mesh(g,m);o.frustumCulled=false;scene.add(o)
 // alumbrado del valle: un punto por cada tres edificios
 const p=[];for(let k=0;k<n;k+=3)p.push(L[k*7]+6,L[k*7+1]+7,L[k*7+2]+6);const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uNoche:U.uNoche,uTiempo:U.uTiempo},vertexShader:'varying float s;uniform float uTiempo;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;s=fract(position.x*.731+position.z*.397);gl_PointSize=clamp(2600./-v.z,1.6,7.)*(1.+.12*sin(uTiempo*3.+s*60.));}',fragmentShader:'varying float s;uniform float uNoche;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(.95,.93,.85),step(.6,s))*smoothstep(.5,.05,d)*1.5*uNoche,1.);}'})
 const pt=new T.Points(pg,pm);pt.frustumCulled=false;scene.add(pt);return pt
}
const ropaMat=(o,cl)=>iluminar(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...o}),{clave:cl,vert:'attribute float aAcabado;varying float vA;',vertFin:'vA=aAcabado;',frag:'varying float vA;',rugosidad:'roughnessFactor=vA>1.5?.08:(vA>.5?.38:.88);',metal:'metalnessFactor=vA>.5&&vA<1.5?.35:0.;',emite:'if(vA>2.5)totalEmissiveRadiance+=vec3(1.,.72,.42)*uNoche*14.;'})
export function crearPostes(scene,P,extra=[]){
 const M=new Malla(),r=azar(99),GR=rgb(0x9b968d),cab=[],pts=[]
 for(const [x,y,z,a] of P){M.marco(x,y,z,a);M.cilindro(0,-.4,0,.16,.10,8.9,GR,0,9);M.caja(-.9,7.9,-.05,.9,8.0,.05,GR);M.caja(-.55,7.3,-.05,.55,7.38,.05,GR);for(const X of [-.8,-.3,.3,.8])M.cilindro(X,8,0,.045,.03,.14,rgb(0x6b3b2a),0,6)
  M.tubo([0,7.0,0],[0,7.5,1.5],.035,GR,1,5);M.caja(-.13,7.42,1.35,.13,7.52,2.0,rgb(0x4a4d50),1);M.caja(-.10,7.40,1.4,.10,7.42,1.95,[.95,.9,.8],3);const s=Math.sin(a),c=Math.cos(a);pts.push([x+s*1.7,y+7.3,z+c*1.7]);if(r()<.28){M.cilindro(.35,6.0,0,.25,.25,.75,rgb(0x8c9092),1,12)}
  if(r()<.5)M.caja(-.2,1.2,.1,.2,1.75,.13,rgb([0xd9d4c5,0xc0392b,0x2e6da4][r()*3|0]))}
 // líneas eléctricas entre postes vecinos, y acometidas sueltas
 const lin=(a,b,c)=>{let p=null;for(let k=0;k<=9;k++){const t=k/9,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-c*4*t*(1-t),a[2]+(b[2]-a[2])*t];if(p)cab.push(...p,...q);p=q}}
 P.forEach((p,i)=>{const v=P.map((q,j)=>[Math.hypot(q[0]-p[0],q[2]-p[2]),j]).filter(q=>q[1]>i&&q[0]<44).sort((a,b)=>a[0]-b[0]).slice(0,2);for(const [d,j] of v){const q=P[j];for(const [o,h,s] of [[-.8,8.14,.5],[-.3,8.14,.55],[.3,8.14,.48],[.8,8.14,.6],[-.4,7.3,.9],[.1,7.0,1.1],[.3,6.8,1.0]])lin([p[0]+Math.cos(p[3])*o,p[1]+h,p[2]-Math.sin(p[3])*o],[q[0]+Math.cos(q[3])*o,q[1]+h,q[2]-Math.sin(q[3])*o],s*d/30)}
  for(let k=0;k<4;k++){const a=p[3]+Math.PI+(r()-.5)*2.6,d=5+r()*9;const x=p[0]+Math.sin(a)*d,z=p[2]+Math.cos(a)*d;lin([p[0],p[1]+6.9,p[2]],[x,Math.max(altura(x,z)+3.2+r()*3,p[1]+2),z],.35)}})
 const o=new T.Mesh(M.geo(),ropaMat({},'postes'));o.castShadow=o.receiveShadow=true;scene.add(o)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(cab,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:0x111214,transparent:true,opacity:.8}));scene.add(l)
 for(const q of extra)pts.push(q)
 return{pts,actualizar(c){const s=pts.map((p,i)=>[(p[0]-c.x)**2+(p[1]-c.y)**2+(p[2]-c.z)**2,i]).sort((a,b)=>a[0]-b[0]);for(let k=0;k<10;k++){const p=pts[s[k][1]];U.uFaroles.value[k].set(p[0],p[1],p[2],(p[3]||30)*Math.max(0,1-Math.sqrt(s[k][0])/110))}}}
}
