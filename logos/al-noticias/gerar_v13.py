"""v13 do logo "AL Notícias": iluminação de estúdio (como no Cinema 4D/Blender).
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
RAIO = 0.7                     # fillet
ALTURA = 2.4                   # surfaceScale do mapa de altura
FOCO_AZUL = (.80, .42)
AZ_INT = 26                    # intensidade da luz azul lateral (a branca lateral usa 40% disso)
ESCALA = 1.45                  # tamanho da marca no quadro
EXTRUSAO = .25 * .7            # 25% do traço, reduzida em 30%         # foco da luz azul, em fração da largura/altura do AL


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
      <!-- luz branca forte e intensa no fillet do lado sem luz azul (cima/esquerda) -->
      <feSpecularLighting in="alt" surfaceScale="{ALTURA}" specularConstant="5" specularExponent="8"
                          lighting-color="#fff" result="sb">
        <feDistantLight azimuth="225" elevation="12"/>
      </feSpecularLighting>
      <feComposite in="sb" in2="borda" operator="in" result="sb2"/>
      <feComposite in="base" in2="spF2" operator="arithmetic" k2="1" k3=".7" result="c0"/>
      <feComposite in="c0" in2="sb2" operator="arithmetic" k2="1" k3="1" result="c1"/>
      <!-- luz azul lateral (spot): forte no foco, caindo nas pontas -->
      <feSpecularLighting in="alt" surfaceScale="{ALTURA}" specularConstant="{AZ_INT}" specularExponent="8"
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
      <!-- segunda luz lateral, branca, 60% menor que a azul: clareia o centro onde a luz bate -->
      <feSpecularLighting in="alt" surfaceScale="{ALTURA}" specularConstant="{AZ_INT*.15:.1f}" specularExponent="8"
                          lighting-color="#fff" result="nu">
        <feSpotLight x="{lx:.0f}" y="{ly:.0f}" z="110" pointsAtX="{fx:.0f}" pointsAtY="{fy:.0f}" pointsAtZ="0"
                     specularExponent="40" limitingConeAngle="9"/>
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
    <linearGradient id="extrudePrata" gradientUnits="userSpaceOnUse" x1="{x0:.0f}" y1="0" x2="{x1:.0f}" y2="0">
      <stop offset="0" stop-color="#6B727C"/><stop offset=".18" stop-color="#B9BFC8"/>
      <stop offset=".24" stop-color="#F4F7FA"/><stop offset=".3" stop-color="#9097A1"/>
      <stop offset=".55" stop-color="#7C838D"/><stop offset=".66" stop-color="#E9EDF2"/>
      <stop offset=".72" stop-color="#8E959F"/><stop offset="1" stop-color="#5A616B"/>
    </linearGradient>
    <filter id="borrao" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
  </defs>"""


