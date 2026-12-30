"""Pasa la revisión por todas las calles de una zona.  barrio.py  → datos/calles/barrio_<zona>.json y .jpg
Cada calle recibe: paso libre, estorbos, pendiente, escalones bruscos y cuántas de sus casas arrancan al nivel que deben."""
import sys,os,json,math,pickle,collections,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
from shapely.geometry import LineString,Point,Polygon,box
from shapely.strtree import STRtree
from PIL import Image,ImageDraw
lug=json.load(open(SALIDA+'/lugar.json'));C=json.load(open(SALIDA+'/casas.json'));H=np.fromfile(SALIDA+'/h1.bin','<u2').reshape(1025,1025)/200;V=np.fromfile(SALIDA+'/vanos.bin','<f4').reshape(-1,8)
def alt(x,z):
    x=min(1023.,max(0,x+512));z=min(1023.,max(0,z+512));i,j=int(z),int(x);a,b=z-i,x-j;return float((H[i,j]*(1-b)+H[i,j+1]*b)*(1-a)+(H[i+1,j]*(1-b)+H[i+1,j+1]*b)*a)
P=[Polygon(np.array(k[0]).reshape(-1,2)).buffer(0) for k in C];P=[max(p.geoms,key=lambda g:g.area) if hasattr(p,'geoms') and len(p.geoms) else p for p in P];TC=STRtree(P)
otros=[(LineString(b),'baranda') for b in lug['barandas']]+[(LineString([(q[0],q[1]) for q in m]),'muro') for m in lug['muros'] if len(m)>1]+[(Point(p[0],p[2]).buffer(.15),'poste') for p in lug['postes']]
otros+=[(LineString([(g[0]+g[4]*.8,g[1]+g[5]*.8),(g[0]+g[2]*(g[6]+1)+g[4]*.8,g[1]+g[3]*(g[6]+1)+g[5]*.8)]),'escalera') for g in lug['gradas']]
otros+=[(Point(c[0]+c[4]*c[6],c[1]+c[5]*c[6]).buffer(.1),'cobertizo') for c in lug['cobertizos']]+[(Polygon([(l[0],l[1]),(l[2],l[3]),(l[2]+l[4]*l[6],l[3]+l[5]*l[6]),(l[0]+l[4]*l[6],l[1]+l[5]*l[6])]).buffer(0),'losa') for l in lug.get('ajustes',{}).get('losas',[])]
TO=STRtree([o for o,_ in otros]);puertas=STRtree([Point(v[1],v[3]) for v in V if v[0] in(0,4)]);R=[]
for n,v in enumerate(lug['vias']):
    if len(v['p'])<2: continue
    L=LineString(v['p']).intersection(box(-500,-500,500,500));L=max(L.geoms,key=lambda g:g.length) if hasattr(L,'geoms') and len(L.geoms) else L
    if L.is_empty or L.geom_type!='LineString' or L.length<8: continue
    paso=L.buffer(min(1.1,v['w']/2-.4),cap_style=2);mal=collections.Counter()
    for i in TC.query(paso,predicate='intersects'):
        if P[i].intersection(paso).area>.15: mal['casa']+=1
    for i in TO.query(paso,predicate='intersects'): mal[otros[i][1]]+=1
    s=np.arange(0,L.length,.5);h=np.array([alt(*L.interpolate(t).coords[0]) for t in s]);d=np.abs(np.diff(h))/.5;sal=int((d>.7).sum())
    cs=[]
    for i in TC.query(L.buffer(v['w']/2+6),predicate='intersects'):
        p=P[i];q=L.interpolate(L.project(p.centroid));c=p.exterior.interpolate(p.exterior.project(q));l=LineString([(c.x,c.y),(q.x,q.y)])
        if not any(P[j].intersection(l).length>.4 for j in TC.query(l,predicate='intersects') if j!=i): cs.append(int(i))   # nadie la tapa
    hun=0;sinp=0
    for i in cs:
        p=P[i];q=L.interpolate(L.project(p.centroid));c=p.exterior.interpolate(p.exterior.project(q))
        if .5<alt(q.x,q.y)-alt(c.x,c.y)<3.2 and C[i][2]-alt(q.x,q.y)>2.2 and not any(abs(l[0]-c.x)+abs(l[1]-c.y)<9 and Point(l[0],l[1]).distance(p)<.4 for l in lug.get('ajustes',{}).get('losas',[])): hun+=1
        if not any(1 for _ in puertas.query(p.buffer(.8),predicate='intersects')): sinp+=1
    nota=100-min(60,20*sum(mal.values()))-min(20,4*sal)-round(12*hun/max(1,len(cs)))-round(8*sinp/max(1,len(cs)))
    R.append(dict(i=n,n=v['n'],largo=round(L.length),ancho=v['w'],pend=round(100*float(np.percentile(d,90))) if len(d) else 0,estorbos=dict(mal),saltos=sal,casas=len(cs),hundidas=hun,sin_puerta=sinp,nota=nota,c=[round(t,1) for t in L.interpolate(.5,True).coords[0]]))
os.makedirs(f'{RAIZ}/datos/calles',exist_ok=True);json.dump(R,open(f'{RAIZ}/datos/calles/barrio_{ZONA}.json','w'),ensure_ascii=False,indent=0)
im=Image.new('RGB',(2048,2048),(24,26,30));d=ImageDraw.Draw(im);k=lambda c:[((x+512)*2,(z+512)*2) for x,z in c]
for p in P:
    if max(abs(p.centroid.x),abs(p.centroid.y))<512 and p.geom_type=='Polygon': d.polygon(k(p.exterior.coords),fill=(70,72,78))
for r in R: v=lug['vias'][r['i']];d.line(k(v['p']),fill=(60,220,110) if r['nota']>=90 else (255,205,50) if r['nota']>=70 else (255,80,70),width=max(4,int(v['w']*2)),joint='curve')
im.save(f'{RAIZ}/datos/calles/barrio_{ZONA}.jpg',quality=88)
T=collections.Counter();[T.update(r['estorbos']) for r in R];a=np.array([r['nota'] for r in R]);w=np.array([r['largo'] for r in R])
print(ZONA,len(R),'calles',int(w.sum()),'m | nota media %.0f'%np.average(a,weights=w),'| listas (90+):',(a>=90).sum(),'medias:',((a>=70)&(a<90)).sum(),'malas:',(a<70).sum(),'| estorbos',dict(T),'| saltos',sum(r['saltos'] for r in R),'| casas',sum(r['casas'] for r in R),'hundidas',sum(r['hundidas'] for r in R),'sin puerta',sum(r['sin_puerta'] for r in R))
for r in sorted(R,key=lambda r:r['nota'])[:6]: print('  ',{x:r[x] for x in('n','c','largo','nota','estorbos','saltos','hundidas','casas')})
