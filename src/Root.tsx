import { Composition } from "remotion";
import { CartelaTeste } from "./CartelaTeste";
import { JornalAssembleia } from "./jornal-assembleia/JornalAssembleia";
import { DURACAO, FPS } from "./jornal-assembleia/timing";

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
      id="JornalAssembleia"
      component={JornalAssembleia}
      durationInFrames={DURACAO}
      fps={FPS}
      width={1920}
      height={1080}
    />
  </>
);
