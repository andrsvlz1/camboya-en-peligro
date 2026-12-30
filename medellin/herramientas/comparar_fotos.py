"""Compara materiales y colores de capturas del juego con las fotos abiertas del barrio. Uso: comparar_fotos.py imagen[:x0,y0,x1,y1 en fracciones] ..."""
import sys,numpy as np
from PIL import Image
for a in sys.argv[1:]:
    n,_,b=a.partition(':');i=Image.open(n).convert('RGB');b=tuple(float(v)*i.size[k%2] for k,v in enumerate(b.split(','))) if b else (0,0,*i.size);i=i.crop(b);i.thumbnail((700,700));p=np.asarray(i).reshape(-1,3)/255.
    m=p.max(1);c=m-p.min(1);s=c/(m+1e-6);R,G,B=p.T;h=np.where(m==R,(G-B)/(c+1e-9)%6,np.where(m==G,(B-R)/(c+1e-9)+2,(R-G)/(c+1e-9)+4))*60
    lad=(h<32)&(s>.22)&(m>.4);bl=(s<.14)&(m>.72);gr=(s<.18)&(m<=.72)&(m>=.27);az=(h>160)&(h<215)&(s>.18)&(m>.4);am=(h>=32)&(h<=60)&(s>.3)&(m>.5);t=(lad|bl|gr|az|am).sum()
    q=np.percentile(p[lad],[20,50,80],axis=0)*255
    print(n.split('/')[-1].ljust(9),'ladrillo %2.0f blanco %2.0f gris %2.0f azul-menta %2.0f amarillo %2.0f | oscuro %2.0f%% verde %2.0f%%'%(*[100*k.sum()/t for k in (lad,bl,gr,az,am)],100*(m<.27).mean(),100*((h>60)&(h<160)&(s>.2)).mean()),'| ladrillo p20/50/80',[tuple(v.astype(int)) for v in q])
