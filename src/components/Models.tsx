"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { floorTexture } from "@/lib/textures";
import { useImageTexture } from "@/lib/useImageTexture";
import { useLit } from "@/lib/useLit";
import type { Item, PartMaterial } from "@/lib/types";

const texCache = new Map<string, THREE.CanvasTexture>();

function partTexture(p: PartMaterial): THREE.Texture | null {
  let key: string;
  let make: () => HTMLCanvasElement;
  if (p.kind === "wood") {
    key = `wood:${p.color}`;
    make = () => floorTexture({ material: "wood", color: p.color, color2: p.color, grout: "#000", size: 0.06, layout: "grid" }).canvas;
  } else if (p.kind === "marble") {
    key = `marble:${p.color}`;
    make = () => floorTexture({ material: "marble", color: p.color, color2: p.color, grout: p.color, size: 0.8, layout: "grid" }).canvas;
  } else if (p.kind === "cane") {
    key = `cane:${p.color}`;
    make = () => floorTexture({ material: "tile", color: p.color, color2: shadeHex(p.color, -0.18), grout: shadeHex(p.color, -0.35), size: 0.05, layout: "checker" }).canvas;
  } else return null;
  let t = texCache.get(key);
  if (!t) {
    t = new THREE.CanvasTexture(make());
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    texCache.set(key, t);
  }
  return t;
}

function shadeHex(hex: string, amt: number) {
  const c = new THREE.Color(hex);
  if (amt < 0) c.lerp(new THREE.Color("#000000"), -amt);
  else c.lerp(new THREE.Color("#ffffff"), amt);
  return `#${c.getHexString()}`;
}

/** A material for one part of a piece of furniture. `tint` lightens (+) or darkens (-) it. */
export function M({ p, tint = 0, glow: glowProp = false }: { p: PartMaterial; tint?: number; glow?: boolean }) {
  const lit = useLit();
  const glow = glowProp && lit;
  const print = useImageTexture(p.imageId, true);
  const printMap = useMemo(() => {
    if (!print) return null;
    const t = print.clone();
    const k = 1 / (p.imageScale ?? 0.5);
    t.repeat.set(k, k);
    t.needsUpdate = true;
    return t;
  }, [print, p.imageScale]);
  const color = tint ? shadeHex(p.color, tint) : p.color;
  const map = partTexture(p);
  if (printMap)
    return p.kind === "velvet" ? (
      <meshPhysicalMaterial key={printMap.uuid} map={printMap} color={tint ? shadeHex("#ffffff", tint) : "#ffffff"} roughness={0.85} sheen={1} sheenRoughness={0.4} />
    ) : (
      <meshStandardMaterial key={printMap.uuid} map={printMap} color={tint ? shadeHex("#ffffff", tint) : "#ffffff"} roughness={p.kind === "leather" ? 0.45 : 0.95} />
    );
  switch (p.kind) {
    case "velvet":
      return <meshPhysicalMaterial color={color} roughness={0.85} sheen={1} sheenColor={shadeHex(p.color, 0.35)} sheenRoughness={0.4} />;
    case "fabric":
      return <meshStandardMaterial color={color} roughness={1} emissive={glow ? "#ffd27a" : "#000"} emissiveIntensity={glow ? 1.1 : 0} />;
    case "leather":
      return <meshStandardMaterial color={color} roughness={0.45} />;
    case "wood":
      return <meshStandardMaterial map={map} color={tint ? color : "#ffffff"} roughness={0.6} />;
    case "marble":
      return <meshStandardMaterial map={map} roughness={0.18} />;
    case "cane":
      return <meshStandardMaterial map={map} roughness={0.8} />;
    case "metal":
      return <meshStandardMaterial color={color} metalness={0.85} roughness={0.32} />;
    case "brass":
      return <meshStandardMaterial color={color} metalness={0.9} roughness={0.25} />;
    case "glass":
      return (
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={glow ? 0.9 : 0.3}
          roughness={0.05}
          emissive={glow ? color : "#000"}
          emissiveIntensity={glow ? 1.6 : 0}
        />
      );
    case "lacquer":
      return <meshStandardMaterial color={color} roughness={0.28} />;
    case "ceramic":
      return <meshStandardMaterial color={color} roughness={0.15} />;
    case "plant":
      return <meshStandardMaterial color={color} roughness={0.8} />;
  }
}

type V3 = [number, number, number];

function B({ p, s, m, tint, rot }: { p: V3; s: V3; m: PartMaterial; tint?: number; rot?: V3 }) {
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow>
      <boxGeometry args={s} />
      <M p={m} tint={tint} />
    </mesh>
  );
}

function C({ p, r, h, m, r2, rot, seg = 24, tint, glow }: { p: V3; r: number; h: number; m: PartMaterial; r2?: number; rot?: V3; seg?: number; tint?: number; glow?: boolean }) {
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow>
      <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
      <M p={m} tint={tint} glow={glow} />
    </mesh>
  );
}

function S({ p, r, m, scale, tint, glow }: { p: V3; r: number; m: PartMaterial; scale?: V3; tint?: number; glow?: boolean }) {
  return (
    <mesh position={p} scale={scale} castShadow receiveShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <M p={m} tint={tint} glow={glow} />
    </mesh>
  );
}

