"""Hoja con toda la zona: calles sobre la ortofoto, en cuatro cuadros. hoja_calles.py salida.jpg"""
import subprocess,sys,os
from PIL import Image
d=os.path.dirname(os.path.abspath(__file__));P=[]
for k,b in enumerate(((-384,-384,0,0),(0,-384,384,0),(-384,0,0,384),(0,0,384,384))): P.append(subprocess.Popen([sys.executable,d+'/ver_calles.py',f'{sys.argv[1]}.{k}.jpg',*map(str,b)]))
[p.wait() for p in P];W=Image.new('RGB',(2000,2000))
for k in range(4): W.paste(Image.open(f'{sys.argv[1]}.{k}.jpg').resize((1000,1000)),(1000*(k%2),1000*(k//2)))
W.save(sys.argv[1],quality=88)
