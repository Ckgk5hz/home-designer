"use client";

import { Environment, Lightformer, SoftShadows } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { daylight } from "@/lib/daylight";
import { QUALITY } from "@/lib/quality";
import { useLit } from "@/lib/useLit";
import { useStore } from "@/lib/store";

export interface Bounds {
  cx: number;
  cz: number;
  size: number;
}

/** `value`, once it has stopped changing for `ms`. */
function useSettled<T>(value: T, ms: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

/**
 * Image-based lighting built from glowing panels in a tiny offscreen scene (no HDR download):
 * the sky overhead, the sun's disc, a warm floor bounce, and lamp glow after dark. It gives every
 * glossy surface something believable to reflect and fills shadows with soft colour.
 */
function SkyEnvironment({ indoors }: { indoors: boolean }) {
  // The sun follows the slider live; the reflection map is re-baked only once the slider rests,
  // since each bake renders six cube faces and filters them.
  const hour = useSettled(useStore((s) => s.hour), 250);
  const quality = useStore((s) => s.quality);
  const lit = useLit();
  const bucket = Math.round(hour * 4) / 4;
  const d = useMemo(() => daylight(bucket), [bucket]);
  const sun = d.sunDir.clone().multiplyScalar(8);
  const q = QUALITY[quality];
  return (
    <Environment
      key={`${bucket}-${lit}-${indoors}-${q.envResolution}`}
      resolution={q.envResolution}
      frames={1}
      environmentIntensity={indoors ? 0.5 : 0.32}
    >
      <color attach="background" args={[d.sky.clone().multiplyScalar(0.35 + 0.4 * d.day)]} />
      {/* Sky dome overhead */}
      <Lightformer form="rect" intensity={0.3 + 1.6 * d.day} color={d.sky.clone().lerp(new THREE.Color("#ffffff"), 0.55)} position={[0, 7, 0]} scale={[14, 14, 1]} target={[0, 0, 0]} />
      {/* Sun disc */}
      {d.sunIntensity > 0 && <Lightformer form="circle" intensity={1 + 2 * d.sunIntensity} color={d.sunColor} position={sun.toArray()} scale={0.8} target={[0, 0, 0]} />}
      {/* Horizon band for long reflections on floors and glass */}
      <Lightformer form="ring" intensity={0.4 + 0.8 * d.day} color={d.sky.clone().lerp(new THREE.Color("#ffffff"), 0.5)} position={[0, 0.5, 0]} rotation-x={Math.PI / 2} scale={12} />
      {/* Warm bounce off the floor */}
      <Lightformer form="rect" intensity={0.25 + 0.35 * d.day} color="#d8c2a4" position={[0, -5, 0]} scale={[14, 14, 1]} target={[0, 0, 0]} />
      {/* Lamps after dark */}
      {lit && (
        <>
          <Lightformer form="circle" intensity={2.2} color="#ffc778" position={[3, 2.5, 2]} scale={1.2} target={[0, 0, 0]} />
          <Lightformer form="circle" intensity={1.6} color="#ffd9a0" position={[-3, 2.6, -2]} scale={1} target={[0, 0, 0]} />
        </>
      )}
    </Environment>
  );
}

/** Sun, sky and ambient light for the chosen time of day. */
export function SceneLighting({ bounds, indoors }: { bounds: Bounds; indoors: boolean }) {
  const hour = useStore((s) => s.hour);
  const quality = useStore((s) => s.quality);
  const q = QUALITY[quality];
  const d = useMemo(() => daylight(hour), [hour]);
  const target = useMemo(() => new THREE.Object3D(), []);
  const sunPos = d.sunDir.clone().multiplyScalar(30).add(new THREE.Vector3(bounds.cx, 0, bounds.cz));
  const half = Math.max(8, bounds.size * 0.75);
  return (
    <>
      <color attach="background" args={[d.sky]} />
      <hemisphereLight args={[d.sky.clone().lerp(new THREE.Color("#ffffff"), 0.8), d.ground, d.ambient * (indoors ? 0.8 : 0.35)]} />
      <primitive object={target} position={[bounds.cx, 0, bounds.cz]} />
      {d.sunIntensity > 0 && (
        <directionalLight
          key={q.shadowMap}
          position={sunPos.toArray()}
          target={target}
          color={d.sunColor}
          intensity={d.sunIntensity * 1.9}
          castShadow
          shadow-mapSize={[q.shadowMap, q.shadowMap]}
          shadow-camera-left={-half}
          shadow-camera-right={half}
          shadow-camera-top={half}
          shadow-camera-bottom={-half}
          shadow-camera-near={5}
          shadow-camera-far={70}
          shadow-bias={-0.0002}
          shadow-normalBias={0.025}
        />
      )}
      <SkyEnvironment indoors={indoors} />
      {q.softShadows && <SoftShadows size={18} samples={12} focus={0.6} />}
    </>
  );
}

/**
 * Renderer housekeeping. Shadow maps are redrawn once per frame rather than on every render call:
 * ambient occlusion re-renders the scene several times a frame, which would otherwise redraw the
 * shadows each time (slow) and leave them holding only the last pass's objects (wrong).
 */
function RendererSetup() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 1;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => void (gl.shadowMap.autoUpdate = true);
  }, [gl]);
  useFrame(() => void (gl.shadowMap.needsUpdate = true));
  return null;
}

/**
 * Ambient occlusion darkens creases where furniture meets the floor and walls meet each other,
 * bloom lets lamps glow, Khronos PBR Neutral tone mapping keeps paint swatches true to colour,
 * SMAA smooths edges and a light vignette frames the view.
 */
export function PostEffects({ walk }: { walk: boolean }) {
  const quality = useStore((s) => s.quality);
  const lit = useLit();
  const q = QUALITY[quality];
  if (!q.post)
    return <RendererSetup />;
  return (
    <>
      <RendererSetup />
      <EffectComposer multisampling={0} enableNormalPass={false}>


        <N8AO
          ref={(pass) => {
            // N8AO gamma-encodes its output by default, but tone mapping still follows here and
            // expects linear light.
            if (pass) pass.configuration.gammaCorrection = false;
          }}
          enabled={q.ao}
          halfRes={q.aoHalfRes}
          quality={q.aoHalfRes ? "medium" : "high"}
          aoRadius={walk ? 0.6 : 0.5}
          distanceFalloff={walk ? 0.5 : 0.6}
          intensity={walk ? 2 : 2.2}
          depthAwareUpsampling
          color="black"
        />
        <Bloom mipmapBlur luminanceThreshold={lit ? 0.95 : 1.2} luminanceSmoothing={0.2} intensity={q.bloom ? (lit ? 0.7 : 0.3) : 0} radius={0.7} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />


        <Vignette eskil={false} offset={0.3} darkness={walk ? 0.45 : 0.25} />
        <SMAA />
      </EffectComposer>
    </>
  );
}
