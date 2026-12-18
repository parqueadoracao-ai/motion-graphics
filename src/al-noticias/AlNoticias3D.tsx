import "@fontsource/inter/800.css";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { AbsoluteFill, Img, interpolate, Easing, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Whoosh } from "../Whoosh";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PECAS, LARGURA_AL } from "./forma";
import { CENA, TRANSICAO, N_CLONES, AL_SOLIDO, NOTICIAS } from "./timing";

// Paleta nova (referências): azul royal com vidro fosco claro
// fundo: 4 tons bem próximos (#2D66F6, #2A5FEF, #2659E6, #2252DC) em public/al-noticias/fundo.png
export const COR = {
  fundoClaro: "#EAF2FF",
  fundoMedio: "#8FB2FF",
  fundoForte: "#1F55F0",
  fundoProfundo: "#0A2DB0",
  vidro: "#8DB6FF",
  vidroClaro: "#BFD6FF",
  luzAzul: "#1F86FF",
} as const;

// quanto a câmera final mira abaixo do AL, para o conjunto AL + NOTÍCIAS ficar centrado
const AJUSTE_Y = 0.3;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const suave = Easing.bezier(0.65, 0, 0.35, 1);

// ---------- geometria do AL ----------
function formas(): THREE.Shape[] {
  return PECAS.map((p) => {
    const s = new THREE.Shape(p.ext.map(([x, y]) => new THREE.Vector2(x, y)));
    s.holes = p.furos.map((f) => new THREE.Path(f.map(([x, y]) => new THREE.Vector2(x, y))));
    return s;
  });
}

function geometriaAL(profundidade: number, chanfro: number) {
  const g = new THREE.ExtrudeGeometry(formas(), {
    depth: profundidade,
    bevelEnabled: chanfro > 0,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelSegments: 4,
    curveSegments: 1,
  });
  g.translate(0, 0, -profundidade / 2);
  g.computeVertexNormals();
  return g;
}

// ---------- disposição dos clones em cada cena ----------
type Pose = { p: [number, number, number]; r: [number, number, number]; s: number };

function poseOnda(u: number, t: number): Pose {
  // leque que ondula, como placas de vidro girando em torno de um eixo (ref. 1/2)
  const a = -1.25 + 2.5 * u;
  return {
    p: [(u - 0.5) * 5.2, Math.sin(u * Math.PI + t * 0.9) * 0.9 - 0.2, -Math.cos(u * Math.PI) * 1.2 - 1],
    r: [0.35 * Math.sin(u * Math.PI * 2 + t), a + 0.25 * Math.sin(t * 0.7), 0.5 * Math.sin(u * Math.PI)],
    s: 0.85,
  };
}

function poseEspiral(u: number, t: number): Pose {
  // hélice girando (ref. 3/4)
  const ang = u * Math.PI * 2.3 + t * 0.55;
  const r = 2.6 - u * 0.6;
  return {
    p: [Math.cos(ang) * r, (u - 0.5) * 2.2, Math.sin(ang) * r - 1.2],
    r: [0, -ang, 0.12],
    s: 0.55,
  };
}

function poseTunel(u: number, t: number): Pose {
  // placas gigantes em sequência; a câmera voa rente às bordas (ref. 5)
  return {
    p: [0.2, -0.9, -u * 9 + (t - 5) * 1.6],
    r: [0, 0.85 + 0.12 * Math.sin(u * 3 + t * 0.4), u * 0.7 + t * 0.08],
    s: 2.6,
  };
}

