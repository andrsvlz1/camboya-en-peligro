"""Pinta una o varias revisiones sobre la foto para comprobarlas: ver_revision.py salida.jpg ficha [ficha...]"""
import sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image,ImageDraw,ImageFont
from valida import valida,R
F=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',20);K=16
COL=dict(teja='#ff7a1a',zinc_gris='#9aa3ad',zinc_oxidado='#a0522d',zinc_blanco='#ffffff',zinc_color='#ff2d6f',losa='#ffd400',obra='#b400ff',no_hay='#000000',arbol='#0a7d1a',palma='#00c2a8',platano='#9bff00',matorral='#3ddc3d',cana='#c8d84a',arbusto='#7fbf7f',pasto='#c9f7b0',carro='#00e5ff',taxi='#ffe600',camioneta='#00a2ff',bus='#ff9d00',moto='#ff00c8')
T=[]
for t in sys.argv[2:]:
    r,E=valida(t);D=f'{R}/{t}';im=Image.open(D+'/plano.jpg').convert('RGB');d=ImageDraw.Draw(im,'RGBA');m=json.load(open(D+'/mapa.json'));o=m['o'];k=lambda x,z:((x-o[0])*K,(z-o[1])*K)
    pt=lambda q,c,s=13:d.ellipse([q[0]-s,q[1]-s+22,q[0]+s,q[1]+s+22],fill=c,outline='black',width=2)
    for g,l,s in (('techo','casas',13),('mata','matas',9)):
        for tipo,v in r.get(g,{}).items():
            for n in v: pt(k(*m[l][n-1][1:]),COL.get(tipo,'red'),s)
    for q in r.get('extiende',[]):
        x,y=k(*m['casas'][q['casa']-1][1:]);dx,dy=dict(izquierda=(-1,0),derecha=(1,0),arriba=(0,-1),abajo=(0,1))[q['lado']];d.line([x,y,x+dx*70,y+dy*70],fill='#00ff00' if q['igual'] else '#ff3b3b',width=7);d.text((x+dx*75,y+dy*75),f"{q['metros']}",font=F,fill='white',stroke_width=3,stroke_fill='black',anchor='mm')
    for q in r.get('falta_casa',[]): x,y=q['x']*K,q['y']*K;d.rectangle([x-q['ancho']*8,y-q['largo']*8,x+q['ancho']*8,y+q['largo']*8],outline='#00ffff',width=6)
    for q in r.get('falta_camino',[]): d.line([(a*K,b*K) for a,b in q['linea']],fill='#ff9d00',width=max(6,int(q['ancho']*K)))
    for q in r.get('falta_mata',[]): x,y,s=q['x']*K,q['y']*K,q['radio']*K;d.ellipse([x-s,y-s,x+s,y+s],outline=COL[q['tipo']],width=5)
    for q in r.get('piso',[]): d.polygon([(a*K,b*K) for a,b in q['poligono']],outline='#ffffff',fill=dict(concreto=(200,200,200,70),tierra=(170,100,30,90),adoquin=(255,120,60,80),pasto=(80,255,80,80),cancha=(0,120,255,90))[q['tipo']])
    for q in r.get('vehiculo',[]): pt((q['x']*K,q['y']*K-22),COL[q['tipo']],8)
    d.text((640,30),f"{t}  errores {len(E)}  calles {list(r.get('calle',{}).values())} caminos {list(r.get('camino',{}).values())}",font=F,fill='yellow',stroke_width=4,stroke_fill='black',anchor='mm');T.append(im.resize((900,900)))
c=min(2,len(T));f=(len(T)+c-1)//c;S=Image.new('RGB',(900*c,900*f))
for i,t in enumerate(T): S.paste(t,((i%c)*900,(i//c)*900))
S.save(sys.argv[1],quality=85)