const ROUND: V3 = [0, 0, Math.PI / 2];
const ALONG_Z: V3 = [Math.PI / 2, 0, 0];

function Legs({ W, D, h, m, inset = 0.06, r = 0.025, round = false }: { W: number; D: number; h: number; m: PartMaterial; inset?: number; r?: number; round?: boolean }) {
  const xs = [-W / 2 + inset, W / 2 - inset];
  const zs = [-D / 2 + inset, D / 2 - inset];
  return (
    <>
      {xs.flatMap((x) =>
        zs.map((z) =>
          round ? <C key={`${x}${z}`} p={[x, h / 2, z]} r={r} r2={r * 0.8} h={h} m={m} seg={10} /> : <B key={`${x}${z}`} p={[x, h / 2, z]} s={[r * 2, h, r * 2]} m={m} />,
        ),
      )}
    </>
  );
}

function Sofa({ it, seats }: { it: Item; seats: number }) {
  const { w: W, d: D, h: H } = it;
  const { body, cushions, legs } = it.parts;
  const arm = 0.16;
  const legH = 0.1;
  const baseTop = 0.42;
  const inner = W - arm * 2;
  const cw = inner / seats;
  return (
    <group>
      <Legs W={W} D={D} h={legH} m={legs} r={0.03} round />
      <B p={[0, (legH + baseTop) / 2, 0]} s={[W, baseTop - legH, D]} m={body} />
      <B p={[0, (baseTop + H) / 2, -D / 2 + 0.1]} s={[W, H - baseTop, 0.2]} m={body} />
      {[-1, 1].map((sx) => (
        <B key={sx} p={[sx * (W / 2 - arm / 2), (baseTop + 0.64) / 2, 0.02]} s={[arm, 0.64 - baseTop, D - 0.04]} m={body} />
      ))}
      {Array.from({ length: seats }).map((_, i) => {
        const x = -inner / 2 + cw * (i + 0.5);
        return (
          <group key={i}>
            <B p={[x, baseTop + 0.06, 0.08]} s={[cw - 0.02, 0.12, D - 0.3]} m={cushions} />
            <B p={[x, baseTop + 0.28, -D / 2 + 0.27]} s={[cw - 0.03, 0.42, 0.14]} m={cushions} rot={[-0.12, 0, 0]} />
          </group>
        );
      })}
    </group>
  );
}

function LSofa({ it }: { it: Item }) {
  const { w: W, d: D } = it;
  const mainD = 0.92;
  const chaiseW = 0.95;
  const main: Item = { ...it, d: mainD };
  const { body, cushions } = it.parts;
  return (
    <group>
      <group position={[0, 0, -D / 2 + mainD / 2]}>
        <Sofa it={main} seats={3} />
      </group>
      <B p={[W / 2 - chaiseW / 2, 0.26, mainD / 2 - D / 2 + (D - mainD) / 2 + 0.0]} s={[chaiseW, 0.32, D - mainD]} m={body} />
      <B p={[W / 2 - chaiseW / 2 - 0.04, 0.48, -D / 2 + mainD + (D - mainD) / 2 - 0.02]} s={[chaiseW - 0.2, 0.12, D - mainD - 0.04]} m={cushions} />
    </group>
  );
}

function Table({ it, round = false }: { it: Item; round?: boolean }) {
  const { w: W, d: D, h: H } = it;
  const { top, legs } = it.parts;
  if (round)
    return (
      <group>
        <C p={[0, H - 0.02, 0]} r={W / 2} h={0.04} m={top} seg={40} />
        <C p={[0, (H - 0.04) / 2, 0]} r={0.05} h={H - 0.04} m={legs} />
        <C p={[0, 0.015, 0]} r={W * 0.25} h={0.03} m={legs} />
      </group>
    );
  return (
    <group>
      <B p={[0, H - 0.02, 0]} s={[W, 0.04, D]} m={top} />
      <Legs W={W} D={D} h={H - 0.04} m={legs} inset={0.07} r={0.025} />
    </group>
  );
}

function Cabinet({ it, body, handles, drawers = 3 }: { it: Item; body: PartMaterial; handles?: PartMaterial; drawers?: number }) {
  const { w: W, d: D, h: H } = it;
  const legH = 0.06;
  const dh = (H - legH) / drawers;
  return (
    <group>
      <B p={[0, legH + (H - legH) / 2, 0]} s={[W, H - legH, D]} m={body} />
      <Legs W={W} D={D} h={legH} m={body} r={0.02} inset={0.04} />
      {Array.from({ length: drawers }).map((_, i) => (
        <group key={i}>
          {i > 0 && <B p={[0, legH + dh * i, D / 2 + 0.001]} s={[W - 0.04, 0.008, 0.004]} m={body} tint={-0.35} />}
          {handles && <B p={[0, legH + dh * (i + 0.5), D / 2 + 0.012]} s={[Math.min(0.18, W * 0.2), 0.015, 0.02]} m={handles} />}
        </group>
      ))}
    </group>
  );
}

