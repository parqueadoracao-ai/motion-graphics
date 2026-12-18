#!/usr/bin/env bash
# Renderiza a vinheta Jornal da Assembleia de uma edição (13h30 ou 19h) no padrão de qualidade:
# quadros PNG sem perda -> H.264 CRF 12 (tune grain, aq-mode 3) + trilha original em AAC.
# Uso: bash scripts/render-jornal-assembleia.sh 13h30   (ou 19h); variante: ... 13h30 Vidro
set -euo pipefail
ED="${1:?informe a edição: 13h30 ou 19h}"
VAR="${2:-}" # opcional: Vidro
SUF="${VAR:+-$(echo "$VAR" | tr A-Z a-z)}"
SEQ="out/jornal-assembleia-$ED$SUF-seq"
BROWSER=()
[ -x /opt/pw-browsers/chromium_headless_shell ] && BROWSER=(--browser-executable=/opt/pw-browsers/chromium_headless_shell)
rm -rf "$SEQ"
npx remotion render "JornalAssembleia$ED$VAR" "$SEQ" --sequence --image-format=png "${BROWSER[@]}" --log=error
ffmpeg -v error -y -framerate 30 -i "$SEQ/element-%03d.png" -i public/jornal-assembleia/trilha.m4a \
  -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 12 -tune grain -x264-params aq-mode=3:deblock=-2,-2 \
  -pix_fmt yuv420p -c:a aac -b:a 320k -shortest -movflags +faststart "out/jornal-assembleia-$ED$SUF.mp4"
cp "$SEQ/element-443.png" "out/jornal-assembleia-$ED$SUF-quadro-final.png"
rm -rf "$SEQ"
echo "ok out/jornal-assembleia-$ED$SUF.mp4"
