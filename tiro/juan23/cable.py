"""Pasa el recorrido de la Línea J (medellin/capturas/cable.bin) a src/02yr-cable-datos.js.
Para rehacer cable.bin, con medellin abierto (puerto 8014), en la consola: mueve J.cable.actualizar(t) segundo a segundo, guarda la posición de
J.cable.cab[0] y las plataformas, y lo envía por POST a /cable.bin: {TT, n, L:[[x,y,z],...], est:J.cable.plataformas}."""
import json,math
AQ=__file__.rsplit('/',2)[0]
D=json.load(open(AQ+'/../medellin/capturas/cable.bin'));S=json.load(open(AQ+'/juan23/sectores.json'));P=json.load(open(AQ+'/../medellin/web/datos/juan23/lugar.json'))['pilonas']
E=D['est'];pil=[]
for x,z in P: # las mismas que dibuja medellin/web/js/cable.js; altura: la del cable en ese punto
    if z>E[0]['z']-14 or z<E[-1]['z']+14 or min(math.hypot(e['x']-x,e['z']-z) for e in E)<23: continue
    c=sorted(D['L'],key=lambda q:math.hypot(q[0]-x,q[2]-z))[:4];pil.append([x,z,round(sum(q[1] for q in c)/4,2)])
d=[];a=[0,0,0]
for q in D['L']:
    v=[round(k*100) for k in q];d+=[v[i]-a[i] for i in range(3)];a=v
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
open(AQ+'/src/02yr-cable-datos.js','w').write('/* Generado por juan23/cable.py: Línea J, posición de una cabina cada segundo (cm, diferencias), pilonas [x, z, alto] y estaciones */\n'
 +f"const CAB_D = {{ vuelta: {round(D['TT'],3)}, n: {D['n']}, pil: {J(pil)}, est: {J([[e['n'],round(e['x'],2),round(e['y'],2),round(e['z'],2),round(e['ang'],4),e['w0'],e['w1'],e['l0'],e['l1']] for e in E])},\n  sec: {J({k:[*v['c'],v['base']] for k,v in S.items()})},\n  p: {J(d)} }};\n")
print(len(d)//3,'puntos',len(pil),'pilonas')
