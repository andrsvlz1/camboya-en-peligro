"""Reparto de fichas: lotes.py arma → datos/revision/lotes.json (2 cuadras vecinas por lote) · lotes.py a b → estado de los lotes a..b"""
import sys,os,json,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from valida import valida,R
F=R+'/lotes.json'
if sys.argv[1]=='arma':
    P=[]
    for z in ('juan23','escaleras'):
        for t,*n in json.load(open(f'{R}/{z}/indice.json')): i,j=map(int,t.split('_'));P.append((math.hypot(i-7.5,j-7.5)+(0 if z=='juan23' else .3),z,i,j))
    P.sort();L=[];libre={(z,i,j) for _,z,i,j in P}
    for _,z,i,j in P:
        if (z,i,j) not in libre: continue
        libre.discard((z,i,j));v=next(((z,i+a,j+b) for a,b in ((0,1),(1,0),(0,-1),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)) if (z,i+a,j+b) in libre),None)
        l=[f'{z}/{i:02d}_{j:02d}']
        if v: libre.discard(v);l.append(f'{v[0]}/{v[1]:02d}_{v[2]:02d}')
        L.append(l)
    so=[l for l in L if len(l)==1];L=[l for l in L if len(l)==2]
    while so: L.append([so.pop()[0]]+([so.pop()[0]] if so else []))
    json.dump(L,open(F,'w'));print(len(L),'lotes',sum(map(len,L)),'fichas')
else:
    L=json.load(open(F));a,b=int(sys.argv[1]),int(sys.argv[2]);ok=0
    for n in range(a,min(b,len(L))+1):
        m=[t for t in L[n-1] if valida(t)[1]]
        if m: print(f'lote {n}: falta',' '.join(m))
        else: ok+=1
    print(f'listos {ok} de {min(b,len(L))-a+1}')
