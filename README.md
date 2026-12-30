# Camboya en peligro

Juego de disparos en el navegador ambientado en el barrio Juan XXIII (Comuna 13, Medellín), con partidas en línea y aplicación para Android.

| Carpeta | Qué es |
|---|---|
| `tiro/` | El juego. Derivado de Riposte: Frontline (ver `tiro/LICENSE` y `tiro/NOTICE.md`) |
| `tiro/juan23/` | Generador del mapa y guía (`LEEME.md`) |
| `tiro/apk/` | Aplicación de Android |
| `medellin/` | Recorrido 3D del barrio y programas que procesan los datos (`README.md`, `METODO.md`, `CREDITOS.md`) |

## Jugar en este computador
```bash
cd tiro
python3 publica.py
python3 servidor.py 8020 pub
```
Abre http://localhost:8020. Necesita Python 3 con `aiohttp`. Para abrirlo al wifi, agrega `wifi` al final del último comando.

## Qué no está en el repositorio
- `tiro/apk/firma.jks` y `firma.clave`: la firma privada de la APK. Guarda una copia aparte: sin ella no se pueden publicar actualizaciones de la aplicación ya instalada.
- Datos crudos del barrio: se bajan con los programas de `medellin/herramientas/`.
- `ref/`: copias de los proyectos originales usados como referencia.
- `tiro/assets/anim/clips.bin` y `clips.json`: animaciones hechas a partir de Mixamo (Adobe). Sus condiciones permiten usarlas dentro de un juego, no repartirlas sueltas. Hay que prepararlas con una cuenta propia (`tiro/tools/dev/anim/cuire.mjs`); sin ellas el juego se arma, pero los soldados quedan sin esas animaciones.

## Licencias
Este repositorio mezcla materiales con licencias distintas; no hay una sola que cubra todo.
- **Código del juego:** derivado de [Riposte: Frontline](https://github.com/BenDBSS/Riposte-Frontline-Source), de BenDBSS, MIT, con excepciones descritas en `tiro/NOTICE.md`.
- **Recorrido 3D:** inspirado en [Bogotown](https://github.com/juliannunezbarrero/bogotown), de Julián Núñez, MIT. Modelos y texturas con su autor en `medellin/CREDITOS.md`.
- **Calles y nombres:** © colaboradores de OpenStreetMap, ODbL 1.0.
- **Ortofoto y cartografía:** GeoMedellín, Distrito de Medellín. La ortofoto es CC BY-SA 4.0; la licencia de otras capas (terreno 2024, catastro, curvas, edificaciones, arbolado) está **sin confirmar**. Consúltala con la fuente antes de reutilizarlas.
- **Fachadas:** interpretación hecha por código; no son un registro exacto de las casas ni reproducen imágenes de Google.
