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
