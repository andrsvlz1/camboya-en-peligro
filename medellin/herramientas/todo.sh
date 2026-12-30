#!/bin/zsh
# Aplica las revisiones y regenera las dos zonas a la vez
cd "${0:A:h}/.."; for z in juan23 escaleras; do (export ZONA=$z; python3 herramientas/recoge.py|cut -c1-90; for k in mapas casas; do python3 herramientas/procesar.py $k 2>&1|grep "Trace\|rror:\|exteriores\|nivel de su\|sin casa\|revisión"& done; wait; python3 herramientas/calle_limpia.py)& done; wait
