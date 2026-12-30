"""Empaca un sector (crudo/<id>.json y .bin) en dos archivos comprimidos: dist/j23/<id>.a (todo lo necesario para jugar, también en celular)
y dist/j23/<id>.b (barrotes finos, vidrios y matas, solo en computador). Precalcula los choques para que todos jueguen con los mismos.
Uso: python3 juan23/empaca.py [id ...]"""
import json,struct,gzip,sys,base64,math
import numpy as np
AQ=__file__.rsplit('/',2)[0]
def lee(id):
    D=json.load(open(f'{AQ}/crudo/{id}.json'));b=open(f'{AQ}/crudo/{id}.bin','rb').read();n=struct.unpack('<I',b[:4])[0];C=json.loads(b[4:4+n]);o=4+n
    a=lambda t,k,off:np.frombuffer(b,t,k,o+off)
    G={g['k']:dict(q=g['q'],p=a('<i2',g['v']*3,g['p']).reshape(-1,3),n=a('i1',g['v']*3,g['n']).reshape(-1,3),c=a('u1',g['v']*3,g['c']).reshape(-1,3),x=a('<u4',g['i'],g['x']).reshape(-1,3)) for g in C['g']}
    V=[dict(es=v['es'],mapa=v['mapa'],n=v['n'],p=a('<f4',v['n']*3,v['p']),no=a('<f4',v['n']*3,v['no']),c=a('<f4',v['n']*3,v['c']),u=None if v['u']<0 else a('<f4',v['n']*2,v['u']),liso=a('<u4',v['liso'][1],v['liso'][0]),foto=a('<u4',v['foto'][1],v['foto'][0]),m=a('<f4',v['m'][1]*9,v['m'][0]).reshape(-1,9)) for v in C['v']]
    return D,C,G,V,a('<i2',C['piso'][0]*C['piso'][1],C['op']).reshape(C['piso'][1],C['piso'][0])
def tris(g,m):
    x=g['x'][m];u,i=np.unique(x,return_inverse=True);return dict(q=g['q'],p=g['p'][u],n=g['n'][u],c=g['c'][u],x=i.reshape(-1,3).astype('<u4'))
def choques(D,C,G,piso):
    bx,bz=C['bx'],C['bz'];W,H=C['piso'];gx,gz=D['gx'],D['gz'];h=np.frombuffer(base64.b64decode(D['h']),'<u2').reshape(gz*2+1,gx*2+1)/100-100
    def gy(x,z):
        a=np.clip(x+gx,0,gx*2-.001);b=np.clip(z+gz,0,gz*2-.001);i=a.astype(int);j=b.astype(int);f=a-i;g=b-j;return (h[j,i]*(1-f)+h[j,i+1]*f)*(1-g)+(h[j+1,i]*(1-f)+h[j+1,i+1]*f)*g
    P=np.where(piso==-32768,-1e3,piso/200.);cel=lambda x,z:(np.clip(((z+bz)*4).astype(int),0,H-1),np.clip(((x+bx)*4).astype(int),0,W-1))
    casa=np.zeros((H,W),bool)
    for x0,x1,z0,z1,*_ in D['cols']: casa[max(0,int((z0-.125+bz)*4)):max(0,int((z1+.125+bz)*4)+1),max(0,int((x0-.125+bx)*4)):max(0,int((x1+.125+bx)*4)+1)]=1
    top=np.full((H,W),-1e3)
    for k in('mate','metal','losa'):
        if k not in G: continue
        g=G[k];x=g['x'];x=x[np.abs(g['n'][x[:,0],1])<=50];T=g['p'][x]*g['q'];y1=T[:,:,1].max(1);y0=T[:,:,1].min(1);c=T.mean(1);j,i=cel(c[:,0],c[:,2]);s=np.maximum(gy(c[:,0],c[:,2]),P[j,i])
        m=(y0<=s+.55)&(y1>=s+.45)&(y1<=s+2.1);T=T[m];y1=y1[m];L=np.max([np.hypot(T[:,a,0]-T[:,b,0],T[:,a,2]-T[:,b,2]) for a,b in((0,1),(0,2),(1,2))],0);N=np.maximum(1,np.ceil(L/.2)).astype(int)
        for q in np.unique(N):
            t=T[N==q];y=y1[N==q]
            for a in range(q+1):
                for b in range(q+1-a):
                    u,v=a/q,b/q;w=1-u-v;p=t[:,0]*u+t[:,1]*v+t[:,2]*w;ok=(np.abs(p[:,0])<bx-.01)&(np.abs(p[:,2])<bz-.01);j,i=cel(p[ok,0],p[ok,2]);np.maximum.at(top,(j,i),y[ok])
    X,Z=np.meshgrid((np.arange(W)+.5)/4-bx,(np.arange(H)+.5)/4-bz);Y=gy(X,Z);m=P>Y+.4;top[m]=np.maximum(top[m],P[m]);top[casa]=-1e3
    R=[]
    for j in range(H):
        i=0;f=top[j]
        if f.max()<-500: continue
        while i<W:
            if f[i]<-500: i+=1;continue
            e=i+1
            while e<W and abs(f[e]-f[i])<.02: e+=1
            z=j/4-bz;x0=i/4-bx;x1=e/4-bx;R.append([x0,x1,z,z+.25,min(gy(np.array(x0),np.array(z)),gy(np.array(x1),np.array(z)))-.5,f[i]]);i=e
    return np.array(R,'<f4')
