import { Composition } from "remotion";
import { CartelaTeste } from "./CartelaTeste";
import { ClipLogo } from "./clip-logo/ClipLogo";
import * as CLIP from "./clip-logo/timing";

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
  </>
);
