"""Gera os protótipos v2 do logo "AL Notícias": AL prata em 3D, traço de espessura única
e linha de luz azul contornando as bordas. Rode: python3 gerar.py (precisa de shapely)."""
import math
from pathlib import Path
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

OUT = Path(__file__).parent
W, H = 1200, 800
T = 64                      # espessura única de todos os traços
TOPO, BASE = 190, 470       # altura das letras
AZUL, AZUL_CLARO = "#1E86FF", "#BFE3FF"


def traco(pts, larg=T):
    return LineString(pts).buffer(larg / 2, cap_style="flat", join_style="mitre", mitre_limit=10)


def letras(estilo):
    """Devolve (A, L) como polígonos shapely. estilo muda a construção do A."""
    faixa = box(0, TOPO, W, BASE)
    m = T / 2
    # A: pernas inclinadas, topo reto, pés cortados na horizontal
    esq = [(150, BASE + 60), (405, TOPO + m), (480, TOPO + m), (610, BASE + 60)]
    a = traco(esq)
    y_barra = 398
    if estilo == "solta":        # travessa separada da perna esquerda (como na referência)
        barra = traco([(296, y_barra), (560, y_barra)], T).difference(
            traco(esq[:2], T + 26))
    else:
        barra = traco([(260, y_barra), (560, y_barra)], T)
    a = unary_union([a, barra]).intersection(faixa)
    # L: haste inclinada e pé longo com ponta cortada em diagonal
    lpts = [(782, TOPO - 40), (726, BASE - m), (1110, BASE - m)]
    l = traco(lpts).intersection(faixa)
    ponta = Polygon([(1040, BASE + 5), (1100, TOPO + 150), (W, TOPO), (W, BASE + 5)])
    l = l.difference(ponta)
    if estilo == "chanfro":      # cantos externos chanfrados
        a = a.buffer(-6, join_style="mitre").buffer(6, join_style="round")
        l = l.buffer(-6, join_style="mitre").buffer(6, join_style="round")
    return a, l


def d(poly, dx=0.0, dy=0.0):
    c = list(poly.exterior.coords)[:-1]
    s = "M" + " L".join(f"{x+dx:.1f} {y+dy:.1f}" for x, y in c) + " Z"
    for anel in poly.interiors:
        s += " M" + " L".join(f"{x+dx:.1f} {y+dy:.1f}" for x, y in list(anel.coords)[:-1]) + " Z"
    return s


def partes(g):
    return list(g.geoms) if hasattr(g, "geoms") else [g]


def bordas(poly, quer, dx=0.0, dy=0.0):
    """Trechos do contorno cuja normal externa satisfaz quer(nx, ny); devolve path."""
    out = []
    for anel in [poly.exterior, *poly.interiors]:
        c = list(anel.coords)
        horario = not anel.is_ccw
        seg = []
        for (x1, y1), (x2, y2) in zip(c, c[1:]):
            ex, ey = x2 - x1, y2 - y1
            n = math.hypot(ex, ey) or 1
            # normal externa: SVG tem y para baixo
            nx, ny = (-ey / n, ex / n) if not horario else (ey / n, -ex / n)
            if anel is not poly.exterior:
                nx, ny = -nx, -ny
            if n > 4 and quer(nx, ny):
                if seg and seg[-1] == (x1, y1):
                    seg.append((x2, y2))
                else:
                    if seg: out.append(seg)
                    seg = [(x1, y1), (x2, y2)]
        if seg: out.append(seg)
    return " ".join("M" + " L".join(f"{x+dx:.1f} {y+dy:.1f}" for x, y in s) for s in out)


DEFS = f"""
  <defs>
    <radialGradient id="fundo" cx="50%" cy="45%" r="72%">
      <stop offset="0" stop-color="#141922"/><stop offset="1" stop-color="#020305"/>
    </radialGradient>
    <linearGradient id="prata" x1="0" y1="{TOPO}" x2="0" y2="{BASE}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset=".38" stop-color="#D5DAE1"/>
      <stop offset=".52" stop-color="#9DA4AE"/><stop offset=".7" stop-color="#E4E8ED"/>
      <stop offset="1" stop-color="#7C838D"/>
    </linearGradient>
    <linearGradient id="reflexo" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".0"/>
      <stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset=".56" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="chanfro" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/>
      <stop offset="1" stop-color="#000" stop-opacity=".5"/>
    </linearGradient>
    <linearGradient id="lado" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6E747D"/><stop offset="1" stop-color="#1F2329"/>
    </linearGradient>
    <linearGradient id="prataTxt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#C3C9D1"/><stop offset="1" stop-color="#8A919B"/>
    </linearGradient>
    <filter id="neon" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="9" result="b1"/><feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="b2"/>
      <feMerge><feMergeNode in="b1"/><feMergeNode in="b1"/><feMergeNode in="b2"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="halo" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="28"/></filter>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="170%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#000" flood-opacity=".8"/>
    </filter>
  </defs>"""


