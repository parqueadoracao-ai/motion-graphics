// Linha do tempo da vinheta Jornal da Assembleia (frames, 30 fps).
// Os cortes caem nos impactos da trilha original (0,5 s · 2,9 s · 5,3 s · 7,7 s · 10,2 s).
export const FPS = 30;
export const DURACAO = 444; // 14,8 s = duração da trilha

export const HIT = [15, 88, 160, 231, 305] as const;
export const PICO = HIT[4]; // pico final da trilha: o nome termina de se formar aqui

// cada cena fica por baixo da seguinte durante a transição
export const SOBREPOE = 16;

// cena D: a foto se fecha no triângulo da logo
export const MORPH_INICIO = 250;
export const MORPH_FIM = 296;

// cartela final
export const LOGO_ENTRA = 290; // a logo real substitui o triângulo de foto
export const NOME_INICIO = 279; // as letras começam a convergir e pousam no PICO
export const PASSO_LETRA = 1.2;
export const DIVISOR = PICO - 4;
export const ARCOS_INICIO = PICO - 2;
export const BRILHO = PICO + 30; // brilho que atravessa o nome

// palavra-chave de cada cena (entra alguns frames após o corte)
export const PALAVRA_ATRASO = 10;

// geometria da cartela final (px), igual ao protótipo aprovado
export const LOGO = { x: 348, y: 355, w: 336, h: 289 } as const;
export const ANEIS = { cx: 516, cy: 540 } as const; // centro dos círculos e do clarão
export const ARCOS = { cx: 1700, cy: 1150, r0: 300, passo: 76, n: 9 } as const;
export const TRACO = { x: 822, y: 375, h: 330 } as const;
export const NOME = { x: 866, y: 388 } as const;

// o tracinho menor sob as palavras pisca como cursor: aceso/apagado a cada CURSOR quadros
export const CURSOR = 12;

// contorno neon da logo: desenha de 0 a 100% durante o morph, fica sobre a logo e some em fade
export const CONTORNO_INICIO = MORPH_INICIO + 4;
export const CONTORNO_FADE = PICO + 4;
export const CONTORNO_FIM = PICO + 28;
