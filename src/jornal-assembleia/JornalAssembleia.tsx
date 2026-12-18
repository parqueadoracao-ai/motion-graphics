import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import React, { createContext, useContext } from "react";
import {
  AbsoluteFill,
  Easing,
  Html5Audio,
  Img,
  Sequence,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CONTORNO_D, CONTORNO_VIEWBOX } from "./contornoLogo";
import { LETRAS } from "./letras";
import { MAPA_RN } from "./mapaRN";
import { Piso3D } from "./Piso3D";
import { Edicao, PALETAS, Paleta } from "./paletas";
import {
  ANEIS,
  ARCOS,
  ARCOS_INICIO,
  CURSOR,
  CONTORNO_DESENHO,
  CONTORNO_FIM,
  CONTORNO_Z,
  MORPH_C0,
  MORPH_S0,
  TRI,
  DIVISOR,
  DURACAO,
  HIT,
  LOGO,
  LOGO_ENTRA,
  MAPA,
  ONDAS_ABERTURA,
  MORPH_FIM,
  MORPH_INICIO,
  NOME,
  LETRA_DESENHO,
  NOME_DESLIZE,
  NOME_INICIO,
  PALAVRA_ATRASO,
  PASSO_LETRA,
  PICO,
  SOBREPOE,
  TRACO,
} from "./timing";

const W = 1920;
const H = 1080;
const BRANCO = "#F5F7FA";
const FONTE = "Inter, 'Helvetica Neue', Arial, sans-serif";

const EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const SUAVE = Easing.bezier(0.65, 0, 0.35, 1);
const pasta = (n: string) => staticFile(`jornal-assembleia/${n}`);

// interpolação com clamp (padrão do repositório)
const k = (f: number, a: number, b: number, de = 0, para = 1, easing = EXPO) =>
  interpolate(f, [a, b], [de, para], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

const PaletaCtx = createContext<Paleta>(PALETAS["19h"]);
const usePaleta = () => useContext(PaletaCtx);

// ---------------------------------------------------------------- foto tratada
const Foto: React.FC<{
  src: string;
  f: number;
  dur: number;
  zoom: [number, number];
  x?: [number, number];
  y?: [number, number];
  origem?: string;
}> = ({ src, f, dur, zoom, x = [0, 0], y = [0, 0], origem = "50% 50%" }) => {
  const p = usePaleta();
  const t = k(f, 0, dur, 0, 1, Easing.linear);
  const s = zoom[0] + (zoom[1] - zoom[0]) * t;
  const tx = x[0] + (x[1] - x[0]) * t;
  const ty = y[0] + (y[1] - y[0]) * t;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img
        src={pasta(src)}
        style={{
          width: W,
          height: H,
          objectFit: "cover",
          transform: `translate(${tx}px, ${ty}px) scale(${s})`,
          transformOrigin: origem,
          filter: p.filtroFoto,
        }}
      />
      <AbsoluteFill style={{ background: p.tintFoto, mixBlendMode: "color", opacity: p.tintOp }} />
      <AbsoluteFill style={{ background: p.sombraFoto, mixBlendMode: "multiply", opacity: p.sombraOp }} />
      <Img src={pasta("vinheta.png")} style={{ position: "absolute", width: W, height: H, opacity: 0.6 }} />
      {/* gradientes de cor da edição (estilo telejornal): cor viva no alto à direita, cor escura na base à esquerda */}
      <Img
        src={pasta(`grad-cor-${p.id}.png`)}
        style={{ position: "absolute", top: 0, left: -280 + 220 * t, width: 2200, height: H, mixBlendMode: "screen", opacity: 0.6 * k(f, 0, 14, 0, 1, Easing.linear) }}
      />
      <Img src={pasta(`grad-escuro-${p.id}.png`)} style={{ position: "absolute", top: 0, left: -420 * (1 - k(f, 0, 22)) - 160 * t, width: 2200, height: H }} />
      {/* retícula de pontinhos, bem discreta, deslizando devagar */}
      <Img
        src={pasta("pontos.png")}
        style={{ position: "absolute", left: -280 + 0.5 * f, top: -170 + 0.25 * f, width: 2200, height: 1300, mixBlendMode: "screen", opacity: 0.14 * k(f, 4, 24, 0, 1, Easing.linear) }}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- ondas (o símbolo da logo)
const arco = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const pt = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = pt(a0);
  const [x1, y1] = pt(a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};

// arcos de quarto de círculo (180°→300°), desenhados um a um; um pulso de luz percorre os arcos para fora
const Ondas: React.FC<{
  cx: number;
  cy: number;
  r0: number;
  passo: number;
  n: number;
  progresso: number;
  opacidade?: number;
  pulso?: number; // posição do pulso (em arcos), negativo = sem pulso
  respira?: number;
  cauda?: number; // 0..1: o início da linha também anda, e a linha sai pela outra ponta
}> = ({ cx, cy, r0, passo, n, progresso, opacidade = 0.45, pulso = -10, respira = 0, cauda = 0 }) => {
  const p = usePaleta();
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      {Array.from({ length: n }).map((_, i) => {
        const r = r0 + i * passo + respira * (i + 1);
        const comp = (Math.PI * r * 120) / 180;
        const pr = Math.min(1, Math.max(0, progresso * 1.6 - i * (0.6 / n)));
        const tr = Math.min(pr, Math.max(0, cauda * 1.6 - i * (0.6 / n)));
        if (pr - tr <= 0.001) return null;
        const brilho = 1 + 1.3 * Math.exp(-((i - pulso) ** 2) / 1.2);
        return (
          <path
            key={i}
            d={arco(cx, cy, r, 180, 300)}
            fill="none"
            stroke={i % 3 === 0 ? p.linhas : BRANCO}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={`${comp * (pr - tr)} ${comp * 2}`}
            strokeDashoffset={-comp * tr}
            opacity={Math.min(0.95, opacidade * (1 - i / (n * 1.7)) * brilho)}
          />
        );
      })}
    </svg>
  );
};

// ---------------------------------------------------------------- raio de luz anamórfico
const Raio: React.FC<{ at: number; y: number; dur?: number; forca?: number }> = ({ at, y, dur = 16, forca = 1 }) => {
  const f = useCurrentFrame();
  const p = usePaleta();
  if (f < at - 2 || f > at + dur + 2) return null;
  const x = k(f, at, at + dur, -900, W + 900, SUAVE);
  const op = k(f, at, at + 3, 0, 1) * k(f, at + dur - 5, at + dur, 1, 0, Easing.linear) * forca;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, mixBlendMode: "screen", opacity: op }}>
      <div
        style={{
          position: "absolute",
          left: x - 900,
          top: y - 3,
          width: 1800,
          height: 6,
          borderRadius: 6,
          background: `radial-gradient(closest-side, rgba(255,255,255,1), rgba(${p.raio},0.7) 40%, rgba(${p.raio},0))`,
          filter: "blur(2px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 260,
          top: y - 260,
          width: 520,
          height: 520,
          borderRadius: "50%",
          background: `radial-gradient(closest-side, rgba(${p.raio},0.5), rgba(${p.raio},0.16) 45%, rgba(${p.raio},0))`,
        }}
      />
    </div>
  );
};

