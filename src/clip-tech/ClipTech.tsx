import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CAIXAS, PONTAS } from "./caixas";
import { FORMAS, Forma } from "./logo";
import * as T from "./timing";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const AZUL_TEC = "#1E6BFF"; // linhas técnicas (grade, contorno, HUD)
const GRADE = "#C9D5E6";

export type ClipTechProps = {
  largura: number;
  altura: number;
  escala: number;
  fundo: string;
  // Tema escuro: o logo (preto e azul-marinho) fica sobre um painel claro, para não sumir no fundo azul
  escuro?: boolean;
  painel?: number; // margem do painel em volta do logo (px da tela)
};
const CIANO = "#4FC3FF"; // linhas técnicas sobre o fundo escuro (distinto do azul-marinho do logo)
const GRADE_ESCURO = "#24498C";
// u: fator dos detalhes (traços, grade, HUD) em relação à versão 1920×1280
const fator = (escala: number) => escala / T.ESCALA;

// Desenha uma forma do SVG do cliente; o contorno usa pathLength=1 para animar o traço
const Forma: React.FC<{ f: Forma; fill?: string; stroke?: string; traco?: number; opacity?: number; espessura?: number }> = ({ f, fill, stroke, traco, opacity, espessura = 2.2 }) => {
  const comum = {
    fill: fill ?? "none",
    stroke: stroke ?? "none",
    strokeWidth: espessura,
    vectorEffect: "non-scaling-stroke" as const,
    pathLength: 1,
    strokeDasharray: traco !== undefined ? `${traco} 2` : undefined,
    opacity,
    fillRule: f.regra, // como no SVG do cliente: letras de PRODUÇÕES usam nonzero (partes sobrepostas)
  };
  return (
    <g transform={f.transform}>
      {f.tipo === "circle" ? <circle cx={f.cx} cy={f.cy} r={f.r} {...comum} /> : <path d={f.d} {...comum} />}
    </g>
  );
};