function Wardrobe({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body, handles } = it.parts;
  const doors = Math.max(2, Math.round(W / 0.5));
  const dw = W / doors;
  return (
    <group>
      <B p={[0, H / 2, 0]} s={[W, H, D]} m={body} />
      {Array.from({ length: doors - 1 }).map((_, i) => (
        <B key={i} p={[-W / 2 + dw * (i + 1), H / 2, D / 2 + 0.001]} s={[0.008, H - 0.06, 0.004]} m={body} tint={-0.35} />
      ))}
      {Array.from({ length: doors }).map((_, i) => {
        const side = i % 2 === 0 ? 1 : -1;
        return <B key={i} p={[-W / 2 + dw * (i + 0.5) + side * (dw / 2 - 0.05), H * 0.5, D / 2 + 0.015]} s={[0.02, 0.3, 0.02]} m={handles} />;
      })}
    </group>
  );
}

function Bed({ it, pillows }: { it: Item; pillows: number }) {
  const { w: W, d: D, h: H } = it;
  const { frame, headboard, sheet, pillows: pm, throw: th } = it.parts;
  const baseH = 0.32;
  const mat = 0.22;
  return (
    <group>
      <B p={[0, baseH / 2 + 0.04, 0]} s={[W, baseH - 0.08 + 0.08, D]} m={frame} />
      <Legs W={W} D={D} h={0.06} m={frame} inset={0.05} r={0.03} />
      <B p={[0, H / 2, -D / 2 + 0.05]} s={[W + 0.06, H, 0.1]} m={headboard} />
      <B p={[0, baseH + mat / 2, 0.03]} s={[W - 0.06, mat, D - 0.16]} m={sheet} />
      {Array.from({ length: pillows }).map((_, i) => {
        const pw = (W - 0.2) / pillows;
        return <B key={i} p={[-W / 2 + 0.1 + pw * (i + 0.5), baseH + mat + 0.07, -D / 2 + 0.38]} s={[pw - 0.06, 0.14, 0.42]} m={pm} rot={[-0.2, 0, 0]} />;
      })}
      <B p={[0, baseH + mat + 0.012, D / 2 - D * 0.22]} s={[W - 0.02, 0.025, D * 0.42]} m={th} />
      <B p={[0, baseH + mat / 2 + 0.01, D / 2 - 0.06]} s={[W - 0.02, mat + 0.02, 0.025]} m={th} />
    </group>
  );
}

function Jhoola({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { seat, chains, cushions } = it.parts;
  const y = 0.45;
  return (
    <group>
      <B p={[0, y, 0]} s={[W, 0.06, D]} m={seat} />
      <B p={[0, y - 0.06, D / 2 - 0.02]} s={[W, 0.08, 0.04]} m={seat} tint={-0.1} />
      <B p={[0, y - 0.06, -D / 2 + 0.02]} s={[W, 0.08, 0.04]} m={seat} tint={-0.1} />
      {[-1, 1].map((sx) => (
        <B key={sx} p={[sx * (W / 2 - 0.02), y + 0.12, 0]} s={[0.04, 0.2, D]} m={seat} tint={-0.05} />
      ))}
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => {
        const x0 = sx * (W / 2 - 0.05);
        const z0 = sz * (D / 2 - 0.05);
        const x1 = sx * (W / 2 - 0.15);
        const len = H - y;
        const tilt = Math.atan2(x0 - x1, len);
        return <C key={`${sx}${sz}`} p={[(x0 + x1) / 2, y + len / 2, z0 * 0.6]} r={0.012} h={len} m={chains} rot={[sz * -0.04, 0, tilt]} seg={6} />;
      })}
      <B p={[0, y + 0.07, 0]} s={[W - 0.12, 0.08, D - 0.08]} m={cushions} />
      {[-1, 1].map((sx) => (
        <C key={sx} p={[sx * (W / 2 - 0.16), y + 0.2, 0]} r={0.09} h={D - 0.12} m={cushions} rot={ALONG_Z} tint={0.15} />
      ))}
    </group>
  );
}

function Diwan({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, mattress, bolsters } = it.parts;
  return (
    <group>
      <B p={[0, (H - 0.15) / 2 + 0.06, 0]} s={[W, H - 0.15 - 0.06 + 0.02, D]} m={frame} />
      <Legs W={W} D={D} h={0.08} m={frame} r={0.04} round />
      <B p={[0, H - 0.06, 0]} s={[W - 0.04, 0.12, D - 0.04]} m={mattress} />
      {[-1, 1].map((sx) => (
        <C key={sx} p={[sx * (W / 2 - 0.13), H + 0.1, 0.02]} r={0.11} h={D - 0.2} m={bolsters} rot={ALONG_Z} />
      ))}
      {[-0.45, 0, 0.45].map((x) => (
        <B key={x} p={[x, H + 0.18, -D / 2 + 0.12]} s={[0.42, 0.42, 0.12]} m={bolsters} tint={-0.15} rot={[-0.18, 0, 0]} />
      ))}
    </group>
  );
}

function Gaddi({ it }: { it: Item }) {
  const { w: W, d: D } = it;
  const { mattress, bolsters, cushions } = it.parts;
  return (
    <group>
      <B p={[0, 0.07, 0]} s={[W, 0.14, D]} m={mattress} />
      <C p={[0, 0.27, -D / 2 + 0.16]} r={0.13} h={W - 0.1} m={bolsters} rot={ROUND} />
      {[-0.55, 0, 0.55].map((x) => (
        <B key={x} p={[x, 0.33, -D / 2 + 0.36]} s={[0.42, 0.4, 0.12]} m={cushions} rot={[-0.25, 0, 0]} />
      ))}
    </group>
  );
}

