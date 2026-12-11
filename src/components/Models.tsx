"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import { furnitureById } from "@/lib/furniture";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { partMaterial } from "@/lib/materials";
import {
  arcPanel,
  blade,
  bolster,
  chain,
  curtainPanel,
  cushion,
  drape,
  foliage,
  hashString,
  lathe,
  slab,
  smoothProfile,
  taperedLeg,
  tube,
  tuftPoints,
  turnedLeg,
  type PlantKind,
} from "@/lib/shapes";
import { useImageTexture } from "@/lib/useImageTexture";
import { useLit } from "@/lib/useLit";
import type { Item, PartMaterial } from "@/lib/types";
import { asset } from "@/lib/asset";

/** The shared material for one part of a piece of furniture. `tint` lightens (+) or darkens (-) it. */
export function M({
  p,
  tint = 0,
  glow: glowProp = false,
  double = false,
}: {
  p: PartMaterial;
  tint?: number;
  glow?: boolean;
  double?: boolean;
}) {
  const lit = useLit();
  const print = useImageTexture(p.imageId, true);
  const mat = useMemo(
    () => partMaterial(p, tint, glowProp && lit, print, double),
    [p, tint, glowProp, lit, print, double],
  );
  return <primitive object={mat} attach="material" />;
}

type V3 = [number, number, number];

const SOFT = new Set(["fabric", "velvet", "leather", "boucle"]);
const isSoft = (m: PartMaterial) => SOFT.has(m.kind);
const boxCache = new Map<string, THREE.BufferGeometry>();

/**
 * Boxes with rounded edges, shared between every mesh of the same size. Upholstery gets a soft,
 * pillowy radius; hard materials a small bevel that catches the light the way real edges do.
 */
function roundedBox(s: V3, kind: string) {
  const min = Math.min(...s);
  const r = SOFT.has(kind)
    ? Math.min(0.06, min * 0.42)
    : Math.min(0.008, min * 0.3);
  const key = `${s.map((v) => v.toFixed(3)).join(",")}|${r.toFixed(4)}`;
  let g = boxCache.get(key);
  if (!g) {
    g =
      r < 0.002
        ? new THREE.BoxGeometry(...s)
        : new RoundedBoxGeometry(s[0], s[1], s[2], SOFT.has(kind) ? 4 : 2, r);
    boxCache.set(key, g);
  }
  return g;
}

function B({
  p,
  s,
  m,
  tint,
  rot,
}: {
  p: V3;
  s: V3;
  m: PartMaterial;
  tint?: number;
  rot?: V3;
}) {
  const geom = useMemo(() => roundedBox(s, m.kind), [s, m.kind]);
  return (
    <mesh position={p} rotation={rot} geometry={geom} castShadow receiveShadow>
      <M p={m} tint={tint} />
    </mesh>
  );
}

function C({
  p,
  r,
  h,
  m,
  r2,
  rot,
  seg = 24,
  tint,
  glow,
}: {
  p: V3;
  r: number;
  h: number;
  m: PartMaterial;
  r2?: number;
  rot?: V3;
  seg?: number;
  tint?: number;
  glow?: boolean;
}) {
  return (
    <mesh position={p} rotation={rot} castShadow receiveShadow>
      <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
      <M p={m} tint={tint} glow={glow} />
    </mesh>
  );
}

function S({
  p,
  r,
  m,
  scale,
  tint,
  glow,
}: {
  p: V3;
  r: number;
  m: PartMaterial;
  scale?: V3;
  tint?: number;
  glow?: boolean;
}) {
  return (
    <mesh position={p} scale={scale} castShadow receiveShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <M p={m} tint={tint} glow={glow} />
    </mesh>
  );
}

/** Any sculpted shape from `shapes.ts`, with the shared part material. */
function G({
  geo,
  m,
  p = [0, 0, 0],
  rot,
  scale,
  tint,
  glow,
  double,
  cast = true,
}: {
  geo: THREE.BufferGeometry;
  m: PartMaterial;
  p?: V3;
  rot?: V3;
  scale?: V3;
  tint?: number;
  glow?: boolean;
  double?: boolean;
  cast?: boolean;
}) {
  return (
    <mesh
      geometry={geo}
      position={p}
      rotation={rot}
      scale={scale}
      castShadow={cast}
      receiveShadow
    >
      <M p={m} tint={tint} glow={glow} double={double} />
    </mesh>
  );
}

const ROUND: V3 = [0, 0, Math.PI / 2];
const DARK: PartMaterial = { kind: "lacquer", color: "#1b1b1b" };
const STEEL: PartMaterial = { kind: "metal", color: "#c9cbcc" };

const corners = (W: number, D: number, inset: number): [number, number][] => [
  [-W / 2 + inset, -D / 2 + inset],
  [W / 2 - inset, -D / 2 + inset],
  [-W / 2 + inset, D / 2 - inset],
  [W / 2 - inset, D / 2 - inset],
];

/** Tapered, turned legs with a small foot: what most real sofas, beds and tables stand on. */
function Legs({
  W,
  D,
  h,
  m,
  inset = 0.06,
  r = 0.022,
}: {
  W: number;
  D: number;
  h: number;
  m: PartMaterial;
  inset?: number;
  r?: number;
}) {
  const geo = taperedLeg(h, r, r * 0.62);
  return (
    <>
      {corners(W, D, inset).map(([x, z]) => (
        <G key={`${x}${z}`} geo={geo} m={m} p={[x, 0, z]} />
      ))}
    </>
  );
}

/** A bar pull on two stand-offs, for drawers, doors and appliances. */
function Pull({
  p,
  len,
  m,
  vertical = false,
}: {
  p: V3;
  len: number;
  m: PartMaterial;
  vertical?: boolean;
}) {
  const h = len / 2;
  const geo = tube(
    [
      [-h, 0, 0],
      [-h, 0, 0.02],
      [-h + 0.012, 0, 0.028],
      [h - 0.012, 0, 0.028],
      [h, 0, 0.02],
      [h, 0, 0],
    ],
    0.0055,
    32,
    8,
  );
  return (
    <G geo={geo} m={m} p={p} rot={vertical ? [0, 0, Math.PI / 2] : undefined} />
  );
}

/** A shaker door or drawer front: a flat centre panel inside a raised frame. */
function Panel({
  w,
  h,
  p,
  m,
  frame = 0.06,
}: {
  w: number;
  h: number;
  p: V3;
  m: PartMaterial;
  frame?: number;
}) {
  const f = Math.min(frame, w / 4, h / 4);
  return (
    <group position={p}>
      <B p={[0, 0, 0]} s={[w, h, 0.018]} m={m} />
      <B p={[0, h / 2 - f / 2, 0.011]} s={[w, f, 0.006]} m={m} tint={0.03} />
      <B p={[0, -h / 2 + f / 2, 0.011]} s={[w, f, 0.006]} m={m} tint={0.03} />
      <B
        p={[-w / 2 + f / 2, 0, 0.011]}
        s={[f, h - f * 2, 0.006]}
        m={m}
        tint={0.03}
      />
      <B
        p={[w / 2 - f / 2, 0, 0.011]}
        s={[f, h - f * 2, 0.006]}
        m={m}
        tint={0.03}
      />
    </group>
  );
}

/** A throw pillow: plump in the middle, thin at the corners. */
const pillow = (w: number, t: number, d: number) =>
  cushion(w, t, d, {
    r: Math.min(w, d) * 0.3,
    pinch: 0.8,
    puff: 0.04,
    seg: 40,
  });

function Sofa({
  it,
  seats,
  pillows = true,
}: {
  it: Item;
  seats: number;
  pillows?: boolean;
}) {
  const { w: W, d: D, h: H } = it;
  const { body, cushions, legs } = it.parts;
  const legH = 0.12;
  const aw = Math.min(0.2, Math.max(0.13, W * 0.09));
  const baseTop = 0.34;
  const bt = 0.2;
  const armTop = 0.62;
  const inner = W - aw * 2;
  const cw = inner / seats;
  const seatD = D - bt - 0.02;
  const seatZ = -D / 2 + bt + seatD / 2;
  const seatTop = baseTop + 0.15;
  const backH = Math.max(0.3, H - seatTop + 0.02);
  return (
    <group>
      <Legs W={W} D={D} h={legH + 0.02} m={legs} inset={0.08} />
      <G
        geo={cushion(W, baseTop - legH + 0.02, D, { r: 0.03 })}
        m={body}
        p={[0, (legH + baseTop) / 2, 0]}
      />
      <G
        geo={cushion(W, H - legH, bt, { r: 0.05 })}
        m={body}
        p={[0, legH + (H - legH) / 2, -D / 2 + bt / 2]}
      />
      {[-1, 1].map((sx) => (
        <G
          key={sx}
          geo={cushion(aw, armTop - legH, D - 0.01, {
            r: 0.06,
            crown: 0.04,
            puff: 0.03,
          })}
          m={body}
          p={[sx * (W / 2 - aw / 2), legH + (armTop - legH) / 2, 0.012]}
        />
      ))}
      {Array.from({ length: seats }).map((_, i) => {
        const x = -inner / 2 + cw * (i + 0.5);
        return (
          <group key={i}>
            <G
              geo={cushion(cw - 0.012, 0.16, seatD, {
                r: 0.05,
                crown: 0.14,
                puff: 0.02,
                flatBottom: true,
              })}
              m={cushions}
              p={[x, baseTop + 0.07, seatZ]}
            />
            <G
              geo={cushion(cw - 0.02, backH, 0.19, { r: 0.07, puff: 0.12 })}
              m={cushions}
              p={[x, seatTop + backH / 2 - 0.03, -D / 2 + bt + 0.06]}
              rot={[-0.16, 0, 0]}
            />
          </group>
        );
      })}
      {pillows &&
        seats > 1 &&
        [-1, 1].map((sx) => (
          <G
            key={sx}
            geo={pillow(0.42, 0.14, 0.42)}
            m={body}
            tint={-0.18}
            p={[sx * (inner / 2 - 0.24), seatTop + 0.19, -D / 2 + bt + 0.24]}
            rot={[-1.25, sx * 0.3, 0]}
          />
        ))}
    </group>
  );
}

function LSofa({ it }: { it: Item }) {
  const { w: W, d: D } = it;
  const mainD = 0.92;
  const { body, cushions, legs } = it.parts;
  const main: Item = { ...it, d: mainD };
  const aw = Math.min(0.2, Math.max(0.13, W * 0.09));
  const cw = (W - aw * 2) / 3;
  const cd = D - mainD;
  const cz = -D / 2 + mainD + cd / 2;
  const cx = W / 2 - aw - cw / 2;
  return (
    <group>
      <group position={[0, 0, -D / 2 + mainD / 2]}>
        <Sofa it={main} seats={3} />
      </group>
      {[W / 2 - 0.08, W / 2 - aw - cw + 0.08].map((x) => (
        <G
          key={x}
          geo={taperedLeg(0.14, 0.022, 0.014)}
          m={legs}
          p={[x, 0, D / 2 - 0.08]}
        />
      ))}
      <G
        geo={cushion(cw + aw, 0.24, cd + 0.04, { r: 0.03 })}
        m={body}
        p={[W / 2 - (cw + aw) / 2, 0.23, cz - 0.02]}
      />
      <G
        geo={cushion(aw, 0.5, cd + 0.02, { r: 0.06, crown: 0.04, puff: 0.03 })}
        m={body}
        p={[W / 2 - aw / 2, 0.37, cz - 0.01]}
      />
      <G
        geo={cushion(cw - 0.012, 0.16, cd + 0.02, {
          r: 0.05,
          crown: 0.14,
          puff: 0.02,
          flatBottom: true,
        })}
        m={cushions}
        p={[cx, 0.41, cz - 0.01]}
      />
    </group>
  );
}

