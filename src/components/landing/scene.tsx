"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { GlbOrFallback, ProceduralClinic, ProceduralHeart, ProceduralStethoscope } from "./models";

type Pointer = MutableRefObject<{ x: number; y: number }>;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

type Variant = "hero" | "show" | "clinic";
type Drag = MutableRefObject<{ yaw: number; down: boolean; hover: boolean }>;

function Models({ variant, progress, pointer, reduced, drag }: { variant: Variant; progress: MutableRefObject<number>; pointer: Pointer; reduced: boolean; drag: Drag }) {
  const root = useRef<THREE.Group>(null);
  const cur = useRef({ ry: 0, rx: 0, rz: 0, y: 0, rate: 1.1 });
  const phase = useRef(0);
  useFrame((st, dt) => {
    const d = Math.min(dt, 0.05);
    const c = cur.current;
    const p = reduced ? 0 : progress.current;
    const t = st.clock.getElapsedTime();
    let ry = 0, rx = -pointer.current.y * 0.2, rz = 0, y = 0, k = 1;
    if (variant === "hero") {
      if (!drag.current.down) drag.current.yaw = THREE.MathUtils.damp(drag.current.yaw, 0, 0.6, d);
      ry = (reduced ? -0.25 : Math.sin(t * 0.45) * 0.2 + pointer.current.x * 0.45) + drag.current.yaw;
      rz = reduced ? 0 : Math.sin(window.scrollY * 0.004) * 0.3;
    } else if (variant === "show") {
      ry = p * Math.PI * 2 + pointer.current.x * 0.25;
      const rateT = drag.current.hover ? 2.4 : 1.1;
      c.rate = THREE.MathUtils.damp(c.rate, rateT, 4, d);
      phase.current += d * c.rate;
      const ph = phase.current % 1;
      const beat = Math.exp(-ph * 9) * Math.sin(Math.min(ph * 9, Math.PI)) + 0.6 * Math.exp(-Math.abs(ph - 0.28) * 22);
      k = 1 + (reduced ? 0 : 0.07 * beat);
    } else {
      ry = -0.4 + p * Math.PI * 1.3 + pointer.current.x * 0.15;
      y = drag.current.hover ? 0.25 : 0;
      rx = -0.1;
    }
    c.ry = THREE.MathUtils.damp(c.ry, ry, 4, d);
    c.rx = THREE.MathUtils.damp(c.rx, rx, 4, d);
    c.rz = THREE.MathUtils.damp(c.rz, rz, 4, d);
    c.y = THREE.MathUtils.damp(c.y, y, 5, d);
    const g = root.current;
    if (g) {
      g.rotation.set(c.rx, c.ry, c.rz);
      g.position.y = c.y;
      g.scale.setScalar(k);
    }
  });
  return (
    <Float speed={reduced ? 0 : 1.3} rotationIntensity={0.08} floatIntensity={variant === "clinic" ? 0.15 : 0.3}>
      <group ref={root}>
        {variant === "hero" && (
          <GlbOrFallback url="/models/stethoscope.glb" size={3.4}><ProceduralStethoscope /></GlbOrFallback>
        )}
        {variant === "show" && (
          <GlbOrFallback url="/models/heart.glb" size={2.8}><ProceduralHeart /></GlbOrFallback>
        )}
        {variant === "clinic" && (
          <GlbOrFallback url="/models/clinic.glb" size={3.2}><ProceduralClinic /></GlbOrFallback>
        )}
      </group>
    </Float>
  );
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

export default function Scene({ variant, progress }: { variant: Variant; progress: MutableRefObject<number> }) {
  const pointer = useRef({ x: 0, y: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef({ yaw: 0, down: false, hover: false });
  const lastX = useRef(0);
  const [tabVisible, setTabVisible] = useState(true);
  const [inView, setInView] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [dpr, setDpr] = useState(1.5);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const onVis = () => setTabVisible(!document.hidden);
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointermove", onMove, { passive: true });
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "100px" });
    if (wrap.current) io.observe(wrap.current);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
    };
  }, []);

  return (
    <div
      ref={wrap}
      className={`group relative h-full w-full ${variant === "hero" ? "cursor-grab active:cursor-grabbing" : ""}`}
      onPointerEnter={() => (drag.current.hover = true)}
      onPointerLeave={() => (drag.current.hover = false)}
      style={{ touchAction: "pan-y" }}
      onPointerDown={(e) => {
        if (variant !== "hero") return;
        drag.current.down = true;
        lastX.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current.down) return;
        drag.current.yaw += (e.clientX - lastX.current) * 0.01;
        lastX.current = e.clientX;
      }}
      onPointerUp={() => (drag.current.down = false)}
      onPointerCancel={() => (drag.current.down = false)}
    >
      <Canvas
        dpr={[1, dpr]}
        frameloop={reduced ? "demand" : tabVisible && inView ? "always" : "never"}
        camera={{ position: [0, 0, 8.5], fov: 35 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
        style={{ background: "transparent" }}
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />
        <Kick reduced={reduced} />
        <hemisphereLight args={["#FFFFFF", "#CFE6EE", 0.9]} />
        <directionalLight position={[4, 6, 5]} intensity={1.5} />
        <pointLight position={[-4, 2, 3]} intensity={25} color="#BFE3F5" />
        <pointLight position={[3, -2, 4]} intensity={18} color="#FFD9CC" />
        <pointLight position={[0, 3, -4]} intensity={30} color="#9FE8D6" />
        <Environment frames={1} resolution={64}>
          <Lightformer form="rect" intensity={3} position={[0, 5, 4]} scale={[10, 4, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={2} position={[-5, 1, 2]} scale={[3, 6, 1]} color="#BFE3F5" />
          <Lightformer form="rect" intensity={1.5} position={[5, -1, 3]} scale={[3, 5, 1]} color="#CFF5EA" />
          <Lightformer form="ring" intensity={2} position={[0, 2, -5]} scale={6} color="#FFFFFF" />
        </Environment>
        <Models variant={variant} progress={progress} pointer={pointer} reduced={reduced} drag={drag} />
      </Canvas>
      {variant === "clinic" && (
        <div className="pointer-events-none absolute bottom-[6%] left-1/2 h-8 w-3/5 -translate-x-1/2 rounded-[50%] bg-[#0E2233]/15 blur-xl transition-all duration-500 group-hover:scale-75 group-hover:opacity-50" />
      )}
    </div>
  );
}