// ---------------------------------------------------------------- campos de pontinhos (estilo telejornal)
// Pequenos blocos de pontos e traços que se acendem coluna a coluna, cintilam em onda e derivam devagar.
// Ficam nos cantos e na lateral, longe das palavras e do nome.
type Campo = { x: number; y: number; cols: number; rows: number; passo: number; tipo: "ponto" | "traco"; vx: number; vy: number; ini: number; op: number };
const CAMPOS: Campo[] = [
  { x: 70, y: 70, cols: 16, rows: 9, passo: 20, tipo: "traco", vx: 0.12, vy: 0.03, ini: 0, op: 0.32 },
  { x: 1440, y: 50, cols: 18, rows: 11, passo: 18, tipo: "ponto", vx: -0.1, vy: 0.05, ini: 8, op: 0.38 },
  { x: 30, y: 360, cols: 5, rows: 16, passo: 22, tipo: "ponto", vx: 0.05, vy: -0.1, ini: 20, op: 0.26 },
  { x: 1560, y: 760, cols: 16, rows: 12, passo: 18, tipo: "ponto", vx: -0.08, vy: -0.06, ini: 30, op: 0.3 },
  { x: 1180, y: 60, cols: 9, rows: 5, passo: 22, tipo: "traco", vx: 0.1, vy: 0.04, ini: 90, op: 0.24 },
];
const Pontinhos: React.FC<{ op: number }> = ({ op }) => {
  const f = useCurrentFrame();
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: op, mixBlendMode: "screen" }}>
      {CAMPOS.map((c, ci) => {
        const ox = c.x + c.vx * f;
        const oy = c.y + c.vy * f;
        const els: React.ReactNode[] = [];
        for (let i = 0; i < c.cols; i++) {
          const acende = k(f, c.ini + i * 1.5, c.ini + i * 1.5 + 10, 0, 1, Easing.linear);
          if (acende <= 0) continue;
          for (let j = 0; j < c.rows; j++) {
            // tamanho e opacidade caem do centro do bloco para as bordas (como uma retícula)
            const dx = (i - (c.cols - 1) / 2) / (c.cols / 2);
            const dy = (j - (c.rows - 1) / 2) / (c.rows / 2);
            const peso = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
            const falha = random(`c${ci}-${i}-${j}`);
            if (peso <= 0.05 || falha < 0.18) continue;
            const onda = 0.45 + 0.55 * Math.sin(f * 0.07 - (i + j * 0.6) * 0.45 + ci);
            const a = c.op * peso * onda * acende * (0.6 + 0.4 * falha);
            const x = ox + i * c.passo;
            const y = oy + j * c.passo;
            els.push(
              c.tipo === "ponto" ? (
                <circle key={`${i}-${j}`} cx={x} cy={y} r={0.8 + 1.4 * peso} fill="#FFFFFF" opacity={a} />
              ) : (
                <rect key={`${i}-${j}`} x={x} y={y} width={4 + 5 * peso} height={2} rx={1} fill="#FFFFFF" opacity={a} />
              ),
            );
          }
        }
        return <g key={ci}>{els}</g>;
      })}
    </svg>
  );
};

