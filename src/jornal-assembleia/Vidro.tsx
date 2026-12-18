// Faixas de "vidro" (variante v17): fitas translúcidas em elipse, com borda branca fina e filete laranja.
// Contraste azul (fundo da edição) + laranja + branco. Tudo desenhado à mão (sem assets de terceiros).
import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { HIT, LOGO_ENTRA, ANEIS, PICO } from "./timing";

export const LARANJA = "#FF7A1A";
const LARANJA_BRILHO = "rgba(255,122,26,0.75)";

type Faixa = {
  id: string;
  camada: "tras" | "frente";
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number; // graus
  giro: number; // graus por frame (deriva lenta)
  a0: number; // ângulo inicial do arco (graus)
  a1: number; // ângulo final do arco (graus)
  w: number; // largura máxima da fita (px)
  ini: number; // frame em que começa a varrer
  dur: number; // duração da passagem (entra e sai)
  fica?: boolean; // true: entra e permanece (assinatura)
  op?: number;
};

const k = (f: number, a: number, b: number, de = 0, para = 1, easing = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [de, para], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

// passagens durante as cenas (uma a cada impacto da trilha) + fitas que orbitam a logo na assinatura
const FAIXAS: Faixa[] = [
  { id: "a", camada: "frente", cx: 980, cy: 640, rx: 1180, ry: 300, rot: -11, giro: 0.04, a0: 170, a1: 15, w: 150, ini: HIT[0] - 10, dur: 84 },
  { id: "b", camada: "frente", cx: 900, cy: 470, rx: 980, ry: 250, rot: 9, giro: -0.03, a0: 195, a1: 345, w: 95, ini: HIT[1] - 8, dur: 80 },
  { id: "c", camada: "frente", cx: 1020, cy: 600, rx: 1100, ry: 330, rot: -18, giro: 0.035, a0: 160, a1: 25, w: 130, ini: HIT[2] - 8, dur: 80 },
  { id: "d", camada: "frente", cx: 940, cy: 520, rx: 1000, ry: 280, rot: 14, giro: -0.03, a0: 200, a1: 350, w: 110, ini: HIT[3] - 8, dur: 70 },
  // assinatura: a fita de trás passa por trás da logo (alto), a da frente cruza por baixo
  { id: "e", camada: "tras", cx: ANEIS.cx, cy: ANEIS.cy, rx: 430, ry: 150, rot: -16, giro: 0.02, a0: 165, a1: 345, w: 62, ini: LOGO_ENTRA - 4, dur: 40, fica: true, op: 0.9 },
  { id: "f", camada: "frente", cx: ANEIS.cx, cy: ANEIS.cy, rx: 430, ry: 150, rot: -16, giro: 0.02, a0: 20, a1: 150, w: 62, ini: LOGO_ENTRA + 6, dur: 40, fica: true },
  { id: "g", camada: "tras", cx: ANEIS.cx, cy: ANEIS.cy + 10, rx: 360, ry: 230, rot: 24, giro: -0.025, a0: 120, a1: 250, w: 40, ini: PICO - 6, dur: 44, fica: true, op: 0.7 },
];

const rad = (g: number) => (g * Math.PI) / 180;

// ponto da elipse (com deslocamento radial "off") já girada e transladada
const ponto = (fx: Faixa, rot: number, t: number, off: number) => {
  const x = (fx.rx + off) * Math.cos(t);
  const y = (fx.ry + off * (fx.ry / fx.rx)) * Math.sin(t);
  const c = Math.cos(rad(rot));
  const s = Math.sin(rad(rot));
  return [fx.cx + x * c - y * s, fx.cy + x * s + y * c] as const;
};

const N = 90;
const linha = (pts: (readonly [number, number])[]) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

const Fita: React.FC<{ fx: Faixa; f: number }> = ({ fx, f }) => {
  const cabeca = fx.fica ? k(f, fx.ini, fx.ini + fx.dur) : k(f, fx.ini, fx.ini + fx.dur * 0.6);
  const cauda = fx.fica ? 0 : k(f, fx.ini + fx.dur * 0.4, fx.ini + fx.dur);
  if (cabeca - cauda < 0.005) return null;
  const rot = fx.rot + fx.giro * (f - fx.ini);
  const ta = rad(fx.a0 + (fx.a1 - fx.a0) * cauda);
  const tb = rad(fx.a0 + (fx.a1 - fx.a0) * cabeca);
  // fita afilada nas pontas (forma de lua crescente)
  const larg = (u: number) => fx.w * Math.pow(Math.sin(Math.PI * u), 0.7);
  const ext: (readonly [number, number])[] = [];
  const int: (readonly [number, number])[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const t = ta + (tb - ta) * u;
    ext.push(ponto(fx, rot, t, larg(u) / 2));
    int.push(ponto(fx, rot, t, -larg(u) / 2));
  }
  const corpo = `${linha(ext)} ${linha([...int].reverse()).replace("M", "L")} Z`;
  const dExt = linha(ext);
  const dInt = linha(int);
  const op = (fx.op ?? 1) * (fx.fica ? k(f, fx.ini, fx.ini + 14, 0, 1, Easing.linear) : 1);
  // reflexo branco que corre pela borda externa
  const reflexo = ((f - fx.ini) / (fx.fica ? 90 : 60)) % 1.4;
  const g = `vg-${fx.id}`;
  const [x0, y0] = ponto(fx, rot, ta, 0);
  const [x1, y1] = ponto(fx, rot, tb, 0);
  return (
    <AbsoluteFill style={{ opacity: op }}>
      {/* o vidro: desfoca e clareia o que está atrás, recortado no formato da fita */}
      <AbsoluteFill
        style={{
          clipPath: `path('${corpo}')`,
          backdropFilter: "blur(7px) brightness(1.18) saturate(1.15)",
          WebkitBackdropFilter: "blur(7px) brightness(1.18) saturate(1.15)",
        }}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <linearGradient id={g} gradientUnits="userSpaceOnUse" x1={x0} y1={y0} x2={x1} y2={y1}>
            <stop offset="0" stopColor="#fff" stopOpacity={0.02} />
            <stop offset="0.45" stopColor="#fff" stopOpacity={0.16} />
            <stop offset="1" stopColor="#fff" stopOpacity={0.04} />
          </linearGradient>
          <filter id={`${g}-b`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={6} />
          </filter>
        </defs>
        <path d={corpo} fill={`url(#${g})`} />
        {/* borda branca fina (externa) */}
        <path d={dExt} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={1.2} />
        {/* filete laranja (interno), com brilho por trás */}
        <path d={dInt} fill="none" stroke={LARANJA_BRILHO} strokeWidth={9} filter={`url(#${g}-b)`} />
        <path d={dInt} fill="none" stroke={LARANJA} strokeWidth={2.6} strokeLinecap="round" />
        <path d={dInt} fill="none" stroke="#FFD2A8" strokeOpacity={0.8} strokeWidth={0.9} strokeLinecap="round" />
        {/* reflexo curto e suave */}
        <path
          d={dExt}
          pathLength={1}
          fill="none"
          stroke="#fff"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="0.12 2"
          strokeDashoffset={-(reflexo - 0.2)}
          filter={`url(#${g}-b)`}
          opacity={0.9}
        />
      </svg>
    </AbsoluteFill>
  );
};

export const Vidro: React.FC<{ f: number; camada: "tras" | "frente" }> = ({ f, camada }) => (
  <>
    {FAIXAS.filter((fx) => fx.camada === camada).map((fx) => (
      <Fita key={fx.id} fx={fx} f={f} />
    ))}
  </>
);