// Partículas: quadradinhos que viajam em linha reta até a forma e somem quando ela se preenche
const Particulas: React.FC<{ frame: number; escala: number; escuro: boolean }> = ({ frame, escala, escuro }) => {
  const itens: React.ReactNode[] = [];
  Object.entries(T.INICIO).forEach(([nome, ini]) => {
    const forma = FORMAS.find((f) => f.nome === nome)!;
    const cx = CAIXAS[nome];
    const n = nome === "C" ? 26 : 10;
    for (let k = 0; k < n; k++) {
      const s = `${nome}-${k}`;
      const alvoX = cx[0] + random(s + "x") * (cx[2] - cx[0]);
      const alvoY = cx[1] + random(s + "y") * (cx[3] - cx[1]);
      const ang = random(s + "a") * Math.PI * 2;
      const dist = 500 + random(s + "d") * 700;
      const partida = ini - 16 + random(s + "t") * 8;
      const chegada = ini + T.PREENCHE_ATRASO;
      const t = interpolate(frame, [partida, chegada], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
      const op = interpolate(frame, [partida, partida + 4, chegada - 2, chegada + 4], [0, 1, 1, 0], CL);
      if (op <= 0) continue;
      const x = alvoX + Math.cos(ang) * dist * (1 - t);
      const y = alvoY + Math.sin(ang) * dist * (1 - t);
      const lado = ((4 + random(s + "l") * 7) * fator(escala)) / escala;
      const vivo = forma.fill.includes("246,0,0") || forma.fill.includes("3,255,0"); // vermelho e verde aparecem no escuro
      const cor = escuro ? (vivo && random(s + "c") < 0.55 ? forma.fill : CIANO) : random(s + "c") < 0.55 ? forma.fill : AZUL_TEC;
      itens.push(<rect key={s} x={x - lado / 2} y={y - lado / 2} width={lado} height={lado} fill={cor} opacity={op} />);
    }
  });
  return <g>{itens}</g>;
};

export const ClipTech: React.FC<ClipTechProps> = ({ largura: W, altura: H, escala: E, fundo, escuro = false, painel = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const u = fator(E);
  const ponto = (x: number, y: number) => ({ x: (x - T.LOGO_CX) * E + W / 2, y: (y - T.LOGO_CY) * E + H / 2 });
  const linha = Math.max(1, 2.2 * u); // espessura dos contornos e linhas técnicas
  const tec = escuro ? CIANO : AZUL_TEC; // cor das linhas fora do logo
  // Painel claro (tema escuro): "liga" como uma tela — uma linha que se abre na horizontal e depois na vertical
  const painelL = interpolate(frame, [T.PAINEL_INI, T.PAINEL_INI + 10], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const painelA = interpolate(frame, [T.PAINEL_INI + 9, T.PAINEL_INI + 20], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });

  const saida = interpolate(frame, [T.SAIDA_INI, T.SAIDA_INI + T.SAIDA_DUR], [1, 0], { ...CL, easing: Easing.inOut(Easing.quad) });
  const grade = interpolate(frame, [T.GRADE_INI, T.GRADE_INI + 20], [0, 1], CL) * saida;
  const zoom = interpolate(frame, [0, T.ZOOM_FIM], [0.94, 1], { ...CL, easing: Easing.out(Easing.cubic) });

  // Varredura de abertura (tela inteira) e de confirmação (sobre o logo)
  const varre = interpolate(frame, [T.VARREDURA_INI, T.VARREDURA_INI + T.VARREDURA_DUR], [-40 * u, W + 40 * u], {
    ...CL,
    easing: Easing.inOut(Easing.cubic),
  });
  const varreOp = interpolate(frame, [T.VARREDURA_INI, T.VARREDURA_INI + 4, T.VARREDURA_INI + T.VARREDURA_DUR - 4, T.VARREDURA_INI + T.VARREDURA_DUR], [0, 1, 1, 0], CL);
  const caixaLogo = { a: ponto(182.7, 92.8), b: ponto(1586.9, 963) };
  const conf = interpolate(frame, [T.CONFIRMA_INI, T.CONFIRMA_INI + T.CONFIRMA_DUR], [caixaLogo.a.x - 60 * u, caixaLogo.b.x + 60 * u], {
    ...CL,
    easing: Easing.inOut(Easing.cubic),
  });
  const confOp = interpolate(frame, [T.CONFIRMA_INI, T.CONFIRMA_INI + 4, T.CONFIRMA_INI + T.CONFIRMA_DUR - 5, T.CONFIRMA_INI + T.CONFIRMA_DUR], [0, 0.9, 0.9, 0], CL);

  // HUD: cantoneiras que se fecham em volta do logo
  const hud = spring({ frame: frame - T.HUD_INI, fps, config: { damping: 18, mass: 0.8 } });
  const folga = interpolate(hud, [0, 1], [160 * u + painel, 34 * u + painel]);
  const hudOp = interpolate(frame, [T.HUD_INI, T.HUD_INI + 6], [0, 1], CL) * saida;
  const braco = 70 * u;
  const cantos = [
    { x: caixaLogo.a.x - folga, y: caixaLogo.a.y - folga, sx: 1, sy: 1 },
    { x: caixaLogo.b.x + folga, y: caixaLogo.a.y - folga, sx: -1, sy: 1 },
    { x: caixaLogo.a.x - folga, y: caixaLogo.b.y + folga, sx: 1, sy: -1 },
    { x: caixaLogo.b.x + folga, y: caixaLogo.b.y + folga, sx: -1, sy: -1 },
  ];

  // Linha que corre sob PRODUÇÕES enquanto as letras decodificam
  const L = CAIXAS.letras;
  const sob = interpolate(frame, [T.LETRAS_INI - 4, T.LETRAS_INI + 8 * T.LETRAS_PASSO + T.LETRAS_DUR], [L[0], L[2]], {
    ...CL,
    easing: Easing.inOut(Easing.quad),
  });
  const sobOp = interpolate(
    frame,
    [T.LETRAS_INI - 4, T.LETRAS_INI, T.LETRAS_INI + 8 * T.LETRAS_PASSO + T.LETRAS_DUR, T.LETRAS_INI + 8 * T.LETRAS_PASSO + T.LETRAS_DUR + 8],
    [0, 1, 1, 0],
    CL,
  );

  const passoGrade = Math.max(18, 64 * u);
  const linhasV = Array.from({ length: Math.ceil(W / passoGrade) + 1 }, (_, k) => k * passoGrade);
  const linhasH = Array.from({ length: Math.ceil(H / passoGrade) + 1 }, (_, k) => k * passoGrade);

  return (
    <AbsoluteFill style={{ backgroundColor: "#FFFFFF" }}>
      <Img src={staticFile(fundo)} style={{ width: "100%", height: "100%" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="g-grade" cx="0.5" cy="0.5" r="0.62">
            <stop offset="0" stopColor="#fff" stopOpacity="0.15" />
            <stop offset="0.55" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.35" />
          </radialGradient>
          <mask id="m-grade" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <rect width={W} height={H} fill="url(#g-grade)" />
            {/* a grade só existe à esquerda da varredura de abertura */}
            <rect x={varre} width={W} height={H} fill="#000" />
          </mask>
          <linearGradient id="g-varre" x1="0" x2="1">
            <stop offset="0" stopColor={tec} stopOpacity="0" />
            <stop offset="1" stopColor={tec} stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Grade técnica */}
        <g mask="url(#m-grade)" opacity={grade}>
          {linhasV.map((x) => (
            <line key={`v${x}`} x1={x + 0.5} y1={0} x2={x + 0.5} y2={H} stroke={escuro ? GRADE_ESCURO : GRADE} strokeWidth={1} />
          ))}
          {linhasH.map((y) => (
            <line key={`h${y}`} x1={0} y1={y + 0.5} x2={W} y2={y + 0.5} stroke={escuro ? GRADE_ESCURO : GRADE} strokeWidth={1} />
          ))}
        </g>
        {varreOp > 0 && (
          <g opacity={varreOp}>
            <rect x={varre - 140 * u} y={0} width={140 * u} height={H} fill="url(#g-varre)" />
            <rect x={varre - linha / 2} y={0} width={linha} height={H} fill={tec} />
          </g>
        )}

        {/* HUD */}
        <g opacity={hudOp} stroke={tec} strokeWidth={Math.max(1.2, 3 * u)} fill="none" strokeLinecap="square">
          {cantos.map((c, k) => (
            <path key={k} d={`M${c.x} ${c.y + c.sy * braco} V${c.y} H${c.x + c.sx * braco}`} />
          ))}
          {cantos.map((c, k) => (
            <rect key={`q${k}`} x={c.x + c.sx * 12 * u - 4 * u} y={c.y + c.sy * 12 * u - 4 * u} width={Math.max(2, 8 * u)} height={Math.max(2, 8 * u)} fill={tec} stroke="none" />
          ))}
        </g>

        {/* Logo do cliente */}
        <g
          transform={`translate(${W / 2} ${H / 2}) scale(${E * zoom}) translate(${-T.LOGO_CX} ${-T.LOGO_CY})`}
        >
          {escuro && painelL > 0 && (() => {
            const m = painel / E;
            const [x0, y0, x1, y1] = [182.7 - m, 92.8 - m, 1586.9 + m, 963 + m];
            const lw = (x1 - x0) * painelL;
            const lh = Math.max(linha / E, (y1 - y0) * painelA);
            const cx = (x0 + x1) / 2;
            const cy = (y0 + y1) / 2;
            return (
              <g>
                <rect x={cx - lw / 2} y={cy - lh / 2} width={lw} height={lh} rx={Math.min(14 / E, lh / 2)} fill="#FFFFFF" />
                <rect x={cx - lw / 2} y={cy - lh / 2} width={lw} height={lh} rx={Math.min(14 / E, lh / 2)} fill="none" stroke={CIANO} strokeWidth={1.5} vectorEffect="non-scaling-stroke" opacity={0.25 + 0.75 * saida} />
              </g>
            );
          })()}
          <Particulas frame={frame} escala={E} escuro={escuro} />
          {FORMAS.map((f) => {
            if (f.nome.startsWith("letra")) {
              const k = Number(f.nome.slice(5));
              const ini = T.LETRAS_INI + k * T.LETRAS_PASSO;
              if (frame < ini) return null;
              // decodificação: pisca em degraus fixos e firma
              const passos = [0.9, 0.15, 0.7, 0.3, 1, 0.5, 1, 1, 1];
              const idx = Math.min(passos.length - 1, Math.floor(((frame - ini) / T.LETRAS_DUR) * passos.length));
              const dx = interpolate(frame, [ini, ini + T.LETRAS_DUR], [-14, 0], { ...CL, easing: Easing.out(Easing.cubic) });
              return (
                <g key={f.nome} transform={`translate(${dx} 0)`}>
                  {idx < 4 && <Forma f={f} stroke={AZUL_TEC} traco={1} espessura={linha} />}
                  <Forma f={f} fill={f.fill} opacity={passos[idx]} />
                </g>
              );
            }
            const ini = T.INICIO[f.nome];
            if (frame < ini) return null;
            const traco = interpolate(frame, [ini, ini + T.DESENHO_DUR], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
            const pre = ini + T.PREENCHE_ATRASO;
            const preenche = interpolate(frame, [pre, pre + T.PREENCHE_DUR], [0, 1], { ...CL, easing: Easing.out(Easing.quad) });
            const contorno = interpolate(frame, [pre + T.PREENCHE_DUR, pre + T.PREENCHE_DUR + 10], [1, 0], CL);
            const ponta = PONTAS[f.nome];
            const s = ponta ? interpolate(spring({ frame: frame - ini, fps, config: { damping: 12, mass: 0.6 } }), [0, 1], [0.7, 1]) : 1;
            const escala = ponta ? `translate(${ponta[0]} ${ponta[1]}) scale(${s}) translate(${-ponta[0]} ${-ponta[1]})` : undefined;
            return (
              <g key={f.nome} transform={escala}>
                {preenche > 0 && <Forma f={f} fill={f.fill} opacity={preenche} />}
                {contorno > 0 && <Forma f={f} stroke={AZUL_TEC} traco={traco} opacity={contorno} espessura={linha} />}
              </g>
            );
          })}
          {sobOp > 0 && <rect x={L[0]} y={L[3] + (22 * u) / E} width={Math.max(0, sob - L[0])} height={Math.max(1.2, 4 * u) / E} fill={AZUL_TEC} opacity={sobOp} />}
        </g>

        {/* Varredura de confirmação */}
        {confOp > 0 && (
          <g opacity={confOp}>
            <rect x={conf - 90 * u} y={caixaLogo.a.y - 40 * u} width={90 * u} height={caixaLogo.b.y - caixaLogo.a.y + 80 * u} fill="url(#g-varre)" />
            <rect x={conf - linha / 2} y={caixaLogo.a.y - 40 * u} width={linha} height={caixaLogo.b.y - caixaLogo.a.y + 80 * u} fill={AZUL_TEC} />
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
