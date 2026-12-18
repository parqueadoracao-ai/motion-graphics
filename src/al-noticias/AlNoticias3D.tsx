import "@fontsource/inter/800.css";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { AbsoluteFill, Img, random, interpolate, Easing, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Whoosh } from "../Whoosh";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PECAS, LARGURA_AL } from "./forma";
import { CENA, TRANSICAO, N_CLONES, AL_SOLIDO, NOTICIAS, REVELA, REVELA_FIM } from "./timing";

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
  luzLaranja: "#FF9A3C",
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

// câmera de cada cena: sempre planos fechados, presa a UM clone e enquadrando só uma letra,
// alternando A → L → A → L. O conjunto nunca aparece inteiro; a revelação é só na assinatura (REVELA).
type V3 = [number, number, number];
const LETRA = { A: [-0.72, 0.4, 0] as V3, L: [0.72, -0.35, 0] as V3 }; // pontos no contorno (unidades da placa)
type Plano = { u: number; letra: keyof typeof LETRA; de: V3; ate: V3 }; // de/ate: posição da câmera no referencial da placa
const PLANOS: Plano[] = [
  { u: 0.96, letra: "A", de: [-0.5, 0.3, 2.1], ate: [0.45, 0.15, 1.8] }, // 1 · onda
  { u: 0.6, letra: "L", de: [0.6, -0.5, 1.5], ate: [-0.2, 0.3, 1.3] }, // 2 · espiral
  { u: 0, letra: "A", de: [1.4, 0.4, 4.6], ate: [0.5, 0.1, 3.9] }, // 3 · túnel (placas gigantes)
  { u: 0.5, letra: "L", de: [0.55, 0.25, 2.3], ate: [0.2, 0.1, 2.0] }, // 4 · formação
];
const FINAL = { p: [0, 0.35 - AJUSTE_Y, 7.2] as V3, a: [0, 0.35 - AJUSTE_Y, 0] as V3 };

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
function noMundo(ps: Pose, local: V3, escala: boolean): V3 {
  _q.setFromEuler(_e.set(ps.r[0], ps.r[1], ps.r[2]));
  const v = new THREE.Vector3(...local);
  if (escala) v.multiplyScalar(ps.s);
  v.applyQuaternion(_q);
  return [ps.p[0] + v.x, ps.p[1] + v.y, ps.p[2] + v.z];
}

