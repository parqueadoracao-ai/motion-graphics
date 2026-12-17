// Linhas de luz que se cruzam (referência: cruzamento de linhas curvas com brilho), nas cores da edição.
// Quatro curvas em "L" arredondado se encontram num ponto no alto à direita, longe dos textos.
// Elas nascem do cruzamento no primeiro impacto da trilha; pontos de luz correm por elas e um flare
// pulsa no cruzamento a cada impacto.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { HIT, PICO } from "./timing";
import { Paleta } from "./paletas";

type P = [number, number];
const CX = 1765;
const CY = 205;
const R = 460; // raio das curvas
const GIRO = 12; // o cruzamento fica levemente inclinado, como na referência
const G = 9; // meia distância entre as linhas paralelas
const DOBRA = 0.18; // quão perto do cruzamento a curva passa (menor = mais perto)

const cub = (a: P, b: P, c: P, d: P, t: number): P => {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
};
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// uma curva de canto: braço horizontal (sentido sx) e vertical (sentido sy) a partir do cruzamento
// devolve dois traços que partem do meio da curva para fora, como polilinhas (para medir e animar)
const canto = (sx: number, sy: number, alcanceX: number, alcanceY: number): P[][] => {
  const cx = CX + sx * G;
  const cy = CY + sy * G;
  const a: P = [cx + sx * R, cy];
  const b: P = [cx + sx * R * DOBRA, cy];
  const c: P = [cx, cy + sy * R * DOBRA];
  const d: P = [cx, cy + sy * R];
  const N = 40;
  const meio = (N / 2) | 0;
  const pts = Array.from({ length: N + 1 }, (_, i) => cub(a, b, c, d, i / N));
  const ida = pts.slice(meio); // meio -> braço vertical
  const volta = pts.slice(0, meio + 1).reverse(); // meio -> braço horizontal
  ida.push([cx, cy + sy * alcanceY]);
  volta.push([cx + sx * alcanceX, cy]);
  return [volta, ida];
};

// cor 1 = destaque (pares opostos), cor 2 = azul/lilás
// cada canto gera [braço horizontal, braço vertical]; "mascara" diz qual braço se apaga ao se afastar
type Traco = { pts: P[]; cor: 1 | 2; mascara: "" | "desce" | "esquerda" };
const montar = (sx: number, sy: number, ax: number, ay: number, cor: 1 | 2): Traco[] => {
  const [hor, ver] = canto(sx, sy, ax, ay);
  return [
    { pts: hor, cor, mascara: sx < 0 ? "esquerda" : "" },
    { pts: ver, cor, mascara: sy > 0 ? "desce" : "" },
  ];
};
const TRACOS: Traco[] = [...montar(-1, -1, 1100, 500, 1), ...montar(1, 1, 500, 1000, 1), ...montar(1, -1, 500, 500, 2), ...montar(-1, 1, 1100, 1000, 2)];
const comprimentos = TRACOS.map(({ pts }) => {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return acc;
});
const pontoEm = (i: number, dist: number): P => {
  const pts = TRACOS[i].pts;
  const acc = comprimentos[i];
  let j = 1;
  while (j < acc.length - 1 && acc[j] < dist) j++;
  const t = (dist - acc[j - 1]) / Math.max(1e-6, acc[j] - acc[j - 1]);
  return lerp(pts[j - 1], pts[j], Math.min(1, Math.max(0, t)));
};
const dPath = (pts: P[]) => "M " + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ");

