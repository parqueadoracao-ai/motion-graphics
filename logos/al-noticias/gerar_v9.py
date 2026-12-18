"""v9 do logo "AL Notícias": letras da fonte Inter (ExtraBold) com a travessa do A solta
(quebrada) das pernas, acabamento da v8 (fillet fino, prata, luz azul na curva) e fundo
jornalístico original em 1920x1080 (globo de pontos, faixas de luz, grade).
Precisa de shapely e fonttools."""
import math
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen
from shapely.affinity import translate, scale
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union
from gerar import DEFS, AZUL, partes, noticias
from gerar_v8 import EXTRA, peca

FONTE = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
TOPO, BASE = 190, 470
VAO = 14            # vão entre o A e o L
CORTE = 11          # largura do corte que solta a travessa do A
FW, FH = 1920, 1080 # quadro final


def glifo(ch, fonte):
    gs = fonte.getGlyphSet()
    nome = fonte.getBestCmap()[ord(ch)]
    pen = RecordingPen()
    gs[nome].draw(pen)
    contornos, atual = [], []
    for op, pts in pen.value:
        if op == "moveTo":
            atual = [pts[0]]
        elif op in ("lineTo", "qCurveTo", "curveTo"):
            atual.extend(pts)          # A e L só têm retas; curvas viram polígono pelos pontos
        elif op in ("closePath", "endPath"):
            if len(atual) > 2:
                contornos.append(Polygon(atual).buffer(0))
            atual = []
    g = contornos[0]
    for c in contornos[1:]:
        g = g.symmetric_difference(c)
    return g, gs[nome].width


def letras_inter():
    f = TTFont(FONTE)
    cap = f["OS/2"].sCapHeight
    k = (BASE - TOPO) / cap
    a, _ = glifo("A", f)
    l, _ = glifo("L", f)
    # escala para a altura do logo e inverte o eixo y (fonte tem y para cima)
    a = translate(scale(a, k, -k, origin=(0, 0)), 0, BASE)
    l = translate(scale(l, k, -k, origin=(0, 0)), 0, BASE)
    # solta a travessa: corte paralelo à borda interna de cada perna, só na altura da travessa
    furo = list(a.interiors)[0]
    pts = list(furo.coords)[:-1]
    ybase = max(y for _, y in pts)                         # base do furo = topo da travessa
    ap = min(pts, key=lambda p: p[1])                     # ápice do furo
    esq = min((p for p in pts if abs(p[1] - ybase) < .5), key=lambda p: p[0])
    dir_ = max((p for p in pts if abs(p[1] - ybase) < .5), key=lambda p: p[0])
    abaixo = a.difference(box(0, 0, 2000, ybase + 1))      # parte do A abaixo do furo
    # altura da travessa: do topo até onde a abertura de baixo começa (primeiro y com vão no meio)
    ymeio = (esq[0] + dir_[0]) / 2
    y = ybase + 1
    while a.contains(LineString([(ymeio, y), (ymeio, y + .5)])):
        y += .5
    yfim = y
    # pontos da abertura de baixo, na base da travessa (a borda interna da perna passa por eles)
    ext_pts = [p for p in a.exterior.coords if abs(p[1] - yfim) < 1.5]
    b_esq = min(ext_pts, key=lambda p: p[0])
    b_dir = max(ext_pts, key=lambda p: p[0])
    cortes = []
    for p_ap, p_b, lado in ((esq, b_esq, 1), (dir_, b_dir, -1)):
        dx, dy = p_b[0] - p_ap[0], p_b[1] - p_ap[1]
        n = math.hypot(dx, dy)
        ux, uy = dx / n, dy / n
        ext = LineString([(p_ap[0] - ux * 50, p_ap[1] - uy * 50), (p_b[0] + ux * 400, p_b[1] + uy * 400)])
        # desloca o corte para dentro da travessa, preservando a perna inteira
        nx, ny = -uy * lado, ux * lado
        if nx * (ymeio - p_b[0]) < 0:
            nx, ny = -nx, -ny
        ext = translate(ext, nx * CORTE / 2, ny * CORTE / 2)
        cortes.append(ext.buffer(CORTE / 2, cap_style="flat"))
    faixa = box(0, ybase - 2, 2000, yfim + 2)
    a = a.difference(unary_union(cortes).intersection(faixa))
    while l.distance(a) > VAO:
        l = translate(l, -1, 0)
    while l.distance(a) < VAO:
        l = translate(l, 1, 0)
    return a, l


