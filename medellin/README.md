# Medellín 3D: prototipo de la Comuna 13

Un recorrido en el navegador por la ladera de San Javier, hecho con relieve, casas, calles y árboles reales. Tiene dos zonas: **Juan XXIII**, con su estación del metrocable (es donde se empieza), y las **escaleras eléctricas**.

## Abrirlo

```bash
python3 herramientas/servidor.py 8014
```

Luego entra a http://localhost:8014. Necesita un navegador con WebGL 2.

| Acción | Tecla |
| --- | --- |
| Mover, mirar | W A S D, arrastrar el ratón |
| Correr, saltar | Shift, Espacio |
| Cambiar la hora | T |
| Menú de lugares y zonas | G |
| Subir o bajar del metrocable en una estación | E |
| Dron (Espacio sube, C baja) | F |
| Ocultar la interfaz | H |

`?zona=juan23|escaleras` elige la zona, `?hora=manana|mediodia|tarde|noche` elige la hora y `?info=1` muestra el rendimiento.

## Qué es real y qué es inventado

- **Real:** relieve (ajustado a las curvas de nivel oficiales), contorno de las casas (catastro) y su altura aproximada, calzadas con sus bordes y separadores oficiales, caminos peatonales, muros de contención, color de los techos (ortofoto de 2024), calles, trazado de las escaleras, ruta y pilonas del metrocable, y el inventario de árboles.
- **Basado en fotos y observación:** los andenes, las escalinatas, las barandas, las matas, los materiales, colores, ventanas, terrazas y techos siguen las proporciones de fotos abiertas del barrio, pero cada casa concreta no copia a la real.
- **Inventado:** el diseño de las estaciones y cabinas, el reparto de las fachadas, puertas, ventanas, balcones, murales, postes, tráfico y personas. También se añaden árboles donde la foto aérea es verde.

## Carpetas

- `web/`: el juego. `web/js/` es el código y `web/datos/` lo generado.
- `herramientas/bajar.py` y `bajar_osm.py` descargan los datos; `procesar.py` los convierte, con la geometría precisa de `precisa.py`.
- `herramientas/bajar_fotos.py`, `ladrillo.py` y `comparar_fotos.py`: fotos de referencia, textura del bloque de arcilla y comparación de colores.
- `herramientas/medir.py` mide la exactitud contra la foto aérea, los bordes de vía y las curvas de nivel.

## Ajustes calle por calle

`datos/ajustes_<zona>.json` permite afinar una calle concreta sin tocar el código:

- `calles`: `eje` (puntos x, z en metros), `ancho_zona`, `superficie` (`asfalto`, `concreto`, `adoquin`, `tierra`), `anden` (`retal` para retal de mármol) y `voladizo` (de 0 a 1, qué tan común es el segundo piso volado).
- `matas`: `[tipo, x, z, radio, cantidad]`, con `cana`, `platano`, `arbusto`, `ancha`, `cordilin`, `cinta`, `flor` o `matorral`.

Después se corre `herramientas/zona.sh <zona>`. Con `ver_calles.py` se dibujan las calles sobre la foto aérea.

## Agregar otra zona

1. Añade su centro en `ZONAS`, en `herramientas/marco.py`, y en `web/js/main.js`.
2. Ejecuta con `ZONA=nombre`: `bajar_osm.py`, luego `bajar.py` con `img`, `casas`, `edif`, `lejos`, `arboles`, `anden`, `carto` y `linea`, y al final `procesar.py prep` seguido de `img`, `mapas` y `casas`.

Los lugares del menú de la zona nueva se definen en `main.js`.

Las licencias están en [CREDITOS.md](CREDITOS.md).

## Revisión por cuadras
`fichas.py` arma una ficha por cuadra, los revisores escriben `datos/revision/<zona>/<cuadra>/revision.json`, y `herramientas/todo.sh` las reúne y regenera las dos zonas. `lotes.py 1 223` dice cuáles faltan. Cada casa se puede afinar a mano en `datos/ajustes_juan23.json`.

Para dejar una calle como la real, casa por casa: ver `METODO.md`.
