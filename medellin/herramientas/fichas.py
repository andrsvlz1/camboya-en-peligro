"""Fichas de revisión: una por cuadra de 64 m, con todo numerado sobre la foto aérea de 2024.
fichas.py            genera datos/revision/<zona>/<i>_<j>/{foto.jpg,plano.jpg,ficha.txt,mapa.json}
Coordenadas de la ficha: metros desde la esquina de arriba a la izquierda (0 a 80); el recuadro propio va de 8 a 72."""
import sys,os,json,pickle,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
import precisa as pr,manchas as mv
from PIL import Image,ImageDraw,ImageFont
from shapely.geometry import LineString,Point,box
from shapely.strtree import STRtree
T=64;B=8;K=16;L=T+2*B;DIR=f'{RAIZ}/datos/revision/{ZONA}'
F=lambda n:ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',n)
H1,vias,calle,escal,est,plantaEst,CS,cam,muros,CT,BO=pickle.load(open(CRUDO+'/prep.pkl','rb'))
lug=json.load(open(SALIDA+'/lugar.json'));sal=json.load(open(SALIDA+'/casas.json'));MA=mv.manchas(calle,CS)
CA=[LineString([(q[0],q[1]) for q in l]) for l in lug['caminos']];CW=[float(np.median([q[2] for q in l])) for l in lug['caminos']]
alt=lambda x,z:float(H1[min(1023,max(0,int(z+512))),min(1023,max(0,int(x+512)))])
foto=Image.new('RGB',(10240,10240))
for i in range(8):
    for j in range(8): foto.paste(Image.open(f'{CRUDO}/fina/{i}_{j}.jpg'),(j*1280,i*1280))
