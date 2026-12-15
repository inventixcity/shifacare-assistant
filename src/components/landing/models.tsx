"use client";

import { Component, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import * as THREE from "three";
import { RoundedBox, useGLTF } from "@react-three/drei";

const OCEAN = "#1D6FB8";
const MINT = "#34B39A";

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  render() {
    return this.state.err ? this.props.fallback : this.props.children;
  }
}

function Glb({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => {
    const c = scene.clone(true);
    const box = new THREE.Box3().setFromObject(c);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const k = 2.6 / Math.max(size.x, size.y, size.z || 1);
    const g = new THREE.Group();
    c.position.sub(center);
    g.add(c);
    g.scale.setScalar(k);
    return g;
  }, [scene]);
  return <primitive object={obj} />;
}

/** Uses /models/<name>.glb when it exists, otherwise the procedural fallback. */
export function GlbOrFallback({ url, children }: { url: string; children: ReactNode }) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(url, { method: "HEAD" })
      .then((r) => {
        const type = r.headers.get("content-type") ?? "";
        if (alive && r.ok && !type.includes("text/html")) setOk(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [url]);
  if (!ok) return <>{children}</>;
  return (
    <Boundary fallback={<>{children}</>}>
      <Suspense fallback={<>{children}</>}>
        <Glb url={url} />
      </Suspense>
    </Boundary>
  );
}

const chrome = { color: "#E9F0F4", metalness: 0.85, roughness: 0.18 } as const;

export function ProceduralStethoscope() {
  const g = useMemo(() => {
    const mk = (pts: number[][], r: number, seg = 120) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.5), seg, r, 20, false);
    return {
      left: mk([[-0.42, 1.55, 0], [-0.7, 1.3, 0], [-0.72, 0.7, 0], [-0.4, 0.15, 0], [0, -0.2, 0]], 0.055),
      right: mk([[0.42, 1.55, 0], [0.7, 1.3, 0], [0.72, 0.7, 0], [0.4, 0.15, 0], [0, -0.2, 0]], 0.055),
      tube: mk([[0, -0.2, 0], [0, -0.75, 0], [0.12, -1.35, 0], [0.7, -1.78, 0], [1.4, -1.45, 0], [1.6, -0.7, 0], [1.3, -0.1, 0]], 0.062, 160),
    };
  }, []);
  return (
    <group position={[-0.5, 0.05, 0]} scale={1.05}>
      <mesh geometry={g.left}><meshStandardMaterial {...chrome} /></mesh>
      <mesh geometry={g.right}><meshStandardMaterial {...chrome} /></mesh>
      <mesh geometry={g.tube}><meshStandardMaterial color={OCEAN} metalness={0.15} roughness={0.35} /></mesh>
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 1.57, 0]}>
          <sphereGeometry args={[0.1, 32, 24]} />
          <meshStandardMaterial color={MINT} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, -0.2, 0]}>
        <sphereGeometry args={[0.1, 32, 24]} />
        <meshStandardMaterial {...chrome} />
      </mesh>
      <group position={[1.3, -0.1, 0]}>
        <mesh position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 0.4, 24]} />
          <meshStandardMaterial {...chrome} />
        </mesh>
        <group rotation={[Math.PI / 2, 0, 0]} position={[0, -0.18, 0]}>
          <mesh>
            <cylinderGeometry args={[0.42, 0.42, 0.16, 64]} />
            <meshStandardMaterial {...chrome} />
          </mesh>
          <mesh position={[0, 0.085, 0]}>
            <cylinderGeometry args={[0.33, 0.33, 0.03, 64]} />
            <meshStandardMaterial color="#F7FBFB" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.085, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.03, 64]} />
            <meshStandardMaterial color={MINT} roughness={0.4} />
          </mesh>
        </group>
        <mesh position={[0, -0.18, 0.1]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.38, 0.045, 24, 64]} />
          <meshStandardMaterial color={MINT} metalness={0.5} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

