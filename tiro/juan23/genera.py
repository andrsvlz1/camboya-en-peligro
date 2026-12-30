"""Pasa las cuadras de Juan XXIII (medellin/web/datos/juan23) a un mapa del motor de disparos: src/02yp-juan23-datos.js
Marco del mapa: X = x+70, Z = z-95, Y = altura-BASE. Equipo Alpha al sur (+Z), Bravo al norte (-Z)."""
import json,base64,math,collections,sys
import numpy as np
from PIL import Image,ImageDraw
AQ=__file__.rsplit('/',2)[0];B=AQ+'/../medellin/web/datos/juan23/';SEC=json.load(open(AQ+'/juan23/sectores.json'));ID=sys.argv[1] if len(sys.argv)>1 else 's99cc';CX,CZ=SEC[ID]['c'] if ID in SEC else map(int,ID.split(','));SOLO=ID not in SEC;BX,BZ=95,105;GX,GZ=152,162
h1=np.fromfile(B+'h1.bin','<u2').reshape(1025,1025)/200;BASE=float(np.floor(h1[max(0,CZ-BZ-20+512):CZ+BZ+20+513,max(0,CX-BX-20+512):CX+BX+20+513].min())-8);h1=np.pad(h1-BASE,200,mode='edge');h2=np.fromfile(B+'h2.bin','<u2').reshape(513,513)/60-40-BASE
def alt(X,Z):
    a,b=X+CX+712,Z+CZ+712;i,j=int(a),int(b);f,g=a-i,b-j
    return float((h1[j,i]*(1-f)+h1[j,i+1]*f)*(1-g)+(h1[j+1,i]*(1-f)+h1[j+1,i+1]*f)*g)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
fino=h1[CZ-GZ+712:CZ+GZ+713,CX-GX+712:CX+GX+713]
ej=np.arange(-800,801,16);lej=np.array([[h2[min(512,max(0,round((z+CZ+2048)/8))),min(512,max(0,round((x+CX+2048)/8)))] for x in ej] for z in ej])
D=dict(gx=GX,gz=GZ,h=b64(np.clip(np.round((fino+100)*100),0,65535).astype('<u2')),far=b64(np.clip(np.round((lej+400)*50),0,65535).astype('<u2')))
# suelo: 0..15 en tres capas (asfalto, concreto, tierra)
im=np.pad(np.asarray(Image.open(B+'suelo.png').convert('RGB')),((400,400),(400,400),(0,0)),mode='edge').astype(float);PM=2;SX,SZ=152,162
s=im[(CZ-SZ+712)*2:(CZ+SZ+712)*2,(CX-SX+712)*2:(CX+SX+712)*2]
via=np.clip(((s[...,0]-128)/32)*4+.5,0,1);veg=np.clip((s[...,1]/255-.3)*3,0,1)*(1-via);cam=np.clip((s[...,2]-128)/64*4+.5,0,1);veg*=1-cam;con=(1-via)*(1-veg)
q=(np.round(via*15).astype('u1')<<4)|np.round(con*15).astype('u1');q[0]=q[-1]=0;q[:,0]=q[:,-1]=0
D['suelo']=dict(x=SX,z=SZ,p=PM,d=b64(q))
PIN='e9e6de e2ded4 ece5d2 dcd6c8 f0eee8 e6dcc0 d9d8d2 e8dfca 9fd3bd 8fc0d6 a9b0c8 6fb7c4 e0cc96 e3b7a4 b4cfa6 8ecfcf d08a35 c9574a 5c8656 3d6f9c e0b13a b8587a 33507e 8a9c50'.split()
C=json.load(open(B+'casas.json'));casas=[];lejos=[];cols=[]
mapa=np.zeros((BZ*4+80,BX*4+80),bool);O=(BX+20,BZ+20) # huella de casas cada 0,5 m
def rects(P):
    P=np.array(P);x0,z0=np.floor(P.min(0)*2)/2;x1,z1=np.ceil(P.max(0)*2)/2;W,H=int((x1-x0)*2),int((z1-z0)*2);m=np.zeros((H,W),bool)
    for j in range(H):
        z=z0+j/2+.25;c=[]
        for k in range(len(P)):
            a,b=P[k],P[(k+1)%len(P)]
            if (a[1]>z)!=(b[1]>z): c.append(a[0]+(z-a[1])/(b[1]-a[1])*(b[0]-a[0]))
        c.sort()
        for a,b in zip(c[::2],c[1::2]):
            i0=max(0,math.ceil((a-x0)*2-.5));i1=min(W-1,math.floor((b-x0)*2-.5))
            if i1>=i0: m[j,i0:i1+1]=1
    for j,i in zip(*np.nonzero(m)):
        a,b=int(round((z0+j/2+O[1])*2)),int(round((x0+i/2+O[0])*2))
        if 0<=a<mapa.shape[0] and 0<=b<mapa.shape[1]: mapa[a,b]=1
    R=[];m=m.copy()
    for j in range(H):
        for i in range(W):
            if not m[j,i]: continue
            w=1
            while i+w<W and m[j,i+w]: w+=1
            h=1
            while j+h<H and m[j+h,i:i+w].all(): h+=1
            m[j:j+h,i:i+w]=0;R.append([x0+i/2,x0+(i+w)/2,z0+j/2,z0+(j+h)/2])
    return R