TC=STRtree([p for p,_,_ in CS]);TM=STRtree([p for p,_ in MA]);TP=STRtree(CA);VL=[LineString(v['p']) for v in vias];TV=STRtree(VL)
TIPO={1:'teja',2:'zinc',3:'losa'}
def tile(i,j):
    x0,z0=-512+T*j,-512+T*i;C=box(x0,z0,x0+T,z0+T);G=box(x0-B,z0-B,x0+T+B,z0+T+B);k=lambda c:[((x-x0+B)*K,(z-z0+B)*K) for x,z in c];lo=lambda x,z:(round(x-x0+B,1),round(z-z0+B,1))
    casas=[n for n in TC.query(C,predicate='intersects') if C.contains(CS[n][0].representative_point())]
    vi=[n for n in TV.query(C,predicate='intersects') if VL[n].intersection(C).length>4];ca=[n for n in TP.query(C,predicate='intersects') if C.contains(CA[n].interpolate(.5,True))]
    if len(casas)<3 and not vi: return None
    ma=sorted([n for n in TM.query(C,predicate='intersects') if C.contains(MA[n][0].representative_point())],key=lambda n:-MA[n][0].area)[:45]
    px=lambda v:int(round((v+512)*10))
    im=Image.new('RGB',(L*10,L*10),(40,40,40));a,b=px(x0-B),px(z0-B);im.paste(foto.crop((max(0,a),max(0,b),min(10240,a+L*10),min(10240,b+L*10))),(max(0,-a),max(0,-b)));im=im.resize((L*K,L*K),Image.LANCZOS)
    def regla(im):
        d=ImageDraw.Draw(im)
        for v in range(0,L+1,10):
            for u in range(0,L,2): d.line([(v*K,u*K),(v*K,u*K+6)],fill=(255,255,255));d.line([(u*K,v*K),(u*K+6,v*K)],fill=(255,255,255))
            if v<L:
                for p in ((v*K+3,2),(3,v*K+2)): d.text(p,str(v),font=F(17),fill=(255,255,0),stroke_width=3,stroke_fill=(0,0,0))
        d.rectangle([B*K,B*K,(B+T)*K,(B+T)*K],outline=(255,255,255),width=2);return d
    pl=im.copy();d=ImageDraw.Draw(pl,'RGBA')
    for p in pr.piezas(calle.intersection(G)): d.line(k(p.exterior.coords),fill=(255,220,0,255),width=4)
    for n in TC.query(G,predicate='intersects'): d.line(k(CS[n][0].exterior.coords),fill=(0,255,255,255) if n in casas else (0,140,140,200),width=3,joint='curve')
    for n in ma: d.line(k(MA[n][0].exterior.coords),fill=(120,255,60,255),width=2)
    for n in ca: d.line(k(CA[n].coords),fill=(255,60,220,255),width=5)
    def nota(x,z,t,c,tam=19):
        q=k([(x,z)])[0];d.text(q,t,font=F(tam),fill=c,stroke_width=3,stroke_fill=(0,0,0),anchor='mm')
    for q,n in enumerate(ma,1): c=MA[n][0].representative_point();nota(c.x,c.y,f'M{q}',(150,255,90),16)
    for q,n in enumerate(casas,1): c=CS[n][0].representative_point();nota(c.x,c.y,str(q),(255,255,255),21)
    for q,n in enumerate(ca,1): c=CA[n].interpolate(.5,True);nota(c.x,c.y,f'P{q}',(255,120,235))
    for q,n in enumerate(vi,1): c=VL[n].intersection(C);c=max(c.geoms if hasattr(c,'geoms') else [c],key=lambda g:g.length).interpolate(.5,True);nota(c.x,c.y,f'V{q}',(255,225,40),22)
    regla(im);regla(pl);D=f'{DIR}/{i:02d}_{j:02d}';os.makedirs(D,exist_ok=True);im.save(D+'/foto.jpg',quality=88);pl.save(D+'/plano.jpg',quality=88)
    t=[f'FICHA {ZONA}/{i:02d}_{j:02d}','CASAS (número: centro x,y; área m2; alto m; techo que tiene hoy el modelo)']
    for q,n in enumerate(casas,1): c=CS[n][0].representative_point();t.append(f'{q}: {lo(c.x,c.y)} {CS[n][0].area:.0f} m2, {CS[n][1]:.1f} m, {TIPO[sal[n][3]]}')
    t.append('CALLES (número: nombre, ancho m)');t+=[f"V{q}: {vias[n]['n'] or 'sin nombre'}, {vias[n]['w']:.1f}" for q,n in enumerate(vi,1)]
    t.append('CAMINOS (número: largo m, ancho m, desnivel m)')
    for q,n in enumerate(ca,1): a,b=CA[n].coords[0],CA[n].coords[-1];t.append(f'P{q}: {CA[n].length:.0f}, {CW[n]:.1f}, {abs(alt(*a[:2])-alt(*b[:2])):.1f}')
    t.append('MATAS (número: área m2, alto oficial m o "sin dato")');t+=[f"M{q}: {MA[n][0].area:.0f}, {'%.0f'%MA[n][1] if MA[n][1] else 'sin dato'}" for q,n in enumerate(ma,1)]
    open(D+'/ficha.txt','w').write('\n'.join(t))
    r2=lambda p:[round(p.x,2),round(p.y,2)]
    json.dump(dict(o=[x0-B,z0-B],casas=[[int(n),*r2(CS[n][0].representative_point())] for n in casas],matas=[[int(n),*r2(MA[n][0].representative_point())] for n in ma],calles=[r2(max((g.geoms if hasattr(g:=VL[n].intersection(C),'geoms') else [g]),key=lambda q:q.length).interpolate(.5,True)) for n in vi],nombres=[[vias[n]['n'],int(n)] for n in vi],caminos=[[int(n),*r2(CA[n].interpolate(.5,True))] for n in ca]),open(D+'/mapa.json','w'))
    return f'{i:02d}_{j:02d}',len(casas),len(ma),len(vi),len(ca)
def fila(i): return [r for j in range(16) if (r:=tile(i,j))]
import multiprocessing as mp
with mp.get_context('fork').Pool(4) as po: R=[r for l in po.map(fila,range(16),chunksize=1) for r in l]
json.dump(R,open(DIR+'/indice.json','w'));print(ZONA,'fichas',len(R),'casas',sum(r[1] for r in R),'matas',sum(r[2] for r in R),'caminos',sum(r[4] for r in R))
