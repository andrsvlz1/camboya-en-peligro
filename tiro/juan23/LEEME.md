# Camboya en peligro · mapa Juan XXIII
Base: https://github.com/BenDBSS/Riposte-Frontline-Source v5.6.0 (código MIT). Nombre, logo, íconos, música y sonido de acierto ya son propios; las animaciones de soldados son de Mixamo (se pueden usar dentro del juego, no repartir aparte).
- Armar para compartir: `python3 publica.py` → `pub/`. Servir página y salas: `python3 servidor.py 8022` (relevo propio, no guarda IP).
- Español: `i18n/es.txt` (francés ⇒ español); ocupa el lugar del inglés.

Sectores: `juan23/sectores.json` (nombre y centro). Para rehacer o agregar uno (`<id>`):
1. `python3 juan23/genera.py <id>` escribe `crudo/<id>.json` y su `base`.
2. `medellin` (puerto 8014), consola: `(await import('/js/exportar.js')).exportar(J,{cx,cz,base,nombre:'<id>'})` guarda `medellin/capturas/<id>.bin` → mover a `crudo/`.
3. `python3 juan23/empaca.py <id>` → `dist/j23/<id>.a` (todo lo necesario, celular) y `.b` (detalle para computador), y `src/02yp`.
4. Agregarlo a `MAPS` (`src/02-map.js`), foto en `assets/maps/<id>.webp`, y `python3 publica.py`.
Bases y rutas: `j2Bases` (`src/02yq-juan23.js`). En `s99cc` el jugador siempre sale en el punto de Street View (`yo`). Pruebas: `dist/vistas.js` (`todo`, `simula`, `dron`).

Metrocable: `src/02ys-cable.js` (cables, cabinas, ascensor y viaje) con el recorrido de `src/02yr-cable-datos.js`, que sale de `juan23/cable.py`. Un sector nuevo toma su `c` y `base` de `sectores.json`: correr `cable.py` después de agregarlo.

## Publicar por Cloudflare (túnel gratuito)
1. `python3 servidor.py 8020 pub wifi` (sin `wifi` solo abre en este computador).
2. `cloudflared tunnel --config /dev/null --no-autoupdate --protocol http2 --url http://127.0.0.1:8020`
3. La dirección puede tardar varios minutos en existir: no cerrar el túnel antes. Consultar con `dig <dirección> @1.1.1.1`, no con el navegador, para que el Mac no guarde el «no existe».
4. `apk/arma.sh https://<dirección>/`, subir `versionCode` en el manifiesto y copiar la APK a `pub/camboya.apk`.
La dirección cambia cada vez que se abre un túnel nuevo, y Cloudflare puede darlo de baja sin aviso.
Si tras unos 5 minutos la dirección no existe, abrir otro túnel en paralelo y usar el primero que se active (el 30-12-2026 uno no apareció en 9 minutos y el siguiente tardó 2). Si el wifi del Mac se corta, el túnel se reconecta solo, pero a veces Cloudflare lo borra.