class Sal:
    def __init__(s): s.b=[];s.o=0
    def __call__(s,a):
        u=np.ascontiguousarray(a).tobytes();r=[s.o,a.size];s.b.append(u);s.o+=len(u);f=-s.o%4
        if f: s.b.append(b'\0'*f);s.o+=f
        return r
    def cierra(s,cab,ruta):
        h=json.dumps(cab,separators=(',',':')).encode();h+=b' '*(-len(h)%4);d=gzip.compress(struct.pack('<I',len(h))+h+b''.join(s.b),7,mtime=0);open(ruta,'wb').write(d);return len(d)
dif=lambda a,t:np.diff(a,axis=0,prepend=np.zeros((1,)+a.shape[1:],a.dtype)).astype(t)
def grupo(s,k,g):
    # orden por zona para que el archivo comprima bien
    return dict(k=k,q=g['q'],p=s(dif(g['p'].astype(int),'<i2').T),n=s(g['n'].T),c=s(g['c'].T),x=s(dif(g['x'].reshape(-1).astype(np.int64),'<i4')))
def planta(s,v): return dict(es=v['es'],mapa=v['mapa'],n=v['n'],p=s(v['p']),no=s(v['no']),c=s(v['c']),u=None if v['u'] is None else s(v['u']),liso=s(v['liso']),foto=s(v['foto']),m=s(v['m']))
def empaca(id):
    D,C,G,V,piso=lee(id);ch=choques(D,C,G,piso);A,B=Sal(),Sal()
    for k in('casas','lejos','gradas','arboles'): D.pop(k,None)
    D['vanos']=[v for v in D['vanos'] if v[0]==3]
    m=G['metal'];T=m['p'][m['x']]*m['q'];ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)/2;gr=ar>=.018
    gb=[];gd=[]
    for k,g in G.items():
        if k=='metal': gb.append(grupo(A,k,tris(g,gr)));gd.append(grupo(B,'metal',tris(g,~gr)))
        elif k=='vidrio': gd.append(grupo(B,k,g))
        else: gb.append(grupo(A,k,g))
    alta=lambda v:v['es']=='a' or float(v['p'][1::3].max())>=1.2
    cab=dict(bx=C['bx'],bz=C['bz'],piso=[C['piso'],A(piso)],ch=A(ch),D=D,g=gb,v=[planta(A,v) for v in V if alta(v)])
    a=A.cierra(cab,f'{AQ}/dist/j23/{id}.a');b=B.cierra(dict(g=gd,v=[planta(B,v) for v in V if not alta(v)]),f'{AQ}/dist/j23/{id}.b')
    print(id,'choques',len(ch),'| metal grueso',int(gr.sum()),'de',len(gr),'| celular',sum(g['x'][1] for g in gb)//3,'tri |',round(a/1e6,1),'+',round(b/1e6,1),'MB')
if __name__=='__main__':
    import hashlib,os
    S=json.load(open(AQ+'/juan23/sectores.json'))
    for i in sys.argv[1:] or S: empaca(i)
    V={f'{i}.{e}':hashlib.sha1(open(f'{AQ}/dist/j23/{i}.{e}','rb').read()).hexdigest()[:8] for i in S for e in 'ab' if os.path.exists(f'{AQ}/dist/j23/{i}.{e}')}
    open(AQ+'/src/02yp-juan23-datos.js','w').write('/* Generado por juan23/empaca.py: sectores y huella de sus archivos */\nconst J2_SECTORES = '+json.dumps({k:dict(n=v['n']) for k,v in S.items()},ensure_ascii=False)+';\nconst J2_V = '+json.dumps(V)+';\n')
