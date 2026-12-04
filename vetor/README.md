# Vetor — imagem para SVG + editor vetorial

App de um arquivo só (`vetor-vX.Y.Z.html`) que transforma um logo ou desenho (PNG, JPG, WebP) em vetor
e exporta um `.svg` que o Affinity abre direto. Funciona offline no Chrome/Edge (duplo clique no arquivo).
Também publicado como artefato do Claude (ver `CLAUDE.md`).

## Como usar

1. Abra a imagem (botão, arrastar e soltar, ou Ctrl+V).
2. Escolha o tipo: **Logo** (poucas cores), **Desenho em traço** (tinta + fundo) ou **Formas** (cantos vivos).
3. Confira as cores detectadas. A cor marcada como **fundo** fica de fora (vira transparente); marque-a para exportar.
   Clique no quadradinho de cor para trocar a cor final.
4. Ajuste **Suavidade**, **Simplificar** e **Remover sujeirinhas**, olhando a prévia (arraste a barra azul para comparar;
   roda do mouse dá zoom; **Contornos** mostra o traçado por cima do original).
5. **Exportar SVG**. No Affinity: Arquivo › Abrir. Cada cor vem num grupo/camada `Cor-N-RRGGBB`.

## Editor (aba Editor)

Editor vetorial no estilo do Affinity, com prancheta, camadas e desfazer (Ctrl+Z / Ctrl+Shift+Z).

| Ferramenta | Tecla | O que faz |
|---|---|---|
| Mover | V | seleciona, move (Alt duplica), redimensiona (Shift: proporção; Alt: pelo centro), gira (Shift: 15°) |
| Nós | A | arrasta nós e alças, entorta a curva, duplo clique adiciona nó / alterna canto e curva |
| Caneta | P | clique = canto, arrastar = curva, clique no 1º nó fecha; Enter/Esc termina |
| Lápis | N | à mão livre, suavizado ao soltar |
| Pincel | B | 9 pincéis artísticos (redondo, caneta técnica, nanquim, caligrafia, marcador, pincel seco, giz/carvão, aquarela, spray); saem como formas preenchidas |
| Formas | M | retângulo, elipse, triângulo, losango, trapézio, polígono, estrela, rosca, pizza, seta, coração, gota, balão, engrenagem, lua, nuvem, linha; parâmetros editáveis no painel Forma |
| Texto | T | texto com fonte, tamanho, peso, alinhamento e entrelinha |
| Borracha | E | apaga área (corta formas e divide linhas) ou o objeto inteiro |
| Faca | Y | corta formas em partes |
| Recortar | C | define a prancheta, ajusta à arte ou corta o que está fora |
| Conta-gotas | I | copia as cores de um objeto |
| Zoom / Mão | Z / H | também: Ctrl+roda, Espaço+arrastar, Ctrl+0 ajustar, Ctrl+1 100% |

Painéis: cor e contorno (espessura, opacidade, pontas, tracejado, amostras), transformar (X, Y, L, A, giro),
forma, organizar (frente/trás, agrupar, espelhar, máscara de recorte, duplicar, alinhar, distribuir, unir,
subtrair, interseção, excluir, dividir) e camadas (mostrar, travar, renomear, reordenar, duplicar).

**Arquivo:** Salvar / Salvar como / Abrir usam SVG. O arquivo salvo abre no Affinity (uma camada por grupo,
com o nome em `serif:id`) e guarda dentro dele (`<metadata id="vetor-doc">`) o documento completo, para reabrir
no Vetor com tudo editável. No Chrome/Edge com o HTML aberto direto, Salvar grava no mesmo arquivo; dentro do
artefato, cada Salvar baixa o arquivo. "Exportar SVG" sai sem os dados de edição; "Exportar PNG" sai em alta.
"Editar no editor ›" (aba Vetorizar) leva o vetor para o editor, com a imagem original numa camada oculta de referência.
O desenho fica salvo no navegador (recuperado ao reabrir).

## Como funciona

1. A imagem é redimensionada para a resolução de trabalho (imagens pequenas são ampliadas até 8×, o que dá bordas mais lisas).
2. As cores são detectadas só nos pixels "chapados": os pixels de serrilhado (no meio do caminho entre duas cores) ficam
   de fora. No modo automático, roda k-means com 16 grupos e junta os parecidos (ΔE < 18).
3. Cada pixel vai para a cor mais próxima (espaço Lab). A cor que domina a borda da imagem é o fundo.
4. Para cada cor: máscara → (modo empilhado) a máscara avança 1 px por baixo das cores de cima, para não sobrar fresta →
   leve desfoque e corte (tira o degrau de pixel) → Potrace → curvas convertidas para coordenadas absolutas no tamanho original.

Camadas: da maior área (embaixo) para a menor (em cima). "Recortadas" deixa cada cor só na sua área (bom para recorte/plotter).

## Desenvolvimento

Edite `app.html` (vetorização) e `editor.html`/`editor.css`/`editor.js` (editor), suba a versão em `VERSAO`, registre em `HISTORICO.md` e rode `npm run build:vetor`.
O build embute o Potrace (`esm-potrace-wasm`, GPL-2.0, WebAssembly) e o Paper.js 0.12.18 (MIT) no HTML e gera `vetor-vX.Y.Z.html` e `artefato.html`.
