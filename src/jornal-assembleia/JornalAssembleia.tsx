import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import React from "react";
import {
  AbsoluteFill,
  Easing,
  Html5Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  ASSINATURA,
  BRILHO,
  DIVISOR,
  DURACAO,
  HIT,
  LOGO,
  LOGO_ENTRA,
  MORPH_FIM,
  MORPH_INICIO,
  PALAVRA_ATRASO,
  PASSO_LETRA,
  SOBREPOE,
  TITULO,
  TITULO_L2,
} from "./timing";

const W = 1920;
const H = 1080;
const AZUL = "#2F7BFF";
const AZUL_CLARO = "#8FB8FF";
const BRANCO = "#F5F7FA";
const FONTE = "Inter, 'Helvetica Neue', Arial, sans-serif";

const EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const SUAVE = Easing.bezier(0.65, 0, 0.35, 1);
const pasta = (n: string) => staticFile(`jornal-assembleia/${n}`);

// interpolação com clamp (padrão do repositório)
const k = (f: number, a: number, b: number, de = 0, para = 1, easing = EXPO) =>
  interpolate(f, [a, b], [de, para], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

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
          filter: "saturate(0.78) contrast(1.08) brightness(1.0)",
        }}
      />
      {/* tom azul institucional */}
      <AbsoluteFill style={{ background: "#2A5BFF", mixBlendMode: "color", opacity: 0.24 }} />
      <AbsoluteFill style={{ background: "#0A1E55", mixBlendMode: "multiply", opacity: 0.12 }} />
      <Img src={pasta("vinheta.png")} style={{ position: "absolute", width: W, height: H }} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- ondas (o símbolo da logo)
const arco = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};

const Ondas: React.FC<{
  cx: number;
  cy: number;
  r0: number;
  passo: number;
  n: number;
  progresso: number;
  espessura?: number;
  opacidade?: number;
  giro?: number;
}> = ({ cx, cy, r0, passo, n, progresso, espessura = 3, opacidade = 0.5, giro = 0 }) => (
  <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
    <g transform={`rotate(${giro} ${cx} ${cy})`}>
      {Array.from({ length: n }).map((_, i) => {
        const r = r0 + i * passo;
        const comp = (Math.PI * r * 120) / 180;
        const p = Math.min(1, Math.max(0, progresso * 1.6 - i * (0.6 / n)));
        return (
          <path
            key={i}
            d={arco(cx, cy, r, 180, 300)}
            fill="none"
            stroke={i % 3 === 0 ? AZUL_CLARO : BRANCO}
            strokeWidth={espessura}
            strokeLinecap="round"
            strokeDasharray={comp}
            strokeDashoffset={comp * (1 - p)}
            opacity={opacidade * (1 - i / (n * 1.6))}
          />
        );
      })}
    </g>
  </svg>
);

// ---------------------------------------------------------------- raio de luz anamórfico
const Raio: React.FC<{ at: number; y: number; dur?: number; forca?: number }> = ({ at, y, dur = 16, forca = 1 }) => {
  const f = useCurrentFrame();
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
          background: "radial-gradient(closest-side, rgba(255,255,255,1), rgba(120,170,255,0.7) 40%, rgba(47,123,255,0))",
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
          background: "radial-gradient(closest-side, rgba(170,205,255,0.55), rgba(47,123,255,0.18) 45%, rgba(47,123,255,0))",
        }}
      />
    </div>
  );
};

