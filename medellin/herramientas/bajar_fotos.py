"""Baja de Wikimedia Commons fotos abiertas y geolocalizadas del barrio, como referencia de las fachadas.
Guarda autor y licencia de cada una en datos/fotos/indice.json."""
import json,os,re,time,urllib.request,urllib.parse
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../datos/fotos')
def g(**p):
    err=''
    for k in range(5):
        try:
            j=json.loads(urllib.request.urlopen(urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({**p,'format':'json'}),headers={'User-Agent':'generic-map-client/1.0'}),timeout=20).read())
            if 'error' not in j: return j
            err=j['error'].get('info','')
        except Exception as e: err=str(e)
        time.sleep(1.5*(k+1))
    raise Exception('Commons: '+err)
P={}
for a,o in ((6.2480,-75.6218),(6.2656475,-75.613643),(6.2570,-75.6150)):
    for q in g(action='query',list='geosearch',gscoord=f'{a}|{o}',gsradius=900,gslimit=300,gsnamespace=6)['query']['geosearch']: P[q['pageid']]=(q['lat'],q['lon'])
I={};k=list(P)
for i in range(0,len(k),40):
    for p in g(action='query',pageids='|'.join(map(str,k[i:i+40])),prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=1280)['query']['pages'].values():
        if 'imageinfo' not in p: continue
        q=p['imageinfo'][0];m=q['extmetadata'];lic=m.get('LicenseShortName',{}).get('value','')
        if not re.match(r'CC|Public domain',lic) or 'NC' in lic or 'ND' in lic: continue
        I[p['title'][5:]]=dict(url=q.get('thumburl') or q['url'],pagina=q['descriptionurl'],autor=re.sub(r'<[^>]+>','',m.get('Artist',{}).get('value','')).strip(),licencia=lic,lat=P[p['pageid']][0],lon=P[p['pageid']][1],w=q['width'],h=q['height'])
json.dump(I,open(D+'/indice.json','w'),ensure_ascii=False,indent=1);print(len(I),'fotos')
for n,i in I.items(): print(n[:78],'|',i['licencia'],'|%.5f %.5f|'%(i['lat'],i['lon']),i['autor'][:24])
