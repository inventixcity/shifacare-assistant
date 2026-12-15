"use client";

import { Center, PresentationControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Component, type ReactNode, Suspense, useRef, useState } from "react";
import type { Group, PointLight } from "three";
import { Box3, MathUtils, Vector3 } from "three";

useGLTF.preload("/models/heart.glb");

function Heart({ hovered }: { hovered: boolean }) {
  const { scene } = useGLTF("/models/heart.glb");
  const follow = useRef<Group>(null);
  const beat = useRef<Group>(null);
  const rim = useRef<PointLight>(null);
  const fit = useRef(1);
  if (fit.current === 1) {
    const size = new Box3().setFromObject(scene).getSize(new Vector3());
    const m = Math.max(size.x, size.y, size.z) || 1;
    fit.current = 2.6 / m;
  }
  const appear = useRef(0);

  useFrame((state, dt) => {
    appear.current = MathUtils.damp(appear.current, 1, 2.5, dt);
    const t = state.clock.elapsedTime;
    if (follow.current) {
      follow.current.rotation.y = MathUtils.damp(follow.current.rotation.y, state.pointer.x * 0.7, 4, dt);
      follow.current.rotation.x = MathUtils.damp(follow.current.rotation.x, -state.pointer.y * 0.4, 4, dt);
      follow.current.position.y = Math.sin(t * 0.9) * 0.08;
    }
    if (beat.current) {
      const pulse = hovered ? 1 + Math.pow(Math.max(0, Math.sin(t * 5)), 6) * 0.06 : 1;
      const s = (0.85 + 0.15 * appear.current) * pulse;
      beat.current.scale.setScalar(s);
    }
    if (rim.current) rim.current.intensity = MathUtils.damp(rim.current.intensity, hovered ? 30 : 8, 4, dt);
  });

  return (
    <>
      <pointLight ref={rim} position={[-3, 2, 3]} color="#2fb89b" intensity={8} />
      <pointLight position={[3, -1, 3]} color="#1d6fb8" intensity={10} />
      <PresentationControls global snap rotation={[0, 0, 0]} polar={[-0.4, 0.4]} azimuth={[-0.9, 0.9]}>
        <group ref={follow}>
          <group ref={beat}>
            <Center>
              <group scale={fit.current}>
                <primitive object={scene} />
              </group>
            </Center>
          </group>
        </group>
      </PresentationControls>
    </>
  );
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function LoginScene() {
  const [hovered, setHovered] = useState(false);
  return (
    <Boundary>
      <div
        className="absolute inset-0"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <Canvas dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }} camera={{ position: [0, 0, 6], fov: 38 }}>
          <ambientLight intensity={1.1} />
          <hemisphereLight args={["#ffffff", "#cfe3ea", 1.2]} />
          <directionalLight position={[2, 4, 4]} intensity={2.2} />
          <directionalLight position={[-3, -2, 2]} intensity={0.8} color="#ffd9cc" />
          <Suspense fallback={null}>
            <Heart hovered={hovered} />
          </Suspense>
        </Canvas>
      </div>
    </Boundary>
  );
}