for c in C:
    P=[[round(c[0][k]-CX,2),round(c[0][k+1]-CZ,2)] for k in range(0,len(c[0]),2)];mx=sum(p[0] for p in P)/len(P);mz=sum(p[1] for p in P)/len(P)
    cer=any(abs(p[0])<BX+6 and abs(p[1])<BZ+6 for p in P)
    if not cer and True: continue
    sue=min(alt(*p) for p in P);y0=round(min(sue,c[1]-BASE)-1,2);y1=round(c[2]-BASE,2);hue=PIN[c[4]%24] if isinstance(c[4],int) else 'e9e6de'
    if not cer: lejos.append([P,y0,y1,c[3],hue,c[5][0]&7]);continue
    casas.append([P,y0,y1,c[3],hue,c[5],c[7],c[8],c[9] if len(c)>9 else 0])
    for r in rects(P): cols.append([*r,y0,y1])
D['casas'],D['lejos'],D['cols']=casas,lejos,cols
v=np.fromfile(B+'vanos.bin','<f4').reshape(-1,8);v=v[(abs(v[:,1]-CX)<BX+6)&(abs(v[:,3]-CZ)<BZ+6)]
D['vanos']=[[int(a[0]),round(float(a[1])-CX,2),round(float(a[2])-BASE,2),round(float(a[3])-CZ,2),round(float(a[4]),3),round(float(a[5]),2),round(float(a[6]),2),round(float(a[7]),2)] for a in v]
L=json.load(open(B+'lugar.json'));I=lambda x,z,m=0:abs(x-CX)<BX+m and abs(z-CZ)<BZ+m
D['gradas']=[[round(g[0]-CX,2),round(g[1]-CZ,2),*g[2:8],round(g[8]-BASE,2),g[9]] for g in L['gradas'] if I(g[0],g[1],4)]
D['postes']=[[round(p[0]-CX,2),round(p[2]-CZ,2)] for p in L['postes'] if I(p[0],p[2],20)]
D['carros']=[[v[0],round(v[1]-CX,2),round(v[2]-CZ,2),v[3],v[4]] for v in L['vehiculos'] if I(v[1],v[2],4)]
a=np.fromfile(B+'arboles.bin','<f4').reshape(-1,7);D['arboles']=[[int(t[0]),round(float(t[1])-CX,1),round(float(t[3])-CZ,1),round(float(t[5]),1)] for t in a if I(t[1],t[3],30)]
# red caminable de 1 m (como la de los bots) para escoger apariciones y puntos de interés en calles unidas
W,H=2*BX,2*BZ;lib=np.zeros((H,W),bool);hh=np.zeros((H,W));calle=np.zeros((H,W))
for j in range(H):
    for i in range(W):
        X,Z=i-BX+.5,j-BZ+.5;a,b=int((Z+O[1])*2),int((X+O[0])*2);lib[j,i]=not mapa[a-1:a+2,b-1:b+2].any();hh[j,i]=alt(X,Z);calle[j,i]=via[int((Z+SZ)*2),int((X+SX)*2)]
