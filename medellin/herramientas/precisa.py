"""Geometría precisa a partir de la cartografía oficial: calles entre sus bordes, caminos, casas del catastro,
relieve ajustado a las curvas de nivel, calzadas niveladas y muros de contención."""
import json,os,math,collections
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
from shapely.affinity import translate
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely.prepared import prep
import time
_t=[time.time()]
def reloj(n): print('  [%.1f s] %s'%(time.time()-_t[0],n),flush=True);_t[0]=time.time()
from marco import *
J=lambda n:json.load(open(os.path.join(CRUDO,n+'.json')))
def lineas(n,campo=None):
    return [(LineString([xz(*q[:2]) for q in l]),f['attributes'].get(campo) if campo else None) for f in J(n) for l in (f.get('geometry') or {}).get('paths',[]) if len(l)>1]
def puntos(l,n):
    """n puntos repartidos sobre la línea, de una vez."""
    import shapely
    return shapely.get_coordinates(shapely.line_interpolate_point(l,np.linspace(0,1,n),normalized=True))
def piezas(g): return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and not p.is_empty]
def pinta(ps,medio,paso,valores=None,modo='L'):
    n=int(2*medio/paso);im=Image.new(modo,(n,n),0 if modo=='L' else -1);d=ImageDraw.Draw(im);k=lambda c:[((x+medio)/paso-.5,(z+medio)/paso-.5) for x,z in c]
    for i,g in enumerate(ps):
        for p in piezas(g):
            d.polygon(k(p.exterior.coords),fill=1 if valores is None else valores[i])
            if valores is None:
                for h in p.interiors: d.polygon(k(h.coords),fill=0)
    return np.asarray(im)

# ---------- casas
def casas_catastro():
    G=collections.defaultdict(list)
    for e in J('casas'):
        a=e['attributes']
        if not e.get('geometry') or a['tipo_construccion'] in NO_CASA or not a['numero_pisos']: continue
        p=Polygon([xz(*q[:2]) for q in e['geometry']['rings'][0]]).buffer(0)
        if p.area>.4: G[a['id_construccion'][:11]].append((p,int(a['numero_pisos'])))
    out=[]
    for l in G.values():
        por=collections.defaultdict(list)
        for p,f in l: por[f].append(p)
        P=[[q,f] for f,ps in por.items() for q in piezas(unary_union([p.buffer(.07,join_style=2) for p in ps]).buffer(-.07,join_style=2).buffer(0))]
        P.sort(key=lambda k:k[0].area)
        # los retazos menores de 12 m² se unen al vecino con el que comparten más borde
        while len(P)>1 and P[0][0].area<12:
            q,f=P.pop(0);b=q.buffer(.15);m=max(range(len(P)),key=lambda k:b.intersection(P[k][0]).area)
            if b.intersection(P[m][0]).area<.05:
                if q.area>7: out.append((q,f))
                continue
            u=piezas(P[m][0].union(q).buffer(.08,join_style=2).buffer(-.08,join_style=2).buffer(0));P[m][0]=max(u,key=lambda k:k.area);P.sort(key=lambda k:k[0].area)
        out+=[(q,f) for q,f in P if q.area>7]
    return out
def desfase(A,B,medio,paso,lado=220,m=9):
    """Corrimiento local (dx,dz) que lleva B sobre A, por ventanas."""
    n=int(lado/paso);r=int(m/paso);K=A.shape[0]//n;D=np.zeros((K,K,3))
    for i in range(K):
        for j in range(K):
            a=A[i*n:(i+1)*n,j*n:(j+1)*n].astype('f4');b=B[i*n:(i+1)*n,j*n:(j+1)*n].astype('f4')
            if a.mean()<.05 or b.mean()<.05: continue
            f=np.fft.ifft2(np.fft.fft2(a-a.mean())*np.conj(np.fft.fft2(b-b.mean()))).real;f=np.roll(f,(r,r),(0,1))[:2*r+1,:2*r+1];q=np.unravel_index(f.argmax(),f.shape)
            D[i,j]=((q[1]-r)*paso,(q[0]-r)*paso,1)
    ok=D[...,2]>0;med=np.median(D[ok][:,:2],0)
    for i in range(K):
        for j in range(K):
            if not ok[i,j] or np.hypot(*(D[i,j,:2]-med))>4: D[i,j,:2]=med
    print('  corrimiento del modelo 2025 (x,z): mediana',med,'rango',D[...,:2].min((0,1)),D[...,:2].max((0,1)))
    return lambda x,z:D[min(K-1,max(0,int((z+medio)/lado))),min(K-1,max(0,int((x+medio)/lado))),:2]