function Table({ it, round = false }: { it: Item; round?: boolean }) {
  const { w: W, d: D, h: H } = it;
  const { top, legs } = it.parts;
  const t = 0.035;
  if (round) {
    const R = W / 2;
    const topGeo = lathe(
      [
        [0, H - t],
        [R - 0.012, H - t],
        [R, H - t + 0.01],
        [R, H - 0.008],
        [R - 0.008, H],
        [0, H],
      ],
      64,
    );
    const base = lathe(
      [
        [0, 0],
        ...smoothProfile(
          [
            [R * 0.42, 0],
            [R * 0.42, 0.012],
            [R * 0.22, 0.05],
            [0.04, H * 0.35],
            [0.032, H * 0.65],
            [0.06, H - t - 0.02],
            [R * 0.3, H - t],
          ],
          5,
        ),
        [0, H - t],
      ],
      40,
    );
    return (
      <group>
        <G geo={topGeo} m={top} />
        <G geo={base} m={legs} />
      </group>
    );
  }
  const soft = legs.kind === "wood";
  return (
    <group>
      <G geo={slab(W, D, t, 0.015, 0, 0.008)} m={top} p={[0, H - t, 0]} />
      {soft ? (
        <>
          <B
            p={[0, H - t - 0.04, -D / 2 + 0.06]}
            s={[W - 0.14, 0.07, 0.02]}
            m={legs}
          />
          <B
            p={[0, H - t - 0.04, D / 2 - 0.06]}
            s={[W - 0.14, 0.07, 0.02]}
            m={legs}
          />
          <B
            p={[-W / 2 + 0.06, H - t - 0.04, 0]}
            s={[0.02, 0.07, D - 0.14]}
            m={legs}
          />
          <B
            p={[W / 2 - 0.06, H - t - 0.04, 0]}
            s={[0.02, 0.07, D - 0.14]}
            m={legs}
          />
          <Legs W={W} D={D} h={H - t} m={legs} inset={0.07} r={0.026} />
        </>
      ) : (
        <>
          {/* Slim steel frame: square legs joined by a rail under the top. */}
          {corners(W, D, 0.04).map(([x, z]) => (
            <B
              key={`${x}${z}`}
              p={[x, (H - t) / 2, z]}
              s={[0.022, H - t, 0.022]}
              m={legs}
            />
          ))}
          <B
            p={[0, H - t - 0.015, -D / 2 + 0.04]}
            s={[W - 0.08, 0.03, 0.02]}
            m={legs}
          />
          <B
            p={[0, H - t - 0.015, D / 2 - 0.04]}
            s={[W - 0.08, 0.03, 0.02]}
            m={legs}
          />
          <B
            p={[-W / 2 + 0.04, H - t - 0.015, 0]}
            s={[0.02, 0.03, D - 0.08]}
            m={legs}
          />
          <B
            p={[W / 2 - 0.04, H - t - 0.015, 0]}
            s={[0.02, 0.03, D - 0.08]}
            m={legs}
          />
        </>
      )}
    </group>
  );
}