lab=-np.ones((H,W),int);tam=[]
for j,i in zip(*np.nonzero(lib)):
    if lab[j,i]>=0: continue
    k=len(tam);lab[j,i]=k;Q=[(j,i)]
    for a,b in Q:
        for d,e in((1,0),(-1,0),(0,1),(0,-1)):
            c,f=a+d,b+e
            if 0<=c<H and 0<=f<W and lib[c,f] and lab[c,f]<0 and abs(hh[c,f]-hh[a,b])<.6: lab[c,f]=k;Q.append((c,f))
    tam.append(len(Q))
g=int(np.argmax(tam));print('zona caminable unida',tam[g],'m2 de',int(lib.sum()),'| otras',sorted(tam)[-5:-1])
pts=[(i-BX+.5,j-BZ+.5,hh[j,i],calle[j,i]) for j,i in zip(*np.nonzero(lab==g)) if 1<i<W-2 and 1<j<H-2]
def lejanos(P,n,sep):
    S=[]
    for p in P:
        if all(math.hypot(p[0]-q[0],p[1]-q[1])>=sep for q in S): S.append(p)
        if len(S)==n: break
    return S
via_=[p for p in pts if p[3]>.4]
an=[min([p for p in via_ if s*p[1]>25],key=lambda p:abs(s*p[1]-62)+.35*abs(p[0])) for s in(1,-1)] # bases: abajo (+Z) y arriba (-Z), sobre la vía
if ID=='s99cc': an[1]=(4,-62)
sp=[lejanos(sorted(via_,key=lambda p:math.hypot(p[0]-q[0],p[1]-q[1])),14,2.4) for q in an]
YO=((-75.6141284+75.613643)*110725-CX,(6.2656475-6.264385)*110576-CZ) # punto del enlace de Street View en la 99cc
if ID=='s99cc': sp[0]=lejanos(sorted([p for p in pts if p[3]>.6 and p[0]>4],key=lambda p:math.hypot(p[0]-YO[0],p[1]-YO[1])),14,2.2)
D['ap']=[[[p[0],p[1]] for p in S] for S in sp]
r=np.random.default_rng(5);P=[pts[k] for k in r.permutation(len(pts))];D['poi']=[[p[0],round(p[2],2),p[1],'L' if p[0]<-17 else 'E' if p[0]>17 else 'M',1 if p[3]<.3 else 0] for p in lejanos(sorted(P,key=lambda p:math.hypot(p[0],p[1])>66),110,8)]
ce=[p for p in pts if p[3]>.5];cerca=lambda X,Z:min(ce,key=lambda p:math.hypot(p[0]-X,p[1]-Z));D['dom']=[[*cerca(0,z)[:2]] for z in(36,0,-36)]
D['base']=BASE;D['yo']=D['ap'][0] if ID=='s99cc' else None
if not SOLO: json.dump(D,open(f'{AQ}/crudo/{ID}.json','w'),separators=(',',':'));SEC[ID]['base']=BASE;json.dump(SEC,open(AQ+'/juan23/sectores.json','w'),ensure_ascii=False,indent=1)
dv=np.hypot(sp[0][0][0]-sp[1][0][0],sp[0][0][1]-sp[1][0][1])
print(ID,(CX,CZ),'base',BASE,'caminable',tam[g],'casas',len(casas),'vanos',len(D['vanos']),'bases a',round(dv),'m | desnivel',round(float(np.ptp(hh))))
im=Image.fromarray(np.where(lab==g,200,np.where(lib,90,0)).astype('u1')).convert('RGB').resize((W*6,H*6),0);d=ImageDraw.Draw(im)
for S,c in((D['ap'][0],'#3f3'),(D['ap'][1],'#f44'),([[p[0],p[2]] for p in D['poi']],'#38f'),(D['dom'],'#ff0')):
    for p in S: x,y=(p[0]+BX)*6,(p[1]+BZ)*6;d.ellipse([x-5,y-5,x+5,y+5],fill=c)
SOLO or im.save(AQ+f'/juan23/red_{ID}.png')