function camera(f: number) {
  const inicios = [CENA.onda, CENA.espiral, CENA.tunel, CENA.formacao];
  const fins = [CENA.espiral, CENA.tunel, CENA.formacao, REVELA];
  const plano = (i: number) => {
    const { u, letra, de, ate } = PLANOS[i];
    const k = interpolate(f, [inicios[i] - TRANSICAO, fins[i] + TRANSICAO], [0, 1], { ...clamp, easing: suave });
    // na formação a câmera mira o lugar final da letra (as placas chegam nela)
    const ps: Pose = i === 3 ? { p: [0, 0.35, 0], r: [0, 0, 0], s: 1 } : poseNoQuadro(u, f);
    const off = de.map((v, j) => lerp(v, ate[j], k)) as V3;
    const alvo = noMundo(ps, LETRA[letra], true);
    const cam = noMundo({ ...ps, p: alvo }, off, false);
    return { p: cam, a: alvo };
  };
  let c = plano(0);
  for (let i = 1; i < 4; i++) {
    const k = interpolate(f, [inicios[i] - TRANSICAO / 2, inicios[i] + TRANSICAO / 2], [0, 1], { ...clamp, easing: suave });
    if (k <= 0) break;
    const n = plano(i);
    c = { p: c.p.map((v, j) => lerp(v, n.p[j], k)) as V3, a: c.a.map((v, j) => lerp(v, n.a[j], k)) as V3 };
  }
  // revelação: recua até o enquadramento final
  const r = interpolate(f, [REVELA, REVELA_FIM], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  c = { p: c.p.map((v, j) => lerp(v, FINAL.p[j], r)) as V3, a: c.a.map((v, j) => lerp(v, FINAL.a[j], r)) as V3 };
  return { p: c.p, a: c.a };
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
        roughness: 0.24,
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
      {/* luzes de recorte para os fillets nunca ficarem pretos: branca por cima e pela esquerda,
          laranja por baixo e na diagonal inferior direita (cada quina sempre pega alguma luz) */}
      <directionalLight position={[0, 6, 3.5]} intensity={1.8} color="#ffffff" />
      <directionalLight position={[-6, 0.5, 3]} intensity={1.4} color="#ffffff" />
      <directionalLight position={[0.5, -6, 3.5]} intensity={2.6} color={COR.luzLaranja} />
      <directionalLight position={[5, -3, 2.5]} intensity={1.5} color={COR.luzLaranja} />
      {/* recorte forte vindo da esquerda e de trás: acende o fillet e a lateral esquerda do L (e do A) */}
      <directionalLight position={[-5, 0.4, -2.5]} intensity={4.5} color="#ffffff" />
      <directionalLight position={[-5, -0.8, 0.6]} intensity={3.2} color={COR.luzAzul} />
      {/* recorte por cima e de trás: acende as quinas superiores (topo do pé do L, travessão do A) */}
      <directionalLight position={[0.3, 5, -2.5]} intensity={4} color="#ffffff" />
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

// campos de pontinhos de composição (mesmo estilo da vinheta do Jornal da Assembleia):
// blocos em grade, com pontos que diminuem do centro para as bordas, acendendo coluna a coluna,
// cintilando em onda e derivando devagar. Ficam nos cantos, longe do AL e do NOTÍCIAS.
type Campo = { x: number; y: number; cols: number; rows: number; passo: number; tipo: "ponto" | "traco"; vx: number; vy: number; ini: number; op: number };
const CAMPOS: Campo[] = [
  { x: 70, y: 70, cols: 16, rows: 9, passo: 20, tipo: "traco", vx: 0.12, vy: 0.03, ini: 0, op: 0.32 },
  { x: 1440, y: 50, cols: 18, rows: 11, passo: 18, tipo: "ponto", vx: -0.1, vy: 0.05, ini: 8, op: 0.38 },
  { x: 30, y: 640, cols: 6, rows: 16, passo: 22, tipo: "ponto", vx: 0.05, vy: -0.1, ini: 20, op: 0.26 },
  { x: 1560, y: 760, cols: 16, rows: 12, passo: 18, tipo: "ponto", vx: -0.08, vy: -0.06, ini: 30, op: 0.3 },
  { x: 1180, y: 60, cols: 9, rows: 5, passo: 22, tipo: "traco", vx: 0.1, vy: 0.04, ini: 90, op: 0.24 },
];
const Pontinhos: React.FC<{ f: number }> = ({ f }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
    {CAMPOS.map((c, ci) => {
      const ox = c.x + c.vx * f;
      const oy = c.y + c.vy * f;
      const els: React.ReactNode[] = [];
      for (let i = 0; i < c.cols; i++) {
        const acende = interpolate(f, [c.ini + i * 1.5, c.ini + i * 1.5 + 10], [0, 1], clamp);
        if (acende <= 0) continue;
        for (let j = 0; j < c.rows; j++) {
          const dx = (i - (c.cols - 1) / 2) / (c.cols / 2);
          const dy = (j - (c.rows - 1) / 2) / (c.rows / 2);
          const peso = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
          const falha = random(`al-c${ci}-${i}-${j}`);
          if (peso <= 0.05 || falha < 0.18) continue;
          const onda = 0.45 + 0.55 * Math.sin(f * 0.07 - (i + j * 0.6) * 0.45 + ci);
          const a = Math.min(1, 2.1 * c.op * peso * onda * acende * (0.6 + 0.4 * falha));
          const x = ox + i * c.passo;
          const y = oy + j * c.passo;
          els.push(
            c.tipo === "ponto" ? (
              <circle key={`${i}-${j}`} cx={x} cy={y} r={0.8 + 1.4 * peso} fill="#FFFFFF" opacity={a} />
            ) : (
              <rect key={`${i}-${j}`} x={x} y={y} width={4 + 5 * peso} height={2} rx={1} fill="#FFFFFF" opacity={a} />
            ),
          );
        }
      }
      return <g key={ci}>{els}</g>;
    })}
  </svg>
);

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
      {[CENA.onda + 6, CENA.espiral, CENA.tunel, CENA.formacao, REVELA].map((t) => (
        <Whoosh key={t} at={t} />
      ))}
      <Whoosh at={NOTICIAS} volume={0.55} />
      <Flare f={f} />
      <ThreeCanvas width={width} height={height} camera={{ fov: 30, position: [0, 0, 8] }} gl={{ alpha: true, antialias: true }}>
        <Cena3D />
      </ThreeCanvas>
      <Pontinhos f={f} />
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