function Cabinet({
  it,
  body,
  handles,
  drawers = 3,
}: {
  it: Item;
  body: PartMaterial;
  handles?: PartMaterial;
  drawers?: number;
}) {
  const { w: W, d: D, h: H } = it;
  const legH = 0.08;
  const top = 0.022;
  const dh = (H - legH - top) / drawers;
  return (
    <group>
      <B
        p={[0, legH + (H - legH - top) / 2, -0.01]}
        s={[W, H - legH - top, D - 0.02]}
        m={body}
        tint={-0.06}
      />
      <G
        geo={slab(W + 0.01, D, top, 0.006, 0, 0.005)}
        m={body}
        p={[0, H - top, 0]}
      />
      {body.kind === "wood" ? (
        <Legs W={W} D={D} h={legH} m={body} r={0.02} inset={0.04} />
      ) : (
        <B
          p={[0, legH / 2, -0.02]}
          s={[W - 0.04, legH, D - 0.06]}
          m={body}
          tint={-0.3}
        />
      )}
      {Array.from({ length: drawers }).map((_, i) => {
        const y = legH + dh * (i + 0.5);
        return (
          <group key={i}>
            <B
              p={[0, y, D / 2 - 0.005]}
              s={[W - 0.016, dh - 0.006, 0.02]}
              m={body}
            />
            {handles && (
              <Pull
                p={[0, y, D / 2 + 0.005]}
                len={Math.min(0.16, W * 0.25)}
                m={handles}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}

function Wardrobe({ it, plinth = true }: { it: Item; plinth?: boolean }) {
  const { w: W, d: D, h: H } = it;
  const { body, handles } = it.parts;
  const doors = Math.max(2, Math.round(W / 0.5));
  const dw = W / doors;
  const pl = plinth ? 0.08 : 0.01;
  const cap = 0.04;
  const dh = H - pl - cap - 0.01;
  return (
    <group>
      <B
        p={[0, (H + pl) / 2, -0.01]}
        s={[W, H - pl, D - 0.02]}
        m={body}
        tint={-0.06}
      />
      {plinth && (
        <B
          p={[0, pl / 2, -0.03]}
          s={[W - 0.04, pl, D - 0.08]}
          m={body}
          tint={-0.35}
        />
      )}
      <G
        geo={slab(W + 0.03, D + 0.01, cap, 0.006, 0, 0.008)}
        m={body}
        p={[0, H - cap, 0]}
      />
      {Array.from({ length: doors }).map((_, i) => {
        const x = -W / 2 + dw * (i + 0.5);
        const side = i % 2 === 0 ? 1 : -1;
        return (
          <group key={i}>
            <Panel
              w={dw - 0.004}
              h={dh}
              p={[x, pl + dh / 2 + 0.005, D / 2 - 0.01]}
              m={body}
              frame={0.07}
            />
            <Pull
              p={[
                x + side * (dw / 2 - 0.045),
                pl + Math.min(dh * 0.5, 1.0),
                D / 2 + 0.008,
              ]}
              len={Math.min(0.3, dh * 0.4)}
              m={handles}
              vertical
            />
          </group>
        );
      })}
    </group>
  );
}

function Bed({
  it,
  pillows,
  hideFrame = false,
}: {
  it: Item;
  pillows: number;
  hideFrame?: boolean;
}) {
  const { w: W, d: D, h: H } = it;
  const { frame, headboard, sheet, pillows: pm, throw: th } = it.parts;
  const seed = hashString(it.id);
  const legH = 0.1;
  const frameH = 0.26;
  const baseTop = legH + frameH;
  const mT = 0.22;
  const top = baseTop + mT - 0.01;
  const mD = D - 0.1;
  const mZ = 0.04;
  const dD = mD * 0.7;
  const footZ = mZ + mD / 2;
  const soft = isSoft(headboard);
  const cols = Math.max(4, Math.round(W / 0.22));
  const hbW = W + 0.08;
  const hbH = H - 0.06;
  const pw = (W - 0.16) / pillows;
  return (
    <group>
      {!hideFrame && (
        <>
          <Legs W={W} D={D} h={legH} m={frame} inset={0.06} r={0.028} />
          {isSoft(frame) ? (
            <G
              geo={cushion(W, frameH, D, { r: 0.03 })}
              m={frame}
              p={[0, legH + frameH / 2, 0]}
            />
          ) : (
            <G
              geo={slab(W, D, frameH, 0.02, 0, 0.01)}
              m={frame}
              p={[0, legH, 0]}
            />
          )}
          {soft ? (
            <>
              <G
                geo={cushion(hbW, hbH, 0.1, {
                  r: 0.045,
                  puff: 0.04,
                  tufts: { face: "z", cols, rows: 3, depth: 0.03 },
                })}
                m={headboard}
                p={[0, 0.06 + hbH / 2, -D / 2 + 0.05]}
              />
              {tuftPoints(hbW, hbH, 0.1, "z", cols, 3).map(([x, y], i) => (
                <S
                  key={i}
                  p={[x, 0.06 + hbH / 2 + y, -D / 2 + 0.05 + 0.05 - 0.028]}
                  r={0.013}
                  m={headboard}
                  tint={-0.25}
                />
              ))}
            </>
          ) : (
            <>
              <Panel
                w={W + 0.04}
                h={H - 0.12}
                p={[0, 0.12 + (H - 0.12) / 2, -D / 2 + 0.02]}
                m={headboard}
                frame={0.08}
              />
              <G
                geo={slab(W + 0.1, 0.07, 0.04, 0.01, 0, 0.008)}
                m={headboard}
                p={[0, H - 0.01, -D / 2 + 0.025]}
              />
            </>
          )}
        </>
      )}
      <G
        geo={cushion(W - 0.05, mT, mD, { r: 0.06, crown: 0.04 })}
        m={sheet}
        p={[0, baseTop + mT / 2 - 0.01, mZ]}
      />
      {/* The duvet, its turned-down top and a throw folded across the foot. */}
      <G
        geo={drape(W - 0.05, dD, 0.2, seed % 97)}
        m={sheet}
        tint={0.04}
        double
        p={[0, top - 0.004, footZ - dD / 2]}
      />
      <G
        geo={cushion(W - 0.03, 0.06, 0.2, { r: 0.028, puff: 0.05 })}
        m={sheet}
        tint={0.06}
        p={[0, top + 0.02, footZ - dD + 0.06]}
      />
      <G
        geo={drape(W - 0.02, 0.5, 0.24, (seed % 89) + 3, 0.004)}
        m={th}
        double
        p={[0, top + 0.034, footZ + 0.015 - 0.25]}
      />
      {Array.from({ length: pillows }).map((_, i) => {
        const x = -W / 2 + 0.08 + pw * (i + 0.5);
        return (
          <group key={i}>
            <G
              geo={pillow(pw - 0.04, 0.17, 0.42)}
              m={pm}
              p={[x, top + 0.13, -D / 2 + 0.32]}
              rot={[-0.55, 0, 0]}
            />
            <G
              geo={pillow(Math.min(0.36, pw - 0.16), 0.12, 0.36)}
              m={th}
              tint={0.1}
              p={[x, top + 0.16, -D / 2 + 0.47]}
              rot={[-1.15, (i - (pillows - 1) / 2) * 0.12, 0]}
            />
          </group>
        );
      })}
    </group>
  );
}

function Jhoola({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { seat, chains, cushions } = it.parts;
  const y = 0.42;
  const t = 0.05;
  const links = useMemo(
    () =>
      [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].map(([sx, sz]) => {
        const bottom = new THREE.Vector3(
          sx * (W / 2 - 0.05),
          y + t,
          sz * (D / 2 - 0.05),
        );
        const topP = new THREE.Vector3(
          sx * (W / 2 - 0.15),
          H,
          sz * (D / 2 - 0.05) * 0.5,
        );
        const dir = bottom.clone().sub(topP);
        const len = dir.length();
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, -1, 0),
          dir.normalize(),
        );
        const e = new THREE.Euler().setFromQuaternion(q);
        return {
          key: `${sx}${sz}`,
          p: topP.toArray() as V3,
          rot: [e.x, e.y, e.z] as V3,
          len,
        };
      }),
    [W, D, H],
  );
  return (
    <group>
      <G geo={slab(W, D, t, 0.02, 0, 0.008)} m={seat} p={[0, y, 0]} />
      <B
        p={[0, y - 0.04, D / 2 - 0.03]}
        s={[W, 0.08, 0.05]}
        m={seat}
        tint={-0.1}
      />
      <B
        p={[0, y - 0.04, -D / 2 + 0.03]}
        s={[W, 0.08, 0.05]}
        m={seat}
        tint={-0.1}
      />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <B
            p={[sx * (W / 2 - 0.025), y + t + 0.13, 0]}
            s={[0.04, 0.03, D]}
            m={seat}
            tint={-0.05}
          />
          {[-1, 0, 1].map((k) => (
            <G
              key={k}
              geo={turnedLeg(0.13, 0.016)}
              m={seat}
              p={[sx * (W / 2 - 0.025), y + t, k * (D / 2 - 0.05)]}
            />
          ))}
        </group>
      ))}
      {links.map((l) => (
        <G
          key={l.key}
          geo={chain(l.len, 0.035, 0.0045)}
          m={chains}
          p={l.p}
          rot={l.rot}
        />
      ))}
      <G
        geo={cushion(W - 0.12, 0.09, D - 0.08, { r: 0.04, crown: 0.12 })}
        m={cushions}
        p={[0, y + t + 0.04, 0]}
      />
      {[-1, 1].map((sx) => (
        <G
          key={sx}
          geo={bolster(D - 0.14, 0.085)}
          m={cushions}
          tint={0.12}
          p={[sx * (W / 2 - 0.15), y + t + 0.15, 0]}
          rot={[0, Math.PI / 2, 0]}
        />
      ))}
    </group>
  );
}

function Diwan({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, mattress, bolsters } = it.parts;
  const legH = 0.14;
  const fH = H - legH - 0.14;
  const top = legH + fH + 0.13;
  return (
    <group>
      {corners(W, D, 0.05).map(([x, z]) => (
        <G
          key={`${x}${z}`}
          geo={turnedLeg(legH + 0.01, 0.035)}
          m={frame}
          p={[x, 0, z]}
        />
      ))}
      <G geo={slab(W, D, fH, 0.02, 0, 0.01)} m={frame} p={[0, legH, 0]} />
      <G
        geo={cushion(W - 0.04, 0.15, D - 0.04, { r: 0.05, crown: 0.06 })}
        m={mattress}
        p={[0, legH + fH + 0.07, 0]}
      />
      {[-1, 1].map((sx) => (
        <G
          key={sx}
          geo={bolster(D - 0.2, 0.11)}
          m={bolsters}
          p={[sx * (W / 2 - 0.14), top + 0.1, 0.03]}
          rot={[0, Math.PI / 2, 0]}
        />
      ))}
      {[-0.45, 0, 0.45].map((x) => (
        <G
          key={x}
          geo={pillow(0.44, 0.14, 0.44)}
          m={bolsters}
          tint={-0.15}
          p={[x, top + 0.2, -D / 2 + 0.13]}
          rot={[-1.25, x * 0.25, 0]}
        />
      ))}
    </group>
  );
}

function Gaddi({ it }: { it: Item }) {
  const { w: W, d: D } = it;
  const { mattress, bolsters, cushions } = it.parts;
  return (
    <group>
      <G
        geo={cushion(W, 0.14, D, { r: 0.055, crown: 0.08 })}
        m={mattress}
        p={[0, 0.07, 0]}
      />
      <G
        geo={bolster(W - 0.1, 0.13)}
        m={bolsters}
        p={[0, 0.26, -D / 2 + 0.16]}
      />
      {[-0.55, 0, 0.55].map((x) => (
        <G
          key={x}
          geo={pillow(0.44, 0.14, 0.44)}
          m={cushions}
          p={[x, 0.36, -D / 2 + 0.36]}
          rot={[-1.2, x * 0.2, 0]}
        />
      ))}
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
  const canopy = lathe(
    [
      [0, H - 0.09],
      [0.03, H - 0.088],
      [0.075, H - 0.05],
      [0.085, H],
      [0, H],
    ],
    32,
  );
  const motor = lathe(
    [
      [0, -0.05],
      ...smoothProfile(
        [
          [0.05, -0.05],
          [0.11, -0.03],
          [0.14, 0.0],
          [0.13, 0.04],
          [0.07, 0.07],
          [0.03, 0.09],
        ],
        5,
      ),
      [0, 0.09],
    ],
    40,
  );
  const bl = blade(W / 2 - 0.13, 0.11, 0.14, 0.006);
  return (
    <group>
      <G geo={canopy} m={body} />
      <C p={[0, H / 2 + 0.06, 0]} r={0.013} h={H - 0.12} m={body} seg={10} />
      <group ref={spin} position={[0, 0.08, 0]}>
        <G geo={motor} m={body} />
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <B
              p={[0.13, -0.005, 0]}
              s={[0.08, 0.012, 0.035]}
              m={body}
              tint={-0.2}
            />
            <G geo={bl} m={blades} p={[0.13, -0.004, 0]} rot={[0.12, 0, 0]} />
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
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <G
            geo={taperedLeg(sh - 0.03, 0.018, 0.012)}
            m={frame}
            p={[sx * (W / 2 - 0.035), 0, D / 2 - 0.035]}
          />
          <G
            geo={taperedLeg(H, 0.016, 0.017)}
            m={frame}
            p={[sx * (W / 2 - 0.035), 0, -D / 2 + 0.035]}
          />
          <B
            p={[sx * (W / 2 - 0.035), sh - 0.08, 0]}
            s={[0.018, 0.05, D - 0.08]}
            m={frame}
          />
        </group>
      ))}
      <B
        p={[0, sh - 0.08, D / 2 - 0.035]}
        s={[W - 0.08, 0.05, 0.018]}
        m={frame}
      />
      <B
        p={[0, sh - 0.08, -D / 2 + 0.035]}
        s={[W - 0.08, 0.05, 0.018]}
        m={frame}
      />
      {isSoft(seat) ? (
        <G
          geo={cushion(W - 0.01, 0.07, D - 0.03, {
            r: 0.03,
            crown: 0.25,
            flatBottom: true,
          })}
          m={seat}
          p={[0, sh - 0.025, 0.005]}
        />
      ) : (
        <G
          geo={slab(W, D - 0.02, 0.025, 0.03, 0, 0.006)}
          m={seat}
          p={[0, sh - 0.05, 0.005]}
        />
      )}
      <G
        geo={arcPanel(W - 0.04, 0.16, 0.022, 0.7)}
        m={frame}
        p={[0, H - 0.2, -D / 2 + 0.03]}
      />
      <G
        geo={arcPanel(W - 0.04, 0.035, 0.02, 0.7)}
        m={frame}
        p={[0, sh + 0.13, -D / 2 + 0.03]}
      />
    </group>
  );
}

function OfficeChair({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { seat, base } = it.parts;
  const arm = blade(W * 0.4, 0.06, 0.04, 0.022);
  const hub = lathe(
    [
      [0, 0.06],
      [0.06, 0.06],
      [0.05, 0.1],
      [0.03, 0.11],
      [0, 0.11],
    ],
    24,
  );
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
          <G geo={arm} m={base} p={[0, 0.07, 0]} />
          <B p={[W * 0.38, 0.05, 0]} s={[0.03, 0.03, 0.03]} m={DARK} />
          <C
            p={[W * 0.38, 0.028, 0]}
            r={0.025}
            h={0.035}
            m={DARK}
            rot={[Math.PI / 2, 0, 0]}
            seg={16}
          />
        </group>
      ))}
      <G geo={hub} m={base} />
      <C p={[0, 0.25, 0]} r={0.022} h={0.32} m={STEEL} seg={16} />
      <C p={[0, 0.17, 0]} r={0.032} h={0.12} m={DARK} seg={16} />
      <B p={[0, 0.43, 0]} s={[0.2, 0.03, 0.2]} m={DARK} />
      <G
        geo={cushion(W * 0.85, 0.09, D * 0.8, {
          r: 0.04,
          crown: 0.15,
          puff: 0.04,
          flatBottom: true,
        })}
        m={seat}
        p={[0, 0.48, 0.02]}
      />
      <G
        geo={tube(
          [
            [0, 0.45, -D * 0.15],
            [0, 0.47, -D * 0.38],
            [0, 0.6, -D * 0.43],
            [0, 0.66, -D * 0.43],
          ],
          0.016,
        )}
        m={base}
      />
      <G
        geo={arcPanel(W * 0.78, H - 0.62, 0.06, 0.55)}
        m={seat}
        p={[0, 0.6, -D * 0.44]}
        rot={[-0.08, 0, 0]}
      />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <G
            geo={tube(
              [
                [sx * W * 0.36, 0.47, 0],
                [sx * W * 0.42, 0.55, -0.02],
                [sx * W * 0.42, 0.66, 0.0],
              ],
              0.012,
            )}
            m={base}
          />
          <G
            geo={cushion(0.06, 0.03, 0.24, { r: 0.014 })}
            m={DARK}
            p={[sx * W * 0.42, 0.675, 0.02]}
          />
        </group>
      ))}
    </group>
  );
}

/** A countertop with a hole cut for the sink, built from four pieces around it. */
function TopWithCutout({
  W,
  D,
  y,
  t,
  m,
  sx,
  sw,
  sd,
}: {
  W: number;
  D: number;
  y: number;
  t: number;
  m: PartMaterial;
  sx: number;
  sw: number;
  sd: number;
}) {
  const x0 = -W / 2;
  const x1 = W / 2;
  const l = sx - sw / 2 - x0;
  const r = x1 - (sx + sw / 2);
  const back = (D - sd) / 2;
  return (
    <group>
      <B p={[x0 + l / 2, y + t / 2, 0]} s={[l, t, D]} m={m} />
      <B p={[x1 - r / 2, y + t / 2, 0]} s={[r, t, D]} m={m} />
      <B p={[sx, y + t / 2, -D / 2 + back / 2]} s={[sw, t, back]} m={m} />
      <B p={[sx, y + t / 2, D / 2 - back / 2]} s={[sw, t, back]} m={m} />
    </group>
  );
}

function Gooseneck({
  p,
  m,
  reach = 0.18,
  h = 0.3,
}: {
  p: V3;
  m: PartMaterial;
  reach?: number;
  h?: number;
}) {
  const geo = tube(
    [
      [0, 0, 0],
      [0, h * 0.75, 0],
      [0, h, reach * 0.35],
      [0, h * 0.92, reach * 0.85],
      [0, h * 0.75, reach],
    ],
    0.011,
    40,
    12,
  );
  return (
    <group position={p}>
      <C p={[0, 0.015, 0]} r={0.025} h={0.03} m={m} />
      <G geo={geo} m={m} />
      <B p={[0.035, 0.07, 0]} s={[0.04, 0.012, 0.012]} m={m} />
    </group>
  );
}

