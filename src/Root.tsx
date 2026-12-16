import { Composition } from "remotion";
import { CartelaTeste } from "./CartelaTeste";
import { ClipLogo } from "./clip-logo/ClipLogo";
import * as CLIP from "./clip-logo/timing";
import { ClipTech } from "./clip-tech/ClipTech";
import * as TECH from "./clip-tech/timing";

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="CartelaTeste"
    component={CartelaTeste}
    durationInFrames={300}
    fps={30}
    width={1920}
    height={1080}
  />
  <Composition
    id="ClipLogo"
    component={ClipLogo}
    durationInFrames={CLIP.DURACAO}
    fps={30}
    width={CLIP.LARGURA}
    height={CLIP.ALTURA}
  />
  <Composition
    id="ClipTech"
    component={ClipTech}
    durationInFrames={TECH.DURACAO}
    fps={30}
    width={TECH.LARGURA}
    height={TECH.ALTURA}
    defaultProps={{ largura: TECH.LARGURA, altura: TECH.ALTURA, escala: TECH.ESCALA, fundo: "clip-tech/fundo.png" }}
  />
  <Composition
    id="ClipTechFaixa"
    component={ClipTech}
    durationInFrames={TECH.DURACAO}
    fps={30}
    width={TECH.FAIXA.largura}
    height={TECH.FAIXA.altura}
    defaultProps={{ ...TECH.FAIXA, fundo: "clip-tech/fundo-640x256.png" }}
  />
  </>
);
