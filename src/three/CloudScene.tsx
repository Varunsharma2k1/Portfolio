import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type Vec3 = [number, number, number];

/* ------------------------------------------------------------------ *
 * Palette. "Hot" colours go above 1.0 so only they feed the bloom pass.
 * ------------------------------------------------------------------ */
const GREEN = new THREE.Color("#7bd389");
const ORANGE = new THREE.Color("#ff9f43");
const CYAN = new THREE.Color("#5ad1ff");
const hot = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k);

const PLATFORM_Y = -2.7;

/* ------------------------------------------------------------------ *
 * Topology. Each service has two layouts:
 *   ring – orbiting the core (most of the page)
 *   tier – a flat architecture diagram (the "stack" section)
 * ------------------------------------------------------------------ */
const NODES: { id: string; label: string; ring: Vec3; tier: Vec3 }[] = [
  { id: "cf", label: "cloudfront", ring: [0, 1.55, 2.6], tier: [-1.35, 2.2, 0] },
  { id: "apigw", label: "api-gateway", ring: [2.35, 0.85, 1.45], tier: [1.35, 2.2, 0] },
  { id: "lambda", label: "λ lambda", ring: [2.75, -0.35, -0.6], tier: [2.7, 0, 0] },
  { id: "ddb", label: "dynamodb", ring: [1.45, -1.25, -2.3], tier: [-0.9, -2.0, 0] },
  { id: "os", label: "opensearch", ring: [-1.2, -1.05, -2.5], tier: [0.9, -2.0, 0] },
  { id: "ecs", label: "ecs/fargate", ring: [-2.7, -0.2, -0.9], tier: [-2.7, 0, 0] },
  { id: "s3", label: "s3", ring: [-2.4, 1.0, 1.3], tier: [-2.7, -2.0, 0] },
  { id: "cw", label: "cloudwatch", ring: [-0.6, 2.25, -1.2], tier: [2.7, -2.0, 0] },
];
const CORE = -1;
const idx = (id: string) => (id === "core" ? CORE : NODES.findIndex((n) => n.id === id));
const EDGES: [number, number][] = (
  [
    ["cf", "apigw"],
    ["cf", "s3"],
    ["apigw", "core"],
    ["apigw", "lambda"],
    ["lambda", "ddb"],
    ["core", "ecs"],
    ["core", "os"],
    ["ecs", "os"],
    ["core", "ddb"],
    ["core", "cw"],
    ["lambda", "cw"],
  ] as const
).map(([a, b]) => [idx(a), idx(b)]);

/** Shared, mutable animation state: written by the Rig, read by everything else. No React re-renders. */
const motion = { morph: 0, reduced: false };

const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

/* ------------------------------------------------------------------ *
 * Camera choreography: one pose per page section.
 * x is a fraction of the visible half-width, so it adapts to any window.
 * ------------------------------------------------------------------ */
type Pose = { x: number; y: number; rotY: number; tilt: number; dist: number; camY: number; morph: number };
const SECTIONS = ["top", "about", "experience", "projects", "stack", "contact"] as const;
const POSES: Record<(typeof SECTIONS)[number], Pose> = {
  top: { x: 0.36, y: 0, rotY: 0, tilt: 0.22, dist: 9, camY: 0.6, morph: 0 },
  about: { x: 0.3, y: 0.25, rotY: 1.1, tilt: 0.55, dist: 10, camY: 2.4, morph: 0 },
  experience: { x: 0.31, y: 0, rotY: 2.3, tilt: 0.1, dist: 9.8, camY: 0.2, morph: 0 },
  projects: { x: 0.3, y: 0.1, rotY: 3.6, tilt: 0.38, dist: 8.8, camY: 1.2, morph: 0 },
  stack: { x: 0.3, y: 0.5, rotY: Math.PI * 2, tilt: 0.04, dist: 10.8, camY: 0.3, morph: 1 },
  contact: { x: 0.3, y: 0.1, rotY: 7.5, tilt: 0.45, dist: 11, camY: 1.8, morph: 0 },
};
const POSE_KEYS = Object.keys(POSES[SECTIONS[0]]) as (keyof Pose)[];

