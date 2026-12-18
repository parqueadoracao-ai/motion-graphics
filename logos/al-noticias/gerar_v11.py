"""v11 do logo "AL Notícias": iluminação de estúdio (como no Cinema 4D/Blender).
- Peça 3D com extrusão em 25% da espessura do traço e fillet fino.
- Luz branca FRONTAL (luz pontual): o centro da peça fica mais claro e as laterais caem.
- Luz azul LATERAL (spot): pega o fillet com um ponto de foco mais forte que perde brilho
  nas pontas, em vez de uma linha de ponta a ponta.
FONTE: troque pelo arquivo da Uni Neue (ex.: fontes/UniNeue-Heavy.otf) quando ele estiver no repositório.
"""
import math
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from gerar import DEFS, partes, d
import gerar_v9 as v9

AQUI = Path(__file__).parent
UNI = sorted((AQUI / "fontes").glob("UniNeue*.otf")) + sorted((AQUI / "fontes").glob("UniNeue*.ttf"))
FONTE = str(UNI[0]) if UNI else "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
v9.FONTE = FONTE

FW, FH = v9.FW, v9.FH
RAIO = 1.2                     # fillet
ALTURA = 3.2                   # surfaceScale do mapa de altura
FOCO_AZUL = (.80, .42)         # foco da luz azul, em fração da largura/altura do AL


def espessura(a):
    """Espessura média do traço: área / (meio perímetro), boa aproximação para hastes."""
    return 2 * a.area / a.length


def filtro(x0, x1, y0, y1):
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    fx, fy = x0 + (x1 - x0) * FOCO_AZUL[0], y0 + (y1 - y0) * FOCO_AZUL[1]
    lx, ly = x1 + 170, fy + 30                     # spot azul à direita, um pouco abaixo
    return f"""
  <defs>
    <filter id="estudio" filterUnits="userSpaceOnUse" x="-500" y="-500" width="3000" height="2000"
            color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="{RAIO}" result="alt"/>
      <!-- faixa do fillet: só a borda da peça pode receber a luz azul -->
      <feMorphology in="SourceAlpha" operator="erode" radius="{RAIO*1.6:.1f}" result="miolo"/>
      <feComposite in="SourceAlpha" in2="miolo" operator="out" result="borda0"/>
      <feGaussianBlur in="borda0" stdDeviation=".8" result="borda"/>
      <!-- luz branca frontal: pontual, à frente da peça; o centro recebe mais luz que as laterais -->
      <feDiffuseLighting in="alt" surfaceScale="{ALTURA}" diffuseConstant="1" lighting-color="#fff" result="dif">
        <fePointLight x="{cx:.0f}" y="{cy - 30:.0f}" z="190"/>
      </feDiffuseLighting>
      <feComposite in="SourceGraphic" in2="dif" operator="arithmetic" k1="1.06" result="base"/>
      <feSpecularLighting in="alt" surfaceScale="{ALTURA}" specularConstant=".45" specularExponent="22"
                          lighting-color="#fff" result="spF">
        <fePointLight x="{cx:.0f}" y="{cy - 80:.0f}" z="650"/>
      </feSpecularLighting>
      <feComposite in="spF" in2="SourceAlpha" operator="in" result="spF2"/>
      <!-- brilho branco nas curvas de cima/esquerda (luz de recorte suave) -->
      <feSpecularLighting in="alt" surfaceScale="{ALTURA}" specularConstant="1.6" specularExponent="50"
                          lighting-color="#fff" result="sb">
        <feDistantLight azimuth="235" elevation="38"/>
      </feSpecularLighting>
      <feComposite in="sb" in2="SourceAlpha" operator="in" result="sb2"/>
      <feComposite in="base" in2="spF2" operator="arithmetic" k2="1" k3=".7" result="c0"/>
      <feComposite in="c0" in2="sb2" operator="arithmetic" k2="1" k3=".5" result="c1"/>
      <!-- luz azul lateral (spot): forte no foco, caindo nas pontas -->
      <feSpecularLighting in="alt" surfaceScale="{ALTURA}" specularConstant="16" specularExponent="8"
                          lighting-color="#0A3FD0" result="az">
        <feSpotLight x="{lx:.0f}" y="{ly:.0f}" z="110" pointsAtX="{fx:.0f}" pointsAtY="{fy:.0f}" pointsAtZ="0"
                     specularExponent="40" limitingConeAngle="40"/>
      </feSpecularLighting>
      <feComposite in="az" in2="borda" operator="in" result="az2"/>
      <!-- onde o azul bate, o fillet fica azul escuro (não só mais claro) -->
      <feColorMatrix in="az2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.7 -0.04" result="mask"/>
      <feFlood flood-color="#0A2E9E"/>
      <feComposite in2="mask" operator="in" result="azEsc"/>
      <feComposite in="azEsc" in2="c1" operator="over" result="c2"/>
      <feComposite in="c2" in2="az2" operator="arithmetic" k2="1" k3="1.4" result="c3"/>
      <!-- núcleo branco no meio do fillet, só perto do foco -->
      <feSpecularLighting in="alt" surfaceScale="{ALTURA}" specularConstant="3" specularExponent="120"
                          lighting-color="#fff" result="nu">
        <feSpotLight x="{lx:.0f}" y="{ly:.0f}" z="110" pointsAtX="{fx:.0f}" pointsAtY="{fy:.0f}" pointsAtZ="0"
                     specularExponent="45" limitingConeAngle="30"/>
      </feSpecularLighting>
      <feComposite in="nu" in2="borda" operator="in" result="nu2"/>
      <feComposite in="c3" in2="nu2" operator="arithmetic" k2="1" k3="1" result="c4"/>
      <feComposite in="c4" in2="SourceAlpha" operator="in"/>
    </filter>
    <radialGradient id="focoAzul" gradientUnits="userSpaceOnUse" cx="{fx:.0f}" cy="{fy:.0f}" r="{(x1-x0)*.55:.0f}">
      <stop offset="0" stop-color="#1E6BFF" stop-opacity=".75"/><stop offset=".45" stop-color="#1E6BFF" stop-opacity=".25"/>
      <stop offset="1" stop-color="#1E6BFF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ladoLuz" gradientUnits="userSpaceOnUse" cx="{fx:.0f}" cy="{fy:.0f}" r="{(x1-x0)*.5:.0f}">
      <stop offset="0" stop-color="#2B6BE0"/><stop offset=".5" stop-color="#2A3550"/><stop offset="1" stop-color="#1A1E26"/>
    </radialGradient>
    <filter id="borrao" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  </defs>"""