function Mandir({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, accents } = it.parts;
  const baseH = 0.7;
  const shrineH = H - baseH - 0.28;
  return (
    <group>
      <Cabinet it={{ ...it, h: baseH }} body={frame} handles={accents} drawers={2} />
      <B p={[0, baseH + 0.02, 0]} s={[W + 0.04, 0.04, D + 0.04]} m={frame} tint={-0.08} />
      <B p={[0, baseH + shrineH / 2, -D / 2 + 0.02]} s={[W, shrineH, 0.04]} m={frame} tint={0.08} />
      {[-1, 1].map((sx) => (
        <C key={sx} p={[sx * (W / 2 - 0.06), baseH + shrineH / 2, D / 2 - 0.06]} r={0.035} h={shrineH} m={accents} />
      ))}
      <B p={[0, baseH + shrineH + 0.03, 0]} s={[W, 0.06, D]} m={frame} />
      <mesh position={[0, baseH + shrineH + 0.06, 0]} castShadow>
        <sphereGeometry args={[Math.min(W, D) * 0.45, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <M p={frame} />
      </mesh>
      <C p={[0, H - 0.04, 0]} r={0.01} r2={0.03} h={0.1} m={accents} />
      <S p={[0, baseH + 0.14, 0]} r={0.08} m={accents} scale={[1, 1.3, 1]} />
      <C p={[-0.2, baseH + 0.06, 0.08]} r={0.03} r2={0.04} h={0.04} m={accents} glow />
      <C p={[0.2, baseH + 0.06, 0.08]} r={0.03} r2={0.04} h={0.04} m={accents} glow />
    </group>
  );
}

function Fan({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { blades, body } = it.parts;
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 2.5;
  });
  return (
    <group>
      <C p={[0, H / 2 + 0.06, 0]} r={0.015} h={H - 0.12} m={body} seg={8} />
      <C p={[0, H - 0.02, 0]} r={0.07} h={0.04} m={body} />
      <group ref={spin} position={[0, 0.08, 0]}>
        <C p={[0, 0, 0]} r={0.11} r2={0.09} h={0.12} m={body} />
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <B p={[W / 4 + 0.06, 0, 0]} s={[W / 2 - 0.1, 0.012, 0.12]} m={blades} rot={[0.12, 0, 0]} />
          </group>
        ))}
      </group>
    </group>
  );
}

function Chair({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, seat } = it.parts;
  const sh = 0.46;
  return (
    <group>
      <Legs W={W} D={D} h={sh - 0.04} m={frame} inset={0.03} r={0.018} />
      <B p={[0, sh - 0.02, 0.01]} s={[W, 0.06, D - 0.02]} m={seat} />
      {[-1, 1].map((sx) => (
        <B key={sx} p={[sx * (W / 2 - 0.03), (sh + H) / 2, -D / 2 + 0.03]} s={[0.035, H - sh, 0.035]} m={frame} />
      ))}
      <B p={[0, H - 0.08, -D / 2 + 0.03]} s={[W - 0.02, 0.14, 0.025]} m={frame} />
    </group>
  );
}

function OfficeChair({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { seat, base } = it.parts;
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
          <B p={[W * 0.2, 0.05, 0]} s={[W * 0.4, 0.03, 0.04]} m={base} />
          <S p={[W * 0.4, 0.03, 0]} r={0.03} m={base} />
        </group>
      ))}
      <C p={[0, 0.25, 0]} r={0.025} h={0.4} m={base} />
      <B p={[0, 0.48, 0]} s={[W * 0.85, 0.08, D * 0.8]} m={seat} />
      <B p={[0, 0.78, -D * 0.38]} s={[W * 0.8, H - 0.6, 0.06]} m={seat} rot={[-0.1, 0, 0]} />
    </group>
  );
}

function Bookshelf({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, books } = it.parts;
  const shelves = 5;
  const sh = H / shelves;
  const bookSet = useMemo(() => {
    const out: { x: number; w: number; h: number; tint: number; shelf: number }[] = [];
    let seed = 3;
    const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let s = 0; s < shelves; s++) {
      let x = -W / 2 + 0.04;
      while (x < W / 2 - 0.12) {
        const bw = 0.025 + r() * 0.04;
        if (r() < 0.12) {
          x += 0.08;
          continue;
        }
        out.push({ x: x + bw / 2, w: bw, h: sh * (0.55 + r() * 0.3), tint: (r() - 0.5) * 0.6, shelf: s });
        x += bw + 0.003;
      }
    }
    return out;
  }, [W, sh]);
  return (
    <group>
      {[-1, 1].map((sx) => (
        <B key={sx} p={[sx * (W / 2 - 0.015), H / 2, 0]} s={[0.03, H, D]} m={frame} />
      ))}
      <B p={[0, H / 2, -D / 2 + 0.005]} s={[W, H, 0.01]} m={frame} tint={-0.1} />
      {Array.from({ length: shelves + 1 }).map((_, i) => (
        <B key={i} p={[0, Math.min(i * sh, H - 0.01) + 0.01, 0]} s={[W, 0.025, D]} m={frame} />
      ))}
      {bookSet.map((b, i) => (
        <B key={i} p={[b.x, b.shelf * sh + 0.025 + b.h / 2, 0.02]} s={[b.w, b.h, D * 0.75]} m={books} tint={b.tint} />
      ))}
    </group>
  );
}

