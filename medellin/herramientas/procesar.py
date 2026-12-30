"""Convierte los datos crudos en los archivos que lee el juego (web/datos).
Primero `prep` (geometría precisa, queda en caché); luego img, mapas y casas, que pueden correr a la vez."""
import json,sys,os,math,random,struct,collections
import numpy as np, tifffile
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely.prepared import prep
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
import precisa as pr,pickle
Image.MAX_IMAGE_PIXELS=None
PARTE=sys.argv[1] if len(sys.argv)>1 else 'todo'  # prep | img | mapas | casas | todo
IMG,MAP,CAS=(PARTE in(k,'todo') for k in('img','mapas','casas'))
SAL=SALIDA; rnd=random.Random(13); C=lambda n:os.path.join(CRUDO,n)
# ---------- terreno
H1=tifffile.imread(C('mdt1.tif')).astype('f8'); H1=nd.gaussian_filter(H1,.5)
H2=tifffile.imread(C('mdt2.tif')).astype('f8')
H3=tifffile.imread(C('mdt3.tif')).astype('f8')
malo=H3<100
if malo.any():
    i=nd.distance_transform_edt(malo,return_distances=False,return_indices=True); H3=nd.gaussian_filter(H3[tuple(i)],1.2)*malo+H3*~malo
def bil(H,paso,medio,x,z):
    x=np.asarray(x,'f8');z=np.asarray(z,'f8')
    r=nd.map_coordinates(H,[np.atleast_1d(z+medio)/paso,np.atleast_1d(x+medio)/paso],order=1,mode='nearest')
    return r if np.ndim(x) else r[0]
def alt(x,z):
    if np.ndim(x)==0: return float(alt(np.array([x]),np.array([z]))[0])
    x=np.asarray(x,'f8');z=np.asarray(z,'f8'); d=np.maximum(abs(x),abs(z))
    return np.where(d<511,bil(H1,1,512,x,z),bil(H2,8,2048,x,z))-COTA0
# ---------- ortofotos
def junta(p,n,t):
    im=Image.new('RGB',(n*t,n*t))
    for a in range(n):
        for b in range(n): im.paste(Image.open(C(f'{p}_{a}_{b}.jpg')),(a*t,b*t))
    return im
O2=junta('o2',2,2048)
if IMG and PARTE!='prep':
    junta('o1',4,1024).save(SAL+'/orto1.webp',quality=82,method=2);O2.save(SAL+'/orto2.webp',quality=78,method=2);junta('o3',2,1024).save(SAL+'/orto3.webp',quality=80,method=2)
    if PARTE=='img': sys.exit()
A2=np.asarray(O2).astype('f4')/255
# ---------- vías, casas, relieve y muros
osm=json.load(open(C('osm.json')))['elements'];CACHE=C('prep.pkl')
if PARTE in('prep','todo') or not os.path.exists(CACHE):
    vias=[];escal=None
    ANCHO=dict(tertiary=7.5,unclassified=6,residential=5.4,service=4,secondary=9,primary=11,living_street=4.5,pedestrian=4.6)
    for e in osm:
        t=e.get('tags',{});h=t.get('highway')
        if not h or 'geometry' not in e: continue
        g=[xz(p['lon'],p['lat']) for p in e['geometry']]
        if t.get('conveying'): escal=g; continue
        if h not in ANCHO or len(g)<2 or min(max(abs(x),abs(z)) for x,z in g)>1150: continue
        vias.append(dict(k=h,n=t.get('name',''),w=ANCHO[h],p=g,s=t.get('surface','')))
    zonaEsc=LineString(escal).buffer(2.15) if escal else Polygon()
    cat=[p for p,_ in pr.casas_catastro()]
    pr.reloj('catastro');vias,peat,calle,CT=pr.calles(vias,cat,LineString(escal) if escal else None)
    # estaciones del metrocable: posición y planta del edificio real
    est=[];of=[(e['attributes']['nombre'],xz(e['geometry']['x'],e['geometry']['y'])) for e in pr.J('estaciones')]
    for e in osm:
        if e['type']=='node' and e.get('tags',{}).get('aerialway') in('yes','station') and e['tags'].get('name'): est.append([e['tags']['name'],*xz(e['lon'],e['lat'])])
    # la línea oficial pasa por el centro de estaciones y torres en la ortofoto; la de OSM va unos 7 m al este
    LJ=next((l for l,n in pr.lineas('lineaj','nombre') if 'Aurora' in n),None)
    if LJ:
        for q in est:
            c=min((c for _,c in of),key=lambda c:math.dist(c,q[1:3]),default=(9e9,9e9));u=Point(c if math.dist(c,q[1:3])<18 else q[1:3]);v=LJ.interpolate(LJ.project(u));q[1:3]=[v.x,v.y]
    est.sort(key=lambda e:-e[2]);tc=STRtree(cat);plantas=[]
    for i,q in enumerate(est):
        A_,B_=est[max(0,i-1)],est[min(len(est)-1,i+1)];an=math.atan2(B_[1]-A_[1],B_[2]-A_[2]);sn,cs=math.sin(an),math.cos(an);R_=[-8.5,8.5,-15,15];pt=Point(q[1],q[2])
        if max(abs(q[1]),abs(q[2]))<1080:
            u=[g for g in pr.piezas(unary_union([cat[k].buffer(.4) for k in tc.query(pt.buffer(24))]).intersection(pt.buffer(24))) if g.distance(pt)<7]
            if u:
                g=max(u,key=lambda g:g.area);co=np.array(g.exterior.coords)-[q[1],q[2]];w=co[:,0]*cs-co[:,1]*sn;l=co[:,0]*sn+co[:,1]*cs
                R_=[min(-7,max(-19,w.min())),max(7,min(19,w.max())),min(-13,max(-19,l.min())),max(13,min(19,l.max()))]
        q+= [round(float(v),2) for v in R_];en=lambda w,l:(q[1]+cs*w+sn*l,q[2]-sn*w+cs*l);plantas.append(Polygon([en(R_[0],R_[2]),en(R_[1],R_[2]),en(R_[1],R_[3]),en(R_[0],R_[3])]).buffer(.6))
        print('  estación',q,'oficial más cercana',min(((round(math.dist(c,(q[1],q[2])),1),n) for n,c in of),default=None))
    plantaEst=unary_union(plantas or [Polygon()])
    CS=pr.casas(calle,unary_union([zonaEsc,plantaEst]),[Point(q[1],q[2]) for q in est])
    pr.reloj('casas');cam=[l for l,_ in pr.lineas('caminos')]+[LineString(v['p']) for v in peat]
    H1=pr.ajusta_curvas(H1);H1,_v=pr.nivela(H1,vias,calle,cam,None);H1,muros=pr.muros(H1,calle,[p for p,_,_ in CS])
    pr.reloj('relieve y muros');pcalle=prep(calle);calle=calle.difference(unary_union([p for p,_,_ in CS if pcalle.intersects(p)] or [Polygon()]));pr.reloj('calzada final')
    calle,_n=pr.cose(calle,vias,[p for p,_,_ in CS]);print('  tramos cosidos',_n)
    BO=pr.bordillos(calle.intersection(pr.box(-520,-520,520,520)),CT,[p for p,_,_ in CS]);pr.reloj('bordillos')
    pickle.dump((H1,vias,calle,escal,est,plantaEst,CS,cam,muros,CT,BO),open(CACHE,'wb'))
    if PARTE=='prep': sys.exit()
H1,vias,calle,escal,est,plantaEst,CS,cam,muros,CT,BO=pickle.load(open(CACHE,'rb'))
# ajustes hechos a mano, calle por calle (datos/ajustes_<zona>.json)
_aj=os.path.join(RAIZ,f'datos/ajustes_{ZONA}.json');AJ=json.load(open(_aj)) if os.path.exists(_aj) else dict(calles=[],matas=[])
for q in AJ['calles']: q['g']=LineString(q['eje'])
def ajuste(p): return next((q for q in AJ['calles'] if q['g'].distance(p)<q.get('ancho_zona',9)),None)
# lo que vieron los revisores en la foto aérea, cuadra por cuadra (datos/revision_<zona>.json, lo arma recoge.py)
_rv=os.path.join(RAIZ,f'datos/revision_{ZONA}.json');RV=json.load(open(_rv)) if os.path.exists(_rv) else {}
RV=dict(dict(casas={},mata={},extiende=[],falta_casa=[],camino=[],falta_camino=[],falta_mata=[],piso=[],calle=[],calzada=[],vehiculo=[]),**RV);RV['casas']={int(k):v for k,v in RV['casas'].items()};RV['mata']={int(k):v for k,v in RV['mata'].items()}
zonaEsc=LineString(escal).buffer(2.15) if escal else Polygon();carro=vias
for q in AJ['calles']:                          # ancho de calzada pedido a mano: se abre a cada lado del eje, sin tocar las casas
    if q.get('ancho'):
        _cz=q['g'].buffer(q['ancho']/2,cap_style=2).difference(unary_union([c[0].buffer(.75) for c in CS if q['g'].distance(c[0])<6] or [Polygon()]));RV['calzada']+=[['agregar',list(g.exterior.coords)] for g in pr.piezas(_cz)]
        for v in vias:
            if len(v['p'])>1 and q['g'].distance(LineString(v['p']).interpolate(.5,True))<3: v['w']=max(v['w'],q['ancho'])