def casas(calle,estorbo,est=()):
    C=casas_catastro();E=[]
    for e in J('edif'):
        if e.get('geometry') and len(e['geometry']['rings'][0])>3:
            p=Polygon([xz(*q[:2]) for q in e['geometry']['rings'][0]]).buffer(0)
            if p.area>9: E.append((p,min(90,e['attributes']['agl'] or 3)))
    A=pinta([p for p,_ in C],1100,.5);B=pinta([p for p,_ in E],1100,.5);mv=desfase(A,B,1100,.5)
    E=[(translate(p,*mv(p.centroid.x,p.centroid.y)),h) for p,h in E]
    H=pinta([p for p,_ in E],1100,.5,[float(h) for _,h in E],'F')
    out=[];corr=0;pc=piezas(calle);Tq=STRtree(pc);pe=prep(estorbo);reloj('corrimiento')
    for p,f in C:
        x0,z0,x1,z1=p.bounds;i0,i1,j0,j1=[int((v+1100)*2) for v in (z0,z1,x0,x1)];v=H[max(0,i0):i1+1,max(0,j0):j1+1];m=A[max(0,i0):i1+1,max(0,j0):j1+1]>0;v=v[m&(v>0)] if v.size else v
        h0=2.6*f+.2;h=float(np.median(v)) if v.size>8 else h0
        # la altura medida en 2025 manda; el catastro suele tener menos pisos de los construidos
        g=min(max(h,.72*h0),max(2.4*h0,h0+5.6));corr+=g!=h;out.append((p,g,max(1,round(g/2.62))))
    n=len(out);T=STRtree([p for p,_ in C]);nu=0
    for p,h in E: # construcciones que el catastro todavía no tiene (junto a las estaciones son rampas y escaleras, no casas)
        if any(p.distance(e)<33 for e in est): continue
        k=T.query(p)
        if len(k):
            u=unary_union([C[i][0] for i in k])
            if p.intersection(u).area>.22*p.area: continue
            p=p.difference(u.buffer(.05))
        for q in piezas(p):
            q=q.buffer(-.4).buffer(.4,join_style=2)
            for q in piezas(q):
                if q.area>16 and sum(pc[i].intersection(q).area for i in Tq.query(q,predicate='intersects'))<.12*q.area: out.append((q,h,max(1,round(h/2.6))));nu+=1
    res=[]
    for p,h,f in out:
        if pe.intersects(p):
            q=piezas(p.difference(estorbo))
            if not q: continue
            p=max(q,key=lambda k:k.area)
            if p.area<10: continue
        p=Polygon(p.exterior).simplify(.1)
        if p.geom_type=='Polygon' and p.is_valid and max(abs(p.centroid.x),abs(p.centroid.y))<1090: res.append((p,h,f))
    print('  catastro',n,'añadidas del modelo 2025',nu,'altura acotada por pisos en',corr,'total',len(res));return res

# ---------- calles
def rayo(T,L,p,n,m=11.5):
    r=LineString([p,p+n*m]);d=[]
    for k in T.query(r,predicate='intersects'):
        g=L[k].intersection(r)
        for q in (g.geoms if hasattr(g,'geoms') else [g]):
            if q.geom_type=='Point': d.append(math.dist(q.coords[0],p))
    return sorted(d)
