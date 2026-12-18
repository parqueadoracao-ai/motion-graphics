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
// nome: cada letra é desenhada por uma linha em LETRA_DESENHO quadros, uma após a outra (PASSO_LETRA),
// da esquerda para a direita; a última (16ª) se completa no PICO
export const LETRA_DESENHO = 13;
export const PASSO_LETRA = 1;
export const NOME_INICIO = HIT[4] - LETRA_DESENHO - 15 * PASSO_LETRA;
// cada letra desliza da direita para a esquerda até o lugar: cerca de 25% da largura do nome (~720 px)
export const NOME_DESLIZE = 180;
export const DIVISOR = PICO - 4;
export const ARCOS_INICIO = PICO - 2;

// palavra-chave de cada cena (entra alguns frames após o corte)
export const PALAVRA_ATRASO = 10;

// geometria da cartela final (px), igual ao protótipo aprovado
export const LOGO = { x: 348, y: 355, w: 336, h: 295 } as const;
// triângulo visível da logo dentro da caixa LOGO (PNG 396x348, alfa de x 1..394 e y 2..344)
export const TRI = { x: LOGO.x + (1 * LOGO.w) / 396, y: LOGO.y + (2 * LOGO.h) / 348, w: (394 * LOGO.w) / 396, h: (343 * LOGO.h) / 348 } as const;
// morph: o triângulo começa S0 vezes maior (cobrindo a tela, centro em MORPH_C0) e encolhe até a logo
export const MORPH_S0 = 16;
export const MORPH_C0 = { x: 960, y: 575 } as const;
// o triângulo de linhas fica sempre 10% maior ("acima" no eixo Z) e nunca encosta na logo
export const CONTORNO_Z = 0.1;
export const ANEIS = { cx: 516, cy: 540 } as const; // centro dos círculos e do clarão
export const ARCOS = { cx: 1700, cy: 1150, r0: 300, passo: 76, n: 9 } as const;
export const TRACO = { x: 822, y: 375, h: 330 } as const;
export const NOME = { x: 866, y: 388 } as const;

// o tracinho menor sob as palavras pisca como cursor: aceso/apagado a cada CURSOR quadros
export const CURSOR = 12;

// contorno da logo: desenha de 0 a 100% a partir de CONTORNO_DESENHO (triângulo já cabe na tela), fica sobre a logo
// e, no pico, sai crescendo e se apagando até CONTORNO_FIM
export const CONTORNO_DESENHO = MORPH_INICIO + 22;
export const CONTORNO_FIM = PICO + 40;

// mapa do RN em pontinhos na assinatura final (640x382 px), acima e à direita do nome, quase imperceptível
export const MAPA = { x: 1240, y: 14, op: 0.16 } as const;

// curvas da abertura (canto inferior direito): formam-se de baixo para cima e somem saindo por cima
export const ONDAS_ABERTURA = { forma: 44, sai: 36, fim: 84 } as const; // fecham antes da transição (HIT[1])