function TVUnit({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { cabinet, tv } = it.parts;
  const tvW = Math.min(W * 0.8, 1.45);
  return (
    <group>
      <Cabinet it={it} body={cabinet} drawers={2} />
      <B p={[0, H + 0.04, -D / 2 + 0.15]} s={[0.3, 0.02, 0.18]} m={tv} />
      <B p={[0, H + 0.08, -D / 2 + 0.15]} s={[0.05, 0.08, 0.04]} m={tv} />
      <B p={[0, H + 0.12 + tvW * 0.28, -D / 2 + 0.15]} s={[tvW, tvW * 0.56, 0.04]} m={tv} />
      <mesh position={[0, H + 0.12 + tvW * 0.28, -D / 2 + 0.171]}>
        <planeGeometry args={[tvW - 0.03, tvW * 0.56 - 0.03]} />
        <meshStandardMaterial color="#0b1622" roughness={0.1} metalness={0.4} />
      </mesh>
    </group>
  );
}

function Counter({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { cabinets, top, handles } = it.parts;
  const n = Math.max(2, Math.round(W / 0.6));
  const cw = W / n;
  return (
    <group>
      <B p={[0, 0.05, 0.03]} s={[W, 0.1, D - 0.06]} m={cabinets} tint={-0.3} />
      <B p={[0, 0.1 + (H - 0.14) / 2, 0]} s={[W, H - 0.14, D]} m={cabinets} />
      {Array.from({ length: n }).map((_, i) => (
        <group key={i}>
          {i > 0 && <B p={[-W / 2 + cw * i, 0.1 + (H - 0.14) / 2, D / 2 + 0.001]} s={[0.008, H - 0.16, 0.004]} m={cabinets} tint={-0.35} />}
          <B p={[-W / 2 + cw * (i + 0.5), H - 0.12, D / 2 + 0.012]} s={[0.16, 0.015, 0.02]} m={handles} />
        </group>
      ))}
      <B p={[0, H - 0.02, 0.01]} s={[W + 0.02, 0.04, D + 0.02]} m={top} />
      {/* Hob and sink */}
      <B p={[-W / 2 + 0.45, H + 0.005, 0.02]} s={[0.6, 0.01, 0.45]} m={{ kind: "lacquer", color: "#111111" }} />
      {[
        [-0.13, -0.1],
        [0.13, -0.1],
        [-0.13, 0.12],
        [0.13, 0.12],
      ].map(([dx, dz]) => (
        <C key={`${dx}${dz}`} p={[-W / 2 + 0.45 + dx, H + 0.015, 0.02 + dz]} r={0.07} h={0.01} m={{ kind: "metal", color: "#444444" }} seg={16} />
      ))}
      <B p={[W / 2 - 0.5, H - 0.005, 0.02]} s={[0.55, 0.02, 0.4]} m={{ kind: "metal", color: "#b0b0b0" }} />
      <C p={[W / 2 - 0.5, H + 0.12, -D / 2 + 0.08]} r={0.012} h={0.25} m={{ kind: "metal", color: "#d0d0d0" }} seg={8} />
    </group>
  );
}

function Fridge({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body } = it.parts;
  return (
    <group>
      <B p={[0, H / 2, 0]} s={[W, H, D]} m={body} />
      <B p={[0, H * 0.62, D / 2 + 0.001]} s={[W - 0.02, 0.008, 0.004]} m={body} tint={-0.4} />
      <B p={[-W / 2 + 0.07, H * 0.8, D / 2 + 0.025]} s={[0.025, 0.35, 0.03]} m={body} tint={-0.2} />
      <B p={[-W / 2 + 0.07, H * 0.42, D / 2 + 0.025]} s={[0.025, 0.4, 0.03]} m={body} tint={-0.2} />
    </group>
  );
}

function Toilet({ it }: { it: Item }) {
  const { d: D } = it;
  const { body } = it.parts;
  return (
    <group>
      <C p={[0, 0.2, 0.06]} r={0.15} r2={0.19} h={0.4} m={body} />
      <mesh position={[0, 0.41, 0.06]} scale={[1, 1, 1.25]} castShadow>
        <torusGeometry args={[0.16, 0.025, 10, 30]} />
        <M p={body} />
      </mesh>
      <B p={[0, 0.58, -D / 2 + 0.1]} s={[0.4, 0.36, 0.18]} m={body} />
    </group>
  );
}

function Vanity({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { cabinet, basin, tap } = it.parts;
  return (
    <group>
      <Cabinet it={{ ...it, h: H - 0.12 }} body={cabinet} drawers={2} />
      <B p={[0, H - 0.08, 0]} s={[W, 0.04, D]} m={basin} />
      <C p={[0, H - 0.01, 0.04]} r={Math.min(W, D) * 0.32} r2={Math.min(W, D) * 0.36} h={0.12} m={basin} />
      <C p={[0, H + 0.08, -D / 2 + 0.08]} r={0.015} h={0.22} m={tap} seg={10} />
      <B p={[0, H + 0.18, -D / 2 + 0.13]} s={[0.025, 0.025, 0.12]} m={tap} />
      <B p={[0, 1.45, -D / 2 + 0.01]} s={[W * 0.8, 0.7, 0.02]} m={{ kind: "metal", color: "#e8f1f5" }} />
    </group>
  );
}

function Shower({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { glass, frame } = it.parts;
  return (
    <group>
      <B p={[0, 0.03, 0]} s={[W, 0.06, D]} m={{ kind: "ceramic", color: "#f3f1ec" }} />
      <B p={[W / 2 - 0.005, H / 2, 0]} s={[0.01, H, D]} m={glass} />
      <B p={[0, H / 2, D / 2 - 0.005]} s={[W, H, 0.01]} m={glass} />
      <B p={[0, H, D / 2]} s={[W, 0.02, 0.02]} m={frame} />
      <B p={[W / 2, H, 0]} s={[0.02, 0.02, D]} m={frame} />
      <C p={[-W / 2 + 0.2, H - 0.05, -D / 2 + 0.2]} r={0.1} h={0.02} m={frame} />
    </group>
  );
}

function Tub({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body } = it.parts;
  const t = 0.07;
  return (
    <group>
      <B p={[0, 0.06, 0]} s={[W, 0.12, D]} m={body} />
      <B p={[0, H / 2, -D / 2 + t / 2]} s={[W, H, t]} m={body} />
      <B p={[0, H / 2, D / 2 - t / 2]} s={[W, H, t]} m={body} />
      <B p={[-W / 2 + t / 2, H / 2, 0]} s={[t, H, D]} m={body} />
      <B p={[W / 2 - t / 2, H / 2, 0]} s={[t, H, D]} m={body} />
    </group>
  );
}

function FloorLamp({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { shade, stand } = it.parts;
  return (
    <group>
      <C p={[0, 0.015, 0]} r={W * 0.4} h={0.03} m={stand} />
      <C p={[0, H / 2, 0]} r={0.012} h={H - 0.1} m={stand} seg={8} />
      <C p={[0, H - 0.15, 0]} r={W / 2} r2={W * 0.32} h={0.3} m={shade} glow />
    </group>
  );
}

function TableLamp({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { shade, base } = it.parts;
  return (
    <group>
      <S p={[0, 0.12, 0]} r={W * 0.35} m={base} scale={[1, 1.1, 1]} />
      <C p={[0, H * 0.45, 0]} r={0.01} h={0.15} m={base} seg={6} />
      <C p={[0, H - 0.1, 0]} r={W / 2} r2={W * 0.32} h={0.2} m={shade} glow />
    </group>
  );
}

function Pendant({ it, lantern = false }: { it: Item; lantern?: boolean }) {
  const { w: W, h: H } = it;
  const { shade, glass } = it.parts;
  const drop = 0.6;
  return (
    <group>
      <C p={[0, H + drop / 2 - 0.05, 0]} r={0.004} h={drop + 0.1} m={{ kind: "metal", color: "#222222" }} seg={4} />
      {lantern ? (
        <>
          <B p={[0, H - 0.02, 0]} s={[W, 0.03, W]} m={shade} />
          <B p={[0, 0.015, 0]} s={[W, 0.03, W]} m={shade} />
          {[
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ].map(([sx, sz]) => (
            <B key={`${sx}${sz}`} p={[(sx * W) / 2, H / 2, (sz * W) / 2]} s={[0.02, H, 0.02]} m={shade} />
          ))}
          <B p={[0, H / 2, 0]} s={[W - 0.04, H - 0.06, W - 0.04]} m={glass} />
        </>
      ) : (
        <>
          <mesh position={[0, H / 2, 0]} castShadow>
            <cylinderGeometry args={[0.05, W / 2, H, 32, 1, true]} />
            <meshStandardMaterial color={shade.color} metalness={0.8} roughness={0.3} side={THREE.DoubleSide} />
          </mesh>
          <S p={[0, 0.06, 0]} r={0.05} m={{ kind: "glass", color: "#fff1c4" }} glow />
        </>
      )}
    </group>
  );
}

function Rug({ it, round = false }: { it: Item; round?: boolean }) {
  const { w: W, d: D } = it;
  const { field, border } = it.parts;
  const b = 0.12;
  if (round)
    return (
      <group>
        <C p={[0, 0.004, 0]} r={W / 2} h={0.008} m={border} seg={48} />
        <C p={[0, 0.009, 0]} r={W / 2 - b} h={0.008} m={field} seg={48} />
      </group>
    );
  return (
    <group>
      <B p={[0, 0.004, 0]} s={[W, 0.008, D]} m={border} />
      <B p={[0, 0.009, 0]} s={[W - b * 2, 0.008, D - b * 2]} m={field} />
      <B p={[0, 0.0135, 0]} s={[W - b * 3.2, 0.002, D - b * 3.2]} m={field} tint={0.12} />
      <B p={[0, 0.015, 0]} s={[W - b * 3.6, 0.002, D - b * 3.6]} m={field} />
    </group>
  );
}

function Plant({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { pot, leaves } = it.parts;
  const potH = H * 0.3;
  const blobs = useMemo(() => {
    let seed = 11;
    const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: 9 }).map(() => ({
      p: [(r() - 0.5) * W * 0.6, potH + H * 0.2 + r() * H * 0.5, (r() - 0.5) * W * 0.6] as V3,
      r: W * (0.18 + r() * 0.14),
      t: (r() - 0.5) * 0.3,
    }));
  }, [W, H, potH]);
  return (
    <group>
      <C p={[0, potH / 2, 0]} r={W * 0.28} r2={W * 0.36} h={potH} m={pot} />
      <C p={[0, potH * 0.7, 0]} r={0.012} h={H * 0.5} m={{ kind: "wood", color: "#5f412d" }} seg={6} />
      {blobs.map((b, i) => (
        <S key={i} p={b.p} r={b.r} m={leaves} tint={b.t} scale={[1, 0.8, 1]} />
      ))}
    </group>
  );
}

function Mirror({ it }: { it: Item }) {
  const { w: W, h: H, d: D } = it;
  const { frame, glass } = it.parts;
  return (
    <group>
      <B p={[0, H / 2, 0]} s={[W, H, D]} m={frame} />
      <mesh position={[0, H / 2, D / 2 + 0.002]}>
        <planeGeometry args={[W - 0.08, H - 0.08]} />
        <meshStandardMaterial color={glass.color} metalness={1} roughness={0.04} />
      </mesh>
    </group>
  );
}

function Art({ it }: { it: Item }) {
  const { w: W, h: H, d: D } = it;
  const { frame, canvas } = it.parts;
  return (
    <group>
      <B p={[0, H / 2, 0]} s={[W, H, D]} m={frame} />
      <B p={[0, H / 2, D / 2]} s={[W - 0.08, H - 0.08, 0.01]} m={canvas} />
      <B p={[-W * 0.15, H * 0.55, D / 2 + 0.006]} s={[W * 0.3, H * 0.4, 0.002]} m={canvas} tint={-0.3} />
      <C p={[W * 0.18, H * 0.45, D / 2 + 0.007]} r={H * 0.16} h={0.002} m={canvas} tint={0.35} rot={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

function Shelf({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { board } = it.parts;
  return (
    <group>
      <B p={[0, H / 2, 0]} s={[W, H, D]} m={board} />
      {[-1, 1].map((sx) => (
        <B key={sx} p={[sx * (W / 2 - 0.12), -0.08, -D / 2 + 0.02]} s={[0.02, 0.16, 0.04]} m={{ kind: "metal", color: "#2e2e2e" }} />
      ))}
      <C p={[-W * 0.25, H + 0.1, 0]} r={0.05} r2={0.035} h={0.2} m={{ kind: "ceramic", color: "#2b5d6b" }} />
      <B p={[W * 0.2, H + 0.1, 0]} s={[0.18, 0.2, 0.15]} m={{ kind: "lacquer", color: "#c0392b" }} />
    </group>
  );
}

function Curtains({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { fabric, rod } = it.parts;
  const panel = W * 0.28;
  const folds = 6;
  return (
    <group>
      <C p={[0, H, 0]} r={0.015} h={W + 0.2} m={rod} rot={ROUND} seg={8} />
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (W / 2 - panel / 2), 0, 0]}>
          {Array.from({ length: folds }).map((_, i) => (
            <mesh key={i} position={[-panel / 2 + (panel / folds) * (i + 0.5), H / 2, 0]} scale={[1, 1, 0.5]} castShadow>
              <cylinderGeometry args={[panel / folds / 1.6, panel / folds / 1.6, H - 0.02, 10]} />
              <M p={fabric} tint={i % 2 ? -0.05 : 0.02} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Pouf({ it }: { it: Item }) {
  return <C p={[0, it.h / 2, 0]} r={it.w / 2} r2={it.w / 2 - 0.03} h={it.h} m={it.parts.body} seg={32} />;
}

function Chowki({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { top, legs } = it.parts;
  return (
    <group>
      <B p={[0, H - 0.025, 0]} s={[W, 0.05, D]} m={top} />
      <B p={[0, H - 0.07, 0]} s={[W - 0.06, 0.04, D - 0.06]} m={top} tint={-0.1} />
      {[
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => (
        <C key={`${sx}${sz}`} p={[sx * (W / 2 - 0.06), (H - 0.05) / 2, sz * (D / 2 - 0.06)]} r={0.03} r2={0.04} h={H - 0.05} m={legs} seg={8} />
      ))}
    </group>
  );
}

function Crockery({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body, glass } = it.parts;
  const low = 0.8;
  return (
    <group>
      <Cabinet it={{ ...it, h: low }} body={body} handles={{ kind: "brass", color: "#b8913a" }} drawers={2} />
      <B p={[0, (low + H) / 2, -D / 2 + 0.12]} s={[W, H - low, 0.24]} m={body} />
      <B p={[0, (low + H) / 2, -D / 2 + 0.245]} s={[W - 0.06, H - low - 0.06, 0.01]} m={glass} />
      {[0.33, 0.66].map((f) => (
        <B key={f} p={[0, low + (H - low) * f, -D / 2 + 0.12]} s={[W - 0.04, 0.02, 0.22]} m={body} tint={0.1} />
      ))}
    </group>
  );
}

function WallCabinets({ it }: { it: Item }) {
  const { body, handles } = { body: it.parts.cabinets, handles: it.parts.handles };
  return <Wardrobe it={{ ...it, parts: { body, handles } }} />;
}

function Cutout({ it }: { it: Item }) {
  const tex = useImageTexture(it.imageId);
  const face = useRef<THREE.Mesh>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    if (!it.billboard || !face.current) return;
    face.current.getWorldPosition(v);
    face.current.lookAt(camera.position.x, v.y, camera.position.z);
  });
  return (
    <group>
      <mesh ref={face} position={[0, it.h / 2, 0]} castShadow>
        <planeGeometry args={[it.w, it.h]} />
        {tex ? (
          <meshStandardMaterial key={tex.uuid} map={tex} transparent alphaTest={0.35} side={THREE.DoubleSide} roughness={0.8} />
        ) : (
          <meshStandardMaterial key="none" color="#e7e1d8" side={THREE.DoubleSide} />
        )}
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} scale={[1, 0.35, 1]}>
        <circleGeometry args={[it.w * 0.5, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Picture({ it, frame }: { it: Item; frame: boolean }) {
  const tex = useImageTexture(it.imageId);
  const { w: W, h: H, d: D } = it;
  const inset = frame ? 0.035 : 0;
  return (
    <group>
      {frame && it.parts.frame && <B p={[0, H / 2, 0]} s={[W, H, D]} m={it.parts.frame} />}
      <mesh position={[0, H / 2, D / 2 + 0.002]}>
        <planeGeometry args={[W - inset * 2, H - inset * 2]} />
        {tex ? <meshStandardMaterial key={tex.uuid} map={tex} transparent={!frame} alphaTest={frame ? 0 : 0.3} roughness={0.7} /> : <meshStandardMaterial key="none" color="#e7e1d8" />}
      </mesh>
    </group>
  );
}

function PhotoRug({ it }: { it: Item }) {
  const tex = useImageTexture(it.imageId);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
      <planeGeometry args={[it.w, it.d]} />
      {tex ? <meshStandardMaterial key={tex.uuid} map={tex} transparent alphaTest={0.3} roughness={1} /> : <meshStandardMaterial key="none" color="#c8b8a2" />}
    </mesh>
  );
}

export function ItemModel({ it }: { it: Item }) {
  switch (it.defId) {
    case "cutout":
      return <Cutout it={it} />;
    case "poster":
      return <Picture it={it} frame />;
    case "decal":
      return <Picture it={it} frame={false} />;
    case "photorug":
      return <PhotoRug it={it} />;
    case "sofa3":
      return <Sofa it={it} seats={3} />;
    case "sofa2":
      return <Sofa it={it} seats={2} />;
    case "armchair":
      return <Sofa it={it} seats={1} />;
    case "lsofa":
      return <LSofa it={it} />;
    case "coffee":
    case "side":
    case "dining4":
    case "dining6":
    case "desk":
      return <Table it={it} />;
    case "coffeeround":
      return <Table it={it} round />;
    case "tvunit":
      return <TVUnit it={it} />;
    case "bookshelf":
      return <Bookshelf it={it} />;
    case "pouf":
      return <Pouf it={it} />;
    case "jhoola":
      return <Jhoola it={it} />;
    case "diwan":
      return <Diwan it={it} />;
    case "gaddi":
      return <Gaddi it={it} />;
    case "mandir":
      return <Mandir it={it} />;
    case "chowki":
      return <Chowki it={it} />;
    case "fan":
      return <Fan it={it} />;
    case "bedqueen":
    case "bedking":
      return <Bed it={it} pillows={2} />;
    case "bedsingle":
      return <Bed it={it} pillows={1} />;
    case "wardrobe":
      return <Wardrobe it={it} />;
    case "dresser":
      return <Cabinet it={it} body={it.parts.body} handles={it.parts.handles} drawers={3} />;
    case "nightstand":
      return <Cabinet it={it} body={it.parts.body} handles={it.parts.handles} drawers={2} />;
    case "officechair":
      return <OfficeChair it={it} />;
    case "chair":
      return <Chair it={it} />;
    case "crockery":
      return <Crockery it={it} />;
    case "counter":
      return <Counter it={it} />;
    case "fridge":
      return <Fridge it={it} />;
    case "wallcab":
      return <WallCabinets it={it} />;
    case "toilet":
      return <Toilet it={it} />;
    case "vanity":
      return <Vanity it={it} />;
    case "shower":
      return <Shower it={it} />;
    case "tub":
      return <Tub it={it} />;
    case "floorlamp":
      return <FloorLamp it={it} />;
    case "tablelamp":
      return <TableLamp it={it} />;
    case "pendant":
      return <Pendant it={it} />;
    case "lantern":
      return <Pendant it={it} lantern />;
    case "rug":
      return <Rug it={it} />;
    case "ruground":
      return <Rug it={it} round />;
    case "plant":
      return <Plant it={it} />;
    case "mirror":
      return <Mirror it={it} />;
    case "art":
      return <Art it={it} />;
    case "shelf":
      return <Shelf it={it} />;
    case "curtains":
      return <Curtains it={it} />;
    default:
      return <B p={[0, it.h / 2, 0]} s={[it.w, it.h, it.d]} m={Object.values(it.parts)[0] ?? { kind: "lacquer", color: "#cccccc" }} />;
  }
}
