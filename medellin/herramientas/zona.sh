#!/bin/zsh
# Regenera una zona completa: zona.sh juan23|escaleras [rapido]
cd "${0:A:h}/.."; export ZONA=$1
python3 herramientas/procesar.py prep 2>&1 | grep "calles \|calzadas\|Trace\|Error" | cut -c1-190
for k in mapas casas; do ( python3 herramientas/procesar.py $k 2>&1 | grep "Trace\|Error\|vanos" ) & done; wait