def calles(vias,cat,escal=None):
    FC,TC,FA=caras([LineString(v['p']) for v in vias],cat);UF=unary_union([f.buffer(.04) for f in FC]);UA=unary_union([f.buffer(.04) for f in FA] or [Polygon()])
    B=[l for l,_ in lineas('bordes')];T=STRtree(B);Tc=STRtree(cat);ej=[dict(v) for v in vias];Lv=[LineString(v['p']) for v in vias];usados=STRtree(Lv)
    OC=pinta(cat,1100,.5)>0;tt=np.arange(-8,8.01,.4)
    def corredor(p,m):
        """Sin borde oficial: el hueco libre entre fachadas más cercano al eje."""
        q=p[None]+m[None]*tt[:,None];i=((q+1100)*2).astype(int);k=((i>=0)&(i<4400)).all(1);o=np.ones(len(tt),bool);o[k]=OC[i[k,1],i[k,0]];mejor=None;a=0
        while a<len(tt):
            if o[a]: a+=1;continue
            b=a
            while b+1<len(tt) and not o[b+1]: b+=1
            u,v=tt[a]-.2,tt[b]+.2
            if v-u>=2.3:
                d=0 if u<=0<=v else min(abs(u),abs(v))
                if mejor is None or d<mejor[0]: mejor=(d,u,v,a==0,b==len(tt)-1)
            a=b+1
        return mejor
    for l,w in lineas('calzadas','ancho_calzada'):
        if escal is not None and l.distance(escal)<3 and l.intersection(escal.buffer(7)).length>.35*l.length: continue
        s=[l.interpolate(t,True) for t in np.linspace(.05,.95,9)]
        if sum(Lv[usados.nearest(q)].distance(q)>6 for q in s)>=6: ej.append(dict(k='residential',n='',w=float(w or 5),p=[list(c) for c in l.coords],nueva=1))
    P=[];PA=[];peat=[];con=0;tot=0;partes=[]
    CARRO=('residential','unclassified','tertiary','secondary','primary','service','living_street')
    def pasa(q,t=.2): # ¿cabe la calle, o la línea va por encima de las casas?
        f=q.buffer(1.3,cap_style=2);return sum(f.intersection(cat[i]).area for i in Tc.query(f))<t*f.area
    def seguido(q,l,oid): # el tramo sale de una calzada (o de otra vía) y vuelve a entrar en ella
        def pega(c):
            p=Point(c)
            if min(l.project(p),l.length-l.project(p))>.5: return True
            return any(k!=oid and Lv[k].distance(p)<1 for k in usados.query(p.buffer(1.2)))
        return pega(q.coords[0]) and pega(q.coords[-1])
    for oid,v in enumerate(ej): # cada eje se parte: lo que va dentro de una calzada oficial y lo que no
        v['oid']=oid;l=LineString(v['p']);de=l.intersection(UF);fu=l.difference(UF);ab=fu.intersection(UA) if FA else LineString();fu=fu.difference(UA) if FA else fu
        for g,o in ((de,1),(ab,2),(fu,0)):
            for q in (g.geoms if hasattr(g,'geoms') else [g]):
                if q.geom_type!='LineString': continue
                if not o and not v.get('nueva') and v['k'] in CARRO and .1<q.length<70 and seguido(q,l,oid) and pasa(q): partes.append({**v,'p':[list(c) for c in q.coords],'of':0,'une':1})
                elif q.length>(1 if o==1 else 3 if o else 6): partes.append({**v,'p':[list(c) for c in q.coords],'of':o})
    for v in partes:
        l=LineString(v['p']);n=max(2,int(l.length/2)+1);S=np.linspace(0,l.length,n);X=np.array([l.interpolate(s).coords[0] for s in S]);t=np.gradient(X,axis=0);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;N=np.stack([-t[:,1],t[:,0]],1)
        Lf=np.full(n,np.nan);R=np.full(n,np.nan);fach=np.zeros(n,bool)
        for i in range(n):
            a,b=rayo(T,B,X[i],N[i]),rayo(T,B,X[i],-N[i])
            if a and b: Lf[i],R[i]=a[0],b[0]
            elif len(a)>1 and a[0]<3.5 and 2.6<a[1]-a[0]<14: Lf[i],R[i]=a[1],-a[0]   # el eje cayó fuera de la calzada
            elif len(b)>1 and b[0]<3.5 and 2.6<b[1]-b[0]<14: Lf[i],R[i]=-b[0],b[1]
            elif a and a[0]<v['w']: Lf[i]=a[0]
            elif b and b[0]<v['w']: R[i]=b[0]
            if np.isnan(Lf[i]) or np.isnan(R[i]):
                h=corredor(X[i],N[i])
                if h and (h[0]>0 or np.isnan(Lf[i]) and np.isnan(R[i])) and not(h[3] and h[4]):
                    W_=v['w']+1.2;u,q=h[1]+.35,h[2]-.35
                    if h[3]: u=max(u,q-W_)
                    if h[4]: q=min(q,u+W_)
                    if q-u>W_: c_=min(max(0,u+W_/2),q-W_/2);u,q=c_-W_/2,c_+W_/2
                    Lf[i],R[i]=q,-u;fach[i]=True
        ok=(np.isfinite(Lf)|np.isfinite(R))&~fach;en=ok.mean();tot+=n;con+=n*(v['of']>0)
        if v['of']==2:
            m=nd.binary_closing(np.pad(ok,6),np.ones(11))[6:-6];m=nd.binary_opening(np.pad(m,6,mode='edge'),np.ones(5))[6:-6]
            if not m.all():
                cor=np.where(np.diff(m.astype(int)))[0]+1;ini=[0,*cor];fin=[*cor,n]
                for a_,b_ in zip(ini,fin):
                    if b_-a_<2: continue
                    tr=[list(c) for c in X[max(0,a_-1):min(n,b_+1)]]
                    if m[a_]: partes.append({**v,'p':tr,'of':3})
                    elif not v.get('nueva') and v['k'] in CARRO and LineString(tr).length<70 and pasa(LineString(tr)): partes.append({**v,'p':tr,'of':0,'une':1})
                    elif b_-a_>3: lib_=np.nanmedian(np.where(np.isfinite(Lf[a_:b_])&np.isfinite(R[a_:b_]),(Lf+R)[a_:b_],2.4));peat.append({**v,'k':'path','p':tr,'w':round(float(min(2.6,max(1.6,(lib_ if np.isfinite(lib_) else 2.4)-.5))),1)})
                continue
        if not v['of'] and not v.get('une'):
            libre=np.nanmedian(np.where(np.isfinite(Lf)&np.isfinite(R),Lf+R,np.nan)) if (np.isfinite(Lf)&np.isfinite(R)).any() else 0
            if v.get('nueva') or v['k'] in('service','pedestrian','living_street') or l.length<35 or libre<4.4:
                v['k']='path';v['w']=round(float(min(2.6,max(1.6,libre-.6 if libre else 1.8))),1);peat.append(v);continue
        if en<.25 and v['k']!='pedestrian' and not v.get('une'): # sin bordes oficiales: ¿de verdad pasa un carro?
            f=l.buffer(1.6);k=Tc.query(f);oc=sum(f.intersection(cat[i]).area for i in k)/f.area
            if oc>.18: v['k']='path';v['w']=1.8;peat.append(v);continue
        W=v['w'];med=lambda a:np.nanmedian(np.where(fach,np.nan,a)) if np.isfinite(a[~fach]).any() else np.nan;mL,mR=med(Lf),med(R)
        if np.isnan(mL): mL=max(1.2,W-mR) if np.isfinite(mR) else W/2
        if np.isnan(mR): mR=max(1.2,W-mL)
        def llena(a,m):
            a=np.where(np.isfinite(a),a,m)
            loc=nd.median_filter(a,min(11,n),mode='nearest');a=np.where(np.abs(a-loc)>1.0,loc,a);a=np.where(fach,a,np.minimum(a,max(m*1.7,m+2)));return nd.gaussian_filter1d(a,1.2,mode='nearest')
        a,b=llena(Lf,mL),llena(R,mR);an=np.clip(a+b,2.6,17);c=(a-b)/2;Y=X+N*c[:,None]
        z=[Polygon([Y[i]+N[i]*an[i]/2,Y[i+1]+N[i+1]*an[i+1]/2,Y[i+1]-N[i+1]*an[i+1]/2,Y[i]-N[i]*an[i]/2]).buffer(.02) for i in range(n-1)]
        bien=np.isfinite(Lf)&np.isfinite(R)&~fach;zb=[q for i,q in enumerate(z) if q.is_valid and bien[i] and bien[i+1]]+[Point(*Y[i]).buffer(an[i]/2) for i in (0,-1) if bien[i]]
        z=[q for q in z if q.is_valid and q.area>0]+[Point(*Y[0]).buffer(an[0]/2-.1),Point(*Y[-1]).buffer(an[-1]/2-.1)]
        if v['of']==0: P+=z
        else: PA+=z
        g=LineString(Y).simplify(.15);v['p']=[[float(x),float(y)] for x,y in g.coords];v['w']=round(float(np.median(an)),2);v['ok']=1
    VO=[v for v in partes if 'ok' in v]
    for _ in range(2): # los ejes quedan unidos: cada punta suelta se lleva hasta la vía que sigue
        LL=[LineString(v['p']) for v in VO];TT=STRtree(LL)
        for i,v in enumerate(VO):
            for e in (0,-1):
                p=Point(v['p'][e]);c=[(LL[k].distance(p),k) for k in TT.query(p.buffer(5)) if k!=i]
                if not c or min(c)[0]<.05 or min(c)[0]>4.5: continue
                b=LL[min(c)[1]];t=b.interpolate(b.project(p));t=[t.x,t.y];v['p'].insert(0,t) if e==0 else v['p'].append(t)
    reloj('bordes');ab=rellena(PA,B) if PA else Polygon();u=unary_union([f.buffer(.03) for f in FC]+[q.buffer(.02) for q in P]+[ab]);reloj('unión de calzadas');SO=sobrantes(u,cat);u=unary_union([u]+[g.buffer(.15) for g,_ in SO]).buffer(.45,quad_segs=2).buffer(-.45,quad_segs=2);FC=FC+[g for g,_ in SO];TC=TC+[t for _,t in SO];reloj('vías sueltas');print('  calles',sum('ok' in v for v in partes),'con borde oficial en %.0f%% del trazado; pasan a camino'%(100*con/max(1,tot)),len(peat))
    return [v for v in partes if 'ok' in v],peat,u,list(zip(FC,TC))