def letra3d(poly, ident, prof=(7, 14), passos=14):
    """Extrusão (lado escuro) + face prata + chanfro de luz."""
    px, py = prof
    lados = "".join(f'<path d="{d(poly, px*i/passos, py*i/passos)}"/>' for i in range(passos, 0, -1))
    return f"""  <g filter="url(#sombra)"><g fill="url(#lado)">{lados}</g></g>
  <clipPath id="c{ident}"><path d="{d(poly)}"/></clipPath>
  <path d="{d(poly)}" fill="url(#prata)"/>
  <rect x="0" y="0" width="{W}" height="{H}" fill="url(#reflexo)" clip-path="url(#c{ident})"/>
  <path d="{d(poly)}" fill="none" stroke="url(#chanfro)" stroke-width="7" clip-path="url(#c{ident})"/>
  <path d="{d(poly)}" fill="none" stroke="#2A2F37" stroke-width="1"/>"""


def neon(caminho, larg=4):
    if not caminho:
        return ""
    return (f'  <path d="{caminho}" fill="none" stroke="{AZUL}" stroke-width="{larg}" stroke-linecap="round" '
            f'stroke-linejoin="round" filter="url(#neon)"/>\n'
            f'  <path d="{caminho}" fill="none" stroke="{AZUL_CLARO}" stroke-width="{larg*.4:.1f}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def noticias(y=640, tam=62, esp=34, peso=600):
    x = 600 + esp / 2
    base = (f'font-family="Inter, Arial, sans-serif" font-size="{tam}" font-weight="{peso}" '
            f'letter-spacing="{esp}" text-anchor="middle"')
    camadas = "".join(f'<text x="{x}" y="{y+i}" {base} fill="#2B3038">NOTÍCIAS</text>' for i in range(4, 0, -1))
    return (f'  <g filter="url(#sombra)">{camadas}</g>\n'
            f'  <text x="{x}" y="{y}" {base} fill="url(#prataTxt)">NOTÍCIAS</text>')


def montar(estilo, luz, desloc=-18):
    a, l = letras(estilo)
    pa, pl = partes(a), partes(l)
    corpo = [f'<g transform="translate({desloc} 0)">']
    # halo azul atrás das letras, onde a luz bate
    if luz.get("halo"):
        corpo.append(f'  <ellipse cx="{luz["halo"][0]}" cy="{luz["halo"][1]}" rx="200" ry="40" '
                     f'fill="{AZUL}" opacity=".22" filter="url(#halo)"/>')
    for i, p in enumerate(pa + pl):
        corpo.append(letra3d(p, i))
    for p in pa:
        corpo.append(neon(luz["A"](p)))
    for p in pl:
        corpo.append(neon(luz["L"](p)))
    corpo.append("</g>")
    corpo.append(noticias())
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{DEFS}\n'
            f'  <rect width="100%" height="100%" fill="url(#fundo)"/>\n' + "\n".join(corpo) + "\n</svg>\n")


def contorno(p):
    return d(p)


nada = lambda p: ""
direita = lambda p: bordas(p, lambda nx, ny: nx > .35)                 # bordas viradas para a direita
baixo_dir = lambda p: bordas(p, lambda nx, ny: nx > .3 or ny > .7)     # luz vindo de baixo/direita
interna = lambda p: bordas(p, lambda nx, ny: nx < -.3 and ny > -.2)     # bordas internas (lado esquerdo)
topo_esq = lambda p: bordas(p, lambda nx, ny: ny < -.7 or nx < -.3)
cima = lambda p: bordas(p, lambda nx, ny: ny < -.7)

PROTOTIPOS = {
    # 1: como a referência — luz azul no contorno do L e na borda direita do A
    "1-contorno-L": ("solta", {"A": direita, "L": contorno, "halo": (870, 420)}),
    # 2: luz de recorte nas bordas de baixo e da direita das duas letras
    "2-recorte": ("solta", {"A": baixo_dir, "L": baixo_dir, "halo": (640, 470)}),
    # 3: luz vindo de cima/esquerda: bordas superiores e esquerdas, cantos chanfrados
    "3-chanfrado": ("chanfro", {"A": topo_esq, "L": topo_esq, "halo": (560, 250)}),
    # 4: travessa inteira; luz percorrendo a borda inferior da extrusão (base acesa)
    "4-base-acesa": ("inteira", {"A": lambda p: bordas(p, lambda nx, ny: ny > .7, 7, 14) + " " + direita(p),
                                 "L": lambda p: bordas(p, lambda nx, ny: ny > .7 or nx > .3, 7, 14),
                                 "halo": (640, 500)}),
}

if __name__ == "__main__":
    for nome, (estilo, luz) in PROTOTIPOS.items():
        (OUT / f"al-noticias-v2-{nome}.svg").write_text(montar(estilo, luz), encoding="utf-8")
        print(nome)
