"""Mide una calle de los ajustes: casas a cada lado, ancho de calzada, pendiente. calle_medida.py [indice]"""
import sys,os,json,pickle,collections,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
from shapely.geometry import LineString,Point
H1,vias,calle,escal,est,plantaEst,CS,cam,muros,CT,BO=pickle.load(open(CRUDO+'/prep.pkl','rb'))
AJ=json.load(open(f'{RAIZ}/datos/ajustes_{ZONA}.json'));L=LineString(AJ['calles'][int((sys.argv+[0])[1])]['eje'])
def alt(x,z): return float(H1[min(1023,max(0,int(z+512))),min(1023,max(0,int(x+512)))])
for s in np.arange(0,L.length+.1,10):
    a=L.interpolate(s);b=L.interpolate(min(L.length,s+.5)) if s<L.length-.5 else a;c=L.interpolate(max(0,s-.5));d=np.array([b.x-c.x,b.y-c.y]);d/=np.linalg.norm(d)
    T=LineString([(a.x-d[1]*12,a.y+d[0]*12),(a.x+d[1]*12,a.y-d[0]*12)]);g=calle.intersection(T);g=[q for q in (g.geoms if hasattr(g,'geoms') else [g]) if q.distance(a)<2]
    print('s=%3d (%.0f,%.0f) cota %.1f ancho %.1f'%(s,a.x,a.y,alt(a.x,a.y),sum(q.length for q in g)))
F=[]
for i,(p,h,f) in enumerate(CS):
    if L.distance(p)<14:
        q=p.representative_point();s=L.project(q);b=L.interpolate(s);t=L.interpolate(min(L.length,s+1));lado=(t.x-b.x)*(q.y-b.y)-(t.y-b.y)*(q.x-b.x)
        F.append((s,'der' if lado>0 else 'izq',i,round(q.x),round(q.y),round(p.area),round(h,1),f,round(L.distance(p),1)))
for r in sorted(F): print('s=%.0f %s casa %d (%d,%d) %d m2 alto %.1f pisos %s a %.1f m'%r)