const k = (f: number, a: number, b: number, de = 0, para = 1, easing = Easing.linear) =>
  interpolate(f, [a, b], [de, para], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

export const LinhasLuz: React.FC<{ p: Paleta; op: number }> = ({ p, op }) => {
  const f = useCurrentFrame();
  if (op <= 0) return null;
  const nasce = k(f, HIT[0] - 4, HIT[0] + 34, 0, 1, Easing.bezier(0.16, 1, 0.3, 1));
  const cor = (c: 1 | 2) => (c === 1 ? p.luz1 : p.luz2);
  // flare do cruzamento: pulsa em cada impacto e respira entre eles
  const impacto = Math.max(0, ...HIT.map((h) => (f >= h - 2 ? Math.exp(-(f - h) / 7) * k(f, h - 2, h) : 0)));
  const estrela = (0.55 + 0.12 * Math.sin(f / 9) + 0.6 * impacto) * k(f, HIT[0] - 2, HIT[0] + 6);
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: op, pointerEvents: "none" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="ll-blur-a" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id="ll-blur-b" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id="ll-blur-c" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          {/* as pernas que descem se apagam antes de chegar ao nome e às ondas */}
          <linearGradient id="ll-desce" x1="0" y1="0" x2="0" y2="1080" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.3" stopColor="#fff" />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="ll-mask-desce">
            <rect x="-500" y="-500" width="3000" height="2200" fill="url(#ll-desce)" />
          </mask>
          <linearGradient id="ll-esq" x1="700" y1="0" x2="1500" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
          <mask id="ll-mask-esq">
            <rect x="-500" y="-500" width="3000" height="2200" fill="url(#ll-esq)" />
          </mask>
        </defs>
        <g transform={`rotate(${GIRO} ${CX} ${CY})`}>
        {TRACOS.map((t, i) => {
          const d = dPath(t.pts);
          const c = cor(t.cor);
          const dash = { pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - nasce };
          return (
            <g key={i} mask={t.mascara === "desce" ? "url(#ll-mask-desce)" : t.mascara === "esquerda" ? "url(#ll-mask-esq)" : undefined} fill="none" strokeLinecap="round">
              <path d={d} stroke={c} strokeWidth={14} opacity={0.35} filter="url(#ll-blur-b)" {...dash} />
              <path d={d} stroke={c} strokeWidth={5} opacity={0.7} filter="url(#ll-blur-a)" {...dash} />
              <path d={d} stroke={c} strokeWidth={2.2} opacity={0.9} {...dash} />
              <path d={d} stroke="#FFFFFF" strokeWidth={0.9} opacity={0.75} {...dash} />
            </g>
          );
        })}
        {/* pontos de luz correndo para fora do cruzamento */}
        {TRACOS.map((t, i) =>
          [0, 0.5].map((fase, j) => {
            const L = comprimentos[i][comprimentos[i].length - 1];
            const vel = 9 + (i % 3) * 3;
            const dist = ((f * vel + fase * L + i * 137) % (L * 1.1)) ;
            if (dist > L * nasce || dist > L) return null;
            const [x, y] = pontoEm(i, dist);
            const apaga = t.mascara === "desce" ? k(y, 320, 600, 1, 0) : t.mascara === "esquerda" ? k(x, 800, 1450, 0, 1) : 1;
            const borda = k(dist, 0, 60) * k(dist, L * 0.75, L, 1, 0);
            const a = apaga * borda;
            if (a <= 0.01) return null;
            return (
              <g key={`${i}-${j}`} opacity={a}>
                <circle cx={x} cy={y} r={16} fill={cor(t.cor)} opacity={0.55} filter="url(#ll-blur-b)" />
                <ellipse cx={x} cy={y} rx={t.pts[t.pts.length - 1][1] === t.pts[t.pts.length - 2][1] ? 26 : 3} ry={t.pts[t.pts.length - 1][1] === t.pts[t.pts.length - 2][1] ? 3 : 26} fill={cor(t.cor)} opacity={0.8} filter="url(#ll-blur-c)" />
                <circle cx={x} cy={y} r={3} fill="#FFFFFF" />
              </g>
            );
          }),
        )}
        </g>
        {/* flare no cruzamento */}
        <g opacity={Math.min(1, estrela)}>
          <circle cx={CX} cy={CY} r={70} fill={p.luz2} opacity={0.35} filter="url(#ll-blur-b)" />
          <ellipse cx={CX} cy={CY} rx={260 + 120 * impacto} ry={2.2} fill="#FFFFFF" opacity={0.75} filter="url(#ll-blur-c)" />
          <ellipse cx={CX} cy={CY} rx={2} ry={120 + 60 * impacto} fill="#FFFFFF" opacity={0.6} filter="url(#ll-blur-c)" />
          <circle cx={CX} cy={CY} r={9} fill="#FFFFFF" filter="url(#ll-blur-c)" />
          <circle cx={CX} cy={CY} r={4} fill="#FFFFFF" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// após o pico a cartela fica um pouco mais calma
export const opacidadeLinhasLuz = (f: number) => k(f, PICO, PICO + 30, 1, 0.7);
