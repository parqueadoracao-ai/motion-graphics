// Caixa de cada forma no SVG do cliente (x0, y0, x1, y1), medida no Chrome; usada para partículas e varreduras.
export const CAIXAS: Record<string, [number, number, number, number]> = {
  p: [1373.4, 371.5, 1586.9, 674.5],
  l: [1068, 285.5, 1155.4, 686.4],
  i: [1194, 370.4, 1281.4, 686.4],
  "p-haste": [1320.1, 349.4, 1407.5, 755.3],
  "i-pingo": [1194, 285.5, 1281.4, 336.1],
  C: [182.7, 152.2, 908.9, 963],
  ponto: [559.5, 456.6, 705.4, 602.5],
  verm: [603.1, 92.8, 884.9, 468.2],
  verd: [679.5, 228.5, 1062, 547.4],
  azul: [703.8, 411.9, 1074.8, 679.8],
  letras: [1068, 759.1, 1586.9, 866.9],
};
// Pontas das pétalas (no SVG), de onde elas crescem
export const PONTAS: Record<string, [number, number]> = {
  verm: [694.5, 431.8],
  verd: [729.1, 460.6],
  azul: [735.5, 504.4],
};
