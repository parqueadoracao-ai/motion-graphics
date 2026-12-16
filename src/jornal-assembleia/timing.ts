// Linha do tempo da vinheta Jornal da Assembleia (frames, 30 fps).
// Os cortes caem nos impactos da trilha original (0,5 s · 2,9 s · 5,3 s · 7,7 s · 10,2 s).
export const FPS = 30;
export const DURACAO = 444; // 14,8 s = duração da trilha

export const HIT = [15, 88, 160, 231, 305] as const;

// cada cena fica por baixo da seguinte durante a transição
export const SOBREPOE = 16;

// cena D: a foto se fecha no triângulo da logo
export const MORPH_INICIO = 250;
export const MORPH_FIM = 299;

// cartela final
export const LOGO_ENTRA = 293;
export const DIVISOR = 310;
export const TITULO = 314;
export const TITULO_L2 = 324;
export const ASSINATURA = 340;
export const BRILHO = 352;
export const PASSO_LETRA = 2;

// palavra-chave de cada cena (entra alguns frames após o corte)
export const PALAVRA_ATRASO = 10;

// geometria da logo na cartela final (px)
export const LOGO = { x: 350, y: 372, w: 384, h: 331 } as const;
