// Luz común de toda la ciudad: sol con sombra cercana de mapa y sombra lejana calculada sobre el relieve y los techos,
// cielo visible horneado (los callejones quedan oscuros), rebote cálido y faroles de noche.
import * as T from 'three'
import {lim,mez,suave} from './util.js'
export const U={
 uAltura:{value:null},uCielo:{value:null},uSombra:{value:null},uSolDir:{value:new T.Vector3(0,1,0)},uSolColor:{value:new T.Color()},uRebote:{value:new T.Color()},
 uNoche:{value:0},uTiempo:{value:0},uFaroles:{value:Array.from({length:10},()=>new T.Vector4(0,-999,0,0))},uCam:{value:new T.Vector3()},uSuelo:{value:null},uOrto1:{value:null},uOrto2:{value:null},uOrto3:{value:null}
}
export const RUIDO=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rui(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int k=0;k<4;k++){s+=a*rui(p);p=p*2.03+17.;a*=.5;}return s;}
`
const COMUN=`
uniform sampler2D uAltura,uCielo,uSombra,uSuelo,uOrto1,uOrto2,uOrto3;uniform vec3 uSolDir,uSolColor,uRebote,uCam;uniform float uNoche,uTiempo;uniform vec4 uFaroles[10];
varying vec3 vMundo;
${RUIDO}
vec3 limpia(vec3 c){float m=mix(c.g,c.r,.35),az=smoothstep(.035,.11,c.b-c.r)*step(c.r,c.g*1.02);c.b=mix(min(c.b,m*.93),c.b,az);c.g=max(c.g,mix(c.r,c.b,.3)*.88);return c*vec3(1.16,1.18,1.12)*1.14;}
float gOcl=1.;
float alturaSuelo(vec2 p){return texture2D(uAltura,(p+512.5)/1025.).r;}
float cieloVisible(vec3 p,vec3 n){
 if(max(abs(p.x),abs(p.z))>508.)return .85+.15*n.y;
 vec3 c=texture2D(uCielo,(p.xz+n.xz*.8+512.)/1024.).rgb;float t=c.g*255./12.,y=p.y-alturaSuelo(p.xz+n.xz*.8);
 float v=mix(c.r,1.,smoothstep(0.,1.,clamp(y/(t*1.1+1.5),0.,1.)));
 return v*mix(.72,1.,n.y*.5+.5);
}
float sombraLejana(vec3 p,vec3 n){
 float d=distance(p,uCam),k=smoothstep(62.,82.,d);if(k<=0.||max(abs(p.x),abs(p.z))>1020.)return 1.;
 vec3 q=p+n*1.1;float s=texture2D(uSombra,(q.xz+1024.)/2048.).r;return mix(1.,smoothstep(-.55,.75,q.y-s),k);
}
vec3 luzFaroles(vec3 p,vec3 n){
 vec3 s=vec3(0);if(uNoche<.01)return s;
 for(int k=0;k<10;k++){vec3 d=uFaroles[k].xyz-p;float r=dot(d,d);s+=vec3(1.,.66,.34)*max(dot(n,normalize(d))*.8+.2,0.)*uFaroles[k].w/(1.6+r)*smoothstep(900.,200.,r);}
 return s*uNoche;
}
`
// opciones: vert (declaraciones), vertFin (después de transformar), frag (declaraciones), albedo, normal, acabado, emite
export function iluminar(mat,o={}){
 mat.customProgramCacheKey=()=>o.clave||mat.uuid
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U,o.uniforms||{})
  s.vertexShader='varying vec3 vMundo;\n'+(o.vert||'')+'\n'+s.vertexShader.replace('#include <project_vertex>',`${o.vertAntes||''}