function poseFormacao(u: number, p: number): Pose {
  // as placas vêm abertas em leque e se fecham sobre o AL (p: 0 → 1)
  const e = 1 - p;
  return {
    p: [0, 0.35, (u - 0.5) * 3.2 * e],
    r: [(u - 0.5) * 1.1 * e, (u - 0.5) * 2.4 * e, (u - 0.5) * 0.5 * e],
    s: 1,
  };
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
function mistura(a: Pose, b: Pose, k: number): Pose {
  return {
    p: [lerp(a.p[0], b.p[0], k), lerp(a.p[1], b.p[1], k), lerp(a.p[2], b.p[2], k)],
    r: [lerp(a.r[0], b.r[0], k), lerp(a.r[1], b.r[1], k), lerp(a.r[2], b.r[2], k)],
    s: lerp(a.s, b.s, k),
  };
}

function poseNoQuadro(u: number, f: number): Pose {
  const t = f / 30;
  const pf = interpolate(f, [CENA.formacao, AL_SOLIDO], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const cenas = [poseOnda(u, t), poseEspiral(u, t), poseTunel(u, t), poseFormacao(u, pf)];
  const inicios = [CENA.onda, CENA.espiral, CENA.tunel, CENA.formacao];
  let pose = cenas[0];
  for (let i = 1; i < 4; i++) {
    const k = interpolate(f, [inicios[i] - TRANSICAO / 2, inicios[i] + TRANSICAO / 2], [0, 1], {
      ...clamp,
      easing: suave,
    });
    pose = mistura(pose, cenas[i], k);
  }
  return pose;
}

// câmera de cada cena
function camera(f: number) {
  const pos = [
    [0.5, 1.4, 8.5],
    [-1.5, 2.2, 7.5],
    [3.4, 0.7, 2.6],
    [0, 0.35 - AJUSTE_Y, 7.2],
  ];
  const alvo = [
    [0, -0.2, -1],
    [0, 0, -1.2],
    [0, -0.6, -4],
    [0, 0.35 - AJUSTE_Y, 0],
  ];
  const inicios = [CENA.onda, CENA.espiral, CENA.tunel, CENA.formacao];
  let p = pos[0];
  let a = alvo[0];
  for (let i = 1; i < 4; i++) {
    const k = interpolate(f, [inicios[i] - TRANSICAO / 2, inicios[i] + TRANSICAO / 2], [0, 1], {
      ...clamp,
      easing: suave,
    });
    p = p.map((v, j) => lerp(v, pos[i][j], k));
    a = a.map((v, j) => lerp(v, alvo[i][j], k));
  }
  // leve deriva contínua (câmera "viva")
  const final = interpolate(f, [CENA.formacao, AL_SOLIDO], [1, 0], clamp);
  const d = Math.sin(f / 40) * 0.15 * final;
  return { p: [p[0] + d, p[1], p[2]] as const, a: a as unknown as [number, number, number] };
}

const Ambiente: React.FC = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => env.dispose();
  }, [gl, scene]);
  return null;
};

const Camera: React.FC<{ f: number }> = ({ f }) => {
  const { camera: cam } = useThree();
  const c = camera(f);
  cam.position.set(c.p[0], c.p[1], c.p[2]);
  cam.lookAt(c.a[0], c.a[1], c.a[2]);
  return null;
};

const Cena3D: React.FC = () => {
  const f = useCurrentFrame();
  const placa = useMemo(() => geometriaAL(0.035, 0.014), []);
  const solido = useMemo(() => geometriaAL(0.2, 0.022), []);
  const vidro = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: COR.vidro,
        dithering: true,
        metalness: 0,
        roughness: 0.22,
        // transparência por opacidade (render leve); reflexo discreto vem do ambiente + verniz
        transmission: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        envMapIntensity: 0.9,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        emissive: "#1D4FD8",
        emissiveIntensity: 0.08,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const metal = useMemo(
    () => new THREE.MeshPhysicalMaterial({
        color: "#E9EEF6",
        dithering: true,
        metalness: 0.9,
        roughness: 0.18,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.3,
      }),
    [],
  );
  const somePlacas = interpolate(f, [AL_SOLIDO - 6, AL_SOLIDO + 8], [1, 0], clamp);
  const surgeSolido = interpolate(f, [AL_SOLIDO - 8, AL_SOLIDO + 6], [0, 1], clamp);
  vidro.opacity = 0.7 * somePlacas;
  metal.transparent = surgeSolido < 1;
  metal.opacity = surgeSolido;
  // luz azul lateral que "varre" o AL na chegada
  const varre = interpolate(f, [AL_SOLIDO, AL_SOLIDO + 40], [3.5, 1.2], { ...clamp, easing: Easing.out(Easing.cubic) });

  return (
    <>
      <Ambiente />
      <Camera f={f} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[0, 2, 8]} intensity={2.2} color="#ffffff" />
      <pointLight position={[varre + 2, 0.6, 1.6]} intensity={18} distance={9} color={COR.luzAzul} />
      {/* spot azul lateral: foco forte no fillet, caindo nas pontas */}
      <spotLight
        position={[varre + 2.2, 0.9, 1.2]}
        angle={0.35}
        penumbra={0.9}
        intensity={420}
        distance={10}
        color={COR.luzAzul}
      />
      {/* luz de recorte branca, por trás, para acender as bordas */}
      <directionalLight position={[-3, 4, -5]} intensity={2.5} color="#ffffff" />
      <pointLight position={[-4, 3, 2]} intensity={10} distance={12} color="#ffffff" />
      {somePlacas > 0 &&
        Array.from({ length: N_CLONES }, (_, i) => {
          const u = i / (N_CLONES - 1);
          const ps = poseNoQuadro(u, f);
          return (
            <mesh key={i} geometry={placa} material={vidro} position={ps.p} rotation={ps.r} scale={ps.s} />
          );
        })}
      {surgeSolido > 0 && (
        <>
          <mesh geometry={solido} material={metal} position={[0, 0.35, 0]} />
          {/* transparência: ecos de vidro das placas que formaram o AL */}
          {[1, 2, 3].map((k) => (
            <mesh
              key={k}
              geometry={placa}
              position={[0.05 * k, 0.35 + 0.02 * k, -0.22 * k]}
              scale={1 + 0.015 * k}
            >
              <meshPhysicalMaterial
                color={COR.vidroClaro}
                roughness={0.2}
                depthWrite={false}
                transparent
                opacity={surgeSolido * (0.45 - 0.12 * k)}
                envMapIntensity={1.4}
              />
            </mesh>
          ))}
        </>
      )}
    </>
  );
};

