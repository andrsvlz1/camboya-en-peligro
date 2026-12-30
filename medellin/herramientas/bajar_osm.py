"""Baja de OpenStreetMap (ODbL) las vías, escaleras, cables y nombres de la zona."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from marco import *
import urllib.request,urllib.parse,json,collections,sys,time,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
B=f'{LAT0-.0105},{LON0-.0135},{LAT0+.0140},{LON0+.0215}' if ZONA=='escaleras' else f'{LAT0-.0115},{LON0-.0115},{LAT0+.0115},{LON0+.0115}'
q=f'''[out:json][timeout:50];(way["highway"]({B});way["building"]["name"]({B});nwr["name"]["leisure"]({B});nwr["name"]["amenity"]({B});nwr["name"]["tourism"]({B});way["waterway"]({B});way["aerialway"](6.235,-75.66,6.29,-75.60);node["aerialway"](6.235,-75.66,6.29,-75.60);way["railway"]({B}););out tags center geom;'''
for u in ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter']:
    try:
        r=urllib.request.Request(u,data=urllib.parse.urlencode({'data':q}).encode(),headers={'User-Agent':'generic-map-client'})
        j=json.load(urllib.request.urlopen(r,timeout=45)); break
    except Exception as e: print(u,e); time.sleep(3)
else: sys.exit('sin osm')
json.dump(j,open(CRUDO+'/osm.json','w'))
c=collections.Counter()
for e in j['elements']:
    t=e.get('tags',{}); p=e.get('geometry',[{}])[0] if 'geometry' in e else e
    c[t.get('highway')]+=1
    if t.get('conveying') or t.get('aerialway') or t.get('railway') or (t.get('name') and 'highway' not in t):
        print(e['type'],e['id'],p.get('lat'),p.get('lon'),len(e.get('geometry',[])),{k:v for k,v in t.items() if k in('name','conveying','aerialway','railway','leisure','tourism','amenity')})
print(c)
