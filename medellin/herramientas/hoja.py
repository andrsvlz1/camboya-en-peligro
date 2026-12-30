"""Junta capturas en una hoja para revisarlas: hoja.py salida.jpg a1 a2 ..."""
import sys,os
from PIL import Image
d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../capturas');n=sys.argv[2:];I=[Image.open(f'{d}/{x}.jpg').resize((960,540)) for x in n]
S=Image.new('RGB',(1920,540*((len(I)+1)//2)))
for k,i in enumerate(I): S.paste(i,(960*(k%2),540*(k//2)))
S.save(sys.argv[1],quality=88)
