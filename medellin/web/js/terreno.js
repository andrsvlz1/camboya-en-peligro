// Terreno: 1 m de detalle en el núcleo (±512 m), 16 m hasta 2 km y 48 m hasta los cerros del otro lado del valle.
import * as T from 'three'
import {leer,textura} from './util.js'
import {iluminar,U} from './luz.js'
export let H1,H2,H3
const bil=(H,n,paso,medio,x,z)=>{let a=(x+medio)/paso,b=(z+medio)/paso;a=a<0?0:a>n-1.001?n-1.001:a;b=b<0?0:b>n-1.001?n-1.001:b;const i=a|0,j=b|0,f=a-i,g=b-j,o=j*n+i;return(H[o]*(1-f)+H[o+1]*f)*(1-g)+(H[o+n]*(1-f)+H[o+n+1]*f)*g}
export const altura=(x,z)=>{const d=Math.max(Math.abs(x),Math.abs(z));return d<511.5?bil(H1,1025,1,512,x,z):d<2040?bil(H2,513,8,2048,x,z):bil(H3,513,48,12288,x,z)}
export async function cargarAlturas(D='datos/'){
 const de=async(f,e,o)=>Float32Array.from(new Uint16Array(await leer(D+f)),v=>v/e+o)
 ;[H1,H2,H3]=await Promise.all([de('h1.bin',200,0),de('h2.bin',60,-40),de('h3.bin',30,-500)])
}
// Baja el suelo bajo las rampas de las escaleras para que la ladera no las atraviese.
export function tallar(puntos,ancho){
 for(let k=0;k<puntos.length-1;k++){const [a,b]=[puntos[k],puntos[k+1]],dx=b[0]-a[0],dz=b[2]-a[2],L=dx*dx+dz*dz
  for(let z=Math.floor(Math.min(a[2],b[2])-5);z<=Math.max(a[2],b[2])+5;z++)for(let x=Math.floor(Math.min(a[0],b[0])-5);x<=Math.max(a[0],b[0])+5;x++){
   const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/L)),d=Math.hypot(x-a[0]-dx*t,z-a[2]-dz*t);if(d>ancho+1.5)continue
   const y=a[1]+(b[1]-a[1])*t-.35,o=(z+512)*1025+x+512,f=d<ancho?1:1-(d-ancho)/1.5;if(H1[o]>y)H1[o]=H1[o]*(1-f)+y*f}
 }
}
export async function crearTerreno(scene){
 const [asf,asfN,con,conN,pasto]=await Promise.all([textura('texturas/asphalt_02.webp'),textura('texturas/asphalt_02N.webp',{srgb:false}),textura('texturas/concrete_pavement_02.webp'),textura('texturas/concrete_pavement_02N.webp',{srgb:false}),textura('texturas/cesped.webp')])
 const tA=new T.DataTexture(H1,1025,1025,T.RedFormat,T.FloatType);tA.magFilter=tA.minFilter=T.LinearFilter;tA.needsUpdate=true;U.uAltura.value=tA
 const mat=iluminar(new T.MeshStandardMaterial({roughness:.95,metalness:0}),{clave:'terreno',uniforms:{tAsf:{value:asf},tAsfN:{value:asfN},tCon:{value:con},tConN:{value:conN},tPas:{value:pasto}},
 frag:`uniform sampler2D tAsf,tAsfN,tCon,tConN,tPas;float gRug,gEsc;vec3 gN;
 vec3 orto(vec2 p){float d=max(abs(p.x),abs(p.y));vec3 c;if(d<382.)c=texture2D(uOrto1,(p+384.)/768.*vec2(1,-1)+vec2(0,1)).rgb;else if(d<1534.)c=texture2D(uOrto2,(p+1536.)/3072.*vec2(1,-1)+vec2(0,1)).rgb;else c=texture2D(uOrto3,(p+6144.)/12288.*vec2(1,-1)+vec2(0,1)).rgb;return limpia(c);}`,
 pre:`vec2 P=vMundo.xz;float dC=distance(vMundo,cameraPosition);vec3 oc0=orto(P);gN=vec3(0);gRug=.95;vec3 aT;float bor=max(abs(P.x),abs(P.y));
 vec3 monte=mix(vec3(.030,.052,.018),vec3(.075,.095,.035),fbm(P*.013))*(.6+.8*fbm(P*.11));
 vec3 lej=oc0;if(bor>6100.)lej=monte;
 float verde=clamp((2.*oc0.g-oc0.r-oc0.b)*14.,0.,1.);lej=mix(lej,lej*(.7+.65*fbm(P*.16)),verde*.8);
 float cer=(1.-smoothstep(90.,230.,dC))*(1.-smoothstep(500.,511.,bor));
 if(cer>0.){
  vec3 m=texture2D(uSuelo,(P+512.)/1024.*vec2(1,-1)+vec2(0,1)).rgb;float sd=(m.r*255.-128.)/32.,veg=smoothstep(.25,.7,m.g+(fbm(P*1.7)-.5)*.5),pc=(m.b*255.-128.)/64.,cam=smoothstep(-.04,.04,pc)*(1.-smoothstep(-.03,.03,sd));veg*=1.-cam;
  float man=fbm(P*.35),man2=fbm(P*2.3);vec3 tinte=oc0/(dot(oc0,vec3(.333))+.02);
  vec3 as=texture2D(tAsf,P*.32).rgb*(.62+.55*man)*vec3(1.02,1.,.97);as=mix(as,as*.6,smoothstep(.62,.7,fbm(P*.8+9.))*.6);
  vec3 co=texture2D(tCon,P*.42).rgb*mix(vec3(1),tinte,.18)*(.72+.5*man)*(.8+.35*man2);vec3 ti=mix(vec3(.20,.155,.115),vec3(.31,.27,.22),man2)*(.7+.5*man);co=mix(mix(co*.82,ti,smoothstep(.35,.62,fbm(P*.6+40.))*.75),co*1.10,cam);co*=1.-.40*smoothstep(.10,.0,abs(pc+.02))*(1.-smoothstep(-.03,.03,sd));
  vec3 pa=texture2D(tPas,P*.55).rgb*mix(vec3(.62,1.02,.34),vec3(1.0,1.22,.50),man)*1.02;pa=mix(pa,vec3(.12,.075,.045)*(.7+.7*man2),smoothstep(.62,.82,man2)*.42);
  float via=smoothstep(-.03,.03,sd),and_=0.;
  vec3 nA=texture2D(tAsfN,P*.32).xyz*2.-1.,nC=texture2D(tConN,P*.42).xyz*2.-1.;
  vec3 g=mix(co,pa,veg);vec3 nn=vec3(nC.x,0.,-nC.y)*.7*(1.-veg)+vec3(man2-.5,0.,fbm(P*2.3+31.)-.5)*veg*.9;
  vec3 nS=normalize(vNormal);nS=inverseTransformDirection(nS,viewMatrix);float pen=length(nS.xz)/max(nS.y,.2);
  gEsc=0.;
  if(gEsc>0.){float h=vMundo.y/.17,w=fwidth(h),f=fract(h),v=1.-smoothstep(.12,.55,w),an=clamp(pen*.62,.2,.55),r=smoothstep(an+w,an-w,f)*smoothstep(-w,w,f);vec3 dir=normalize(vec3(nS.x,0.001,nS.z));
   nn=mix(nn,mix(vec3(0),dir*2.6,r)+mix(-nS*vec3(1,0,1)*.85,vec3(0),r),gEsc*v);g*=mix(1.,mix(1.08,.52,r)-.2*smoothstep(.86,1.,f),gEsc*v);}
  g=mix(g,co*1.12*vec3(1.02,1.,.96),and_);g*=1.-.55*smoothstep(.05,.0,abs(sd+.02));
  float cod=floor(texelFetch(uCielo,ivec2(clamp(P+512.,0.,1023.)),0).b*255./60.+.5);
  as*=1.-.55*smoothstep(.022,.004,abs(fbm(P*.9+3.)-.47))*smoothstep(.40,.62,fbm(P*.13+50.));
  if(cod>.5&&cod<1.5){ // concreto viejo: gris, parchado, con grietas finas y juntas cada 3 m
   vec2 q=P/vec2(3.,3.),f=abs(fract(q)-.5),w=fwidth(q);float pa_=step(.60,h21(floor(P/vec2(2.7,3.6)+vec2(fbm(P*.3)*.4,0.)))),lj=1.-smoothstep(30.,80.,distance(vMundo,cameraPosition));
   as=vec3(.292,.286,.272)*(.74+.40*man)*(.84+.32*fbm(P*2.1))*(.88+.24*fbm(P*13.))*mix(1.,.82,pa_);
   as*=1.-.42*lj*smoothstep(.020,.003,abs(fbm(P*.85+3.)-.5))*smoothstep(.34,.52,fbm(P*.17+50.));as*=1.-.30*lj*smoothstep(.016,.002,abs(fbm(P*1.7+23.)-.5))*smoothstep(.50,.62,fbm(P*.23+9.));
   as*=1.-.40*max(smoothstep(.5-.006-w.x,.5,f.x),smoothstep(.5-.006-w.y,.5,f.y));}
  else if(cod>1.5&&cod<2.5){vec2 q=P/vec2(.21,.105);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5),w=fwidth(q);float j=max(smoothstep(.5-.04-w.x,.5-.01,f.x),smoothstep(.5-.08-w.y,.5-.02,f.y)),lod=1.-smoothstep(.25,.7,max(w.x,w.y));as=vec3(.215,.205,.19)*(.72+.5*man)*(1.+(h21(floor(q))-.5)*.45*lod);as*=1.-.5*j*lod;}
  else if(cod>2.5)as=ti*1.15;
  aT=mix(g,as,via);nn=mix(nn,vec3(nA.x,0.,-nA.y)*.55,via);gN=nn*cer;gRug=mix(.92,mix(.86,.6,smoothstep(.6,.75,man)),via);aT=mix(lej,aT,cer);
 }else aT=lej;`,
 albedo:'diffuseColor.rgb=aT;',rugosidad:'roughnessFactor=gRug;',normal:'nM=normalize(nM+gN);'})
 const grupo=new T.Group(),nivel=[]
 // Placas de 128 m con tres niveles de detalle y faldón para tapar las juntas
 const indices=[1,2,4,8].map(p=>{const i=[],n=129;for(let z=0;z<128;z+=p)for(let x=0;x<128;x+=p){const a=z*n+x,b=a+p,c=a+p*n,d=c+p;i.push(a,c,b,b,c,d)}
  const B=n*n;for(let k=0;k<128;k+=p){i.push(k,k+p,B+k, B+k,k+p,B+k+p);const f=128*n;i.push(f+k,B+n+k,f+k+p, f+k+p,B+n+k,B+n+k+p);i.push(k*n,B+2*n+k,(k+p)*n,(k+p)*n,B+2*n+k,B+2*n+k+p);i.push(k*n+128,(k+p)*n+128,B+3*n+k,B+3*n+k,(k+p)*n+128,B+3*n+k+p)}
  return new T.BufferAttribute(new Uint32Array(i),1)})
 for(let cz=0;cz<8;cz++)for(let cx=0;cx<8;cx++){
  const n=129,p=new Float32Array((n*n+4*n)*3),m=new Float32Array((n*n+4*n)*3);let y0=1e9,y1=-1e9
  const en=(o,x,z,baja)=>{const X=cx*128+x,Z=cz*128+z,h=H1[Z*1025+X],l=H1[Z*1025+Math.max(0,X-1)],r=H1[Z*1025+Math.min(1024,X+1)],u=H1[Math.max(0,Z-1)*1025+X],d=H1[Math.min(1024,Z+1)*1025+X],a=l-r,b=u-d,q=Math.hypot(a,2,b)
   p[o]=X-512;p[o+1]=h-baja;p[o+2]=Z-512;m[o]=a/q;m[o+1]=2/q;m[o+2]=b/q;y0=Math.min(y0,h-baja);y1=Math.max(y1,h)}
  for(let z=0;z<n;z++)for(let x=0;x<n;x++)en((z*n+x)*3,x,z,0)
  for(let k=0;k<n;k++){const B=n*n;en((B+k)*3,k,0,8);en((B+n+k)*3,k,128,8);en((B+2*n+k)*3,0,k,8);en((B+3*n+k)*3,128,k,8)}
  const P=new T.BufferAttribute(p,3),N=new T.BufferAttribute(m,3),g=new T.BufferGeometry();g.setAttribute('position',P);g.setAttribute('normal',N);g.setIndex(indices[1])
  const cxm=cx*128-448,czm=cz*128-448;g.boundingSphere=new T.Sphere(new T.Vector3(cxm,(y0+y1)/2,czm),Math.hypot(91,(y1-y0)/2));g.boundingBox=new T.Box3(new T.Vector3(cxm-64,y0,czm-64),new T.Vector3(cxm+64,y1,czm+64))
  const o=new T.Mesh(g,mat);o.receiveShadow=o.castShadow=true;grupo.add(o);nivel.push([o,cxm,czm])
 }
 const lejos=(paso,medio,hueco,f)=>{const n=2*medio/paso+1,p=new Float32Array(n*n*3),i=[];for(let z=0;z<n;z++)for(let x=0;x<n;x++){const X=x*paso-medio,Z=z*paso-medio,o=(z*n+x)*3;p[o]=X;p[o+1]=f(X,Z);p[o+2]=Z
   if(x<n-1&&z<n-1&&!(X>=-hueco&&X<hueco&&Z>=-hueco&&Z<hueco)){const a=z*n+x;i.push(a,a+n,a+1,a+1,a+n,a+n+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();const o=new T.Mesh(g,mat);o.receiveShadow=false;grupo.add(o);return o}
 lejos(16,2048,512,(x,z)=>bil(H2,513,8,2048,x,z)-(Math.max(Math.abs(x),Math.abs(z))<513?.6:0));lejos(48,12288,2016,(x,z)=>bil(H3,513,48,12288,x,z)-(Math.max(Math.abs(x),Math.abs(z))<2100?7:0))
 scene.add(grupo)
 return{mat,actualizar(c){for(const [o,x,z] of nivel){const d=Math.max(Math.abs(c.x-x),Math.abs(c.z-z))-64,k=d<45?0:d<150?1:d<320?2:3;if(o.geometry.index!==indices[k])o.geometry.setIndex(indices[k])}}}
}