def peca(poly, prof):
    px, py = prof
    n = 20
    lados = "".join(f'<path d="{d(poly, px*i/n, py*i/n)}"/>' for i in range(n, 0, -1))
    return (f'  <g filter="url(#sombra)"><g fill="url(#extrudePrata)">{lados}</g></g>\n'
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


def noticias(y=545, largura=None, tam=50):
    esp = 24
    if largura:
        f = TTFont(FONTE); gs, cmap = f.getGlyphSet(), f.getBestCmap()
        k = tam / f["head"].unitsPerEm
        soma = sum(gs[cmap[ord(c)]].width * k for c in "NOTÍCIAS")
        esp = (largura - soma) / 7
    dd = texto_em_curvas("NOTÍCIAS", FONTE, tam, esp, 600, y)
    sombra = "".join(f'<path d="{dd}" transform="translate(0 {i})" fill="#1B2130"/>' for i in range(5, 0, -1))
    return (f'  <g filter="url(#sombra)">{sombra}</g>\n'
            f'  <path d="{dd}" fill="url(#prataTxt)"/>')


def fundo_assembleia():
    """Fundo inspirado na referência (céu noturno estrelado descendo para pôr do sol dourado,
    círculos com listras diagonais), sobre a fachada da Assembleia Legislativa do RN."""
    import base64, random
    foto = base64.b64encode((AQUI / "assets" / "fachada-escadaria-1920.jpg").read_bytes()).decode()
    rnd = random.Random(7)
    estrelas = "".join(
        f'<circle cx="{rnd.uniform(0, FW):.0f}" cy="{(y := rnd.uniform(0, 430)):.0f}" r="{rnd.uniform(.6, 1.8):.1f}" '
        f'opacity="{max(.1, 1 - y / 430) * rnd.uniform(.4, 1):.2f}"/>' for _ in range(260))
    return f"""
  <defs>
    <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#071637"/><stop offset=".32" stop-color="#1F3566"/>
      <stop offset=".55" stop-color="#B07A6E"/><stop offset=".72" stop-color="#F6C25A"/>
      <stop offset="1" stop-color="#E9A23B"/>
    </linearGradient>
    <radialGradient id="sol" cx="42%" cy="70%" r="55%">
      <stop offset="0" stop-color="#FFE9A6" stop-opacity=".95"/><stop offset=".35" stop-color="#FFC45A" stop-opacity=".45"/>
      <stop offset="1" stop-color="#FFB040" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="topoEscuro" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#050D24" stop-opacity=".92"/><stop offset=".38" stop-color="#0A1A3E" stop-opacity=".55"/>
      <stop offset=".6" stop-color="#0A1A3E" stop-opacity="0"/>
    </linearGradient>
    <pattern id="listras" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-48)">
      <rect width="14" height="3" fill="#fff"/>
    </pattern>
    <radialGradient id="atrasLogo" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#06122E" stop-opacity=".55"/><stop offset="1" stop-color="#06122E" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vinheta2" cx="50%" cy="50%" r="75%">
      <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/>
    </radialGradient>
    <filter id="suave"><feGaussianBlur stdDeviation="2"/></filter>
  </defs>
  <image href="data:image/jpeg;base64,{foto}" width="{FW}" height="{FH}" preserveAspectRatio="xMidYMid slice"
         style="filter: saturate(.55) brightness(.9) blur(2.5px)"/>
  <rect width="{FW}" height="{FH}" fill="url(#ceu)" style="mix-blend-mode: color" opacity=".85"/>
  <rect width="{FW}" height="{FH}" fill="url(#ceu)" style="mix-blend-mode: soft-light"/>
  <rect width="{FW}" height="{FH}" fill="url(#sol)" style="mix-blend-mode: screen"/>
  <rect width="{FW}" height="{FH}" fill="url(#topoEscuro)"/>
  <g fill="#fff">{estrelas}</g>
  <g style="mix-blend-mode: screen" opacity=".22">
    <circle cx="1180" cy="520" r="330" fill="url(#listras)"/>
    <circle cx="760" cy="690" r="300" fill="url(#listras)" opacity=".8"/>
    <rect x="-200" y="0" width="900" height="{FH}" fill="url(#listras)" opacity=".5" transform="skewX(-30)"/>
  </g>
  <ellipse cx="{FW/2}" cy="520" rx="640" ry="330" fill="url(#atrasLogo)"/>
  <rect width="{FW}" height="{FH}" fill="url(#vinheta2)"/>"""


def montar():
    a, l = v9.letras_inter()
    t = espessura(l)
    mag = EXTRUSAO * t
    prof = (mag * math.sin(math.radians(20)), mag * math.cos(math.radians(20)))
    todos = partes(a) + partes(l)
    x0, y0, x1, y1 = v9.unary_union(todos).bounds
    desloc = 600 - (x0 + x1) / 2
    fx = x0 + (x1 - x0) * FOCO_AZUL[0]
    fy = y0 + (y1 - y0) * FOCO_AZUL[1]
    corpo = [f'<g transform="translate({desloc:.1f} 0)">', filtro(x0, x1, y0, y1),
             # brilho azul que a luz lateral espalha no ar/fundo, concentrado no foco
             f'  <ellipse cx="{fx + 60:.0f}" cy="{fy + 30:.0f}" rx="{(x1-x0)*.45:.0f}" ry="{(y1-y0)*.55:.0f}" '
             f'fill="url(#focoAzul)" filter="url(#borrao)" opacity=".45"/>']
    corpo += [peca(p, prof) for p in todos]
    corpo.append("</g>")
    corpo.append(noticias(largura=x1 - x0))
    logo = "\n".join(corpo)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {FW} {FH}" width="{FW}" height="{FH}">'
            f'{DEFS}{fundo_assembleia()}\n<g transform="translate({FW/2} {FH/2}) scale({ESCALA}) translate(-600 -385)">\n{logo}\n</g>\n</svg>\n'), t, mag


if __name__ == "__main__":
    svg, t, mag = montar()
    (AQUI / "al-noticias-v13-assembleia.svg").write_text(svg, encoding="utf-8")
    print(f"fonte: {Path(FONTE).name} | traço ≈ {t:.0f}px | extrusão ≈ {mag:.0f}px (25%)")
