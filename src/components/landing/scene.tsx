"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { GlbOrFallback, ProceduralHeart, ProceduralStethoscope } from "./models";

type Pointer = MutableRefObject<{ x: number; y: number }>;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

function Models({ variant, progress, pointer, reduced, drag }: { variant: "hero" | "show"; progress: MutableRefObject<number>; pointer: Pointer; reduced: boolean; drag: MutableRefObject<{ yaw: number; down: boolean }> }) {
  const root = useRef<THREE.Group>(null);
  const steth = useRef<THREE.Group>(null);
  const heart = useRef<THREE.Group>(null);
  const cur = useRef({ ry: 0, rx: 0, ss: variant === "hero" ? 1 : 1, sh: 0, k: 1 });
  useFrame((st, dt) => {
    const d = Math.min(dt, 0.05);
    const c = cur.current;
    const p = reduced ? 0 : progress.current;
    const t = st.clock.getElapsedTime();
    if (!drag.current.down) drag.current.yaw = THREE.MathUtils.damp(drag.current.yaw, 0, 0.6, d);
    let ss = 1, sh = 0, k = 1, ry: number;
    if (variant === "hero") {
      ry = reduced ? -0.25 : Math.sin(t * 0.45) * 0.28 + pointer.current.x * 0.5 + drag.current.yaw;
    } else {
      ss = 1 - ease(clamp((p - 0.28) / 0.22));
      sh = ease(clamp((p - 0.42) / 0.22));
      k = 0.9 + 0.18 * Math.sin(clamp(p) * Math.PI);
      ry = p * Math.PI * 2 + pointer.current.x * 0.3;
    }
    const rx = -pointer.current.y * 0.25;
    c.ry = THREE.MathUtils.damp(c.ry, ry, 4, d);
    c.rx = THREE.MathUtils.damp(c.rx, rx, 4, d);
    c.ss = THREE.MathUtils.damp(c.ss, ss, 5, d);
    c.sh = THREE.MathUtils.damp(c.sh, sh, 5, d);
    c.k = THREE.MathUtils.damp(c.k, k, 5, d);
    if (root.current) {
      root.current.rotation.set(c.rx, c.ry, 0);
      root.current.scale.setScalar(c.k);
    }
    if (steth.current) {
      steth.current.visible = c.ss > 0.01;
      steth.current.scale.setScalar(Math.max(c.ss, 0.0001));
    }
    if (heart.current) {
      heart.current.visible = c.sh > 0.01;
      heart.current.scale.setScalar(Math.max(c.sh, 0.0001));
    }
  });
  return (
    <Float speed={reduced ? 0 : 1.3} rotationIntensity={0.1} floatIntensity={0.3}>
      <group ref={root}>
        <group ref={steth}>
          <GlbOrFallback url="/models/stethoscope.glb">
            <ProceduralStethoscope />
          </GlbOrFallback>
        </group>
        {variant === "show" && (
          <group ref={heart}>
            <GlbOrFallback url="/models/heart.glb">
              <ProceduralHeart />
            </GlbOrFallback>
          </group>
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

export default function Scene({ variant, progress }: { variant: "hero" | "show"; progress: MutableRefObject<number> }) {
  const pointer = useRef({ x: 0, y: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef({ yaw: 0, down: false });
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
      className={`h-full w-full ${variant === "hero" ? "cursor-grab active:cursor-grabbing" : ""}`}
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
    </div>
  );
}
