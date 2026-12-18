"""Gera 4 protótipos do logo "AL Notícias" em SVG (A metálico + L com luz neon)."""
from pathlib import Path

OUT = Path(__file__).parent
W, H = 1200, 800

# Formas (viewBox 1200x800), letras inclinadas como na referência
A = "M160 500 L398 180 Q404 172 414 172 L468 172 Q480 172 484 182 L596 480 L526 480 L434 258 L234 480 Z"
A_BAR = "M296 432 Q306 392 346 392 L486 392 L502 432 Z"
L = ("M722 172 L792 172 L742 398 L1078 382 Q1086 382 1082 389 L1036 468 Q1030 478 1018 478 "
     "L676 478 Q656 478 661 458 Z")

def defs(cor, cor2):
    return f"""
  <defs>
    <radialGradient id="fundo" cx="50%" cy="42%" r="70%">
      <stop offset="0" stop-color="#151a24"/><stop offset="1" stop-color="#030406"/>
    </radialGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f4f6f9"/><stop offset=".35" stop-color="#aeb4bd"/>
      <stop offset=".55" stop-color="#d9dde3"/><stop offset="1" stop-color="#5d636c"/>
    </linearGradient>
    <linearGradient id="metalEsc" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#d0d4da"/><stop offset="1" stop-color="#6a7079"/>
    </linearGradient>
    <linearGradient id="vidro" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2a3140"/><stop offset=".6" stop-color="#10141c"/><stop offset="1" stop-color="#07090d"/>
    </linearGradient>
    <linearGradient id="cheio" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{cor2}"/><stop offset="1" stop-color="{cor}"/>
    </linearGradient>
    <linearGradient id="linha" x1="0" x2="1">
      <stop offset="0" stop-color="{cor}" stop-opacity="0"/><stop offset=".5" stop-color="{cor2}"/>
      <stop offset="1" stop-color="{cor}" stop-opacity="0"/>
    </linearGradient>
    <filter id="brilho" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="10" result="b1"/><feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b2"/>
      <feMerge><feMergeNode in="b1"/><feMergeNode in="b2"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="160%">
      <feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#000" flood-opacity=".7"/>
    </filter>
  </defs>"""

def svg(corpo, cor, cor2, fundo=True):
    bg = '<rect width="100%" height="100%" fill="url(#fundo)"/>' if fundo else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
            f'{defs(cor, cor2)}\n  {bg}\n{corpo}\n</svg>\n')

def a_metal():
    return f"""  <g filter="url(#sombra)" transform="translate(-23 0)">
    <path d="{A}" fill="url(#metal)"/>
    <path d="{A_BAR}" fill="url(#metalEsc)"/>
  </g>"""

def l_neon(cor, cor2):
    return f"""  <g transform="translate(-23 0)">
  <path d="{L}" fill="url(#vidro)" filter="url(#sombra)"/>
  <path d="{L}" fill="none" stroke="{cor}" stroke-width="7" stroke-linejoin="round" filter="url(#brilho)"/>
  <path d="{L}" fill="none" stroke="{cor2}" stroke-width="2" stroke-linejoin="round"/>
  </g>"""

def texto(txt, y, tam, cor, peso=300, esp=34, extra=""):
    return (f'  <text x="{600 + esp / 2:g}" y="{y}" text-anchor="middle" font-family="Inter, Arial, sans-serif" '
            f'font-size="{tam}" font-weight="{peso}" letter-spacing="{esp}" fill="{cor}" {extra}>{txt}</text>')

prot = {}

# 1 — Fiel à referência: A metálico, L neon azul, NOTÍCIAS espaçado com linha de luz
c, c2 = "#1E7BFF", "#8CC8FF"
prot["1-neon-azul"] = svg("\n".join([
    a_metal(), l_neon(c, c2),
    texto("NOTÍCIAS", 600, 64, "#C9D0DA", 300, 40),
    f'  <rect x="330" y="636" width="540" height="3" fill="url(#linha)" filter="url(#brilho)"/>',
    texto("INFORMAÇÃO COM CREDIBILIDADE", 690, 20, "#7E8796", 400, 12),
]), c, c2)

# 2 — Vermelho jornalístico: L neon vermelho, NOTÍCIAS dentro de faixa
c, c2 = "#FF2D3F", "#FF9AA4"
prot["2-neon-vermelho"] = svg("\n".join([
    a_metal(), l_neon(c, c2),
    f'  <path d="M330 552 L880 552 L860 640 L310 640 Z" fill="url(#cheio)" filter="url(#sombra)"/>',
    texto("NOTÍCIAS", 616, 58, "#FFFFFF", 700, 30),
]), "#B3001B", c)

# 3 — Sólido: A metálico + L preenchido em gradiente azul-ciano (melhor para tamanhos pequenos)
c, c2 = "#0A5BFF", "#2FD3FF"
prot["3-solido-ciano"] = svg("\n".join([
    a_metal(),
    f'  <g transform="translate(-23 0)"><path d="{L}" fill="url(#cheio)" filter="url(#sombra)"/>',
    f'  <path d="{L}" fill="none" stroke="#bff3ff" stroke-opacity=".5" stroke-width="2"/></g>',
    texto("NOTÍ<tspan fill=\"#2FD3FF\">CIAS</tspan>", 610, 76, "#F5F7FA", 800, 26),
    f'  <rect x="380" y="650" width="440" height="4" rx="2" fill="url(#linha)"/>',
]), c, c2)

# 4 — Selo: AL dentro de moldura com cantos cortados, NOTÍCIAS dourado
c, c2 = "#FFB21E", "#FFE2A0"
moldura = "M150 90 L1050 90 L1050 650 L990 710 L150 710 Z"
prot["4-selo-dourado"] = svg("\n".join([
    f'  <path d="{moldura}" fill="none" stroke="{c}" stroke-opacity=".35" stroke-width="3"/>',
    f'  <g transform="translate(600 330) scale(.78) translate(-600 -325)">',
    a_metal(), l_neon(c, c2), "  </g>",
    f'  <rect x="330" y="540" width="540" height="2" fill="url(#linha)"/>',
    texto("NOTÍCIAS", 628, 64, "#F5F7FA", 600, 40),
]), "#E08A00", c)

for nome, conteudo in prot.items():
    (OUT / f"al-noticias-{nome}.svg").write_text(conteudo, encoding="utf-8")
    print(nome)
