"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor, useGLTF } from "@react-three/drei";
import { GlbOrFallback, ProceduralClinic, ProceduralHeart, ProceduralStethoscope } from "./models";

type Kind = "stethoscope" | "heart" | "clinic";
const KINDS: Kind[] = ["stethoscope", "heart", "clinic"];
const MODEL = 3;
const URLS = ["/models/stethoscope.glb", "/models/heart.glb", "/models/clinic.glb"];
if (typeof window !== "undefined") URLS.forEach((u) => useGLTF.preload(u));

function halo(color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, color);
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function Traveler({ reduced }: { reduced: boolean }) {
  const { camera, size } = useThree();
  const root = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const groups = useRef<Record<Kind, THREE.Group | null>>({ stethoscope: null, heart: null, clinic: null });
  const haloMat = useRef<THREE.MeshBasicMaterial>(null);
  const st = useRef({
    x: 0, y: 0, s: 0.001, init: false,
    cur: "stethoscope" as Kind, m: 0, rot: 0, drag: 0, down: false, lastX: 0,
    px: 0.5, py: 0.5, ppx: 0, ppy: 0, rate: 1.1, phase: 0, lift: 0, ry: 0, rx: 0, rz: 0, frame: 0,
    slots: [] as { el: HTMLElement; kind: Kind; l: number; t: number; w: number; h: number }[],
    w: { stethoscope: 1, heart: 0, clinic: 0 } as Record<Kind, number>, want: "stethoscope" as Kind,
  });
  const haloTex = useMemo(() => halo("rgba(255,150,120,0.9)"), []);

  useEffect(() => {
    const s = st.current;
    const refresh = () => {
      s.slots = Array.from(document.querySelectorAll<HTMLElement>("[data-model-slot]")).map((el) => {
        const r = el.getBoundingClientRect();
        return { el, kind: el.dataset.modelSlot as Kind, l: r.left + window.scrollX, t: r.top + window.scrollY, w: r.width, h: r.height };
      });
    };
    refresh();
    const ro = new ResizeObserver(refresh);
    ro.observe(document.body);
    s.slots.forEach((q) => ro.observe(q.el));
    window.addEventListener("resize", refresh);
    const iv = window.setInterval(refresh, 700);
    const onMove = (e: PointerEvent) => {
      s.ppx = e.clientX;
      s.ppy = e.clientY;
      s.px = (e.clientX / window.innerWidth) * 2 - 1;
      s.py = -((e.clientY / window.innerHeight) * 2 - 1);
      if (s.down) {
        s.drag += (e.clientX - s.lastX) * 0.012;
        s.lastX = e.clientX;
      }
    };
    const inSlot = (kind: Kind, x: number, y: number) => {
      const q = s.slots.find((z) => z.kind === kind);
      if (!q) return false;
      const top = q.t - window.scrollY;
      const left = q.l - window.scrollX;
      return x >= left && x <= left + q.w && y >= top && y <= top + q.h;
    };
    const onDown = (e: PointerEvent) => {
      if (inSlot("stethoscope", e.clientX, e.clientY)) {
        s.down = true;
        s.lastX = e.clientX;
      }
    };
    const onUp = () => (s.down = false);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      ro.disconnect();
      clearInterval(iv);
      window.removeEventListener("resize", refresh);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  useFrame((state, dt) => {
    const s = st.current;
    const d = Math.min(dt, 0.05);
    const vw = size.width;
    const vh = size.height;
    const sy0 = window.scrollY;
    const sx0 = window.scrollX;
    let best: { kind: Kind; rect: { left: number; top: number; width: number; height: number }; vis: number; dist: number } | null = null;
    for (const q of s.slots) {
      if (q.h < 20 || q.w < 20) continue;
      const top = q.t - sy0;
      const vis = (Math.min(top + q.h, vh) - Math.max(top, 0)) / q.h;
      const dist = Math.abs(top + q.h / 2 - vh / 2);
      if (!best || dist < best.dist) best = { kind: q.kind, rect: { left: q.l - sx0, top, width: q.w, height: q.h }, vis, dist };
    }
    const active = best && best.vis >= 0.4 ? best : null;
    let sx: number, sy: number, spx: number;
    if (active) {
      sx = active.rect.left + active.rect.width / 2;
      sy = active.rect.top + active.rect.height / 2;
      spx = active.rect.height * (active.kind === "clinic" ? 0.6 : 0.9);
    } else {
      sx = vw - 36;
      sy = vh / 2;
      spx = 460 * 0.85 * 0.35;
    }
    // Never travel over the footer: shrink away once it enters the viewport.
    const foot = typeof document !== "undefined" ? document.querySelector("footer") : null;
    if (!active && foot && foot.getBoundingClientRect().top < vh * 0.92) spx = 0;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    const wpp = (2 * camera.position.z * Math.tan((fov * Math.PI) / 360)) / vh;
    const tx = (sx - vw / 2) * wpp;
    const ty = -(sy - vh / 2) * wpp;
    const ts = (spx * wpp) / MODEL;
    const lam = reduced ? 60 : 5;
    if (!s.init) {
      s.x = tx; s.y = ty; s.s = ts; s.init = true;
    }
    s.x = THREE.MathUtils.damp(s.x, tx, lam, d);
    s.y = THREE.MathUtils.damp(s.y, ty, lam, d);
    s.s = THREE.MathUtils.damp(s.s, ts, lam, d);
    if (root.current) {
      root.current.position.set(s.x, s.y, 0);
      root.current.scale.setScalar(s.s);
    }

    // morph: crossfade weights with eased curve, position keeps gliding
    if (active) s.want = active.kind;
    const first = s.frame++ < 30;
    for (const k of KINDS) {
      const target = k === s.want ? 1 : 0;
      s.w[k] = reduced ? target : THREE.MathUtils.damp(s.w[k], target, 5.5, d);
      const g = groups.current[k];
      if (g) {
        const w = s.w[k];
        const e = w * w * (3 - 2 * w);
        g.visible = first || w > 0.004;
        g.scale.setScalar(Math.max(e, 0.0001));
        g.rotation.y = (1 - e) * -Math.PI / 2;
      }
    }
    s.cur = s.want;
    const m = s.w[s.want];

    // per-model response
    const t = state.clock.getElapsedTime();
    const rel = active ? (active.rect.top + active.rect.height / 2 - vh / 2) / vh : 0;
    const hover =
      !!active && active.kind === s.cur &&
      s.ppx >= active.rect.left && s.ppx <= active.rect.left + active.rect.width && s.ppy >= active.rect.top && s.ppy <= active.rect.top + active.rect.height;
    let ry = 0, rx = -s.py * 0.2, rz = 0, ly = 0, k = 1;
    if (s.cur === "stethoscope") {
      if (!s.down) s.drag = THREE.MathUtils.damp(s.drag, 0, 0.6, d);
      ry = (reduced ? -0.25 : Math.sin(t * 0.45) * 0.2 + s.px * 0.45) + s.drag;
      rz = reduced ? 0 : Math.sin(window.scrollY * 0.004) * 0.3;
    } else if (s.cur === "heart") {
      ry = -rel * Math.PI * 2 + s.px * 0.25;
      s.rate = THREE.MathUtils.damp(s.rate, hover ? 2.4 : 1.1, 4, d);
      s.phase += d * s.rate;
      const ph = s.phase % 1;
      const beat = Math.exp(-ph * 9) * Math.sin(Math.min(ph * 9, Math.PI)) + 0.6 * Math.exp(-Math.abs(ph - 0.28) * 22);
      k = 1 + (reduced ? 0 : 0.07 * beat);
    } else {
      ry = -0.4 - rel * Math.PI * 1.3 + s.px * 0.15;
      ly = hover ? 0.3 : 0;
      rx = -0.1;
    }
    s.ry = THREE.MathUtils.damp(s.ry, ry, 4, d);
    s.rx = THREE.MathUtils.damp(s.rx, rx, 4, d);
    s.rz = THREE.MathUtils.damp(s.rz, rz, 4, d);
    s.lift = THREE.MathUtils.damp(s.lift, ly, 5, d);
    if (spin.current) {
      spin.current.rotation.set(s.rx, s.ry, s.rz);
      spin.current.position.y = s.lift + (reduced ? 0 : Math.sin(t * 1.2) * 0.08);
      spin.current.scale.setScalar(k);
    }
    if (haloMat.current) haloMat.current.opacity = 0.55 * m;
  });

  return (
    <group ref={root}>
      <mesh position={[0, 0, -1.5]} scale={6.2}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial ref={haloMat} map={haloTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.5} />
      </mesh>
      <pointLight position={[-2.5, 1.5, -2]} intensity={40} color="#FF7A59" />
      <pointLight position={[2.5, -1.5, -2]} intensity={40} color="#2FB89B" />
      <group ref={spin}>
        <group ref={(g) => { groups.current.stethoscope = g; }}>
          <GlbOrFallback url="/models/stethoscope.glb" size={MODEL}><ProceduralStethoscope /></GlbOrFallback>
        </group>
        <group ref={(g) => { groups.current.heart = g; }} visible={false}>
          <GlbOrFallback url="/models/heart.glb" size={MODEL}><ProceduralHeart /></GlbOrFallback>
        </group>
        <group ref={(g) => { groups.current.clinic = g; }} visible={false}>
          <GlbOrFallback url="/models/clinic.glb" size={MODEL}><ProceduralClinic /></GlbOrFallback>
        </group>
      </group>
    </group>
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

export default function Scene() {
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [dpr, setDpr] = useState(1.5);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-10" aria-hidden>
      <Canvas
        dpr={[1, dpr]}
        frameloop={reduced ? "demand" : visible ? "always" : "never"}
        camera={{ position: [0, 0, 8.5], fov: 35 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
        style={{ background: "transparent", pointerEvents: "none" }}
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />
        <Kick reduced={reduced} />
        <hemisphereLight args={["#FFFFFF", "#CFE6EE", 0.9]} />
        <directionalLight position={[4, 6, 5]} intensity={1.5} />
        <pointLight position={[-4, 2, 3]} intensity={25} color="#BFE3F5" />
        <Environment frames={1} resolution={64}>
          <Lightformer form="rect" intensity={3} position={[0, 5, 4]} scale={[10, 4, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={2} position={[-5, 1, 2]} scale={[3, 6, 1]} color="#BFE3F5" />
          <Lightformer form="rect" intensity={1.5} position={[5, -1, 3]} scale={[3, 5, 1]} color="#CFF5EA" />
          <Lightformer form="ring" intensity={2} position={[0, 2, -5]} scale={6} color="#FFFFFF" />
        </Environment>
        <Traveler reduced={reduced} />
      </Canvas>
    </div>
  );
}
