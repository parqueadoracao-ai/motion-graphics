"""v6 do logo "AL Notícias": modelo pontiaguda, A e L juntos, chanfro arredondado
(curva suave entre a frente e a lateral da peça 3D) com luz azul neon atuando nessa curva.
O arredondado vem de um mapa de altura (borda desfocada) iluminado por feSpecularLighting."""
from pathlib import Path
from shapely.affinity import translate
from gerar import W, H, DEFS, AZUL, letras, partes, d, noticias, unary_union, bordas

VAO = 14            # vão entre o A e o L
RAIO = 2.6          # raio do chanfro arredondado (desfoque do mapa de altura)
PROF = (4, 12)      # extrusão ≈ 20% da espessura do traço (T = 64)
LUZ = lambda nx, ny: nx > .25 or ny > .55   # bordas voltadas para a luz azul (direita e baixo)

EXTRA = f"""
  <defs>
    <linearGradient id="frente" x1="0" y1="190" x2="0" y2="470" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#E9ECF0"/><stop offset=".45" stop-color="#BFC5CD"/>
      <stop offset=".62" stop-color="#9AA1AB"/><stop offset=".82" stop-color="#CDD2D9"/>
      <stop offset="1" stop-color="#8A919B"/>
    </linearGradient>
    <filter id="bisel" filterUnits="userSpaceOnUse" x="0" y="0" width="{W}" height="{H}"
            color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="{RAIO}" result="alt"/>
      <!-- sombreamento da curva: escurece onde a borda cai para a lateral -->
      <feDiffuseLighting in="alt" surfaceScale="4" diffuseConstant="1" lighting-color="#fff" result="dif">
        <feDistantLight azimuth="235" elevation="55"/>
      </feDiffuseLighting>
      <feComposite in="SourceGraphic" in2="dif" operator="arithmetic" k1="1.18" k2="0" k3="0" k4="0" result="base"/>
      <!-- reflexo branco da luz principal (cima/esquerda) -->
      <feSpecularLighting in="alt" surfaceScale="4" specularConstant="1.1" specularExponent="60"
                          lighting-color="#fff" result="sb">
        <feDistantLight azimuth="235" elevation="38"/>
      </feSpecularLighting>
      <feComposite in="sb" in2="SourceAlpha" operator="in" result="sb2"/>
      <!-- luz azul neon rasante (baixo/direita): pega só a curva do chanfro -->
      <feSpecularLighting in="alt" surfaceScale="4" specularConstant="2.6" specularExponent="22"
                          lighting-color="#1C7BFF" result="az0">
        <feDistantLight azimuth="0" elevation="14"/>
      </feSpecularLighting>
      <feSpecularLighting in="alt" surfaceScale="4" specularConstant="2.6" specularExponent="22"
                          lighting-color="#1C7BFF" result="az45">
        <feDistantLight azimuth="45" elevation="14"/>
      </feSpecularLighting>
      <feSpecularLighting in="alt" surfaceScale="4" specularConstant="2.6" specularExponent="22"
                          lighting-color="#1C7BFF" result="az90">
        <feDistantLight azimuth="90" elevation="14"/>
      </feSpecularLighting>
      <feComposite in="az0" in2="az45" operator="arithmetic" k2="1" k3="1" result="az01"/>
      <feComposite in="az01" in2="az90" operator="arithmetic" k2="1" k3="1" result="az"/>
      <feComposite in="az" in2="SourceAlpha" operator="in" result="az2"/>
      <feGaussianBlur in="az2" stdDeviation="1.2" result="az3"/>
      <feComposite in="base" in2="sb2" operator="arithmetic" k2="1" k3=".55" result="c1"/>
      <feComposite in="c1" in2="az3" operator="arithmetic" k2="1" k3="1.35" result="c2"/>
      <feComposite in="c2" in2="SourceAlpha" operator="in"/>
    </filter>
    <filter id="vaza" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="vazaFora" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>"""


def peca(poly, ident):
    px, py = PROF
    n = 16
    lados = "".join(f'<path d="{d(poly, px*i/n, py*i/n)}"/>' for i in range(n, 0, -1))
    luz = bordas(poly, LUZ)
    return "\n".join([
        f'  <g filter="url(#sombra)"><g fill="url(#lado)">{lados}</g></g>',
        # brilho azul que escapa pela borda acesa, sobre a lateral e o fundo
        f'  <path d="{luz}" transform="translate({px*.5} {py*.5})" fill="none" stroke="{AZUL}" '
        f'stroke-width="12" opacity=".65" filter="url(#vazaFora)"/>',
        f'  <clipPath id="f{ident}"><path d="{d(poly)}"/></clipPath>',
        f'  <g filter="url(#bisel)"><path d="{d(poly)}" fill="url(#frente)"/>'
        f'<rect width="{W}" height="{H}" fill="url(#reflexo)" clip-path="url(#f{ident})"/></g>',
        # vazamento leve da luz azul sobre a frente
        f'  <g clip-path="url(#f{ident})"><path d="{luz}" fill="none" stroke="#2A8CFF" '
        f'stroke-width="18" opacity=".32" filter="url(#vaza)"/></g>',
        # luz forte exatamente na junção da frente com a extrusão
        f'  <path d="{luz}" fill="none" stroke="#1C7BFF" stroke-width="4" stroke-linecap="round" '
        f'stroke-linejoin="round" filter="url(#neon)"/>',
        f'  <path d="{luz}" fill="none" stroke="#D6EEFF" stroke-width="1.3" stroke-linecap="round" '
        f'stroke-linejoin="round"/>',
    ])


def montar():
    a, l = letras("pontiaguda")
    while l.distance(a) > VAO:
        l = translate(l, -1, 0)
    x0, _, x1, _ = unary_union([a, l]).bounds
    corpo = [f'<g transform="translate({600 - (x0 + x1) / 2:.1f} 0)">',
             f'  <ellipse cx="{(x0+x1)/2:.0f}" cy="500" rx="260" ry="40" fill="{AZUL}" opacity=".18" filter="url(#halo)"/>']
    corpo += [peca(p, i) for i, p in enumerate(partes(a) + partes(l))]
    corpo.append("</g>")
    corpo.append(noticias(fonte="Inter", peso=900, tam=58, esp=24))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{DEFS}{EXTRA}\n'
            f'  <rect width="100%" height="100%" fill="url(#fundo)"/>\n' + "\n".join(corpo) + "\n</svg>\n")


if __name__ == "__main__":
    (Path(__file__).parent / "al-noticias-v6-chanfro-fino.svg").write_text(montar(), encoding="utf-8")
