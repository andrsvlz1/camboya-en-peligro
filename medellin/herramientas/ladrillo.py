"""Textura propia de bloque hueco de arcilla (30x20 cm), con colores medidos en fotos abiertas de la Comuna 13.
Una baldosa cubre 2,4 x 2,4 m y se repite sin costuras."""
import numpy as np,os
from PIL import Image
from scipy import ndimage as nd
N=1024;M=2.4;rs=np.random.RandomState(13);S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../web/texturas')
def ruido(e,semilla,ax=1.):
    r=np.random.RandomState(semilla).randn(N,N);f=np.fft.fftfreq(N)*N;k=np.hypot(f[None]*ax,f[:,None]);F=np.fft.fft2(r)*np.where(k>0,1/np.maximum(k,1)**e,0);r=np.fft.ifft2(F).real;return (r-r.mean())/r.std()
filas=12;y=(np.arange(N)+.5)/N*filas;fila=y.astype(int);fy=(y-fila)*M/filas          # metros dentro de la hilada
x=(np.arange(N)+.5)/N*M;G1,G2,G3=ruido(1.2,1),ruido(1.6,2),ruido(.7,3)
col=np.zeros((N,N,3));alt=np.zeros((N,N));junta=np.zeros((N,N))
TON=np.array([(150,92,68),(172,108,80),(186,118,89),(194,127,98),(203,138,108),(214,154,126),(166,96,66)])/255.;PES=[.10,.18,.25,.22,.14,.06,.05]
for f in range(filas):
    n=8;an=rs.uniform(.93,1.07,n);an=an/an.sum()*M;b=np.concatenate([[0],np.cumsum(an)])+rs.uniform(0,.3)+(f%2)*.15;r=np.where(fila==f)[0]
    for k in range(-2,n+1):
        i=k%n;x0=b[i]+(k-i)//n*M;x1=x0+an[i];d0=x-x0;c=np.where((x>=x0)&(x<x1))[0]
        if not len(c): continue
        t=TON[rs.choice(len(TON),p=PES)]*rs.uniform(.95,1.05);g=rs.uniform(.0,.010,4);R,C=np.ix_(r,c);yy=fy[r][:,None];xx=(x[c]-x0)[None]
        bor=np.minimum(np.minimum(xx-g[0],an[i]-g[1]-xx),np.minimum(yy-g[2],M/filas-g[3]-yy))-.0055+G3[R,C]*.0016
        m=np.clip(bor/.004,0,1);est=np.sin(yy/.0225*2*np.pi)*.5+.5   # estrías horizontales del bloque extruido
        T=t[None,None]*(1+.045*G1[R,C]+.05*(est-.5))[...,None]
        q=np.clip(G2[R,C]*.6-rs.uniform(.5,1.6),0,1)[...,None];T=T*(1-.30*q)
        cal=np.clip(G1[R,C]*.5-1.0+rs.uniform(-.4,.5),0,.5)[...,None];T=T*(1-cal)+np.array([.86,.76,.69])*cal
        mor=np.array([.63,.585,.53])*(1+.07*G3[R,C])[...,None]
        col[R,C]=T*m[...,None]+mor*(1-m[...,None]);alt[R,C]=m*(1+.10*est)+.05*G3[R,C];junta[R,C]=1-m
# mortero regado sobre los bloques
reb=np.clip(nd.gaussian_filter(junta,5,mode='wrap')*1.7+G2*.20-.44,0,.8)[...,None];col=col*(1-reb)+np.array([.66,.61,.555])*reb
col=np.clip(col,0,1);Image.fromarray((col*255).astype('u1')).save(S+'/bloque.webp',quality=90)
a=nd.gaussian_filter(alt,.8,mode='wrap');gx=(np.roll(a,-1,1)-np.roll(a,1,1))*1.6;gy=(np.roll(a,1,0)-np.roll(a,-1,0))*1.6;n=np.stack([-gx,-gy,np.ones_like(a)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
Image.fromarray(((n*.5+.5)*255).astype('u1')).save(S+'/bloqueN.webp',quality=92)
print('promedio sRGB',(col.reshape(-1,3).mean(0)*255).astype(int))
