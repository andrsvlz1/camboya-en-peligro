# Método para dejar una calle como la real

La idea: **medir con datos oficiales, mirar casa por casa, describir en palabras cortas y dejar que una prueba diga si quedó bien.** Una calle a la vez.

## 1. Preparar
1. Se consigue el enlace de Google Maps de la calle.
2. Se agrega la calle a `datos/ajustes_<zona>.json`, en `calles`: `nombre`, `eje` (puntos x,z por el centro), `superficie`, `anden`, `barandas`, `muros`.
3. `ZONA=juan23 python3 herramientas/calle.py "Carrera 99cc" 12` deja en `datos/calles/<calle>/`:
   - `plano.jpg`: foto aérea con las casas numeradas. **Verde** = copiada, **amarillo** = solo color, **rojo** = inventada.
   - `calle.json`: puntos cada 12 m con su enlace a cada lado, y cada casa con ancho, altura, pisos y pared.

## 2. Mirar
Se abre cada punto **de frente**, izquierda y derecha. Nunca solo a lo largo: a lo largo, las casas se confunden de lugar.
Se empareja cada fachada con su número por el orden en la calle, el techo del plano y la posición en la vista. Se anota qué falta y qué sobra.
Street View solo se mira: no se copian imágenes, no se mide sobre él y no se recorre en masa.

## 3. Describir
Una entrada por casa en `casas`. Izquierda y derecha son las de quien mira la casa de frente:
```json
{"c":[-54.6,97.8], "niveles":2, "alto":5.4, "nivel":0,
 "pisos":[[1,"#e9e6de"],[1,"#b9d6b0"]],
 "fachadas":[{"p":[-52.3,97.1],
   "dibujo":[["ventana",0.25,0,1.4],["puerta",0.62,0],["ventana",0.5,1]],
   "escalera":["der",0.88],
   "antejardin":{"d":3,"h":0.9,"col":"#8f8a74","reja":false,"paso":0.9}}]}
```
- `c` y `p` salen de `calle.json`.
- `niveles` y `alto`: pisos que se ven desde la calle y metros que suman.
- `nivel`: solo si la casa arranca al nivel de la calle y el terreno cae detrás.
- `pisos`: material y color de abajo hacia arriba. 0 bloque, 1 pintura, 2 revoque, 3 bloque gris, 4 pintura sobre bloque.
- `dibujo`: qué, lugar de 0 a 1, piso (0 = primero), ancho, alto. Hay `puerta`, `puerta_reja`, `puerta_alta`, `ventana`, `reja`, `balcon`, `garaje`.
- `escalera`: lado donde arranca y lugar de la puerta de arriba.
- Aparte: `nuevas` (casas que faltan), `quitar`, `matorrales`, `matas`, `vehiculos`, `postes`, `explanadas`.

## 4. Aplicar
`ZONA=juan23 python3 herramientas/procesar.py casas` (y `mapas` si cambió el suelo o el eje).

## 5. Comprobar
En la consola del juego: `await J.calle('Carrera_99cc')`. Camina la calle en ambos sentidos, sube cada escalera exterior y guarda una foto por punto y lado en `capturas/`.
`python3 herramientas/calle_limpia.py` busca estorbos dentro de la vía.

## La calle está lista cuando
- [ ] El plano no tiene rojos en las casas que se ven desde la vía.
- [ ] Cada vista de frente coincide con la real en orden, pisos, color, puertas y escaleras.
- [ ] `subir` y `bajar` dan `true`, y `fallan` queda vacío.
- [ ] `calle_limpia.py` da total 0.
- [ ] Lo estimado (alturas, matorrales, casas tapadas) quedó dicho.

## Todo el barrio de una vez
`herramientas/todo.sh` aplica las reglas a todas las casas y `ZONA=juan23 python3 herramientas/barrio.py` califica cada calle de 0 a 100 en `datos/calles/barrio_<zona>.json` y `.jpg` (verde 90 o más, amarillo 70, rojo menos).
La nota mide **orden** (paso libre, casas a nivel, puertas, saltos en el piso), no parecido con la realidad: eso solo lo da la revisión casa por casa de arriba.
