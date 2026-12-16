#!/usr/bin/env python3
"""Separa a imagem ORIGINAL do logo Clip Produções em camadas (PNG com transparência), sem redesenhar nada.
Cada pixel vai para exatamente uma camada, com "cor para alfa" contra o branco: as camadas empilhadas
sobre fundo branco reproduzem a imagem original pixel a pixel.
Entrada: public/clip-logo/original.png (fundo branco). Saída: public/clip-logo/camadas/*.png (1920x1280, 3:2)."""
import os, numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1920, 1280
img = Image.open(RAIZ + "/public/clip-logo/original.png").convert("RGB")
S = H / img.height
lw = round(img.width * S)
OX = (W - lw) // 2
tela = Image.new("RGB", (W, H), (255, 255, 255))
tela.paste(img.resize((lw, H), Image.LANCZOS), (OX, 0))
tela.save(RAIZ + "/public/clip-logo/original-3x2.png")
c = np.asarray(tela).astype(float)

# cor para alfa (contra branco): menor alfa que explica o pixel; composto sobre branco = original
alfa = ((255 - c) / 255).max(2)
seguro = np.maximum(alfa, 1e-6)[..., None]
cor = np.clip((c - (1 - alfa[..., None]) * 255) / seguro, 0, 255)

# coordenadas no espaço da imagem original
yy, xx = np.mgrid[0:H, 0:W].astype(float)
X, Y = (xx - OX) / S, yy / S

def dist_gota(hx, hy, r, tx, ty):
    """distância (em px da imagem original) até a borda da gota; negativa por dentro"""
    vx, vy = tx - hx, ty - hy
    t = np.clip(((X - hx) * vx + (Y - hy) * vy) / (vx * vx + vy * vy), 0, 1)
    return np.hypot(X - (hx + t * vx), Y - (hy + t * vy)) - (r + (4 - r) * t)

MARGEM = 17  # pega o contorno prateado e a sombra de cada pétala
D = np.stack([np.hypot(X - 291, Y - 451) - 22 + 6,
              dist_gota(338, 349, 23, 316, 405),
              dist_gota(397, 390, 23, 336, 424),
              dist_gota(399, 464, 23, 346, 450)])
dono = D.argmin(0)
perto = D.min(0) < MARGEM
ponto, verm, verd, azul = [perto & (dono == k) for k in range(4)]
petalas = ponto | verm | verd | azul
C = (X < 436) & ~petalas
l = (X >= 436) & (X < 492) & ~petalas
i = (X >= 492) & (X < 556)
p = (X >= 556) & (X < 667) & ((Y < 528) | (X < 612))
slogan = (X >= 612) & (Y >= 528)
capsula = (X >= 667) & (Y < 528)
camadas = {"c": C, "ponto": ponto, "verm": verm, "verd": verd, "azul": azul,
           "l": l, "i": i, "p": p, "capsula": capsula, "slogan": slogan}
soma = sum(m.astype(int) for m in camadas.values())
assert soma.max() == 1 and soma.min() == 1, "cada pixel em exatamente uma camada"

os.makedirs(RAIZ + "/public/clip-logo/camadas", exist_ok=True)
recomp = np.full((H, W, 3), 255.0)
for nome, m in camadas.items():
    a = np.where(m, alfa, 0)
    rgba = np.dstack([cor, a * 255]).round().clip(0, 255).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(RAIZ + f"/public/clip-logo/camadas/{nome}.png", optimize=True)
    ar = rgba[..., 3:4] / 255
    recomp = rgba[..., :3] * ar + recomp * (1 - ar)
erro = np.abs(recomp - c).max()
print(f"escala {S:.4f}, deslocamento x {OX}, erro máximo da recomposição: {erro:.2f} níveis")