// ---------------------------------------------------------------- palavra-chave + selo (estilo GC)
const Palavra: React.FC<{ texto: string; selo: string; f: number; sai: number }> = ({ texto, selo, f, sai }) => {
  const { fps } = useVideoConfig();
  const linha = k(f, PALAVRA_ATRASO, PALAVRA_ATRASO + 16);
  const saida = k(f, sai - 8, sai, 0, 1, SUAVE);
  return (
    <div style={{ position: "absolute", left: 120, bottom: 150, fontFamily: FONTE, opacity: 1 - saida, transform: `translateX(${-60 * saida}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 14, overflow: "hidden" }}>
        <div style={{ width: 54 * linha, height: 4, background: AZUL, borderRadius: 2 }} />
        <div
          style={{
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: 8,
            color: AZUL_CLARO,
            transform: `translateY(${(1 - k(f, PALAVRA_ATRASO + 4, PALAVRA_ATRASO + 18)) * 40}px)`,
          }}
        >
          {selo}
        </div>
      </div>
      <div style={{ display: "flex", overflow: "hidden", paddingBottom: 6 }}>
        {texto.split("").map((c, i) => {
          const s = spring({ frame: f - PALAVRA_ATRASO - i * 1.4, fps, config: { damping: 200, mass: 0.6 } });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontSize: 132,
                fontWeight: 900,
                letterSpacing: -2,
                lineHeight: 1,
                color: BRANCO,
                transform: `translateY(${(1 - s) * 110}%)`,
                textShadow: "0 6px 30px rgba(0,8,30,0.45)",
              }}
            >
              {c}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// marcas de canto e linha fina, discretas (acabamento de telejornal)
const Moldura: React.FC<{ op: number }> = ({ op }) => {
  const c = (st: React.CSSProperties) => (
    <div style={{ position: "absolute", width: 34, height: 34, borderColor: "rgba(170,200,255,0.55)", borderStyle: "solid", borderWidth: 0, ...st }} />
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

// ================================================================= CENAS
// A · abertura: uma linha de luz se abre como uma fenda e revela a fachada com as bandeiras
const CenaA: React.FC = () => {
  const f = useCurrentFrame();
  const dur = HIT[1] + SOBREPOE;
  const linha = k(f, 0, HIT[0], 0, 1, SUAVE);
  const abre = k(f, HIT[0], HIT[0] + 22);
  const meio = 50 * (1 - abre);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(${meio}% 0 ${meio}% 0)` }}>
        <Foto src="fachada-bandeiras.jpg" f={f} dur={dur} zoom={[1.28, 1.1]} x={[40, -30]} origem="45% 45%" />
      </AbsoluteFill>
      {/* a linha que vira fenda */}
      <div
        style={{
          position: "absolute",
          left: W / 2 - (W / 2) * linha,
          width: W * linha,
          top: H / 2 - 1 - (H / 2) * abre,
          height: 2,
          background: BRANCO,
          boxShadow: `0 0 24px 4px ${AZUL}`,
          opacity: 1 - k(f, HIT[0] + 6, HIT[0] + 20, 0, 1, Easing.linear),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: W / 2 - (W / 2) * linha,
          width: W * linha,
          top: H / 2 - 1 + (H / 2) * abre,
          height: 2,
          background: BRANCO,
          boxShadow: `0 0 24px 4px ${AZUL}`,
          opacity: 1 - k(f, HIT[0] + 6, HIT[0] + 20, 0, 1, Easing.linear),
        }}
      />
      <Palavra texto="INFORMAÇÃO" selo="PALÁCIO JOSÉ AUGUSTO · NATAL/RN" f={f - HIT[0]} sai={HIT[1] - HIT[0] + 4} />
    </AbsoluteFill>
  );
};

// B · painéis inclinados (ângulo do triângulo) entram em sequência
const CenaB: React.FC = () => {
  const f = useCurrentFrame();
  const dur = HIT[2] - HIT[1] + SOBREPOE;
  const n = 5;
  const inc = 320; // inclinação dos painéis (px), lado do triângulo
  const larg = (W + inc) / n;
  return (
    <AbsoluteFill>
      {Array.from({ length: n }).map((_, i) => {
        const p = k(f, i * 2, i * 2 + 18);
        const x0 = i * larg - inc;
        const pts = `${x0 + inc}px 0, ${x0 + larg + inc + 2}px 0, ${x0 + larg + 2}px ${H}px, ${x0}px ${H}px`;
        return (
          <AbsoluteFill key={i} style={{ clipPath: `polygon(${pts})`, transform: `translateX(${(1 - p) * (W * 0.7 + i * 120)}px)` }}>
            <Foto src="fachada-letreiro.jpg" f={f} dur={dur} zoom={[1.16, 1.04]} x={[-20, 40]} origem="30% 40%" />
          </AbsoluteFill>
        );
      })}
      {/* arestas de luz nas juntas, somem quando os painéis assentam */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: k(f, 10, 26, 0.9, 0, Easing.linear) }}>
        {Array.from({ length: n - 1 }).map((_, i) => {
          const p = k(f, (i + 1) * 2, (i + 1) * 2 + 18);
          const dx = (1 - p) * (W * 0.7 + (i + 1) * 120);
          const x0 = (i + 1) * larg - inc + dx;
          return <line key={i} x1={x0 + inc} y1={0} x2={x0} y2={H} stroke={AZUL_CLARO} strokeWidth={2} />;
        })}
      </svg>
      <Palavra texto="TRANSPARÊNCIA" selo="TV ASSEMBLEIA RN" f={f} sai={HIT[2] - HIT[1] + 4} />
    </AbsoluteFill>
  );
};