def fundo():
    """Fundo jornalístico original: azul-marinho, globo de pontos, meridianos, faixas de luz e grade."""
    cx, cy, R = FW / 2, 560, 470
    el = []
    # grade fina em perspectiva no chão
    for i in range(-14, 15):
        x2 = cx + i * 160
        el.append(f'<line x1="{cx + i*22:.0f}" y1="760" x2="{x2:.0f}" y2="{FH}" />')
    for j in range(7):
        yy = 760 + (FH - 760) * (j / 6) ** 1.8
        el.append(f'<line x1="0" y1="{yy:.0f}" x2="{FW}" y2="{yy:.0f}" />')
    grade = f'<g stroke="#2A6BFF" stroke-opacity=".14" stroke-width="1">{"".join(el)}</g>'
    # globo: pontos numa esfera (Fibonacci), girados; só o hemisfério da frente
    pts = []
    n = 2600
    inc = math.radians(-18)
    for i in range(n):
        yv = 1 - 2 * (i + .5) / n
        r = math.sqrt(1 - yv * yv)
        th = i * math.pi * (3 - math.sqrt(5))
        x, z = r * math.cos(th), r * math.sin(th)
        y2 = yv * math.cos(inc) - z * math.sin(inc)
        z2 = yv * math.sin(inc) + z * math.cos(inc)
        if z2 <= 0:
            continue
        op = .08 + .5 * z2 ** 1.5
        pts.append(f'<circle cx="{cx + R*x:.1f}" cy="{cy - R*y2:.1f}" r="{1.1 + 1.3*z2:.2f}" opacity="{op:.2f}"/>')
    globo = f'<g fill="#5AA2FF">{"".join(pts)}</g>'
    # meridianos e paralelos do globo
    linhas = []
    for lam in range(-75, 90, 25):
        rx = R * abs(math.sin(math.radians(lam)))
        linhas.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx:.1f}" ry="{R}"/>')
    for phi in range(-60, 75, 20):
        yy = cy - R * math.sin(math.radians(phi))
        rr = R * math.cos(math.radians(phi))
        linhas.append(f'<ellipse cx="{cx}" cy="{yy:.1f}" rx="{rr:.1f}" ry="{rr*.12:.1f}"/>')
    malha = (f'<g fill="none" stroke="#3D86FF" stroke-opacity=".16" stroke-width="1.2" '
             f'transform="rotate(-18 {cx} {cy})">{"".join(linhas)}</g>')
    aro = f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="#4F9BFF" stroke-opacity=".35" stroke-width="2" filter="url(#fbrilho)"/>'
    # faixas de luz horizontais (estilo vinheta de telejornal)
    faixas = []
    for y, larg, op in ((188, 2, .55), (204, 1, .3), (892, 2, .5), (906, 1, .25)):
        faixas.append(f'<rect x="0" y="{y}" width="{FW}" height="{larg}" fill="url(#ffaixa)" opacity="{op}" filter="url(#fbrilho)"/>')
    # blocos de "letreiro" correndo (barras finas como dados/notícias passando)
    barras = []
    for i, (x, y, w) in enumerate([(120, 250, 160), (300, 250, 60), (1500, 250, 220), (1740, 250, 70),
                                   (160, 840, 90), (1560, 840, 140), (1380, 840, 60)]):
        barras.append(f'<rect x="{x}" y="{y}" width="{w}" height="4" rx="2" fill="#4F8CFF" opacity="{.25 + .1*(i%3)}"/>')
    return f"""
  <defs>
    <radialGradient id="ffundo" cx="50%" cy="48%" r="75%">
      <stop offset="0" stop-color="#0E2A5C"/><stop offset=".45" stop-color="#071633"/><stop offset="1" stop-color="#02060F"/>
    </radialGradient>
    <radialGradient id="fcentro" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#1D5CFF" stop-opacity=".45"/><stop offset="1" stop-color="#1D5CFF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ffaixa" x1="0" x2="1">
      <stop offset="0" stop-color="#2E7BFF" stop-opacity="0"/><stop offset=".5" stop-color="#9CCBFF"/>
      <stop offset="1" stop-color="#2E7BFF" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="fvinheta" cx="50%" cy="50%" r="72%">
      <stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/>
    </radialGradient>
    <filter id="fbrilho" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="3"/></filter>
    <filter id="fdesfoque"><feGaussianBlur stdDeviation="1.4"/></filter>
  </defs>
  <rect width="{FW}" height="{FH}" fill="url(#ffundo)"/>
  {grade}
  <g filter="url(#fdesfoque)">{globo}</g>
  {malha}
  {aro}
  <ellipse cx="{cx}" cy="470" rx="760" ry="300" fill="url(#fcentro)"/>
  {"".join(faixas)}
  {"".join(barras)}
  <rect width="{FW}" height="{FH}" fill="url(#fvinheta)"/>"""


def montar():
    a, l = letras_inter()
    x0, _, x1, _ = unary_union([a, l]).bounds
    corpo = [f'<g transform="translate({600 - (x0 + x1) / 2:.1f} 0)">',
             f'  <ellipse cx="{(x0+x1)/2:.0f}" cy="500" rx="260" ry="40" fill="{AZUL}" opacity=".22" filter="url(#halo)"/>']
    corpo += [peca(p, i) for i, p in enumerate(partes(a) + partes(l))]
    corpo.append("</g>")
    corpo.append(noticias(fonte="Inter", peso=900, tam=58, esp=24))
    logo = "\n".join(corpo)
    # o logo foi desenhado num espaço 1200x800; centraliza no quadro 1920x1080
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {FW} {FH}" width="{FW}" height="{FH}">'
            f'{DEFS}{EXTRA}{fundo()}\n<g transform="translate({(FW-1200)/2} {(FH-800)/2 - 20})">\n{logo}\n</g>\n</svg>\n')


if __name__ == "__main__":
    (Path(__file__).parent / "al-noticias-v9-inter-jornal.svg").write_text(montar(), encoding="utf-8")
