"""Brilho do flare da vinheta AL Notícias em PNG com dithering (sem faixas). Saída: public/al-noticias/flare.png"""
import numpy as np
from PIL import Image
N = 600
yy, xx = np.mgrid[0:N, 0:N].astype(float)
r = np.hypot(xx - N / 2 + .5, yy - N / 2 + .5) / (N / 2)
a = np.clip(1 - r, 0, 1) ** 2.2 * 0.38 * 255
rng = np.random.default_rng(3)
a += (rng.random((N, N)) - rng.random((N, N))) * 3.2 * (a > 0.5)
img = np.zeros((N, N, 4), np.uint8)
img[..., 0], img[..., 1], img[..., 2] = 222, 236, 255
img[..., 3] = np.clip(np.round(a), 0, 255)
Image.fromarray(img, "RGBA").save("public/al-noticias/flare.png")
print("ok")