// C · o triângulo da logo cresce do centro e abre a escadaria
const CenaC: React.FC = () => {
  const f = useCurrentFrame();
  const dur = HIT[3] - HIT[2] + SOBREPOE;
  const S = k(f, 0, 24, 0, 4800);
  const cx = W / 2;
  const cy = 600;
  const h = S * 0.866;
  const tri = (s: number) => {
    const hh = s * 0.866;
    return [
      [cx, cy - (2 * hh) / 3],
      [cx + s / 2, cy + hh / 3],
      [cx - s / 2, cy + hh / 3],
    ];
  };
  const pts = tri(S).map(([x, y]) => `${x}px ${y}px`).join(", ");
  const contorno = tri(S * 1.06 + 40);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `polygon(${pts})` }}>
        <Foto src="fachada-escadaria.jpg" f={f} dur={dur} zoom={[1.06, 1.2]} y={[0, -10]} origem="57% 58%" />
      </AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: h > 0 ? k(f, 14, 26, 1, 0, Easing.linear) : 0 }}>
        <polygon points={contorno.map((p) => p.join(",")).join(" ")} fill="none" stroke={BRANCO} strokeWidth={3} />
      </svg>
      <Palavra texto="CIDADANIA" selo="O PARLAMENTO POTIGUAR" f={f} sai={HIT[3] - HIT[2] + 4} />
    </AbsoluteFill>
  );
};

// D · fatias horizontais montam a foto; depois ela se fecha no triângulo da logo (morph)
const CenaD: React.FC = () => {
  const f = useCurrentFrame();
  const g = f + HIT[3]; // frame global
  const n = 6;
  const fh = H / n;
  const m = k(g, MORPH_INICIO, MORPH_FIM, 0, 1, Easing.bezier(0.7, 0, 0.2, 1));
  // retângulo da tela -> triângulo da logo (os dois cantos de cima se juntam no ápice)
  const L = LOGO;
  const alvo = [
    [L.x + L.w / 2, L.y + 4],
    [L.x + L.w / 2, L.y + 4],
    [L.x + L.w - 2, L.y + L.h - 6],
    [L.x + 2, L.y + L.h - 6],
  ];
  const ori = [
    [0, 0],
    [W, 0],
    [W, H],
    [0, H],
  ];
  const poly = ori.map(([x, y], i) => `${x + (alvo[i][0] - x) * m}px ${y + (alvo[i][1] - y) * m}px`).join(", ");
  // a foto encolhe junto com a máscara (câmera recuando)
  const escala = 1 - 0.62 * m;
  const centroX = L.x + L.w / 2;
  const centroY = L.y + L.h * 0.62;
  const someFoto = k(g, LOGO_ENTRA, LOGO_ENTRA + 10, 1, 0, Easing.linear);
  return (
    <AbsoluteFill style={{ opacity: someFoto }}>
      <AbsoluteFill style={{ clipPath: `polygon(${poly})` }}>
        <AbsoluteFill
          style={{
            transform: `translate(${(centroX - W / 2) * m}px, ${(centroY - H / 2) * m}px) scale(${escala})`,
          }}
        >
          {Array.from({ length: n }).map((_, i) => {
            const p = k(f, i * 1.5, i * 1.5 + 16);
            const lado = i % 2 === 0 ? -1 : 1;
            return (
              <AbsoluteFill
                key={i}
                style={{
                  clipPath: `inset(${i * fh}px 0 ${H - (i + 1) * fh - 1}px 0)`,
                  transform: `translateX(${lado * (1 - p) * W}px)`,
                }}
              >
                <Foto src="fachada-palmeira.jpg" f={f} dur={MORPH_FIM - HIT[3]} zoom={[1.22, 1.08]} x={[-30, 30]} origem="40% 50%" />
              </AbsoluteFill>
            );
          })}
        </AbsoluteFill>
      </AbsoluteFill>
      {/* contorno de luz durante o morph */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: k(g, MORPH_INICIO + 6, MORPH_INICIO + 16, 0, 1) }}>
        <polygon
          points={ori.map(([x, y], i) => `${x + (alvo[i][0] - x) * m},${y + (alvo[i][1] - y) * m}`).join(" ")}
          fill="none"
          stroke={AZUL_CLARO}
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ filter: `drop-shadow(0 0 10px ${AZUL})` }}
        />
      </svg>
    </AbsoluteFill>
  );
};

