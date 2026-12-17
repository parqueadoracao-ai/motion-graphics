// Paletas das duas edições do Jornal da Assembleia.
// 1ª edição (13h30): azul-céu de começo de tarde, destaque dourado.
// 2ª edição (19h): noite azul-índigo puxando para o violeta da logo, destaque lilás.
// Fundos e clarões gerados por scripts/jornal-assembleia-assets.py (sem faixas).
export type Edicao = "13h30" | "19h";

export type Paleta = {
  id: Edicao; // sufixo das imagens da edição (grad-cor-<id>.png, grad-escuro-<id>.png)
  fundo: string; // imagem de fundo da edição
  clarao: string; // clarão branco atrás da logo (RGBA)
  base: string; // cor sólida por trás do fundo
  acento: string; // selo "DA", traço vertical, tracinhos sob as palavras
  textoAcento: string; // cor do "DA" dentro do selo
  brilhoAcento: string; // brilho do traço vertical
  linhas: string; // ondas e anéis
  tintFoto: string; // tom aplicado às fotos (mix-blend: color)
  tintOp: number;
  sombraFoto: string; // tom multiplicado nas fotos
  sombraOp: number;
  filtroFoto: string;
  raio: string; // cor do raio de luz
  flash: string; // clarão do impacto final
  contorno: string; // linhas que desenham a logo no morph
  contornoBrilho: string;
  luz1: string; // linhas de luz que se cruzam: cor de destaque
  luz2: string; // linhas de luz: azul/lilás
};

export const PALETAS: Record<Edicao, Paleta> = {
  "13h30": {
    id: "13h30",
    fundo: "fundo-13h30.png",
    clarao: "clarao-13h30.png",
    base: "#1F6CC8",
    acento: "#FFC24B",
    textoAcento: "#0A2F6B",
    brilhoAcento: "rgba(255,194,75,0.6)",
    linhas: "#BFE0FF",
    tintFoto: "#1E78FF",
    tintOp: 0.2,
    sombraFoto: "#0A2A63",
    sombraOp: 0.08,
    filtroFoto: "saturate(0.85) contrast(1.06) brightness(1.04)",
    raio: "150,200,255",
    flash: "#E6F2FF",
    contorno: "#FFC24B",
    contornoBrilho: "rgba(255,194,75,0.55)",
    luz1: "#FFC24B",
    luz2: "#5FB0FF",
  },
  "19h": {
    id: "19h",
    fundo: "fundo-19h.png",
    clarao: "clarao-19h.png",
    base: "#1D1F63",
    acento: "#8C6BFF",
    textoAcento: "#FFFFFF",
    brilhoAcento: "rgba(140,107,255,0.7)",
    linhas: "#A9B4FF",
    tintFoto: "#4B3BD0",
    tintOp: 0.3,
    sombraFoto: "#120F40",
    sombraOp: 0.2,
    filtroFoto: "saturate(0.72) contrast(1.08) brightness(0.97)",
    raio: "160,150,255",
    flash: "#E4E2FF",
    contorno: "#B9A6FF",
    contornoBrilho: "rgba(140,107,255,0.7)",
    luz1: "#B9A6FF",
    luz2: "#6C84FF",
  },
};