function Counter({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { cabinets, top, handles } = it.parts;
  const n = Math.max(2, Math.round(W / 0.6));
  const cw = W / n;
  const t = 0.04;
  const sinkX = W / 2 - 0.5;
  const sw = 0.56;
  const sd = 0.42;
  const hobX = -W / 2 + 0.45;
  const burner = lathe(
    [
      [0, 0],
      [0.06, 0],
      [0.065, 0.01],
      [0.05, 0.018],
      [0.03, 0.02],
      [0, 0.02],
    ],
    24,
  );
  return (
    <group>
      <B
        p={[0, 0.05, -0.02]}
        s={[W - 0.02, 0.1, D - 0.1]}
        m={cabinets}
        tint={-0.4}
      />
      <B
        p={[0, 0.1 + (H - t - 0.1) / 2, -0.01]}
        s={[W, H - t - 0.1, D - 0.04]}
        m={cabinets}
        tint={-0.08}
      />
      {Array.from({ length: n }).map((_, i) => {
        const x = -W / 2 + cw * (i + 0.5);
        const ph = H - t - 0.1 - 0.012;
        return (
          <group key={i}>
            <Panel
              w={cw - 0.004}
              h={ph}
              p={[x, 0.1 + ph / 2 + 0.005, D / 2 - 0.02]}
              m={cabinets}
              frame={0.06}
            />
            <Pull p={[x, H - t - 0.08, D / 2 - 0.0]} len={0.16} m={handles} />
          </group>
        );
      })}
      <TopWithCutout
        W={W + 0.02}
        D={D + 0.02}
        y={H - t}
        t={t}
        m={top}
        sx={sinkX}
        sw={sw}
        sd={sd}
      />
      {/* Undermount steel sink: a rounded basin under the cut-out. */}
      <G
        geo={slab(sw, sd, 0.2, 0.04, 0.012, 0.004)}
        m={STEEL}
        p={[sinkX, H - t - 0.2, 0]}
      />
      <G
        geo={slab(sw - 0.02, sd - 0.02, 0.01, 0.035)}
        m={STEEL}
        tint={-0.1}
        p={[sinkX, H - t - 0.2, 0]}
      />
      <C
        p={[sinkX, H - t - 0.188, 0]}
        r={0.035}
        h={0.004}
        m={{ kind: "metal", color: "#7d7f80" }}
      />
      <Gooseneck p={[sinkX, H, -D / 2 + 0.08]} m={STEEL} />
      {/* Glass-ceramic hob with four burners and cast-iron pan supports. */}
      <G
        geo={slab(0.6, 0.5, 0.008, 0.02, 0, 0.003)}
        m={{ kind: "lacquer", color: "#0d0d0e" }}
        p={[hobX, H, 0.02]}
      />
      {[
        [-0.15, -0.11],
        [0.15, -0.11],
        [-0.15, 0.13],
        [0.15, 0.13],
      ].map(([dx, dz]) => (
        <group key={`${dx}${dz}`} position={[hobX + dx, H + 0.008, 0.02 + dz]}>
          <G geo={burner} m={{ kind: "metal", color: "#3a3a3a" }} />
          <B
            p={[0, 0.03, 0]}
            s={[0.2, 0.012, 0.014]}
            m={{ kind: "metal", color: "#222222" }}
          />
          <B
            p={[0, 0.03, 0]}
            s={[0.014, 0.012, 0.2]}
            m={{ kind: "metal", color: "#222222" }}
          />
        </group>
      ))}
    </group>
  );
}

function Fridge({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body } = it.parts;
  const split = H * 0.62;
  return (
    <group>
      <G
        geo={slab(W, D - 0.03, split - 0.012, 0.025, 0, 0.01)}
        m={body}
        p={[0, 0.02, -0.015]}
      />
      <G
        geo={slab(W, D - 0.03, H - split - 0.02, 0.025, 0, 0.01)}
        m={body}
        p={[0, split + 0.008, -0.015]}
      />
      <B p={[0, split, -0.02]} s={[W - 0.02, 0.02, D - 0.06]} m={DARK} />
      <B p={[0, 0.01, -0.02]} s={[W - 0.06, 0.02, D - 0.1]} m={DARK} />
      <Pull
        p={[-W / 2 + 0.06, split + 0.25, D / 2 - 0.03]}
        len={0.3}
        m={STEEL}
        vertical
      />
      <Pull
        p={[-W / 2 + 0.06, split - 0.3, D / 2 - 0.03]}
        len={0.42}
        m={STEEL}
        vertical
      />
    </group>
  );
}

function Toilet({ it }: { it: Item }) {
  const { d: D } = it;
  const { body } = it.parts;
  const bowl = lathe(
    [
      [0, 0],
      ...smoothProfile(
        [
          [0.11, 0],
          [0.115, 0.02],
          [0.1, 0.14],
          [0.13, 0.27],
          [0.175, 0.35],
          [0.185, 0.385],
          [0.165, 0.39],
          [0.12, 0.31],
          [0.05, 0.22],
        ],
        5,
      ),
      [0, 0.21],
    ],
    40,
  );
  return (
    <group>
      <G geo={bowl} m={body} p={[0, 0, 0.06]} scale={[1, 1, 1.28]} />
      <mesh
        position={[0, 0.4, 0.06]}
        scale={[1, 0.7, 1.28]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
      >
        <torusGeometry args={[0.15, 0.028, 14, 40]} />
        <M p={body} tint={-0.02} />
      </mesh>
      <G
        geo={cushion(0.39, 0.035, 0.44, { r: 0.017, puff: 0.08 })}
        m={body}
        p={[0, 0.6, -D / 2 + 0.16]}
        rot={[-1.45, 0, 0]}
        tint={-0.03}
      />
      <G
        geo={cushion(0.42, 0.38, 0.17, { r: 0.03 })}
        m={body}
        p={[0, 0.6, -D / 2 + 0.085]}
      />
      <C p={[0, 0.795, -D / 2 + 0.085]} r={0.028} h={0.01} m={STEEL} />
    </group>
  );
}

function Vanity({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { cabinet, basin, tap } = it.parts;
  const r = Math.min(W, D) * 0.36;
  const bowl = lathe(
    [
      [0, 0],
      ...smoothProfile(
        [
          [r * 0.45, 0],
          [r * 0.8, 0.025],
          [r, 0.09],
          [r, 0.13],
          [r * 0.95, 0.135],
          [r * 0.9, 0.11],
          [r * 0.6, 0.04],
        ],
        5,
      ),
      [0, 0.03],
    ],
    48,
  );
  return (
    <group>
      <Cabinet it={{ ...it, h: H - 0.04 }} body={cabinet} drawers={2} />
      <G
        geo={slab(W, D, 0.03, 0.01, 0, 0.006)}
        m={basin}
        p={[0, H - 0.04, 0]}
      />
      <G geo={bowl} m={basin} p={[0, H - 0.01, 0.03]} />
      <Gooseneck
        p={[0, H - 0.01, -D / 2 + 0.06]}
        m={tap}
        reach={r * 0.9}
        h={0.28}
      />
      <B
        p={[0, 1.45, -D / 2 + 0.01]}
        s={[W * 0.8, 0.7, 0.02]}
        m={{ kind: "metal", color: "#e8f1f5" }}
      />
    </group>
  );
}

function Shower({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { glass, frame } = it.parts;
  return (
    <group>
      <G
        geo={slab(W, D, 0.06, 0.02, 0, 0.01)}
        m={{ kind: "ceramic", color: "#f3f1ec" }}
      />
      <C p={[0, 0.061, 0]} r={0.05} h={0.002} m={STEEL} />
      <B p={[W / 2 - 0.005, H / 2, 0]} s={[0.01, H, D]} m={glass} />
      <B p={[0, H / 2, D / 2 - 0.005]} s={[W, H, 0.01]} m={glass} />
      <B p={[0, H, D / 2]} s={[W, 0.02, 0.02]} m={frame} />
      <B p={[W / 2, H, 0]} s={[0.02, 0.02, D]} m={frame} />
      <G
        geo={tube(
          [
            [-W / 2 + 0.01, 1.0, -D / 2 + 0.2],
            [-W / 2 + 0.01, H - 0.1, -D / 2 + 0.2],
            [-W / 2 + 0.15, H - 0.05, -D / 2 + 0.2],
            [-W / 2 + 0.25, H - 0.08, -D / 2 + 0.2],
          ],
          0.01,
        )}
        m={frame}
      />
      <C
        p={[-W / 2 + 0.27, H - 0.1, -D / 2 + 0.2]}
        r={0.1}
        h={0.015}
        m={frame}
      />
    </group>
  );
}

function Tub({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body } = it.parts;
  return (
    <group>
      <G geo={slab(W, D, H, 0.14, 0.07, 0.025)} m={body} />
      <G
        geo={slab(W - 0.1, D - 0.1, 0.08, 0.12, 0, 0.02)}
        m={body}
        tint={-0.03}
      />
      <Gooseneck p={[-W / 2 + 0.04, H, 0]} m={STEEL} reach={0.1} h={0.14} />
    </group>
  );
}

/** An open lamp shade (no top or bottom), lit from inside. */
function Shade({
  y0,
  y1,
  r0,
  r1,
  m,
}: {
  y0: number;
  y1: number;
  r0: number;
  r1: number;
  m: PartMaterial;
}) {
  const geo = lathe(
    [
      [r0, y0],
      [r0 * 0.995, y0 + 0.006],
      [r1 * 1.005, y1 - 0.006],
      [r1, y1],
    ],
    48,
  );
  return <G geo={geo} m={m} glow double />;
}

function FloorLamp({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { shade, stand } = it.parts;
  const base = lathe(
    [
      [0, 0],
      [W * 0.38, 0],
      [W * 0.38, 0.012],
      [W * 0.3, 0.028],
      [0.03, 0.04],
      [0, 0.04],
    ],
    40,
  );
  return (
    <group>
      <G geo={base} m={stand} />
      <C p={[0, (H - 0.25) / 2, 0]} r={0.011} h={H - 0.25} m={stand} seg={10} />
      <Shade y0={H - 0.36} y1={H - 0.04} r0={W / 2} r1={W * 0.36} m={shade} />
      <G
        geo={tube(
          [
            [-W * 0.35, H - 0.05, 0],
            [0, H - 0.02, 0],
            [W * 0.35, H - 0.05, 0],
          ],
          0.004,
          12,
          6,
        )}
        m={stand}
      />
      <S
        p={[0, H - 0.25, 0]}
        r={0.04}
        m={{ kind: "glass", color: "#fff1c4" }}
        glow
      />
    </group>
  );
}

function TableLamp({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { shade, base } = it.parts;
  const k = H / 0.5;
  const jar = lathe(
    [
      [0, 0],
      ...smoothProfile(
        [
          [W * 0.2, 0],
          [W * 0.24, 0.012 * k],
          [W * 0.34, 0.07 * k],
          [W * 0.36, 0.13 * k],
          [W * 0.28, 0.21 * k],
          [W * 0.12, 0.25 * k],
          [W * 0.1, 0.27 * k],
        ],
        5,
      ),
      [0, 0.27 * k],
    ],
    40,
  );
  return (
    <group>
      <G geo={jar} m={base} />
      <C
        p={[0, 0.27 * k + 0.03, 0]}
        r={0.012}
        h={0.06}
        m={{ kind: "brass", color: "#b8913a" }}
        seg={10}
      />
      <Shade y0={H - 0.21} y1={H - 0.02} r0={W / 2} r1={W * 0.34} m={shade} />
      <S
        p={[0, H - 0.12, 0]}
        r={0.03}
        m={{ kind: "glass", color: "#fff1c4" }}
        glow
      />
      <S
        p={[0, H + 0.005, 0]}
        r={0.012}
        m={{ kind: "brass", color: "#b8913a" }}
      />
    </group>
  );
}

function Pendant({ it, lantern = false }: { it: Item; lantern?: boolean }) {
  const { w: W, h: H } = it;
  const { shade, glass } = it.parts;
  const drop = 0.6;
  const dome = lathe(
    smoothProfile(
      [
        [W / 2, 0],
        [W * 0.47, H * 0.25],
        [W * 0.34, H * 0.62],
        [0.07, H * 0.92],
        [0.03, H],
      ],
      6,
    ),
    48,
  );
  return (
    <group>
      <C
        p={[0, H + drop / 2 - 0.05, 0]}
        r={0.004}
        h={drop + 0.1}
        m={{ kind: "metal", color: "#222222" }}
        seg={6}
      />
      {lantern ? (
        <>
          <G
            geo={lathe(
              [
                [0, H - 0.04],
                [W * 0.55, H - 0.04],
                [W * 0.3, H + 0.02],
                [0.02, H + 0.05],
                [0, H + 0.05],
              ],
              4,
            )}
            m={shade}
            rot={[0, Math.PI / 4, 0]}
          />
          <B p={[0, 0.015, 0]} s={[W, 0.03, W]} m={shade} />
          {corners(W, W, 0.01).map(([x, z]) => (
            <B
              key={`${x}${z}`}
              p={[x, H / 2, z]}
              s={[0.02, H - 0.04, 0.02]}
              m={shade}
            />
          ))}
          <B p={[0, H / 2, 0]} s={[W - 0.04, H - 0.06, W - 0.04]} m={glass} />
          <S
            p={[0, H / 2, 0]}
            r={0.035}
            m={{ kind: "glass", color: "#fff1c4" }}
            glow
          />
        </>
      ) : (
        <>
          <G geo={dome} m={shade} double />
          <S
            p={[0, 0.07, 0]}
            r={0.05}
            m={{ kind: "glass", color: "#fff1c4" }}
            glow
          />
        </>
      )}
    </group>
  );
}

const PLANTS: PlantKind[] = ["split", "broad", "long"];

function Plant({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { pot, leaves } = it.parts;
  const potH = Math.min(0.42, H * 0.3);
  const seed = hashString(it.id);
  const kind = H < 0.7 ? "broad" : PLANTS[seed % PLANTS.length];
  const potGeo = lathe(
    [
      [0, 0],
      ...smoothProfile(
        [
          [W * 0.24, 0],
          [W * 0.26, 0.015],
          [W * 0.33, potH * 0.8],
          [W * 0.36, potH * 0.86],
          [W * 0.36, potH],
          [W * 0.33, potH],
          [W * 0.31, potH * 0.88],
        ],
        4,
      ),
      [0, potH * 0.88],
    ],
    40,
  );
  const { leaves: lg, stems } = foliage(W, H, potH * 0.88, seed % 1000, kind);
  return (
    <group>
      <G geo={potGeo} m={pot} />
      <C
        p={[0, potH * 0.885, 0]}
        r={W * 0.31}
        h={0.004}
        m={{ kind: "wood", color: "#3a2a1e" }}
        seg={32}
      />
      <G geo={lg} m={leaves} />
      <G geo={stems} m={leaves} tint={-0.2} />
    </group>
  );
}

function Curtains({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { fabric, rod } = it.parts;
  const panel = W * 0.32;
  const seed = hashString(it.id);
  return (
    <group>
      <C p={[0, H, 0]} r={0.014} h={W + 0.2} m={rod} rot={ROUND} seg={12} />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <S p={[sx * (W / 2 + 0.11), H, 0]} r={0.028} m={rod} />
          <G
            geo={curtainPanel(panel, H - 0.04, 5, seed + sx)}
            m={fabric}
            double
            p={[sx * (W / 2 - panel / 2), 0, 0]}
            rot={[0, sx < 0 ? 0 : Math.PI, 0]}
          />
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh
              key={i}
              position={[sx * (W / 2 - panel + (panel / 5) * i), H, 0]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <torusGeometry args={[0.022, 0.003, 6, 16]} />
              <M p={rod} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Pouf({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const R = W / 2;
  const geo = lathe(
    [
      [0, 0],
      ...smoothProfile(
        [
          [R * 0.85, 0],
          [R * 0.97, H * 0.12],
          [R, H * 0.5],
          [R * 0.97, H * 0.88],
          [R * 0.86, H],
          [R * 0.4, H * 1.03],
        ],
        5,
      ),
      [0, H * 1.03],
    ],
    48,
  );
  return (
    <group>
      <G geo={geo} m={it.parts.body} />
      {[H * 0.075, H * 0.94].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[R * 0.93, 0.008, 8, 48]} />
          <M p={it.parts.body} tint={-0.12} />
        </mesh>
      ))}
    </group>
  );
}

function Chowki({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { top, legs } = it.parts;
  const t = 0.045;
  return (
    <group>
      <G geo={slab(W, D, t, 0.015, 0, 0.01)} m={top} p={[0, H - t, 0]} />
      <B
        p={[0, H - t - 0.025, 0]}
        s={[W - 0.06, 0.05, D - 0.06]}
        m={top}
        tint={-0.1}
      />
      {corners(W, D, 0.055).map(([x, z]) => (
        <G
          key={`${x}${z}`}
          geo={turnedLeg(H - t, 0.03)}
          m={legs}
          p={[x, 0, z]}
        />
      ))}
    </group>
  );
}

function Bookshelf({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, books } = it.parts;
  const shelves = 5;
  const sh = H / shelves;
  const bookSet = useMemo(() => {
    const out: {
      x: number;
      w: number;
      h: number;
      tint: number;
      shelf: number;
    }[] = [];
    let seed = 3;
    const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let s = 0; s < shelves; s++) {
      let x = -W / 2 + 0.04;
      while (x < W / 2 - 0.12) {
        const bw = 0.025 + r() * 0.04;
        if (r() < 0.12) {
          x += 0.08;
          continue;
        }
        out.push({
          x: x + bw / 2,
          w: bw,
          h: sh * (0.55 + r() * 0.3),
          tint: (r() - 0.5) * 0.6,
          shelf: s,
        });
        x += bw + 0.003;
      }
    }
    return out;
  }, [W, sh]);
  return (
    <group>
      {[-1, 1].map((sx) => (
        <B
          key={sx}
          p={[sx * (W / 2 - 0.015), H / 2, 0]}
          s={[0.03, H, D]}
          m={frame}
        />
      ))}
      <B
        p={[0, H / 2, -D / 2 + 0.005]}
        s={[W, H, 0.01]}
        m={frame}
        tint={-0.1}
      />
      {Array.from({ length: shelves + 1 }).map((_, i) => (
        <B
          key={i}
          p={[0, Math.min(i * sh, H - 0.01) + 0.01, 0]}
          s={[W, 0.025, D]}
          m={frame}
        />
      ))}
      {bookSet.map((b, i) => (
        <B
          key={i}
          p={[b.x, b.shelf * sh + 0.025 + b.h / 2, 0.02]}
          s={[b.w, b.h, D * 0.75]}
          m={books}
          tint={b.tint}
        />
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
      <B
        p={[0, H + 0.12 + tvW * 0.28, -D / 2 + 0.15]}
        s={[tvW, tvW * 0.56, 0.04]}
        m={tv}
      />
      <mesh position={[0, H + 0.12 + tvW * 0.28, -D / 2 + 0.171]}>
        <planeGeometry args={[tvW - 0.03, tvW * 0.56 - 0.03]} />
        <meshStandardMaterial color="#0b1622" roughness={0.1} metalness={0.4} />
      </mesh>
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
      <Cabinet
        it={{ ...it, h: baseH }}
        body={frame}
        handles={accents}
        drawers={2}
      />
      <B
        p={[0, baseH + 0.02, 0]}
        s={[W + 0.04, 0.04, D + 0.04]}
        m={frame}
        tint={-0.08}
      />
      <B
        p={[0, baseH + shrineH / 2, -D / 2 + 0.02]}
        s={[W, shrineH, 0.04]}
        m={frame}
        tint={0.08}
      />
      {[-1, 1].map((sx) => (
        <C
          key={sx}
          p={[sx * (W / 2 - 0.06), baseH + shrineH / 2, D / 2 - 0.06]}
          r={0.035}
          h={shrineH}
          m={accents}
        />
      ))}
      <B p={[0, baseH + shrineH + 0.03, 0]} s={[W, 0.06, D]} m={frame} />
      <mesh position={[0, baseH + shrineH + 0.06, 0]} castShadow>
        <sphereGeometry
          args={[Math.min(W, D) * 0.45, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]}
        />
        <M p={frame} />
      </mesh>
      <C p={[0, H - 0.04, 0]} r={0.01} r2={0.03} h={0.1} m={accents} />
      <S p={[0, baseH + 0.14, 0]} r={0.08} m={accents} scale={[1, 1.3, 1]} />
      <C
        p={[-0.2, baseH + 0.06, 0.08]}
        r={0.03}
        r2={0.04}
        h={0.04}
        m={accents}
        glow
      />
      <C
        p={[0.2, baseH + 0.06, 0.08]}
        r={0.03}
        r2={0.04}
        h={0.04}
        m={accents}
        glow
      />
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
        <meshStandardMaterial
          color={glass.color}
          metalness={1}
          roughness={0.05}
          emissive="#4a5559"
          emissiveIntensity={0.6}
        />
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
      <B
        p={[-W * 0.15, H * 0.55, D / 2 + 0.006]}
        s={[W * 0.3, H * 0.4, 0.002]}
        m={canvas}
        tint={-0.3}
      />
      <C
        p={[W * 0.18, H * 0.45, D / 2 + 0.007]}
        r={H * 0.16}
        h={0.002}
        m={canvas}
        tint={0.35}
        rot={[Math.PI / 2, 0, 0]}
      />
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
        <B
          key={sx}
          p={[sx * (W / 2 - 0.12), -0.08, -D / 2 + 0.02]}
          s={[0.02, 0.16, 0.04]}
          m={{ kind: "metal", color: "#2e2e2e" }}
        />
      ))}
      <C
        p={[-W * 0.25, H + 0.1, 0]}
        r={0.05}
        r2={0.035}
        h={0.2}
        m={{ kind: "ceramic", color: "#2b5d6b" }}
      />
      <B
        p={[W * 0.2, H + 0.1, 0]}
        s={[0.18, 0.2, 0.15]}
        m={{ kind: "lacquer", color: "#c0392b" }}
      />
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
      <B
        p={[0, 0.0135, 0]}
        s={[W - b * 3.2, 0.002, D - b * 3.2]}
        m={field}
        tint={0.12}
      />
      <B p={[0, 0.015, 0]} s={[W - b * 3.6, 0.002, D - b * 3.6]} m={field} />
    </group>
  );
}

function Crockery({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body, glass } = it.parts;
  const low = 0.8;
  return (
    <group>
      <Cabinet
        it={{ ...it, h: low }}
        body={body}
        handles={{ kind: "brass", color: "#b8913a" }}
        drawers={2}
      />
      <B
        p={[0, (low + H) / 2, -D / 2 + 0.12]}
        s={[W, H - low, 0.24]}
        m={body}
      />
      <B
        p={[0, (low + H) / 2, -D / 2 + 0.245]}
        s={[W - 0.06, H - low - 0.06, 0.01]}
        m={glass}
      />
      {[0.33, 0.66].map((f) => (
        <B
          key={f}
          p={[0, low + (H - low) * f, -D / 2 + 0.12]}
          s={[W - 0.04, 0.02, 0.22]}
          m={body}
          tint={0.1}
        />
      ))}
    </group>
  );
}

function WallCabinets({ it }: { it: Item }) {
  const { body, handles } = {
    body: it.parts.cabinets,
    handles: it.parts.handles,
  };
  return <Wardrobe it={{ ...it, parts: { body, handles } }} plinth={false} />;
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
          <meshStandardMaterial
            key={tex.uuid}
            map={tex}
            transparent
            alphaTest={0.35}
            side={THREE.DoubleSide}
            roughness={0.8}
          />
        ) : (
          <meshStandardMaterial
            key="none"
            color="#e7e1d8"
            side={THREE.DoubleSide}
          />
        )}
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.006, 0]}
        scale={[1, 0.35, 1]}
      >
        <circleGeometry args={[it.w * 0.5, 32]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={0.18}
          depthWrite={false}
        />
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
      {frame && it.parts.frame && (
        <B p={[0, H / 2, 0]} s={[W, H, D]} m={it.parts.frame} />
      )}
      <mesh position={[0, H / 2, D / 2 + 0.002]}>
        <planeGeometry args={[W - inset * 2, H - inset * 2]} />
        {tex ? (
          <meshStandardMaterial
            key={tex.uuid}
            map={tex}
            transparent={!frame}
            alphaTest={frame ? 0 : 0.3}
            roughness={0.7}
          />
        ) : (
          <meshStandardMaterial key="none" color="#e7e1d8" />
        )}
      </mesh>
    </group>
  );
}

function PhotoRug({ it }: { it: Item }) {
  const tex = useImageTexture(it.imageId);
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.012, 0]}
      receiveShadow
    >
      <planeGeometry args={[it.w, it.d]} />
      {tex ? (
        <meshStandardMaterial
          key={tex.uuid}
          map={tex}
          transparent
          alphaTest={0.3}
          roughness={1}
        />
      ) : (
        <meshStandardMaterial key="none" color="#c8b8a2" />
      )}
    </mesh>
  );
}

/**
 * Trending pieces, in the shapes you see all over Pinterest and the Amazon and Temu best-seller
 * lists: soft bouclé curves, cane, travertine, fluting, arches and mushroom lamps.
 */
function CloudSofa({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body, legs } = it.parts;
  const seats = W > 2 ? 3 : 2;
  const aw = 0.26;
  const inner = W - aw * 2;
  const cw = inner / seats;
  const baseH = 0.36;
  return (
    <group>
      {[-1, 1].map((sx) => (
        <G
          key={sx}
          geo={taperedLeg(0.04, 0.03, 0.028)}
          m={legs}
          p={[sx * (W / 2 - 0.25), 0, 0]}
        />
      ))}
      <G
        geo={cushion(W, baseH, D, { r: 0.16, puff: 0.05 })}
        m={body}
        p={[0, 0.04 + baseH / 2, 0]}
      />
      <G
        geo={cushion(W - 0.04, H - 0.04, 0.32, { r: 0.15, puff: 0.08 })}
        m={body}
        p={[0, 0.04 + (H - 0.04) / 2, -D / 2 + 0.16]}
      />
      {[-1, 1].map((sx) => (
        <G
          key={sx}
          geo={cushion(aw + 0.04, 0.58, D - 0.02, {
            r: 0.13,
            puff: 0.08,
            crown: 0.06,
          })}
          m={body}
          p={[sx * (W / 2 - aw / 2), 0.04 + 0.29, 0.01]}
        />
      ))}
      {Array.from({ length: seats }).map((_, i) => (
        <G
          key={i}
          geo={cushion(cw + 0.02, 0.2, D - 0.32, {
            r: 0.09,
            crown: 0.18,
            puff: 0.06,
            flatBottom: true,
          })}
          m={body}
          tint={0.02}
          p={[-inner / 2 + cw * (i + 0.5), baseH + 0.1, 0.15]}
        />
      ))}
      {Array.from({ length: seats }).map((_, i) => (
        <G
          key={i}
          geo={cushion(cw, 0.34, 0.2, { r: 0.1, puff: 0.14 })}
          m={body}
          tint={0.03}
          p={[-inner / 2 + cw * (i + 0.5), baseH + 0.3, -D / 2 + 0.38]}
          rot={[-0.2, 0, 0]}
        />
      ))}
    </group>
  );
}

function BoucleChair({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body, legs } = it.parts;
  // A barrel back: an open ring of upholstery wrapping around the seat.
  const shell = useMemo(() => {
    const R = Math.min(W, D) / 2;
    const s = new THREE.Shape();
    s.absarc(0, 0, R, Math.PI * 0.1, Math.PI * 0.9, true);
    s.absarc(0, 0, R - 0.13, Math.PI * 0.9, Math.PI * 0.1, false);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: H - 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 6,
      curveSegments: 40,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.06, 0);
    g.computeVertexNormals();
    return g;
  }, [W, D, H]);
  return (
    <group>
      {corners(W * 0.7, D * 0.7, 0.04).map(([x, z]) => (
        <G
          key={`${x}${z}`}
          geo={taperedLeg(0.12, 0.02, 0.014)}
          m={legs}
          p={[x, 0, z]}
        />
      ))}
      <G
        geo={cushion(W * 0.9, 0.3, D * 0.9, { r: 0.13, puff: 0.04 })}
        m={body}
        p={[0, 0.27, 0]}
      />
      <G geo={shell} m={body} p={[0, 0.16, 0]} />
      <G
        geo={cushion(W * 0.66, 0.14, D * 0.6, {
          r: 0.07,
          crown: 0.2,
          flatBottom: true,
        })}
        m={body}
        tint={0.03}
        p={[0, 0.47, 0.06]}
      />
    </group>
  );
}

function CaneChair({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, cane, cushion: cm } = it.parts;
  const sh = 0.44;
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <G
            geo={tube(
              [
                [sx * (W / 2 - 0.03), 0, D / 2 - 0.05],
                [sx * (W / 2 - 0.03), sh, D / 2 - 0.08],
                [sx * (W / 2 - 0.03), 0.62, D / 2 - 0.12],
              ],
              0.018,
            )}
            m={frame}
          />
          <G
            geo={tube(
              [
                [sx * (W / 2 - 0.03), 0, -D / 2 + 0.05],
                [sx * (W / 2 - 0.035), sh, -D / 2 + 0.1],
                [sx * (W / 2 - 0.05), H, -D / 2 + 0.03],
              ],
              0.018,
            )}
            m={frame}
          />
          <G
            geo={tube(
              [
                [sx * (W / 2 - 0.03), 0.62, D / 2 - 0.12],
                [sx * (W / 2 - 0.03), 0.63, 0],
                [sx * (W / 2 - 0.04), 0.66, -D / 2 + 0.07],
              ],
              0.016,
            )}
            m={frame}
          />
        </group>
      ))}
      <G
        geo={slab(W - 0.06, D - 0.12, 0.03, 0.03, 0, 0.006)}
        m={cane}
        p={[0, sh - 0.03, 0]}
      />
      <G
        geo={arcPanel(W - 0.1, H - sh - 0.12, 0.018, 0.6)}
        m={cane}
        p={[0, sh + 0.06, -D / 2 + 0.08]}
        rot={[-0.14, 0, 0]}
      />
      <G
        geo={cushion(W - 0.1, 0.08, D - 0.18, {
          r: 0.035,
          crown: 0.2,
          flatBottom: true,
        })}
        m={cm}
        p={[0, sh + 0.03, 0.02]}
      />
    </group>
  );
}