/* ---------- canvas textures ---------- */

function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeLabelTexture(text: string) {
  const font = '500 44px "JetBrains Mono", ui-monospace, monospace';
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 40;
  c.width = w;
  c.height = 72;
  g.font = font;
  g.fillStyle = "#e7ebf3";
  g.textBaseline = "middle";
  g.fillText(text, 20, 38);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { texture: t, aspect: w / 72 };
}

/* ------------------------------------------------------------------ *
 * Core: a Node.js hexagon with an energy heart and "event loop" rings.
 * ------------------------------------------------------------------ */
function EventLoopRing({ radius, tilt, speed, color, dots }: { radius: number; tilt: Vec3; speed: number; color: THREE.Color; dots: number }) {
  const spin = useRef<THREE.Group>(null!);
  useFrame((_, dt) => (spin.current.rotation.z += dt * speed * (motion.reduced ? 0.2 : 1)));
  return (
    <group rotation={tilt}>
      <group ref={spin}>
        <mesh>
          <torusGeometry args={[radius, 0.006, 6, 160]} />
          <meshBasicMaterial color={hot(color, 0.9)} transparent opacity={0.55} />
        </mesh>
        {Array.from({ length: dots }, (_, i) => {
          const a = (i / dots) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * radius, Math.sin(a) * radius, 0]}>
              <sphereGeometry args={[0.04, 12, 12]} />
              <meshBasicMaterial color={hot(color, 4)} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function PulseWaves() {
  const rings = useRef<THREE.Mesh[]>([]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    rings.current.forEach((m, i) => {
      const p = (((t * 0.32 + i / rings.current.length) % 1) + 1) % 1;
      m.scale.setScalar(0.6 + p * 4.2);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (1 - p) * 0.5;
    });
  });
  return (
    <>
      {[0, 1].map((i) => (
        <mesh
          key={i}
          ref={(m) => {
            if (m) rings.current[i] = m;
          }}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.98, 1, 96]} />
          <meshBasicMaterial color={hot(GREEN, 1.6)} transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </>
  );
}

function Core() {
  const body = useRef<THREE.Group>(null!);
  const shell = useRef<THREE.LineSegments>(null!);
  const heart = useRef<THREE.Group>(null!);
  const prismEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.78, 0.78, 1.0, 6)), []);
  const heartEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.36, 0)), []);
  const shellEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.02, 1.02, 1.3, 6, 2)), []);

  useFrame((state, dt) => {
    const k = motion.reduced ? 0.2 : 1;
    body.current.rotation.y += dt * 0.35 * k;
    shell.current.rotation.y -= dt * 0.18 * k;
    const beat = Math.pow(Math.max(0, Math.sin(state.clock.elapsedTime * 2.2)), 8);
    heart.current.scale.setScalar(1 + beat * 0.25);
    heart.current.rotation.x += dt * 0.6 * k;
    heart.current.rotation.y -= dt * 0.9 * k;
  });

  return (
    <group>
      <group ref={body}>
        <mesh>
          <cylinderGeometry args={[0.78, 0.78, 1.0, 6]} />
          <meshStandardMaterial
            color="#07130c"
            emissive="#0d3a1f"
            emissiveIntensity={0.6}
            metalness={0.85}
            roughness={0.22}
            transparent
            opacity={0.82}
          />
        </mesh>
        <lineSegments geometry={prismEdges}>
          <lineBasicMaterial color={hot(GREEN, 2.4)} />
        </lineSegments>
      </group>
      <group ref={heart}>
        <lineSegments geometry={heartEdges}>
          <lineBasicMaterial color={hot(GREEN, 2.2)} />
        </lineSegments>
        <mesh>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshBasicMaterial color={hot(GREEN, 6)} />
        </mesh>
      </group>
      <lineSegments ref={shell} geometry={shellEdges}>
        <lineBasicMaterial color={GREEN} transparent opacity={0.3} />
      </lineSegments>

      <EventLoopRing radius={1.35} tilt={[Math.PI / 2.2, 0, 0]} speed={0.9} color={GREEN} dots={3} />
      <EventLoopRing radius={1.6} tilt={[Math.PI / 3, Math.PI / 5, 0]} speed={-0.6} color={CYAN} dots={2} />
      <EventLoopRing radius={1.85} tilt={[Math.PI / 1.7, -Math.PI / 4, 0]} speed={0.4} color={GREEN} dots={4} />
      <PulseWaves />
      <pointLight intensity={10} color={GREEN} distance={7} />
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * Holographic platform: shader grid + concentric rings + a scan pulse.
 * ------------------------------------------------------------------ */
const platformVert = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const platformFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uGrid;
  uniform vec3 uPulse;
  varying vec2 vPos;
  float line(float v, float w) {
    float d = abs(fract(v - 0.5) - 0.5) / fwidth(v);
    return 1.0 - min(d / w, 1.0);
  }
  void main() {
    float r = length(vPos);
    float fade = smoothstep(7.5, 1.2, r);
    vec2 gp = vPos * 1.6;
    float grid = max(line(gp.x, 1.0), line(gp.y, 1.0)) * 0.22;
    float rings = line(r * 0.7, 1.2) * 0.35;
    float scan = exp(-pow((r - mod(uTime * 1.2, 10.0)) * 6.0, 2.0)) * smoothstep(0.5, 2.0, r);
    vec3 col = uGrid * (grid + rings) + uPulse * scan * 0.6;
    float a = (grid + rings + scan * 0.45) * fade;
    gl_FragColor = vec4(col, a);
  }
`;

function Platform() {
  const mat = useRef<THREE.ShaderMaterial>(null!);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uGrid: { value: new THREE.Color("#4a6286") },
      uPulse: { value: ORANGE.clone() },
    }),
    []
  );
  useFrame((state) => {
    mat.current.uniforms.uTime.value = state.clock.elapsedTime * (motion.reduced ? 0.2 : 1);
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, PLATFORM_Y, 0]}>
      <circleGeometry args={[7.5, 96]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={platformVert}
        fragmentShader={platformFrag}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ *
 * Service node: rounded dark cube, glowing edges, a spinning energy core.
 * ------------------------------------------------------------------ */
const nodeBox = new RoundedBoxGeometry(0.46, 0.46, 0.46, 3, 0.07);
const nodeEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.47, 0.47, 0.47));

function ServiceNode({
  label,
  index,
  glow,
  innerRef,
}: {
  label: string;
  index: number;
  glow: THREE.Texture;
  innerRef: (g: THREE.Group | null) => void;
}) {
  const body = useRef<THREE.Group>(null!);
  const gem = useRef<THREE.Mesh>(null!);
  const gemMat = useRef<THREE.MeshBasicMaterial>(null!);
  const edgeMat = useRef<THREE.LineBasicMaterial>(null!);
  const labelMat = useRef<THREE.SpriteMaterial>(null!);
  const halo = useRef<THREE.SpriteMaterial>(null!);
  const hovered = useRef(false);
  const { texture, aspect } = useMemo(() => makeLabelTexture(label), [label]);
  const gemBase = useMemo(() => hot(ORANGE, 3), []);
  const edgeBase = useMemo(() => hot(ORANGE, 1.3), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const h = hovered.current;
    const k = motion.reduced ? 0.2 : 1;
    const s = THREE.MathUtils.damp(body.current.scale.x, h ? 1.4 : 1, 10, dt);
    body.current.scale.setScalar(s);
    body.current.position.y = Math.sin(t * 0.8 + index) * 0.06 * k;
    body.current.rotation.y += dt * (h ? 1.6 : 0.3) * k;
    gem.current.rotation.x += dt * 1.2 * k;
    gem.current.rotation.z += dt * 0.8 * k;
    const pulse = 0.75 + Math.sin(t * 2.2 + index * 1.3) * 0.25;
    gemMat.current.color.copy(gemBase).multiplyScalar(pulse * (h ? 1.8 : 1));
    edgeMat.current.color.copy(edgeBase).multiplyScalar(h ? 2.2 : 1);
    labelMat.current.opacity = THREE.MathUtils.damp(labelMat.current.opacity, h ? 1 : 0.55, 10, dt);
    halo.current.opacity = THREE.MathUtils.damp(halo.current.opacity, h ? 0.35 : 0.1, 10, dt);
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hovered.current = true;
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    hovered.current = false;
    document.body.style.cursor = "";
  };

  return (
    <group ref={innerRef}>
      <group ref={body}>
        <mesh geometry={nodeBox} onPointerOver={over} onPointerOut={out}>
          <meshStandardMaterial color="#0b101c" metalness={0.85} roughness={0.28} transparent opacity={0.9} />
        </mesh>
        <lineSegments geometry={nodeEdges}>
          <lineBasicMaterial ref={edgeMat} />
        </lineSegments>
        <mesh ref={gem}>
          <octahedronGeometry args={[0.12, 0]} />
          <meshBasicMaterial ref={gemMat} />
        </mesh>
        <sprite scale={[1.6, 1.6, 1]}>
          <spriteMaterial
            ref={halo}
            map={glow}
            color={ORANGE}
            transparent
            opacity={0.1}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>
      <sprite position={[0, 0.5, 0]} scale={[aspect * 0.17, 0.17, 1]}>
        <spriteMaterial ref={labelMat} map={texture} transparent depthWrite={false} opacity={0.55} />
      </sprite>
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * Topology: owns node positions (ring ↔ tier morph), connection curves,
 * pillars down to the platform, and request packets with light trails.
 * Everything is updated in ONE useFrame with no per-frame allocations.
 * ------------------------------------------------------------------ */
const SEGMENTS = 32;
const PER_EDGE = 3;
const TRAIL = 7;

function Topology({ glow }: { glow: THREE.Texture }) {
  const nodeGroups = useRef<(THREE.Group | null)[]>([]);
  const ring = useMemo(() => NODES.map((n) => new THREE.Vector3(...n.ring)), []);
  const tier = useMemo(() => NODES.map((n) => new THREE.Vector3(...n.tier)), []);
  const live = useMemo(() => NODES.map((n) => new THREE.Vector3(...n.ring)), []);
  const origin = useMemo(() => new THREE.Vector3(), []);
  const curves = useMemo(
    () => EDGES.map(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3())),
    []
  );

  // connection lines
  const linePositions = useMemo(() => new Float32Array(EDGES.length * SEGMENTS * 2 * 3), []);
  const lineGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(linePositions, 3).setUsage(THREE.DynamicDrawUsage));
    return g;
  }, [linePositions]);

  // pillars: node → platform, fading downward (vertex colours + additive blending)
  const pillarPositions = useMemo(() => new Float32Array(NODES.length * 2 * 3), []);
  const pillarGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pillarPositions, 3).setUsage(THREE.DynamicDrawUsage));
    const col = new Float32Array(NODES.length * 2 * 3);
    for (let i = 0; i < NODES.length; i++) {
      col.set([ORANGE.r * 0.5, ORANGE.g * 0.5, ORANGE.b * 0.5], i * 6);
      col.set([0, 0, 0], i * 6 + 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [pillarPositions]);

  // packets
  const count = EDGES.length * PER_EDGE * TRAIL;
  const packets = useRef<THREE.InstancedMesh>(null!);
  const seeds = useMemo(
    () =>
      Array.from({ length: EDGES.length * PER_EDGE }, (_, i) => ({
        offset: (i % PER_EDGE) / PER_EDGE + Math.random() * 0.15,
        speed: 0.12 + Math.random() * 0.1,
      })),
    []
  );
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const p = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const c = new THREE.Color();
    for (let i = 0; i < EDGES.length * PER_EDGE; i++) {
      const base = i % 3 === 0 ? ORANGE : CYAN;
      for (let k = 0; k < TRAIL; k++) {
        const f = 1 - k / TRAIL;
        c.copy(base).multiplyScalar(k === 0 ? 4 : 2.2 * f * f);
        packets.current.setColorAt(i * TRAIL + k, c);
      }
    }
    packets.current.instanceColor!.needsUpdate = true;
  }, []);

  useFrame((state) => {
    const m = smoother(THREE.MathUtils.clamp(motion.morph, 0, 1));

    // 1. node positions
    for (let i = 0; i < NODES.length; i++) {
      const v = live[i].lerpVectors(ring[i], tier[i], m);
      nodeGroups.current[i]?.position.copy(v);
      const o = i * 6;
      pillarPositions[o] = v.x;
      pillarPositions[o + 1] = v.y - 0.3;
      pillarPositions[o + 2] = v.z;
      pillarPositions[o + 3] = v.x;
      pillarPositions[o + 4] = PLATFORM_Y;
      pillarPositions[o + 5] = v.z;
    }
    pillarGeo.attributes.position.needsUpdate = true;

    // 2. curves + line geometry
    let o = 0;
    for (let e = 0; e < EDGES.length; e++) {
      const [a, b] = EDGES[e];
      const c = curves[e];
      c.v0.copy(a === CORE ? origin : live[a]);
      c.v2.copy(b === CORE ? origin : live[b]);
      c.v1.addVectors(c.v0, c.v2).multiplyScalar(0.5 * (1.15 - 0.1 * m));
      c.v1.y += 0.35 * (1 - m);
      c.v1.z += 0.7 * m; // bow toward the camera in the flat diagram so lines don't overlap
      for (let s = 0; s < SEGMENTS; s++) {
        c.getPoint(s / SEGMENTS, p);
        linePositions[o++] = p.x;
        linePositions[o++] = p.y;
        linePositions[o++] = p.z;
        c.getPoint((s + 1) / SEGMENTS, p);
        linePositions[o++] = p.x;
        linePositions[o++] = p.y;
        linePositions[o++] = p.z;
      }
    }
    lineGeo.attributes.position.needsUpdate = true;

    // 3. packets with comet trails
    const t = state.clock.elapsedTime * (motion.reduced ? 0.15 : 1);
    for (let i = 0; i < seeds.length; i++) {
      const curve = curves[Math.floor(i / PER_EDGE)];
      const u = (seeds[i].offset + t * seeds[i].speed) % 1;
      const env = Math.sin(u * Math.PI);
      for (let k = 0; k < TRAIL; k++) {
        const uk = u - k * 0.016;
        if (uk < 0) {
          tmp.scale.setScalar(0);
        } else {
          curve.getPoint(uk, p);
          tmp.position.copy(p);
          tmp.scale.setScalar((0.35 + env * 0.65) * (1 - k / TRAIL));
        }
        tmp.updateMatrix();
        packets.current.setMatrixAt(i * TRAIL + k, tmp.matrix);
      }
    }
    packets.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {NODES.map((n, i) => (
        <ServiceNode
          key={n.id}
          label={n.label}
          index={i}
          glow={glow}
          innerRef={(g) => {
            nodeGroups.current[i] = g;
          }}
        />
      ))}
      <lineSegments geometry={lineGeo} frustumCulled={false}>
        <lineBasicMaterial color="#7f95bf" transparent opacity={0.28} />
      </lineSegments>
      <lineSegments geometry={pillarGeo} frustumCulled={false}>
        <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </lineSegments>
      <instancedMesh ref={packets} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[0.05, 10, 10]} />
        <meshBasicMaterial />
      </instancedMesh>
    </>
  );
}

function Starfield({ count, sprite }: { count: number; sprite: THREE.Texture }) {
  const geo = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 15 + Math.random() * 16;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(ph) * Math.cos(th);
      arr[i * 3 + 1] = r * Math.cos(ph) * 0.6;
      arr[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count]);
  const ref = useRef<THREE.Points>(null!);
  useFrame((_, dt) => {
    ref.current.rotation.y += dt * 0.006;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial map={sprite} size={0.14} color="#8fa3c7" transparent opacity={0.8} sizeAttenuation depthWrite={false} />
    </points>
  );
}

/* ------------------------------------------------------------------ *
 * Rig: maps scroll position → section pose, then eases toward it.
 * ------------------------------------------------------------------ */
function useSectionTops() {
  const tops = useRef<number[]>([]);
  useEffect(() => {
    const measure = () => {
      tops.current = SECTIONS.map((id) => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("load", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("load", measure);
    };
  }, []);
  return tops;
}

function Rig({ children }: { children: React.ReactNode }) {
  const cluster = useRef<THREE.Group>(null!);
  const { size, camera } = useThree();
  const tops = useSectionTops();
  const target = useMemo<Pose>(() => ({ ...POSES.top }), []);
  const cur = useMemo<Pose>(() => ({ ...POSES.top }), []);
  const desktop = size.width > 900;

  useFrame((state, dt) => {
    // which section are we in, and how far toward the next one?
    const T = tops.current;
    const probe = window.scrollY + window.innerHeight * 0.5;
    let i = 0;
    while (i < T.length - 1 && probe >= T[i + 1]) i++;
    const j = Math.min(i + 1, T.length - 1);
    const span = Math.max(1, T[j] - T[i]);
    // hold the pose while a section is read, then glide during its last part
    const f = j === i ? 0 : smoother(THREE.MathUtils.clamp(((probe - T[i]) / span - 0.35) / 0.65, 0, 1));
    const A = POSES[SECTIONS[i]];
    const B = POSES[SECTIONS[j]];
    for (const k of POSE_KEYS) target[k] = A[k] + (B[k] - A[k]) * f;

    // ease current pose toward target (frame-rate independent)
    const ease = 1 - Math.exp(-4.5 * Math.min(dt, 0.1));
    for (const k of POSE_KEYS) cur[k] += (target[k] - cur[k]) * ease;
    motion.morph = cur.morph;

    const t = motion.reduced ? 0 : state.clock.elapsedTime;
    const { x: mx, y: my } = state.pointer;
    const dist = cur.dist + (desktop ? 0 : 2.8);

    const persp = camera as THREE.PerspectiveCamera;
    const halfW = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)) * dist * persp.aspect;
    const scale = desktop ? THREE.MathUtils.clamp(halfW * 0.15, 0.55, 0.85) : 0.85;

    const g = cluster.current;
    g.scale.setScalar(scale);
    g.position.set(desktop ? halfW * cur.x : 0, cur.y + (desktop ? 0 : -0.4), 0);
    const idle = Math.sin(t * 0.25) * 0.12 * (1 - cur.morph);
    g.rotation.y = cur.rotY + idle + mx * 0.3;
    g.rotation.x = cur.tilt - my * 0.12;

    camera.position.x += (mx * 0.4 - camera.position.x) * ease;
    camera.position.y = cur.camY;
    camera.position.z = dist;
    camera.lookAt(0, cur.camY * 0.2, 0);
  });

  return <group ref={cluster}>{children}</group>;
}

/** Drops resolution and bloom if the first couple of seconds run below ~40fps. */
function QualityGuard({ onLow }: { onLow: () => void }) {
  const acc = useRef({ n: 0, t: 0, done: false });
  useFrame((state, dt) => {
    const a = acc.current;
    if (a.done) return;
    a.n++;
    if (a.n < 30) return; // skip warm-up frames
    a.t += dt;
    if (a.n >= 150) {
      a.done = true;
      if (a.t / 120 > 1 / 40) {
        state.setDpr(1);
        onLow();
      }
    }
  });
  return null;
}

function Scene() {
  const small = useMemo(() => window.innerWidth < 700, []);
  const glow = useMemo(makeGlowTexture, []);
  const [fontsReady, setFontsReady] = useState(false);
  const [low, setLow] = useState(false);

  useEffect(() => {
    motion.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  return (
    <>
      <color attach="background" args={["#05070c"]} />
      <fog attach="fog" args={["#05070c", 11, 28]} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[5, 6, 4]} intensity={1.4} color="#c9d6ff" />
      <directionalLight position={[-6, -2, -4]} intensity={0.8} color={ORANGE} />

      <Starfield count={small ? 600 : 1400} sprite={glow} />

      <Rig>
        <Platform />
        <Core />
        {fontsReady && <Topology glow={glow} />}
      </Rig>

      <QualityGuard onLow={() => setLow(true)} />
      {!low && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={1.1} radius={0.72} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}

export default function CloudScene() {
  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        dpr={[1, 1.6]}
        camera={{ position: [0, 0.6, 9], fov: 42 }}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
        eventSource={document.getElementById("root")!}
        eventPrefix="client"
      >
        <Scene />
      </Canvas>
    </div>
  );
}
