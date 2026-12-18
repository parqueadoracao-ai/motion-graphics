// Linha do tempo da vinheta AL Notícias 3D (30 fps). Tudo em frames.
export const FPS = 30;
export const N_CLONES = 26;
// início de cada cena
export const CENA = {
  onda: 0, // 1 · leque/onda de placas (ref. 1 e 2)
  espiral: 75, // 2 · espiral girando (ref. 3 e 4)
  tunel: 150, // 3 · voo rasante entre placas gigantes (ref. 5)
  formacao: 215, // 4 · as placas se alinham e viram o AL
} as const;
export const TRANSICAO = 16; // frames de mistura entre uma cena e a próxima
export const AL_SOLIDO = 262; // as placas somem dentro do AL sólido
// a câmera fica em planos médios/fechados até aqui; só então recua e revela a assinatura inteira
export const REVELA = 254;
export const REVELA_FIM = 290; // câmera parada no enquadramento final
export const NOTICIAS = 280; // entra o NOTÍCIAS
export const DURACAO = 330;
