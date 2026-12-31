"""Servidor del juego: página (pub/) y relevo de las partidas en línea en la misma dirección.
python3 servidor.py [puerto] [carpeta] [wifi]  (sin 'wifi' solo abre en este computador)  · /relevo/room/<CODIGO>?role=host|guest&id=..&key=..
Partida común: GET /relevo/comun dice a cada jugador a qué sala entrar (todos a la misma; otra solo si se llena) y quién la aloja.
Si el anfitrión se va o se queda mudo, el servidor pasa la partida a otro que la esté jugando (src/09cc-comun.js).
Protocolo de tramas: src/09d-netrelay.js. No guarda direcciones IP ni mensajes."""
import sys,os,re,asyncio,time,json,secrets
from aiohttp import web,WSMsgType
PUERTO=int(sys.argv[1]) if len(sys.argv)>1 else 8022;DIR=os.path.abspath(sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'pub'))
C,S=chr(2),chr(1);SALAS={};MAX_SALAS,MAX_INV,GRACIA=60,11,45 # MAX_INV: 12 jugadores con el anfitrión (NET_MAX del juego)
class Sala:
    def __init__(s): s.host=None;s.key='';s.inv={};s.veta=set();s.fin=None;s.comun=False;s.ult=s.ini=time.monotonic();s.apto={};s.turno=None;s.probados=set()
async def manda(ws,t):
    if ws is None or ws.closed: return
    try: await asyncio.wait_for(ws.send_str(t),3)
    except Exception: pass
async def rechaza(ws,cod,por=''): await manda(ws,C+'refuse'+S+str(cod)+S+por);await ws.close(code=cod if cod>=4000 else 1008);return ws
def caduca(cod,s,seg,forzado=False):
    async def cierra():
        await asyncio.sleep(seg)
        if s.host is None and SALAS.get(cod) is s:
            SALAS.pop(cod,None)
            for g in list(s.inv.values()): await rechaza(g[0],4004)
    if s.fin: s.fin.cancel()
    s.fin=asyncio.ensure_future(cierra())
async def releva(cod,s,espera=0):
    '''Partida común sin anfitrión: se ofrece a quien la esté jugando (computador antes que celular); si nadie puede, se cierra y todos vuelven a entrar.'''
    await asyncio.sleep(espera)
    viejo=s.host if s.host is not None else None
    if viejo is not None and espera: return # volvió solo
    while SALAS.get(cod) is s:
        l=sorted((i for i in s.inv if s.apto.get(i,0)>0 and i not in s.probados),key=lambda i:-s.apto[i])
        if not l: break
        i=l[0];s.probados.add(i);s.key=secrets.token_hex(12);s.host=None
        if viejo is not None: v,viejo=viejo,None;asyncio.ensure_future(rechaza(v,4011))
        for g in list(s.inv.values()): await manda(g[0],C+'host'+S+'0')
        await manda(s.inv[i][0],C+'relevo'+S+s.key)
        for _ in range(60):
            await asyncio.sleep(.1)
            if s.host is not None: s.probados.clear();return
    if s.host is None and SALAS.get(cod) is s: caduca(cod,s,0)
def pide_relevo(cod,s,espera=0):
    if not s.turno or s.turno.done(): s.turno=asyncio.ensure_future(releva(cod,s,espera))
async def vigila(app):
    async def ronda():
        while True:
            await asyncio.sleep(2)
            for cod,s in list(SALAS.items()): # anfitrión mudo (celular dormido, pestaña congelada) mientras otros juegan
                if s.comun and s.host is not None and time.monotonic()-s.ult>8 and any(s.apto.get(i,0)>0 for i in s.inv): pide_relevo(cod,s)
    t=asyncio.ensure_future(ronda());yield;t.cancel()
async def comun(req):
    '''A qué sala entra quien llega: {rol:host|guest|espera, cod, key}. Sin pausas dentro: dos que llegan a la vez no abren dos partidas.'''
    t=time.monotonic();r=None
    for cod,s in list(SALAS.items()):
        if not s.comun: continue
        if s.host is None: # se está abriendo o cambiando de anfitrión
            r=dict(rol='espera');break
        if t-s.ult>20 and not any(s.apto.get(i,0)>0 for i in s.inv): # anfitrión perdido y nadie que la siga: no se manda a nadie ahí
            SALAS.pop(cod,None);v=[s.host]+[g[0] for g in s.inv.values()]
            for w in v: asyncio.ensure_future(rechaza(w,4004 if w is not s.host else 4011))
            continue
        if len(s.inv)<MAX_INV: r=dict(rol='guest',cod=cod);break
    if not r:
        if len(SALAS)>=MAX_SALAS: raise web.HTTPServiceUnavailable()
        cod=''.join(secrets.choice('ABCDEFGHJKLMNPQRSTUVWXYZ23456789') for _ in range(5));s=SALAS[cod]=Sala();s.comun=True;s.key=secrets.token_hex(12)
        caduca(cod,s,12);r=dict(rol='host',cod=cod,key=s.key)
    return web.json_response(r,headers={'Cache-Control':'no-store'})