/** An oval (pill) outline as a lathe-free extrusion, for travertine and stone tops. */
function pill(w: number, d: number, h: number, bevel: number) {
  return slab(w, d, h, Math.min(w, d) / 2, 0, bevel);
}

function Travertine({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { stone } = it.parts;
  const t = 0.05;
  return (
    <group>
      <G geo={pill(W, D, t, 0.012)} m={stone} p={[0, H - t, 0]} />
      <G geo={pill(W * 0.62, D * 0.55, H - t, 0.01)} m={stone} tint={-0.04} />
    </group>
  );
}

function fluted(r: number, h: number, flutes: number) {
  const g = new THREE.CylinderGeometry(r, r, h, flutes * 8, 1, false);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const len = Math.hypot(x, z);
    if (len < r * 0.5) continue;
    const a = Math.atan2(z, x);
    const k = 1 - 0.045 * Math.pow(Math.abs(Math.sin((a * flutes) / 2)), 0.6);
    p.setXYZ(i, (x / len) * r * k, p.getY(i), (z / len) * r * k);
  }
  g.computeVertexNormals();
  return g;
}

function Fluted({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { body } = it.parts;
  const geo = useMemo(() => fluted(W * 0.3, H - 0.06, 22), [W, H]);
  return (
    <group>
      <G geo={geo} m={body} p={[0, (H - 0.06) / 2 + 0.02, 0]} />
      <G
        geo={lathe(
          [
            [0, 0],
            [W * 0.36, 0],
            [W * 0.36, 0.02],
            [0, 0.02],
          ],
          48,
        )}
        m={body}
      />
      <G
        geo={lathe(
          [
            [0, H - 0.04],
            [W / 2 - 0.01, H - 0.04],
            [W / 2, H - 0.03],
            [W / 2, H - 0.008],
            [W / 2 - 0.008, H],
            [0, H],
          ],
          64,
        )}
        m={body}
        tint={0.03}
      />
    </group>
  );
}

/** An arch: a rectangle with a semicircular top, as a Shape. */
function archShape(w: number, h: number, inset = 0) {
  const s = new THREE.Shape();
  const W2 = w / 2 - inset;
  const r = W2;
  s.moveTo(-W2, inset);
  s.lineTo(W2, inset);
  s.lineTo(W2, h - w / 2);
  s.absarc(0, h - w / 2, r, 0, Math.PI, false);
  s.lineTo(-W2, inset);
  return s;
}

function ArchMirror({ it }: { it: Item }) {
  const { w: W, h: H, d: D } = it;
  const { frame, glass } = it.parts;
  const geo = useMemo(() => {
    const outer = archShape(W, H);
    const hole = archShape(W, H, 0.03);
    outer.holes.push(hole as unknown as THREE.Path);
    const g = new THREE.ExtrudeGeometry(outer, {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 40,
    });
    g.translate(0, 0, -D / 2);
    return g;
  }, [W, H, D]);
  const mirror = useMemo(
    () => new THREE.ShapeGeometry(archShape(W, H, 0.03), 40),
    [W, H],
  );
  return (
    <group rotation={[-0.06, 0, 0]} position={[0, 0, 0.04]}>
      <G geo={geo} m={frame} />
      <mesh geometry={mirror} position={[0, 0, D / 2 - 0.004]}>
        <meshStandardMaterial
          color={glass.color}
          metalness={1}
          roughness={0.05}
          emissive="#4a5559"
          emissiveIntensity={0.6}
        />
      </mesh>
    </group>
  );
}

function WavyMirror({ it }: { it: Item }) {
  const { w: W, h: H, d: D } = it;
  const { frame, glass } = it.parts;
  const make = (inset: number) => {
    const s = new THREE.Shape();
    const n = 120;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      // A squircle with a slow wave running round its edge.
      const wave = 1 + 0.06 * Math.sin(a * 7);
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const x =
        Math.sign(c) * Math.pow(Math.abs(c), 0.6) * (W / 2 - inset) * wave;
      const y =
        Math.sign(sn) *
          Math.pow(Math.abs(sn), 0.6) *
          (H / 2 - inset) *
          wave *
          0.94 +
        H / 2;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    return s;
  };
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(make(0.02), {
      depth: D,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
    });
    g.translate(0, 0, -D / 2);
    return g;
  }, [W, H, D]); // eslint-disable-line react-hooks/exhaustive-deps
  const mirror = useMemo(() => new THREE.ShapeGeometry(make(0.06)), [W, H]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      <G geo={geo} m={frame} />
      <mesh geometry={mirror} position={[0, 0, D / 2 + 0.012]}>
        <meshStandardMaterial
          color={glass.color}
          metalness={1}
          roughness={0.05}
          emissive="#4a5559"
          emissiveIntensity={0.6}
        />
      </mesh>
    </group>
  );
}

