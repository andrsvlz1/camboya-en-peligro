"""Mide la exactitud de lo generado (web/datos) contra la ortofoto, el catastro, los bordes de vía y las curvas de nivel."""
import json,sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
import precisa as pr
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from shapely.geometry import Polygon,LineString,Point
from shapely.strtree import STRtree
C=json.load(open(SALIDA+'/casas.json'));L=json.load(open(SALIDA+'/lugar.json'))
P=[Polygon(np.array(c[0]).reshape(-1,2)) for c in C];P=[p for p in P if max(abs(p.centroid.x),abs(p.centroid.y))<370]
im=Image.new('RGB',(4096,4096))
for a in range(4):
    for b in range(4): im.paste(Image.open(f'{CRUDO}/o1_{a}_{b}.jpg'),(a*1024,b*1024))
o=[ZONA]
# desfase de casas contra bordes de techo en la foto: correlación de contornos con el gradiente de la imagen
g=np.asarray(im.convert('L').resize((2048,2048),Image.LANCZOS)).astype('f4');G=np.hypot(nd.sobel(g,0),nd.sobel(g,1));G=np.minimum(G,np.percentile(G,97));G-=nd.uniform_filter(G,60)
def contorno(ps):
    e=Image.new('L',(2048,2048));d=ImageDraw.Draw(e)
    for p in ps: d.line([((x+384)/.375,(z+384)/.375) for x,z in p.exterior.coords],fill=1)
    return np.asarray(e).astype('f4')
def corr(ps):
    e=contorno(ps);r=[]
    for i in range(4):
        for j in range(4):
            a=G[i*512:(i+1)*512,j*512:(j+1)*512];b=e[i*512:(i+1)*512,j*512:(j+1)*512]
            if b.mean()<.02: continue
            f=np.roll(np.fft.ifft2(np.fft.fft2(a)*np.conj(np.fft.fft2(b-b.mean()))).real,(16,16),(0,1))[:33,:33];q=np.unravel_index(f.argmax(),f.shape);r.append(np.hypot(q[0]-16,q[1]-16)*.375)
    return 'desfase contra la foto por ventanas: mediana %.1f m, peor %.1f m'%(np.median(r),max(r))
o.append('casas nuevas  '+corr(P))
E=[Polygon([xz(*q[:2]) for q in e['geometry']['rings'][0]]) for e in pr.J('edif') if e.get('geometry') and len(e['geometry']['rings'][0])>3];E=[p for p in E if max(abs(p.centroid.x),abs(p.centroid.y))<370]
o.append('casas de antes '+corr(E))
# casas sobre la calzada y calzada contra bordes
S=np.asarray(Image.open(SALIDA+'/suelo.png')).astype(float);sd=(S[...,0]-128)/32
def sdv(x,z): return nd.map_coordinates(sd,[(np.asarray(z)+512)*2-.5,(np.asarray(x)+512)*2-.5],order=1)
d=[]
V=STRtree([LineString(v['p']) for v in L['vias']])
for l,_ in pr.lineas('bordes'):
    for s in np.arange(1,l.length,3):
        c=l.interpolate(s)
        if max(abs(c.x),abs(c.y))<370 and V.geometries[V.nearest(c)].distance(c)<9: d.append(float(sdv([c.x],[c.y])[0]))
d=np.array(d);o.append('borde de asfalto contra borde oficial: |error| p50 %.2f p90 %.2f m; dentro de 0,5 m %.0f%%'%(*np.percentile(abs(d),[50,90]),100*np.mean(abs(d)<.5)))
o.append('casas con más de 5%% sobre calzada: %d de %d'%(sum(np.mean(sdv(*np.array([(p.representative_point().x*t+x*(1-t),p.representative_point().y*t+z*(1-t)) for x,z in p.exterior.coords for t in (.1,.5,.9)]).T)>.4)>.05 for p in P),len(P)))
H=np.fromfile(SALIDA+'/h1.bin','<u2').reshape(1025,1025)/200+COTA0;al=lambda x,z:nd.map_coordinates(H,[np.asarray(z)+512,np.asarray(x)+512],order=1)
Q=np.array([(c.x,c.y,h) for l,h in pr.lineas('curvas','altura_sobre_nivel_mar') for s in np.arange(0,l.length,2) for c in [l.interpolate(s)]]);Q=Q[(abs(Q[:,:2])<508).all(1)];e=al(Q[:,0],Q[:,1])-Q[:,2];o.append('relieve contra curvas: |error| p50 %.2f p90 %.2f m (sesgo %.2f)'%(*np.percentile(abs(e),[50,90]),np.median(e)))
on=[];tr=[]
for v in L['vias']:
    l=LineString(v['p']);s=np.arange(0,l.length,1)
    if len(s)<14: continue
    K=np.array([l.interpolate(q).coords[0] for q in s])
    if abs(K).max()>505: continue
    h=al(K[:,0],K[:,1]);on+=list(h-nd.gaussian_filter1d(h,5));t=np.gradient(K,axis=0);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;w=min(2,v['w']/2-.4);tr+=list(abs(al(K[:,0]-t[:,1]*w,K[:,1]+t[:,0]*w)-al(K[:,0]+t[:,1]*w,K[:,1]-t[:,0]*w))/2/w*100)
o.append('calzada: ondulación %.0f cm; inclinación lateral mediana %.0f%% p90 %.0f%%'%(np.std(on)*100,*np.percentile(tr,[50,90])))
print('\n  '.join(o))
if len(sys.argv)>1:
    T=4096/768;d=ImageDraw.Draw(im);k=lambda c:[((x+384)*T,(z+384)*T) for x,z in c]
    for p in P: d.line(k(p.exterior.coords),fill=(0,255,255),width=2)
    b=nd.binary_dilation(sd>0)^(sd>0);b=np.asarray(Image.fromarray(b[256:1792,256:1792]).resize((4096,4096)));A=np.array(im);A[b]=(255,150,0);c=(S[...,2]>128);c=np.asarray(Image.fromarray(c[256:1792,256:1792]).resize((4096,4096)));A[c]=(A[c]*.5+np.array([255,40,40])*.5).astype('u1');im=Image.fromarray(A);d=ImageDraw.Draw(im)
    for t in L['muros']: d.line(k([(q[0],q[1]) for q in t]),fill=(255,0,255),width=5)
    im.crop((1500,1500,2600,2600)).save(sys.argv[1],quality=88)
