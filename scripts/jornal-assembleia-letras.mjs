// Gera src/jornal-assembleia/letras.ts: contorno vetorial de cada letra do nome "JORNAL DA ASSEMBLEIA"
// na fonte Inter (a mesma do vídeo), para desenhar as letras com uma linha de 0 a 100%.
// Uso: node scripts/jornal-assembleia-letras.mjs
import fs from "node:fs";
import opentype from "opentype.js";

const PALAVRAS = [
  { nome: "JORNAL", peso: 900, tamanho: 192, alturaLinha: 0.95 },
  { nome: "ASSEMBLEIA", peso: 800, tamanho: 100, alturaLinha: 1 },
];
const saida = {};
for (const w of PALAVRAS) {
  const buf = fs.readFileSync(`node_modules/@fontsource/inter/files/inter-latin-${w.peso}-normal.woff`);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const upm = font.unitsPerEm;
  const asc = font.tables.hhea.ascender / upm;
  const desc = -font.tables.hhea.descender / upm;
  // linha da base dentro da caixa da linha (meia entrelinha + ascendente), como o navegador posiciona
  const base = ((w.alturaLinha - (asc + desc)) / 2 + asc) * w.tamanho;
  const letras = {};
  for (const c of new Set(w.nome)) {
    const g = font.charToGlyph(c);
    letras[c] = { d: g.getPath(0, base, w.tamanho).toPathData(2), avanco: (g.advanceWidth / upm) * w.tamanho };
  }
  saida[w.nome] = { base, letras };
}
fs.writeFileSync(
  "src/jornal-assembleia/letras.ts",
  `// Gerado por scripts/jornal-assembleia-letras.mjs (contornos da Inter). Não editar à mão.\n` +
    `// Coordenadas em px, origem no canto superior esquerdo da caixa de cada letra (linha da base em "base").\n` +
    `export const LETRAS: Record<string, { base: number; letras: Record<string, { d: string; avanco: number }> }> = ${JSON.stringify(saida)};\n`,
);
console.log("ok", Object.keys(saida).map((k) => `${k}: ${Object.keys(saida[k].letras).join("")}`).join(" | "));