// E · cartela final
const Letras: React.FC<{ texto: string; inicio: number; estilo: React.CSSProperties }> = ({ texto, inicio, estilo }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", overflow: "hidden", paddingBottom: 8 }}>
      {texto.split("").map((c, i) => {
        const s = spring({ frame: f - inicio - i * PASSO_LETRA, fps, config: { damping: 200, mass: 0.7 } });
        return (
          <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - s) * 115}%)`, ...estilo }}>
            {c}
          </span>
        );
      })}
    </div>
  );
};

const Cartela: React.FC = () => {
  const f = useCurrentFrame();
  const L = LOGO;
  const lcx = L.x + L.w / 2;
  const lcy = L.y + L.h * 0.6;
  // centro das ondas da logo (canto inferior direito do triângulo)
  const ocx = L.x + L.w * 0.86;
  const ocy = L.y + L.h * 0.99;

  const fundo = k(f, LOGO_ENTRA - 6, LOGO_ENTRA + 30, 0, 1, Easing.linear);
  const logoOp = k(f, LOGO_ENTRA, LOGO_ENTRA + 10, 0, 1, Easing.linear);
  const pulso = 1 + 0.06 * Math.exp(-Math.max(0, f - HIT[4]) / 5) * (f >= HIT[4] ? 1 : 0);
  const respiro = 1 + 0.025 * k(f, HIT[4], DURACAO, 0, 1, Easing.out(Easing.quad));
  const aneis = k(f, HIT[4], HIT[4] + 34);
  const divisor = k(f, DIVISOR, DIVISOR + 20);
  const brilho = k(f, BRILHO, BRILHO + 26, -0.3, 1.3, SUAVE);
  const selo = k(f, TITULO_L2 - 2, TITULO_L2 + 14);

  return (
    <AbsoluteFill style={{ transform: `scale(${respiro})`, transformOrigin: "50% 52%" }}>
      <Img src={pasta("fundo-final.png")} style={{ position: "absolute", width: W, height: H, opacity: fundo * 0.5 }} />
      <Img src={pasta("vinheta.png")} style={{ position: "absolute", width: W, height: H, opacity: fundo * 0.8 }} />

      {/* ondas que emanam da logo, como sinal no ar */}
      {[0, 1, 2].map((j) => {
        const t0 = HIT[4] + j * 34;
        const p = k(f, t0, t0 + 70, 0, 1, Easing.out(Easing.cubic));
        if (f < t0) return null;
        return (
          <svg key={j} width={W} height={H} style={{ position: "absolute", inset: 0, opacity: (1 - p) * 0.4 }}>
            <path d={arco(ocx, ocy, 180 + p * 760, 180, 300)} fill="none" stroke={AZUL_CLARO} strokeWidth={3} strokeLinecap="round" />
          </svg>
        );
      })}

      {/* anéis segmentados em volta da logo (releitura moderna dos aros da vinheta antiga) */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {[
          { r: 232, w: 2, dash: "4 10", giro: f * 0.25, op: 0.45 },
          { r: 262, w: 6, dash: "120 26 30 26", giro: -f * 0.18, op: 0.28 },
          { r: 300, w: 1.5, dash: "2 0", giro: 0, op: 0.22 },
        ].map((a, i) => (
          <g key={i} transform={`rotate(${a.giro - 90} ${lcx} ${lcy})`} opacity={a.op * k(f, HIT[4] + i * 4, HIT[4] + i * 4 + 14, 0, 1, Easing.linear)}>
            <circle cx={lcx} cy={lcy} r={a.r * (0.86 + 0.14 * aneis)} fill="none" stroke={AZUL_CLARO} strokeWidth={a.w} strokeDasharray={a.dash} />
          </g>
        ))}
      </svg>

      {/* logo */}
      <div
        style={{
          position: "absolute",
          left: L.x,
          top: L.y,
          width: L.w,
          height: L.h,
          opacity: logoOp,
          transform: `scale(${pulso})`,
          transformOrigin: "50% 60%",
          filter: `drop-shadow(0 0 ${30 + 30 * (pulso - 1) * 10}px rgba(47,123,255,0.55))`,
        }}
      >
        <Img src={pasta("logo-triangulo.png")} style={{ width: "100%", height: "100%" }} />
      </div>

      {/* divisor vertical */}
      <div
        style={{
          position: "absolute",
          left: 796,
          top: 540 - 165 * divisor,
          width: 3,
          height: 330 * divisor,
          borderRadius: 2,
          background: AZUL,
          boxShadow: `0 0 18px ${AZUL}`,
        }}
      />

      {/* título */}
      <div style={{ position: "absolute", left: 846, top: 352, fontFamily: FONTE, color: BRANCO }}>
        <div style={{ position: "relative" }}>
          <Letras texto="JORNAL" inicio={TITULO} estilo={{ fontSize: 192, fontWeight: 900, letterSpacing: -4, lineHeight: 0.95 }} />
          {/* brilho que atravessa o título */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(105deg, rgba(255,255,255,0) ${brilho * 100 - 12}%, rgba(255,255,255,0.75) ${brilho * 100}%, rgba(255,255,255,0) ${brilho * 100 + 12}%)`,
              mixBlendMode: "overlay",
              pointerEvents: "none",
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 4 }}>
          <div
            style={{
              fontSize: 44,
              fontWeight: 800,
              color: BRANCO,
              background: AZUL,
              padding: "6px 14px 8px",
              borderRadius: 8,
              lineHeight: 1,
              transform: `scale(${selo})`,
              opacity: selo,
            }}
          >
            DA
          </div>
          <Letras texto="ASSEMBLEIA" inicio={TITULO_L2} estilo={{ fontSize: 100, fontWeight: 800, letterSpacing: 3, lineHeight: 1 }} />
        </div>
        <div
          style={{
            marginTop: 22,
            fontSize: 24,
            fontWeight: 600,
            letterSpacing: 11,
            color: AZUL_CLARO,
            opacity: k(f, ASSINATURA, ASSINATURA + 14, 0, 1, Easing.linear),
            transform: `translateX(${(1 - k(f, ASSINATURA, ASSINATURA + 20)) * -30}px)`,
          }}
        >
          TV ASSEMBLEIA RN
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ================================================================= composição
export const JornalAssembleia: React.FC = () => {
  const f = useCurrentFrame();
  const flash = Math.exp(-Math.max(0, f - HIT[4]) / 4) * (f >= HIT[4] - 1 ? 1 : 0) * k(f, HIT[4] - 2, HIT[4], 0, 1, Easing.linear);
  const ondasFundo = k(f, 0, 90, 0, 1, Easing.out(Easing.cubic));
  const moldura = k(f, HIT[0], HIT[0] + 20, 0, 1, Easing.linear) * k(f, HIT[4] - 10, HIT[4], 1, 0, Easing.linear);

  return (
    <AbsoluteFill style={{ backgroundColor: "#02040A", fontFamily: FONTE }}>
      <Img src={pasta("fundo.png")} style={{ position: "absolute", width: W, height: H }} />
      {/* ondas grandes ao fundo, só aparecem enquanto a primeira foto não cobre a tela */}
      <Ondas cx={1500} cy={1000} r0={260} passo={70} n={9} progresso={ondasFundo} opacidade={0.35} giro={f * 0.04} />

      <Sequence from={0} durationInFrames={HIT[1] + SOBREPOE}>
        <CenaA />
      </Sequence>
      <Sequence from={HIT[1]} durationInFrames={HIT[2] - HIT[1] + SOBREPOE}>
        <CenaB />
      </Sequence>
      <Sequence from={HIT[2]} durationInFrames={HIT[3] - HIT[2] + SOBREPOE}>
        <CenaC />
      </Sequence>
      {f >= LOGO_ENTRA - 8 && <Cartela />}
      <Sequence from={HIT[3]} durationInFrames={LOGO_ENTRA + 12 - HIT[3]}>
        <CenaD />
      </Sequence>

      <Moldura op={moldura} />

      {/* raios de luz nos impactos da trilha */}
      <Raio at={HIT[0] - 2} y={540} forca={0.9} />
      <Raio at={HIT[1] - 4} y={430} />
      <Raio at={HIT[2] - 4} y={640} />
      <Raio at={HIT[3] - 4} y={520} />
      <Raio at={HIT[4] - 6} y={LOGO.y + LOGO.h * 0.6} dur={20} forca={1.2} />

      {/* clarão do impacto final */}
      <AbsoluteFill style={{ background: "#CFE0FF", opacity: flash * 0.28, mixBlendMode: "screen" }} />

      <Html5Audio src={pasta("trilha.m4a")} />
    </AbsoluteFill>
  );
};
