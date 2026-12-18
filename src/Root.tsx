import { Composition } from "remotion";
import { CartelaTeste } from "./CartelaTeste";
import { AlNoticias3D } from "./al-noticias/AlNoticias3D";
import { DURACAO as DUR_AL } from "./al-noticias/timing";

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
    id="AlNoticias3D"
    component={AlNoticias3D}
    durationInFrames={DUR_AL}
    fps={30}
    width={1920}
    height={1080}
  />
  </>
);