export function ProceduralCalendar() {
  const cells = useMemo(() => Array.from({ length: 20 }, (_, i) => i), []);
  return (
    <group>
      <RoundedBox args={[2.2, 2.4, 0.3]} radius={0.12} smoothness={4}>
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
      </RoundedBox>
      <RoundedBox args={[2.2, 0.62, 0.34]} radius={0.12} smoothness={4} position={[0, 0.89, 0]}>
        <meshStandardMaterial color={MINT} roughness={0.3} />
      </RoundedBox>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 1.25, 0.05]}>
          <cylinderGeometry args={[0.07, 0.07, 0.4, 16]} />
          <meshStandardMaterial {...chrome} />
        </mesh>
      ))}
      {cells.map((i) => {
        const c = i % 5;
        const r = Math.floor(i / 5);
        const today = i === 7;
        return (
          <mesh key={i} position={[-0.8 + c * 0.4, 0.28 - r * 0.38, 0.17]}>
            <boxGeometry args={[today ? 0.3 : 0.24, today ? 0.3 : 0.24, 0.04]} />
            <meshStandardMaterial color={today ? OCEAN : "#D5E4EA"} roughness={0.4} />
          </mesh>
        );
      })}
    </group>
  );
}

export function ProceduralPill() {
  return (
    <group rotation={[0, 0, Math.PI / 5]}>
      {[
        { x: -0.45, c: OCEAN },
        { x: 0.45, c: "#FFFFFF" },
      ].map(({ x, c }) => (
        <group key={x}>
          <mesh position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.5, 0.5, 0.9, 48]} />
            <meshStandardMaterial color={c} roughness={0.2} metalness={0.1} />
          </mesh>
          <mesh position={[x * 2, 0, 0]}>
            <sphereGeometry args={[0.5, 48, 32]} />
            <meshStandardMaterial color={c} roughness={0.2} metalness={0.1} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.505, 0.505, 0.04, 48]} />
        <meshStandardMaterial color={MINT} />
      </mesh>
    </group>
  );
}

export function ProceduralHeart() {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -1);
    s.bezierCurveTo(-0.3, -0.7, -1.2, -0.2, -1.2, 0.45);
    s.bezierCurveTo(-1.2, 1.05, -0.5, 1.3, 0, 0.7);
    s.bezierCurveTo(0.5, 1.3, 1.2, 1.05, 1.2, 0.45);
    s.bezierCurveTo(1.2, -0.2, 0.3, -0.7, 0, -1);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.22, bevelSegments: 10, curveSegments: 32 });
    g.center();
    return g;
  }, []);
  return (
    <mesh geometry={geo} scale={0.95}>
      <meshStandardMaterial color="#FF7A59" roughness={0.28} metalness={0.1} />
    </mesh>
  );
}

export function ProceduralClinic() {
  return (
    <group>
      <RoundedBox args={[2.4, 1.5, 1.4]} radius={0.08} smoothness={4} position={[0, -0.25, 0]}>
        <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[2.6, 0.2, 1.6]} radius={0.06} smoothness={4} position={[0, 0.6, 0]}>
        <meshStandardMaterial color={OCEAN} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.2, 0.71]}>
        <boxGeometry args={[0.7, 0.2, 0.04]} />
        <meshStandardMaterial color={MINT} />
      </mesh>
      <mesh position={[0, 0.2, 0.71]}>
        <boxGeometry args={[0.2, 0.7, 0.04]} />
        <meshStandardMaterial color={MINT} />
      </mesh>
      <mesh position={[0, -0.7, 0.71]}>
        <boxGeometry args={[0.5, 0.6, 0.04]} />
        <meshStandardMaterial color="#BFE3F5" roughness={0.1} metalness={0.2} />
      </mesh>
      {[-0.85, 0.85].map((x) => (
        <mesh key={x} position={[x, -0.3, 0.71]}>
          <boxGeometry args={[0.4, 0.4, 0.04]} />
          <meshStandardMaterial color="#BFE3F5" roughness={0.1} metalness={0.2} />
        </mesh>
      ))}
    </group>
  );
}
