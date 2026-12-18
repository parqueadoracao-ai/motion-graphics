// Anéis deitados num plano em perspectiva (eixo Z), bem finos, com pontinhos marcando — substituem as ondas
// da assinatura final. Os anéis se afastam devagar do centro e os pontinhos giram devagar.
import React from "react";
import { Easing, interpolate } from "remotion";

const W = 1920;
const H = 1080;
const F = 900; // distância focal
const HORIZONTE = 600; // y do horizonte na tela
const ALTURA = 300; // altura da câmera sobre o plano
const CENTRO = { x: 640, z: 1350 }; // centro dos anéis no plano (x a partir do meio da tela)
const PASSO = 120; // distância entre anéis
const N = 13;
const ZMIN = 160;

const projeta = (x: number, z: number): [number, number] => [W / 2 + (F * x) / z, HORIZONTE + (F * ALTURA) / z];

export const Piso3D: React.FC<{ f: number; entra: number; cor: string; op: number }> = ({ f, entra, cor, op }) => {
  const prog = interpolate(f - entra, [0, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  if (prog <= 0) return null;
  const deriva = (((f - entra) / 90) % 1) * PASSO; // anéis se afastam do centro, um passo a cada 3 s
  const giro = (f - entra) * 0.12; // graus por quadro
  const aneis: React.ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const r = 90 + i * PASSO + deriva;
    // anel aparece do centro para fora na entrada; o mais externo some ao se afastar
    const aparece = Math.min(1, Math.max(0, prog * N * 1.2 - i));
    const vida = Math.min(1, (N * PASSO + 90 - r) / PASSO) * Math.min(1, (r - 90) / PASSO + 0.2);
    const a = aparece * vida;
    if (a <= 0.01) continue;
    const pts: string[] = [];
    let aberto = false;
    let d = "";
    for (let g = 0; g <= 360; g += 3) {
      const t = (g * Math.PI) / 180;
      const z = CENTRO.z + r * Math.sin(t);
      if (z < ZMIN) {
        aberto = false;
        continue;
      }
      const [sx, sy] = projeta(CENTRO.x + r * Math.cos(t), z);
      d += `${aberto ? "L" : "M"}${sx.toFixed(1)} ${sy.toFixed(1)} `;
      aberto = true;
    }
    pts.push(d);
    aneis.push(<path key={`a${i}`} d={d} fill="none" stroke={cor} strokeWidth={0.9} opacity={0.32 * a} />);
    // pontinhos marcando o anel
    const nPontos = 12 + i * 4;
    for (let q = 0; q < nPontos; q++) {
      const t = ((q * 360) / nPontos + giro * (i % 2 ? 1 : -1)) * (Math.PI / 180);
      const z = CENTRO.z + r * Math.sin(t);
      if (z < ZMIN) continue;
      const [sx, sy] = projeta(CENTRO.x + r * Math.cos(t), z);
      const tam = Math.min(2.2, 0.9 + (500 / z) * 0.8);
      aneis.push(<circle key={`p${i}-${q}`} cx={sx} cy={sy} r={tam} fill="#FFFFFF" opacity={0.45 * a} />);
    }
  }
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: op }}>
      <defs>
        {/* some perto do horizonte, como se perdesse na distância */}
        <linearGradient id="piso-fade" x1="0" y1={HORIZONTE} x2="0" y2={HORIZONTE + 220} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id="piso-mask">
          <rect width={W} height={H} fill="url(#piso-fade)" />
        </mask>
      </defs>
      <g mask="url(#piso-mask)">{aneis}</g>
    </svg>
  );
};
