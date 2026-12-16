import { AbsoluteFill, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Whoosh } from "../Whoosh";
import * as T from "./timing";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Ponto da imagem original (px) → ponto na tela 1920×1280
const px = (x: number) => T.DESLOC_X + x * T.ESCALA_IMG;
const py = (y: number) => y * T.ESCALA_IMG;

const camada = (nome: string) => staticFile(`clip-logo/camadas/${nome}.png`);

const Camada: React.FC<{ nome: string; transform?: string; opacity?: number; mask?: string; clipPath?: string }> = ({
  nome,
  ...rest
}) => <image href={camada(nome)} x={0} y={0} width={T.LARGURA} height={T.ALTURA} {...rest} />;

// Escala em torno de um ponto da imagem original
const escalaEm = (x: number, y: number, s: number) => `translate(${px(x)} ${py(y)}) scale(${s}) translate(${-px(x)} ${-py(y)})`;

const C_CENTRO = { x: 274, y: 461.5 };
const PETALAS = [
  { nome: "verm", ponta: [316, 405] },
  { nome: "verd", ponta: [336, 424] },
  { nome: "azul", ponta: [346, 450] },
] as const;
const CAPSULA_X = [667, 1112];
const SLOGAN_X = [630, 1080];

export const ClipLogo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const mola = (ini: number, config = {}) => spring({ frame: frame - ini, fps, config: { damping: 14, mass: 0.7, ...config } });

  const zoom = interpolate(frame, [0, T.ZOOM_FIM], [0.93, 1], { ...CL, easing: Easing.out(Easing.cubic) });

  const ponto = mola(T.PONTO, { damping: 10 });

  // C: arco que gira a partir do topo (anti-horário) revelando a camada do C
  const cProg = interpolate(frame, [T.C_INI, T.C_INI + T.C_DUR], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const cGiro = interpolate(cProg, [0, 1], [-35, 0]);
  const anguloTopo = (Math.atan2(330.7 - C_CENTRO.y, 292 - C_CENTRO.x) * 180) / Math.PI;

  const cap = interpolate(frame, [T.CAPSULA, T.CAPSULA + T.CAPSULA_DUR], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const slg = interpolate(frame, [T.SLOGAN_INI, T.SLOGAN_INI + T.SLOGAN_DUR], [0, 1], { ...CL, easing: Easing.inOut(Easing.quad) });
  const borda = 60; // borda suave da revelação do slogan (px da tela)
  const slgX = interpolate(slg, [0, 1], [px(SLOGAN_X[0]) - borda, px(SLOGAN_X[1]) + 10]);

  const camera = `translate(${T.LARGURA / 2} ${T.ALTURA / 2}) scale(${zoom}) translate(${-T.LARGURA / 2} ${-T.ALTURA / 2})`;

  return (
    <AbsoluteFill style={{ backgroundColor: "#FFFFFF" }}>
      <Whoosh at={T.PONTO} volume={0.45} />
      <Whoosh at={T.C_INI} />
      <Whoosh at={T.PETALAS_INI[0]} volume={0.6} />
      <Whoosh at={T.LIP_INI[0]} volume={0.6} />
      <Whoosh at={T.CAPSULA} volume={0.7} />
      <Whoosh at={T.SLOGAN_INI} volume={0.4} />
      <svg width={T.LARGURA} height={T.ALTURA} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <mask id="mask-c" maskUnits="userSpaceOnUse" x="0" y="0" width={T.LARGURA} height={T.ALTURA}>
            <g transform={`translate(${px(C_CENTRO.x)} ${py(C_CENTRO.y)}) rotate(${anguloTopo - 6}) scale(1 -1)`}>
              <circle r={90 * T.ESCALA_IMG} fill="none" stroke="#fff" strokeWidth={180 * T.ESCALA_IMG} pathLength={1} strokeDasharray={`${cProg} 2`} />
            </g>
          </mask>
          <clipPath id="clip-capsula">
            <rect x={px(CAPSULA_X[0])} y={0} width={(px(CAPSULA_X[1]) - px(CAPSULA_X[0])) * cap} height={T.ALTURA} />
          </clipPath>
          <linearGradient id="g-slogan" gradientUnits="userSpaceOnUse" x1={slgX} y1="0" x2={slgX + borda} y2="0">
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <mask id="mask-slogan" maskUnits="userSpaceOnUse" x="0" y="0" width={T.LARGURA} height={T.ALTURA}>
            <rect x="0" y="0" width={T.LARGURA} height={T.ALTURA} fill="url(#g-slogan)" />
          </mask>
        </defs>
        <g transform={camera}>
          <Camada nome="capsula" clipPath="url(#clip-capsula)" opacity={cap > 0 ? 1 : 0} />
          {cProg > 0 && (
            <g mask={cProg < 1 ? "url(#mask-c)" : undefined}>
              <Camada nome="c" transform={`rotate(${cGiro} ${px(C_CENTRO.x)} ${py(C_CENTRO.y)})`} />
            </g>
          )}
          {(["l", "i", "p"] as const).map((nome, i) => {
            const p = mola(T.LIP_INI[i], { damping: 13 });
            const dy = interpolate(p, [0, 1], [110, 0]);
            const op = interpolate(frame, [T.LIP_INI[i], T.LIP_INI[i] + 6], [0, 1], CL);
            return <Camada key={nome} nome={nome} opacity={op} transform={`translate(0 ${dy})`} />;
          })}
          {PETALAS.map((pt, i) => {
            const s = mola(T.PETALAS_INI[i], { damping: 9, mass: 0.6 });
            return s > 0.005 ? <Camada key={pt.nome} nome={pt.nome} transform={escalaEm(pt.ponta[0], pt.ponta[1], s)} /> : null;
          })}
          {ponto > 0.005 && <Camada nome="ponto" transform={escalaEm(291, 451, ponto)} />}
          {slg > 0 && <Camada nome="slogan" mask={slg < 1 ? "url(#mask-slogan)" : undefined} />}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