// pontinhos pequenos e discretos, derivando devagar
const Pontinhos: React.FC<{ f: number }> = ({ f }) => {
  const pts = useMemo(() => {
    let x = 12345;
    const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: 170 }, () => ({ x: rnd() * 1920, y: rnd() * 1080, r: 0.8 + rnd() * 1.4, o: 0.1 + rnd() * 0.25, v: 0.2 + rnd() * 0.5 }));
  }, []);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute" }}>
      {pts.map((p, i) => (
        <circle key={i} cx={(p.x + f * p.v) % 1920} cy={p.y - f * p.v * 0.3} r={p.r} fill="#DDE8FF" opacity={p.o} />
      ))}
    </svg>
  );
};

// flare discreto: brilho suave + traço anamórfico fino, deslizando
const Flare: React.FC<{ f: number }> = ({ f }) => {
  const x = interpolate(f, [0, 330], [1280, 1480], clamp);
  const y = 300 + Math.sin(f / 50) * 20;
  return (
    <>
      <Img src={staticFile("al-noticias/flare.png")} style={{ position: "absolute", left: x - 300, top: y - 300, width: 600, height: 600 }} />
      <div style={{ position: "absolute", left: x - 700, top: y - 1, width: 1400, height: 2,
        background: "linear-gradient(90deg, rgba(200,225,255,0), rgba(220,235,255,.45) 50%, rgba(200,225,255,0))", filter: "blur(.6px)" }} />
      <div style={{ position: "absolute", left: 3840 - x * 2 - 30 + 600, top: 1080 - y - 30, width: 60, height: 60, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(200,225,255,.12), rgba(200,225,255,0) 70%)" }} />
    </>
  );
};

export const AlNoticias3D: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  // posição/escala do NOTÍCIAS: mesma largura do AL na tela (câmera final: z = 7.2, fov 30)
  const alturaVisivel = 2 * 7.2 * Math.tan((30 / 2) * (Math.PI / 180));
  const pxPorUnidade = height / alturaVisivel;
  const larguraPx = LARGURA_AL * pxPorUnidade;
  const baseAL = height / 2 + (1 - AJUSTE_Y) * pxPorUnidade; // base do AL na tela
  const op = interpolate(f, [NOTICIAS, NOTICIAS + 14], [0, 1], clamp);
  const sobe = interpolate(f, [NOTICIAS, NOTICIAS + 18], [24, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const letras = "NOTÍCIAS".split("");
  return (
    <AbsoluteFill>
      {/* degradê de 4 azuis gerado em OKLab com dithering (scripts/degrade_sem_faixas.py), sem faixas */}
      <Img src={staticFile("al-noticias/fundo.png")} style={{ position: "absolute", width, height }} />
      {[CENA.onda + 6, CENA.espiral, CENA.tunel, CENA.formacao, AL_SOLIDO].map((t) => (
        <Whoosh key={t} at={t} />
      ))}
      <Whoosh at={NOTICIAS} volume={0.55} />
      <Pontinhos f={f} />
      <Flare f={f} />
      <ThreeCanvas width={width} height={height} camera={{ fov: 30, position: [0, 0, 8] }} gl={{ alpha: true, antialias: true }}>
        <Cena3D />
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          left: width / 2 - larguraPx / 2,
          top: baseAL + 26 + sobe,
          width: larguraPx,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "Inter",
          fontWeight: 800,
          fontSize: 0.16 * larguraPx,
          lineHeight: 1,
          color: "#F5F8FF",
          opacity: op,
          textShadow: "0 6px 18px rgba(5,20,90,.45)",
        }}
      >
        {letras.map((c, i) => (
          <span key={i}>{c}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
