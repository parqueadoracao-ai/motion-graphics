#!/usr/bin/env python3
"""Gera src/jornal-assembleia/mapaRN.ts: o mapa do Rio Grande do Norte como uma grade de pontinhos.
Fonte: malha do IBGE (servicodados.ibge.gov.br, estado 24), salva em public/jornal-assembleia/rn-ibge.geojson.
Uso: python3 scripts/jornal-assembleia-mapa-rn.py"""
import json, math
import numpy as np
from PIL import Image, ImageDraw
g = json.load(open("public/jornal-assembleia/rn-ibge.geojson"))
geom = g["features"][0]["geometry"]
polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
pts = [p for poly in polys for p in poly[0]]
lat0 = sum(p[1] for p in pts) / len(pts)
kx = math.cos(math.radians(lat0))
xs = [p[0] * kx for p in pts]; ys = [-p[1] for p in pts]
x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
LARG = 640  # largura do mapa em px no vídeo
esc = LARG / (x1 - x0)
ALT = (y1 - y0) * esc
S = 4  # supersample para a máscara
img = Image.new("L", (int(LARG * S) + 2, int(ALT * S) + 2), 0)
d = ImageDraw.Draw(img)
for poly in polys:
    d.polygon([((p[0] * kx - x0) * esc * S, (-p[1] - y0) * esc * S) for p in poly[0]], fill=255)
m = np.asarray(img)
PASSO = 9
pontos = []
for j, y in enumerate(np.arange(PASSO / 2, ALT, PASSO)):
    for x in np.arange(PASSO / 2, LARG, PASSO):
        if m[int(y * S), int(x * S)] > 127:
            pontos.append((round(x), round(y)))
with open("src/jornal-assembleia/mapaRN.ts", "w") as f:
    f.write("// Gerado por scripts/jornal-assembleia-mapa-rn.py a partir da malha do IBGE. Não editar à mão.\n")
    f.write(f"// Mapa do RN em pontinhos: {LARG}x{round(ALT)} px, grade de {PASSO} px.\n")
    f.write(f"export const MAPA_RN = {{ w: {LARG}, h: {round(ALT)}, pontos: {json.dumps(pontos, separators=(',', ':'))} as [number, number][] }};\n")
print(len(pontos), LARG, round(ALT))
