"""Manchas de vegetación del núcleo (±512 m): copas oficiales con su altura, alineadas con la foto,
más lo verde de la ortofoto que la capa oficial no trae (altura None: se estima)."""
import sys,os,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
import precisa as pr
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from shapely.geometry import Polygon,box
from shapely.affinity import translate
from shapely.strtree import STRtree
CORRE=dict(juan23=(-3.5,1.0),escaleras=(0.0,1.5))[ZONA]   # desfase medido por correlación con la foto
P=.25;N=4096
def fina():
    im=Image.new('RGB',(N,N))
    for i in range(8):
        for j in range(8): im.paste(Image.open(f'{CRUDO}/fina/{i}_{j}.jpg').resize((512,512),Image.BOX),(j*512,i*512))
    return im
def copas():
    r=[]
    for e in pr.J('vegeta'):
        if not e.get('geometry'): continue
        p=Polygon([xz(*q[:2]) for q in e['geometry']['rings'][0]]).buffer(0);p=max(pr.piezas(p),key=lambda g:g.area,default=None)
        if p is not None and p.area>4: r.append((translate(p,*CORRE),float(e['attributes']['agl'] or 0)))
    return r
def manchas(calle,CS):
    f=os.path.join(CRUDO,'manchas.json')
    if os.path.exists(f): return [(Polygon(p),h) for p,h in json.load(open(f))]
    A=np.asarray(fina()).astype('f4')/255;r,g,b=A[...,0],A[...,1],A[...,2];v=nd.gaussian_filter(np.clip((2*g-r-b)/(r+g+b+.02)*9,0,1),3)
    C=[(p,h) for p,h in copas() if max(abs(p.centroid.x),abs(p.centroid.y))<511]
    casa=pr.pinta([p for p,_,_ in CS],512,P)>0;via=pr.pinta([calle],512,P)>0;cop=pr.pinta([p.buffer(.8) for p,_ in C],512,P)>0
    # una copa oficial que en la foto no es verde se descarta (se taló o quedó mal ubicada)
    S=[]
    for p,h in C:
        x0,z0,x1,z1=[int((q+512)/P) for q in p.bounds];x0,z0=max(0,x0),max(0,z0);im=Image.new('L',(max(1,x1-x0+1),max(1,z1-z0+1)),0);ImageDraw.Draw(im).polygon([((x+512)/P-x0,(z+512)/P-z0) for x,z in p.exterior.coords],fill=1)
        m=np.asarray(im)>0;w=v[z0:z0+m.shape[0],x0:x0+m.shape[1]];m=m[:w.shape[0],:w.shape[1]];k=casa[z0:z0+m.shape[0],x0:x0+m.shape[1]]
        if m.any() and w[m].mean()>.22 and k[m].mean()<.75: S.append((p.simplify(.3),h))
    n0=len(C);q=(v>.42)&~casa&~via&~cop;q=nd.binary_opening(q,iterations=3);lb,n=nd.label(q);ob=nd.find_objects(lb);R=[]
    for k,s in enumerate(ob):
        m=lb[s]==k+1
        if m.sum()*P*P<9: continue
        H=m.shape[0];W=m.shape[1];c=48                      # las grandes se parten en trozos de 12 m
        for a in range(0,H,c):
            for d in range(0,W,c):
                t=m[a:a+c,d:d+c];ar=t.sum()*P*P
                if ar<9: continue
                yy,xx=np.nonzero(t);e=nd.binary_erosion(t);yy,xx=np.nonzero(t&~e) if (t&~e).sum()>8 else (yy,xx)
                from shapely.geometry import MultiPoint
                h=MultiPoint([((s[1].start+d+x+.5)*P-512,(s[0].start+a+y+.5)*P-512) for y,x in zip(yy[::2],xx[::2])]).convex_hull
                if h.geom_type=='Polygon': R.append((h.simplify(.4),None))
    print(ZONA,'copas oficiales',n0,'->',len(S),'; manchas solo en la foto',len(R))
    json.dump([[[[round(x,1),round(z,1)] for x,z in p.exterior.coords],h] for p,h in S+R],open(f,'w'),separators=(',',':'));return S+R
if __name__=='__main__':
    import pickle
    q=pickle.load(open(CRUDO+'/prep.pkl','rb'));M=manchas(q[2],q[6]);a=np.array([p.area for p,_ in M]);print(len(M),'área pct',np.percentile(a,[10,50,90]).round())
