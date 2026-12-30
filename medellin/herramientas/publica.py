"""Arma pub/: la misma página con los datos binarios dentro de archivos JSON, para sitios que no sirven .bin ni .glb."""
import os,json,base64,shutil
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');W=R+'/web';P=R+'/pub';shutil.rmtree(P,ignore_errors=True);os.makedirs(P+'/paquetes')
PK=[];act=[0,None,{}];IDX={}
def cierra():
    if act[2]: json.dump(act[2],open(f'{P}/paquetes/{act[1]}.json','w'),separators=(',',':'));act[2]={}
def guarda(gr,r,b):
    if act[1] is None or not act[1].startswith(gr) or act[0]+len(b)>11e6: cierra();act[0]=0;act[1]=f"{gr}{sum(1 for v in set(IDX.values()) if v.startswith(gr))+1}"
    act[2][r]=base64.b64encode(b).decode();act[0]+=len(b);IDX[r]=act[1]
for d,_,fs in sorted(os.walk(W)):
    if '/calles' in d: continue
    for n in sorted(fs):
        p=os.path.join(d,n);r=os.path.relpath(p,W)
        if n.startswith('.') or r=='js/revisar.js': continue
        if r.endswith(('.bin','.glb')) or r.startswith('datos/') and r.endswith('.json'): guarda('juan' if 'juan23' in r else 'esc' if r.startswith('datos') else 'base',r,open(p,'rb').read())
        else: os.makedirs(os.path.dirname(P+'/'+r),exist_ok=True);shutil.copy(p,P+'/'+r)
cierra()
def ed(f,*E):
    s=open(P+'/'+f).read()
    for a,b in E: assert a in s,(f,a);s=s.replace(a,b)
    open(P+'/'+f,'w').write(s)
ed('js/util.js',("export const leer=(r,t='arrayBuffer')=>insistir(async()=>{","const IDX="+json.dumps(IDX,separators=(',',':'))+",paq=new Map();\nconst paquete=n=>{if(!paq.has(n))paq.set(n,insistir(async()=>{const x=await fetch('paquetes/'+n+'.json');if(!x.ok)throw Error(n+' '+x.status);return x.json()}));return paq.get(n)}\nexport const leer=async(r,t='arrayBuffer')=>{if(!IDX[r])return leerSuelto(r,t);const b=atob((await paquete(IDX[r]))[r]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return t==='json'?JSON.parse(new TextDecoder().decode(u)):u.buffer}\nconst leerSuelto=(r,t)=>insistir(async()=>{"))
ed('js/gente.js',("cargador.loadAsync('modelos/'+n+'.glb')","leer('modelos/'+n+'.glb').then(b=>cargador.parseAsync(b,''))"))
ed('js/main.js',("import {crearRevision} from './revisar.js'\n",""),("\nwindow.J.calle=crearRevision(window.J)",""),("QP=new URLSearchParams(location.search)","QP=new URLSearchParams(location.search);try{const z=sessionStorage.getItem('zona');if(z&&!QP.has('zona'))QP.set('zona',z)}catch{}"),("u.searchParams.set('hora',hora);location=u","try{sessionStorage.setItem('zona',z);location.reload()}catch{location=u}"))
ed('index.html',('</body>',"<script>{const i=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join(''),l=k=>fetch('/latido?'+k+'='+i,{cache:'no-store',keepalive:true}).catch(()=>{});if(/trycloudflare|127\\.0\\.0\\.1/.test(location.hostname)){l('id');setInterval(()=>l('id'),20000);addEventListener('pagehide',()=>l('fin'));addEventListener('pageshow',e=>e.persisted&&l('id'))}}</script></body>"))
# cada versión en su carpeta: ni el navegador ni el túnel pueden servir archivos de otra
import time
N='v'+time.strftime('%m%d%H%M%S');os.makedirs(P+'/'+N)
for n in os.listdir(P):
    if n not in(N,'index.html'): shutil.move(P+'/'+n,P+'/'+N+'/'+n)
ed('index.html',('<meta charset="utf-8">','<meta charset="utf-8"><base href="'+N+'/">'))
F=[os.path.relpath(os.path.join(d,n),P) for d,_,fs in os.walk(P) for n in fs];print(len(F),'archivos',round(sum(os.path.getsize(P+'/'+f) for f in F)/1e6,1),'MB; paquetes',{n:round(os.path.getsize(f'{P}/{N}/paquetes/{n}')/1e6,1) for n in sorted(os.listdir(P+'/'+N+'/paquetes'))})