// ---------------------------------------------------------------- flare quente, pequeno, passeando no alto à direita
const Flare: React.FC<{ op: number }> = ({ op }) => {
  const f = useCurrentFrame();
  const p = usePaleta();
  if (op <= 0) return null;
  // feixe de luz alongado (anamórfico): núcleo branco, halo na cor da edição e um risco fino inclinado
  const fx = 1500 + 120 * Math.sin(f / 80);
  const fy = 230 + 40 * Math.sin(f / 61 + 1);
  const cintila = 0.92 + 0.08 * Math.sin(f / 7);
  const ang = -12 + 2 * Math.sin(f / 90);
  const caixa = (w: number, h: number, fundo: string, o: number, extra: React.CSSProperties = {}) => (
    <div style={{ position: "absolute", left: fx - w / 2, top: fy - h / 2, width: w, height: h, background: fundo, opacity: o, ...extra }} />
  );
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: op * cintila }}>
      {caixa(760, 760, `radial-gradient(closest-side, ${p.flare}88, ${p.flare}2a 45%, transparent)`, 1)}
      <div style={{ position: "absolute", inset: 0, transform: `rotate(${ang}deg)`, transformOrigin: `${fx}px ${fy}px` }}>
        {caixa(1900, 110, `radial-gradient(closest-side, ${p.flare}cc, ${p.flare}44 50%, transparent)`, 0.9, { filter: "blur(8px)" })}
        {caixa(1500, 9, `radial-gradient(closest-side, #ffffff, ${p.flare} 35%, transparent)`, 1, { filter: "blur(1px)" })}
        {caixa(520, 3, "radial-gradient(closest-side, #ffffff, transparent)", 1)}
      </div>
      {caixa(240, 240, "radial-gradient(closest-side, #ffffff, #ffffffaa 25%, transparent)", 1)}
      {caixa(46, 46, "radial-gradient(closest-side, #ffffff, #ffffff 40%, transparent)", 1)}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- palavra-chave + tracinho na cor de destaque
// A máscara tem folga em cima e embaixo para não cortar acentos (Ã, Ê, Á) nem cedilha (Ç).
const FOLGA = { paddingTop: "0.32em", paddingBottom: "0.28em", marginTop: "-0.32em", marginBottom: "-0.28em" };
const Palavra: React.FC<{ texto: string; f: number; sai: number }> = ({ texto, f, sai }) => {
  const { fps } = useVideoConfig();
  const p = usePaleta();
  const traco = k(f, PALAVRA_ATRASO + 8, PALAVRA_ATRASO + 26);
  const saida = k(f, sai - 8, sai, 0, 1, SUAVE);
  return (
    <div style={{ position: "absolute", left: 120, bottom: 160, fontFamily: FONTE, opacity: 1 - saida, transform: `translateX(${-60 * saida}px)` }}>
      <div style={{ display: "flex", overflow: "hidden", fontSize: 132, ...FOLGA }}>
        {texto.split("").map((c, i) => {
          const s = spring({ frame: f - PALAVRA_ATRASO - i * 1.4, fps, config: { damping: 200, mass: 0.6 } });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontWeight: 900,
                letterSpacing: -2,
                lineHeight: 1.05,
                color: BRANCO,
                transform: `translateY(${(1 - s) * 160}%)`,
                textShadow: "0 6px 30px rgba(0,8,30,0.45)",
              }}
            >
              {c}
            </span>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 18, marginLeft: 6 }}>
        <div style={{ width: 120 * traco, height: 9, background: p.acento, borderRadius: 2, boxShadow: `0 0 16px ${p.brilhoAcento}` }} />
        {/* segundo tracinho pisca como um cursor */}
        <div
          style={{
            width: 26 * k(f, PALAVRA_ATRASO + 14, PALAVRA_ATRASO + 28),
            height: 9,
            background: p.acento,
            borderRadius: 2,
            opacity: f < PALAVRA_ATRASO + 28 || Math.floor((f - PALAVRA_ATRASO - 28) / CURSOR) % 2 === 0 ? 0.75 : 0,
          }}
        />
      </div>
    </div>
  );
};

