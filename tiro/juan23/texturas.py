"""Lleva las texturas de nuestro juego (bloque, asfalto, concreto) a assets/tex/ del motor de disparos."""
import numpy as np,os
from PIL import Image
AQ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));T=AQ+'/../medellin/web/texturas/'
li=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4);sr=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.clip(v,0,1)**(1/2.4)-.055)
def ab(n,s=1024): return li(np.asarray(Image.open(T+n+'.webp').convert('RGB').resize((s,s),Image.LANCZOS))/255.)
def sale(k,c,nor=None,ru=.88):
    d=f'{AQ}/assets/tex/{k}';os.makedirs(d,exist_ok=True);im=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1'))
    im(sr(np.clip(c,0,1))).save(d+'/map.webp',quality=88)
    (Image.open(T+nor+'.webp').convert('RGB').resize((1024,1024),Image.LANCZOS) if nor else Image.new('RGB',(64,64),(128,128,255))).save(d+'/normal.webp',quality=88)
    Image.new('RGB',(64,64),(int(ru*255),)*3).save(d+'/rough.webp')
b=ab('bloque');g=b.mean(2,keepdims=True);sale('bloque',b*1.1,'bloqueN')
sale('bloquep',np.repeat(.6+.4*np.clip(g/.26,0,1.7),3,2)*.93,'bloqueN',.82)
r=ab('concrete_wall_004').mean(2,keepdims=True);print('bloque',b.mean((0,1)).round(3),'pared',r.mean().round(3));sale('revoque',np.repeat(.66+r*.68,3,2),None,.86)
c=ab('concrete_pavement_02');print('pavimento',c.mean((0,1)).round(3));sale('pavimento',c,'concrete_pavement_02N',.92)
a=ab('asphalt_02');print('asfalto',a.mean((0,1)).round(3));sale('asfalto',a,'asphalt_02N',.93)
t=li(np.asarray(Image.open(AQ+'/assets/tex/rooftiles/map.webp').convert('RGB'))/255.).mean(2,keepdims=True);d=AQ+'/assets/tex/tejagris';os.makedirs(d,exist_ok=True)
Image.fromarray((sr(np.repeat(np.clip(t/t.mean()*.8,0,1),3,2))*255).astype('u1')).save(d+'/map.webp',quality=88)
for k in('normal','rough'): Image.open(f'{AQ}/assets/tex/rooftiles/{k}.webp').save(f'{d}/{k}.webp')
# vía gastada: grietas suaves sobre grano fino; piso de tierra y cemento sin baldosas
A=AQ+'/assets/tex/asphalt/map.webp';g1=li(np.asarray(Image.open(A).convert('RGB').resize((1024,1024)))/255.).mean(2,keepdims=True);g2=a.mean(2,keepdims=True)
v=(.42*g1/g1.mean()+.58*g2/g2.mean())*.175;sale('via',np.concatenate([v*1.02,v*1.0,v*.95],2),'asphalt_02N',.93)
f=ab('concrete_floor_02');f=f.mean(2,keepdims=True)/f.mean();sale('cemento',np.concatenate([f*.30,f*.285,f*.255],2),None,.92)
