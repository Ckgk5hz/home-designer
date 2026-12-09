"use client";

import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useMemo } from "react";
import { furnitureById } from "@/lib/furniture";
import type { Item } from "@/lib/types";
import { ItemModel } from "./Models";
import { PostEffects } from "./Rendering";

/**
 * A product-page 3D viewer, the kind furniture stores use: one piece on a studio floor, lit by
 * softboxes, with soft contact shadows. Drag to turn it, scroll to zoom.
 */
export default function ProductViewer({ defId }: { defId: string }) {
  const def = furnitureById(defId)!;
  const item: Item = useMemo(
    () => ({ id: `showroom-${def.id}`, defId: def.id, name: def.name, x: 0, y: 0, rot: 0, elevation: 0, w: def.w, d: def.d, h: def.h, parts: def.parts }),
    [def],
  );
  const size = Math.max(def.w, def.d, def.h, 0.5);
  const midY = def.mount === "ceiling" ? 0 : def.h / 2;
  const dist = size * 1.9 + 0.6;
  const y0 = def.mount === "ceiling" ? -def.h - 0.3 : 0;
  return (
    <Canvas
      frameloop="demand"
      shadows
      dpr={[1, 2]}
      camera={{ position: [dist * 0.75, midY + size * 0.55, dist], fov: 32, near: 0.02, far: 100 }}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
    >
      <color attach="background" args={["#f3efe8"]} />
      <Suspense fallback={null}>
        <Environment resolution={256} frames={1}>
          {/* A studio: a big key softbox, a fill card, a rim strip and a warm floor bounce. */}
          <Lightformer form="rect" intensity={3} position={[3, 4, 3]} scale={[4, 3, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={1.2} position={[-4, 2, 1]} scale={[3, 3, 1]} target={[0, 0, 0]} color="#fff4e6" />
          <Lightformer form="rect" intensity={2} position={[0, 3, -4]} scale={[6, 1, 1]} target={[0, 0, 0]} />
          <Lightformer form="ring" intensity={0.6} position={[0, -2, 0]} scale={8} rotation-x={Math.PI / 2} color="#e8dccb" />
        </Environment>
      </Suspense>
      <hemisphereLight args={["#ffffff", "#d8cbb8", 0.5]} />
      <directionalLight
        position={[3, 6, 4]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
      />
      <group position={[0, y0, 0]}>
        <ItemModel it={item} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[0, y0 - 0.001, 0]} receiveShadow>
        <circleGeometry args={[size * 3, 64]} />
        <shadowMaterial opacity={0.18} />
      </mesh>
      <ContactShadows position={[0, y0, 0]} scale={size * 3} opacity={0.45} blur={2.2} far={size} frames={1} />
      <OrbitControls target={[0, y0 + midY, 0]} makeDefault minDistance={size * 0.6} maxDistance={size * 6} maxPolarAngle={Math.PI / 2.05} enablePan={false} />
      <PostEffects walk={false} />
    </Canvas>
  );
}