if RV['calzada']:
    _ag=unary_union([Polygon(p).buffer(.25) for a,p in RV['calzada'] if a=='agregar'] or [Polygon()]);_qu=unary_union([Polygon(p) for a,p in RV['calzada'] if a=='quitar'] or [Polygon()])
    _q=calle.union(_ag).difference(_qu);_z=unary_union([_ag,_qu]).buffer(3);_l=_q.intersection(_z).buffer(.8,quad_segs=3).buffer(-1.6,quad_segs=3).buffer(.8,quad_segs=3).intersection(_z)
    calle=_q.difference(_z).union(_l).difference(unary_union([c[0] for c in CS if _z.intersects(c[0])] or [Polygon()])).buffer(.03).buffer(-.03)
CS=[tuple(c) for c in CS]
for q in AJ.get('nuevas',[]):                    # casas que el catastro no trae, con su contorno
    p=Polygon(q['p']);CS.append((p,q['h'],max(1,round(q['h']/2.7))));RV['falta_casa']=[e for e in RV['falta_casa'] if p.distance(Point(e[0],e[1]))>.8]
RV['falta_casa']=[e for e in RV['falta_casa'] if all(math.dist(e[:2],z)>3 for z in AJ.get('quitar',[]))]
_cc=STRtree([p for p,_,_ in CS]);_man=set()
for q in AJ.get('casas',[]):
    if not any(k in q for k in('suma','resta','h','techo')): continue
    i=next((int(i) for i in _cc.query(Point(q['c']),predicate='intersects')),None)
    if i is None: print('ficha sin casa',q['c']);continue
    p,h_,f_=CS[i]
    if q.get('suma'): p=p.union(Polygon(q['suma']).buffer(.02)).buffer(.08,join_style=2).buffer(-.08,join_style=2)
    if q.get('resta'): p=p.difference(Polygon(q['resta']))
    p=max(pr.piezas(p),key=lambda g:g.area);h_=q.get('h',h_);CS[i]=(Polygon(p.exterior).simplify(.08),h_,max(1,round(h_/2.62)));_man.add(i)
    if q.get('techo'): RV['casas'][i]=dict(techo=q['techo'])
    elif q.get('suma') or q.get('h'): RV['casas'].get(i,{}).pop('techo',None) if RV['casas'].get(i,{}).get('techo') in('no_hay','obra') else None
if _man: RV['extiende']=[q for q in RV['extiende'] if q[0] not in _man];_uz=unary_union([CS[i][0] for i in _man]);RV['falta_casa']=[q for q in RV['falta_casa'] if _uz.distance(Point(q[0],q[1]))>1.5]
for c,lado,m,ig,te in AJ.get('frentes',[]):
    i=next((int(i) for i in _cc.query(Point(c),predicate='intersects')),None)
    if i is not None: RV['extiende']=[q for q in RV['extiende'] if not(q[0]==i and q[1]==lado)]+[[i,lado,m,ig,te]]
_pu=unary_union([LineString([q['a'],q['b']]).buffer(3).union(Point(q['plaza']['x'],q['plaza']['z']).buffer(q['plaza']['r']+.6)) for q in AJ.get('puentes',[])]+[LineString(l).buffer(1.2) for l,_,_ in AJ.get('caminos',[])] or [Polygon()])
for i in _cc.query(_pu,predicate='intersects'):         # lo que el catastro trae encima del puente o su plazoleta
    p,h_,f_=CS[i];r_=max(pr.piezas(p.difference(_pu)),key=lambda g:g.area,default=None)
    CS[i]=(Polygon(r_.exterior),h_,f_) if r_ is not None and r_.area>.6*p.area else (p,0,f_)
# la estación y el puente ya se dibujan aparte: ahí no van casas ni caminos nuevos, y lo que quede debajo del puente no estorba
RV['falta_casa']=[q for q in RV['falta_casa'] if box(q[0]-q[2]/2,q[1]-q[3]/2,q[0]+q[2]/2,q[1]+q[3]/2).intersection(unary_union([plantaEst.buffer(4),_pu])).area<.12*q[2]*q[3]]
RV['falta_camino']=[q for q in RV['falta_camino'] if LineString(q[0]).intersection(_pu).length<.4*LineString(q[0]).length]+AJ.get('caminos',[])
if RV['casas'] or RV['extiende'] or RV['falta_casa'] or RV['calzada']:
    import aplica;CS0=CS;CS,TECHO_,COB=aplica.aplica(CS,RV,calle,cam)
    for i,t in TECHO_.items(): RV['casas'][i]=dict(techo=t)
    if CAS and PARTE!='mapas': BO=pr.bordillos(calle.intersection(pr.box(-520,-520,520,520)),CT,[c[0] for c in CS if c[1]>0])
else: CS0=CS;COB=[]
_ej=[LineString([q[:2] for q in v['p']]).buffer(min(1.95,v['w']/2),cap_style=2) for v in vias if len(v['p'])>1 and max(abs(v['p'][0][0]),abs(v['p'][0][1]))<620];_te=STRtree(_ej);_nc=0;CS=[list(c) for c in CS]
for c in CS:
    if c[1]<=0 or max(abs(c[0].centroid.x),abs(c[0].centroid.y))>530: continue
    q=[_ej[i] for i in _te.query(c[0],predicate='intersects')]
    if not q or c[0].intersection(unary_union(q)).area<.12: continue
    g=max(pr.piezas(c[0].difference(unary_union(q)).buffer(-.15,join_style=2).buffer(.15,join_style=2)),key=lambda g:g.area,default=None);_nc+=1
    if g is None or g.area<9: c[1]=0
    else: c[0]=Polygon(g.exterior).simplify(.08)
print('casas recortadas por la vía',_nc)
if CAS and PARTE!='mapas': pickle.dump(calle,open(C('calle_final.pkl'),'wb'))
casas=[]
for j_,(p,h_,f_) in enumerate(CS):
    if h_<=0: continue
    if RV['casas'].get(j_,{}).get('techo')=='obra': h_=min(h_,2.3)
    a=np.array(p.exterior.coords)[:-1]
    if p.exterior.is_ccw: a=a[::-1]          # visto desde arriba (x este, z sur): sentido horario
    s=alt(a[:,0],a[:,1]);tope=max(float(np.mean(s))*.6+float(s.min())*.4+h_,float(s.max())+2.4);c=p.representative_point()
    ref=float(np.mean(s))*.6+float(s.min())*.4;np_=max(1,round((tope-ref)/2.62));casas.append(dict(id=j_,a=a,p=p,base=float(s.min())-.6,top=tope,agl=h_,f=np_,np=(tope-ref)/np_,c=(c.x,c.y)))
# fichas con altura vista desde la calle: 'niveles' pisos que suman 'alto' metros sobre el andén
_kc=STRtree([k['p'] for k in casas])
for q in AJ.get('casas',[]):
    if not q.get('niveles'): continue
    for i in _kc.query(Point(q['c']),predicate='intersects'):
        k=casas[int(i)];F_=q['fachadas'][0]['p'];g_f=float(alt(*F_))
        if 'nivel' in q:                          # el primer piso arranca al nivel de la calle (más 'nivel' metros), no del terreno de atrás
            e_=min((c_['g'] for c_ in AJ['calles']),key=lambda g:g.distance(Point(F_)));v_=e_.interpolate(e_.project(Point(F_)));g_f=float(alt(v_.x,v_.y))+q['nivel'];k['piso0']=g_f;k['via']=(v_.x,v_.y)
        k['top']=g_f+q['alto'];k['f']=q['niveles'];k['np']=q['alto']/q['niveles'];break
