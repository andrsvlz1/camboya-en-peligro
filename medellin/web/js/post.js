// Posproceso: una sola pasada de escena con MSAA; de su profundidad salen la oclusión de contacto, la bruma del valle y los haces de sol.
import * as T from 'three'
import {MOVIL} from './util.js'
import {U} from './luz.js'
const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}'
export class Post{
 constructor(r){
  this.r=r;this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.inv=r.capabilities.reversedDepthBuffer?1:0
  const f={type:T.HalfFloatType,depthBuffer:false}
  this.escena=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:MOVIL?2:4,depthTexture:new T.DepthTexture(4,4,T.FloatType)})
  this.ao=[0,1].map(()=>new T.WebGLRenderTarget(4,4,{depthBuffer:false}));this.b=Array.from({length:6},()=>new T.WebGLRenderTarget(4,4,f));this.c=Array.from({length:5},()=>new T.WebGLRenderTarget(4,4,f))
  const inv=`float lin(float z){vec4 p=uInvP*vec4(0.,0.,${this.inv?'z':'z*2.-1.'},1.);return -p.z/p.w;}
vec3 vista(vec2 c,float z){vec4 p=uInvP*vec4(c*2.-1.,${this.inv?'z':'z*2.-1.'},1.);return p.xyz/p.w;}`
  this.lejosZ=this.inv?'(z<=0.)':'(z>=1.)'
  const mat=(fs,un)=>new T.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 u;'+fs,uniforms:un,depthTest:false,depthWrite:false})
  const P={uInvP:{value:new T.Matrix4()},uP:{value:new T.Matrix4()},tZ:{value:this.escena.depthTexture},uTam:{value:new T.Vector2()}}
  this.P=P
  this.mAO=mat(`uniform mat4 uInvP,uP;uniform sampler2D tZ;uniform vec2 uTam;${inv}
  float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  void main(){float z=texture2D(tZ,u).r;if${this.lejosZ}{gl_FragColor=vec4(1.);return;}
   vec3 p=vista(u,z);vec2 e=1./uTam;
   vec3 dx1=vista(u+vec2(e.x,0),texture2D(tZ,u+vec2(e.x,0)).r)-p,dx2=p-vista(u-vec2(e.x,0),texture2D(tZ,u-vec2(e.x,0)).r);
   vec3 dy1=vista(u+vec2(0,e.y),texture2D(tZ,u+vec2(0,e.y)).r)-p,dy2=p-vista(u-vec2(0,e.y),texture2D(tZ,u-vec2(0,e.y)).r);
   vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2));
   float R=min(1.1,.10*-p.z+.35),esc=R*uP[1][1]*.5/-p.z,g=ig(gl_FragCoord.xy)*6.2832,o=0.;esc=min(esc,.12);
   for(int k=0;k<14;k++){float t=(float(k)+.5)/14.,a=g+float(k)*2.39996;vec2 q=u+vec2(cos(a)*uTam.y/uTam.x,sin(a))*esc*t;vec3 s=vista(q,texture2D(tZ,q).r)-p;float d2=dot(s,s);
    o+=max(dot(s,n)-.015*-p.z*.12-.012,0.)/(sqrt(d2)+.02)*smoothstep(R*R*1.6,0.,d2);}
   gl_FragColor=vec4(pow(clamp(1.-o/14.*2.6,0.,1.),1.25));}`,P)
  this.mBl=mat(`uniform sampler2D tA,tZ;uniform vec2 uD;uniform mat4 uInvP;${inv}
  void main(){float z0=lin(texture2D(tZ,u).r),s=0.,w=0.;for(int k=-4;k<=4;k++){vec2 q=u+uD*float(k);float g=exp(-float(k*k)*.09)*exp(-abs(lin(texture2D(tZ,q).r)-z0)*(6./(1.+z0*.15)));s+=texture2D(tA,q).r*g;w+=g;}gl_FragColor=vec4(s/w);}`,{tA:{value:null},tZ:P.tZ,uD:{value:new T.Vector2()},uInvP:P.uInvP})
  this.mBaja=mat(`uniform sampler2D t;uniform vec2 e;uniform float k;void main(){vec3 c=vec3(0);c+=texture2D(t,u).rgb*4.;c+=texture2D(t,u+e).rgb+texture2D(t,u-e).rgb+texture2D(t,u+vec2(e.x,-e.y)).rgb+texture2D(t,u+vec2(-e.x,e.y)).rgb;c/=8.;if(k>0.){c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));c*=max(l-k,0.)/(l+.001);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},e:{value:new T.Vector2()},k:{value:0}})
  this.mSube=mat(`uniform sampler2D t,g;uniform vec2 e;void main(){vec3 c=texture2D(t,u+e*vec2(1,1)).rgb+texture2D(t,u+e*vec2(-1,1)).rgb+texture2D(t,u+e*vec2(1,-1)).rgb+texture2D(t,u+e*vec2(-1,-1)).rgb;c+=2.*(texture2D(t,u+vec2(e.x,0)*1.4).rgb+texture2D(t,u-vec2(e.x,0)*1.4).rgb+texture2D(t,u+vec2(0,e.y)*1.4).rgb+texture2D(t,u-vec2(0,e.y)*1.4).rgb);gl_FragColor=vec4(texture2D(g,u).rgb+c/12.*.85,1.);}`,{t:{value:null},g:{value:null},e:{value:new T.Vector2()}})
  this.C={tC:{value:this.escena.texture},tZ:P.tZ,tA:{value:null},tB:{value:null},uInvP:P.uInvP,uInvV:{value:new T.Matrix4()},uSol:U.uSolDir,uLuz:{value:new T.Color()},uBruma:{value:new T.Color()},uExp:{value:1},uNoche:U.uNoche,uCam:{value:new T.Vector3()},uTiempo:U.uTiempo,uSolP:{value:new T.Vector3()},uAO:{value:1},uDir:{value:0}}
  this.mFin=mat(`uniform sampler2D tC,tZ,tA,tB;uniform mat4 uInvP,uInvV;uniform vec3 uSol,uLuz,uBruma,uCam,uSolP;uniform float uExp,uNoche,uTiempo,uAO,uDir;${inv}
  float az(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 agx(vec3 v){const mat3 i=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
   v=i*v;v=clamp(log2(max(v,1e-10)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
   float l=dot(v,vec3(.2126,.7152,.0722));v=pow(v,vec3(1.13,1.14,1.15));v=l*0.+v;float l2=dot(v,vec3(.2126,.7152,.0722));v=l2+1.24*(v-l2);
   const mat3 o=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return pow(max(o*v,0.),vec3(2.2));}
  void main(){
   vec3 c=texture2D(tC,u).rgb;float z=texture2D(tZ,u).r;bool cielo=${this.lejosZ};float ao=texture2D(tA,u).r;
   vec3 vp=vista(u,cielo?${this.inv?'.00001':'.99999'}:z),w=(uInvV*vec4(vp,1.)).xyz,rd=normalize(w-uCam);float d=length(w-uCam),s=max(dot(rd,uSol),0.);
   if(!cielo){
    float lum=dot(c,vec3(.3,.6,.1));c*=mix(1.,ao,uAO*mix(1.,.6,smoothstep(.6,2.2,lum)));
    float y0=max(uCam.y+60.,0.),y1=max(w.y+60.,0.),H=210.,dy=y1-y0;float den=.000125*(abs(dy)<1.?exp(-y0/H):(exp(-y0/H)-exp(-y1/H))*H/dy)*1.9;
    float f=1.-exp(-d*den-pow(d*.000075,1.6));vec3 b=uBruma*(1.-uNoche*.25)+uLuz*pow(s,8.)*.35*(1.-uNoche);c=mix(c,b,clamp(f,0.,.97));
   }
   if(uSolP.z>0.&&uNoche<.5){vec2 dl=(uSolP.xy-u)/22.;vec2 q=u+dl*az(gl_FragCoord.xy+uTiempo);float r=0.;for(int k=0;k<22;k++){float zz=texture2D(tZ,q).r;r+=${this.inv?'step(zz,0.)':'step(1.,zz)'};q+=dl;}c+=uLuz*r/22.*pow(s,5.)*.20*uSolP.z;}
   c+=texture2D(tB,u).rgb*mix(.045,.10,uNoche);
   c*=uExp*(1.-.34*pow(length((u-.5)*vec2(1.15,1.)),2.4)*1.6);
   if(uDir<.5)c=agx(c);
   c=mix(c,c*c*(3.-2.*c),mix(.42,.16,uNoche));
   c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(az(gl_FragCoord.xy+fract(uTiempo)*61.)-.5)*.014;gl_FragColor=vec4(c,1.);}`,this.C)
 }
 tam(w,h){this.escena.setSize(w,h);this.w=w;this.h=h;for(const a of this.ao)a.setSize(w>>1,h>>1);this.P.uTam.value.set(w>>1,h>>1);this.b.forEach((t,k)=>t.setSize(Math.max(2,w>>k+1),Math.max(2,h>>k+1)));this.c.forEach((t,k)=>t.setSize(Math.max(2,w>>k+1),Math.max(2,h>>k+1)))}
 pasa(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.q,this.cam)}
 dibujar(scene,cam,h){
  const r=this.r;r.setRenderTarget(this.escena);r.clear();r.render(scene,cam);this.llamadas=r.info.render.calls;this.tri=r.info.render.triangles
  this.P.uInvP.value.copy(cam.projectionMatrixInverse);this.P.uP.value.copy(cam.projectionMatrix)
  this.pasa(this.mAO,this.ao[0]);const B=this.mBl.uniforms
  B.tA.value=this.ao[0].texture;B.uD.value.set(2/this.w,0);this.pasa(this.mBl,this.ao[1]);B.tA.value=this.ao[1].texture;B.uD.value.set(0,2/this.h);this.pasa(this.mBl,this.ao[0])
  const D=this.mBaja.uniforms;let f=this.escena;this.b.forEach((t,k)=>{D.t.value=f.texture;D.e.value.set(1/f.width,1/f.height);D.k.value=k?0:1.1;this.pasa(this.mBaja,t);f=t})
  const S=this.mSube.uniforms;for(let k=4;k>=0;k--){S.t.value=f.texture;S.g.value=this.b[k].texture;S.e.value.set(1/f.width,1/f.height);this.pasa(this.mSube,this.c[k]);f=this.c[k]}
  const C=this.C;C.tA.value=this.ao[0].texture;C.tB.value=this.c[0].texture;C.uInvV.value.copy(cam.matrixWorld);C.uCam.value.copy(cam.position);C.uBruma.value.set(h.bruma);C.uLuz.value.set(h.color);C.uExp.value=h.exp
  const s=U.uSolDir.value.clone().multiplyScalar(1000).add(cam.position),dl=s.clone().sub(cam.position).normalize().dot(cam.getWorldDirection(new T.Vector3()));s.project(cam);C.uSolP.value.set(s.x*.5+.5,s.y*.5+.5,dl>0?T.MathUtils.smoothstep(dl,.1,.6):0)
  this.pasa(this.mFin,null)
 }
}