function MushroomLamp({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { shade, base } = it.parts;
  const R = W / 2;
  const stem = lathe(
    [
      [0, 0],
      ...smoothProfile(
        [
          [R * 0.62, 0],
          [R * 0.6, 0.02],
          [R * 0.3, H * 0.15],
          [R * 0.22, H * 0.4],
          [R * 0.22, H * 0.62],
        ],
        5,
      ),
      [0, H * 0.62],
    ],
    40,
  );
  const cap = lathe(
    [
      [0, H],
      ...smoothProfile(
        [
          [R * 0.5, H - 0.005],
          [R * 0.85, H - 0.035],
          [R, H * 0.68],
          [R * 0.95, H * 0.6],
          [R * 0.3, H * 0.6],
        ],
        5,
      ),
      [0, H * 0.6],
    ],
    48,
  );
  return (
    <group>
      <G geo={stem} m={base} />
      <G geo={cap} m={shade} glow />
    </group>
  );
}

function ArcLamp({ it }: { it: Item }) {
  const { d: D, h: H } = it;
  const { shade, stand } = it.parts;
  const reach = D - 0.35;
  const arc = tube(
    [
      [0, 0.08, -D / 2 + 0.15],
      [0, H * 0.7, -D / 2 + 0.15 + reach * 0.08],
      [0, H, -D / 2 + 0.15 + reach * 0.45],
      [0, H * 0.92, -D / 2 + 0.15 + reach * 0.85],
      [0, H - 0.2, -D / 2 + 0.15 + reach],
    ],
    0.012,
    64,
    10,
  );
  const dome = lathe(
    smoothProfile(
      [
        [0.2, 0],
        [0.19, 0.06],
        [0.14, 0.15],
        [0.04, 0.2],
        [0.015, 0.21],
      ],
      6,
    ),
    48,
  );
  const tip: V3 = [0, H - 0.44, -D / 2 + 0.15 + reach];
  return (
    <group>
      <G
        geo={slab(0.34, 0.34, 0.08, 0.04, 0, 0.01)}
        m={stand}
        p={[0, 0, -D / 2 + 0.15]}
      />
      <G geo={arc} m={shade} />
      <G geo={dome} m={shade} double p={tip} />
      <S
        p={[tip[0], tip[1] + 0.06, tip[2]]}
        r={0.045}
        m={{ kind: "glass", color: "#fff1c4" }}
        glow
      />
    </group>
  );
}

function RattanPendant({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { shade } = it.parts;
  const dome = lathe(
    smoothProfile(
      [
        [W / 2, 0],
        [W * 0.49, H * 0.3],
        [W * 0.4, H * 0.65],
        [W * 0.2, H * 0.92],
        [0.03, H],
      ],
      6,
    ),
    48,
  );
  return (
    <group>
      <C
        p={[0, H + 0.3, 0]}
        r={0.004}
        h={0.6}
        m={{ kind: "metal", color: "#222222" }}
        seg={6}
      />
      <G geo={dome} m={shade} double />
      <S
        p={[0, H * 0.3, 0]}
        r={0.05}
        m={{ kind: "glass", color: "#fff1c4" }}
        glow
      />
    </group>
  );
}

/**
 * A real, photo-scanned model (Poly Haven, CC0), meshopt-compressed with WebP textures. It is
 * fetched only when first placed, cached for every copy, then fitted to the item's size so it can
 * still be resized. Until it arrives a soft placeholder of the right size stands in.
 */
function Scan({
  it,
  model,
  yaw = 0,
}: {
  it: Item;
  model: string;
  yaw?: number;
}) {
  const { scene } = useGLTF(asset(`/models/${model}.glb`), false, true);
  const { obj, fit } = useMemo(() => {
    const obj = scene.clone(true);
    obj.rotation.y = yaw;
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    obj.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && "envMapIntensity" in mat) mat.envMapIntensity = 1;
      }
    });
    return { obj, fit: { size, centre } };
  }, [scene, yaw]);
  const sx = it.w / Math.max(0.001, fit.size.x);
  const sy = it.h / Math.max(0.001, fit.size.y);
  const sz = it.d / Math.max(0.001, fit.size.z);
  return (
    <group scale={[sx, sy, sz]}>
      <primitive
        object={obj}
        position={[
          -fit.centre.x,
          -fit.centre.y + fit.size.y / 2,
          -fit.centre.z,
        ]}
      />
    </group>
  );
}

