"""v4 do logo "AL Notícias": modelo 4 (pontiaguda), A e L mais juntos, peça 3D com chanfro
e luz azul neon atuando no chanfro, vazando de leve sobre a frente da letra."""
from shapely.affinity import translate
from shapely.geometry import LineString
from gerar import (W, H, DEFS, AZUL, letras, partes, d, noticias, unary_union)
import math

CH = 10                 # largura do chanfro
VAO = 14                # vão entre o A e o L
PROF = (6, 16)          # profundidade da extrusão
LUZ = lambda nx, ny: nx > .25 or ny > .55     # bordas que recebem a luz (direita e baixo)

EXTRA = f"""
  <defs>
    <linearGradient id="frente" x1="0" y1="190" x2="0" y2="470" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#F7F9FB"/><stop offset=".45" stop-color="#C9CED6"/>
      <stop offset=".6" stop-color="#A3AAB4"/><stop offset=".8" stop-color="#DCE0E6"/>
      <stop offset="1" stop-color="#959CA6"/>
    </linearGradient>
    <filter id="vaza" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="vazaFora" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
    <filter id="leve" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.2"/></filter>
  </defs>"""


def aneis(poly):
    """Para cada anel: lista de (p1, p2, q1, q2, nx, ny) — aresta externa, pontos internos do
    chanfro (offset em esquadria) e normal para fora (y para baixo)."""
    res = []
    for anel, ext in [(poly.exterior, True), *[(i, False) for i in poly.interiors]]:
        c = list(anel.coords)[:-1]
        c = [p for i, p in enumerate(c) if math.dist(p, c[i - 1]) > 1]
        sinal = (1 if anel.is_ccw else -1) * (1 if ext else -1)
        nrm = []
        for i, p1 in enumerate(c):
            p2 = c[(i + 1) % len(c)]
            ex, ey = p2[0] - p1[0], p2[1] - p1[1]
            n = math.hypot(ex, ey)
            nrm.append((sinal * ey / n, -sinal * ex / n))
        dentro = []
        for i, p in enumerate(c):
            a, b = nrm[i - 1], nrm[i]
            k = CH / (1 + a[0] * b[0] + a[1] * b[1])
            dentro.append((p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k))
        res.append([(c[i], c[(i + 1) % len(c)], dentro[i], dentro[(i + 1) % len(c)], *nrm[i])
                    for i in range(len(c))])
    return res


def arestas(poly):
    for anel in aneis(poly):
        for p1, p2, _, _, nx, ny in anel:
            yield p1, p2, nx, ny


def tom_prata(nx, ny):
    """Brilho do chanfro sem luz azul: luz branca vindo de cima/esquerda."""
    k = (-nx * .5 - ny * .85 + 1) / 2          # 0..1
    v = int(70 + 175 * max(0, min(1, k)))
    return f"rgb({v},{v+3},{v+8})"


def peca(poly, ident):
    from shapely.geometry import Polygon
    an = aneis(poly)
    frente = Polygon([e[2] for e in an[0]], [[e[2] for e in h] for h in an[1:]])
    px, py = PROF
    n = 16
    lados = "".join(f'<path d="{d(poly, px*i/n, py*i/n)}"/>' for i in range(n, 0, -1))
    out = [f'  <g filter="url(#sombra)"><g fill="url(#lado)">{lados}</g></g>']
    # brilho azul vazando por baixo da extrusão (a luz também pega a lateral da peça)
    lit = [(p1, p2) for p1, p2, nx, ny in arestas(poly) if LUZ(nx, ny)]
    caminho = " ".join(f"M{a[0]:.1f} {a[1]:.1f} L{b[0]:.1f} {b[1]:.1f}" for a, b in lit)
    out.append(f'  <path d="{caminho}" transform="translate({px*.6} {py*.6})" fill="none" stroke="{AZUL}" '
               f'stroke-width="16" opacity=".55" filter="url(#vazaFora)"/>')
    # chanfro: cada aresta vira uma faceta com degradê no sentido da inclinação;
    # as voltadas para a luz recebem o azul neon (claro na quina externa, saturado por dentro)
    defs, prata, azul = [], [], []
    todas = [e for a_ in an for e in a_]
    for k, (p1, p2, q1, q2, nx, ny) in enumerate(todas):
        f = Polygon([p1, p2, q2, q1])
        mx, my = (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2
        gid = f"g{ident}_{k}"
        if LUZ(nx, ny):
            paradas = ('<stop offset="0" stop-color="#E6F4FF"/><stop offset=".3" stop-color="#6FBBFF"/>'
                       '<stop offset="1" stop-color="#0F5BFF"/>')
            lista = azul
        else:
            c = tom_prata(nx, ny)
            paradas = f'<stop offset="0" stop-color="{c}"/><stop offset="1" stop-color="#6B727C"/>'
            lista = prata
        defs.append(f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{mx:.1f}" y1="{my:.1f}" '
                    f'x2="{mx - nx*CH:.1f}" y2="{my - ny*CH:.1f}">{paradas}</linearGradient>')
        lista.append(f'  <path d="{d(f)}" fill="url(#{gid})" stroke="url(#{gid})" stroke-width=".6"/>')
    out.append("  <defs>" + "".join(defs) + "</defs>")
    out += prata + azul
    # frente prata + luz vazando de leve sobre a frente
    out.append(f'  <clipPath id="f{ident}"><path d="{d(frente)}"/></clipPath>')
    out.append(f'  <path d="{d(frente)}" fill="url(#frente)"/>')
    out.append(f'  <rect width="{W}" height="{H}" fill="url(#reflexo)" clip-path="url(#f{ident})"/>')
    out.append(f'  <g clip-path="url(#f{ident})"><path d="{caminho}" fill="none" stroke="#2A8CFF" '
               f'stroke-width="26" opacity=".42" filter="url(#vaza)"/></g>')
    # brilho do neon em volta da quina acesa
    out.append(f'  <path d="{caminho}" fill="none" stroke="#3D9BFF" stroke-width="5" opacity=".7" filter="url(#vazaFora)"/>')
    out.append(f'  <path d="{caminho}" fill="none" stroke="#CFEAFF" stroke-width="1.4" opacity=".9"/>')
    # aresta fina entre chanfro e frente
    out.append(f'  <path d="{d(frente)}" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1"/>')
    return "\n".join(out)


def montar():
    a, l = letras("pontiaguda")
    # aproxima o L até sobrar só o vão
    dx = 0.0
    while l.distance(a) > VAO:
        l = translate(l, -1, 0)
        dx -= 1
    x0, _, x1, _ = unary_union([a, l]).bounds
    desloc = 600 - (x0 + x1) / 2
    corpo = [f'<g transform="translate({desloc:.1f} 0)">',
             f'  <ellipse cx="{(x0+x1)/2:.0f}" cy="500" rx="260" ry="40" fill="{AZUL}" opacity=".2" filter="url(#halo)"/>']
    for i, p in enumerate(partes(a) + partes(l)):
        corpo.append(peca(p, i))
    corpo.append("</g>")
    corpo.append(noticias(fonte="Inter", peso=900, tam=58, esp=24))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{DEFS}{EXTRA}\n'
            f'  <rect width="100%" height="100%" fill="url(#fundo)"/>\n' + "\n".join(corpo) + "\n</svg>\n")


if __name__ == "__main__":
    from pathlib import Path
    (Path(__file__).parent / "al-noticias-v4-pontiaguda-chanfro.svg").write_text(montar(), encoding="utf-8")
