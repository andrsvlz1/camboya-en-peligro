"""Arma pub/ para compartir: juego reducido, comprimido y sin los restos del juego original. python3 publica.py"""
import os,shutil,subprocess,gzip,glob
A=os.path.dirname(os.path.abspath(__file__));os.chdir(A)
r=subprocess.run(['python3','build.py'],capture_output=True,text=True,env={k:v for k,v in os.environ.items() if k!='RIPOSTE_LISIBLE'});print([l for l in r.stdout.split('\n') if 'réduction' in l or 'syntaxe' in l],r.stderr[-300:]);r.check_returncode()
T=A+'/pub_nuevo';shutil.rmtree(T,ignore_errors=True);os.makedirs(T)
for d in('tex','sfx','maps','icons'): shutil.copytree('dist/'+d,T+'/'+d)
os.makedirs(T+'/j23');[shutil.copy(f,T+'/j23/') for f in glob.glob('dist/j23/*') if f.endswith(('.a','.b','.webp'))]
shutil.copy('dist/riposte-frontline.html',T+'/index.html')
for f in('favicon.ico','manifest.webmanifest','sw.js','version.json'): shutil.copy('dist/'+f,T+'/'+f)
if __import__('os').path.exists('apk/camboya-en-peligro.apk'):  # sin APK armada, el juego se publica igual
    shutil.copy('apk/camboya-en-peligro.apk',T+'/camboya.apk')
open(T+'/robots.txt','w').write('User-agent: *\nDisallow: /\n')
open(T+'/licencias.txt','w').write('Juan XXIII está basado en Riposte: Frontline, de BenDBS\nhttps://github.com/BenDBSS/Riposte-Frontline-Source\n\n'+open('LICENSE').read()+'\n\n'+open('NOTICE.md').read())
for f in glob.glob(T+'/**/*',recursive=True):
    if f.endswith(('.js','.html','.json','.webmanifest','.txt')) and os.path.getsize(f)>2000: open(f+'.gz','wb').write(gzip.compress(open(f,'rb').read(),7))
V=A+'/pub'
if os.path.isdir(V): shutil.rmtree(A+'/pub_viejo',ignore_errors=True);os.rename(V,A+'/pub_viejo')
os.rename(T,V);print('pub',round(sum(os.path.getsize(f) for f in glob.glob(V+'/**/*',recursive=True) if os.path.isfile(f))/1e6),'MB; página',os.path.getsize(V+'/index.html.gz')//1024,'kB')
