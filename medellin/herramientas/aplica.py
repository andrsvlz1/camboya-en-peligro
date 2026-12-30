"""Lleva al modelo lo que vieron los revisores: casas que sobran o faltan, techos que llegan más lejos y cobertizos."""
import math,numpy as np
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
from shapely.affinity import rotate
from shapely.strtree import STRtree
import precisa as pr
DIR=dict(izquierda=(-1,0),derecha=(1,0),arriba=(0,-1),abajo=(0,1))
def aristas(p,d,cmin=.72):
    """Lados de la casa que miran hacia d, con su normal de salida."""
    a=np.array(p.exterior.coords);R=[]
    if not p.exterior.is_ccw: a=a[::-1]
    for A,B in zip(a[:-1],a[1:]):
        u=B-A;L=np.linalg.norm(u)
        if L<.9: continue
        n=np.array([u[1],-u[0]])/L
        if n@np.array(d)>cmin: R.append((A,B,n,L))
    return R
def aplica(CS,RV,calle,caminos):
    """Devuelve (casas, techo por índice, cobertizos). El índice de las casas existentes no cambia."""
    CS=[list(c) for c in CS];T=STRtree([c[0] for c in CS]);cob=[];n_=dict(ext=0,cob=0,mas=0,menos=0,nada=0)
    estorba=calle.intersection(box(-560,-560,560,560)).buffer(.35,quad_segs=2);TC=STRtree(pr.piezas(estorba)) ;PC=pr.piezas(estorba)
    paso=unary_union([l.buffer(.6,cap_style=2) for l in caminos if max(abs(l.centroid.x),abs(l.centroid.y))<520] or [Polygon()]);PP=pr.piezas(paso);TP=STRtree(PP)
    def limpia(q,i):
        o=[CS[j][0].buffer(.03,join_style=2) for j in T.query(q,predicate='intersects') if j!=i and CS[j][1]>0]+[PC[j] for j in TC.query(q,predicate='intersects')]+[PP[j] for j in TP.query(q,predicate='intersects')]
        return q.difference(unary_union(o)) if o else q
    for i,lado,m,igual,te in RV['extiende']:
        p=CS[i][0];hecho=False
        for A,B,n,L in aristas(p,DIR[lado]):
            m_=min(float(m),6.5 if igual else 4.5);q=limpia(Polygon([A,B,B+n*m_,A+n*m_]).buffer(0),i);q=[g for g in pr.piezas(q) if g.area>.35*L and g.distance(p)<.1]
            if not q: continue
            g=max(q,key=lambda g:g.area)
            if igual:
                u=p.union(g.buffer(.05,join_style=2)).buffer(.06,join_style=2).buffer(-.06,join_style=2);u=max(pr.piezas(u),key=lambda k:k.area,default=p)
                u=Polygon(u.exterior).simplify(.12)
                if u.is_valid and u.geom_type=='Polygon' and u.area<p.area*1.9+6: p=u;hecho=True
            else:
                # el fondo que de verdad cabe, medido en tres puntos del frente
                f=[]
                for t in (.2,.5,.8):
                    c=A+(B-A)*t;r=LineString([c+n*.05,c+n*m_]).intersection(g);f.append(r.length if r.geom_type=='LineString' else max((k.length for k in getattr(r,'geoms',[]) if k.geom_type=='LineString'),default=0))
                fo=float(np.median(f))
                if fo>.8 and L>1.6: cob.append([*[round(float(v),2) for v in (*A,*B,*n)],round(fo,2),i,te or '']);n_['cob']+=1;hecho=True
        if igual and hecho: CS[i][0]=p;n_['ext']+=1
        if not hecho: n_['nada']+=1
    for i,v in RV['casas'].items():
        if v.get('techo')=='no_hay' and CS[i][0].area<160: CS[i][1]=0;n_['menos']+=1
    techo={}
    for x,z,a,l,g,te,h in RV['falta_casa']:
        p=rotate(box(x-a/2,z-l/2,x+a/2,z+l/2),g);p=limpia(p,-1);p=max(pr.piezas(p.buffer(-.3).buffer(.3,join_style=2)),key=lambda k:k.area,default=None)
        if p is None or p.area<9: n_['nada']+=1;continue
        CS.append([Polygon(p.exterior).simplify(.12),h,max(1,round(h/2.62))]);techo[len(CS)-1]=te;n_['mas']+=1
    print('  revisión aplicada',n_);return CS,techo,cob
