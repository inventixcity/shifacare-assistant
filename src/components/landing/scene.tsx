"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, PresentationControls } from "@react-three/drei";
import {
  GlbOrFallback,
  ProceduralCalendar,
  ProceduralClinic,
  ProceduralHeart,
  ProceduralPill,
  ProceduralStethoscope,
} from "./models";

type Kf = { x: number[]; y: number[]; s: number[] };
// stages: 0 hero, 1 how, 2 doctors, 3 safety, 4 cta. x is a fraction of half the viewport width.
const KF: Record<string, Kf> = {
  steth: { x: [0.5, 0.95, 0.95, 0.95, 0.95], y: [0, 0.3, 0.3, 0.3, 0.3], s: [1, 0, 0, 0, 0] },
  calendar: { x: [0.95, 0.55, 0.95, 0.95, 0.95], y: [0, 0, 0, 0, 0], s: [0, 1, 0, 0, 0] },
  pill: { x: [0.95, 0.95, 0.55, 0.95, 0.95], y: [0, 0, 0.1, 0, 0], s: [0, 0, 1, 0, 0] },
  heart: { x: [0.95, 0.95, 0.95, 0.6, 0.95], y: [0, 0, 0, 0.1, 0], s: [0, 0, 0, 1, 0] },
  clinic: { x: [0.95, 0.95, 0.95, 0.95, 0.5], y: [0, 0, 0, 0, 0.1], s: [0, 0, 0, 0, 1] },
};

const ss = (t: number) => t * t * (3 - 2 * t);
function sample(a: number[], stage: number) {
  const i = Math.min(Math.floor(stage), a.length - 2);
  const f = ss(Math.min(1, Math.max(0, stage - i)));
  return a[i] + (a[i + 1] - a[i]) * f;
}

type Pointer = MutableRefObject<{ x: number; y: number }>;

function Actor({
  id,
  stage,
  pointer,
  reduced,
  baseScale = 1,
  children,
}: {
  id: keyof typeof KF;
  stage: MutableRefObject<number>;
  pointer: Pointer;
  reduced: boolean;
  baseScale?: number;
  children: React.ReactNode;
}) {
  const outer = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const cur = useRef({ x: 0, y: 0, s: 0, init: false });
  const viewport = useThree((s) => s.viewport);
  useFrame((_, dt) => {
    const o = outer.current;
    const t = tilt.current;
    if (!o || !t) return;
    const k = KF[id];
    const mobile = viewport.width < 7;
    const st = reduced ? 0 : stage.current;
    const tx = sample(k.x, st) * (viewport.width / 2) * (mobile ? 0.25 : 0.62);
    const ty = sample(k.y, st) + (mobile ? 1.3 : 0);
    const ts = sample(k.s, st) * baseScale * (mobile ? 0.62 : 1);
    const c = cur.current;
    if (!c.init) {
      c.x = tx; c.y = ty; c.s = ts; c.init = true;
    }
    const d = Math.min(dt, 0.05);
    c.x = THREE.MathUtils.damp(c.x, tx, 4, d);
    c.y = THREE.MathUtils.damp(c.y, ty, 4, d);
    c.s = THREE.MathUtils.damp(c.s, ts, 4, d);
    o.visible = c.s > 0.01;
    o.position.set(c.x, c.y, 0);
    o.scale.setScalar(Math.max(c.s, 0.0001));
    o.rotation.y = (1 - Math.min(1, c.s / (baseScale * (mobile ? 0.62 : 1)))) * Math.PI * 1.2;
    const p = pointer.current;
    t.rotation.y = THREE.MathUtils.damp(t.rotation.y, p.x * 0.45, 5, d);
    t.rotation.x = THREE.MathUtils.damp(t.rotation.x, -p.y * 0.3, 5, d);
  });
  return (
    <group ref={outer}>
      <Float speed={reduced ? 0 : 1.6} rotationIntensity={0.25} floatIntensity={0.5}>
        <group ref={tilt}>{children}</group>
      </Float>
    </group>
  );
}

function Rig({ stage, reduced }: { stage: MutableRefObject<number>; reduced: boolean }) {
  useFrame((s, dt) => {
    const st = reduced ? 0 : stage.current;
    const z = 8.5 - Math.sin(Math.min(st, 4) * Math.PI) * 0.0 + Math.sin(st * 1.3) * 0.4;
    s.camera.position.z = THREE.MathUtils.damp(s.camera.position.z, z, 3, Math.min(dt, 0.05));
    s.camera.position.y = THREE.MathUtils.damp(s.camera.position.y, 0.3 - st * 0.08, 3, Math.min(dt, 0.05));
    s.camera.lookAt(0, 0, 0);
  });
  return null;
}

function Kick({ reduced }: { reduced: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!reduced) return;
    const ids = [200, 800, 2000, 4000].map((t) => window.setTimeout(invalidate, t));
    return () => ids.forEach(clearTimeout);
  }, [reduced, invalidate]);
  return null;
}

export default function Scene({ stage }: { stage: MutableRefObject<number> }) {
  const pointer = useRef({ x: 0, y: 0 });
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const onVis = () => setVisible(!document.hidden);
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={reduced ? "demand" : visible ? "always" : "never"}
      camera={{ position: [0, 0.3, 8.5], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
    >
      <Kick reduced={reduced} />
      <Rig stage={stage} reduced={reduced} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} />
      <directionalLight position={[-5, 2, -3]} intensity={0.6} color="#BFE3F5" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} position={[0, 5, 4]} scale={[10, 4, 1]} color="#FFFFFF" />
        <Lightformer form="rect" intensity={2} position={[-5, 1, 2]} scale={[3, 6, 1]} color="#BFE3F5" />
        <Lightformer form="rect" intensity={1.5} position={[5, -1, 3]} scale={[3, 5, 1]} color="#CFF5EA" />
        <Lightformer form="ring" intensity={2} position={[0, 2, -5]} scale={6} color="#FFFFFF" />
      </Environment>

      <Actor id="steth" stage={stage} pointer={pointer} reduced={reduced}>
        <PresentationControls global={false} cursor snap speed={1.6} polar={[-0.4, 0.4]} azimuth={[-1.2, 1.2]}>
          <GlbOrFallback url="/models/stethoscope.glb">
            <ProceduralStethoscope />
          </GlbOrFallback>
        </PresentationControls>
      </Actor>
      <Actor id="calendar" stage={stage} pointer={pointer} reduced={reduced}>
        <GlbOrFallback url="/models/calendar.glb">
          <ProceduralCalendar />
        </GlbOrFallback>
      </Actor>
      <Actor id="pill" stage={stage} pointer={pointer} reduced={reduced}>
        <ProceduralPill />
      </Actor>
      <Actor id="heart" stage={stage} pointer={pointer} reduced={reduced}>
        <GlbOrFallback url="/models/heart.glb">
          <ProceduralHeart />
        </GlbOrFallback>
      </Actor>
      <Actor id="clinic" stage={stage} pointer={pointer} reduced={reduced}>
        <GlbOrFallback url="/models/clinic.glb">
          <ProceduralClinic />
        </GlbOrFallback>
      </Actor>

      <ContactShadows position={[0, -2.1, 0]} opacity={0.35} scale={14} blur={2.6} far={4} color="#1D6FB8" frames={reduced ? 1 : Infinity} />
    </Canvas>
  );
}
