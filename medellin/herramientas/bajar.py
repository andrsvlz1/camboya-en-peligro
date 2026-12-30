"""Baja de los servicios públicos de GeoMedellín terreno, ortofoto, construcciones y árboles."""
import sys,os,json,time,urllib.request,urllib.parse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
from concurrent.futures import ThreadPoolExecutor
M='https://www.medellin.gov.co/servidormapas/rest/services/'
def pide(ruta,**p):
    u=M+ruta+'?'+urllib.parse.urlencode(p)
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read()
        except Exception as e: err=e; time.sleep(1.5*(i+1))
    raise err
def imagen(nombre,serv,x0,z0,x1,z1,w,h,**k):
    f=os.path.join(CRUDO,nombre)
    if os.path.exists(f): return nombre
    b=pide(f'ServiciosImagen/{serv}/ImageServer/exportImage',bbox=caja(x0,z0,x1,z1),bboxSR=4326,imageSR=4326,size=f'{w},{h}',f='image',**k)
    if b[:1]==b'{' or len(b)<500: raise Exception(nombre+' '+b[:200].decode(errors='ignore'))
    open(f,'wb').write(b); return f'{nombre} {len(b)//1000}k'
D='Modelo_digital_de_elevacion_medellin_2024'; O='Ortofoto_Medellin_2024'
t=dict(format='tiff',pixelType='F32',interpolation='RSP_BilinearInterpolation')
J=[]
def im(*a,**k): J.append(lambda:imagen(*a,**k))
# terreno: muestras en los nodos de la malla (medio paso de borde)
im('mdt1.tif',D,-512.5,-512.5,512.5,512.5,1025,1025,**t)
im('mdt2.tif',D,-2052,-2052,2052,2052,513,513,**t)       # 8 m
im('mdt3.tif','Modelo_digital_de_elevacion_AMVA',-12312,-12312,12312,12312,513,513,**t)  # 48 m
j=dict(format='jpg',compressionQuality=92,interpolation='RSP_BilinearInterpolation')
for a in range(4):
    for b in range(4):
        im(f'o1_{a}_{b}.jpg',O,-384+192*a,-384+192*b,-192+192*a,-192+192*b,1024,1024,**j)
for a in range(2):
    for b in range(2):
        im(f'o2_{a}_{b}.jpg',O,-1536+1536*a,-1536+1536*b,1536*a,1536*b,2048,2048,**j)
        im(f'o3_{a}_{b}.jpg',O,-6144+6144*a,-6144+6144*b,6144*a,6144*b,1024,1024,**j)
def capa(nombre,ruta,x0,z0,x1,z1,n,campos,extra={},pagina=True):
    f=os.path.join(CRUDO,nombre+'.json')
    if os.path.exists(f): return
    dx=(x1-x0)/n; dz=(z1-z0)/n
    def celda(c):
        a,b=c; out=[]; off=0
        while True:
            for k in range(5):
                r=json.loads(pide(ruta+'/query',where='1=1',geometry=caja(x0+a*dx,z0+b*dz,x0+(a+1)*dx,z0+(b+1)*dz),geometryType='esriGeometryEnvelope',inSR=4326,outSR=4326,outFields=campos,geometryPrecision=7,returnGeometry='true',f='json',**(dict(orderByFields='objectid',resultOffset=off,resultRecordCount=1000) if pagina else {}),**extra))
                if 'error' not in r: break
                time.sleep(.7*(k+1))
            if 'error' in r: raise Exception(nombre+str(r['error']))
            out+=r['features']; off+=len(r['features'])
            if not pagina and r.get('exceededTransferLimit'): raise Exception(nombre+': celda con demasiados elementos')
            if not r.get('exceededTransferLimit') or not r['features']: return out
    d={}
    with ThreadPoolExecutor(5 if pagina else 3) as p:
        for l in p.map(celda,[(a,b) for a in range(n) for b in range(n)]):
            for x in l: d[x['attributes']['objectid']]=x
    json.dump(list(d.values()),open(f,'w')); print(nombre,len(d),flush=True)
N='mapas_nacionales/'
if sys.argv[1]=='img':
    with ThreadPoolExecutor(5) as p:
        for f in [p.submit(k) for k in J]:
            try: print(f.result(),end=' ',flush=True)
            except Exception as e: print('FALLA',e)
if sys.argv[1]=='casas': capa('casas',N+'VC_Catastro/MapServer/2',-1100,-1100,1100,1100,6,'objectid,numero_pisos,numero_sotanos,tipo_construccion,id_construccion')
if sys.argv[1]=='edif': capa('edif',N+'VM_Cartografia_City_Urban_2025/MapServer/10',-1100,-1100,1100,1100,4,'objectid,agl,amsl')
if sys.argv[1]=='lejos': capa('lejos',N+'VM_Cartografia_City_Urban_2025/MapServer/10',*((-600,-2500,5000,2500) if ZONA=='escaleras' else (-1500,-2600,4500,2600)),8,'objectid,agl',{'maxAllowableOffset':0.00003})
if sys.argv[1]=='arboles': capa('arboles',N+'VC_Cobertura_Uso_suelo/MapServer/0',-1100,-1100,1100,1100,2,'objectid,s_especie,nombre_comun')
if sys.argv[1]=='anden':
    capa('calzadas',N+'VC_Transporte/MapServer/7',-1100,-1100,1100,1100,2,'objectid,ancho_calzada,pendiente')
    capa('andenes',N+'VC_Infraestructura_Fisica/MapServer/0',-1100,-1100,1100,1100,2,'objectid,ancho,altura')
if sys.argv[1]=='carto': # cartografía oficial 1:1.000 y 1:2.000: bordes de vía, caminos, muros y curvas de nivel
    U='VC_Cartografia_Urbana_2021/MapServer/'
    for n,r,c in (('bordes',U+'12','objectid,lvtipo'),('caminos',U+'24','objectid,vtipo,vestado'),('muros',U+'14','objectid,mutipo'),('curvas','VC_Relieve/MapServer/0','objectid,altura_sobre_nivel_mar'),('estaciones','VC_Transporte/MapServer/2','objectid,nombre,linea')):
        capa(n,N+r,-1100,-1100,1100,1100,4,c,pagina=False)
if sys.argv[1]=='mdt5': im('mdt5.tif','Modelo_digital_de_elevacion_Medellin',-512.5,-512.5,512.5,512.5,1025,1025,**t); print(J[-1]())
if sys.argv[1]=='linea': capa('lineaj','mapas_nacionales/VC_Transporte/MapServer/1',-3000,-3500,3000,3500,1,'objectid,nombre,linea,tipo',pagina=False)
if sys.argv[1]=='vegeta': capa('vegeta',N+'VM_Cartografia_City_Urban_2025/MapServer/9',-1100,-1100,1100,1100,4,'objectid,agl,amsl')  # manchas de vegetación con su altura
if sys.argv[1]=='fina': # ortofoto a 0.1 m en ±512, por cuadros de 128 m, para las fichas de revisión
    os.makedirs(CRUDO+'/fina',exist_ok=True);L=[(i,j) for i in range(8) for j in range(8)]
    def una(q):
        i,j=q
        try: return imagen(f'fina/{i}_{j}.jpg',O,-512+128*j,-512+128*i,-384+128*j,-384+128*i,1280,1280,format='jpg')
        except Exception as e: return f'FALLA {i}_{j} {e}'
    with ThreadPoolExecutor(4) as ex: r=list(ex.map(una,L))
    print(len(r),'cuadros;',[q for q in r if 'FALLA' in q][:4])
