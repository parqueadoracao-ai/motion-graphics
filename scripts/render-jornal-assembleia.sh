#!/usr/bin/env bash
# Renderiza a vinheta Jornal da Assembleia de uma edição (13h30 ou 19h) no padrão de qualidade:
# quadros PNG sem perda -> H.264 CRF 12 (tune grain, aq-mode 3) + trilha original em AAC.
# Uso: bash scripts/render-jornal-assembleia.sh 13h30   (ou 19h)
set -euo pipefail
ED="${1:?informe a edição: 13h30 ou 19h}"
SEQ="out/jornal-assembleia-$ED-seq"
BROWSER=()
[ -x /opt/pw-browsers/chromium_headless_shell ] && BROWSER=(--browser-executable=/opt/pw-browsers/chromium_headless_shell)
rm -rf "$SEQ"
npx remotion render "JornalAssembleia$ED" "$SEQ" --sequence --image-format=png "${BROWSER[@]}" --log=error
ffmpeg -v error -y -framerate 30 -i "$SEQ/element-%03d.png" -i public/jornal-assembleia/trilha.m4a \
  -map 0:v -map 1:a -c:v libx264 -preset veryfast -crf 12 -tune grain -x264-params aq-mode=3:deblock=-2,-2 \
  -pix_fmt yuv420p -c:a aac -b:a 320k -shortest -movflags +faststart "out/jornal-assembleia-$ED.mp4"
cp "$SEQ/element-443.png" "out/jornal-assembleia-$ED-quadro-final.png"
rm -rf "$SEQ"
echo "ok out/jornal-assembleia-$ED.mp4"
