"""Reúne las revisiones de todas las cuadras en datos/revision_<zona>.json, en coordenadas del juego.
Descarta lo que no pasa la validación o contradice lo medido, y dice cuánto."""
import sys,os,json,math,pickle,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
from valida import valida
from shapely.geometry import Polygon,LineString,Point,box
from shapely.strtree import STRtree
q=pickle.load(open(CRUDO+'/prep.pkl','rb'));calle,CS=q[2],q[6];V=[LineString([p[:2] for p in v['p']]) for v in q[1] if len(v['p'])>1];TV=STRtree(V);TC=STRtree([c[0] for c in CS])
D=f'{RAIZ}/datos/revision/{ZONA}';I=json.load(open(D+'/indice.json'));cta=collections.Counter();mal=collections.Counter();notas=[]
O=dict(casas={},mata={},extiende=[],falta_casa=[],camino=[],falta_camino=[],falta_mata=[],piso=[],calzada=[],calle=[],vehiculo=[])
for t,*_ in I:
    if not os.path.exists(f'{D}/{t}/revision.json'): mal['sin revisar']+=1;continue
    r,E=valida(f'{ZONA}/{t}')
    if r is None or len(E)>6: mal['ficha con errores']+=1;notas.append([t,E[:3]]);continue
    cta['fichas']+=1;m=json.load(open(f'{D}/{t}/mapa.json'));ox,oz=m['o'];g=lambda p:[round(p[0]+ox,2),round(p[1]+oz,2)];n=len(m['casas']);casa=lambda v:isinstance(v,int) and 1<=v<=n
    for te,l in r.get('techo',{}).items():
        for v in l:
            if casa(v):
                i=m['casas'][v-1][0]
                if te=='no_hay' and CS[i][0].area>90: mal['casa grande dada por inexistente']+=1;continue
                O['casas'][i]=dict(techo=te);cta['techos '+te]+=1
    for k in ('terraza','tanque'):
        for v in r.get(k,[]):
            if casa(v) and m['casas'][v-1][0] in O['casas']: O['casas'][m['casas'][v-1][0]][k]=1;cta[k]+=1
    for te,l in r.get('mata',{}).items():
        for v in l:
            if isinstance(v,int) and 1<=v<=len(m['matas']): O['mata'][m['matas'][v-1][0]]=te;cta['mata '+te]+=1
    for e in r.get('extiende',[]):
        try: O['extiende'].append([m['casas'][e['casa']-1][0],e['lado'],float(e['metros']),bool(e['igual']),e.get('techo','')]);cta['frentes']+=1
        except Exception: mal['extiende']+=1
    for e in r.get('falta_casa',[]):
        try:
            x,z=g((e['x'],e['y']));p=Point(x,z);b=box(x-e['ancho']/2,z-e['largo']/2,x+e['ancho']/2,z+e['largo']/2)
            ya=sum(CS[i][0].intersection(b).area for i in TC.query(b))/b.area;via=calle.intersection(b).area/b.area
            if min(e['ancho'],e['largo'])<2 or ya>.5 or via>.35: mal['casa nueva encimada']+=1;continue
            c=[CS[i][1] for i in TC.query(p.buffer(9))];h=max(2.8,min(8.5,sorted(c)[len(c)//2]*.75)) if c else 3.2   # sin dato oficial: algo menos que sus vecinas
            O['falta_casa'].append([x,z,e['ancho'],e['largo'],e.get('giro',0),e['techo'],round(h,1)]);cta['casas nuevas']+=1
        except Exception: mal['falta_casa']+=1
    for i,(k,*c) in enumerate(m['caminos'],1):
        if r.get('camino',{}).get(f'P{i}'): O['camino'].append([*c,r['camino'][f'P{i}']]);cta['camino '+r['camino'][f'P{i}']]+=1
    for i,c in enumerate(m['calles'],1):
        if r.get('calle',{}).get(f'V{i}'): O['calle'].append([*c,r['calle'][f'V{i}']]);cta['calle '+r['calle'][f'V{i}']]+=1
    for e in r.get('falta_camino',[]):
        try:
            l=LineString([g(p) for p in e['linea']]);k=l.buffer(e['ancho']/2,cap_style=2);tapa=sum(CS[i][0].intersection(k).area for i in TC.query(k))/k.area;via=calle.intersection(l).length/l.length
            if l.length<2.5 or tapa>.4 or via>.6: mal['camino nuevo sobre casas o vía']+=1;continue
            O['falta_camino'].append([[list(p) for p in l.coords],e['ancho'],e['tipo']]);cta['caminos nuevos']+=1
        except Exception: mal['falta_camino']+=1
    for e in r.get('falta_mata',[]):
        try: x,z=g((e['x'],e['y']));O['falta_mata'].append([e['tipo'],x,z,e['radio']]);cta['matas nuevas']+=1
        except Exception: mal['falta_mata']+=1
    for e in r.get('piso',[]):
        try:
            p=Polygon([g(c) for c in e['poligono']]).buffer(0)
            if p.area<6: raise ValueError
            O['piso'].append([e['tipo'],[list(c) for c in (max(p.geoms,key=lambda k:k.area) if hasattr(p,'geoms') else p).exterior.coords]]);cta['pisos']+=1
        except Exception: mal['piso']+=1
    for e in r.get('calzada',[]):
        try:
            p=Polygon([g(c) for c in e['poligono']]).buffer(0);casa_=sum(CS[i][0].intersection(p).area for i in TC.query(p))/p.area
            # quitar no puede cortar una vía: si el eje pasa por ahí, se ignora
            if e['accion']=='quitar' and any(V[i].intersection(p).length>1.2 for i in TV.query(p)): mal['quitar calzada sobre un eje']+=1;continue
            if e['accion']=='agregar' and (casa_>.25 or p.area>450 or calle.distance(p)>1.5): mal['calzada nueva sobre casas o suelta']+=1;continue
            O['calzada'].append([e['accion'],[list(c) for c in p.exterior.coords]]);cta['calzada '+e['accion']]+=1
        except Exception: mal['calzada']+=1
    for e in r.get('vehiculo',[]):
        try: x,z=g((e['x'],e['y']));O['vehiculo'].append([e['tipo'],x,z,e.get('giro',0),None]);cta['vehículos']+=1
        except Exception: mal['vehiculo']+=1
    if r.get('nota'): notas.append([t,r['nota']])
json.dump(O,open(f'{RAIZ}/datos/revision_{ZONA}.json','w'),ensure_ascii=False,separators=(',',':'));json.dump(notas,open(f'{D}/notas.json','w'),ensure_ascii=False,indent=0)
print(ZONA,'de',len(I),dict(cta));print('  descartado',dict(mal),'; notas',len(notas))
