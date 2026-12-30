"""Dibuja las calles generadas sobre la ortofoto para revisarlas: ver_calles.py salida.jpg [x0 z0 x1 z1]"""
import sys,os,json,collections,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
import precisa as pr
from PIL import Image,ImageDraw
from scipy import ndimage as nd
b=[float(v) for v in sys.argv[2:6]] or [-384,-384,384,384];T=4096/768
im=Image.new('RGB',(4096,4096))
for a in range(4):
    for c in range(4): im.paste(Image.open(f'{CRUDO}/o1_{a}_{c}.jpg'),(a*1024,c*1024))
S=np.asarray(Image.open(SALIDA+'/suelo.png')).astype(float);v=S[256:1792,256:1792,0]>128;v=np.asarray(Image.fromarray(v).resize((4096,4096)))
A=np.array(im);A[v]=(A[v]*.62+np.array([40,110,255])*.38).astype('u1');e=nd.binary_dilation(v,iterations=2)^v;A[e]=(0,90,255);im=Image.fromarray(A);d=ImageDraw.Draw(im);k=lambda c:[((x+384)*T,(z+384)*T) for x,z in c]
COL={1:(255,150,0),2:(255,255,0),3:(255,60,200)}
for l,t in pr.lineas('bordes','lvtipo'): d.line(k(l.coords),fill=COL.get(t,(255,255,255)),width=3)
for q in json.load(open(SALIDA+'/lugar.json'))['vias']: d.line(k(q['p']),fill=(255,255,255),width=2)
im=im.crop([int((q+384)*T) for q in b]);im.thumbnail((1500,1500));im.save(sys.argv[1],quality=86)
