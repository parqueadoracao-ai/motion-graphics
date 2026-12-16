// Marca Clip Produções (C, bolinha e pétalas) copiada SEM ALTERAÇÕES de public/clip-logo/marca.svg,
// o SVG enviado pelo cliente (viewBox 1920×1080). Medidas abaixo no sistema de coordenadas desse SVG.
export const C = {
  transform: "matrix(2.967787,0,0,2.967787,-904.302319,-1041.80383)",
  d: "M634.68,474.035C568.679,456.106 532.28,535.505 573.203,582.364C599.573,612.558 652.92,605.525 682.214,560.904L726.114,599.083C694.362,688.561 570.838,698.684 515.784,633.719C442.403,547.128 488.832,391.58 633.089,402.9L634.68,474.035Z",
};
export const PONTO = {
  transform: "matrix(2.967787,0,0,2.967787,-892.158127,-1029.659639)",
  cx: 628.873,
  cy: 525.365,
  r: 24.578,
  fill: "rgb(2,3,144)",
  centro: [974.2, 529.5] as const,
};
const GOTA =
  "M971.47,705.444C969.982,708.857 966.236,711.112 962.056,711.112C957.875,711.112 954.129,708.857 952.642,705.444C937.46,670.611 907.986,602.985 895.236,573.73C889.298,560.105 888.627,545.158 893.324,531.168C899.348,513.324 911.645,501.3 929.164,494.169C948.438,486.342 970.509,485.627 990.394,492.185C1009.59,498.514 1022.833,509.938 1029.648,527.4C1035.563,542.618 1035.217,559.161 1028.671,574.18C1015.823,603.677 986.573,670.789 971.47,705.444Z";
export const PETALAS = [
  { nome: "verm", d: GOTA, fill: "rgb(246,0,0)", transform: "matrix(1.240394,0.4055,-0.464192,1.41993,170.6905,-960.768363)", ponta: [1036.3, 431.8] },
  { nome: "verd", d: GOTA, fill: "rgb(3,255,0)", transform: "matrix(0.594742,1.161589,-1.329719,0.680826,1444.365855,-1137.624567)", ponta: [1077.8, 460.6] },
  { nome: "azul", d: GOTA, fill: "rgb(2,2,147)", transform: "matrix(-0.34006,1.259907,-1.442267,-0.389281,2422.742768,-432.885208)", ponta: [1077.3, 504.4] },
] as const;

// Caixa da marca no SVG (medida no Chrome) e centro aproximado do C
export const CAIXA = { x0: 524.4, y0: 92.8, x1: 1416.6, y1: 963 };
export const C_CENTRO = [905, 555] as const;
export const C_TOPO = [976.5, 153.9] as const; // ponta de cima do C, onde a revelação começa
