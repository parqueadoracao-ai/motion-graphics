#!/usr/bin/env python3
"""Gera src/clip-logo/geometria.ts: o logo Clip Produções redesenhado em vetor
(mesmas medidas do logo original) com os textos convertidos em contornos, letra a letra.
Fontes: Oswald 700 e Russo One (@fontsource, em node_modules). Uso: python3 scripts/clip-logo-geometria.py
"""
import json, math, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OSWALD = RAIZ + "/node_modules/@fontsource/oswald/files/oswald-latin-700-normal.woff"
RUSSO = RAIZ + "/node_modules/@fontsource/russo-one/files/russo-one-latin-400-normal.woff"


def text_path(fontfile, text, x0, x1, ytop, ybot, spacing=0.0):
    """Texto em contornos: altura de maiúscula ocupa ytop..ybot, largura ajustada a x0..x1."""
    font = TTFont(fontfile)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    cap = font["OS/2"].sCapHeight
    names = [cmap[ord(c)] for c in text]
    sy = (ybot - ytop) / cap
    # largura natural (em unidades da fonte) para ajustar a escala horizontal
    adv = [gs[n].width for n in names]
    # desconta o recuo lateral do primeiro/último glifo
    from fontTools.pens.boundsPen import BoundsPen
    def bounds(n):
        bp = BoundsPen(gs); gs[n].draw(bp); return bp.bounds
    b0, b1 = bounds(names[0]), bounds(names[-1])
    sp = spacing * cap
    natural = sum(adv[:-1]) + sp * (len(names) - 1) - b0[0] + b1[2]
    sx = (x1 - x0) / natural
    cx = -b0[0]
    out = []
    for ch, n, a in zip(text, names, adv):
        if ch != " ":
            pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
            gs[n].draw(TransformPen(pen, (sx, 0, 0, -sy, x0 + cx * sx, ybot)))
            out.append({"d": pen.getCommands(), "x": round(x0 + (cx + a / 2) * sx, 1)})
        cx += a + sp
    return out


def teardrop(hx, hy, r, tx, ty, rt=4.0, bojo=0.22):
    """Gota: cabeça (raio r) e ponta arredondada (raio rt), lados levemente convexos."""
    d = math.hypot(hx - tx, hy - ty)
    ux, uy = (tx - hx) / d, (ty - hy) / d          # cabeça -> ponta
    nx, ny = -uy, ux
    a = math.asin((r - rt) / d)                     # tangente externa entre os dois círculos
    pts = []
    for sg in (+1, -1):
        ex = sg * nx * math.cos(a) - ux * math.sin(a)
        ey = sg * ny * math.cos(a) - uy * math.sin(a)
        pts.append(((hx + r * ex, hy + r * ey), (tx + rt * ex, ty + rt * ey), (ex, ey)))
    (h1, t1, e1), (h2, t2, e2) = pts
    f = lambda p: f"{p[0]:.2f},{p[1]:.2f}"
    L = math.hypot(t1[0] - h1[0], t1[1] - h1[1])
    c1 = (h1[0] + (t1[0]-h1[0])*0.5 + e1[0]*L*bojo, h1[1] + (t1[1]-h1[1])*0.5 + e1[1]*L*bojo)
    c2 = (h2[0] + (t2[0]-h2[0])*0.5 + e2[0]*L*bojo, h2[1] + (t2[1]-h2[1])*0.5 + e2[1]*L*bojo)
    return (f"M{f(h1)} Q{f(c1)} {f(t1)} A{rt},{rt} 0 0 {0} {f(t2)} "
            f"Q{f(c2)} {f(h2)} A{r},{r} 0 1 {0} {f(h1)} Z")


# ---- C ----
OC, OR = (274, 461.5), 132
IC, IR = (291, 455), 80
top_y = OC[1] - math.sqrt(OR**2 - (292 - OC[0])**2)
cut_y = 397
cut_x = IC[0] - math.sqrt(IR**2 - (cut_y - IC[1])**2)
TIP = (347, 484)

def line_circle(c, r, sgn):
    # reta x = TIP.x + sgn*(y - TIP.y), procura y > TIP.y
    lo, hi = TIP[1], TIP[1] + 200
    g = lambda y: math.hypot(TIP[0] + sgn * (y - TIP[1]) - c[0], y - c[1]) - r
    inside0 = g(lo) < 0
    for _ in range(60):
        m = (lo + hi) / 2
        if (g(m) < 0) == inside0: lo = m
        else: hi = m
    return (TIP[0] + sgn * (lo - TIP[1]), lo)

PO = line_circle(OC, OR, +1)
PI = line_circle(IC, IR, -1)
C_PATH = (f"M292,{top_y:.2f} A{OR},{OR} 0 1 0 {PO[0]:.2f},{PO[1]:.2f} L{TIP[0]},{TIP[1]} "
          f"L{PI[0]:.2f},{PI[1]:.2f} A{IR},{IR} 0 0 1 {cut_x:.2f},{cut_y} L292,{cut_y} Z")

PETALAS = {
    "verm": teardrop(338, 349, 23, 316, 405),
    "verd": teardrop(397, 390, 23, 336, 424),
    "azul": teardrop(399, 464, 23, 346, 450),
}


PROD = text_path(OSWALD, "PRODUÇÕES", 694, 1072, 450, 495, spacing=0.06)
TAG = text_path(RUSSO, "TECNOLOGIA EM VÍDEO", 636, 1074, 536, 555, spacing=0.55)

PETALAS = [
    {"cor": "verm", "d": teardrop(338, 349, 23, 316, 405), "ponta": [316, 405]},
    {"cor": "verd", "d": teardrop(397, 390, 23, 336, 424), "ponta": [336, 424]},
    {"cor": "azul", "d": teardrop(399, 464, 23, 346, 450), "ponta": [346, 450]},
]
LETRAS = [
    {"id": "l", "d": "M443,389H473V521H443Z"},
    {"id": "i", "d": "M509,389H538V400H509Z M509,419H538V521H509Z"},
    {"id": "p", "d": "M574,417H633C651,417 663,431 663,449V489C663,507 651,521 633,521H603V552H574Z "
                     "M603,430H625C631,430 635,435 635,442V497C635,504 631,509 625,509H603Z"},
]

ts = "// Gerado por scripts/clip-logo-geometria.py — não edite à mão.\n"
ts += "// Coordenadas no espaço do logo original (caixa útil x 135–1105, y 320–600).\n"
ts += f"export const C_PATH = {json.dumps(C_PATH)};\n"
ts += f"export const C_CENTRO = {{ x: {OC[0]}, y: {OC[1]}, r: {OR} }};\n"
ts += f"export const C_TOPO = {{ x: 292, y: {top_y:.2f} }};\n"
ts += f"export const PETALAS = {json.dumps(PETALAS, ensure_ascii=False)} as const;\n"
ts += f"export const LETRAS = {json.dumps(LETRAS)} as const;\n"
ts += f"export const PRODUCOES = {json.dumps(PROD)};\n"
ts += f"export const SLOGAN = {json.dumps(TAG)};\n"
open(RAIZ + "/src/clip-logo/geometria.ts", "w").write(ts)
print("ok", len(PROD), len(TAG))
