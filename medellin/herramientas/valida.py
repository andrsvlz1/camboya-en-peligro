"""Revisa la respuesta de una ficha: valida.py juan23/05_03  → OK o la lista de errores."""
import sys,os,json
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','datos/revision')
TECHO={'teja','zinc_gris','zinc_oxidado','zinc_blanco','zinc_color','losa','obra','no_hay'};MATA={'arbol','palma','platano','matorral','cana','arbusto','pasto','no_hay'}
SUP={'asfalto','concreto','adoquin','tierra'};CAM={'escalera','rampa','anden','tierra','no_hay'};PISO={'concreto','tierra','adoquin','pasto','cancha'};LADO={'arriba','abajo','izquierda','derecha'};VEH={'carro','taxi','camioneta','bus','moto'}
def num(v,a=0,b=80): return isinstance(v,(int,float)) and not isinstance(v,bool) and a<=v<=b
def valida(t):
    D=f'{R}/{t}';E=[]
    try: r=json.load(open(D+'/revision.json'))
    except Exception as e: return None,[f'no se pudo leer revision.json: {e}']
    m=json.load(open(D+'/mapa.json'))
    if not isinstance(r,dict): return None,['debe ser un objeto JSON']
    def grupos(k,tipos,n,pre=''):
        g=r.get(k,{});visto={}
        if not isinstance(g,dict): E.append(f'{k}: debe ser un objeto');return
        for t_,l in g.items():
            if t_ not in tipos: E.append(f'{k}: tipo desconocido "{t_}"');continue
            for v in l if isinstance(l,list) else [None]:
                if not isinstance(v,int) or isinstance(v,bool) or not 1<=v<=n: E.append(f'{k}.{t_}: número fuera de la ficha: {v}');continue
                if v in visto: E.append(f'{k}: {pre}{v} está en {visto[v]} y en {t_}')
                visto[v]=t_
        f=[v for v in range(1,n+1) if v not in visto]
        if f: E.append(f'{k}: faltan {pre}{f}')
    grupos('techo',TECHO,len(m['casas']));grupos('mata',MATA,len(m['matas']),'M')
    for k,tipos,n,p in (('calle',SUP,len(m['calles']),'V'),('camino',CAM,len(m['caminos']),'P')):
        g=r.get(k,{})
        for q in range(1,n+1):
            if g.get(f'{p}{q}') not in tipos: E.append(f'{k}: {p}{q} debe ser uno de {sorted(tipos)}')
    for k in ('terraza','tanque'):
        for v in r.get(k,[]):
            if not isinstance(v,int) or not 1<=v<=len(m['casas']): E.append(f'{k}: número fuera de la ficha: {v}')
    for q in r.get('falta_casa',[]):
        if not(isinstance(q,dict) and num(q.get('x')) and num(q.get('y')) and num(q.get('ancho'),1.5,40) and num(q.get('largo'),1.5,40) and num(q.get('giro',0),-180,360) and q.get('techo') in TECHO-{'no_hay','obra'}): E.append(f'falta_casa mal: {q}')
    for q in r.get('extiende',[]):
        if not(isinstance(q,dict) and isinstance(q.get('casa'),int) and 1<=q['casa']<=len(m['casas']) and q.get('lado') in LADO and num(q.get('metros'),.8,12) and isinstance(q.get('igual'),bool)): E.append(f'extiende mal: {q}')
    for q in r.get('falta_camino',[]):
        if not(isinstance(q,dict) and isinstance(q.get('linea'),list) and len(q['linea'])>=2 and all(isinstance(p,list) and len(p)==2 and num(p[0]) and num(p[1]) for p in q['linea']) and num(q.get('ancho'),.6,6) and q.get('tipo') in CAM-{'no_hay'}): E.append(f'falta_camino mal: {q}')
    for q in r.get('falta_mata',[]):
        if not(isinstance(q,dict) and num(q.get('x')) and num(q.get('y')) and num(q.get('radio'),.4,15) and q.get('tipo') in MATA-{'no_hay'}): E.append(f'falta_mata mal: {q}')
    for q in r.get('piso',[]):
        if not(isinstance(q,dict) and q.get('tipo') in PISO and isinstance(q.get('poligono'),list) and len(q['poligono'])>=3 and all(isinstance(p,list) and len(p)==2 and num(p[0]) and num(p[1]) for p in q['poligono'])): E.append(f'piso mal: {q}')
    for q in r.get('calzada',[]):
        if not(isinstance(q,dict) and q.get('accion') in ('agregar','quitar') and isinstance(q.get('poligono'),list) and len(q['poligono'])>=3 and all(isinstance(p,list) and len(p)==2 and num(p[0]) and num(p[1]) for p in q['poligono'])): E.append(f'calzada mal: {q}')
    for q in r.get('vehiculo',[]):
        if not(isinstance(q,dict) and q.get('tipo') in VEH and num(q.get('x')) and num(q.get('y')) and num(q.get('giro',0),-180,360)): E.append(f'vehiculo mal: {q}')
    x=set(r)-{'techo','terraza','tanque','mata','calle','camino','extiende','falta_casa','falta_camino','falta_mata','piso','calzada','vehiculo','nota'}
    if x: E.append(f'campos desconocidos: {sorted(x)}')
    return r,E
if __name__=='__main__':
    _,E=valida(sys.argv[1]);print('OK' if not E else '\n'.join(E[:25]))