# ---------- calzadas exactas: los bordes oficiales encierran cada una
def verde_en(p,n=24):
    """Cuánto verde hay dentro de un polígono, según la ortofoto."""
    global _O2
    if '_O2' not in globals():
        im=Image.new('RGB',(4096,4096))
        for a in range(2):
            for b in range(2): im.paste(Image.open(os.path.join(CRUDO,f'o2_{a}_{b}.jpg')),(a*2048,b*2048))
        _O2=np.asarray(im).astype('f4')/255
    x0,z0,x1,z1=p.bounds;X,Z=np.meshgrid(np.linspace(x0,x1,n),np.linspace(z0,z1,n));q=[(x,z) for x,z in zip(X.ravel(),Z.ravel()) if p.contains(Point(x,z))] or [p.representative_point().coords[0]]
    c=np.array([_O2[min(4095,int((z+1536)/.75)),min(4095,int((x+1536)/.75))] for x,z in q]);return float(np.mean(np.clip((2*c[:,1]-c[:,0]-c[:,2])/(c.sum(1)+.02)*9,0,1)))
def caras(ejes,cat):
    from shapely.ops import polygonize
    B=lineas('bordes','lvtipo');L=[l for l,_ in B];T=STRtree(L);sueltos=[]
    for i,l in enumerate(L):
        if l.is_ring: continue
        for c in (l.coords[0],l.coords[-1]):
            p=Point(c)
            if not any(k!=i and L[k].distance(p)<.02 for k in T.query(p.buffer(.05))): sueltos.append((i,p))
    con=[]
    for j,(i,p) in enumerate(sueltos):   # cierra huecos pequeños y extremos cortados
        k=[(L[q].distance(p),q) for q in T.query(p.buffer(2.5)) if q!=i]
        if k:
            d,q=min(k);r=L[q].interpolate(L[q].project(p))
            if d>.001: con.append(LineString([p,r]))
            continue
        k=[(p.distance(r),r) for m,(i2,r) in enumerate(sueltos) if m!=j and p.distance(r)<15]
        if k: con.append(LineString([p,min(k,key=lambda v:v[0])[1]]))
    marco_=box(-1095,-1095,1095,1095)   # los anillos son manzanas: la calzada es lo que queda entre ellas, cerrado por el marco
    F=[f for f in polygonize(unary_union(L+con+[marco_.exterior])) if marco_.buffer(1).covers(f)];si=[];duda=[];abiertas=[]
    import shapely
    pe=[l.interpolate(t) for l in ejes for t in np.arange(1.5,l.length,3)];pc_=[c.representative_point() for c in cat];ac=np.array([c.area for c in cat])
    AX=np.bincount(STRtree(pe).query(F,predicate='contains')[0],minlength=len(F))*3.;q=STRtree(pc_).query(F,predicate='contains');CA=np.bincount(q[0],weights=ac[q[1]],minlength=len(F))
    if os.environ.get('VER'):
        for i in np.argsort(-AX)[:7]: print('   cara ax %d area %d largo %d casas %.2f huecos %d caja %s'%(AX[i],F[i].area,F[i].length,CA[i]/F[i].area,len(F[i].interiors),[round(v) for v in F[i].bounds]))
    for f,ax,ca in zip(F,AX,CA):
        if f.area<6: continue
        w=2*f.area/f.length;cas=ca/f.area
        if ax>4 and ax/f.area>1/24 and cas<.10: si.append(f)
        elif ax>40 and ax/f.length>.05 and cas<.40: abiertas.append(f)      # calle cuyo borde quedó abierto y se une con el monte
        elif 1.1<w<9 and f.area/(w*w)>3.2 and cas<.06: duda.append(f)
    n=0;O=[];D=[]
    for i,f in enumerate(duda): # sin eje: calle si no es separador ni zona verde
        e=f.exterior
        for t in np.linspace(0,1,40)[:-1]:
            p=e.interpolate(t,True);r=e.interpolate((t+.01)%1,True);dx,dz=r.x-p.x,r.y-p.y;L_=math.hypot(dx,dz)+1e-9
            for g in (1,-1):
                o=Point(p.x-dz/L_*.35*g,p.y+dx/L_*.35*g)
                if not f.contains(o): O.append(o);D.append(i);break
    if O:
        D=np.array(D);toca=np.zeros(len(O),bool);q=STRtree(O).query(si+abiertas,predicate='contains')[1];toca[q]=True
        for i,f in enumerate(duda):
            if toca[D==i].mean()>.72 or verde_en(f)>.42: continue
            si.append(f);n+=1
    tip=[]
    for f in si:
        c=collections.Counter()
        for k in (T.query(f.buffer(.1),predicate='intersects') if f.area<4e4 else []): c[B[k][1]]+=min(L[k].length,L[k].intersection(f.buffer(.1)).length)
        tip.append(c.most_common(1)[0][0] if c else 1)
    print('  calzadas oficiales',len(si),'(%d m²)'%sum(f.area for f in si),'de ellas sin eje en OSM',n,'| abiertas',len(abiertas),'| tipos',dict(collections.Counter(tip)));return si,tip,abiertas
