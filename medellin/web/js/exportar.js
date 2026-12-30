// Saca la geometría de las casas, andenes, escaleras, rejas y techitos de un rectángulo, para usarla en otro motor.
import {pisoAlto} from './pisos.js'
import {plataformaEn} from './cable.js'
// Formato: por grupo, posiciones Int16 (escala q), normales Int8 y color Uint8 (sRGB). Triángulos sueltos ya indexados.
export async function exportar(J,{cx=-70,cz=95,bx=102,bz=112,base=60,lejos=318,nombre='juan23'}={}){
 // se recorre la zona para que nazcan todas las rejas, matas y árboles; las matas se recogen en cada parada
 const VE={},vistas=new Set(),pr=new Map(),mm=new J.T.Matrix4(),vp=new J.T.Vector3(),vq=new J.T.Quaternion(),ve=new J.T.Vector3(),vc=new J.T.Color()
 const recoge=()=>J.scene.traverse(o=>{if(!o.isInstancedMesh)return;const cl=o.material.customProgramCacheKey?.()||'';const es=o.count&&(o.geometry.attributes.uv&&/hoja/.test(cl)?'a':/verde/.test(cl)?'v':0);if(!es)return
  let id=pr.get(o.geometry);if(id===undefined){id=pr.size;pr.set(o.geometry,id);VE[id]={es,m:[],mapa:es==='a'?(o.material.userData.mapa||''):''}}
  for(let k=0;k<o.count;k++){o.getMatrixAt(k,mm);mm.decompose(vp,vq,ve);if(Math.abs(vp.x-cx)>bx+14||Math.abs(vp.z-cz)>bz+14)continue;const h=id+'|'+vp.x.toFixed(2)+'|'+vp.z.toFixed(2);if(vistas.has(h))continue;vistas.add(h);if(o.instanceColor)o.getColorAt(k,vc);else vc.setRGB(1,1,1);VE[id].m.push(vp.x-cx,vp.y-base,vp.z-cz,2*Math.atan2(vq.y,vq.w),ve.x,ve.y,vc.r,vc.g,vc.b)}})
 for(const [a,b] of [[0,0],[-60,-70],[60,-70],[60,0],[60,70],[-60,70],[-60,0],[0,0]]){const X=cx+a,Z=cz+b;for(let k=0;k<4;k++)J.ver(X,J.altura(X,Z)+20,Z,X+1,0,Z);recoge()}
 const G={},T=J.T,sr=v=>Math.round(255*Math.min(1,Math.max(0,v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)))
 const gr=(k,q)=>G[k]||(G[k]={q,p:[],n:[],c:[],i:[]})
 // color de cubierta según la foto aérea, como en el juego
 const im=J.U.uOrto1.value.image,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const x2=cv.getContext('2d',{willReadFrequently:true});x2.drawImage(im,0,0);const px=x2.getImageData(0,0,cv.width,cv.height).data
 const li=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
 const orto=(x,z)=>{let s=[0,0,0],n=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const i=Math.round((x+a*.6+384)/768*im.width),j=Math.round((z+b*.6+384)/768*im.height);if(i<0||j<0||i>=im.width||j>=im.height)continue;const o=(j*im.width+i)*4;for(let k=0;k<3;k++)s[k]+=li(px[o+k]);n++}if(!n)return[.35,.3,.27];s=s.map(v=>v/n);const m=s[1]*.65+s[0]*.35;s[2]=Math.min(s[2],m*.93);return s.map((v,k)=>Math.min(1,v*[1.3,1.32,1.27][k]))}
 const con=[.36*.97,.345*.97,.318*.97],info={}
 J.scene.updateMatrixWorld(true)
 J.scene.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.geometry.index)return;const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,I=g.index.array,A=g.attributes.aCol,C=g.attributes.color,Q=g.attributes.aAcabado,E=g.attributes.aExt
  if(!A&&!(C&&Q))return;const lam=!A&&!o.castShadow
  let v=o;while(v){if(v.userData.movil)return;v=v.parent}
  const M=o.matrixWorld,a=new T.Vector3(),mapa=new Map();let nt=0
  const vert=(k,t,q)=>{a.fromBufferAttribute(P,k).applyMatrix4(M);const X=a.x-cx,Y=a.y-base,Z=a.z-cz;t.p.push(Math.round(X/q),Math.round(Y/q),Math.round(Z/q));a.fromBufferAttribute(N,k).transformDirection(M);t.n.push(Math.round(a.x*127),Math.round(a.y*127),Math.round(a.z*127));return[X,Y,Z]}
  for(let f=0;f<I.length;f+=3){
   let mx=0,mz=0;for(let k=0;k<3;k++){a.fromBufferAttribute(P,I[f+k]).applyMatrix4(M);mx+=a.x/3;mz+=a.z/3}
   const dx=Math.abs(mx-cx),dz=Math.abs(mz-cz),ce=dx<bx&&dz<bz;if(!ce&&!(A&&dx<lejos&&dz<lejos))continue
   const mt=A?Math.round(A.getW(I[f])):Q.getX(I[f]),cl=lam?(mt>=1.95&&mt<3.5?'lamv':'lam'):A?'c'+mt:mt>=1.95&&mt<3.5?'vidrio':mt>.5&&mt<1.5?'metal':mt>4.5?'losa':'mate',K=(ce?'':'L_')+cl,t=gr(K,ce?.005:.01);nt++
   for(let k=0;k<3;k++){const i=I[f+k],id=K+i;let r=mapa.get(id);if(r===undefined){r=t.p.length/3;mapa.set(id,r);vert(i,t,t.q);let c;if(A){const az=E.getZ(i),f7=az*7.7%1;c=mt===0?[.94*(.9+.2*f7),.92*(.86+.24*f7),.9*(.84+.24*f7)]:mt===1||mt===4?[A.getX(i)*.98,A.getY(i)*.98,A.getZ(i)*.98]:mt>=5&&mt<=7?orto(mx,mz):con;}else c=[C.getX(i),C.getY(i),C.getZ(i)];t.c.push(...c.map(sr))}t.i.push(r)}
   // vigas de concreto a la vista en los muros de bloque y zócalo de los pintados: tiras sobre el muro
   if(A&&ce&&f%6===0&&(mt===0||mt===3||mt===1)&&I[f+1]===I[f]+2&&I[f+3]===I[f]){const b=I[f],az=E.getZ(b),NP=E.getW(b),top=E.getX(b);const V=[0,1,2,3].map(k=>{a.fromBufferAttribute(P,b+k).applyMatrix4(M);return a.clone()});a.fromBufferAttribute(N,b);const n=a.clone();if(Math.abs(n.y)<.1&&V[0].distanceTo(V[1])>.3){
     const tira=(ya0,ya1,yb0,yb1,co,k)=>{if(ya1-ya0<.03&&yb1-yb0<.03)return;const t=gr(k,.005),r=t.p.length/3;for(const [w,y] of [[V[0],ya0],[V[1],yb0],[V[1],yb1],[V[0],ya1]]){t.p.push(Math.round((w.x+n.x*.012-cx)/.005),Math.round((y-base)/.005),Math.round((w.z+n.z*.012-cz)/.005));t.n.push(Math.round(n.x*127),0,Math.round(n.z*127));t.c.push(...co.map(sr))}t.i.push(r,r+2,r+1,r,r+3,r+2)}
     if(mt!==1){if(az*5.3%1>.18)for(let y=top-NP;y>Math.min(V[0].y,V[1].y);y-=NP){const c=(w,W)=>[Math.max(y,w.y),Math.min(y+.21,W.y)];const [p,q]=c(V[0],V[3]),[r,s]=c(V[1],V[2]);if(q>p&&s>r)tira(p,q,r,s,con,'c2')}}
     else{const g=A.getY(b);if((g*91.7+az)%1<=.42){const s0=E.getY(b)+.91,s1=E.getY(b+1)+.91,co=[A.getX(b),g,A.getZ(b)].map(v=>v*v*.55+.02);tira(V[0].y,Math.max(V[0].y,Math.min(s0,V[3].y)),V[1].y,Math.max(V[1].y,Math.min(s1,V[2].y)),co,'c1')}}}}
  }
  if(nt){const k=(A?'casas':o.material.customProgramCacheKey?.()||'?').slice(0,30);info[k]=(info[k]||0)+nt}
 })
 // piso construido (andenes, losas, peldaños) cada 25 cm
 const W=bx*8,H=bz*8,piso=new Int16Array(W*H).fill(-32768);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const X=cx-bx+(i+.5)/4,Z=cz-bz+(j+.5)/4,pl=plataformaEn(X,Z),h=pl?pl.y:pisoAlto(X,Z);if(h>-500)piso[j*W+i]=Math.round((h-base)*200)}
 const cab={bx,bz,piso:[W,H],g:[]},B=[];let o=0;const mete=t=>{const u=new Uint8Array(t.buffer,t.byteOffset,t.byteLength),r=o;B.push(u);o+=u.length;const f=(4-o%4)%4;if(f){B.push(new Uint8Array(f));o+=f}return r}
 cab.op=mete(piso);for(const [k,t] of Object.entries(G))cab.g.push({k,q:t.q,v:t.p.length/3,i:t.i.length,p:mete(Int16Array.from(t.p)),n:mete(Int8Array.from(t.n)),c:mete(Uint8Array.from(t.c)),x:mete(Uint32Array.from(t.i))})
 // plantas: cada modelo una vez (parte de color liso y parte de hojas con foto) y sus copias
 cab.v=[];for(const [g,id] of pr){const t=VE[id];if(!t.m.length)continue;const P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color,U=g.attributes.uv,I=g.index.array,liso=[],foto=[];for(let f=0;f<I.length;f+=3)(U&&U.getX(I[f])>-.4?foto:liso).push(I[f],I[f+1],I[f+2])
  const col=k=>{if(C)return[C.getX(k),C.getY(k),C.getZ(k)];const u=U.getX(k);if(u<-4.5)return[.13,.10,.075];if(u<-1.9)return[.12,.2,.055];const w=Math.abs((U.getY(k)*9%1)-.5);return[.16+.07*w*2,.30+.08*w*2,.06+.04*w*2]},c=[];for(let k=0;k<P.count;k++)c.push(...(U&&U.getX(k)>-.4?[1,1,1]:col(k)))
  cab.v.push({es:t.es,n:P.count,p:mete(Float32Array.from(P.array)),no:mete(Float32Array.from(N.array)),c:mete(Float32Array.from(c)),u:U?mete(Float32Array.from(U.array)):-1,liso:[mete(Uint32Array.from(liso)),liso.length],foto:[mete(Uint32Array.from(foto)),foto.length],m:[mete(Float32Array.from(t.m)),t.m.length/9],mapa:g.userData.mapa||'oak'})}
 const h=new TextEncoder().encode(JSON.stringify(cab)),l=(4-h.length%4)%4,ca=new Uint8Array(4+h.length+l).fill(32);new DataView(ca.buffer).setUint32(0,h.length+l,true);ca.set(h,4)
 const r=await fetch('/'+nombre+'.bin',{method:'POST',body:new Blob([ca,...B])});return{ok:r.status,kB:Math.round((o+ca.length)/1024),info,g:cab.g.map(g=>[g.k,g.i/3]),v:cab.v.map(v=>[v.es,v.mapa,(v.liso[1]+v.foto[1])/3,v.m[1]])}
}
