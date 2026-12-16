// Vinheta Clip Produções — versão tecnológica (frames, 30 fps, 3:2, sem áudio)
export const LARGURA = 1920;
export const ALTURA = 1280;
export const DURACAO = 240; // 8 s

// Enquadramento do SVG do cliente (viewBox 1920×1080) na tela 3:2
export const LOGO_CX = 884.8; // centro da caixa do logo no SVG (x 182.7–1586.9, y 92.8–963)
export const LOGO_CY = 527.9;
export const ESCALA = 0.95;

// Versão faixa 640×256 (2,5:1): logo com ~190 px de altura
export const FAIXA = { largura: 640, altura: 256, escala: 0.215 };
// Quadrado 512×512: limitado pela largura (logo com ~410 px de largura)
export const QUADRADO = { largura: 512, altura: 512, escala: 0.29 };
// 768×512 (3:2): exatamente 40% da versão 1920×1280
// Quadrado 512×512 em fundo azul-escuro, logo sobre painel claro
export const QUADRADO_ESCURO = { largura: 512, altura: 512, escala: 0.26, escuro: true, painel: 22 };
export const FAIXA_ESCURO = { largura: 640, altura: 256, escala: 0.245, escuro: true, painel: 10 }; // logo grande: menos serrilhado
export const MEDIO_ESCURO = { largura: 768, altura: 512, escala: 0.35, escuro: true, painel: 28 };
export const MEDIO = { largura: 768, altura: 512, escala: ESCALA * 0.4 };

export const GRADE_INI = 0; // grade técnica aparece
export const VARREDURA_INI = 4; // linha de varredura atravessa a tela
export const VARREDURA_DUR = 34;
export const PAINEL_INI = 4; // tema escuro: painel claro liga como uma tela
export const HUD_INI = 8; // cantoneiras se fecham em volta do logo
export const DESENHO_DUR = 18; // contorno se desenha
export const PREENCHE_ATRASO = 12; // preenchimento começa depois do contorno
export const PREENCHE_DUR = 10;

// Início do desenho de cada forma (nomes de logo.ts)
export const INICIO: Record<string, number> = {
  C: 14,
  ponto: 30,
  verm: 44,
  verd: 50,
  azul: 56,
  l: 70,
  i: 76,
  "i-pingo": 78,
  "p-haste": 82,
  p: 84,
};
export const LETRAS_INI = 104; // PRODUÇÕES decodifica letra a letra
export const LETRAS_PASSO = 3;
export const LETRAS_DUR = 9;
export const CONFIRMA_INI = 140; // varredura final de "confirmação"
export const CONFIRMA_DUR = 28;
export const SAIDA_INI = 156; // grade e HUD somem, fica o logo limpo
export const SAIDA_DUR = 30;
export const ZOOM_FIM = 190;
