"""Servidor de solo lectura para compartir pub/ por un túnel: solo GET, sin listar carpetas, con compresión y caché."""
import http.server,functools,os,sys,gzip,threading,time,re,json,ipaddress,collections
W=os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../pub'));Z={};K=threading.Lock()
T={'.js':'text/javascript','.json':'application/json','.html':'text/html; charset=utf-8','.txt':'text/plain'}
RA=os.path.realpath(os.path.join(W,'..'));LOG=RA+'/conectados.log';ACC=RA+'/accesos.jsonl';CLAVE=os.environ.get('CLAVE_PROPIA','')
G={};HIST=collections.deque(maxlen=400);PROPIAS=set();maximo=0;total=0;C=threading.Lock()
# accesos.jsonl queda solo en este computador, legible solo por su dueño, y se borra lo que pase de 7 días
def poda():
    if not os.path.exists(ACC): return
    lim=time.time()-7*86400
    with open(ACC) as f: L=[l for l in f if json.loads(l).get('t',0)>lim]
    with open(ACC,'w') as f: f.writelines(L)
def escribe(d):
    n=not os.path.exists(ACC)
    with open(ACC,'a') as f: f.write(json.dumps(d,ensure_ascii=False)+'\n')
    if n: os.chmod(ACC,0o600)
def aparato(u):
    q='iPhone' if 'iPhone' in u else 'iPad' if 'iPad' in u else 'Android' if 'Android' in u else 'Windows' if 'Windows' in u else 'Mac' if 'Macintosh' in u else 'Linux' if 'Linux' in u else 'Otro'
    n='WhatsApp/Instagram/Facebook' if re.search('WhatsApp|Instagram|FBA[NV]',u) else 'Edge' if 'Edg/' in u else 'Chrome' if re.search('Chrome/|CriOS',u) else 'Firefox' if re.search('Firefox|FxiOS',u) else 'Safari' if 'Safari' in u else 'otro navegador'
    return q+' · '+n
def quien(h):
    try: ip=str(ipaddress.ip_address(h.get('CF-Connecting-IP','').strip()))
    except ValueError: ip='local'
    p=h.get('CF-IPCountry','');return ip,p if re.fullmatch('[A-Z0-9]{2}',p) else '',aparato(h.get('User-Agent',''))
def cierra(k,cuando):
    g=G.pop(k);d=dict(t=cuando,que='sale',ip=g['ip'],pais=g['pais'],aparato=g['ap'],minutos=round((g['ult']-g['ini'])/60,1));HIST.appendleft({**d,'ini':g['ini'],'yo':g['ip'] in PROPIAS});escribe(d)
def anota():
    global maximo;antes=-1;ult=0;poda()
    while True:
        t=time.time()
        with C:
            for k in [k for k,g in G.items() if t-g['ult']>90]: cierra(k,t)   # en segundo plano el navegador avisa solo una vez por minuto
            n=len(G)
        maximo=max(maximo,n)
        if n!=antes or t-ult>300:
            with open(LOG,'a') as f: f.write(time.strftime('%Y-%m-%d %H:%M:%S')+f'  conectados: {n}  máximo: {maximo}  visitas: {total}\n')
            antes=n;ult=t
        time.sleep(3)
