"""Prepara una calle para dejarla como la real.  calle.py <nombre> [cada_m]
Usa el eje guardado en datos/ajustes_<zona>.json (calles con ese "nombre", unidas en orden).
Deja en datos/calles/<nombre>/: plano.jpg (casas numeradas y puntos de vista) y calle.json
(puntos con su enlace de Street View a cada lado, y cada casa con sus medidas, su fachada y su estado)."""
import sys,os,json,math,pickle,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
from shapely.geometry import LineString,Point,Polygon
from PIL import Image,ImageDraw,ImageFont
nom=sys.argv[1];paso=float((sys.argv+[0,10])[2] or 10) if len(sys.argv)>2 else 10
AJ=json.load(open(f'{RAIZ}/datos/ajustes_{ZONA}.json'));E=[q['eje'] for q in AJ['calles'] if q['nombre']==nom];L=LineString([p for e in E for p in e])
C=json.load(open(SALIDA+'/casas.json'));V=np.fromfile(SALIDA+'/vanos.bin','<f4').reshape(-1,8);H=np.fromfile(SALIDA+'/h1.bin','<u2').reshape(1025,1025)/200
alt=lambda x,z:float(H[int(round(z+512)),int(round(x+512))]);D=f'{RAIZ}/datos/calles/{nom.replace(" ","_")}';os.makedirs(D,exist_ok=True)
P=[]
for s in np.arange(4,L.length-2,paso):
    a,b=L.interpolate(s),L.interpolate(s+1);h=math.degrees(math.atan2(b.x-a.x,-(b.y-a.y)))%360;lo,la=lonlat(a.x,a.y)
    u=lambda g:f'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint={la:.6f},{lo:.6f}&heading={g%360:.0f}&pitch=8&fov=90'
    P.append(dict(n=len(P)+1,s=round(s,1),x=round(a.x,1),z=round(a.y,1),rumbo=round(h),izq=u(h-90),der=u(h+90),frente=u(h)))
F=[]
for i,k in enumerate(C):
    r=np.array(k[0]).reshape(-1,2)
    if L.distance(Point(r.mean(0)))>30: continue
    p=Polygon(r)
    if L.distance(p)>9: continue
    m=None                                       # la pared que da a la calle: larga, cercana y mirando al eje
    for e in range(len(r)):
        A,B=r[e],r[(e+1)%len(r)];l=math.dist(A,B)
        if l<1.6: continue
        c=(A+B)/2;s=L.project(Point(c));q=L.interpolate(s);w=np.array([q.x,q.y])-c;d=np.linalg.norm(w);n=np.array([B[1]-A[1],A[0]-B[0]])/l
        if p.contains(Point(c+n*.3)): n=-n
        cos=n@w/(d+1e-6)
        if cos<.55 or d>13: continue
        v=l*cos-d*.5
        if m is None or v>m[0]: m=(v,A,B,l,s,d,n)
    if m is None: continue
    _,A,B,l,s,d,n=m;t=L.interpolate(min(L.length,s+1));q=L.interpolate(s);c=(A+B)/2;lado='der' if (t.x-q.x)*(c[1]-q.y)-(t.y-q.y)*(c[0]-q.x)>0 else 'izq'
    seg=LineString([A,B]);vs=[v for v in V if v[0]!=8 and seg.distance(Point(v[1],v[3]))<.9 and math.cos(v[4]-math.atan2(n[0],n[1]))>.8]
    cen=p.representative_point();fi=next((g for g in AJ['casas'] if p.distance(Point(g['c']))<.05),{})
    F.append(dict(casa=i,c=[round(cen.x,1),round(cen.y,1)],lado=lado,s=round(s,1),a_la_via=round(d,1),frente_m=round(l,1),alto=round(k[2]-alt(*(c+n*.5)),1),pisos=k[8],piso_m=k[7],p=[round(float(c[0]),2),round(float(c[1]),2)],techo={1:'teja',2:'zinc',3:'losa'}[k[3]],vanos=len(vs),estado='copiada' if fi.get('fachadas') else 'color' if fi.get('pisos') else 'inventada'))
F.sort(key=lambda f:(f['lado'],f['s']))
for q,f in enumerate(F,1): f['n']=q
json.dump(dict(nombre=nom,zona=ZONA,largo=round(L.length),puntos=P,casas=F),open(D+'/calle.json','w'),ensure_ascii=False,indent=1)
# plano: la foto aérea con el eje, los puntos y las casas
b=L.buffer(16).bounds;x0,z0,x1,z1=b;K=14;im=Image.new('RGB',(int((x1-x0)*10),int((z1-z0)*10)))
for i in range(8):
    for j in range(8):
        X,Z=-512+128*j,-512+128*i
        if X<x1 and X+128>x0 and Z<z1 and Z+128>z0: im.paste(Image.open(f'{CRUDO}/fina/{i}_{j}.jpg'),(int((X-x0)*10),int((Z-z0)*10)))
im=im.resize((int((x1-x0)*K),int((z1-z0)*K)));d=ImageDraw.Draw(im);k=lambda x,z:((x-x0)*K,(z-z0)*K);fo=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',17)
d.line([k(*c) for c in L.coords],fill='yellow',width=2);col=dict(copiada='#3cff6a',color='#ffd23c',inventada='#ff5a4a')
for f in F: r=np.array(C[f['casa']][0]).reshape(-1,2);d.line([k(*c) for c in [*r,r[0]]],fill=col[f['estado']],width=3);d.text(k(*f['c']),str(f['n']),font=fo,fill='white',stroke_width=3,stroke_fill='black',anchor='mm')
for p in P: q=k(p['x'],p['z']);d.ellipse([q[0]-9,q[1]-9,q[0]+9,q[1]+9],fill='#1580ff');d.text(q,str(p['n']),font=fo,fill='white',anchor='mm')
im.save(D+'/plano.jpg',quality=88);import collections
print(nom,round(L.length),'m;',len(P),'puntos;',len(F),'casas',dict(collections.Counter(f['estado'] for f in F)))
for f in F: print(f['n'],f['lado'],'s%.0f'%f['s'],f['c'],'frente',f['frente_m'],'a',f['a_la_via'],'alto',f['alto'],'pisos',f['pisos'],f['techo'],f['estado'])
for p in P: print('P%d'%p['n'],p['x'],p['z'],'rumbo',p['rumbo'],p['izq'].split('viewpoint=')[1].split('&')[0])
