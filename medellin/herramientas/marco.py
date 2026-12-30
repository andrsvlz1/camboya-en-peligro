"""Marco local: metros, origen en el centro de cada zona (variable de entorno ZONA).
x crece al este, z crece al sur, y es la cota menos COTA0."""
import math,os
ZONAS=dict(escaleras=(6.2480,-75.6218,1500.0,'crudo',''),juan23=(6.2656475,-75.613643,1500.0,'crudo_juan23','juan23'))
ZONA=os.environ.get('ZONA','escaleras')
LAT0,LON0,COTA0,_CRU,_SAL=ZONAS[ZONA]
MLAT=110576.0; MLON=111320*math.cos(math.radians(LAT0))*1.0006
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
CRUDO=os.path.join(RAIZ,'datos',_CRU)
SALIDA=os.path.join(RAIZ,'web/datos',_SAL)
for _d in (CRUDO,SALIDA): os.makedirs(_d,exist_ok=True)
def xz(lon,lat): return (lon-LON0)*MLON,-(lat-LAT0)*MLAT
def lonlat(x,z): return LON0+x/MLON,LAT0-z/MLAT
def caja(x0,z0,x1,z1):
    a=lonlat(x0,z1); b=lonlat(x1,z0); return f'{a[0]:.8f},{a[1]:.8f},{b[0]:.8f},{b[1]:.8f}'