function ScanPlaceholder({ it }: { it: Item }) {
  return (
    <mesh position={[0, it.h / 2, 0]}>
      <boxGeometry args={[it.w, it.h, it.d]} />
      <meshStandardMaterial
        color="#d9cfc2"
        transparent
        opacity={0.35}
        depthWrite={false}
      />
    </mesh>
  );
}

export function preloadScan(model: string) {
  useGLTF.preload(asset(`/models/${model}.glb`), false, true);
}

/** A classic wing chair (STRANDMON-style): tall back, side wings, rolled arms, splayed legs. */
function WingChair({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body, legs } = it.parts;
  const legH = 0.16;
  const seatTop = 0.47;
  const aw = 0.13;
  return (
    <group>
      {corners(W, D, 0.07).map(([x, z]) => (
        <G
          key={`${x}${z}`}
          geo={taperedLeg(legH + 0.02, 0.022, 0.016)}
          m={legs}
          p={[x, 0, z]}
          rot={[z < 0 ? -0.12 : 0.05, 0, x < 0 ? 0.06 : -0.06]}
        />
      ))}
      <G
        geo={cushion(W - 0.06, 0.2, D - 0.12, { r: 0.04 })}
        m={body}
        p={[0, legH + 0.1, 0.02]}
      />
      <G
        geo={cushion(W - aw * 2 + 0.02, 0.13, D - 0.24, {
          r: 0.05,
          crown: 0.15,
          flatBottom: true,
        })}
        m={body}
        p={[0, seatTop - 0.06, 0.07]}
      />
      <G
        geo={cushion(W - 0.1, H - legH - 0.06, 0.18, {
          r: 0.06,
          puff: 0.06,
          crown: 0.05,
        })}
        m={body}
        p={[0, legH + (H - legH) / 2, -D / 2 + 0.11]}
        rot={[-0.1, 0, 0]}
      />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          {/* Rolled arm */}
          <G
            geo={cushion(aw, 0.3, D - 0.2, { r: 0.06, crown: 0.06 })}
            m={body}
            p={[sx * (W / 2 - aw / 2 - 0.02), legH + 0.33, 0.06]}
          />
          <G
            geo={bolster(D - 0.22, 0.07)}
            m={body}
            p={[sx * (W / 2 - aw / 2 - 0.02), legH + 0.47, 0.06]}
            rot={[0, Math.PI / 2, 0]}
          />
          {/* Wing */}
          <G
            geo={cushion(0.1, H - 0.62, 0.34, { r: 0.045, puff: 0.04 })}
            m={body}
            p={[sx * (W / 2 - 0.08), (H + 0.62) / 2 - 0.02, -D / 2 + 0.25]}
            rot={[-0.08, sx * 0.35, 0]}
          />
        </group>
      ))}
    </group>
  );
}

/** A bentwood cantilever armchair (POÄNG-style): laminated loops with a long cushion. */
function Poang({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, cushion: cm } = it.parts;
  const fx = W / 2 - 0.035;
  const loop = (sx: number): [number, number, number][] => [
    [sx * fx, 0.02, D / 2 - 0.05],
    [sx * fx, 0.02, -D / 2 + 0.12],
    [sx * fx, 0.06, -D / 2 + 0.04],
    [sx * fx, 0.35, -D / 2 + 0.1],
    [sx * fx, 0.55, D / 2 - 0.12],
    [sx * fx, 0.6, D / 2 - 0.04],
    [sx * fx, 0.5, D / 2 - 0.01],
  ];
  const spine: [number, number, number][] = [
    [0, 0.45, D / 2 - 0.08],
    [0, 0.33, 0.06],
    [0, 0.36, -0.12],
    [0, 0.7, -D / 2 + 0.16],
    [0, H - 0.04, -D / 2 + 0.04],
  ];
  const seat = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      spine.map((p) => new THREE.Vector3(...p)),
    );
    const pts = curve.getPoints(40);
    const g = new THREE.BoxGeometry(W - 0.1, 0.07, 1, 6, 1, 40);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getZ(i) + 0.5;
      const k = Math.min(39, Math.max(0, Math.round((1 - t) * 39)));
      const a = pts[k];
      const b = pts[Math.min(40, k + 1)];
      const n = new THREE.Vector3(0, b.z - a.z, -(b.y - a.y)).normalize();
      p.setXYZ(
        i,
        p.getX(i) * (1 - 0.06 * Math.abs(p.getY(i)) * 10),
        a.y + n.y * p.getY(i),
        a.z + n.z * p.getY(i),
      );
    }
    g.computeVertexNormals();
    return g;
  }, [W, D, H]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      {[-1, 1].map((sx) => (
        <G
          key={sx}
          geo={tube(loop(sx), 0.016, 48, 8)}
          m={frame}
          scale={[1, 1, 1]}
        />
      ))}
      <G
        geo={tube(
          [
            [-fx, 0.035, D / 2 - 0.05],
            [fx, 0.035, D / 2 - 0.05],
          ],
          0.014,
          4,
          8,
        )}
        m={frame}
      />
      <G
        geo={tube(
          [
            [-fx, 0.035, -D / 2 + 0.12],
            [fx, 0.035, -D / 2 + 0.12],
          ],
          0.014,
          4,
          8,
        )}
        m={frame}
      />
      {[-1, 1].map((sx) => (
        <G
          key={sx}
          geo={tube(
            spine.map(
              ([, y, z]) =>
                [sx * (W / 2 - 0.06), y - 0.04, z] as [number, number, number],
            ),
            0.014,
            40,
            8,
          )}
          m={frame}
        />
      ))}
      <G geo={seat} m={cm} p={[0, 0.02, 0]} />
    </group>
  );
}

