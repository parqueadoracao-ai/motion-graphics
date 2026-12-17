#!/usr/bin/env python3
"""Gera as imagens auxiliares da vinheta Jornal da Assembleia (sem faixas: float + dithering).
  public/jornal-assembleia/fundo.png        degradê radial navy (OKLab)
  public/jornal-assembleia/vinheta.png      escurecimento das bordas (RGBA)
  public/jornal-assembleia/fundo-final.png  fachada desfocada e escurecida para a cartela final
Uso: python3 scripts/jornal-assembleia-assets.py"""
import numpy as np
from PIL import Image, ImageFilter
D = "public/jornal-assembleia/"
W, H = 1920, 1080
rng = np.random.default_rng(5)
def dither(shape, amp=3.2): return (rng.random(shape) - rng.random(shape)) * amp
def hx(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def s2l(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def l2s(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
iM1, iM2 = np.linalg.inv(M1), np.linalg.inv(M2)
yy, xx = np.mgrid[0:H, 0:W].astype(float)
ss = lambda u: u * u * (3 - 2 * u)

# 1) fundo radial
st = [(0, '#17357A'), (0.35, '#0B1C45'), (0.7, '#050C20'), (1, '#02040A')]
P = np.array([p for p, _ in st]); L = np.array([M2 @ np.cbrt(M1 @ s2l(hx(c))) for _, c in st])
t = np.clip(np.sqrt(((xx - W * .5) / (W * .62)) ** 2 + ((yy - H * .42) / (H * .75)) ** 2), 0, 1)
k = np.clip(np.searchsorted(P, t, side='right') - 1, 0, len(P) - 2)
u = ss((t - P[k]) / (P[k + 1] - P[k]))
lab = L[k] + (L[k + 1] - L[k]) * u[..., None]
rgb = np.clip(l2s(np.einsum('ij,...j->...i', iM1, np.einsum('ij,...j->...i', iM2, lab) ** 3)), 0, 1) * 255
Image.fromarray(np.clip(np.round(rgb + dither((H, W, 1))), 0, 255).astype(np.uint8)).save(D + "fundo.png")

# 2) vinheta: bordas escuras + base mais escura (legibilidade dos textos)
r = np.sqrt(((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .62)) ** 2)
a = ss(np.clip((r - .45) / .65, 0, 1)) * .85
base = ss(np.clip((yy / H - .45) / .55, 0, 1)) * .55
a = 1 - (1 - a) * (1 - base)
A = np.clip(np.round(a * 255 + dither((H, W))), 0, 255).astype(np.uint8)
col = np.zeros((H, W, 3), np.uint8); col[...] = (2, 6, 17)
Image.fromarray(np.dstack([col, A]), "RGBA").save(D + "vinheta.png")

# 3) fundo da cartela final: fachada desfocada, fria e escura
im = Image.open(D + "fachada-bandeiras.jpg").convert("RGB").resize((W, int(W * 1335 / 2000)), Image.LANCZOS)
im = im.crop((0, (im.height - H) // 2, W, (im.height - H) // 2 + H)).filter(ImageFilter.GaussianBlur(40))
f = np.asarray(im).astype(float) / 255
g = f.mean(2, keepdims=True)
f = g + (f - g) * .5                                   # dessatura
tint = np.array([.06, .20, .70])                       # azul institucional
f = (f * .35 + tint * g * 1.5) * .5             # escurece e esfria
Image.fromarray(np.clip(np.round(f * 255 + dither((H, W, 1))), 0, 255).astype(np.uint8)).save(D + "fundo-final.png")
print("ok")

# 4) fundos por edição (1ª edição 13h30 e 2ª edição 19h) + clarão branco atrás da logo
#    fundo-<ed>.png  degradê radial OKLab com manchas de luz (sem clarão)
#    clarao-<ed>.png clarão branco com halo da cor da edição, RGBA, animado na cartela
EDICOES = {
    "13h30": dict(stops=[(0, "#3A8CE0"), (.35, "#1F6CC8"), (.7, "#114A9C"), (1, "#0A2F6B")], centro=(1150, 250, 1700, 1150),
                  manchas=[(1920, 0, 260, .6, "#FFC873"), (1840, 40, 150, .45, "#FFE7B8"), (1500, 120, 380, .25, "#5AA6F0"),
                           (150, 1000, 420, .45, "#0A2A63"), (1850, 1050, 300, .35, "#0B3474")], halo="#BFE0FF"),
    "19h": dict(stops=[(0, "#2A2F86"), (.35, "#1D1F63"), (.7, "#121444"), (1, "#090A26")], centro=(1100, 380, 1600, 1050),
                manchas=[(1750, 950, 420, .55, "#4A2A8E"), (1450, 1080, 300, .35, "#7A3FA8"), (200, 120, 380, .4, "#0B0D2E"),
                         (1300, 150, 420, .3, "#2D3C9E")], halo="#A9B4FF"),
}
for ed, c in EDICOES.items():
    P = np.array([p for p, _ in c["stops"]]); L = np.array([M2 @ np.cbrt(M1 @ s2l(hx(h))) for _, h in c["stops"]])
    cx, cy, rx, ry = c["centro"]
    t = np.clip(np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2), 0, 1)
    k = np.clip(np.searchsorted(P, t, side='right') - 1, 0, len(P) - 2)
    u = ss((t - P[k]) / (P[k + 1] - P[k]))
    lab = L[k] + (L[k + 1] - L[k]) * u[..., None]
    lin = np.einsum('ij,...j->...i', iM1, np.einsum('ij,...j->...i', iM2, lab) ** 3)
    for x0, y0, s, a_, h in c["manchas"]:
        g = np.exp(-(((xx - x0) ** 2 + (yy - y0) ** 2) / (2 * s * s)))[..., None] * a_
        lin = lin + (s2l(hx(h)) - lin) * g
    rgb = np.clip(l2s(np.clip(lin, 0, 1)), 0, 1) * 255
    Image.fromarray(np.clip(np.round(rgb + dither((H, W, 1))), 0, 255).astype(np.uint8)).save(D + f"fundo-{ed}.png")
    # clarão: núcleo branco-azulado firme + halo da edição, alfa com dithering (900x900, centro no meio)
    S = 900; y2, x2 = np.mgrid[0:S, 0:S].astype(float); r = np.sqrt((x2 - S / 2) ** 2 + (y2 - S / 2) ** 2)
    nucleo = (1 - ss(np.clip((r - 110) / 120, 0, 1))) * .95
    brilho = (1 - ss(np.clip((r - 110) / 310, 0, 1))) ** 2 * .45
    a_ = 1 - (1 - nucleo) * (1 - brilho)
    w_n = np.where(a_ > 0, nucleo / np.maximum(a_, 1e-6), 0)[..., None]
    cor = hx("#ECF2FF") * w_n + hx(c["halo"]) * (1 - w_n)
    A = np.clip(np.round(a_ * 255 + dither((S, S))), 0, 255).astype(np.uint8)
    Image.fromarray(np.dstack([np.clip(np.round(cor * 255), 0, 255).astype(np.uint8), A]), "RGBA").save(D + f"clarao-{ed}.png")
print("ok edições")

# 5) gradientes de cor sobre as fotos (estilo telejornal) + retícula de pontinhos discreta
#    grad-escuro-<ed>.png  cor escura da edição entrando pelo canto inferior esquerdo (base dos textos)
#    grad-cor-<ed>.png     cor viva da edição vindo do canto superior direito (aplicada em "screen")
#    pontos.png            retícula de pontos brancos que crescem em direção ao canto (2200x1300, para deslizar)
GRAD = {"13h30": dict(escuro="#06235A", cor="#2AA0FF"), "19h": dict(escuro="#0D0A36", cor="#8A3CFF")}
GW, GH = 2200, 1080
gy, gx = np.mgrid[0:GH, 0:GW].astype(float)
for ed, c in GRAD.items():
    # diagonal: 0 no canto inferior esquerdo, 1 no superior direito
    d = ((gx / GW) * .62 + (1 - gy / GH) * .38)
    a = (1 - ss(np.clip((d - .08) / .55, 0, 1))) * .9
    col = np.zeros((GH, GW, 3), np.uint8); col[...] = np.round(hx(c["escuro"]) * 255)
    A = np.clip(np.round(a * 255 + dither((GH, GW))), 0, 255).astype(np.uint8)
    Image.fromarray(np.dstack([col, A]), "RGBA").save(D + f"grad-escuro-{ed}.png")
    # cor viva: elipse grande no alto à direita, opaca (o brilho vem do modo screen + opacidade no vídeo)
    r = np.sqrt(((gx - GW * .95) / (GW * .55)) ** 2 + ((gy + GH * .1) / (GH * .85)) ** 2)
    b = (1 - ss(np.clip(r, 0, 1)))[..., None]
    rgb = s2l(hx(c["cor"])) * b
    rgb = np.clip(l2s(rgb), 0, 1) * 255
    Image.fromarray(np.clip(np.round(rgb + dither((GH, GW, 1))), 0, 255).astype(np.uint8)).save(D + f"grad-cor-{ed}.png")
# retícula: supersample 3x para pontos lisos
PW, PH, SS, PASSO = 2200, 1300, 3, 16
big = np.zeros((PH * SS, PW * SS), np.float32)
ys, xs = np.mgrid[0:PH * SS, 0:PW * SS]
cxs = (xs // (PASSO * SS)) * PASSO * SS + PASSO * SS / 2
cys = (ys // (PASSO * SS)) * PASSO * SS + PASSO * SS / 2
# tamanho do ponto: grande no canto superior direito, some em direção ao centro
dd = np.sqrt(((cxs / SS - PW) / (PW * .55)) ** 2 + ((cys / SS) / (PH * .75)) ** 2)
rad = (1 - ss(np.clip(dd, 0, 1))) * 3.0 * SS
big = np.clip(rad - np.sqrt((xs - cxs) ** 2 + (ys - cys) ** 2) + .5, 0, 1).astype(np.float32)
del xs, ys, cxs, cys, dd, rad
al = big.reshape(PH, SS, PW, SS).mean((1, 3))
A = np.clip(np.round(al * 255), 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([np.full((PH, PW, 3), 255, np.uint8), A]), "RGBA").save(D + "pontos.png")
print("ok gradientes e pontos")

# 6) flare quente e discreto (núcleo + halo + traço anamórfico) e "fantasma" do flare, RGBA com dithering
FW, FH = 1000, 360
fy, fx = np.mgrid[0:FH, 0:FW].astype(float)
r = np.sqrt((fx - FW / 2) ** 2 + (fy - FH / 2) ** 2)
nuc = np.exp(-(r / 14) ** 2)
halo = np.exp(-(r / 70) ** 2) * .55 + np.exp(-(r / 160) ** 2) * .18
traco = np.exp(-((fy - FH / 2) / 2.2) ** 2) * np.exp(-((fx - FW / 2) / 330) ** 2) * .55
a = np.clip(nuc + halo + traco, 0, 1)
quente, branco = hx("#FFB45C"), hx("#FFF4E0")
w = np.clip(nuc + traco * .6, 0, 1)[..., None]
cor = branco * w + quente * (1 - w)
A = np.clip(np.round(a * 255 + dither((FH, FW))), 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([np.round(cor * 255).astype(np.uint8), A]), "RGBA").save(D + "flare.png")
S = 200; gy2, gx2 = np.mgrid[0:S, 0:S].astype(float); r = np.sqrt((gx2 - S / 2) ** 2 + (gy2 - S / 2) ** 2)
a = (ss(np.clip(r / 70, 0, 1)) * (1 - ss(np.clip((r - 70) / 18, 0, 1)))) * .35 + (1 - ss(np.clip(r / 88, 0, 1))) * .08
col = np.zeros((S, S, 3), np.uint8); col[...] = np.round(hx("#FFC98A") * 255)
A = np.clip(np.round(a * 255 + dither((S, S))), 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([col, A]), "RGBA").save(D + "flare-fantasma.png")
print("ok flare")
