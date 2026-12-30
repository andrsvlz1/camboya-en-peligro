"""Busca lo que estorba en la calzada: barandas, bordes, muros, postes y escalinatas que caen dentro de la vía."""
import sys,os,json,pickle,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
from shapely.geometry import LineString,Point,box
from shapely.prepared import prep
import precisa as pr
q=pickle.load(open(CRUDO+'/prep.pkl','rb'));lug=json.load(open(SALIDA+'/lugar.json'));B=np.fromfile(SALIDA+'/bordes.bin','<f4').reshape(-1,6)
_cf=CRUDO+'/calle_final.pkl';c=(pickle.load(open(_cf,'rb')) if os.path.exists(_cf) else q[2]).intersection(box(-512,-512,512,512));d=prep(c.buffer(-.15,quad_segs=2));ejes=[LineString([p[:2] for p in v['p']]) for v in q[1] if len(v['p'])>1]
Z=[float(v) for v in sys.argv[1:5]];zona=lambda x,z:not Z or (Z[0]<x<Z[2] and Z[1]<z<Z[3])
def cuenta(n,L):
    r=[(round(x,1),round(z,1)) for x,z in L if zona(x,z) and d.contains(Point(x,z))];print(f'{n}: {len(r)} dentro de la calzada',r[:6]);return len(r)
t=cuenta('barandas',[p for b in lug['barandas'] for p in LineString(b).segmentize(.5).coords])
t+=cuenta('bordes',[(b[0],b[1]) for b in B]);t+=cuenta('muros',[(m[0],m[1]) for l in lug['muros'] for m in l]);t+=cuenta('postes',[(p[0],p[2]) for p in lug['postes']])
t+=cuenta('escalinatas',[p for l in lug['caminos'] for p in LineString([(a[0],a[1]) for a in l]).segmentize(1).coords]);print(ZONA,'total',t)
