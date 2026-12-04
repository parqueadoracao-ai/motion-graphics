# Vetor — imagem para SVG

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

## Como funciona

1. A imagem é redimensionada para a resolução de trabalho (imagens pequenas são ampliadas até 8×, o que dá bordas mais lisas).
2. As cores são detectadas só nos pixels "chapados": os pixels de serrilhado (no meio do caminho entre duas cores) ficam
   de fora. No modo automático, roda k-means com 16 grupos e junta os parecidos (ΔE < 18).
3. Cada pixel vai para a cor mais próxima (espaço Lab). A cor que domina a borda da imagem é o fundo.
4. Para cada cor: máscara → (modo empilhado) a máscara avança 1 px por baixo das cores de cima, para não sobrar fresta →
   leve desfoque e corte (tira o degrau de pixel) → Potrace → curvas convertidas para coordenadas absolutas no tamanho original.

Camadas: da maior área (embaixo) para a menor (em cima). "Recortadas" deixa cada cor só na sua área (bom para recorte/plotter).

## Desenvolvimento

Edite `app.html`, suba a versão em `VERSAO`, registre em `HISTORICO.md` e rode `npm run build:vetor`.
O build embute o Potrace (`esm-potrace-wasm`, GPL-2.0, WebAssembly) no HTML e gera `vetor-vX.Y.Z.html` e `artefato.html`.