/** A thick, square-legged table with a lower shelf (LACK-style). */
function Lack({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { top } = it.parts;
  const t = 0.05;
  const leg = 0.05;
  return (
    <group>
      <B p={[0, H - t / 2, 0]} s={[W, t, D]} m={top} />
      {corners(W, D, leg / 2 + 0.005).map(([x, z]) => (
        <B
          key={`${x}${z}`}
          p={[x, (H - t) / 2, z]}
          s={[leg, H - t, leg]}
          m={top}
        />
      ))}
      <B p={[0, 0.12, 0]} s={[W - leg * 2, 0.025, D - leg * 2]} m={top} />
    </group>
  );
}

/** A cube-grid shelf unit (KALLAX-style), with a few boxes and books in the cubes. */
function Kallax({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame } = it.parts;
  const t = 0.038;
  const cols = Math.max(1, Math.round(W / 0.37));
  const rows = Math.max(1, Math.round(H / 0.37));
  const cw = (W - t) / cols;
  const rh = (H - t) / rows;
  return (
    <group>
      {Array.from({ length: cols + 1 }).map((_, i) => (
        <B
          key={`c${i}`}
          p={[-W / 2 + t / 2 + cw * i, H / 2, 0]}
          s={[i === 0 || i === cols ? t : 0.016, H, D]}
          m={frame}
        />
      ))}
      {Array.from({ length: rows + 1 }).map((_, j) => (
        <B
          key={`r${j}`}
          p={[0, t / 2 + rh * j, 0]}
          s={[W, j === 0 || j === rows ? t : 0.016, D]}
          m={frame}
        />
      ))}
      {Array.from({ length: cols * rows }).map((_, k) => {
        const i = k % cols;
        const j = Math.floor(k / cols);
        const cx = -W / 2 + t / 2 + cw * (i + 0.5);
        const cy = t / 2 + rh * j;
        const kind = (i * 3 + j * 5) % 4;
        if (kind === 0)
          return (
            <B
              key={k}
              p={[cx, cy + rh * 0.45, 0.01]}
              s={[cw - 0.03, rh - 0.04, D - 0.04]}
              m={{ kind: "fabric", color: "#b9ad9b" }}
            />
          );
        if (kind === 1)
          return (
            <group key={k}>
              {[0, 1, 2, 3, 4].map((b) => (
                <B
                  key={b}
                  p={[cx - cw * 0.3 + b * 0.035, cy + rh * 0.35, 0]}
                  s={[0.03, rh * (0.55 + (b % 3) * 0.08), D * 0.7]}
                  m={{
                    kind: "lacquer",
                    color: [
                      "#7a4a2a",
                      "#2b5d6b",
                      "#c0392b",
                      "#e09f3e",
                      "#2e2e2e",
                    ][b],
                  }}
                />
              ))}
            </group>
          );
        if (kind === 2)
          return (
            <G
              key={k}
              geo={lathe(
                smoothProfile(
                  [
                    [0.05, 0],
                    [0.06, 0.08],
                    [0.03, 0.16],
                    [0.025, 0.18],
                  ],
                  4,
                ),
                24,
              )}
              m={{ kind: "ceramic", color: "#5d7a5a" }}
              p={[cx, cy + 0.012, 0]}
            />
          );
        return null;
      })}
    </group>
  );
}

/** A low, flat-panel bed (MALM-style): plain headboard and side rails, the mattress set into the frame. */
function MalmBed({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { frame, headboard } = it.parts;
  const railH = 0.38;
  return (
    <group>
      <Bed
        it={{
          ...it,
          parts: {
            ...it.parts,
            headboard: { kind: "lacquer", color: "#000000" },
          },
        }}
        pillows={2}
        hideFrame
      />
      <B p={[0, H / 2, -D / 2 + 0.03]} s={[W, H, 0.06]} m={headboard} />
      {[-1, 1].map((sx) => (
        <B
          key={sx}
          p={[sx * (W / 2 - 0.015), railH / 2, 0.03]}
          s={[0.03, railH, D - 0.06]}
          m={frame}
        />
      ))}
      <B p={[0, railH / 2, D / 2 - 0.015]} s={[W, railH, 0.03]} m={frame} />
    </group>
  );
}

/** A wide two-column chest of drawers. */
function Dresser8({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { body, handles } = it.parts;
  const half = { ...it, w: W / 2 };
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[(sx * W) / 4, 0, 0]}>
          <Cabinet it={half} body={body} handles={handles} drawers={4} />
        </group>
      ))}
      <G
        geo={slab(W + 0.02, D + 0.01, 0.03, 0.006, 0, 0.006)}
        m={body}
        p={[0, H - 0.02, 0]}
      />
    </group>
  );
}

/** A simple desk (MICKE-style): a panel leg on one side, a drawer pedestal on the other. */
function Micke({ it }: { it: Item }) {
  const { w: W, d: D, h: H } = it;
  const { top, handles } = it.parts;
  const t = 0.03;
  const pw = 0.38;
  return (
    <group>
      <B p={[0, H - t / 2, 0]} s={[W, t, D]} m={top} />
      <B
        p={[-W / 2 + 0.015, (H - t) / 2, 0]}
        s={[0.03, H - t, D - 0.02]}
        m={top}
      />
      <B
        p={[W / 2 - pw / 2, (H - t) / 2, 0]}
        s={[pw, H - t, D - 0.02]}
        m={top}
        tint={-0.03}
      />
      {[0, 1].map((k) => (
        <group key={k}>
          <B
            p={[W / 2 - pw / 2, H - t - 0.13 - k * 0.24, D / 2 - 0.005]}
            s={[pw - 0.02, 0.22, 0.016]}
            m={top}
          />
          <Pull
            p={[W / 2 - pw / 2, H - t - 0.08 - k * 0.24, D / 2 + 0.005]}
            len={0.12}
            m={handles}
          />
        </group>
      ))}
      <B
        p={[-0.05, H - t - 0.15, -D / 2 + 0.02]}
        s={[W - pw - 0.1, 0.3, 0.016]}
        m={top}
        tint={-0.05}
      />
    </group>
  );
}

/** A round dining table on four legs (LISABO-style). */
function RoundTable4({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { top, legs } = it.parts;
  const t = 0.03;
  const R = W / 2;
  return (
    <group>
      <G
        geo={lathe(
          [
            [0, H - t],
            [R - 0.01, H - t],
            [R, H - t + 0.008],
            [R, H - 0.006],
            [R - 0.006, H],
            [0, H],
          ],
          64,
        )}
        m={top}
      />
      <G
        geo={lathe(
          [
            [0, H - t - 0.06],
            [R * 0.62, H - t - 0.06],
            [R * 0.62, H - t],
            [0, H - t],
          ],
          48,
        )}
        m={legs}
        tint={-0.05}
      />
      {[0, 1, 2, 3].map((k) => {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        const r = R * 0.55;
        return (
          <G
            key={k}
            geo={taperedLeg(H - t, 0.024, 0.016)}
            m={legs}
            p={[Math.cos(a) * r, 0, Math.sin(a) * r]}
            rot={[Math.sin(a) * -0.06, 0, Math.cos(a) * 0.06]}
          />
        );
      })}
    </group>
  );
}

/** An industrial floor lamp (HEKTAR-style): a deep metal dome on an angled arm. */
function Hektar({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { shade, stand } = it.parts;
  const dome = lathe(
    smoothProfile(
      [
        [W * 0.46, 0],
        [W * 0.45, 0.04],
        [W * 0.34, 0.14],
        [0.05, 0.22],
        [0.03, 0.24],
      ],
      6,
    ),
    48,
  );
  return (
    <group>
      <G
        geo={lathe(
          [
            [0, 0],
            [W * 0.5, 0],
            [W * 0.5, 0.015],
            [W * 0.42, 0.03],
            [0.03, 0.035],
            [0, 0.035],
          ],
          48,
        )}
        m={stand}
      />
      <C p={[0, (H - 0.3) / 2, 0]} r={0.012} h={H - 0.3} m={stand} seg={10} />
      <G
        geo={tube(
          [
            [0, H - 0.32, 0],
            [0, H - 0.2, 0.05],
            [0, H - 0.12, 0.14],
          ],
          0.011,
        )}
        m={stand}
      />
      <group position={[0, H - 0.27, 0.2]} rotation={[0.55, 0, 0]}>
        <G geo={dome} m={shade} double />
        <S
          p={[0, 0.05, 0]}
          r={0.04}
          m={{ kind: "glass", color: "#fff1c4" }}
          glow
        />
      </group>
    </group>
  );
}

/** A glowing glass globe on a small foot (FADO-style). */
function Fado({ it }: { it: Item }) {
  const { w: W, h: H } = it;
  const { shade, base } = it.parts;
  const R = Math.min(W, H) / 2;
  return (
    <group>
      <G
        geo={lathe(
          [
            [0, 0],
            [R * 0.32, 0],
            [R * 0.3, 0.02],
            [R * 0.18, 0.035],
            [0, 0.035],
          ],
          32,
        )}
        m={base}
      />
      <S p={[0, 0.03 + R * 0.95, 0]} r={R} m={shade} glow />
    </group>
  );
}

export function ItemModel({ it }: { it: Item }) {
  const def = furnitureById(it.defId);
  if (def?.model)
    return (
      <Suspense fallback={<ScanPlaceholder it={it} />}>
        <Scan it={it} model={def.model} yaw={def.modelRot} />
      </Suspense>
    );
  switch (def?.base ?? it.defId) {
    case "wingchair":
      return <WingChair it={it} />;
    case "poang":
      return <Poang it={it} />;
    case "lack":
      return <Lack it={it} />;
    case "kallax":
      return <Kallax it={it} />;
    case "malmbed":
      return <MalmBed it={it} />;
    case "dresser8":
      return <Dresser8 it={it} />;
    case "micke":
      return <Micke it={it} />;
    case "roundtable4":
      return <RoundTable4 it={it} />;
    case "hektar":
      return <Hektar it={it} />;
    case "fado":
      return <Fado it={it} />;
    case "cloudsofa":
      return <CloudSofa it={it} />;
    case "bouclechair":
      return <BoucleChair it={it} />;
    case "canechair":
      return <CaneChair it={it} />;
    case "travertine":
      return <Travertine it={it} />;
    case "fluted":
      return <Fluted it={it} />;
    case "archmirror":
      return <ArchMirror it={it} />;
    case "wavymirror":
      return <WavyMirror it={it} />;
    case "mushroomlamp":
      return <MushroomLamp it={it} />;
    case "arclamp":
      return <ArcLamp it={it} />;
    case "rattanpendant":
      return <RattanPendant it={it} />;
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
      return (
        <Cabinet
          it={it}
          body={it.parts.body}
          handles={it.parts.handles}
          drawers={3}
        />
      );
    case "nightstand":
      return (
        <Cabinet
          it={it}
          body={it.parts.body}
          handles={it.parts.handles}
          drawers={2}
        />
      );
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
      return (
        <B
          p={[0, it.h / 2, 0]}
          s={[it.w, it.h, it.d]}
          m={
            Object.values(it.parts)[0] ?? { kind: "lacquer", color: "#cccccc" }
          }
        />
      );
  }
}
