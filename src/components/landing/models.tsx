"use client";

import { Component, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";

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

const chrome = { color: "#EAF1F5", metalness: 0.9, roughness: 0.15 } as const;

export function ProceduralStethoscope() {
  const g = useMemo(() => {
    const mk = (pts: number[][], r: number, seg = 120) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.5), seg, r, 32, false);
    return {
      left: mk([[-0.42, 1.55, 0], [-0.7, 1.3, 0], [-0.72, 0.7, 0], [-0.4, 0.15, 0], [0, -0.2, 0]], 0.055),
      right: mk([[0.42, 1.55, 0], [0.7, 1.3, 0], [0.72, 0.7, 0], [0.4, 0.15, 0], [0, -0.2, 0]], 0.055),
      tube: mk([[0, -0.2, 0], [0, -0.75, 0], [0.12, -1.35, 0], [0.7, -1.78, 0], [1.4, -1.45, 0], [1.6, -0.7, 0], [1.3, -0.1, 0]], 0.062, 300),
    };
  }, []);
  return (
    <group position={[-0.5, 0.05, 0]} scale={1.05}>
      <mesh geometry={g.left}><meshStandardMaterial {...chrome} /></mesh>
      <mesh geometry={g.right}><meshStandardMaterial {...chrome} /></mesh>
      <mesh geometry={g.tube}><meshStandardMaterial color={OCEAN} metalness={0.25} roughness={0.2} /></mesh>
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
            <cylinderGeometry args={[0.42, 0.42, 0.16, 96]} />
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

export function ProceduralHeart() {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -1);
    s.bezierCurveTo(-0.3, -0.7, -1.2, -0.2, -1.2, 0.45);
    s.bezierCurveTo(-1.2, 1.05, -0.5, 1.3, 0, 0.7);
    s.bezierCurveTo(0.5, 1.3, 1.2, 1.05, 1.2, 0.45);
    s.bezierCurveTo(1.2, -0.2, 0.3, -0.7, 0, -1);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.22, bevelSegments: 18, curveSegments: 80 });
    g.center();
    return g;
  }, []);
  return (
    <mesh geometry={geo} scale={0.95}>
      <meshStandardMaterial color="#FF7A59" roughness={0.18} metalness={0.2} />
    </mesh>
  );
}

