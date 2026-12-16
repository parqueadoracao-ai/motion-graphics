// Linha do tempo da vinheta Clip Produções (frames, 30 fps, 3:2)
// A animação usa SOMENTE a imagem original do logo, separada em camadas por scripts/clip-logo-camadas.py.
export const LARGURA = 1920;
export const ALTURA = 1280;
export const DURACAO = 210; // 7 s

// Imagem original (1238×922) ampliada para 1280 de altura e centralizada (ver clip-logo-camadas.py)
export const ESCALA_IMG = 1280 / 922;
export const DESLOC_X = 100;

// A marca do SVG do cliente ocupa o lugar da marca da imagem original (x 141–424, y 318–595 na imagem)
export const MARCA_IMG = { x0: 141, y0: 318, y1: 595 };

export const PONTO = 8; // bolinha azul surge no centro do C
export const C_INI = 14; // o C se revela girando a partir do topo
export const C_DUR = 26;
export const PETALAS_INI = [34, 41, 48]; // vermelha, verde, azul brotam da ponta
export const LIP_INI = [58, 64, 70]; // l, i, p sobem
export const CAPSULA = 84; // cápsula PRODUÇÕES se abre da esquerda para a direita
export const CAPSULA_DUR = 20;
export const SLOGAN_INI = 106; // TECNOLOGIA EM VÍDEO se revela da esquerda para a direita
export const SLOGAN_DUR = 24;
export const ZOOM_FIM = 165; // aproximação lenta termina aqui, no enquadramento exato da imagem