def rellena(quads,bordes,paso=.25,medio=1100,alcance=2.6):
    """Crece desde la franja del eje hasta los bordes oficiales, sin cruzarlos; en los huecos avanza como mucho `alcance`."""
    import cv2
    n=int(2*medio/paso);k=lambda c:np.round((np.asarray(c)[:,:2]+medio)/paso*16-8).astype(np.int32)
    A=np.zeros((n,n),np.uint8)
    for q in quads:
        for p in piezas(q): cv2.fillPoly(A,[k(p.exterior.coords)],1,shift=4)
    E=np.zeros((n,n),np.uint8)
    for l in bordes: cv2.polylines(E,[k(l.coords)],False,1,1,cv2.LINE_8,shift=4)
    A&=~E&1;cruz=cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3));libre=(E==0).astype(np.uint8)
    # lo que la franja dejó al otro lado de un borde son astillas: fuera
    m,lab,est,_=cv2.connectedComponentsWithStats(A,connectivity=4);ch=est[:,cv2.CC_STAT_AREA]<int(30/paso**2);A[ch[lab]]=0
    for _ in range(int(alcance/paso)): A=cv2.dilate(A,cruz)&libre
    A=cv2.dilate(A,np.ones((3,3),np.uint8));A=cv2.morphologyEx(A,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    C,H=cv2.findContours(A,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);out=[]
    def anillo(c):
        c=c[:,0,:].astype(float);c=(c+.5)*paso-medio
        return nd.gaussian_filter1d(c,2.0,axis=0,mode='wrap') if len(c)>14 else c
    for i,c in enumerate(C):
        if H[0][i][3]>=0 or len(c)<20: continue
        h=[];q=H[0][i][2]
        while q>=0:
            if cv2.contourArea(C[q])*paso**2>3: h.append(anillo(C[q]))
            q=H[0][q][0]
        p=Polygon(anillo(c),h).simplify(.07)
        out.append(p if p.is_valid else p.buffer(0))
    return unary_union(out)
def sobrantes(calle,cat,paso=.25,medio=1100):
    import cv2
    n=int(2*medio/paso);k=lambda c:np.round((np.asarray(c)[:,:2]+medio)/paso*16-8).astype(np.int32);D=cv2.distanceTransform(1-pinta([calle.boundary.buffer(.2)],medio,paso).astype(np.uint8),cv2.DIST_L2,5)*paso;out=[];Tc=STRtree(cat)
    for tipo in (1,2,3):
        E=np.zeros((n,n),np.uint8)
        for l,t in lineas('bordes','lvtipo'):
            if t==tipo or (tipo==1 and t not in(1,2,3)): cv2.polylines(E,[k(l.coords)],False,1,1,cv2.LINE_8,shift=4)
        E[D<.9]=0;m,lab,est,_=cv2.connectedComponentsWithStats(E,connectivity=8);ch=est[:,cv2.CC_STAT_AREA]<40;E[ch[lab]]=0
        q=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(33,33));F=cv2.morphologyEx(E,cv2.MORPH_CLOSE,q);F=cv2.morphologyEx(F,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
        C,_=cv2.findContours(F,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        for c in C:
            if cv2.contourArea(c)*paso**2<45: continue
            p=Polygon(nd.gaussian_filter1d((c[:,0,:]+.5)*paso-medio,2,axis=0,mode='wrap')).simplify(.08).buffer(0);p=p.difference(calle)
            for g in piezas(p):
                w=2*g.area/g.length
                if g.area<40 or not 1.0<w<4.6 or verde_en(g)>.5: continue
                if sum(cat[i].intersection(g).area for i in Tc.query(g,predicate='intersects'))>.12*g.area: continue
                out.append((g,tipo))
    print('  vías añadidas desde bordes sueltos',len(out),'(%d m²)'%sum(g.area for g,_ in out));return out
def une_pares(L):
    """Los caminos anchos vienen dibujados por sus dos bordes: se unen en uno, con su ancho en cada punto."""
    import shapely
    L=sorted(L,key=lambda l:-l.length);T=STRtree(L);usado=[None]*len(L);out=[]
    for i,A in enumerate(L):
        if usado[i] is True: continue
        A=usado[i] or A
        if A.is_empty or A.length<1.6: continue
        n=max(3,int(A.length/.9));P=puntos(A,n);t=np.gradient(P,axis=0);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;mejor=None
        for j in T.query(A.buffer(3.9)):
            if j<=i or usado[j] is True: continue
            B=usado[j] or L[j]
            if B.is_empty or B.length<1.6: continue
            pr_=shapely.line_locate_point(B,shapely.points(P));Q=shapely.get_coordinates(shapely.line_interpolate_point(B,pr_));d=np.hypot(*(Q-P).T);e=shapely.get_coordinates(shapely.line_interpolate_point(B,np.minimum(B.length,pr_+.4)))-shapely.get_coordinates(shapely.line_interpolate_point(B,np.maximum(0,pr_-.4)));e/=np.linalg.norm(e,axis=1)[:,None]+1e-9
            ok=(d>.8)&(d<3.8)&(abs((e*t).sum(1))>.88)&(pr_>.05)&(pr_<B.length-.05)
            if ok.sum()>=5 and (mejor is None or ok.sum()>mejor[0]): mejor=(ok.sum(),j,ok,Q,d,pr_)
        W=np.full(n,1.7)
        if mejor and mejor[0]>=min(.5*n,.5*(usado[mejor[1]] or L[mejor[1]]).length/.9):
            _,j,ok,Q,d,pr_=mejor;ok=nd.binary_closing(np.pad(ok,3),np.ones(5))[3:-3];f=nd.gaussian_filter1d(ok.astype(float),1.5);P=P+(Q-P)*(.5*f)[:,None]*(d<4.2)[:,None];W=1.7+(np.clip(d,0,3.8)+.3-1.7)*f
            B=usado[j] or L[j];r=B.difference(LineString(P).buffer(2.4)) if len(P)>1 else B;r=max(r.geoms,key=lambda g:g.length) if hasattr(r,'geoms') and len(r.geoms) else r;usado[j]=r if r.length>3 else True
        out.append(np.column_stack([P,np.clip(W,1.2,4.2)]))
    return out
def cose(calle,vias,casas,m=560):
    """Une los tramos de una misma vía que quedaron separados: donde el eje sale de la calzada y vuelve a entrar."""
    from shapely.ops import linemerge
    c=calle.intersection(box(-m,-m,m,m));pc=prep(c);T=[];W=[]
    for v in vias:
        g=LineString([q[:2] for q in v['p']])
        if g.length<1 or not pc.intersects(g): continue
        o=g.difference(c.buffer(.03));o=[q for q in (o.geoms if hasattr(o,'geoms') else [o]) if q.length>.02]
        T+=o;W+=[v['w']]*len(o)
    puntas=[Point(q) for t in T for q in (t.coords[0],t.coords[-1])];nuevo=[]
    for t,w in zip(T,W):
        if t.length>16: continue
        a,b=Point(t.coords[0]),Point(t.coords[-1]);toca=lambda p:c.distance(p)<.4 or sum(p.distance(q)<.6 for q in puntas)>1
        if not(toca(a) and toca(b)): continue
        # ancho: el de la calzada a cada lado del corte
        k=t.buffer(w/2+1.5,cap_style=2);cer=c.intersection(t.buffer(w*.9));ancho=w/2
        e=LineString([a,b]) if a.distance(b)>.05 else t;u=np.array([b.x-a.x,b.y-a.y]);l=np.linalg.norm(u);u=u/l if l>.05 else np.array([1.,0.])
        ln=LineString([(a.x-u[0]*1.6,a.y-u[1]*1.6),*list(t.coords),(b.x+u[0]*1.6,b.y+u[1]*1.6)])
        nuevo.append(ln.buffer(ancho*.97,cap_style=2,join_style=1))
    if not nuevo: return calle,0
    N=unary_union(nuevo);cs=[p for p in casas if N.intersects(p)];z=N.buffer(3)
    u=c.intersection(z).union(N);u=u.buffer(1.1).buffer(-1.1).intersection(z)            # rellena las esquinas redondeadas junto al corte
    if cs: u=u.difference(unary_union(cs))
    import shapely as sh
    q=lambda g:sh.make_valid(sh.set_precision(sh.make_valid(g),.01))
    fuera=q(calle.difference(box(-m,-m,m,m)));den=q(q(c).union(q(u)).buffer(.06,quad_segs=2).buffer(-.06,quad_segs=2))
    return MultiPolygon(piezas(q(unary_union([fuera,den])))),len(nuevo)
def bordillos(calle,tipos,casa,paso=1.0):
    """Contorno de la calzada con lo que hay al lado: ancho libre para andén y si es zona verde."""
    HC=nd.distance_transform_edt(pinta(casa,560,.25)==0)*.25;CA=nd.distance_transform_edt(pinta([calle],560,.25)==0)*.25;out=[];Tt=STRtree([p for p,_ in tipos])
    val=lambda M,x,z:float(M[min(4479,max(0,int((z+560)*4))),min(4479,max(0,int((x+560)*4)))])
    for g in piezas(calle):
        for r in [g.exterior,*g.interiors]:
            if r.length<5: continue
            l=LineString(r.coords).simplify(.06);n=max(4,int(l.length/paso));P=np.array([l.interpolate(t,True).coords[0] for t in np.linspace(0,1,n+1)[:-1]]);t=np.roll(P,-1,0)-np.roll(P,1,0);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;N=np.stack([t[:,1],-t[:,0]],1)
            if not calle.covers(Point(*(P[0]-N[0]*.12))) and calle.covers(Point(*(P[0]+N[0]*.12))): N=-N
            isla=r is not g.exterior and Polygon(r).area<260;W=[];V=[]
            for p,m in zip(P,N):
                w=0
                for q in (.3,.6,.9,1.2,1.5,1.8):
                    x,z=p+m*q
                    if val(HC,x,z)<.12 or val(CA,x,z)<q*.55: break
                    w=q
                W.append(w);x,z=p+m*1.0;V.append(verde_en(Point(x,z).buffer(.8),3))
            W=nd.minimum_filter1d(np.array(W),3,mode='wrap');W=nd.gaussian_filter1d(W,1.2,mode='wrap');V=nd.gaussian_filter1d(np.array(V),3,mode='wrap');k=Tt.nearest(Point(*P[0]));t0=tipos[k][1]
            out.append(dict(c=[[round(float(v),2) for v in (*p,*m,w,g_)] for p,m,w,g_ in zip(P,N,W,V)],i=int(isla),t=int(t0)))
    return out

# ---------- relieve
def ajusta_curvas(H):
    P=np.array([(*xz(*q[:2]),f['attributes']['altura_sobre_nivel_mar']) for f in J('curvas') for l in (f.get('geometry') or {}).get('paths',[]) for q in l],float)
    # más puntos a lo largo de cada curva
    Q=[]
    for l,z in lineas('curvas','altura_sobre_nivel_mar'):
        import shapely
        c=shapely.get_coordinates(shapely.line_interpolate_point(l,np.arange(0,l.length,1.5)));Q.append(np.column_stack([c,np.full(len(c),z)]))
    P=np.concatenate(Q);P=P[(abs(P[:,:2])<511).all(1)];r=P[:,2]-nd.map_coordinates(H,[P[:,1]+512,P[:,0]+512],order=1);ok=abs(r-np.median(r))<TOPE_CURVA
    S=np.zeros_like(H);W=np.zeros_like(H);i=(P[ok,1]+512.5).astype(int),(P[ok,0]+512.5).astype(int);np.add.at(S,i,r[ok]);np.add.at(W,i,1)
    f=lambda s:(nd.gaussian_filter(S,s),nd.gaussian_filter(W,s));s1,w1=f(3.5);s2,w2=f(14);g=s2/(w2+1e-6)*np.clip(w2/.004,0,1);k=w1/(w1+.012);C=(s1/(w1+1e-9))*k+g*(1-k)
    H2=H+C;d=nd.map_coordinates(H2,[P[:,1]+512,P[:,0]+512],order=1)-P[:,2];print('  curvas: |error| p50 %.2f p90 %.2f -> p50 %.2f p90 %.2f; usadas %.0f%%'%(*np.percentile(abs(r),[50,90]),*np.percentile(abs(d),[50,90]),ok.mean()*100));return H2
def nivela(H,vias,calle,cam,casa):
    """Cada calzada toma el perfil suavizado de su eje, nivelada de lado a lado, y se une con la ladera."""
    v=pinta([calle],512.5,1.0)>0;v=nd.binary_dilation(v);m=lambda s,M:nd.gaussian_filter(np.where(M,H,0),s)/np.maximum(nd.gaussian_filter(M.astype(float),s),1e-6)
    base=m(2.5,v);xs=[];zs=[];hs=[]
    for e in vias:
        l=LineString(e['p']);n=int(l.length)+2;P=puntos(l,n);h=nd.map_coordinates(base,[P[:,1]+512,P[:,0]+512],order=1,mode='nearest');h2=nd.gaussian_filter1d(h,min(7,n/4),mode='nearest')
        k=(abs(P)<511).all(1);k2=h>COTA0*0-1e3;xs+=list(P[k&k2,0]);zs+=list(P[k&k2,1]);hs+=list(h2[k&k2])
    I=np.zeros_like(H,bool);V=np.zeros_like(H);c=(np.round(np.array(zs)+512).astype(int),np.round(np.array(xs)+512).astype(int));I[c]=True;V[c]=hs
    Dx,ix=nd.distance_transform_edt(~I,return_indices=True);R=np.where(Dx<9,V[tuple(ix)],base);R=nd.gaussian_filter(np.where(v,R,0),1.3)/np.maximum(nd.gaussian_filter(v.astype(float),1.3),1e-6)
    d=nd.distance_transform_edt(~v,return_indices=True);t=np.clip(1-d[0]/3.5,0,1);t=t*t*(3-2*t);Rb=R[tuple(d[1])];H=np.where(v,R,H*(1-t)+(Rb-.0)*t)
    # caminos: suaves a lo largo y sin inclinación de lado
    I=np.zeros_like(H,bool);V=np.zeros_like(H)
    for l in cam:
        n=int(l.length)+2;P=puntos(l,n);k=(abs(P)<511).all(1)
        if not k.any(): continue
        h=nd.gaussian_filter1d(nd.map_coordinates(H,[P[:,1]+512,P[:,0]+512],order=1,mode='nearest'),2,mode='nearest');c=(np.round(P[k,1]+512).astype(int),np.round(P[k,0]+512).astype(int));I[c]=True;V[c]=h[k]
    if I.any():
        D,ix=nd.distance_transform_edt(~I,return_indices=True);t=np.clip(1.6-D,0,1)*~v;H=H*(1-t)+V[tuple(ix)]*t
    return H,v
def muros(H,calle,casaU):
    out=[];N=H.copy();baj=np.full(H.shape,np.nan);h_=lambda x,z:float(nd.map_coordinates(H,[[z+512],[x+512]],order=1,mode='nearest')[0]);alto=0;altos=[];bajos=[];DEN=nd.binary_erosion(pinta(casaU,520,.5)>0,iterations=1)
    for l,t in lineas('muros','mutipo'):
        if l.length<1.5 or max(abs(l.centroid.x),abs(l.centroid.y))>505: continue
        n=max(2,int(l.length/1.2)+1);P=puntos(l,n);tg=np.gradient(P,axis=0);tg/=np.linalg.norm(tg,axis=1)[:,None]+1e-9;M=np.stack([-tg[:,1],tg[:,0]],1);tr=[]
        HA=nd.map_coordinates(H,[P[:,1]+M[:,1]*1.9+512,P[:,0]+M[:,0]*1.9+512],order=1,mode='nearest');HB=nd.map_coordinates(H,[P[:,1]-M[:,1]*1.9+512,P[:,0]-M[:,0]*1.9+512],order=1,mode='nearest');den=DEN[np.clip(((P[:,1]+520)*2).astype(int),0,2079),np.clip(((P[:,0]+520)*2).astype(int),0,2079)]
        for p,m,a,b,ad in zip(P,M,HA,HB,den):
            if abs(p).max()>508: continue
            if ad: 
                if len(tr)>1: out.append(tr)
                tr=[];continue
            a,b=float(a),float(b);s=1 if a>b else -1;lo,hi=min(a,b),max(a,b);tr.append([p[0],p[1],lo,hi,m[0]*s,m[1]*s])
            if hi-lo>.7:
                alto+=1
                for k in (-1.6,-1.1,-.6,-.1,.4,1.15,1.65,2.1):  # el escalón queda detrás de la cara del muro
                    x,z=p+m*s*k;i,j=int(round(z+512)),int(round(x+512))
                    if 0<=i<1025 and 0<=j<1025: (altos if k>.5 else bajos).append((i,j,hi if k>.5 else lo))
        if len(tr)>1: out.append(tr)
    for i,j,v in altos: N[i,j]=v
    for i,j,v in bajos: N[i,j]=v if N[i,j]>v+.3 or not np.isfinite(baj[i,j]) else min(N[i,j],v);baj[i,j]=v
    print('  muros',len(out),'tramos; de contención %.0f%%'%(100*alto/max(1,sum(len(k) for k in out))));return N,out
# B balcón, AL alero, T terraza, FL volado: no son paredes que lleguen al suelo
NO_CASA={'B','AL','T','FL','Q','ZC'};TOPE_CURVA=6.0