// marcas de canto discretas (acabamento de telejornal)
const Moldura: React.FC<{ op: number }> = ({ op }) => {
  const c = (st: React.CSSProperties) => (
    <div style={{ position: "absolute", width: 34, height: 34, borderColor: "rgba(220,232,255,0.6)", borderStyle: "solid", borderWidth: 0, ...st }} />
  );
  return (
    <AbsoluteFill style={{ opacity: op }}>
      {c({ left: 60, top: 60, borderLeftWidth: 2, borderTopWidth: 2 })}
      {c({ right: 60, top: 60, borderRightWidth: 2, borderTopWidth: 2 })}
      {c({ left: 60, bottom: 60, borderLeftWidth: 2, borderBottomWidth: 2 })}
      {c({ right: 60, bottom: 60, borderRightWidth: 2, borderBottomWidth: 2 })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- geometria do morph (foto -> triângulo da logo)
const MORPH_EASE = Easing.bezier(0.7, 0, 0.2, 1);
const morphEm = (f: number) => {
  const m = k(f, MORPH_INICIO, MORPH_FIM, 0, 1, MORPH_EASE);
  const S = Math.pow(MORPH_S0, 1 - m); // zoom exponencial: velocidade aparente constante
  const cf = { x: TRI.x + TRI.w / 2, y: TRI.y + TRI.h / 2 };
  const c = { x: MORPH_C0.x + (cf.x - MORPH_C0.x) * m, y: MORPH_C0.y + (cf.y - MORPH_C0.y) * m };
  return { m, S, c, cf };
};
// vértices do triângulo na escala s, centrado em c
const triangulo = (c: { x: number; y: number }, s: number) => [
  [c.x, c.y - (TRI.h / 2) * s],
  [c.x + (TRI.w / 2) * s, c.y + (TRI.h / 2) * s],
  [c.x - (TRI.w / 2) * s, c.y + (TRI.h / 2) * s],
];

// ================================================================= CENAS
// A · abertura: uma linha de luz se abre como uma fenda e revela a fachada com as bandeiras
const CenaA: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePaleta();
  const dur = HIT[1] + SOBREPOE;
  const linha = k(f, 0, HIT[0], 0, 1, SUAVE);
  const abre = k(f, HIT[0], HIT[0] + 22);
  const meio = 50 * (1 - abre);
  const borda = (sinal: number) => (
    <div
      style={{
        position: "absolute",
        left: W / 2 - (W / 2) * linha,
        width: W * linha,
        top: H / 2 - 1 + sinal * (H / 2) * abre,
        height: 2,
        background: BRANCO,
        boxShadow: `0 0 24px 4px rgba(${p.raio},0.9)`,
        opacity: 1 - k(f, HIT[0] + 6, HIT[0] + 20, 0, 1, Easing.linear),
      }}
    />
  );
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(${meio}% 0 ${meio}% 0)` }}>
        <Foto src="fachada-bandeiras.jpg" f={f} dur={dur} zoom={[1.3, 1.08]} x={[50, -40]} origem="45% 45%" />
      </AbsoluteFill>
      {borda(-1)}
      {borda(1)}
      <Palavra texto="INFORMAÇÃO" f={f - HIT[0]} sai={HIT[1] - HIT[0] + 4} />
    </AbsoluteFill>
  );
};

// B · painéis inclinados (ângulo do triângulo) entram em sequência
const CenaB: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePaleta();
  const dur = HIT[2] - HIT[1] + SOBREPOE;
  const n = 5;
  const inc = 320;
  const larg = (W + inc) / n;
  return (
    <AbsoluteFill>
      {Array.from({ length: n }).map((_, i) => {
        const pr = k(f, i * 2, i * 2 + 18);
        const x0 = i * larg - inc;
        const pts = `${x0 + inc}px 0, ${x0 + larg + inc + 2}px 0, ${x0 + larg + 2}px ${H}px, ${x0}px ${H}px`;
        return (
          <AbsoluteFill key={i} style={{ clipPath: `polygon(${pts})`, transform: `translateX(${(1 - pr) * (W * 0.7 + i * 120)}px)` }}>
            <Foto src="fachada-letreiro.jpg" f={f} dur={dur} zoom={[1.18, 1.04]} x={[-30, 50]} origem="30% 40%" />
          </AbsoluteFill>
        );
      })}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: k(f, 10, 26, 0.9, 0, Easing.linear) }}>
        {Array.from({ length: n - 1 }).map((_, i) => {
          const pr = k(f, (i + 1) * 2, (i + 1) * 2 + 18);
          const dx = (1 - pr) * (W * 0.7 + (i + 1) * 120);
          const x0 = (i + 1) * larg - inc + dx;
          return <line key={i} x1={x0 + inc} y1={0} x2={x0} y2={H} stroke={p.linhas} strokeWidth={2} />;
        })}
      </svg>
      <Palavra texto="TRANSPARÊNCIA" f={f} sai={HIT[2] - HIT[1] + 4} />
    </AbsoluteFill>
  );
};

// C · faixas inclinadas nas cores da edição varrem a tela e abrem a escadaria
const CenaC: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePaleta();
  const dur = HIT[3] - HIT[2] + SOBREPOE;
  const inc = 260;
  const faixa = (atraso: number) => k(f, atraso, atraso + 20, -inc - 40, W + 60, Easing.bezier(0.7, 0, 0.25, 1));
  const borda = faixa(6);
  const cores = [
    { cor: p.acento, atraso: 0, larg: 70 },
    { cor: p.linhas, atraso: 3, larg: 110 },
    { cor: p.base, atraso: 6, larg: 160 },
  ];
  const poli = (x: number, larg: number) => `${x + inc}px 0, ${x + inc + larg}px 0, ${x + larg}px ${H}px, ${x}px ${H}px`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `polygon(0 0, ${borda + inc}px 0, ${borda}px ${H}px, 0 ${H}px)` }}>
        <Foto src="fachada-escadaria.jpg" f={f} dur={dur} zoom={[1.12, 1.22]} y={[0, -12]} origem="57% 58%" />
      </AbsoluteFill>
      {f < 30 &&
        cores.map((c, i) => {
          const x = faixa(c.atraso);
          return <AbsoluteFill key={i} style={{ background: c.cor, clipPath: `polygon(${poli(x, c.larg)})` }} />;
        })}
      <Palavra texto="CIDADANIA" f={f} sai={HIT[3] - HIT[2] + 4} />
    </AbsoluteFill>
  );
};

// D · fatias horizontais montam a foto; depois ela se fecha no triângulo da logo (morph)
const CenaD: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + HIT[3];
  const n = 6;
  const fh = H / n;
  const { m, S, c } = morphEm(g);
  const poly = triangulo(c, S).map(([x, y]) => `${x}px ${y}px`).join(", ");
  const escalaFoto = Math.min(1, Math.max(0.4, 0.3 * S));
  const someFoto = k(g, LOGO_ENTRA, LOGO_ENTRA + 10, 1, 0, Easing.linear);
  return (
    <AbsoluteFill style={{ opacity: someFoto }}>
      <AbsoluteFill style={{ clipPath: m > 0 ? `polygon(${poly})` : undefined }}>
        <AbsoluteFill style={{ transform: `translate(${(c.x - W / 2) * m}px, ${(c.y - H / 2) * m}px) scale(${escalaFoto})` }}>
          {Array.from({ length: n }).map((_, i) => {
            const pr = k(f, i * 1.5, i * 1.5 + 16);
            const lado = i % 2 === 0 ? -1 : 1;
            return (
              <AbsoluteFill
                key={i}
                style={{
                  clipPath: `inset(${i * fh}px 0 ${H - (i + 1) * fh - 1}px 0)`,
                  transform: `translateX(${lado * (1 - pr) * W}px)`,
                }}
              >
                <Foto src="fachada-palmeira.jpg" f={f} dur={MORPH_FIM - HIT[3]} zoom={[1.24, 1.08]} x={[-40, 40]} origem="40% 50%" />
              </AbsoluteFill>
            );
          })}
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- contorno da logo (linhas do usuário)
// brilhos suaves no contorno: cada um percorre um trecho curto (fração do caminho de "de" até "ate").
// O caminho começa no topo: 0–0,14 lado esquerdo, 0,16–0,22 base, 0,22–0,84 curvas internas, 0,86–1 lado direito.
const BRILHOS = [
  { de: 0.04, ate: 0.1, ini: MORPH_FIM - 20, dur: 34, rastro: 0.06 }, // lado esquerdo, descendo
  { de: 0.365, ate: 0.4, ini: MORPH_FIM - 12, dur: 30, rastro: 0.035 }, // entre as curvas internas
  { de: 0.97, ate: 0.91, ini: MORPH_FIM - 2, dur: 30, rastro: 0.06 }, // lado direito, descendo
];
const ESCALA_VB = 0.255; // px de tela por unidade do viewBox do contorno (TRI.w / 1278 ≈ TRI.h / 1178)
// Acompanha exatamente o triângulo da foto no morph, sempre 10% maior (acima no eixo Z, nunca colado na logo),
// desenha-se de 0 a 100% e, no pico, sai crescendo e se apagando.
const ContornoLogo: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePaleta();
  if (f < MORPH_INICIO || f > CONTORNO_FIM + 2) return null;
  const { S, c, cf } = morphEm(f);
  const z = 1 + CONTORNO_Z; // sempre 10% maior: nunca encosta na logo, fica "acima" no eixo Z
  // o desenho começa quando o triângulo já cabe na tela, para se ver de 0 a 100%
  const desenho = k(f, CONTORNO_DESENHO, MORPH_FIM + 2, 0, 1, Easing.inOut(Easing.quad));
  // no pico (o "pisca" da logo) o triângulo de linhas sai crescendo e se apagando, como os círculos
  const sai = k(f, PICO, CONTORNO_FIM, 0, 1, Easing.out(Easing.cubic));
  const op = (desenho > 0 ? 1 : 0) * (1 - sai);
  const esc = S * z * (1 + 1.8 * sai);
  return (
    <svg
      width={TRI.w}
      height={TRI.h}
      viewBox={`0 0 ${CONTORNO_VIEWBOX.w} ${CONTORNO_VIEWBOX.h}`}
      preserveAspectRatio="none"
      style={{
        position: "absolute",
        left: TRI.x,
        top: TRI.y,
        overflow: "visible",
        opacity: op,
        transform: `translate(${c.x - cf.x}px, ${c.y - cf.y}px) scale(${esc})`,
        transformOrigin: "50% 50%",
        filter: `drop-shadow(0 0 5px ${p.contornoBrilho})`,
      }}
    >
      {/* brilhos suaves (referência: luz macia correndo numa linha): três trechos curtos, um de cada vez */}
      {BRILHOS.map((b, i) => {
        const vida = k(f, b.ini, b.ini + b.dur, 0, 1, Easing.inOut(Easing.sin));
        if (vida <= 0 || vida >= 1) return null;
        const pos = b.de + (b.ate - b.de) * vida;
        if (Math.min(pos, b.de) > desenho) return null; // só no trecho já desenhado
        const env = Math.sin(Math.PI * vida); // acende e apaga devagar
        const px = 1 / (esc * ESCALA_VB);
        // trecho aceso: camadas cada vez mais curtas e claras em volta da cabeça da luz (afunila nas pontas)
        const trecho = (comp: number, largura: number, cor: string, opacidade: number, blur: number) => {
          const comeco = (b.ate > b.de ? pos - comp : pos) + (b.ate > b.de ? 1 : -1) * comp * 0.25;
          return (
            <path
              d={CONTORNO_D}
              fill="none"
              stroke={cor}
              strokeWidth={largura * px}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${comp} ${1 - comp}`}
              strokeDashoffset={-comeco}
              opacity={opacidade * env}
              style={blur ? { filter: `blur(${blur * px}px)` } : undefined}
            />
          );
        };
        return (
          <g key={i}>
            {trecho(b.rastro * 1.6, 22, p.contorno, 0.55, 12)}
            {trecho(b.rastro, 6, p.contorno, 0.9, 2)}
            {trecho(b.rastro * 0.6, 4.5, "#FFFFFF", 0.7, 2)}
            {trecho(b.rastro * 0.4, 2, "#FFFFFF", 1, 0)}
          </g>
        );
      })}
      {/* brilho difuso (gaussiano) atrás da linha */}
      <path
        d={CONTORNO_D}
        fill="none"
        stroke={p.contorno}
        strokeWidth={8 / (esc * ESCALA_VB)}
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - desenho}
        opacity={0.35}
        style={{ filter: `blur(${8 / (esc * ESCALA_VB)}px)` }}
      />
      <path
        d={CONTORNO_D}
        fill="none"
        stroke={p.contorno}
        strokeWidth={1.5 / (esc * ESCALA_VB)}
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - desenho}
      />
    </svg>
  );
};

