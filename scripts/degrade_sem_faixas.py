#!/usr/bin/env python3
"""Gera um fundo em degradê SEM faixas (banding) para vídeo: interpolação em OKLab
com precisão float + dithering triangular. Use a imagem como fundo da página/cena
em vez de linear-gradient do CSS (que vira degraus depois da compressão).

Uso:
  python3 degrade_sem_faixas.py saida.png "0:#13151B,0.32:#1D2029,0.47:#7A2A10,0.58:#C24A16,0.68:#E8651A,0.84:#FF9A2E,1:#FFC15A"
Opções: --w 1920 --h 1080 --angulo 0 (0 = esquerda→direita, 90 = cima→baixo)
        --dither 3.2 (amplitude em níveis; 2.5–3.5 é invisível a olho nu)
"""
import argparse, numpy as np
from PIL import Image
ap=argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('stops')
ap.add_argument('--w',type=int,default=1920); ap.add_argument('--h',type=int,default=1080)
ap.add_argument('--angulo',type=float,default=0); ap.add_argument('--dither',type=float,default=3.2)
a=ap.parse_args()
def hx(c):return np.array([int(c[i:i+2],16) for i in (1,3,5)],float)/255
def s2l(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def l2s(c):return np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
M1=np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]])
M2=np.array([[.2104542553,.7936177850,-.0040720468],[1.9779984951,-2.4285922050,.4505937099],[.0259040371,.7827717662,-.8086757660]])
iM1,iM2=np.linalg.inv(M1),np.linalg.inv(M2)
st=[(float(p),hx(c)) for p,c in (s.split(':') for s in a.stops.split(','))]
P=np.array([p for p,_ in st]); L=np.array([M2@np.cbrt(M1@s2l(c)) for _,c in st])
yy,xx=np.mgrid[0:a.h,0:a.w].astype(float)
ang=np.radians(a.angulo); t=((xx+.5)/a.w)*np.cos(ang)+((yy+.5)/a.h)*np.sin(ang)
t=(t-t.min())/(t.max()-t.min())
k=np.clip(np.searchsorted(P,t,side='right')-1,0,len(P)-2)
u=(t-P[k])/(P[k+1]-P[k]); u=u*u*(3-2*u)          # cada transição com início/fim suaves
lab=L[k]+(L[k+1]-L[k])*u[...,None]
lms=np.einsum('ij,...j->...i',iM2,lab)**3
rgb=np.clip(l2s(np.einsum('ij,...j->...i',iM1,lms)),0,1)*255
rng=np.random.default_rng(5)
rgb+= (rng.random((a.h,a.w,1))-rng.random((a.h,a.w,1)))*a.dither
Image.fromarray(np.clip(np.round(rgb),0,255).astype(np.uint8)).save(a.out); print('ok',a.out)
