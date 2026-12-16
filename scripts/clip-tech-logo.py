#!/usr/bin/env python3
"""Lê public/clip-tech/logo.svg (logo do cliente, sem alterar) e gera src/clip-tech/logo.ts com cada forma,
as transformações dos grupos (concatenadas, de fora para dentro) e a cor. Uso: python3 scripts/clip-tech-logo.py"""
import json, os, re, xml.etree.ElementTree as ET
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NS = "{http://www.w3.org/2000/svg}"
raiz = ET.parse(RAIZ + "/public/clip-tech/logo.svg").getroot()
formas = []
def anda(el, trans):
    for f in el:
        t = trans + ([f.get("transform")] if f.get("transform") else [])
        tag = f.tag.replace(NS, "")
        if tag == "g":
            anda(f, t)
        elif tag in ("path", "circle"):
            estilo = f.get("style") or ""
            m = re.search(r"fill:(rgb\([^)]*\))", estilo)
            # regra de preenchimento: a do próprio elemento ou, se não houver, a da raiz do SVG (evenodd)
            r = re.search(r"fill-rule:(\w+)", estilo) or re.search(r"fill-rule:(\w+)", raiz.get("style") or "")
            item = {"tipo": tag, "transform": " ".join(t), "fill": m.group(1) if m else "rgb(0,0,0)",
                    "regra": r.group(1) if r else "nonzero"}
            if tag == "path": item["d"] = f.get("d")
            else: item.update(cx=float(f.get("cx")), cy=float(f.get("cy")), r=float(f.get("r")))
            formas.append(item)
anda(raiz, [])
# nomes na ordem do arquivo
nomes = ["p", "l", "i", "p-haste", "i-pingo", "C", "ponto", "verm", "verd", "azul"] + [f"letra{k}" for k in range(9)]
assert len(formas) == len(nomes), len(formas)
for n, f in zip(nomes, formas): f["nome"] = n
ts = "// Gerado por scripts/clip-tech-logo.py a partir de public/clip-tech/logo.svg (SVG do cliente). Não edite.\n"
ts += 'export type Forma = { nome: string; tipo: string; transform: string; fill: string; regra: "evenodd" | "nonzero"; d?: string; cx?: number; cy?: number; r?: number };\n'
ts += f"export const FORMAS: Forma[] = {json.dumps(formas, ensure_ascii=False)};\n"
open(RAIZ + "/src/clip-tech/logo.ts", "w").write(ts)
print("ok", len(formas))