print('casas',len(casas),'vias',len(vias))
_vl=[LineString([q[:2] for q in v['p']]) for v in vias if len(v['p'])>1];_tv=STRtree(_vl);_orl=calle.intersection(box(-560,-560,560,560)).buffer(2.4,quad_segs=2);_cam=STRtree([l for l in cam if max(abs(l.centroid.x),abs(l.centroid.y))<560 and l.intersection(_orl).length<.6*l.length]);_nn=0;_pq=collections.Counter();MAT_=[];LOSAS=[]
for k in casas:
    if 'piso0' in k or max(abs(k['c'][0]),abs(k['c'][1]))>500 or (escal and LineString(escal).distance(k['p'])<9) or (not plantaEst.is_empty and plantaEst.distance(k['p'])<4): continue
    if any(k['p'].distance(Point(q['c']))<.05 for q in AJ.get('casas',[])): continue
    a=k['a'];m=None
    for e in range(len(a)):
        A,B=a[e],a[(e+1)%len(a)];l=math.dist(A,B)
        if l<2.2: continue
        c=(A+B)/2;n=np.array([B[1]-A[1],A[0]-B[0]])/l
        if k['p'].contains(Point(c+n*.3)): n=-n
        for i in _tv.query(Point(c).buffer(10)):
            v=_vl[int(i)].interpolate(_vl[int(i)].project(Point(c)));w=np.array([v.x,v.y])-c;d=np.linalg.norm(w)
            if .8<d<9.5 and n@w/d>.75 and (m is None or l-.6*d>m[0]): m=(l-.6*d,e,c,n,v,l)
    if m is None: continue
    _,e,c,n,v,l=m;D=calle.distance(Point(c));yv=float(alt(v.x,v.y));yc=float(alt(*(c+n*.4)));k['da']=(e,D)
    if yv-yc<=.4: _pq['a nivel']+=1;continue
    if yv-yc>=3.2 or D>7.5: _pq['muy abajo o lejos']+=1;continue
    vis=k['top']-yv-.1;np_=max(1,round(vis/2.75))
    if not 2.1<vis/np_<3.7: _pq['asoma menos de un piso']+=1;continue
    fo=max(.9,D-1.0);A,B=a[e],a[(e+1)%len(a)];Q=Polygon([A,B,B+n*fo,A+n*fo]).buffer(-.05)
    if Q.is_empty or any(casas[int(i)] is not k and casas[int(i)]['p'].intersection(Q).area>.25 for i in _kc.query(Q,predicate='intersects')) or (_cam is not None and len(_cam.query(Q,predicate='intersects'))) or calle.intersection(Q).area>.3: _pq['no cabe la losa']+=1;continue
    k['auto0']=(e,yv+.1);k['f']=np_;k['np']=vis/np_;_nn+=1;ya,yb=[float(alt(*(z+n*fo)))+.16 for z in(A,B)]
    LOSAS.append([round(float(t),2) for t in (*A,*B,*n,fo,yv+.1,ya,yb)])
print('casas al nivel de su calle',_nn,dict(_pq))
# ---------- mapa de alturas de techos: 0.25 m en ±512
N=4096;P=.25
R=Image.new('F',(N,N),-1e3);dr=ImageDraw.Draw(R);ID=Image.new('I',(N,N),-1);di=ImageDraw.Draw(ID)
for i,k in enumerate(casas):
    if max(abs(k['c'][0]),abs(k['c'][1]))<540:
        q=[((x+512)/P,(z+512)/P) for x,z in k['a']]; dr.polygon(q,fill=k['top']);di.polygon(q,fill=i)
R=np.asarray(R);ID=np.asarray(ID)
def techo(x,z):
    i=np.clip(((np.asarray(z)+512)/P).astype(int),0,N-1);j=np.clip(((np.asarray(x)+512)/P).astype(int),0,N-1); return R[i,j]
# ---------- máscara del suelo ±512 a 0.25 m: distancia a la vía, vegetación, distancia a casa
v_=nd.binary_closing(np.pad(pr.pinta([calle],512,P)>0,4),iterations=2)[4:-4,4:-4]; sd=(nd.distance_transform_edt(v_)-nd.distance_transform_edt(~v_))*P
im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im)
for l in cam: d.line([((x+512)/P,(z+512)/P) for x,z in l.coords],fill=1,width=3)
ca=np.asarray(im)>0;fino=nd.distance_transform_edt(~ca)*P<.85
ancho_=nd.distance_transform_edt(~ca)*P<1.45;ancho_=nd.distance_transform_edt(ancho_)*P>1.35   # líneas dobles: se rellena entre los dos bordes
if escal: # alrededor de las escaleras eléctricas el piso es una plazoleta de concreto
    pz_=pr.pinta([unary_union([LineString(escal).buffer(2.3),Point(escal[0]).buffer(8.5),Point(escal[-1]).buffer(5)])],512,P)>0;fino=fino|pz_
