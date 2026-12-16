# CLAUDE.md

Repositório de motion graphics feito com [Remotion](https://www.remotion.dev/) (React → vídeo).
O usuário fala português: responda sempre em português do Brasil.

## Stack

- Remotion 4.0.547, React 19, TypeScript (versões fixas no `package.json`; não use `^`).
- Entrada: `src/index.ts` → `src/Root.tsx` (registra todas as composições).
- Áudio em `public/`, carregado com `staticFile()` e `<Html5Audio>`.

## Estrutura

```
src/
  Root.tsx           # registra cada <Composition>
  CartelaTeste.tsx   # 1º projeto (cartela de teste), com Title/Icons/BarChart/timing na raiz de src/
  Whoosh.tsx         # componente de som reutilizável: <Whoosh at={frame} />
  clip-logo/         # vinheta do logo Clip Produções (3:2, 1920×1280, 7 s) → npm run render:clip-logo
                     # marca (C, bolinha, pétalas) = SVG do cliente (public/clip-logo/marca.svg → marca.ts, sem
                     # alterar); "lip", cápsula e slogan = camadas da imagem original (scripts/clip-logo-camadas.py).
                     # Não redesenhe nada: o cliente rejeitou o vetor feito por nós.
  clip-tech/         # vinheta Clip "tecnológica" (3:2, 8 s, SEM áudio) com o SVG completo do cliente
                     # (public/clip-tech/logo.svg → logo.ts via scripts/clip-tech-logo.py) → npm run render:clip-tech
                     # outros formatos: ClipTechFaixa 640×256, ClipTechQuadrado 512×512, ClipTech768 768×512,
                     # ClipTechQuadradoEscuro / ClipTechFaixaEscuro / ClipTech768Escuro (arquivos "..._fundo azul.mp4") em azul-escuro (logo sobre painel claro, APROVADO pelo cliente: o preto e o
                     # azul-marinho do logo sumiriam no fundo; linhas técnicas em ciano)
                     # (render:clip-tech-faixa / -512 / -768; tamanhos em clip-tech/timing.ts)
                     # QUALIDADE MÁXIMA (pedido do cliente: sem borrão e sem serrilhado): npm run render:clip-tech-max
                     # → quadros em 4x + redução por média (area), MP4 CRF 8 e MOV ProRes 4444 dos três formatos em fundo azul
public/whoosh.wav    # gerado por scripts/make-whoosh.py (sintetizado, sem samples de terceiros)
```

**Projetos novos:** crie uma pasta `src/<nome-do-projeto>/` com o componente principal e um
`timing.ts` próprio, e registre a composição em `src/Root.tsx`. Reaproveite `src/Whoosh.tsx`.
Adicione um script `render:<nome>` no `package.json` gerando `out/<nome>.mp4`.

### Tempo RN — Previsão do Tempo RN (app HTML, não Remotion)

`previsao-rn/` é um editor em HTML que gera o MP4 no navegador (WebCodecs + mp4-muxer).
Edite `previsao-rn/app.html` e rode `npm run build:previsao-rn` para gerar `previsao-rn/previsao-rn-vX.Y.Z.html`
(arquivo único entregue ao usuário, versionado). Detalhes em `previsao-rn/README.md`.
**Versão:** toda alteração entregue sobe o número em `previsao-rn/VERSAO` (correção/ajuste → 1.0.1,
recurso novo → 1.1.0, mudança grande → 2.0.0) e ganha uma entrada em `previsao-rn/HISTORICO.md`.
O nome do arquivo e o cabeçalho do app mostram a versão; diga a versão ao enviar o arquivo.
**Variantes para escolha:** `previsao-rn/variantes.json` (ex.: `{"B": {"icones": "traco"}}`) faz o build gerar
também `previsao-rn-vX.Y.ZB.html`. Quando o cliente escolher, a opção vira a versão oficial seguinte e a entrada
sai do `variantes.json`. Estilos de ícone disponíveis: `chapado` (padrão) e `traco`.
**Artefato:** uma variante com `"artefato": true` gera `previsao-rn/artefato.html`, publicado em
https://claude.ai/artifact/2PRaowBj4TapFWz8DjF44W (capabilities `downloads` e `desktop`). Para atualizar,
publique o mesmo arquivo nessa URL. Dentro do artefato o `fetch` para outros sites é bloqueado: a busca de
previsão só funciona no app instalado (via `curl`, com "acesso total") ou no HTML aberto direto no Chrome.

**REGRA DO USUÁRIO — toda mudança no Tempo RN é publicada em todos os lugares, sem precisar pedir:**
1. Edite `app.html` (fonte única), suba `VERSAO` e registre em `HISTORICO.md`.
2. `npm run build:previsao-rn` e confira (quadros renderizados; exportação quando mexer em vídeo).
3. Republique `previsao-rn/artefato.html` **na mesma URL** do artefato acima (o app instalado pelo
   Claude desktop recebe a versão nova sozinho). Se a versão oficial mudar, a entrada com `"artefato": true`
   em `variantes.json` passa a ser a versão em uso.
4. Commit e push no branch da sessão (GitHub).
5. Envie o HTML ao usuário e diga a versão e o que mudou.
6. O usuário autorizou fazer tudo sozinho: abra o pull request do branch da sessão para `main` e faça o
   merge, para que as próximas conversas já partam da versão atual.
Versão em uso: 1.6.0 — tema Atlântico, fonte Inter, ícones "traço fino" (em `variantes.json`, entrada `""`). A fonte Sora fica reservada para o segundo projeto/tema.

### Vetor — imagem para SVG (app HTML, não Remotion)

`vetor/` é um app em HTML com duas abas: vetoriza logos e desenhos no navegador (Potrace em WebAssembly, SVG com
um grupo por cor) e um editor vetorial no estilo do Affinity (Paper.js: caneta, nós, formas, pincéis, texto, borracha,
faca, camadas, Salvar/Abrir em SVG). Fontes: `vetor/app.html` (vetorização) e `vetor/editor.html|css|js` (editor).
Rode `npm run build:vetor` para gerar
`vetor/vetor-vX.Y.Z.html` e `vetor/artefato.html`. Mesma regra de versão do Tempo RN (`vetor/VERSAO` + `vetor/HISTORICO.md`).
Detalhes em `vetor/README.md`. **Artefato:** https://claude.ai/artifact/8VKDthwXWm835Pqeqe5kW4 (capability `downloads`);
para atualizar, publique `vetor/artefato.html` nessa mesma URL.

## Padrões

- **Formato:** 1920×1080, 30 fps, H.264 + AAC, salvo em `out/` (pasta ignorada pelo Git).
- **Tempos:** tudo em frames, centralizado no `timing.ts` do projeto; nada de números mágicos espalhados.
- **Animação:** use `spring()` e `interpolate()` com `extrapolateLeft/Right: "clamp"`; nunca CSS
  transitions nem `setTimeout` (o Remotion renderiza frame a frame).
- **Som:** um whoosh por entrada de elemento. O pico do whoosh fica uns 7 frames após o início,
  então o componente já antecipa 5 frames (`WHOOSH_LEAD`).
- **Visual padrão:** fundo escuro em gradiente radial (`#1E2A44` → `#0B0F17`), texto `#F5F7FA`,
  texto secundário `#AEB8C8`, acentos `#4F8CFF`, `#2FD3A5`, `#FFC24B`, `#FF5C7A`; fonte sans
  bold (Inter/Helvetica/Arial). Ícones em SVG inline feitos à mão.
- Não recrie marcas, personagens ou vinhetas existentes; use apenas assets originais ou do usuário.

## Comandos

```bash
npm install
npx tsc                 # checagem de tipos, rode antes de renderizar
npm run dev             # Remotion Studio
npm run sfx             # regenera public/whoosh.wav
```

Render **neste ambiente de nuvem** (usa o Chrome já instalado em vez de baixar outro):

```bash
npx remotion render <IdDaComposicao> out/<nome>.mp4 --browser-executable=/opt/pw-browsers/chromium_headless_shell
```

## Fluxo de entrega

1. `npx tsc` sem erros.
2. Renderize o MP4.
3. Confira: `ffprobe` (duração, 1920×1080, faixa de áudio), alguns frames extraídos com `ffmpeg`
   e `silencedetect` para confirmar que os sons caem nos tempos certos.
4. Envie o MP4 ao usuário (SendUserFile) e resuma a linha do tempo.
5. Faça commit e push no branch da sessão. O MP4 não vai para o Git.