// ================================================================= CARTELA FINAL
// Formação do nome: cada letra é desenhada por uma linha fina de 0 a 100% enquanto desliza um pouco até o lugar;
// perto do fim ela se preenche e a linha some em fade. Ordem: da esquerda para a direita (as duas linhas juntas).
const ESPACO = { JORNAL: -4, ASSEMBLEIA: 3 } as const;
const INICIO_ASSEMBLEIA = 112; // largura aproximada do selo "DA" + espaço, só para ordenar da esquerda para a direita
const ORDEM: Record<string, number> = (() => {
  const todas: { chave: string; x: number }[] = [];
  (["JORNAL", "ASSEMBLEIA"] as const).forEach((w) => {
    let x = w === "JORNAL" ? 0 : INICIO_ASSEMBLEIA;
    w.split("").forEach((c, i) => {
      todas.push({ chave: `${w}${i}`, x });
      x += LETRAS[w].letras[c].avanco + ESPACO[w];
    });
  });
  todas.sort((a, b) => a.x - b.x);
  return Object.fromEntries(todas.map((t, i) => [t.chave, i]));
})();

const Formacao: React.FC<{ palavra: "JORNAL" | "ASSEMBLEIA"; estilo: React.CSSProperties }> = ({ palavra, estilo }) => {
  const f = useCurrentFrame();
  const p = usePaleta();
  return (
    <div style={{ display: "flex" }}>
      {palavra.split("").map((c, i) => {
        const g = LETRAS[palavra].letras[c];
        const ini = NOME_INICIO + ORDEM[`${palavra}${i}`] * PASSO_LETRA;
        const linha = k(f, ini, ini + LETRA_DESENHO, 0, 1, Easing.inOut(Easing.quad));
        const chega = k(f, ini, ini + LETRA_DESENHO + 1, 0, 1, Easing.out(Easing.cubic));
        const preenche = k(f, ini + LETRA_DESENHO - 4, ini + LETRA_DESENHO + 2, 0, 1, Easing.linear);
        const someLinha = k(f, ini + LETRA_DESENHO - 2, ini + LETRA_DESENHO + 4, 1, 0, Easing.linear);
        const dx = NOME_DESLIZE * (1 - chega); // desliza da direita para a esquerda (~25% da largura do nome)
        const dy = (random(`${palavra}${i}dy`) - 0.5) * 16 * (1 - chega);
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", color: "transparent", ...estilo }}>
            {c}
            {f >= ini && (
              <svg
                width={g.avanco}
                height={10}
                style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `translate(${dx}px, ${dy}px)` }}
              >
                <path d={g.d} fill={BRANCO} opacity={preenche} />
                <path
                  d={g.d}
                  fill="none"
                  stroke={p.contorno}
                  strokeWidth={1.6}
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={1 - linha}
                  opacity={someLinha}
                  style={{ filter: `drop-shadow(0 0 3px ${p.contornoBrilho})` }}
                />
              </svg>
            )}
          </span>
        );
      })}
    </div>
  );
};

