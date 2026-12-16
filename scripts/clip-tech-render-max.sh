#!/usr/bin/env bash
# Render em qualidade máxima das vinhetas Clip em fundo azul (sem borrão e sem serrilhado):
# quadros PNG em 4x (supersampling, 16 amostras por pixel) → redução por média (area), sem halos → MP4 H.264 (CRF 8, compatível) + MOV ProRes 4444 (master).
# Uso: bash scripts/clip-tech-render-max.sh
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME=/opt/pw-browsers/chromium_headless_shell
for item in "ClipTechFaixaEscuro 640x256" "ClipTechQuadradoEscuro 512x512" "ClipTech768Escuro 768x512"; do
  set -- $item; ID=$1; S=$2; W=${S%x*}; H=${S#*x}
  rm -rf "out/seq/$S"
  npx remotion render "$ID" "out/seq/$S" --sequence --image-format=png --scale=4 --browser-executable=$CHROME
  VF="scale=${W}:${H}:flags=area+accurate_rnd+full_chroma_int"
  NOME="out/clip-tech-${S}_fundo azul"
  ffmpeg -v error -y -framerate 30 -i "out/seq/$S/element-%03d.png" -vf "$VF,format=yuv420p" \
    -sws_flags area+accurate_rnd+full_chroma_int+full_chroma_inp -c:v libx264 -preset veryslow -crf 8 \
    -tune grain -x264-params aq-mode=3:deblock=-2,-2 -profile:v high -movflags +faststart "$NOME.mp4"
  ffmpeg -v error -y -framerate 30 -i "out/seq/$S/element-%03d.png" -vf "$VF,format=yuv444p10le" \
    -c:v prores_ks -profile:v 4 -qscale:v 1 -vendor apl0 "$NOME.mov"
  ffmpeg -v error -y -i "out/seq/$S/element-239.png" -vf "$VF" "$NOME.png"
  rm -rf "out/seq/$S"
done