async def sala(req):
    o=req.headers.get('Origin','');h=req.headers.get('Host','')
    if o and re.sub(r'^https?://','',o)!=h: raise web.HTTPForbidden()
    ws=web.WebSocketResponse(heartbeat=20,max_msg_size=262144);await ws.prepare(req);q=req.query;cod,rol,id,key=req.match_info['cod'],q.get('role'),q.get('id',''),q.get('key','')
    if not re.fullmatch(r'[\w-]{1,40}',id) or not re.fullmatch(r'\w{8,64}',key): return await rechaza(ws,4001)
    s=SALAS.get(cod)
    if rol=='host':
        if s and s.key!=key: return await rechaza(ws,4011)
        if not s:
            if len(SALAS)>=MAX_SALAS: return await rechaza(ws,4013)
            s=SALAS[cod]=Sala();s.key=key
        if s.fin: s.fin.cancel();s.fin=None
        v=s.host;s.host=ws;s.ult=time.monotonic()
        if v and not v.closed: await v.close(code=1000)
        await manda(ws,C+'sync'+S+','.join(s.inv))
        for g in list(s.inv.values()): await manda(g[0],C+'host'+S+'1')
        try:
            async for m in ws:
                if m.type!=WSMsgType.TEXT: continue
                d=m.data;s.ult=time.monotonic()
                if s.host is not ws: break
                if d[:1]==C:
                    a=d[1:].split(S)
                    if a[0]=='cede' and s.comun and any(s.apto.get(i,0)>0 for i in s.inv): pide_relevo(cod,s) # celular que se va a segundo plano
                    if a[0] in('kick','ban') and len(a)>1 and a[1] in s.inv:
                        g=s.inv.pop(a[1])
                        if a[0]=='ban': s.veta.add(g[1])
                        await rechaza(g[0],4003)
                    continue
                k=d.find(S)
                if k<1: continue
                t=d[k+1:];await asyncio.gather(*(manda(s.inv[i][0],t) for i in d[:k].split(',') if i in s.inv))
        finally:
            if s.host is ws:
                s.host=None
                for g in list(s.inv.values()): await manda(g[0],C+'host'+S+'0')
                if s.comun: pide_relevo(cod,s,0 if ws.close_code==1000 else 4) # se fue: enseguida; se cayó: 4 s por si vuelve
                else: caduca(cod,s,GRACIA)
        return ws
    if rol!='guest': return await rechaza(ws,4001)
    if not s or s.host is None: return await rechaza(ws,4004)
    if key in s.veta: return await rechaza(ws,4003)
    v=s.inv.get(id)
    if v and v[1]!=key: return await rechaza(ws,4001)
    if not v and len(s.inv)>=MAX_INV: return await rechaza(ws,4002)
    s.inv[id]=(ws,key);await manda(s.host,C+'join'+S+id);await manda(ws,C+'host'+S+'1')
    ven,n=time.monotonic(),0
    try:
        async for m in ws:
            if m.type!=WSMsgType.TEXT: continue
            if m.data[:1]==C:
                a=m.data[1:].split(S)
                if a[0]=='apto' and len(a)>1 and a[1] in('0','1','2','3'): s.apto[id]=int(a[1])
                continue
            t=time.monotonic()
            if t-ven>1: ven,n=t,0
            n+=1
            if n<=120: await manda(s.host,id+S+m.data) # freno por si un navegador se desboca
    finally:
        if s.inv.get(id,(None,))[0] is ws: s.inv.pop(id,None);s.apto.pop(id,None);await manda(s.host,C+'leave'+S+id)
    return ws
async def estado(req): return web.json_response(dict(salas=len(SALAS),jugadores=sum((s.host is not None)+len(s.inv) for s in SALAS.values()),comunes=sum(s.comun for s in SALAS.values())))
TIPO={'.apk':'application/vnd.android.package-archive','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon','.mp3':'audio/mpeg','.txt':'text/plain; charset=utf-8','.a':'application/octet-stream','.b':'application/octet-stream'}
async def archivo(req):
    r=req.path.lstrip('/') or 'index.html';f=os.path.realpath(os.path.join(DIR,r))
    if not f.startswith(os.path.realpath(DIR)+os.sep) or not os.path.isfile(f): raise web.HTTPNotFound()
    e=os.path.splitext(f)[1];fijo=bool(re.search(r'\.[0-9a-f]{8}\.\w+$',f)) or 'v' in req.query
    h={'Content-Type':TIPO.get(e,'application/octet-stream'),'Cache-Control':'public, max-age=31536000, immutable' if fijo else 'no-cache','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'}
    if e=='.apk': h['Content-Disposition']='attachment; filename="camboya-en-peligro.apk"'
    if os.path.isfile(f+'.gz') and 'gzip' in req.headers.get('Accept-Encoding',''): f+='.gz';h['Content-Encoding']='gzip'
    return web.Response(body=await asyncio.to_thread(lambda:open(f,'rb').read()),headers=h)
app=web.Application();app.cleanup_ctx.append(vigila);app.add_routes([web.get('/relevo/comun',comun),web.get('/relevo/room/{cod:[A-Z0-9]{5}}',sala),web.get('/relevo/estado',estado),web.get('/{r:.*}',archivo)])
if __name__=='__main__': web.run_app(app,host='0.0.0.0' if 'wifi' in sys.argv[3:] else '127.0.0.1',port=PUERTO,access_log=None,print=lambda *a:print('juego en',PUERTO,flush=True))
