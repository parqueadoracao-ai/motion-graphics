import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Whoosh } from "../Whoosh";
import { C_CENTRO, C_PATH, LETRAS, PETALAS, PRODUCOES, SLOGAN } from "./geometria";
import * as T from "./timing";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const CORES: Record<string, [string, string, string]> = {
  verm: ["#FF6A5C", "#E01010", "#7A0000"],
  verd: ["#8CFF7A", "#10C010", "#045E04"],
  azul: ["#6A7CFF", "#1020B8", "#040A5A"],
};

// Cápsula de PRODUÇÕES (começa escondida atrás do "p")
const CAP = { x: 648, y: 428, w: 455, h: 88 };

const Defs: React.FC<{ cap: number }> = ({ cap }) => (
  <defs>
    {Object.entries(CORES).map(([k, [a, b, c]]) => (
      <radialGradient key={k} id={`g-${k}`} cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor={a} />
        <stop offset="0.45" stopColor={b} />
        <stop offset="1" stopColor={c} />
      </radialGradient>
    ))}
    <radialGradient id="g-ponto" cx="0.38" cy="0.35" r="0.7">
      <stop offset="0" stopColor="#3A4CE0" />
      <stop offset="1" stopColor="#050A6E" />
    </radialGradient>
    <linearGradient id="g-borda" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFFFFF" />
      <stop offset="0.5" stopColor="#C9CCD1" />
      <stop offset="1" stopColor="#8A8E96" />
    </linearGradient>
    <radialGradient id="g-preto" cx="0.35" cy="0.25" r="0.9">
      <stop offset="0" stopColor="#3C3C3C" />
      <stop offset="0.35" stopColor="#111" />
      <stop offset="1" stopColor="#000" />
    </radialGradient>
    <linearGradient id="g-capsula" x1="0" y1={CAP.y} x2="0" y2={CAP.y + CAP.h} gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#8E8E8E" />
      <stop offset="0.12" stopColor="#E6E6E6" />
      <stop offset="0.3" stopColor="#FFFFFF" />
      <stop offset="0.55" stopColor="#C4C4C4" />
      <stop offset="0.8" stopColor="#F2F2F2" />
      <stop offset="1" stopColor="#7A7A7A" />
    </linearGradient>
    <linearGradient id="g-texto" x1="0" y1="450" x2="0" y2="495" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#5E5E5E" />
      <stop offset="0.5" stopColor="#9A9A9A" />
      <stop offset="1" stopColor="#6A6A6A" />
    </linearGradient>
    <linearGradient id="g-reflexo" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
      <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.9" />
      <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
    </linearGradient>
    <clipPath id="clip-capsula">
      <rect x={CAP.x} y={CAP.y} width={Math.max(CAP.h, CAP.w * cap)} height={CAP.h} rx={CAP.h / 2} />
    </clipPath>
    <filter id="sombra" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="3" dy="5" stdDeviation="4" floodColor="#000" floodOpacity="0.28" />
    </filter>
  </defs>
);

