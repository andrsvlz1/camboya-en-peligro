// Controles táctiles transparentes: palanca a la izquierda, botones a la derecha y el dedo sobre la pantalla para mirar.
export function crearToque({C,tecla,usar,accion,mirar}){
 const $=q=>document.querySelector(q);let puesto=false
 const E=document.createElement('style');E.textContent=`
body.tactil{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}body.tactil canvas#c{touch-action:none}
body.tactil #teclas{display:none}body.tactil #dir{top:calc(10px + env(safe-area-inset-top));bottom:auto;right:calc(12px + env(safe-area-inset-right));gap:6px}body.tactil #dir button{padding:9px 11px;font-size:14px;background:#10161d80}
body.tactil #lugar{left:calc(14px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));max-width:44vw}body.tactil #lugar b{font-size:18px}body.tactil #lugar small{font-size:10px}
body.tactil #mapa{width:84px;height:84px;top:calc(72px + env(safe-area-inset-top));bottom:auto;left:calc(14px + env(safe-area-inset-left));opacity:.85}
body.tactil #accion{pointer-events:none;bottom:auto;top:calc(64px + env(safe-area-inset-top));font-size:13px;padding:6px 12px;white-space:nowrap}body.tactil #aviso{bottom:auto;top:calc(104px + env(safe-area-inset-top));width:70vw;text-align:center;font-size:13px}body.tactil #menu{top:62px;max-height:74vh;overflow:auto;z-index:4}
.tq{position:fixed;z-index:3;touch-action:none;display:none}body.tactil .tq{display:block}
#palanca{left:0;bottom:0;width:46vw;height:52vh}#palanca i,#palanca b{position:absolute;border-radius:50%;pointer-events:none}#palanca i{width:128px;height:128px;margin:-64px;border:2px solid #ffffff59;background:#ffffff14}#palanca b{width:58px;height:58px;margin:-29px;background:#ffffff66;box-shadow:0 1px 8px #0005}
#botones{right:calc(16px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));width:176px;height:170px;pointer-events:none}#botones button{position:absolute;pointer-events:auto;touch-action:none;border-radius:50%;width:66px;height:66px;padding:0;font-size:12px;font-weight:600;line-height:1.1;background:#ffffff24;border:2px solid #ffffff59;text-shadow:0 1px 3px #000b}#botones button.on{background:#ffb52ea6;color:#1a1206;text-shadow:none}#botones button.usa{background:#ffb52e99}
#botones .a{right:0;bottom:0;width:78px;height:78px}#botones .b{right:92px;bottom:6px}#botones .c{right:8px;bottom:94px}`
 document.head.append(E)
 const P=document.createElement('div');P.id='palanca';P.className='tq';P.innerHTML='<i></i><b></b>';const B=document.createElement('div');B.id='botones';B.className='tq';B.innerHTML='<button class="a"></button><button class="b"></button><button class="c"></button>';document.body.append(P,B)
 const base=P.children[0],bola=P.children[1],[a,b,c]=B.children;let id=null,x0=0,y0=0
 const pone=(e,x,y)=>{e.style.left=x+'px';e.style.top=y+'px'},casa=()=>{const h=P.clientHeight;x0=88;y0=h-96;pone(base,x0,y0);pone(bola,x0,y0)}
 const suelta=()=>{id=null;C.jx=C.jy=0;casa()}
 P.addEventListener('pointerdown',e=>{if(id!==null)return;e.preventDefault();id=e.pointerId;P.setPointerCapture(id);const r=P.getBoundingClientRect();x0=Math.max(66,e.clientX-r.left);y0=Math.min(r.height-60,e.clientY-r.top);pone(base,x0,y0);pone(bola,x0,y0)})
 P.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const r=P.getBoundingClientRect();let x=(e.clientX-r.left-x0)/56,y=(e.clientY-r.top-y0)/56;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}pone(bola,x0+x*56,y0+y*56);const z=v=>Math.abs(v)<.16?0:v;C.jx=z(x);C.jy=z(-y)})
 for(const k of ['pointerup','pointercancel','lostpointercapture'])P.addEventListener(k,e=>{if(e.pointerId===id)suelta()})
 const mant=(x,k)=>{x.addEventListener('pointerdown',e=>{e.preventDefault();x.setPointerCapture(e.pointerId);const t=k();if(t){tecla[t]=true;x._t=t;x.classList.add('on')}});for(const n of ['pointerup','pointercancel','lostpointercapture'])x.addEventListener(n,()=>{if(x._t){tecla[x._t]=false;x._t=null;x.classList.remove('on')}})}
 a.addEventListener('pointerdown',e=>{e.preventDefault();usar()})
 mant(b,()=>C.modo==='dron'?'KeyC':C.modo==='pie'||C.modo==='auto'?'Space':null)
 c.addEventListener('pointerdown',e=>{e.preventDefault();if(C.modo==='dron'){tecla.Space=true;return}C.corre=!C.corre});for(const n of ['pointerup','pointercancel'])c.addEventListener(n,()=>{if(C.modo==='dron')tecla.Space=false})
 // mirar: cada dedo cuenta por separado, así se maneja y se mira a la vez
 const cv=$('#c');let mi=null,mx=0,my=0;cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||mi!==null)return;mi=e.pointerId;mx=e.clientX;my=e.clientY});cv.addEventListener('pointermove',e=>{if(e.pointerId!==mi)return;mirar(e.clientX-mx,e.clientY-my);mx=e.clientX;my=e.clientY});for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(e.pointerId===mi)mi=null})
 addEventListener('contextmenu',e=>puesto&&e.preventDefault());for(const g of ['gesturestart','dblclick'])addEventListener(g,e=>puesto&&e.preventDefault(),{passive:false});addEventListener('blur',suelta);addEventListener('resize',suelta)
 const activa=()=>{if(puesto)return;puesto=true;document.body.classList.add('tactil');casa()}
 if(matchMedia('(pointer:coarse)').matches)activa();addEventListener('touchstart',activa,{once:true,passive:true})
 // si aparece un teclado (tableta con teclado), se esconden
 addEventListener('keydown',e=>{if(puesto&&e.isTrusted&&/^(Key[WASD]|Arrow)/.test(e.code)){puesto=false;document.body.classList.remove('tactil');addEventListener('touchstart',activa,{once:true,passive:true})}})
 let ant='';return(hay,texto)=>{if(!puesto)return;const m=C.modo,k=m+hay+(C.corre?1:0)+texto;if(k===ant)return;ant=k
  a.style.display=m==='dron'?'none':'';a.textContent=m==='auto'||m==='cabina'?'Bajar':/Manejar/.test(texto)?'Manejar':'Subir';a.style.opacity=m==='auto'||hay?1:.35;a.classList.toggle('usa',!!(hay||m==='auto'))
  b.style.display=m==='cabina'?'none':'';b.textContent=m==='auto'?'Freno':m==='dron'?'Bajar':'Saltar';c.style.display=m==='pie'||m==='dron'?'':'none';c.textContent=m==='dron'?'Subir':'Correr';c.classList.toggle('on',m==='pie'&&!!C.corre)}
}