def peca(poly, prof):
    px, py = prof
    n = 20
    lados = "".join(f'<path d="{d(poly, px*i/n, py*i/n)}"/>' for i in range(n, 0, -1))
    return (f'  <g filter="url(#sombra)"><g fill="url(#ladoLuz)">{lados}</g></g>\n'
            f'  <g filter="url(#estudio)"><path d="{d(poly)}" fill="#CDD1D8"/></g>')


def texto_em_curvas(txt, fonte_arq, tam, esp, cx, base_y):
    """NOTÍCIAS convertido em curvas da própria fonte (não depende de a fonte estar instalada)."""
    f = TTFont(fonte_arq)
    gs, cmap = f.getGlyphSet(), f.getBestCmap()
    k = tam / f["head"].unitsPerEm
    largs = [gs[cmap[ord(c)]].width * k for c in txt]
    total = sum(largs) + esp * (len(txt) - 1)
    x = cx - total / 2
    caminhos = []
    for c, w in zip(txt, largs):
        pen = SVGPathPen(gs)
        gs[cmap[ord(c)]].draw(TransformPen(pen, (k, 0, 0, -k, x, base_y)))
        caminhos.append(pen.getCommands())
        x += w + esp
    return " ".join(caminhos)


def noticias(y=640):
    dd = texto_em_curvas("NOTÍCIAS", FONTE, 58, 24, 600, y)
    sombra = "".join(f'<path d="{dd}" transform="translate(0 {i})" fill="#1B2130"/>' for i in range(5, 0, -1))
    return (f'  <g filter="url(#sombra)">{sombra}</g>\n'
            f'  <path d="{dd}" fill="url(#prataTxt)"/>')


def montar():
    a, l = v9.letras_inter()
    t = espessura(l)
    mag = .25 * t                                    # extrusão = 25% da espessura do traço
    prof = (mag * math.sin(math.radians(20)), mag * math.cos(math.radians(20)))
    todos = partes(a) + partes(l)
    x0, y0, x1, y1 = v9.unary_union(todos).bounds
    desloc = 600 - (x0 + x1) / 2
    fx = x0 + (x1 - x0) * FOCO_AZUL[0]
    fy = y0 + (y1 - y0) * FOCO_AZUL[1]
    corpo = [f'<g transform="translate({desloc:.1f} 0)">', filtro(x0, x1, y0, y1),
             # brilho azul que a luz lateral espalha no ar/fundo, concentrado no foco
             f'  <ellipse cx="{fx + 60:.0f}" cy="{fy + 30:.0f}" rx="{(x1-x0)*.45:.0f}" ry="{(y1-y0)*.55:.0f}" '
             f'fill="url(#focoAzul)" filter="url(#borrao)" opacity=".7"/>']
    corpo += [peca(p, prof) for p in todos]
    corpo.append("</g>")
    corpo.append(noticias())
    logo = "\n".join(corpo)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {FW} {FH}" width="{FW}" height="{FH}">'
            f'{DEFS}{v9.fundo()}\n<g transform="translate({(FW-1200)/2} {(FH-800)/2 - 20})">\n{logo}\n</g>\n</svg>\n'), t, mag


if __name__ == "__main__":
    svg, t, mag = montar()
    (AQUI / "al-noticias-v11-fillet-minimo.svg").write_text(svg, encoding="utf-8")
    print(f"fonte: {Path(FONTE).name} | traço ≈ {t:.0f}px | extrusão ≈ {mag:.0f}px (25%)")
