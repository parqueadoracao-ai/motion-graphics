#!/usr/bin/env python3
"""Fundo da vinheta Clip tecnológica (3:2, 1920x1280): branco no centro, gelo azulado nas bordas.
Degradê radial em OKLab + dithering (sem faixas após a compressão). Gera public/clip-tech/fundo.png (ou fundo-LxA.png: python3 scripts/clip-tech-fundo.py 640 256)."""
import os, sys, numpy as np
from PIL import Image
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1920, 1280)
CENTRO, BORDA = "#FFFFFF", "#E3E9F2"
def hx(c): return np.array([int(c[i:i+2], 16) for i in (1, 3, 5)], float) / 255
def s2l(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def l2s(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
lab = lambda c: M2 @ np.cbrt(M1 @ s2l(hx(c)))
A, B = lab(CENTRO), lab(BORDA)
yy, xx = np.mgrid[0:H, 0:W].astype(float)
r = np.hypot((xx + .5 - W / 2) / (W * .6), (yy + .5 - H / 2) / (H * .6))
t = np.clip((r - .3) / .9, 0, 1); t = t * t * (3 - 2 * t)
L = A + (B - A) * t[..., None]
lms = np.einsum('ij,...j->...i', np.linalg.inv(M2), L) ** 3
rgb = np.clip(l2s(np.einsum('ij,...j->...i', np.linalg.inv(M1), lms)), 0, 1) * 255
rng = np.random.default_rng(5)
rgb += (rng.random((H, W, 1)) - rng.random((H, W, 1))) * 3.2
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
Image.fromarray(np.clip(np.round(rgb), 0, 255).astype(np.uint8)).save(raiz + ("/public/clip-tech/fundo.png" if (W, H) == (1920, 1280) else f"/public/clip-tech/fundo-{W}x{H}.png"))
print("ok")