ca=(fino|ancho_)&~v_&(R<-500);sc=(nd.distance_transform_edt(ca)-nd.distance_transform_edt(~ca))*P
z2=np.asarray(O2.crop((int((1536-512)/.75),)*2+(int((1536+512)/.75),)*2).resize((N,N),Image.BICUBIC)).astype('f4')/255
r,g,b=z2[...,0],z2[...,1],z2[...,2]
def verdor(r,g,b): return np.clip((2*g-r-b)/(r+g+b+.02)*9,0,1)
veg=nd.gaussian_filter(verdor(r,g,b),3); libre=R<-500
veg=np.clip(veg*1.5-.2,0,1)
dc=np.minimum(nd.distance_transform_edt(libre)*P,8)
gz_,gx_=np.gradient(nd.gaussian_filter(H1,1.2));pe_=np.asarray(Image.fromarray(np.hypot(gx_,gz_)[:1024,:1024].astype('f4')).resize((N,N),Image.BILINEAR));tal=np.clip((pe_-.42)/.22,0,1)*np.clip((dc-.7)/.8,0,1)*np.clip((-sd-1.2)/.8,0,1)
for q in AJ['calles']:                          # franja de pasto entre el andén y las casas
    if q.get('franja')=='pasto':
        fr_=(pr.pinta([q['g'].buffer(5.2).difference(q['g'].buffer(q.get('desde',3.2)))],512,P)>0)&(R<-500);nz_=nd.gaussian_filter(np.random.default_rng(5).random((N//8,N//8)),1.6);nz_=np.kron((nz_-nz_.min())/np.ptp(nz_),np.ones((8,8)));veg=np.maximum(veg,.85*fr_*(nz_>.45))
veg=np.maximum(np.where(dc<.5,veg*.4,veg),.88*tal)*(1-ca)
for ti_,p_ in RV['piso']:
    m_=pr.pinta([Polygon(p_)],512,P)>0
    if ti_=='pasto': veg=np.where(m_&(R<-500)&~ca,np.maximum(veg,.8),veg)
    elif ti_ in('concreto','adoquin','cancha','tierra'): veg=np.where(m_,veg*(.25 if ti_=='tierra' else 0),veg)
    if ti_ in('concreto','adoquin','cancha'): ca=ca|(m_&~v_&(R<-500))
if RV['piso']: sc=(nd.distance_transform_edt(ca)-nd.distance_transform_edt(~ca))*P
sdS=nd.gaussian_filter(np.clip(sd,-4,4),2.2);sc=nd.gaussian_filter(np.clip(sc,-2,2),1.3)  # bordes limpios, sin dientes
M=np.stack([np.clip(128+sdS*32,0,255),nd.gaussian_filter(veg,1)*255,np.clip(128+sc*64,0,255)],-1).astype('u1')
if MAP: Image.fromarray(M).resize((2048,2048),Image.BOX).save(SAL+'/suelo.png')
if MAP:
    # ---------- cielo visible y altura media de techos: 1024² sobre ±512 (oclusión ambiental horneada)
    S=np.maximum(R,bil(H1,1,512,*np.meshgrid((np.arange(N)+.5)*P-512,(np.arange(N)+.5)*P-512))-COTA0)
    suelo1=bil(H1,1,512,*np.meshgrid(np.arange(1024)+.5-512,np.arange(1024)+.5-512))-COTA0
    S1=S.reshape(1024,4,1024,4).max((1,3)); piso=np.where(R<-500,1,0).reshape(1024,4,1024,4).max((1,3))
    cielo=np.zeros((1024,1024))
    for k in range(12):
        an=k*math.pi/6;mx=np.zeros((1024,1024))
        for dd in (1.5,3,5,8,13,21,34):
            q=nd.shift(S1,(-math.sin(an)*dd,-math.cos(an)*dd),order=1,mode='nearest'); mx=np.maximum(mx,(q-suelo1-.3)/dd)
        cielo+=1/(1+mx**2)
    cielo/=12; mt=nd.gaussian_filter(np.maximum(S1-suelo1,0),4)
    sup_=Image.new('L',(1024,1024),0);ds=ImageDraw.Draw(sup_);q_=lambda c:[(x+512,z+512) for x,z in c]
    for g,t in CT:
        if t in(2,3) and not any(LineString(v['p']).intersects(g) for v in vias if v.get('s')):
            for p in pr.piezas(g.buffer(1)): ds.polygon(q_(p.exterior.coords),fill=1 if t==2 else 3)
    for v in vias:
        c=1 if v.get('s','').startswith('concrete') else 2 if v.get('s') in('paving_stones','sett','cobblestone') else 3 if v.get('s') in('unpaved','gravel','ground','dirt','earth') else 0
        if not v.get('s') and v['k']=='service': c=1
        q=next((q for q in AJ['calles'] if q['g'].distance(LineString(v['p']).interpolate(.5,True))<4.5),None)
        if q: c=dict(asfalto=0,concreto=1,adoquin=2,tierra=3)[q['superficie']]
        if c or v.get('s') or q: ds.line(q_(v['p']),fill=c,width=int(v['w']+3))
    for x,z,su in RV['calle']:                          # superficie que vieron los revisores, en el tramo de vía más cercano
        v=min((v for v in vias if len(v['p'])>1),key=lambda v:LineString(v['p']).distance(Point(x,z)));L_=LineString(v['p']).intersection(Point(x,z).buffer(46))
        for l_ in (L_.geoms if hasattr(L_,'geoms') else [L_]):
            if l_.geom_type=='LineString' and len(l_.coords)>1: ds.line(q_(l_.coords),fill=dict(asfalto=0,concreto=1,adoquin=2,tierra=3)[su],width=int(v['w']+3),joint='curve')
    for q in AJ['calles']: ds.line(q_(q['eje']),fill=dict(asfalto=0,concreto=1,adoquin=2,tierra=3)[q['superficie']],width=q.get('pinta',11),joint='curve')
    Image.fromarray(np.stack([cielo*255,np.clip(mt*12,0,255),np.asarray(sup_).astype(float)*60],-1).astype('u1')).save(SAL+'/cielo.png')
    # superficie total (para sombras lejanas): ±1024 a 1 m
    xx,zz=np.meshgrid(np.arange(2048)+.5-1024,np.arange(2048)+.5-1024)
    SF=alt(xx,zz); T=Image.new('F',(2048,2048),-1e3);dt=ImageDraw.Draw(T)
    for k in casas: dt.polygon([(x+1024,z+1024) for x,z in k['a']],fill=k['top'])
    SF=np.maximum(SF,np.asarray(T))
    def u16(a,esc,off,f): np.clip((a-off)*esc,0,65535).round().astype('<u2').tofile(SAL+'/'+f)
    u16(H1-COTA0,200,0,'h1.bin');u16(H2-COTA0,60,-40,'h2.bin');u16(H3-COTA0,30,-500,'h3.bin');u16(SF,100,0,'sup.bin')
    if PARTE=='mapas': sys.exit()
# ---------- techo, colores y vanos
def color(k):
    c=np.array(k['c']);pts=[c+(q-c)*t for q in k['a'] for t in (.25,.5,.75)]
    a=np.array([A2[min(4095,int((z+1536)/.75)),min(4095,int((x+1536)/.75))] for x,z in pts]); return a.mean(0),a.std()
PUERTA,VENTANA,REJA,BALCON,CORTINA,BANO,BARANDA,BAJANTE,HUECO=0,1,2,3,4,5,7,8,9
# proporciones tomadas de fotos abiertas del barrio (datos/fotos): ver README
vanos=[];objs=[];TANQUE,VARILLA,ROPA,ANTENA,MATERA=0,1,2,3,4
esL=LineString(escal) if escal else LineString([(9e4,9e4),(9e4,9.1e4)]);viaL=unary_union([LineString(v['p']) for v in carro]); murales=[];gradas=[list(q) for q in AJ.get('gradas',[])]
sal=[];NP=2.55
Bal=[pr.Polygon([xz(*q[:2]) for q in e['geometry']['rings'][0]]).buffer(0) for e in pr.J('casas') if e['attributes']['tipo_construccion']=='B' and e.get('geometry')];TB=STRtree(Bal);Vol=[pr.Polygon([xz(*q[:2]) for q in e['geometry']['rings'][0]]).buffer(0) for e in pr.J('casas') if e['attributes']['tipo_construccion']=='FL' and e.get('geometry')];TV=STRtree(Vol)
for i,k in enumerate(casas):
    a=k['a'];col,sd_=color(k);R_,G_,B_=col;br=col.mean();rojo=R_-(G_+B_)/2
    if rojo>.10 and R_>G_*1.18: tt=1              # teja o zinc rojo
    elif B_-R_>.12: tt=2                          # zinc azul
    elif br>.66: tt=2 if rnd.random()<.88 else 3
    else: tt=2 if rnd.random()<.80 else 3         # 3 = plancha de concreto
    if k['agl']>17: tt=3
    ofi=not plantaEst.is_empty and plantaEst.distance(k['p'])<3.2 and k['p'].area<420
    if ofi: tt=3
    rv=RV['casas'].get(k['id'],{});te=rv.get('techo');ficha=next((q for q in AJ.get('casas',[]) if k['p'].distance(Point(q['c']))<.05),{});congrada=False;MAT_=globals().setdefault('MAT_',[]);LOSAS=globals().setdefault('LOSAS',[])
    if te: tt={'teja':1,'losa':3,'obra':3}.get(te,2)
    if ofi: tt=3
    k['tt']=tt; cerca=max(abs(k['c'][0]),abs(k['c'][1]))<505
    dE=esL.distance(Point(k['c'])); dV=viaL.distance(k['p'])
    n=len(a);lados=[]
    ori=rnd.random()
    tur=math.exp(-dE/55)                           # cerca del grafitour hay mucha más pintura
    # 0 bloque a la vista, 1 revoque pintado, 2 revoque gris, 3 bloque de cemento, 4 pintura sobre el bloque
    base_mat=rnd.choices([0,1,2,3,4],[.57-.24*tur,.15+.12*tur,.10,.015,.165+.12*tur])[0]
    if k['agl']>17: base_mat=rnd.choices([0,1],[.7,.3])[0]
    g_=rnd.choices([0,1,2],[.60-.34*tur,.32,.08+.32*tur])[0] if k['agl']<17 else 0;hue=[rnd.randrange(0,8),rnd.randrange(8,16),rnd.randrange(16,24)][g_]  # blancos, pasteles, fuertes
    pisos=min(30,k['f']);NP=k['np'];aj=ajuste(k['p']) if cerca else None;pvol=aj['voladizo'] if aj else .24
    if aj and base_mat==0 and pisos>=2 and rnd.random()<.6: base_mat=2
    if ofi: base_mat,hue=2,rnd.randrange(8)
    if te=='obra': base_mat=0
    if 'voladizo' in ficha: pvol=ficha['voladizo']
    corte=0 if ofi else pisos-1 if aj and base_mat==2 else rnd.choice([1,1,2]) if base_mat in(1,2,4) and pisos>=2 and rnd.random()<.48 else 0   # pisos de arriba en obra
    corte=min(corte,pisos-1);abre=not ofi and tt!=3 and 4.4<k['agl']<16 and k['p'].area>18 and rnd.random()<.27;baja=rnd.random()<.35
    for e in range(n):
        p=a[e];q=a[(e+1)%n];L=math.dist(p,q)
        frente=0
        if cerca and L>.8:
            u=(q-p)/L; nx,nz=-u[1]*-1,u[0]*-1      # normal saliente
            nx,nz=u[1],-u[0]
            m=(p+q)/2
            if k['p'].contains(Point(m[0]+nx*.3,m[1]+nz*.3)): nx,nz=-nx,-nz
            s=np.arange(.25,L,.5); X=p[0]+u[0]*s;Z=p[1]+u[1]*s
            o1=np.maximum(techo(X+nx*.7,Z+nz*.7),techo(X+nx*.35,Z+nz*.35));o2=techo(X+nx*1.5,Z+nz*1.5);g_=alt(X+nx*.5,Z+nz*.5)
            y0_=-1e3
            if k.get('auto0',(None,))[0]==e: y0_=k['auto0'][1];g_=np.maximum(g_,y0_)
            obs=np.maximum(o1,g_); obs2=np.maximum(obs,o2)
            ang=math.atan2(nx,nz)
            abierto=(obs2<g_+.5)
            frente=1 if abierto.mean()>.6 else 0
            abierta=False;puesta=False;vol=0
            if frente and pisos>=2 and not ofi and L>2.4:   # segundo piso volado sobre el andén
                sg=LineString([p,q]).buffer(.45);hay=any(Vol[b].intersection(sg).area>.15 for b in TV.query(sg));o3=np.maximum(techo(X+nx*1.1,Z+nz*1.1),techo(X+nx*1.9,Z+nz*1.9))
                if rnd.random()<(.95 if hay else pvol) and (o3<k['top']-NP*(pisos-1)).mean()>.95 and k['top']-NP*(pisos-1)-g_.max()>2.05: vol=.6
            seg=LineString([p,q]).buffer(.35);real=[LineString([p,q]).project(Bal[b].centroid) for b in TB.query(seg) if Bal[b].intersection(seg).area>.12]
            fa=next((F for F in ficha.get('fachadas',[]) if L>1.5 and LineString([p,q]).distance(Point(F['p']))<.55 and LineString([p,q]).project(Point(F['p']))>.4),None)
            if fa and frente:                       # fachada copiada a mano: cada cosa en su sitio, de izquierda a derecha mirándola de frente
                vol=.6 if fa.get('volado') and pisos>=2 else 0;g1=float(np.median(g_));dr=(u[0]*nz-u[1]*nx)>0
                for t_,c_,y_,an_,al_,s_ in fa.get('cosas',[]):
                    c_=c_ if dr else L-c_;sv=vol if y_>2.4 else 0;yb=g1 if t_ not in(PUERTA,CORTINA) else float(alt(p[0]+u[0]*c_+nx*.4,p[1]+u[1]*c_+nz*.4))
                    vanos.append((t_,p[0]+u[0]*c_+nx*sv,yb+y_,p[1]+u[1]*c_+nz*sv,ang,an_,al_,s_,nx,nz,i))
                # descripción corta: [qué, lugar de 0 a 1 de izquierda a derecha, piso (0 = primero), ancho, alto]
                if 'piso0' in k:                    # losa entre la casa y el andén
                    fo_=max(.8,math.dist(k['via'],m)*abs((k['via'][0]-m[0])*nx+(k['via'][1]-m[1])*nz)/max(.1,math.dist(k['via'],m))-3.0);A_,B_=p,q;y1a,y1b=[float(alt(w_[0]+nx*fo_,w_[1]+nz*fo_))+.16 for w_ in(p,q)]
                    LOSAS.append([round(float(v),2) for v in (p[0],p[1],q[0],q[1],nx,nz,fo_,k['piso0']+.02,y1a,y1b)])
                QUE=dict(puerta=(PUERTA,0,.9,2.05,.23),puerta_reja=(PUERTA,0,.95,2.1,.31),ventana=(VENTANA,.95,1.3,1.1,.0966685488820076),reja=(REJA,.9,1.3,1.2,.00007999879744602367),garaje=(CORTINA,0,2.5,2.3,.42),balcon=(BALCON,0,3.,1.,.37),puerta_alta=(PUERTA+6,.05,.9,2.02,.52))
                pos=lambda c_:(p[0]+u[0]*(c_ if dr else L-c_),p[1]+u[1]*(c_ if dr else L-c_))
                for w_ in fa.get('dibujo',[]):
                    t_,dy,an_,al_,s_=QUE[w_[0]];n_=w_[2];an_=min(w_[3] if len(w_)>3 else an_,L-.3);al_=w_[4] if len(w_)>4 else al_;c_=min(L-an_/2-.1,max(an_/2+.1,w_[1]*L));x_,z_=pos(c_);sv=vol if n_ and t_!=BALCON else vol
                    pb_=k['top']-NP*(pisos-n_);yb=max(float(alt(x_+nx*.4,z_+nz*.4)),k.get('piso0',-1e3))+.03 if n_==0 and t_ in(PUERTA,CORTINA) else pb_+dy
                    if n_==0 and t_ in(VENTANA,REJA): yb=max(yb,float(alt(x_+nx*.4,z_+nz*.4))+.85)
                    al_=min(al_,k['top']-NP*(pisos-1-n_)-.18-yb);sv=vol if n_ else 0
                    if al_>.4: vanos.append((t_,x_+nx*sv,yb,z_+nz*sv,ang,an_,al_,(s_+.137*len(vanos))%1 if w_[0] in('balcon','garaje','puerta','puerta_reja','puerta_alta') else s_,nx,nz,i))
                if fa.get('escalera'):              # por fuera, de un lado hasta la puerta de arriba: [lado donde arranca, lugar de la puerta]
                    la_,do_=fa['escalera'];y1_=k['top']-NP*(pisos-1)+.03;x_,z_=pos(do_*L);g0_=float(alt(x_+nx*.45,z_+nz*.45));run=round((y1_-g0_)/.178)*.262;d_=(1 if dr else -1)*(1 if la_=='der' else -1);ux_,uz_=u[0]*d_,u[1]*d_
                    gradas.append([round(float(v),3) for v in (x_+ux_*(run+.6),z_+uz_*(run+.6),-ux_,-uz_,nx,nz,run,1.15,y1_,.9)]);vanos.append((PUERTA+6,x_,y1_+.02,z_,ang,.88,2.02,.52,nx,nz,i))
                if fa.get('antejardin'):            # murete paralelo a la fachada con un paso en medio: d fondo, h alto, col, reja, paso
                    q_=fa['antejardin'];d_=q_['d'];g_p=q_.get('paso',.5)
                    for a_,b_ in((.02,g_p-.6/L),(g_p+.6/L,.98)):
                        if (b_-a_)*L>.5: A_,B_=pos(a_*L),pos(b_*L);MAT_.append(dict(p=[[round(A_[0]+nx*d_,2),round(A_[1]+nz*d_,2)],[round(B_[0]+nx*d_,2),round(B_[1]+nz*d_,2)]],h=q_['h'],col=q_['col'],reja=q_.get('reja',False)))
            gr=None;pb2=k['top']-NP*(pisos-1)-(0 if tt==3 else .1)
            if frente and not fa and not congrada and not ofi and not vol and te!='obra' and pisos>=2 and L>5.2 and max(abs(m[0]),abs(m[1]))<495 and rnd.random()<.42:
                for inv in ((0,1) if rnd.random()<.5 else (1,0)):   # escalera por fuera al segundo piso, donde el andén la deja caber
                    e0=L-.2 if inv else .2;d0=-1 if inv else 1;su=pb2-max(y0_,float(alt(p[0]+u[0]*(e0+d0*.2)+nx*.45,p[1]+u[1]*(e0+d0*.2)+nz*.45)))
                    if not 1.7<su<3.7: continue
                    run=round(su/.178)*.262;tot=run+1.15
                    if tot>L-.35: continue
                    ss=e0+d0*np.linspace(-1.15,tot,20);lib=True
                    for dn in(.5,.95,1.45):
                        X_=p[0]+u[0]*ss+nx*dn;Z_=p[1]+u[1]*ss+nz*dn
                        if (techo(X_,Z_)>-500).any() or (sd[np.clip(((Z_+512)/P).astype(int),0,N-1),np.clip(((X_+512)/P).astype(int),0,N-1)]>-.3).any(): lib=False;break
                        if (alt(X_,Z_)>pb2-.2+0*X_).any(): lib=False;break
                    if lib and abs(float(alt(p[0]+u[0]*(e0-d0*.9)+nx*.45,p[1]+u[1]*(e0-d0*.9)+nz*.45))-float(alt(p[0]+u[0]*(e0+d0*.2)+nx*.45,p[1]+u[1]*(e0+d0*.2)+nz*.45)))>.5: lib=False   # hay que poder llegar al primer escalón
                    if lib and any(math.dist(m,(o[0],o[1]))<7 for o in gradas): lib=False
                    if not lib: continue
                    gr=(min(e0,e0+d0*tot),max(e0,e0+d0*tot));congrada=True;pu=e0+d0*(run+.6)
                    gradas.append([round(float(v),3) for v in (p[0]+u[0]*e0,p[1]+u[1]*e0,u[0]*d0,u[1]*d0,nx,nz,run,1.15,pb2+.05,.88)])
                    vanos.append((PUERTA+6,p[0]+u[0]*pu,pb2+.06,p[1]+u[1]*pu,ang,.85,2.02,rnd.random(),nx,nz,i));break
            if k.get('da',(None,0))[0]==e and 'auto0' not in k and not gr and not fa and frente and 3.6<k['da'][1]<7 and L>3.5 and rnd.random()<.4:
                d_=min(k['da'][1]-1.4,3.2);A_,B_=np.array(p),np.array(q);N_=np.array([nx,nz]);Q_=Polygon([A_,B_,B_+N_*d_,A_+N_*d_]).buffer(-.1)
                if not len(_cam.query(Q_,predicate='intersects')) and not any(casas[int(w_)] is not k for w_ in _kc.query(Q_,predicate='intersects')):
                    col_=rnd.choice(['#a8765c','#9c9a94','#8f8a74','#b0a48e','#5f7d4a']);re_=rnd.random()<.5
                    for x0_,x1_ in((.03,.40),(.62,.97)): MAT_.append(dict(p=[[round(float(v_),2) for v_ in A_+(B_-A_)*t_+N_*d_] for t_ in(x0_,x1_)],h=round(rnd.uniform(.4,.8),2),col=col_,reja=re_))
            for f in range(0 if fa else pisos+4):
                pb=k['top']-NP*(f+1)-(0 if tt==3 else .1)
                if pb+1.9<g_.min(): break
                ok=(obs<pb+.7)
                if gr and f in(pisos-1,pisos-2): ok&=~((s>gr[0]-.1)&(s<gr[1]+.1))
                if f==0 and abre and not vol and L>2.3 and ok.mean()>.85 and (obs2<pb+.2).mean()>.7 and (frente or L>3.2):   # último piso abierto, con techo sobre postes
                    abierta=True
                    if baja: vanos.append((BARANDA,m[0],pb+.12,m[1],ang,L-.1,.95,rnd.random(),nx,nz,i))
                    if L>3.5 and rnd.random()<.75: objs.append((ROPA,m[0]-nx*.55,pb+.1,m[1]-nz*.55,ang,1,rnd.random()))
                    continue
                j=0
                while j<len(s):
                    if not ok[j]: j+=1;continue
                    j0=j
                    while j<len(s) and ok[j]: j+=1
                    s0,s1=s[j0]-.25,min(L,s[j-1]+.25);w=s1-s0
                    if w<1.1: continue
                    gm=float(np.mean(g_[j0:j])); bajo=abs(pb-gm)<1.35 and frente
                    def pon(t,c,y,an,al): 
                        sv=vol if f<pisos-1 and t not in(PUERTA,CORTINA) else 0;vanos.append((t,p[0]+u[0]*c+nx*sv,y,p[1]+u[1]*c+nz*sv,ang,an,al,rnd.random(),nx,nz,i))
                    c0=s0+.25;fin=s1-.25
                    if bajo and not puesta:
                        puesta=True
                        if dV<3 and w>3.4 and rnd.random()<.55:
                            an=min(2.6,w-1.4);pon(CORTINA,c0+an/2,max(y0_,float(alt(p[0]+u[0]*(c0+an/2)+nx*.4,p[1]+u[1]*(c0+an/2)+nz*.4)))+.02,an,2.25);c0+=an+.35
                        an=.92
                        if fin-c0>=an: pon(PUERTA,c0+an/2,max(y0_,float(alt(p[0]+u[0]*(c0+an/2)+nx*.4,p[1]+u[1]*(c0+an/2)+nz*.4)))+.05,an,2.05);c0+=an+.35
                    w=fin-c0
                    libre2=(obs2[j0:j]<pb-.3).mean()>.85
                    if not bajo and frente and libre2 and w>1.7 and (ficha.get('balcon') or (any(c0-.8<b<fin+.8 for b in real) and (not vol or rnd.random()<.4)) or (w>2.2 and rnd.random()<.10)):
                        an=min(w,rnd.uniform(2.2,3.6));cc=c0+w/2
                        pon(BALCON,cc,pb,an,1.0);pon(PUERTA+6,cc-an*.22,pb+.06,.85,2.05);pon(VENTANA,cc+an*.2,pb+.95,min(1.2,an*.4),1.1);continue
                    nn=int(w//rnd.choice([2.0,2.4,2.9,3.3]))
                    if not frente: nn=min(nn,2) if rnd.random()<.34 else 0
                    if nn==0 and w>.9 and rnd.random()<.32: pon(BANO,c0+w/2,max(pb+1.45,gm+1.2),rnd.choice([.45,.5,.6]),rnd.choice([.4,.45,.6]));continue
                    for z_ in range(nn):
                        an=min(w/nn-.45,rnd.choice([.6,.9,1.0,1.2,1.2,1.5,1.8] if frente else [.55,.7,.9,1.0]));al_=rnd.choice([.9,1.0,1.0,1.15]);y=pb+rnd.choice([.95,1.0,1.05])
                        if an<.5 or y<gm+.55: continue
                        pon(HUECO if rnd.random()<(.10 if f<corte or base_mat==0 else .02) else REJA if rnd.random()<(.70 if y<gm+3.2 else .16) else VENTANA,c0+w*(z_+.5)/nn+rnd.uniform(-.12,.12),y,an,al_)
            # muros para murales junto a las escaleras y el recorrido del grafitour
            dm=esL.distance(Point(m))
            if frente and L>3 and (dm<9 or (dm<120 and dV<3 and rnd.random()<.5) or rnd.random()<(.012 if escal else .03 if dV<4 else 0)):
                murales.append((float(m[0]+nx*.03),float(np.min(g_)),float(m[1]+nz*.03),ang,L,k['top']-float(np.max(g_))-(NP if abierta else 0),i,e,dm))
        mat=base_mat if frente or (base_mat in(1,4) and rnd.random()<.42) else (0 if rnd.random()<.88 else rnd.choice([2,2,2,3]))
        if cerca and frente and L>3 and rnd.random()<.32 and not abierta and not vol: vanos.append((BAJANTE,p[0]+u[0]*.18,float(g_[0]),p[1]+u[1]*.18,ang,.1,k['top']-float(g_[0])-.05,rnd.random(),nx,nz,i))
        lados.append(mat+(8 if frente else 0)+(16+(32 if baja else 0) if cerca and L>.8 and abierta else 0)+(64 if cerca and L>.8 and vol else 0))
    if cerca and 'da' in k and k['da'][1]<7 and te!='obra' and not ofi and not any(v[10]==i and v[0] in(PUERTA,CORTINA) for v in vanos[-90:]):
        e=k['da'][0];p=a[e];q=a[(e+1)%n];L=math.dist(p,q);u=(q-p)/L;nx,nz=u[1],-u[0];m=(p+q)/2
        if k['p'].contains(Point(m[0]+nx*.3,m[1]+nz*.3)): nx,nz=-nx,-nz
        y0_=k['auto0'][1] if 'auto0' in k else -1e3
        for t_ in(.5,.3,.7,.15,.85):
            c_=min(L-.55,max(.55,t_*L));X_,Z_=p[0]+u[0]*c_,p[1]+u[1]*c_;y_=max(y0_,float(alt(X_+nx*.5,Z_+nz*.5)))
            if techo(X_+nx*.8,Z_+nz*.8)<y_+.5 and k['top']-y_>2.15:
                vanos[:]=[v for v in vanos if not(v[10]==i and v[0]!=BAJANTE and math.dist((v[1],v[3]),(X_,Z_))<v[5]/2+.6 and v[2]<y_+2.1)];vanos.append((PUERTA,X_,y_+.04,Z_,math.atan2(nx,nz),.92,2.05,rnd.random(),nx,nz,i));_pu_=globals().get('_pu_',0)+1;break
    k['lados']=lados;k['hue']=hue
    if cerca:
        cx,cz=k['c'];y=k['top'];m=min(k['p'].bounds[2]-k['p'].bounds[0],k['p'].bounds[3]-k['p'].bounds[1])
        ins=k['p'].buffer(-1.0)
        def dentro():
            if ins.is_empty: return None
            x0,z0,x1,z1=ins.bounds
            for _ in range(12):
                q=(rnd.uniform(x0,x1),rnd.uniform(z0,z1))
                if ins.contains(Point(q)): return q
        if tt==3 and not ofi:
            if (rnd.random()<.6 if not te else rv.get('tanque')) and te!='obra' and (q:=dentro()): objs.append((TANQUE,q[0],y,q[1],rnd.random()*6.28,rnd.uniform(.85,1.1),rnd.random()))
            if rnd.random()<.45:
                for q in a[::max(1,n//5)]: 
                    v=np.array([cx,cz])-q; q=q+v/np.linalg.norm(v)*.35; objs.append((VARILLA,q[0],y,q[1],rnd.random()*6.28,rnd.uniform(.7,1.2),rnd.random()))
            if (rnd.random()<.4 if not te else rv.get('terraza')) and m>4 and (q:=dentro()): objs.append((ROPA,q[0],y,q[1],math.atan2(a[0][0]-a[1][0],a[0][1]-a[1][1]),1,rnd.random()))
        if rnd.random()<.3 and (q:=dentro()): objs.append((ANTENA,q[0],y,q[1],2.3+rnd.random()*.4,1,rnd.random()))
        elif tt!=3 and (rnd.random()<.16 if not te else rv.get('tanque')) and (q:=dentro()): objs.append((TANQUE,q[0],y+.15,q[1],rnd.random()*6.28,.9,rnd.random()))
    if cerca and tt==2 and rnd.random()<.42 and m>3: objs.append((5,k['c'][0],k['top'],k['c'][1],rnd.random()*6.28,min(m*.36,2.4),rnd.random()))
    sal.append([[round(float(v),2) for v in a.reshape(-1)],round(k['base'],2),round(k['top'],2),tt,hue,lados,corte,round(NP,2),pisos]+([ficha['pisos']] if ficha.get('pisos') else []))
murales.sort(key=lambda m:m[8])
print('vanos',len(vanos),'objetos',len(objs),'murales',len(murales))
json.dump(sal,open(SAL+'/casas.json','w'),separators=(',',':'))
np.array([v[:8] for v in vanos],'<f4').tofile(SAL+'/vanos.bin');np.array(objs,'<f4').tofile(SAL+'/objetos.bin')
json.dump([[round(x,2) for x in m[:6]]+[m[6],m[7]] for m in murales[:260]],open(SAL+'/murales.json','w'),separators=(',',':'))
# ---------- árboles y matorrales: copa y altura oficiales, y lo verde que la foto muestra y la capa no trae
# cada uno: tipo, x, y, z, giro, radio, alto (metros). Tipos: 0 árbol 1 palma 2 guayacán 3 plátano 4 arbusto 5 árbol alto 6 caña o guadua 7 matorral
import manchas as mv
arb=[]
def ocup(x,z):
    if max(abs(x),abs(z))<511: return techo(x,z)>-500 or sd[int((z+512)/P),int((x+512)/P)]>-.5 or sc[int((z+512)/P),int((x+512)/P)]>-.4
    return False
def siembra(t,x,z,R_,h):
    if max(abs(x),abs(z))<1090 and not ocup(x,z): arb.append((t,x,float(alt(x,z)),z,rnd.random()*6.28,R_,h));return True
def en(p,n=14):
    x0,z0,x1,z1=p.bounds
    for _ in range(n):
        q=Point(rnd.uniform(x0,x1),rnd.uniform(z0,z1))
        if p.contains(q) and not ocup(q.x,q.y): return q.x,q.y
inv=[]
for e in json.load(open(C('arboles.json'))):
    s=(e['attributes'].get('nombre_comun') or '').lower();t=0
    if 'palma' in s or 'palm' in s or 'pal' in (e['attributes'].get('s_especie') or '').lower()[:3]: t=1
    elif 'guayac' in s: t=2
    elif 'plátano' in s or 'platan' in s or 'banano' in s: t=3
    inv+=[(t,*xz(*q[:2])) for q in e['geometry'].get('points',[])]
MA=mv.manchas(calle,CS0);fuera_=[(p,h) for p,h in mv.copas() if max(abs(p.centroid.x),abs(p.centroid.y))>=511];TI=STRtree([Point(q[1],q[2]) for q in inv]);usado=set()
NOM=dict(arbol=0,palma=1,platano=3,arbusto=4,cana=6,matorral=7)
def mata(p,h,tipo=None):
    """Siembra una mancha con el tipo que vio quien la revisó o, si nadie la vio, el que sugieren su altura y la pendiente."""
    a=p.area;c=p.representative_point();R_=math.sqrt(a/math.pi)
    if tipo in('pasto','no_hay'): return
    if tipo is None:
        k=[i for i in TI.query(p,predicate='contains')];usado.update(k);t=inv[k[0]][0] if k else None
        if t is None: t=(0 if h>=5 else 7) if h else (6 if rnd.random()<.18 and abs(alt(c.x+2,c.y)-alt(c.x-2,c.y))+abs(alt(c.x,c.y+2)-alt(c.x,c.y-2))>1.6 else 7)
    else: t=NOM[tipo]
    if t in(0,1,2):
        h=h or min(9,3.5+R_*.9)
        if t==0 and h>=10.5: t=5
        n=1 if a<150 or t==1 else round(a/85)
        for k in range(n):
            q=(c.x,c.y) if n==1 and not ocup(c.x,c.y) else en(p)
            if q: siembra(t,*q,min(6.5,R_*1.02 if n==1 else 5.4*rnd.uniform(.85,1.15)) if t!=1 else 2.6,h*rnd.uniform(.86,1) if n>1 else h)
        if t==5 and max(abs(c.x),abs(c.y))<500:     # sotobosque bajo los árboles altos
            for _ in range(int(a/38)):
                if q:=en(p,5): siembra(7,*q,rnd.uniform(1.1,1.9),rnd.uniform(1.0,1.9))
        return
    paso_,(r0,r1),(h0,h1)={3:(7,(1.3,1.9),(2.6,4.2)),4:(3.2,(.6,1.0),(.8,1.5)),6:(4.6,(1.7,2.7),(4.2,6.8)),7:(5.2,(1.5,2.5),(1.7,3.4))}[t]
    if h and t in(3,6,7): h0,h1=max(h0,min(h,9 if t==6 else 5.5)*.75),max(h1,min(h,9 if t==6 else 5.5))
    for _ in range(max(1,min(40,round(a/paso_)))):
        if q:=en(p): siembra(t,*q,rnd.uniform(r0,r1),rnd.uniform(h0,h1))
for i,(p,h) in enumerate(MA): mata(p,h,RV['mata'].get(i))
nof=len(arb)
for p,h in fuera_: mata(p,h)
for i,(t,x,z) in enumerate(inv):
    if i not in usado: siembra(t,x,z,rnd.uniform(1.5,2.4) if t!=3 else 1.6,rnd.uniform(3.8,6.5) if t!=3 else 3.2)
V2=nd.gaussian_filter(verdor(A2[...,0],A2[...,1],A2[...,2]),2.5);TF=STRtree([p for p,_ in fuera_]);tr=STRtree([k['p'] for k in casas])
for ix in np.arange(-1090,1090,8.):
    for iz in np.arange(-1090,1090,8.):
        x=ix+rnd.random()*8;z=iz+rnd.random()*8
        if max(abs(x),abs(z))<511 or V2[int((z+1536)/.75),int((x+1536)/.75)]<.45: continue
        q=Point(x,z)
        if not len(TF.query(q,predicate='intersects')) and not len(tr.query(q.buffer(1),predicate='intersects')): siembra(0 if rnd.random()<.25 else 7,x,z,rnd.uniform(1.6,2.8),rnd.uniform(2.2,4.5))
for t,x,z,r_ in RV['falta_mata']: mata(Point(x,z).buffer(r_),None,t)
_zm=[(q,Point(q['x'],q['z']).buffer(q['radio'])) for q in AJ.get('matorrales',[])]      # puestos a mano: {tipo,x,z,radio,alto,n}
if _zm: _u=unary_union([d for _,d in _zm]);arb=[a for a in arb if max(abs(a[1]),abs(a[3]))>511 or not _u.contains(Point(a[1],a[3]))]
for q,D_ in _zm:
    t=NOM[q['tipo']]
    for _ in range(q.get('n') or round(D_.area/4.2)):
        if p_:=en(D_): d_=math.dist(p_,(q['x'],q['z']))/q['radio'];siembra(t,*p_,q['alto']*.42*rnd.uniform(.8,1.1) if t!=0 else q['alto']*.33,q['alto']*rnd.uniform(.8,1)*(1-.35*d_*d_))
print('árboles y matas: núcleo',nof,'total',len(arb),collections.Counter(a[0] for a in arb));np.array(arb,'<f4').tofile(SAL+'/arboles.bin')
# ---------- ciudad lejana: cajas orientadas
L=[]
for e in json.load(open(C('lejos.json'))):
    p=Polygon([xz(*q[:2]) for q in e['geometry']['rings'][0]]) if e.get('geometry') and len(e['geometry']['rings'][0])>3 else None
    if p is None or p.area<25: continue
    r_=p.minimum_rotated_rectangle
    if r_.geom_type!='Polygon': continue
    c=np.array(r_.exterior.coords);m=c[:4].mean(0)
    if max(abs(m[0]),abs(m[1]))<1090: continue
    w,dd=math.dist(c[0],c[1]),math.dist(c[1],c[2]);f=math.sqrt(p.area/max(1,r_.area));u=c[1]-c[0]
    y=float(bil(H2,8,2048,*m)-COTA0) if max(abs(m))<2040 else float(bil(H3,48,12288,*m)-COTA0)
    L.append((m[0],y,m[1],w*f,dd*f,e['attributes']['agl'] or 4,math.atan2(-u[1],u[0])))
np.array(L,'<f4').tofile(SAL+'/lejos.bin');print('lejos',len(L))
# ---------- escaleras eléctricas, vías, postes
es=[[round(x,2),round(float(alt(x,z)),2),round(z,2)] for x,z in escal or []];print('escaleras',len(es))
_cp=prep(calle.buffer(.22,quad_segs=2))
_cm=prep(calle.buffer(-.1,quad_segs=2));_mu=[]
for t in muros:                                 # un muro de contención no cruza la vía
    run=[]
    for q in t:
        if _cm.contains(Point(q[0],q[1])):
            if len(run)>1: _mu.append(run)
            run=[]
        else: run.append(q)
    if len(run)>1: _mu.append(run)
_sm=unary_union([q['g'].buffer(q.get('ancho_zona',9)) for q in AJ['calles'] if q.get('muros') is False] or [Polygon()]);muros=[[q for q in t if not _sm.contains(Point(q[0],q[1]))] for t in _mu];muros=[t for t in muros if len(t)>1]
postes=[]
for v in carro:
    ln=LineString(v['p']);s=8.0;lado=1
    while s<ln.length-3:
        c=ln.interpolate(s);q=ln.interpolate(s+.5);dx,dz=(q.x-c.x)*2,(q.y-c.y)*2
        for o_ in np.arange(.45,3.6,.35):       # el poste va en el andén, nunca dentro de la calzada
            x,z=c.x+dz*lado*(v['w']/2+o_),c.y-dx*lado*(v['w']/2+o_)
            if not _cp.contains(Point(x,z)): break
        else: s+=5;continue
        if max(abs(x),abs(z))<505 and techo(x,z)<-500 and (plantaEst.is_empty or plantaEst.distance(Point(x,z))>1) and all((x-o[0])**2+(z-o[2])**2>200 for o in postes): postes.append([round(x,2),round(float(alt(x,z)),2),round(z,2),round(math.atan2(-dz*lado,dx*lado),3)])
        s+=26
pil=[[round(c,1) for c in xz(e['lon'],e['lat'])] for e in osm if e['type']=='node' and e.get('tags',{}).get('aerialway')=='pylon']
LJ=next((l for l,n in pr.lineas('lineaj','nombre') if 'Aurora' in n),None)
for x,z,gi in AJ.get('postes',[]):
    postes=[o for o in postes if math.dist((x,z),(o[0],o[2]))>7]+[[x,round(float(alt(x,z)),2),z,gi]]
_d=xz(-75.6136557,6.2660244);pil=[q for p in pil for q in ([(p[0],p[1]+12),(p[0],p[1]-12.5)] if math.dist(p,_d)<3 else [p])]
if LJ: pil=[[round(v.x,1),round(v.y,1)] for q in pil for v in [LJ.interpolate(LJ.project(Point(q)))]]
# solo la parte de cada camino que no va por la calzada
cb=calle.buffer(.35,quad_segs=2);pcb=prep(cb);sueltos=[]
for l in cam:
    if max(abs(l.centroid.x),abs(l.centroid.y))>505: continue
    g=l.difference(cb) if pcb.intersects(l) else l
    sueltos+=[q for q in (g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type=='LineString' and q.length>2]
# bordes de la calzada con su andén, y barandas donde el terreno cae
idx=[];datos_=[];bar=[]
for b in BO:
    c=np.array(b['c'],float);idx.append([len(c),b['i'],b['t']]);datos_.append(c)
    if b['t']==3: continue
    m=np.maximum(.9,np.minimum(c[:,4],1.5));he=alt(c[:,0],c[:,1]);cae=np.minimum(alt(c[:,0]+c[:,2]*2.6,c[:,1]+c[:,3]*2.6),alt(c[:,0]+c[:,2]*3.6,c[:,1]+c[:,3]*3.6));ok=(he-cae>.85)&(c[:,4]>.55)
    ok&=np.array([techo(x+nx*w,z+nz*w)<-500 for x,z,nx,nz,w in zip(c[:,0],c[:,1],c[:,2],c[:,3],m)]);ok=nd.binary_closing(np.pad(ok,4,mode='wrap'),np.ones(5))[4:-4];ok=nd.binary_opening(np.pad(ok,4,mode='wrap'),np.ones(4))[4:-4]
    n_=len(c);j=0
    if ok.all(): ok[0]=False
    ini=int(np.argmin(ok)) if (~ok).any() else 0
    c2=np.roll(c,-ini,0);o2=np.roll(ok,-ini);m2=np.roll(m,-ini)
    while j<n_:
        if not o2[j]: j+=1;continue
        a_=j
        while j<n_ and o2[j]: j+=1
        if j-a_>=4 and max(abs(c2[a_:j,:2]).max(0))<505: bar.append([[round(float(x+nx*(w-.08)),2),round(float(z+nz*(w-.08)),2)] for x,z,nx,nz,w in zip(c2[a_:j,0],c2[a_:j,1],c2[a_:j,2],c2[a_:j,3],m2[a_:j])])
np.concatenate(datos_).astype('<f4').tofile(SAL+'/bordes.bin');print('andenes',sum(k[0] for k in idx),'m; barandas de vía',len(bar),sum(len(k) for k in bar),'m')
sinb=unary_union([q['g'].buffer(q.get('ancho_zona',9)) for q in AJ['calles'] if q.get('barandas') is False] or [Polygon()])
bar=[b for b in bar if LineString(b).intersection(sinb).length<.5*LineString(b).length]
# las líneas que corren pegadas a la calzada son el andén, que ya sale con su sardinel: no llevan otra losa ni barandas encima
_or=calle.intersection(pr.box(-520,-520,520,520)).buffer(2.3,quad_segs=2);_n0=len(sueltos)
sueltos=[q for q in sueltos if q.intersection(_or).length<.72*q.length];print('líneas de andén que no se repiten',_n0-len(sueltos))
if RV['camino'] or RV['falta_camino']:
    nuevos=[LineString(l) for l,_,_ in RV['falta_camino']]
    def visto(l):
        c=l.interpolate(.5,True);d,t=min(((math.dist((x,z),(c.x,c.y)),t) for x,z,t in RV['camino']),default=(9e9,None));return t if d<max(3,l.length*.3) else None
    sueltos=[l for l in sueltos if visto(l) not in('no_hay','anden') and not any(l.intersection(n.buffer(1.3)).length>.6*l.length for n in nuevos)]
juntos=pr.une_pares(sueltos);modos=[0]*len(juntos)
if RV['camino'] or RV['falta_camino']:
    MO=dict(escalera=1,rampa=2,tierra=3);TJ=[LineString([(q[0],q[1]) for q in l]) for l in juntos];TT_=STRtree(TJ)
    for x,z,t in RV['camino']:
        if t in MO and len(TJ):
            k=int(TT_.nearest(Point(x,z)))
            if TJ[k].distance(Point(x,z))<1.6: modos[k]=MO[t]
    for l,w,t in RV['falta_camino']:
        g=LineString(l).segmentize(1.0);g=g.difference(calle.buffer(.3)) if g.intersects(calle) else g
        for g in (g.geoms if hasattr(g,'geoms') else [g]):
            if g.geom_type=='LineString' and g.length>2: juntos.append([(x,z,w) for x,z in g.coords]);modos.append(MO.get(t,0))
print('caminos',len(sueltos),'->',len(juntos),collections.Counter(modos))
cobs=[]
for ax,az,bx,bz,nx,nz,fo,i,te in COB:
    k=next((k for k in casas if k['id']==i),None)
    if k is None: continue
    y=max(alt(ax+nx*.4,az+nz*.4),alt(bx+nx*.4,bz+nz*.4));cobs.append([ax,az,bx,bz,nx,nz,fo,round(min(y+2.55,k['top']-.25),2),dict(teja=1,zinc_color=3,zinc_oxidado=4,zinc_blanco=5).get(te,2)])
print('cobertizos',len(cobs))
for q in gradas:
    if q[8] is None: q[8]=round(float(alt(q[0]+q[4]*.5,q[1]+q[5]*.5))+2.85,2)   # puesta a mano: sube un piso desde el andén
print('escaleras exteriores',len(gradas))
_tj=STRtree([LineString([q[:2] for q in v['p']]).buffer(min(1.1,v['w']/2-.4),cap_style=2) for v in vias if len(v['p'])>1]);_lb=lambda g:not len(_tj.query(g,predicate='intersects'))
LOSAS=[l for l in globals().get('LOSAS',[]) if _lb(Polygon([(l[0],l[1]),(l[2],l[3]),(l[2]+l[4]*l[6],l[3]+l[5]*l[6]),(l[0]+l[4]*l[6],l[1]+l[5]*l[6])]).buffer(0))]
gradas=[g for g in gradas if _lb(LineString([(g[0]+g[4]*.8,g[1]+g[5]*.8),(g[0]+g[2]*(g[6]+1)+g[4]*.8,g[1]+g[3]*(g[6]+1)+g[5]*.8)]))];bar=[b for b in bar if _lb(LineString(b))]
json.dump(dict(cota0=COTA0,gradas=gradas,cobertizos=cobs,vehiculos=[v for v in RV['vehiculo'] if not any(q['g'].distance(Point(v[1],v[2]))<9 for q in AJ['calles'] if AJ.get('vehiculos'))]+AJ.get('vehiculos',[]),revisado=bool(RV['vehiculo']),bordes=idx,barandas=bar,ajustes=dict(calles=[{**{a:b for a,b in q.items() if a!='g'}} for q in AJ['calles']],matas=AJ['matas'],puentes=AJ.get('puentes',[]),losas=globals().get('LOSAS',[]),**{k:AJ[k] for k in('explanadas','estaciones') if k in AJ},materas=AJ.get('materas',[])+globals().get('MAT_',[])),estaciones=[[q[0],*[round(v,2) for v in q[1:]]] for q in est],caminos=[[[round(float(v),2) for v in q] for q in l] for l in juntos],modos=modos,muros=[[[round(float(v),2) for v in (q[0],q[1],q[2]-COTA0,q[3]-COTA0,q[4],q[5])] for q in t] for t in muros],escaleras=es,vias=[dict(k=v['k'],n=v['n'],w=v['w'],p=[[round(x,2),round(z,2)] for x,z in v['p']]) for v in vias],postes=postes,pilonas=pil),open(SAL+'/lugar.json','w'),separators=(',',':'),ensure_ascii=False)