const Cartela: React.FC = () => {
  const f = useCurrentFrame();
  const p = usePaleta();
  const { fps } = useVideoConfig();
  const L = LOGO;

  const logoOp = k(f, LOGO_ENTRA, LOGO_ENTRA + 10, 0, 1, Easing.linear);
  const pulso = f >= PICO ? 1 + 0.06 * Math.exp(-(f - PICO) / 5) : 1;
  // luz na logo: percurso lento em oito dentro da peça, entra depois do impacto
  const luzT = (f - PICO) / 30;
  const luzX = 50 + 26 * Math.sin(luzT * 0.9);
  const luzY = 58 + 16 * Math.sin(luzT * 1.8 + 0.6);
  const luzLogo = 0.85 * k(f, PICO + 8, PICO + 30, 0, 1, Easing.linear);
  const respiro = 1 + 0.025 * k(f, PICO, DURACAO, 0, 1, Easing.out(Easing.quad));
  const aneis = k(f, PICO - 4, PICO + 30);
  const clarao = k(f, LOGO_ENTRA - 4, PICO + 6, 0, 1, Easing.out(Easing.cubic));
  const claraoVive = 1 + 0.04 * Math.sin((f - PICO) / 9); // o clarão "respira"
  const divisor = k(f, DIVISOR, DIVISOR + 18);
  const selo = spring({ frame: f - PICO, fps, config: { damping: 11, mass: 0.6 } });

  return (
    <AbsoluteFill style={{ transform: `scale(${respiro})`, transformOrigin: "50% 52%" }}>

      {/* mapa do RN em pontinhos minúsculos, quase imperceptível, do lado do nome */}
      <svg
        width={MAPA_RN.w}
        height={MAPA_RN.h}
        style={{ position: "absolute", left: MAPA.x, top: MAPA.y, opacity: MAPA.op * k(f, PICO + 6, PICO + 50, 0, 1, Easing.linear) }}
      >
        {MAPA_RN.pontos.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.1} fill="#FFFFFF" />
        ))}
      </svg>

      {/* clarão branco atrás da logo, centrado nos círculos */}
      <Img
        src={pasta(p.clarao)}
        style={{
          position: "absolute",
          left: ANEIS.cx - 450,
          top: ANEIS.cy - 450,
          width: 900,
          height: 900,
          opacity: clarao,
          transform: `scale(${(0.6 + 0.4 * clarao) * claraoVive})`,
        }}
      />

      {/* ondas que emanam da logo, como sinal no ar */}
      {[0, 1, 2].map((j) => {
        const t0 = PICO + j * 40;
        if (f < t0) return null;
        const pr = k(f, t0, t0 + 80, 0, 1, Easing.out(Easing.cubic));
        return (
          <svg key={j} width={W} height={H} style={{ position: "absolute", inset: 0, opacity: (1 - pr) * 0.45 }}>
            <circle cx={ANEIS.cx} cy={ANEIS.cy} r={270 + pr * 520} fill="none" stroke={p.linhas} strokeWidth={2} />
          </svg>
        );
      })}

      {/* círculos em volta da logo */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {[
          { r: 212, w: 2, dash: "4 10", giro: f * 0.25, op: 0.5 },
          { r: 240, w: 6, dash: "120 26 30 26", giro: -f * 0.18, op: 0.32 },
          { r: 267, w: 1.5, dash: "2 0", giro: 0, op: 0.26 },
        ].map((a, i) => (
          <g key={i} transform={`rotate(${a.giro - 90} ${ANEIS.cx} ${ANEIS.cy})`} opacity={a.op * k(f, PICO - 4 + i * 4, PICO + 10 + i * 4, 0, 1, Easing.linear)}>
            <circle cx={ANEIS.cx} cy={ANEIS.cy} r={a.r * (0.82 + 0.18 * aneis)} fill="none" stroke={p.linhas} strokeWidth={a.w} strokeDasharray={a.dash} />
          </g>
        ))}
      </svg>

      {/* logo, sem sombra */}
      <div
        style={{
          position: "absolute",
          left: L.x,
          top: L.y,
          width: L.w,
          height: L.h,
          opacity: logoOp,
          transform: `scale(${pulso})`,
          transformOrigin: "50% 64%",
        }}
      >
        <Img src={pasta("logo-triangulo.png")} style={{ width: "100%", height: "100%" }} />
        {/* luz suave que passeia pela peça e clareia o azul (efeito metal/prata), recortada no desenho da logo */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            WebkitMaskImage: `url(${pasta("logo-triangulo.png")})`,
            maskImage: `url(${pasta("logo-triangulo.png")})`,
            WebkitMaskSize: "100% 100%",
            maskSize: "100% 100%",
            mixBlendMode: "screen",
            opacity: luzLogo,
            background: `radial-gradient(ellipse 62% 48% at ${luzX}% ${luzY}%, rgba(236,240,248,0.75), rgba(205,215,232,0.4) 40%, transparent 78%)`,
          }}
        />
      </div>

      {/* traço vertical */}
      <div
        style={{
          position: "absolute",
          left: TRACO.x,
          top: TRACO.y + (TRACO.h / 2) * (1 - divisor),
          width: 3,
          height: TRACO.h * divisor,
          borderRadius: 2,
          background: p.acento,
          boxShadow: `0 0 18px ${p.brilhoAcento}`,
        }}
      />

      {/* nome: se forma no pico da trilha */}
      <div style={{ position: "absolute", left: NOME.x, top: NOME.y, fontFamily: FONTE, color: BRANCO, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ position: "relative" }}>
          <Formacao palavra="JORNAL" estilo={{ fontSize: 192, fontWeight: 900, letterSpacing: ESPACO.JORNAL, lineHeight: 0.95 }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <span
            style={{
              fontSize: 44,
              fontWeight: 800,
              color: p.textoAcento,
              background: p.acento,
              padding: "6px 14px 8px",
              borderRadius: 8,
              lineHeight: 1,
              transform: `scale(${selo})`,
              opacity: Math.min(1, selo * 2),
            }}
          >
            DA
          </span>
          <Formacao palavra="ASSEMBLEIA" estilo={{ fontSize: 100, fontWeight: 800, letterSpacing: ESPACO.ASSEMBLEIA, lineHeight: 1 }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ================================================================= composição
export const JornalAssembleia: React.FC<{ edicao: Edicao }> = ({ edicao }) => {
  const f = useCurrentFrame();
  const p = PALETAS[edicao];
  const flash = f >= PICO - 1 ? Math.exp(-Math.max(0, f - PICO) / 4) * k(f, PICO - 2, PICO, 0, 1, Easing.linear) : 0;
  // curvas da abertura: formam-se de baixo para cima e saem pela parte de cima, por cima das telas
  const ondasForma = k(f, 0, ONDAS_ABERTURA.forma, 0, 1, Easing.inOut(Easing.cubic));
  const ondasSai = k(f, ONDAS_ABERTURA.sai, ONDAS_ABERTURA.fim, 0, 1, Easing.inOut(Easing.cubic));
  const moldura = k(f, HIT[0], HIT[0] + 20, 0, 1, Easing.linear) * k(f, PICO - 12, PICO - 2, 1, 0, Easing.linear);

  return (
    <PaletaCtx.Provider value={p}>
      <AbsoluteFill style={{ backgroundColor: p.base, fontFamily: FONTE }}>
        <Img src={pasta(p.fundo)} style={{ position: "absolute", width: W, height: H }} />
        {/* ondas grandes ao fundo, visíveis na abertura e durante o morph */}
        {/* anéis em perspectiva (3D) no fundo desde o início: na assinatura já estão em movimento */}
        <Piso3D f={f} entra={-400} cor={p.linhas} op={1} />

        <Sequence from={0} durationInFrames={HIT[1] + SOBREPOE}>
          <CenaA />
        </Sequence>
        <Sequence from={HIT[1]} durationInFrames={HIT[2] - HIT[1] + SOBREPOE}>
          <CenaB />
        </Sequence>
        {f < ONDAS_ABERTURA.fim && (
          <Ondas cx={1500} cy={1110} r0={260} passo={70} n={9} progresso={ondasForma} cauda={ondasSai} opacidade={0.32} />
        )}
        <Sequence from={HIT[2]} durationInFrames={HIT[3] - HIT[2] + SOBREPOE}>
          <CenaC />
        </Sequence>
        {f >= LOGO_ENTRA - 12 && <Cartela />}
        <Sequence from={HIT[3]} durationInFrames={LOGO_ENTRA + 12 - HIT[3]}>
          <CenaD />
        </Sequence>

        <ContornoLogo />
        <Flare op={k(f, 6, 30, 0, 1, Easing.linear) * k(f, MORPH_INICIO - 20, MORPH_INICIO + 6, 1, 0, Easing.linear)} />
        {/* na assinatura os pontinhos dos cantos dão lugar ao mapa do RN */}
        <Pontinhos op={k(f, 0, 12, 0, 1, Easing.linear) * k(f, PICO, PICO + 40, 1, 0.25, Easing.linear)} />
        <Moldura op={moldura} />

        {/* raios de luz nos impactos da trilha */}
        <Raio at={HIT[0] - 2} y={540} forca={0.9} />
        <Raio at={HIT[1] - 4} y={430} />
        <Raio at={HIT[2] - 4} y={640} />
        <Raio at={HIT[3] - 4} y={520} />
        <Raio at={PICO - 6} y={ANEIS.cy} dur={20} forca={1.2} />

        {/* clarão do impacto final */}
        <AbsoluteFill style={{ background: p.flash, opacity: flash * 0.2, mixBlendMode: "screen" }} />

        <Html5Audio src={pasta("trilha.m4a")} />
      </AbsoluteFill>
    </PaletaCtx.Provider>
  );
};
