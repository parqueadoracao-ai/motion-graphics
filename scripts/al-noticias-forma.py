"""Exporta o contorno do AL (fonte Inter ExtraBold, travessa do A solta) para src/al-noticias/forma.ts.
Unidades 3D: altura do AL = 2, centrado na origem, y para cima. Rode: python3 scripts/al-noticias-forma.py"""
import json, sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "logos" / "al-noticias"))
import gerar_v9 as v9
from gerar import partes
from shapely.ops import unary_union

a, l = v9.letras_inter()
todos = partes(a) + partes(l)
x0, y0, x1, y1 = unary_union(todos).bounds
k = 2 / (y1 - y0)
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
conv = lambda c: [[round((x - cx) * k, 4), round(-(y - cy) * k, 4)] for x, y in list(c)[:-1]]
pecas = [{"ext": conv(p.exterior.coords), "furos": [conv(i.coords) for i in p.interiors]} for p in todos]
largura = round((x1 - x0) * k, 4)
saida = RAIZ / "src" / "al-noticias" / "forma.ts"
saida.write_text(
    "// Gerado por scripts/al-noticias-forma.py — contorno do AL (Inter ExtraBold, travessa do A solta).\n"
    "// Unidades 3D: altura 2, centrado na origem, y para cima.\n"
    "export type Peca = { ext: [number, number][]; furos: [number, number][][] };\n"
    f"export const LARGURA_AL = {largura};\n"
    f"export const PECAS: Peca[] = {json.dumps(pecas)};\n", encoding="utf-8")
print(saida, len(pecas), "peças, largura", largura)