#include <project_vertex>
{vec4 wP=vec4(transformed,1.);
#ifdef USE_INSTANCING
wP=instanceMatrix*wP;
#endif
vMundo=(modelMatrix*wP).xyz;}
${o.vertFin||''}`)
  s.fragmentShader=COMUN+(o.frag||'')+'\n'+s.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\nvec3 nG=normalize(cross(dFdx(vMundo),dFdy(vMundo)));'+(o.pre||''))
   .replace('#include <color_fragment>','#include <color_fragment>\n'+(o.albedo||''))
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.rugosidad||''))
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(o.metal||''))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 nM=inverseTransformDirection(normal,viewMatrix);\n'+(o.normal?o.normal+'\nnormal=normalize((viewMatrix*vec4(nM,0.)).xyz);\n':'')+'float cieloV=cieloVisible(vMundo,nM),solL=sombraLejana(vMundo,nM);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n')
   .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replaceAll('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=solL;'))
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>
 float oc=mix(.30,1.,cieloV)*gOcl;reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=oc*oc;
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*uRebote*1.5*gOcl*(1.-.45*cieloV)*(.8-.3*nM.y);
 totalEmissiveRadiance+=diffuseColor.rgb*luzFaroles(vMundo,nM);
 ${o.emite||''}`)
 }
 return mat
}
// Sombra lejana: para cada metro cuadrado, la altura por debajo de la cual no llega el sol.
export function hornearSombra(sup,sol,salida){
 const N=2048,ax=sol.x,az=sol.z,h=Math.hypot(ax,az);if(h<.02||sol.y<.01){salida.fill(sol.y<.01?1e4:-1e4);return}
 const mayorX=Math.abs(ax)>Math.abs(az),pm=mayorX?ax:az,pn=(mayorX?az:ax)/Math.abs(pm),dir=pm>0?1:-1,baja=sol.y/h*Math.hypot(1,pn)
 for(let k=1;k<N;k++){
  const a=dir>0?N-1-k:k,ant=a+dir
  for(let b=0;b<N;b++){
   let q=b+pn;q=q<0?0:q>N-1.001?N-1.001:q;const i=q|0,f=q-i
   const o0=mayorX?i*N+ant:ant*N+i,o1=mayorX?(i+1)*N+ant:ant*N+i+1
   const s0=k>1?Math.max(sup[o0],salida[o0]):sup[o0],s1=k>1?Math.max(sup[o1],salida[o1]):sup[o1]
   salida[mayorX?b*N+a:a*N+b]=s0+(s1-s0)*f-baja
  }
 }
}
export const HORAS={
 manana:{nombre:'8:10 a. m.',sol:[.80,.46,-.30],color:0xffe3bf,fuerza:4.1,cenit:0x3a70b8,horizonte:0xc6d6e2,bruma:0xbccbd8,noche:0,cielo:1.7,exp:1.2,nubes:.60,rebote:0x6d5540},
 mediodia:{nombre:'11:30 a. m.',sol:[.22,.93,.24],color:0xfff2dc,fuerza:4.6,cenit:0x3569b2,horizonte:0xc2d5e4,bruma:0xb8cad9,noche:0,cielo:1.75,exp:1.08,nubes:.63,rebote:0x7c6650},
 tarde:{nombre:'5:25 p. m.',sol:[-.86,.27,.34],color:0xffbd80,fuerza:4.6,cenit:0x3566b0,horizonte:0xe6c6a4,bruma:0xc9b3a0,noche:0,cielo:1.75,exp:1.12,nubes:.52,rebote:0x80604a},
 noche:{nombre:'7:40 p. m.',sol:[.45,.62,-.52],color:0x8fa9e0,fuerza:.42,cenit:0x0c1530,horizonte:0x453c46,bruma:0x2a2838,noche:1,cielo:1.5,exp:1.75,nubes:.45,rebote:0x33261b}
}
export function crearCielo(){
 const u={uSol:{value:new T.Vector3()},uCenit:{value:new T.Color()},uHor:{value:new T.Color()},uLuz:{value:new T.Color()},uNoche:U.uNoche,uNubes:{value:.5},uTiempo:U.uTiempo,uK:{value:1}}
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p;}`,
 fragmentShader:`varying vec3 d;uniform vec3 uSol,uCenit,uHor,uLuz;uniform float uNoche,uNubes,uTiempo,uK;${RUIDO}
 float dens(vec2 p){float b=fbm(p*.9+uTiempo*.004);b=b*.72+fbm(p*3.1-uTiempo*.006)*.28;return smoothstep(1.-uNubes-.02,1.-uNubes+.24,b);}
 void main(){
  vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,uSol),0.);
  vec3 c=mix(uHor,uCenit,pow(1.-exp(-y*3.4),.85));
  float dia=1.-uNoche;c+=uLuz*(pow(s,6.)*.10+pow(s,48.)*.22+pow(s,900.)*2.)*dia;c+=uLuz*smoothstep(.99955,.99985,s)*(dia*38.+uNoche*5.);
  if(v.y>.015){
   vec2 p=v.xz/(v.y+.11)*1.35;float n=dens(p);
   if(n>.001){float l=dens(p+uSol.xz/(uSol.y+.25)*.16),g=exp(-l*1.9);float borde=pow(s,5.);
    vec3 som=mix(uHor*.62,uCenit*.75+.06*dia,.35),bri=uLuz*(.82+borde*.9)*mix(1.,.05,uNoche)+uHor*.18;
    vec3 k=mix(som,bri,g*.85+.1*(1.-n));c=mix(c,k,n*smoothstep(.015,.16,v.y)*.94);}
  }
  if(uNoche>.5){vec2 q=v.xz/(v.y+.3)*90.;float e=h21(floor(q));c+=step(.9965,e)*smoothstep(.5,.1,length(fract(q)-.5))*.5*smoothstep(.1,.4,v.y);}
  c=mix(c,uHor,smoothstep(.02,-.08,v.y));gl_FragColor=vec4(c*uK,1.);
 }`})
 const o=new T.Mesh(new T.SphereGeometry(1,48,32),m);o.frustumCulled=false;o.renderOrder=-10;o.scale.setScalar(5000);return o
}
export function ponerHora(clave,{renderer,scene,sol,cielo,sup,sombra}){
 const h=HORAS[clave],s=new T.Vector3(...h.sol).normalize();U.uSolDir.value.copy(s);U.uNoche.value=h.noche;U.uRebote.value.set(h.rebote);
 sol.color.set(h.color);sol.intensity=h.fuerza;U.uSolColor.value.copy(sol.color).multiplyScalar(h.fuerza)
 const c=cielo.material.uniforms;c.uSol.value.copy(s);c.uCenit.value.set(h.cenit);c.uHor.value.set(h.horizonte);c.uLuz.value.set(h.color);c.uNubes.value=h.nubes;c.uK.value=h.noche?.5:1.05
 hornearSombra(sup,s,sombra.image.data);sombra.needsUpdate=true
 const p=new T.PMREMGenerator(renderer),e=new T.Scene(),cc=cielo.clone();cc.material=cielo.material.clone();for(const k in c)cc.material.uniforms[k]={value:c[k].value};const gris=c=>{const l=c.r*.3+c.g*.55+c.b*.15;c.lerp(new T.Color(l,l,l*.98),.5)};cc.material.uniforms.uCenit.value=c.uCenit.value.clone();cc.material.uniforms.uHor.value=c.uHor.value.clone();gris(cc.material.uniforms.uCenit.value);gris(cc.material.uniforms.uHor.value);cc.scale.setScalar(50)
 e.add(cc);const viejo=scene.environment;const rt=p.fromScene(e,.02,.1,100);scene.environment=rt.texture;scene.environmentIntensity=h.cielo*(h.noche?2.2:1.0);p.dispose()
 if(scene.userData.rt)scene.userData.rt.dispose();scene.userData.rt=rt
 return h
}