threading.Thread(target=anota,daemon=True).start()
PANEL="""<!doctype html><html lang=es><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Conectados · Medellín 3D</title><style>:root{color-scheme:light dark}body{font:15px/1.45 "Avenir Next",system-ui;margin:0;padding:24px;max-width:980px}h1{font-size:44px;margin:0;line-height:1}h2{font-size:17px;margin:28px 0 6px}p{margin:4px 0;opacity:.75}div{overflow-x:auto}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:7px 14px 7px 0;border-bottom:1px solid #8884;white-space:nowrap;font-variant-numeric:tabular-nums}th{font-weight:500;opacity:.65;font-size:13px}.yo{opacity:.5}</style><h1 id=n>…</h1><p id=r></p><h2>Conectados ahora</h2><div><table id=a></table></div><h2>Ya salieron</h2><div><table id=b></table></div><script>
const $=i=>document.getElementById(i),h=t=>new Date(t*1e3).toLocaleTimeString('es-CO'),du=s=>s<60?Math.round(s)+' s':s<3600?Math.floor(s/60)+' min '+Math.round(s%60)+' s':(s/3600).toFixed(1)+' h';
const fila=(t,c,cl,tag='td')=>{const r=document.createElement('tr');if(cl)r.className=cl;for(const x of c){const d=document.createElement(tag);d.textContent=x;r.append(d)}t.append(r)};
async function v(){try{const d=await(await fetch('/estado',{cache:'no-store'})).json();$('n').textContent=d.ahora.length+(d.ahora.length===1?' conectado':' conectados');$('r').textContent=`${d.ips} conexiones distintas ahora · máximo a la vez ${d.maximo} · ${d.total} aperturas desde que encendió`;
for(const [i,L,s] of [['a',d.ahora,0],['b',d.salidas,1]]){const t=$(i);t.textContent='';fila(t,['IP','País','Aparato','Entró',s?'Salió':'Lleva',s?'Estuvo':'Veces hoy'],'','th');for(const x of L)fila(t,[x.ip+(x.yo?' (tu red)':''),x.pais,x.ap,h(x.ini),s?h(x.t):du(d.t-x.ini),s?du(x.minutos*60):x.veces],x.yo?'yo':'')}}catch{$('n').textContent='Servidor apagado'}}v();setInterval(v,2000)</script></html>"""
class Panel(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host','').split(':')[0] not in('127.0.0.1','localhost') or self.headers.get('CF-Connecting-IP'): return self.send_error(403)
        if self.path=='/estado':
            with C:
                L=[dict(ip=g['ip'],pais=g['pais'],ap=g['ap'],ini=g['ini'],veces=VEC[g['ip']],yo=g['ip'] in PROPIAS) for g in sorted(G.values(),key=lambda g:-g['ini'])]
                b=json.dumps(dict(t=time.time(),ahora=L,ips=len({g['ip'] for g in G.values()}),maximo=maximo,total=total,salidas=[dict(ip=x['ip'],pais=x['pais'],ap=x['aparato'],ini=x['ini'],t=x['t'],minutos=x['minutos'],yo=x['ip'] in PROPIAS) for x in list(HIST)[:80]])).encode();t='application/json'
        elif self.path=='/': b=PANEL.encode();t='text/html; charset=utf-8'
        else: return self.send_error(404)
        self.send_response(200);self.send_header('Content-Type',t);self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def log_message(self,*a): pass
VEC=collections.Counter()
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',8021),Panel).serve_forever,daemon=True).start()
class S(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.webp':'image/webp',**T}
    def list_directory(self,p): self.send_error(404)
    def do_GET(self):
        m=re.fullmatch(r'/latido\?(id|fin)=([a-z0-9]{8,24})',self.path)
        if m:
            global total
            ip,pais,ap=quien(self.headers);t=time.time()
            with C:
                if CLAVE and m[2]==CLAVE: PROPIAS.add(ip)
                elif m[1]=='fin':
                    if m[2] in G and G[m[2]]['ip']==ip: cierra(m[2],t)
                elif m[2] in G: G[m[2]].update(ult=t,ip=ip)
                elif len(G)<3000:
                    G[m[2]]=dict(ip=ip,pais=pais,ap=ap,ini=t,ult=t);total+=1;VEC[ip]+=1;escribe(dict(t=t,que='entra',ip=ip,pais=pais,aparato=ap))
            self.send_response(204);self.end_headers();return
        p=os.path.realpath(self.translate_path(self.path))
        if os.path.isdir(p): p=os.path.join(p,'index.html')
        if not p.startswith(W+os.sep) or not os.path.isfile(p): return self.send_error(404)
        e=os.path.splitext(p)[1]
        if e not in T or 'gzip' not in self.headers.get('Accept-Encoding',''): return super().do_GET()
        with K:
            k=(p,os.path.getmtime(p))
            if k not in Z: Z[k]=gzip.compress(open(p,'rb').read(),6)
        b=Z[k];self.send_response(200);self.send_header('Content-Type',T[e]);self.send_header('Content-Encoding','gzip');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def end_headers(self): self.send_header('Cache-Control','no-store' if self.path.startswith('/latido') else 'no-cache' if self.path.split('?')[0] in('/','/index.html') or self.path.split('?')[0].endswith('.js') else 'public, max-age=600');self.send_header('X-Content-Type-Options','nosniff');super().end_headers()
    def log_message(self,*a): pass
class H(http.server.ThreadingHTTPServer): request_queue_size=128;daemon_threads=True
H(('127.0.0.1',int(sys.argv[1])),functools.partial(S,directory=W)).serve_forever()
