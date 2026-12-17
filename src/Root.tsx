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
    {/* Jornal da Assembleia: uma composição por edição (paletas em jornal-assembleia/paletas.ts) */}
    <Composition
      id="JornalAssembleia13h30"
      component={JornalAssembleia}
      defaultProps={{ edicao: "13h30" as const }}
      durationInFrames={DURACAO}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Composition
      id="JornalAssembleia19h"
      component={JornalAssembleia}
      defaultProps={{ edicao: "19h" as const }}
      durationInFrames={DURACAO}
      fps={FPS}
      width={1920}
      height={1080}
    />
  </>
);