export const ClipLogo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const mola = (ini: number, config = {}) => spring({ frame: frame - ini, fps, config: { damping: 14, mass: 0.7, ...config } });

  // Câmera: aproximação lenta e contínua
  const zoom = interpolate(frame, [0, T.ZOOM_FIM], [0.93, 1], { ...CL, easing: Easing.out(Easing.cubic) });

  // Bolinha azul
  const ponto = mola(T.PONTO, { damping: 10 });

  // C: revelado por um arco que gira a partir do topo, no sentido anti-horário
  const cProg = interpolate(frame, [T.C_INI, T.C_INI + T.C_DUR], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const cGiro = interpolate(cProg, [0, 1], [-35, 0]);
  const anguloTopo = (Math.atan2(330.73 - C_CENTRO.y, 292 - C_CENTRO.x) * 180) / Math.PI;

  // Cápsula
  const cap = interpolate(frame, [T.CAPSULA, T.CAPSULA + T.CAPSULA_DUR], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const reflexo = interpolate(frame, [T.BRILHO_INI, T.BRILHO_INI + T.BRILHO_DUR], [CAP.x - 160, CAP.x + CAP.w + 60], {
    ...CL,
    easing: Easing.inOut(Easing.quad),
  });

  return (
    <AbsoluteFill>
      <Img src={staticFile("clip-logo/fundo.png")} style={{ width: "100%", height: "100%" }} />
      <Whoosh at={T.PONTO} volume={0.45} />
      <Whoosh at={T.C_INI} />
      <Whoosh at={T.PETALAS_INI[0]} volume={0.6} />
      <Whoosh at={T.LIP_INI[0]} volume={0.6} />
      <Whoosh at={T.CAPSULA} volume={0.7} />
      <Whoosh at={T.SLOGAN_INI} volume={0.4} />
      <svg width={T.LARGURA} height={T.ALTURA} style={{ position: "absolute", inset: 0 }}>
        <Defs cap={cap} />
        <mask id="mask-c" maskUnits="userSpaceOnUse" x="0" y="0" width="1300" height="1000">
          <g transform={`translate(${C_CENTRO.x} ${C_CENTRO.y}) rotate(${anguloTopo - 4}) scale(1 -1)`}>
            <circle r={110} fill="none" stroke="#fff" strokeWidth={110} pathLength={1} strokeDasharray={`${cProg} 2`} />
          </g>
        </mask>
        <g
          transform={`translate(${T.LARGURA / 2} ${T.ALTURA / 2}) scale(${T.ESCALA * zoom}) translate(${-T.LOGO_CX} ${-T.LOGO_CY})`}
          filter="url(#sombra)"
        >
          {/* Cápsula PRODUÇÕES (atrás do "p") */}
          <g transform={`translate(${CAP.x} 0) scale(${cap} 1) translate(${-CAP.x} 0)`} opacity={cap > 0 ? 1 : 0}>
            <rect x={CAP.x} y={CAP.y} width={CAP.w} height={CAP.h} rx={CAP.h / 2} fill="url(#g-capsula)" stroke="#8A8A8A" strokeWidth={1.5} />
          </g>
          <g clipPath="url(#clip-capsula)" opacity={cap > 0 ? 1 : 0}>
            {PRODUCOES.map((g, i) => {
              const p = mola(T.PROD_INI + i * T.PROD_PASSO, { damping: 16 });
              const dy = interpolate(p, [0, 1], [70, 0]);
              return (
                <g key={i} transform={`translate(0 ${dy})`}>
                  <path d={g.d} fill="#FFFFFF" transform="translate(1.2 1.6)" />
                  <path d={g.d} fill="url(#g-texto)" />
                </g>
              );
            })}
            <rect x={reflexo} y={CAP.y - 20} width={120} height={CAP.h + 40} fill="url(#g-reflexo)" opacity={0.75} transform={`skewX(-20)`} style={{ transformOrigin: `${reflexo}px ${CAP.y + CAP.h / 2}px` }} />
          </g>

          {/* C */}
          <g mask={cProg < 1 ? "url(#mask-c)" : undefined}>
            <g transform={`rotate(${cGiro} ${C_CENTRO.x} ${C_CENTRO.y})`}>
              <path d={C_PATH} fill="url(#g-preto)" />
            </g>
          </g>

          {/* lip */}
          {LETRAS.map((l, i) => {
            const p = mola(T.LIP_INI[i], { damping: 13 });
            const dy = interpolate(p, [0, 1], [110, 0]);
            const op = interpolate(frame, [T.LIP_INI[i], T.LIP_INI[i] + 6], [0, 1], CL);
            return <path key={l.id} d={l.d} fillRule="evenodd" fill="#000" opacity={op} transform={`translate(0 ${dy})`} />;
          })}

          {/* Pétalas: brotam da ponta, voltada para a bolinha */}
          {PETALAS.map((pt, i) => {
            const s = mola(T.PETALAS_INI[i], { damping: 9, mass: 0.6 });
            const [tx, ty] = pt.ponta;
            return (
              <path
                key={pt.cor}
                d={pt.d}
                fill={`url(#g-${pt.cor})`}
                stroke="url(#g-borda)"
                strokeWidth={4}
                strokeLinejoin="round"
                opacity={s > 0.01 ? 1 : 0}
                transform={`translate(${tx} ${ty}) scale(${s}) translate(${-tx} ${-ty})`}
              />
            );
          })}
          <circle cx={291} cy={451} r={22 * ponto} fill="url(#g-ponto)" />

          {/* Slogan */}
          {SLOGAN.map((g, i) => {
            const ini = T.SLOGAN_INI + i * T.SLOGAN_PASSO;
            const t = interpolate(frame, [ini, ini + 12], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
            return (
              <path
                key={i}
                d={g.d}
                fill="#000"
                opacity={t}
                transform={`translate(${(1 - t) * 26} 0)`}
                style={{ filter: `blur(${(1 - t) * 3}px)` }}
              />
            );
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
